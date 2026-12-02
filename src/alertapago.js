'use strict';

// Conexión con AlertaPago (app de celular para Android, iPhone y web: https://jhuniorgalvesll.github.io/Alerta-yape/).
//
// - El celular Android del negocio detecta cada Yape / Plin y lo sube a la nube de AlertaPago (Firebase).
//   Todas las PCs conectadas lo reciben al instante y MultiChat lo trata como cualquier pago: aviso, voz y panel.
// - Al revés: lo que esta PC detecta por Enlace Móvil (iPhone) o por el correo del BCP se sube a la nube, así
//   llega a las otras PCs y a los celulares de los cajeros.
//
// Se conecta con un código de 8 caracteres que el dueño ve en AlertaPago → Ajustes → Computadoras (vale 15 minutos).
// En esta PC solo se guarda una llave secreta; el dueño puede quitar la PC desde el celular y deja de recibir al instante.
const os = require('os');
const crypto = require('crypto');

// Datos públicos de conexión (los mismos que van dentro de la app web de AlertaPago).
const CONFIG_URL = 'https://jhuniorgalvesll.github.io/Alerta-yape/app/firebase-config.json';
const HEARTBEAT_MS = 60 * 1000;
const MAX_SEEN = 600;

let ctx = null; // { store, onPayment, onStatus, onRemoved }
let fb = null;
let unsubscribe = null;
let heartbeat = null;
let status = { state: 'off' };
let starting = null;

const settings = () => ctx.store.get().settings;
const save = () => ctx.store.save();

function setStatus(next) {
  status = { ...next, at: Date.now() };
  if (ctx && ctx.onStatus) ctx.onStatus(status);
}

// Identificador público de esta PC (no es la llave): sirve para no recibir de vuelta los pagos que ella misma subió.
function deviceId() {
  const s = settings();
  if (!s.alertapagoDevice) {
    s.alertapagoDevice = crypto.randomBytes(6).toString('hex');
    save();
  }
  return s.alertapagoDevice;
}

async function loadConfig() {
  try {
    const res = await fetch(`${CONFIG_URL}?t=${Date.now()}`, { signal: AbortSignal.timeout(15000) });
    if (res.ok) {
      const config = await res.json();
      if (config && config.apiKey && config.projectId) {
        settings().alertapagoConfig = config;
        save();
        return config;
      }
    }
  } catch { /* sin internet: se usa la copia guardada */ }
  return settings().alertapagoConfig || null;
}

async function firebase(config) {
  if (fb && fb.projectId === config.projectId) return fb;
  const { initializeApp, deleteApp } = require('@firebase/app');
  if (fb) await deleteApp(fb.app).catch(() => {});
  const A = require('@firebase/auth');
  const F = require('@firebase/firestore');
  const app = initializeApp(config, `alertapago-${Date.now()}`);
  fb = { app, projectId: config.projectId, auth: A.getAuth(app), db: F.getFirestore(app), A, F };
  // Solo para pruebas automáticas con el emulador de Firebase (nunca se define en las PCs de los usuarios).
  if (process.env.ALERTAPAGO_EMULATOR) {
    const [host, fsPort, authPort] = process.env.ALERTAPAGO_EMULATOR.split(':');
    F.connectFirestoreEmulator(fb.db, host, Number(fsPort));
    A.connectAuthEmulator(fb.auth, `http://${host}:${authPort}`, { disableWarnings: true });
  }
  return fb;
}

function friendly(error) {
  const code = String((error && error.code) || '');
  if (code.includes('admin-restricted-operation') || code.includes('operation-not-allowed')) {
    return 'En Firebase falta activar el inicio de sesión "Anónimo" (Authentication → Método de acceso).';
  }
  if (code.includes('permission-denied')) return 'AlertaPago no dio permiso. Pide un código nuevo en el celular.';
  if (code.includes('unavailable') || code.includes('network')) return 'Sin conexión a internet. Se reintentará solo.';
  return (error && error.message) || 'No se pudo conectar con AlertaPago.';
}

// Nombre de la billetera como lo usa MultiChat ('Yape' | 'Plin'); el nombre original queda en `wallet`.
const appName = (wallet) => (/yape/i.test(wallet || '') ? 'Yape' : 'Plin');

function markSeen(id) {
  const s = settings();
  const seen = Array.isArray(s.alertapagoSeen) ? s.alertapagoSeen : [];
  if (seen.includes(id)) return false;
  seen.push(id);
  s.alertapagoSeen = seen.slice(-MAX_SEEN);
  save();
  return true;
}

function stop() {
  if (unsubscribe) unsubscribe();
  unsubscribe = null;
  clearInterval(heartbeat);
  heartbeat = null;
}

// La llave ya no existe (el dueño quitó la PC) o es inválida.
function revoked() {
  stop();
  settings().alertapago = null;
  save();
  setStatus({ state: 'off', message: 'El dueño quitó esta computadora en AlertaPago.' });
  if (ctx.onRemoved) ctx.onRemoved();
}

async function connect() {
  stop();
  const link = settings().alertapago;
  if (!link || !link.businessId || !link.secret) {
    setStatus({ state: 'off' });
    return;
  }
  const config = await loadConfig();
  if (!config) {
    setStatus({ state: 'error', message: 'AlertaPago todavía no está conectado a su servidor.' });
    return;
  }
  setStatus({ state: 'connecting', business: link.businessName || '' });
  const { auth, db, A, F } = await firebase(config);
  try {
    if (!auth.currentUser) await A.signInAnonymously(auth);
    // Sesión de esta apertura → llave de esta PC (si el dueño borró la llave, esto falla con permission-denied).
    await F.setDoc(F.doc(db, 'deviceSessions', auth.currentUser.uid), {
      businessId: link.businessId, secret: link.secret, createdAt: F.serverTimestamp(),
    });
    const business = await F.getDoc(F.doc(db, 'businesses', link.businessId));
    const businessName = (business.exists() && business.data().name) || link.businessName || '';
    if (businessName !== link.businessName) {
      link.businessName = businessName;
      save();
    }

    const deviceRef = F.doc(db, 'businesses', link.businessId, 'devices', link.secret);
    const beat = () => F.updateDoc(deviceRef, { lastSeenAt: F.serverTimestamp(), name: `MultiChat Pro ${appVersion()}` })
      .catch((e) => { if (String(e.code).includes('permission-denied') || String(e.code).includes('not-found')) revoked(); });
    beat();
    heartbeat = setInterval(beat, HEARTBEAT_MS);

    // Pagos de las últimas 24 h; los ya vistos se ignoran. Los que llegaron con MultiChat cerrado se registran sin voz.
    const since = F.Timestamp.fromMillis(Date.now() - 24 * 3600 * 1000);
    const q = F.query(F.collection(db, 'businesses', link.businessId, 'payments'), F.where('receivedAt', '>=', since), F.orderBy('receivedAt', 'asc'));
    let first = true;
    unsubscribe = F.onSnapshot(q, (snap) => {
      for (const change of snap.docChanges()) {
        if (change.type !== 'added') continue;
        const p = change.doc.data();
        if (p.origin === deviceId()) continue; // lo subió esta misma PC
        if (!(Number(p.amount) > 0) || !markSeen(change.doc.id)) continue;
        const at = (p.receivedAt && p.receivedAt.toMillis && p.receivedAt.toMillis()) || Date.now();
        const late = first && Date.now() - at > 2 * 60 * 1000;
        if (p.test && late) continue;
        ctx.onPayment({
          app: appName(p.wallet),
          wallet: p.wallet || '',
          name: p.payer || 'Cliente',
          amount: Number(p.amount),
          ...(p.securityCode ? { code: String(p.securityCode) } : {}),
          at,
          source: 'nube',
          from: p.source === 'multichat' ? (p.pc || 'otra PC') : 'celular',
          text: String(p.rawText || '').slice(0, 300),
          catchUp: late,
          test: Boolean(p.test),
        });
      }
      first = false;
      setStatus({ state: 'ok', business: businessName });
    }, (error) => {
      if (String(error.code).includes('permission-denied')) revoked();
      else setStatus({ state: 'error', business: businessName, message: friendly(error) });
    });
  } catch (error) {
    if (String(error.code).includes('permission-denied')) revoked();
    else {
      setStatus({ state: 'error', business: link.businessName || '', message: friendly(error) });
      // Reintento suave (internet caído, Firebase ocupado…).
      setTimeout(() => { if (settings().alertapago) start(); }, 60 * 1000);
    }
  }
}

function appVersion() {
  try { return require('electron').app.getVersion(); } catch { return ''; }
}

function start(options) {
  if (options) ctx = options;
  if (!ctx) return Promise.resolve();
  starting = connect().catch((e) => setStatus({ state: 'error', message: friendly(e) }));
  return starting;
}

// Conecta esta PC con el código que muestra AlertaPago. Devuelve { ok, error?, business? }.
async function link(rawCode) {
  const code = String(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 8) return { ok: false, error: 'El código tiene 8 letras y números. Míralo en AlertaPago → Ajustes → Computadoras.' };
  const config = await loadConfig();
  if (!config) return { ok: false, error: 'AlertaPago todavía no está conectado a su servidor (Firebase). Vuelve a intentarlo cuando esté listo.' };
  try {
    const { auth, db, A, F } = await firebase(config);
    if (!auth.currentUser) await A.signInAnonymously(auth);
    const snap = await F.getDoc(F.doc(db, 'links', code));
    if (!snap.exists()) return { ok: false, error: 'Ese código no existe. Revisa que esté bien escrito.' };
    const { businessId, expiresAt } = snap.data();
    if (!expiresAt || expiresAt.toMillis() < Date.now()) return { ok: false, error: 'El código ya venció. Pide uno nuevo en AlertaPago (duran 15 minutos).' };
    const secret = crypto.randomBytes(24).toString('base64url');
    await F.setDoc(F.doc(db, 'businesses', businessId, 'devices', secret), {
      code, name: 'MultiChat Pro', pc: os.hostname(), deviceId: deviceId(), createdAt: F.serverTimestamp(),
    });
    settings().alertapago = { businessId, secret, linkedAt: Date.now(), businessName: '' };
    settings().alertapagoSeen = [];
    save();
    await start();
    return { ok: true, business: settings().alertapago && settings().alertapago.businessName };
  } catch (error) {
    return { ok: false, error: friendly(error) };
  }
}

function unlink() {
  stop();
  settings().alertapago = null;
  save();
  setStatus({ state: 'off' });
}

// Sube a la nube un pago detectado en esta PC (Enlace Móvil / correo), para las otras PCs y los celulares.
async function share(payment) {
  const link = settings().alertapago;
  if (!link || !fb || status.state !== 'ok' || payment.source === 'nube' || payment.test || payment.catchUp) return;
  const { db, F } = fb;
  const id = `mc_${deviceId()}_${payment.at}_${Math.round(payment.amount * 100)}`;
  try {
    await F.setDoc(F.doc(db, 'businesses', link.businessId, 'payments', id), {
      wallet: payment.app === 'BBVA' ? 'Plin' : payment.app,
      amount: payment.amount,
      payer: payment.name || null,
      securityCode: payment.code || null,
      rawText: String(payment.text || '').slice(0, 500),
      receivedAt: F.Timestamp.fromMillis(payment.at || Date.now()),
      createdAt: F.serverTimestamp(),
      expectedId: null,
      test: false,
      source: 'multichat',
      origin: deviceId(),
      pc: os.hostname(),
    });
  } catch { /* sin internet: el pago igual quedó en esta PC */ }
}

const isLinked = () => Boolean(ctx && settings().alertapago);
const getStatus = () => ({ ...status, linked: isLinked(), business: (settings().alertapago && settings().alertapago.businessName) || status.business || '' });

module.exports = { start, link, unlink, share, status: getStatus, isLinked };
