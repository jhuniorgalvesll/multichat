'use strict';

const {
  app, BrowserWindow, WebContentsView, Menu, Tray, ipcMain,
  session, safeStorage, shell, dialog, nativeImage, clipboard, ClipboardItem, powerMonitor, nativeTheme, powerSaveBlocker,
  desktopCapturer, screen,
} = require('electron');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const store = require('./store');
const { hashSecret, verifySecret, normalizeAnswer } = require('./security');
const SERVICES = require('./services');
const sales = require('./sales');
const payments = require('./payments');
const paylog = require('./paylog');
const verify = require('./verify');
const assistant = require('./assistant');
const shipwatch = require('./shipwatch');
const paymatch = require('./paymatch');
const shalomtrack = require('./shalomtrack');
const shalompro = require('./shalompro');
const rapifac = require('./rapifac');
const olvaagencias = require('./olvaagencias');
const localreply = require('./localreply');
const sunatruc = require('./sunatruc');
const sync = require('./sync');
const fx = require('./fx');
const shalomagencias = require('./shalomagencias');
const ventasmapa = require('./ventasmapa');
const guia = require('./guia');
const voice = require('./voice');
const screensaver = require('./screensaver');
const bubble = require('./bubble');
const updater = require('./updater');
const CHANGELOG = require('./changelog');
const notifier = require('./notifier');
const { templateImages: media, receipts, ticketImages } = require('./media');
const tickets = require('./tickets');

const APP_NAME = 'MultiChat Pro';
const CREATOR = 'lliuya.pe';
const CREATOR_YAPE = '925459643'; // "Invítale un cafecito al creador" (voluntario)
const CREATOR_WHATSAPP = '51925459643'; // calificaciones de los clientes (llegan por WhatsApp)
// Alto de la barra superior: igual que --bar-h en ui.css (52 px; 40 px en modo compacto).
const barHeight = () => (store.get().settings.compact ? 40 : 52);
const TILE_HEADER = 26;  // igual que .tile-head en ui.css
const TILE_GAP = 2;
const MIN_PASSWORD = 4;
const ICON = path.join(__dirname, '..', 'build', 'icon.png');

// WhatsApp Web rechaza navegadores que no reconoce: nos presentamos como Chrome normal.
const PLATFORM_UA = {
  win32: 'Windows NT 10.0; Win64; x64',
  darwin: 'Macintosh; Intel Mac OS X 10_15_7',
  linux: 'X11; Linux x86_64',
}[process.platform];
const CHROME_MAJOR = process.versions.chrome.split('.')[0];
const CHROME_UA = `Mozilla/5.0 (${PLATFORM_UA}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${CHROME_MAJOR}.0.0.0 Safari/537.36`;

const ZOOM_STEPS = [0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const TAG_COLORS = [
  ['Sin color', null],
  ['Verde', '#25D366'],
  ['Azul', '#2F80ED'],
  ['Rojo', '#EB5757'],
  ['Naranja', '#F2994A'],
  ['Morado', '#9B51E0'],
  ['Amarillo', '#F2C94C'],
];
// Horario de atención [inicio, fin]. Fuera de él no llegan avisos (se guarda como el rango de silencio).
const ATTENTION_HOURS = [['07:00', '19:00'], ['08:00', '18:00'], ['08:00', '20:00'], ['09:00', '18:00'], ['07:00', '22:00']];
const BLUR_CSS = 'html { filter: blur(14px) !important; }';
const MAX_TEMPLATES = 50;

// Llamadas de WhatsApp Web: micrófono y cámara ('media'), elegir parlante o audífonos ('speaker-selection')
// y compartir pantalla ('display-capture', con selector propio más abajo).
const ALLOWED_PERMISSIONS = new Set([
  'notifications', 'media', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen',
  'speaker-selection', 'display-capture', 'screen-wake-lock',
]);

let win = null;
let tray = null;
let quitting = false;
let activeId = null;
let locked = false;
let overlayOpen = false; // una ventana de la barra (p. ej. contraseña) tapa el contenido
let panelWidth = 0;      // panel lateral derecho (registro de venta) abierto
let tiles = [];          // cuentas visibles ahora y su posición

const views = new Map();     // id -> WebContentsView (solo cuentas cargadas en memoria)
const unread = new Map();    // id -> número de mensajes sin leer
const favicons = new Map();  // id -> url del favicon
const waitingSince = new Map(); // id -> desde cuándo tiene mensajes sin leer (semáforo de respuesta)
const lastUsed = new Map();  // id -> timestamp de la última vez que estuvo visible
const configuredSessions = new Set(); // pocas sesiones (una por cuenta); se recorren para el corrector
const blurKeys = new Map();  // id -> promesa con la clave del CSS de difuminado

let startHidden = process.argv.includes('--hidden');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.whenReady().then(init);
}

// ---------- Cuentas ----------

function accounts() {
  return store.get().accounts;
}

// Pestañas abiertas (las cerradas siguen guardadas para poder reabrirlas).
// Las cuentas de un servicio que esta versión no conoce se ignoran (no se borran) en lugar de romper la app.
function openAccounts() {
  return accounts().filter((a) => !a.closed && SERVICES[a.service]);
}

function findAccount(id) {
  return accounts().find((a) => a.id === id);
}

function isGrid() {
  return store.get().settings.layout === 'grid';
}

// Cuántas cuentas se ven en la vista de varias (2, 3, … hasta todas).
function gridCount() {
  const total = openAccounts().length;
  const n = Number(store.get().settings.gridCount) || total;
  return Math.max(2, Math.min(total, n));
}

// Cuentas que se ven en la vista de varias: la activa y las que siguen en el orden de las pestañas.
function gridIds() {
  const open = openAccounts();
  const k = gridCount();
  if (k >= open.length) return open.map((a) => a.id);
  const start = Math.max(0, open.findIndex((a) => a.id === activeId));
  return Array.from({ length: k }, (_, i) => open[(start + i) % open.length].id);
}

// Botón de ventanas: 1 → 2 → 3 → … → todas → 1 (de una en una).
function cycleLayout() {
  const total = openAccounts().length;
  const settings = store.get().settings;
  if (!isGrid()) {
    if (total < 2) return;
    settings.gridCount = 2;
    setLayout('grid');
  } else if (gridCount() < total) {
    settings.gridCount = gridCount() + 1;
    setLayout('grid');
  } else {
    setLayout('single');
  }
}

// Corrector de ortografía en español (subraya en rojo; clic derecho → sugerencias). Se activa o no en ⚙.
const SPELL_LANGS = ['es-PE', 'es-419', 'es-ES', 'es'];
function syncSpellcheck(ses) {
  const on = store.get().settings.spellcheck !== false;
  try {
    ses.setSpellCheckerEnabled(on);
    const available = ses.availableSpellCheckerLanguages || [];
    const langs = SPELL_LANGS.filter((l) => available.includes(l)).slice(0, 1);
    if (on && langs.length) ses.setSpellCheckerLanguages(langs);
  } catch { /* sin corrector en este sistema */ }
}

function setupSession(ses) {
  if (configuredSessions.has(ses)) return;
  configuredSessions.add(ses);
  syncSpellcheck(ses);
  ses.setUserAgent(CHROME_UA);
  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission));
  });
  ses.setPermissionCheckHandler((_wc, permission) => ALLOWED_PERMISSIONS.has(permission));
  // Compartir pantalla en una llamada: la persona elige qué pantalla o ventana se comparte (nunca solo).
  ses.setDisplayMediaRequestHandler(async (_req, callback) => {
    try {
      const fuentes = await desktopCapturer.getSources({ types: ['screen', 'window'] });
      const lista = fuentes.slice(0, 8);
      if (!lista.length) return callback({});
      const { response } = await dialog.showMessageBox(win, {
        type: 'question',
        title: 'Compartir pantalla',
        message: '¿Qué quieres compartir en la llamada?',
        buttons: [...lista.map((f, i) => (f.id.startsWith('screen') ? `🖥️ Pantalla ${i + 1}` : `🪟 ${f.name.slice(0, 40)}`)), 'Cancelar'],
        cancelId: lista.length,
        noLink: true,
      });
      callback(response < lista.length ? { video: lista[response] } : {});
    } catch {
      callback({});
    }
  });
}

function idForWebContents(wc) {
  for (const [id, view] of views) {
    if (view.webContents === wc) return id;
  }
  return null;
}

function createView(acc) {
  const svc = SERVICES[acc.service];
  const ses = session.fromPartition(`persist:${acc.id}`);
  setupSession(ses);

  const view = new WebContentsView({
    webPreferences: {
      session: ses,
      preload: path.join(__dirname, 'preload-service.js'),
      contextIsolation: true,
      sandbox: true,
      spellcheck: true,
    },
  });
  const wc = view.webContents;
  views.set(acc.id, view);

  wc.on('page-title-updated', (_e, title) => {
    const match = title.match(/\((\d+)\)/);
    const count = match ? Number(match[1]) : 0;
    // Semáforo de respuesta: desde cuándo esta cuenta tiene mensajes sin leer.
    if (count && !waitingSince.has(acc.id)) waitingSince.set(acc.id, Date.now());
    if (!count) waitingSince.delete(acc.id);
    // Mensaje nuevo con MultiChat en segundo plano: la burbuja (si está activada) aparece 2 minutos.
    if (count > (unread.get(acc.id) || 0) && !acc.muted && !locked && win && !win.isFocused()) bubble.popup();
    unread.set(acc.id, count);
    pushState();
  });
  wc.on('page-favicon-updated', (_e, urls) => {
    if (urls[0]) favicons.set(acc.id, urls[0]);
    pushState();
  });
  wc.on('dom-ready', syncNotifyState);
  wc.on('did-finish-load', () => {
    wc.setZoomFactor(acc.zoom || 1);
    blurKeys.delete(acc.id); // el CSS insertado se pierde al recargar
    applyPrivacyBlur();
  });
  wc.setWindowOpenHandler((details) => handleWindowOpen(svc, details));
  wc.on('context-menu', (_e, params) => showEditMenu(wc, params));
  wc.on('did-create-window', (child) => {
    child.setMenuBarVisibility(false);
    // Una ventana en blanco que luego va a otra página (enlace externo): se abre en el navegador y se cierra.
    if (!svc.popupHosts) {
      const fuera = (e, url) => {
        if (esVentanaPropia(svc, url)) return;
        e.preventDefault();
        safeOpenExternal(url);
        if (!child.isDestroyed()) child.close();
      };
      child.webContents.on('will-navigate', fuera);
      child.webContents.on('will-redirect', fuera);
    }
    child.webContents.setWindowOpenHandler((details) => handleWindowOpen(svc, details));
  });
  wc.on('before-input-event', (event, input) => handleShortcut(event, input));
  wc.on('focus', () => {
    // En la cuadrícula, hacer clic dentro de una cuenta la marca como activa.
    if (activeId !== acc.id && views.get(acc.id) === view) {
      activeId = acc.id;
      pushState();
    }
  });
  wc.on('render-process-gone', (_e, details) => {
    if (details.reason !== 'clean-exit') wc.reload();
  });

  win.contentView.addChildView(view);
  view.setVisible(false);
  wc.loadURL(svc.url);
  return view;
}

// Solo se abren afuera (en el navegador) enlaces web, de correo y de teléfono. Un enlace de un chat con otro tipo
// de dirección (file:, ms-…, search-ms:, smb:…) podría abrir programas de Windows: se bloquea.
function safeOpenExternal(url) {
  let u;
  try { u = new URL(String(url || '')); } catch { return false; }
  if (!['http:', 'https:', 'mailto:', 'tel:'].includes(u.protocol)) return false;
  shell.openExternal(u.href).catch(() => {});
  return true;
}

function hostMatches(url, hosts) {
  try {
    const { protocol, hostname } = new URL(url);
    return protocol === 'https:' && hosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

// Ventanas emergentes de la página: las de inicio de sesión o de vincular cuentas de Meta se abren
// dentro de la app (con la misma sesión); los enlaces a otros sitios, en el navegador.
// Ventanas que WhatsApp Web abre para sí misma (p. ej. la ventana de una llamada): se abren dentro de la app,
// con la misma sesión, para que la llamada funcione.
function esVentanaPropia(svc, url) {
  if (!/web\.whatsapp\.com/.test(svc.url || '')) return false;
  return url === 'about:blank' || url === '' || hostMatches(url, ['web.whatsapp.com']);
}

function handleWindowOpen(svc, { url }) {
  if (esVentanaPropia(svc, url)) {
    return {
      action: 'allow',
      overrideBrowserWindowOptions: { width: 760, height: 620, autoHideMenuBar: true, icon: ICON, parent: win, title: 'WhatsApp' },
    };
  }
  const redirect = /^https:\/\/l[m]?\.facebook\.com\/l\.php/.test(url) || /^https:\/\/l\.instagram\.com\//.test(url);
  if (svc.popupHosts && !redirect && hostMatches(url, svc.popupHosts)) {
    return {
      action: 'allow',
      overrideBrowserWindowOptions: { width: 900, height: 720, autoHideMenuBar: true, icon: ICON, parent: win },
    };
  }
  safeOpenExternal(url);
  return { action: 'deny' };
}

function destroyView(id) {
  const view = views.get(id);
  if (!view) return;
  views.delete(id);
  blurKeys.delete(id);
  win.contentView.removeChildView(view);
  view.webContents.close();
}

// Libera la memoria de una cuenta. La sesión queda guardada en disco,
// así que al volver a abrirla no hay que escanear el QR otra vez.
function hibernate(id) {
  if (tiles.some((t) => t.id === id)) return;
  destroyView(id);
  pushState();
}

function hibernateIdle() {
  let minutes = store.get().settings.hibernateMinutes;
  if (!minutes) return;
  // Laptop con batería: las cuentas sin usar se suspenden antes (5 min) para gastar y calentar menos.
  try { if (powerMonitor.isOnBatteryPower()) minutes = Math.min(minutes, 5); } catch { /* sin dato */ }
  const limit = Date.now() - minutes * 60_000;
  for (const id of [...views.keys()]) {
    const acc = findAccount(id);
    if (id !== activeId && acc && !acc.keepAlive && (lastUsed.get(id) || 0) < limit) {
      hibernate(id);
    }
  }
}

// Cuentas pesadas: si una cuenta que no estás mirando usa demasiada memoria (WhatsApp Web abierto muchos días),
// se recarga sola. La sesión sigue iniciada; solo se vuelve a cargar la página. Nunca la que estás usando.
const HEAVY_MB = 1200;
const heavyReloadedAt = new Map();
function reloadHeavyTabs() {
  if (store.get().settings.heavyReload === false || locked) return;
  const memoria = new Map(app.getAppMetrics().map((m) => [m.pid, (m.memory && m.memory.workingSetSize) || 0])); // KB
  const visibles = new Set(tiles.map((t) => t.id));
  const now = Date.now();
  for (const [id, view] of views) {
    if (visibles.has(id) || id === activeId) continue;
    const wc = view.webContents;
    if (wc.isDestroyed() || wc.isLoading()) continue;
    const mb = (memoria.get(wc.getOSProcessId()) || 0) / 1024;
    const usadaHace = now - (lastUsed.get(id) || 0);
    if (mb > HEAVY_MB && usadaHace > 10 * 60_000 && now - (heavyReloadedAt.get(id) || 0) > 60 * 60_000) {
      heavyReloadedAt.set(id, now);
      wc.reload();
    }
  }
}

function setActive(id) {
  const acc = findAccount(id);
  if (!acc || acc.closed || !SERVICES[acc.service] || locked) return;
  activeId = id;
  store.get().activeId = id;
  store.save();
  applyLayout();
  views.get(id)?.webContents.focus();
  pushState();
}

function addAccount(service) {
  const svc = SERVICES[service];
  if (!svc) return;
  const used = new Set(accounts().filter((a) => a.service === service).map((a) => a.name));
  let n = 1;
  const base = svc.tabName || svc.name;
  while (used.has(`${base} ${n}`)) n++;
  const acc = {
    id: `${service}-${Date.now().toString(36)}`,
    service,
    name: `${base} ${n}`,
    keepAlive: false,
    muted: false,
  };
  accounts().push(acc);
  store.save();
  setActive(acc.id);
  // Pide el nombre al momento (p. ej. "Fertisen 1") escribiendo directo en la pestaña.
  win.webContents.send('tab:start-rename', acc.id);
}

// Pestaña que queda activa al cerrar `id`: la de al lado, como en un navegador.
function neighborOf(id) {
  const list = openAccounts();
  const i = list.findIndex((a) => a.id === id);
  const next = list[i + 1] || list[i - 1];
  return next ? next.id : null;
}

function afterTabGone(id, nextId) {
  unread.delete(id);
  waitingSince.delete(id);
  favicons.delete(id);
  lastUsed.delete(id);
  if (activeId === id) {
    activeId = null;
    if (nextId) setActive(nextId);
  }
  store.save();
  applyLayout();
  pushState();
}

async function closeTab(id) {
  const acc = findAccount(id);
  if (!acc || acc.closed) return;
  const { response, checkboxChecked } = await dialog.showMessageBox(win, {
    type: 'question',
    buttons: ['Cerrar pestaña', 'Cancelar'],
    defaultId: 0,
    cancelId: 1,
    title: 'Cerrar pestaña',
    message: `¿Cerrar "${acc.name}"?`,
    detail: 'La sesión queda guardada: puedes volver a abrirla desde el botón + → Pestañas cerradas, sin escanear el QR.',
    checkboxLabel: 'Cerrar también la sesión (habrá que escanear el QR otra vez)',
  });
  if (response !== 0) return;
  if (checkboxChecked) {
    await deleteAccount(id);
    return;
  }
  const nextId = neighborOf(id);
  acc.closed = true;
  destroyView(id);
  afterTabGone(id, nextId);
}

function reopenTab(id) {
  const acc = findAccount(id);
  if (!acc) return;
  acc.closed = false;
  store.save();
  setActive(id);
}

async function confirmDelete(id) {
  const acc = findAccount(id);
  if (!acc) return;
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    buttons: ['Eliminar', 'Cancelar'],
    defaultId: 1,
    cancelId: 1,
    title: 'Eliminar cuenta',
    message: `¿Eliminar "${acc.name}"?`,
    detail: 'Se cerrará la sesión en esta app. Para volver a usarla tendrás que escanear el código QR de nuevo.',
  });
  if (response === 0) await deleteAccount(id);
}

async function deleteAccount(id) {
  const nextId = neighborOf(id);
  destroyView(id);
  await session.fromPartition(`persist:${id}`).clearStorageData();
  store.get().accounts = accounts().filter((a) => a.id !== id);
  afterTabGone(id, nextId);
}

// ---------- Ventana y distribución ----------

function computeTiles(ids) {
  const bounds = win.getContentBounds();
  const width = Math.max(0, bounds.width - panelWidth);
  const { height } = bounds;
  const areaHeight = Math.max(0, height - barHeight());
  if (!isGrid()) {
    return ids.map((id) => ({ id, x: 0, y: barHeight(), width, height: areaHeight, header: false }));
  }
  const n = ids.length;
  const cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4;
  const rows = Math.ceil(n / cols);
  const tileW = Math.floor((width - TILE_GAP * (cols - 1)) / cols);
  const tileH = Math.floor((areaHeight - TILE_GAP * (rows - 1)) / rows);
  return ids.map((id, i) => ({
    id,
    x: (i % cols) * (tileW + TILE_GAP),
    y: barHeight() + Math.floor(i / cols) * (tileH + TILE_GAP),
    width: tileW,
    height: tileH,
    header: true,
  }));
}

// Muestra la cuenta activa (o todas, en cuadrícula) y oculta el resto.
function applyLayout() {
  if (!win || win.isDestroyed()) return;
  let ids = [];
  if (!locked && !overlayOpen) {
    ids = isGrid() ? gridIds() : activeId ? [activeId] : [];
  }
  tiles = computeTiles(ids);
  const now = Date.now();
  for (const tile of tiles) {
    const view = views.get(tile.id) || createView(findAccount(tile.id));
    const top = tile.header ? TILE_HEADER : 0;
    view.setBounds({ x: tile.x, y: tile.y + top, width: tile.width, height: Math.max(0, tile.height - top) });
    view.setVisible(true);
    lastUsed.set(tile.id, now);
  }
  const shown = new Set(ids);
  for (const [id, view] of views) {
    if (!shown.has(id)) view.setVisible(false);
  }
  syncNotifyState();
}

// ---------- No molestar, silencio y privacidad ----------

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function dndActive() {
  const dnd = store.get().settings.dnd;
  if (dnd.enabled) return true;
  if (!dnd.schedule) return false;
  const [from, to] = dnd.hours.split('-').map(toMinutes);
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  return from <= to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
}

// Cada cuenta sabe si debe ocultar el texto (app bloqueada) o no avisar (silenciada / no molestar).
// Durante "no molestar" solo suenan las cuentas que estás mirando.
function syncNotifyState() {
  const dnd = dndActive();
  const visible = new Set(tiles.map((t) => t.id));
  for (const [id, view] of views) {
    const acc = findAccount(id);
    const muted = Boolean(acc && acc.muted);
    view.webContents.send('notify-state', {
      locked,
      suppress: muted || dnd,
      account: acc ? acc.name : '',
      custom: store.get().settings.customNotifications,
    });
    view.webContents.setAudioMuted(muted || (dnd && !visible.has(id)));
  }
}

let lastDnd = null;
function checkDndSchedule() {
  const now = dndActive();
  if (now === lastDnd) return;
  lastDnd = now;
  syncNotifyState();
  pushState();
}

function updateDnd(changes) {
  Object.assign(store.get().settings.dnd, changes);
  store.save();
  lastDnd = null;
  checkDndSchedule();
}

function applyPrivacyBlur() {
  const on = Boolean(store.get().settings.privacyBlur && win && !win.isDestroyed() && !win.isFocused());
  for (const [id, view] of views) {
    const wc = view.webContents;
    if (on && !blurKeys.has(id)) {
      blurKeys.set(id, wc.insertCSS(BLUR_CSS));
    } else if (!on && blurKeys.has(id)) {
      const pending = blurKeys.get(id);
      blurKeys.delete(id);
      pending.then((key) => { if (!wc.isDestroyed()) wc.removeInsertedCSS(key); }).catch(() => {});
    }
  }
}

// ---------- Zoom y etiquetas ----------

function setZoom(id, factor) {
  const acc = findAccount(id);
  if (!acc) return;
  acc.zoom = factor;
  views.get(id)?.webContents.setZoomFactor(factor);
  store.save();
  pushState();
}

function stepZoom(direction) {
  const acc = findAccount(activeId);
  if (!acc) return;
  const current = acc.zoom || 1;
  const i = ZOOM_STEPS.findIndex((z) => z >= current - 0.001);
  const next = direction === 0 ? 1 : ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, i + direction))];
  setZoom(acc.id, next);
}

// ---------- Respuestas rápidas ----------

// Pega el texto en el chat abierto (y lo deja copiado). Nunca envía: el usuario decide.
const MAX_TEMPLATE_IMAGES = 6;

// El portapapeles de Electron es asíncrono (como el de los navegadores).
const copyText = (text) => clipboard.writeText(text).catch(() => {});

// Imagen del portapapeles (API asíncrona de Electron 44: clipboard.read() devuelve ClipboardItem con Blob).
async function readClipboardImage() {
  try {
    for (const item of await clipboard.read()) {
      const type = item.types.find((t) => /^image\//.test(t));
      if (!type) continue;
      const blob = await item.getType(type);
      const image = nativeImage.createFromBuffer(Buffer.from(await blob.arrayBuffer()));
      if (!image.isEmpty()) return image;
    }
  } catch { /* sin imagen */ }
  return null;
}
// Pega el texto como Ctrl+V. WhatsApp borra los saltos de línea si el texto se escribe de golpe,
// pero los respeta al pegarlo.
async function pasteText(wc, text) {
  if (!text) return;
  await copyText(text);
  wc.paste();
}

const copyImage = (image) => clipboard
  .write([new ClipboardItem({ 'image/png': new Blob([image.toPNG()], { type: 'image/png' }) })])
  .catch(() => {});

// Primer nombre del chat ("Rosa Díaz 🌱" → "Rosa"). Si el chat es un número sin nombre, queda vacío.
function firstName(title) {
  const word = String(title || '').replace(/[^\p{L}\s'-]/gu, ' ').trim().split(/\s+/)[0] || '';
  return word.length >= 2 ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : '';
}

// N° de pedido del último ticket de hoy de este cliente: el que se imprimió con su chat abierto o a su nombre.
function orderForChat(title) {
  if (!title) return '';
  const key = title.trim().toLowerCase();
  const prints = paylog.read().prints.filter((p) => p.ticket && p.ticket.orderNumber);
  const byChat = prints.find((p) => p.chat && p.chat.trim().toLowerCase() === key);
  if (byChat) return byChat.ticket.orderNumber;
  const byName = prints.find((p) => paymatch.score(p.ticket.name, title) >= 2 || paymatch.score(title, p.ticket.name) >= 2);
  return byName ? byName.ticket.orderNumber : '';
}

// {saludo}, {cuenta}, {fecha}, {cliente} (nombre del chat abierto) y {pedido} (N° de orden de su ticket de hoy)
// se reemplazan al momento de usar la respuesta. Si no hay dato, se quitan (con el espacio de más).
function fillVariables(text, chatTitle = '') {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour >= 5 && hour < 12 ? 'Buenos días' : hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const acc = findAccount(activeId);
  const EMPTY = '\u0000'; // variable sin dato: se quita junto con un espacio de más
  const blank = (value) => () => value || EMPTY;
  return text
    .replace(/\{saludo\}/gi, greeting)
    .replace(/\{cuenta\}/gi, acc ? acc.name : '')
    .replace(/\{fecha\}/gi, now.toLocaleDateString('es-PE'))
    .replace(/\{cliente\}/gi, blank(firstName(chatTitle)))
    .replace(/\{pedido\}/gi, blank(orderForChat(chatTitle)))
    .replace(/ ?\u0000( ?[,.!?])?/g, (m, punct) => (punct ? punct.trim() : ''))
    .replace(/\u0000/g, '');
}

// Pega las fotos (como Ctrl+V) y luego el texto en el chat abierto. WhatsApp muestra la vista
// previa con el texto como descripción; el usuario revisa y presiona Enter. Nunca se envía solo.
async function insertTemplate(template) {
  const view = views.get(activeId);
  const needsChat = /\{(cliente|pedido)\}/i.test(template.text);
  const chatTitle = needsChat && view && !locked ? await openChatTitle(view.webContents) : '';
  const text = fillVariables(template.text, chatTitle);
  if (!view || locked) {
    await copyText(text);
    return;
  }
  const wc = view.webContents;
  wc.focus();
  for (const name of template.images || []) {
    const image = media.load(name);
    if (!image) continue;
    await copyImage(image);
    wc.paste();
    await sleep(900); // tiempo para que se abra la vista previa de la foto
  }
  await pasteText(wc, text);
}

// ---------- Asistente con IA: sugiere respuestas al mensaje seleccionado (no envía nada) ----------

function openAssistant(id, selection) {
  if (locked) return;
  const acc = findAccount(id || activeId);
  win.webContents.send('ui:ai', { text: String(selection || '').trim().slice(0, 4000), accountName: acc ? acc.name : '' });
}

async function openAssistantFromSelection() {
  const view = views.get(activeId);
  let selection = '';
  if (view) {
    try {
      selection = String(await view.webContents.executeJavaScript('String(window.getSelection())', true));
    } catch {
      selection = '';
    }
  }
  openAssistant(activeId, selection);
}

function assistantConfig() {
  const { settings } = store.get();
  return { hasKey: Boolean(assistant.decryptKey(settings.aiKey)), context: settings.aiContext || '' };
}

function saveAssistantConfig({ key, context } = {}) {
  const { settings } = store.get();
  if (typeof key === 'string' && key.trim()) {
    if (!/^sk-ant-[\w-]{20,}$/.test(key.trim())) return { ok: false, error: 'La clave debe empezar con "sk-ant-".' };
    settings.aiKey = assistant.encryptKey(key);
  }
  if (key === null) settings.aiKey = '';
  if (typeof context === 'string') settings.aiContext = context.slice(0, 6000);
  store.save();
  return { ok: true, ...assistantConfig() };
}

// ---------- Creador de estados y ofertas ----------
// La imagen se dibuja en la ventana principal; aquí solo se elige la foto y se guarda o se pega en el chat.

async function pickFlyerImage() {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Elegir foto del producto',
    properties: ['openFile'],
    filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }],
  });
  if (canceled || !filePaths[0]) return null;
  let image = await decodeImage(filePaths[0]);
  if (image.isEmpty()) return null;
  const { width, height } = image.getSize();
  if (Math.max(width, height) > 1600) image = width >= height ? image.resize({ width: 1600, quality: 'best' }) : image.resize({ height: 1600, quality: 'best' });
  return image.toDataURL();
}

function flyerImage(dataUrl) {
  return typeof dataUrl === 'string' && dataUrl.startsWith('data:image/png;base64,') ? nativeImage.createFromDataURL(dataUrl) : null;
}

async function saveFlyer(dataUrl) {
  const image = flyerImage(dataUrl);
  if (!image || image.isEmpty()) return { ok: false };
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Guardar imagen',
    defaultPath: `oferta-${new Date().toISOString().slice(0, 10)}.png`,
    filters: [{ name: 'Imagen PNG', extensions: ['png'] }],
  });
  if (canceled || !filePath) return { ok: false, canceled: true };
  fs.writeFileSync(filePath, image.toPNG());
  return { ok: true };
}

// Pega la imagen en el chat abierto: WhatsApp muestra su vista previa y tú decides si enviarla.
async function pasteFlyer(dataUrl) {
  const image = flyerImage(dataUrl);
  if (!image || image.isEmpty() || locked) return { ok: false };
  await copyImage(image);
  const view = views.get(activeId);
  if (!view) return { ok: true, copied: true };
  view.webContents.focus();
  view.webContents.paste();
  return { ok: true };
}

function showQuickMenu() {
  if (locked) return;
  const templates = store.get().templates;
  const preview = (text) => text.replace(/\s+/g, ' ').slice(0, 40) + (text.length > 40 ? '…' : '');
  const items = templates.map((t) => ({
    label: `${t.images && t.images.length ? '📷 ' : ''}${t.title} — ${preview(t.text)}`,
    click: () => insertTemplate(t),
  }));
  if (!items.length) items.push({ label: 'Aún no tienes respuestas rápidas', enabled: false });
  items.push({ type: 'separator' }, { label: 'Administrar respuestas rápidas…', click: openTemplatesDialog });
  Menu.buildFromTemplate(items).popup({ window: win });
}

async function pickTemplateImages() {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Agregar fotos (QR de Yape/Plin, cuentas, productos)',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg'] }],
  });
  if (canceled) return [];
  return filePaths.slice(0, MAX_TEMPLATE_IMAGES)
    .map((file) => media.importImage(file))
    .filter(Boolean)
    .map((name) => ({ name, thumb: media.thumbnail(name) }));
}

// Respuestas de ejemplo para pagos, la primera vez. El usuario les agrega su QR y sus datos.
const STARTER_TEMPLATES = [
  ['Yape', '{saludo} 😊 Puedes pagar por Yape escaneando el QR.\nNombre: (tu nombre)\nNúmero: (tu número)\nEnvíanos la captura del pago, por favor.'],
  ['Plin', '{saludo} 😊 Puedes pagar por Plin escaneando el QR.\nNombre: (tu nombre)\nNúmero: (tu número)\nEnvíanos la captura del pago, por favor.'],
  ['Cuentas bancarias', 'Nuestras cuentas:\nBCP: (número)  CCI: (número)\nInterbank: (número)  CCI: (número)\nTitular: (nombre)\nEnvíanos la constancia cuando hagas el depósito.'],
  ['Link de pago', 'Aquí tienes tu link de pago con tarjeta 💳:\n(pega aquí el link)\nAvísanos cuando lo completes.'],
  ['Datos para envío', 'Para enviar tu pedido necesitamos:\n• Nombre completo\n• DNI\n• Celular\n• Agencia de Shalom u Olva de destino (o dirección)'],
];

function seedTemplates() {
  const data = store.get();
  if (data.templatesSeeded) return;
  data.templatesSeeded = true;
  if (!data.templates.length) {
    data.templates = STARTER_TEMPLATES.map(([title, text], i) => ({ id: `inicio${i}`, title, text, images: [] }));
  }
  store.save();
}

function openTemplatesDialog() {
  if (!locked) win.webContents.send('ui:templates');
}

function saveTemplates(list) {
  if (!Array.isArray(list)) return { ok: false, error: 'Datos no válidos.' };
  const clean = list
    .map((t) => ({
      id: typeof t.id === 'string' && /^[a-z0-9]{1,20}$/.test(t.id) ? t.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: String(t.title || '').trim().slice(0, 40),
      text: String(t.text || '').slice(0, 2000),
      images: (Array.isArray(t.images) ? t.images : [])
        .filter((name) => typeof name === 'string' && media.exists(name))
        .slice(0, MAX_TEMPLATE_IMAGES),
    }))
    .filter((t) => t.text.trim() || t.images.length);
  if (clean.length > MAX_TEMPLATES) return { ok: false, error: `Máximo ${MAX_TEMPLATES} respuestas rápidas.` };
  for (const t of clean) if (!t.title) t.title = t.text.trim().slice(0, 20) || 'Foto';
  store.get().templates = clean;
  store.save();
  media.cleanup(clean.flatMap((t) => t.images));
  pushState();
  return { ok: true };
}

// ---------- Notificaciones con respuesta ----------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function showServiceNotification(id, payload) {
  const acc = findAccount(id);
  if (!acc) return;
  const vip = !locked && isVip(id, payload.title);
  notifier.show({
    kind: 'message',
    accountId: id,
    accountName: acc.name,
    notifId: payload.id,
    vip,
    title: locked ? 'Mensaje nuevo' : `${vip ? '⭐ VIP · ' : ''}${payload.title}`,
    body: locked ? 'Desbloquea MultiChat Pro para verlo' : payload.body,
    icon: locked ? '' : payload.icon,
    canReply: !locked,
  });
}

// Novedades de una versión (para el aviso de actualización).
function changesFor(version) {
  const entry = CHANGELOG.find((e) => e.version === version);
  return entry ? entry.items : [];
}

// Al abrir una versión nueva: aviso "Se actualizó a vX" (una sola vez).
function announceUpdated() {
  const { settings } = store.get();
  const version = app.getVersion();
  if (settings.lastVersion && settings.lastVersion !== version) {
    notifier.show({
      kind: 'updated',
      accountName: 'MultiChat Pro',
      title: `✓ Actualizada a la versión ${version}`,
      body: 'Mira las novedades haciendo clic en el logo de MultiChat Pro.',
      canReply: false,
    });
  }
  settings.lastVersion = version;
  store.save();
}

// Abre el chat del cliente que pagó: primero como un clic en su aviso de mensaje; si ese aviso ya no existe,
// busca el chat en la lista de chats de WhatsApp y lo abre. No escribe ni envía nada.
async function openPayChat(data) {
  const accountId = data.chatAccountId || data.accountId;
  const title = String(data.chat || data.title || '');
  if (!accountId || !findAccount(accountId) || !title || locked) { showTodayPayments(); return false; }
  showWindow();
  setActive(accountId);
  const view = views.get(accountId);
  if (!view) return false;
  const wc = view.webContents;
  const isOpen = async () => (await openChatTitle(wc)).toLowerCase() === title.toLowerCase();
  if (await isOpen()) return true;
  const notifId = data.chatNotifId ?? data.notifId;
  if (Number.isInteger(notifId)) {
    wc.send('notify-open', notifId);
    await sleep(900);
    if (await isOpen()) return true;
  }
  try {
    await wc.executeJavaScript(`(() => {
      const name = ${JSON.stringify(title)};
      const side = document.querySelector('#pane-side') || document;
      const span = [...side.querySelectorAll('span[title]')].find((s) => s.getAttribute('title') === name);
      if (!span) return false;
      const row = span.closest('[role="listitem"], [role="row"], [tabindex]') || span;
      for (const type of ['mousedown', 'mouseup', 'click']) row.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window }));
      return true;
    })()`, true);
  } catch { /* la cuenta queda abierta igual */ }
  await sleep(900);
  return isOpen();
}

// "✅ Confirmar pago": abre el chat del cliente y pega el mensaje de pago recibido (el vendedor presiona Enter).
const money2 = (n) => `S/ ${Number(n).toFixed(2)}`;
function confirmText(p) {
  const plantilla = store.get().settings.payConfirmText || '✅ ¡Recibimos tu pago de {monto} por {app}! Muchas gracias 🙌';
  return plantilla
    .replace(/\{monto\}/gi, money2(p.amount))
    .replace(/\{app\}/gi, p.app === 'BBVA' ? 'Plin' : p.app)
    .replace(/\{nombre\}/gi, String(p.name || '').replace(/\*/g, '').split(' ')[0]);
}
async function confirmPayment(data) {
  const abierto = await openPayChat(data);
  const view = views.get(data.chatAccountId || data.accountId);
  const texto = confirmText(data);
  if (!abierto || !view) {
    await copyText(texto);
    notifier.show({ kind: 'vip-info', accountName: 'MultiChat Pro', title: 'Mensaje copiado', body: 'No se pudo abrir el chat del cliente: ábrelo y pega con Ctrl+V.', canReply: false });
    return;
  }
  view.webContents.focus();
  await pasteText(view.webContents, texto);
}

// ---------- Aviso de celular desconectado: si Enlace Móvil se cierra, los Yape no llegan ----------
let phoneOffSince = 0;
let phoneOffWarnedAt = 0;
async function checkPhoneLink() {
  const { settings } = store.get();
  if (process.platform !== 'win32' || locked || !settings.paymentAlerts || settings.phoneWatch === false) return;
  const running = await payments.phoneLinkRunning();
  if (running === null) return;
  if (running) {
    if (!settings.phoneLinkSeen) { settings.phoneLinkSeen = true; store.save(); }
    if (phoneOffSince) {
      phoneOffSince = 0;
      notifier.show({ kind: 'vip-info', accountName: 'MultiChat Pro', title: '📱 Enlace Móvil conectado de nuevo', body: 'Los avisos de Yape y Plin vuelven a llegar.', canReply: false });
    }
    return;
  }
  // Solo si en esta PC ya se usó Enlace Móvil (si nunca se conectó, no se molesta).
  if (!settings.phoneLinkSeen) return;
  const now = Date.now();
  if (!phoneOffSince) phoneOffSince = now;
  if (now - phoneOffWarnedAt < 30 * 60 * 1000) return; // como mucho cada 30 minutos
  phoneOffWarnedAt = now;
  notifier.show({
    kind: 'phone-off',
    accountName: 'MultiChat Pro',
    title: '⚠ Enlace Móvil está cerrado',
    body: 'Los avisos de Yape y Plin del celular no van a llegar. Clic para abrir Enlace Móvil.',
    canReply: false,
  });
  if (settings.paymentVoice) sayAloud('Atención. Enlace Móvil está cerrado. Los Yape no van a llegar.');
}

function openFromNotification(data) {
  showWindow();
  if (data.kind === 'phone-off') { shell.openExternal('ms-phone:').catch(() => {}); return; }
  if (data.kind === 'agencias') { win.webContents.send('ui:agencias', { cambios: true }); return; }
  if (data.kind === 'payment' && data.chat && data.action === 'confirm') return confirmPayment(data);
  if (data.kind === 'payment' && data.chat) return openPayChat(data);
  if (data.kind === 'payment') return showTodayPayments();
  if (data.kind === 'update') return win.webContents.send('ui:update-ready', { version: data.version, items: changesFor(data.version) });
  if (data.kind === 'shipdata') return openShipTicket(shipwatch.byId(data.shipId));
  if (data.kind === 'agconfirm') return abrirTicketAgenciaConfirmada(data.agId);
  if (data.kind === 'shalompro') return enviarClaveShalomPro();
  if (data.kind === 'updated') return win.webContents.send('ui:about');
  if (data.kind === 'update-error') { shell.openExternal(updater.DOWNLOAD_PAGE).catch(() => {}); return; }
  if (!data.accountId || !findAccount(data.accountId)) return;
  setActive(data.accountId);
  if (data.notifId) views.get(data.accountId)?.webContents.send('notify-open', data.notifId);
}

// Corre dentro de la página: espera a que se abra el chat de la notificación y deja el cursor en la caja de mensaje.
// Solo en WhatsApp se puede comprobar que el chat abierto es el correcto (por su encabezado).
async function composeInPage(title, service) {
  const sleepInPage = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const composer = () => (service === 'whatsapp'
    ? document.querySelector('#main footer [contenteditable="true"]')
    : document.querySelector('#editable-message-text, .input-message-input[contenteditable="true"], [contenteditable="true"][role="textbox"], textarea'));
  const chatMatches = () => {
    if (service !== 'whatsapp' || !title) return false;
    const header = document.querySelector('#main header');
    return Boolean(header && norm(header.innerText).includes(norm(title)));
  };
  for (let i = 0; i < 30 && !(composer() && (service !== 'whatsapp' || chatMatches())); i++) await sleepInPage(100);
  const box = composer();
  if (!box) return { ready: false, verified: false };
  box.focus();
  return { ready: true, verified: chatMatches() };
}

// Responde desde la notificación. Solo se envía solo si se confirmó que el chat abierto es el
// del remitente; si no, se abre la app con la respuesta escrita para que el usuario la envíe.
async function replyFromNotification(data, text) {
  const acc = findAccount(data.accountId);
  const view = views.get(data.accountId);
  if (!acc || !view || locked || !text.trim()) return { sent: false };
  const wc = view.webContents;
  if (!win.isVisible()) setActive(acc.id);
  wc.send('notify-open', data.notifId);
  const script = `(${composeInPage.toString()})(${JSON.stringify(data.title)}, ${JSON.stringify(acc.service)})`;
  const result = await wc.executeJavaScript(script, true).catch(() => ({ ready: false, verified: false }));
  if (result.ready) {
    wc.focus();
    await pasteText(wc, text);
    await sleep(200);
  }
  if (result.ready && result.verified) {
    wc.sendInputEvent({ type: 'keyDown', keyCode: 'Enter' });
    wc.sendInputEvent({ type: 'char', keyCode: '\r' });
    wc.sendInputEvent({ type: 'keyUp', keyCode: 'Enter' });
    await sleep(700);
    const empty = await wc.executeJavaScript(
      "!(document.querySelector('#main footer [contenteditable=\"true\"]') || {}).innerText?.trim()", true,
    ).catch(() => false);
    if (empty) return { sent: true };
  }
  if (!result.ready) await copyText(text);
  showWindow();
  setActive(acc.id);
  return { sent: false };
}

// ---------- Tema claro / oscuro ----------

function applyTheme() {
  nativeTheme.themeSource = store.get().settings.theme;
}

function setTheme(theme) {
  store.get().settings.theme = theme;
  store.save();
  applyTheme();
  pushState();
}

// ---------- Recordatorios ----------

function reminders() {
  return store.get().reminders;
}

function saveReminder({ accountId, note, at }) {
  const date = new Date(at);
  if (!findAccount(accountId)) return { ok: false, error: 'Elige una cuenta.' };
  if (Number.isNaN(date.getTime()) || date.getTime() < Date.now() - 60_000) {
    return { ok: false, error: 'Elige una fecha y hora futura.' };
  }
  reminders().push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    accountId,
    note: String(note || '').trim().slice(0, 300),
    at: date.toISOString(),
  });
  reminders().sort((a, b) => a.at.localeCompare(b.at));
  store.save();
  pushState();
  return { ok: true };
}

function deleteReminder(id) {
  store.get().reminders = reminders().filter((r) => r.id !== id);
  store.save();
  pushState();
}

function checkReminders() {
  const now = new Date().toISOString();
  const due = reminders().filter((r) => r.at <= now);
  if (!due.length) return;
  for (const r of due) {
    const acc = findAccount(r.accountId);
    notifier.show({
      kind: 'reminder',
      accountId: r.accountId,
      accountName: acc ? acc.name : 'MultiChat Pro',
      title: '⏰ Recordatorio',
      body: locked ? 'Tienes un recordatorio pendiente' : (r.note || 'Revisar este chat'),
      canReply: false,
    });
  }
  store.get().reminders = reminders().filter((r) => r.at > now);
  store.save();
  pushState();
}

function openReminderDialog(accountId, note = '') {
  if (locked) return;
  win.webContents.send('ui:reminder', { accountId: accountId || activeId, note });
}

function showRemindersMenu() {
  if (locked) return;
  const items = reminders().map((r) => {
    const acc = findAccount(r.accountId);
    const when = new Date(r.at).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });
    const note = r.note ? ` — ${r.note.slice(0, 40)}${r.note.length > 40 ? '…' : ''}` : '';
    return {
      label: `${when} · ${acc ? acc.name : '¿?'}${note}`,
      submenu: [
        { label: 'Abrir cuenta', enabled: Boolean(acc && !acc.closed), click: () => setActive(r.accountId) },
        { label: 'Eliminar recordatorio', click: () => deleteReminder(r.id) },
      ],
    };
  });
  if (!items.length) items.push({ label: 'No tienes recordatorios pendientes', enabled: false });
  items.push({ type: 'separator' }, { label: 'Nuevo recordatorio…', click: () => openReminderDialog(activeId) });
  Menu.buildFromTemplate(items).popup({ window: win });
}

// ---------- Registro de ventas ----------

// ---------- Tickets de envío (ticketera) ----------

const CHANNEL_BY_SERVICE = { whatsapp: 'WhatsApp', messenger: 'Facebook', metabusiness: 'Facebook', instagram: 'Instagram' };

// ---------- Recordatorio de actualización pendiente ----------
// La versión nueva se descarga sola y se instala al abrir MultiChat. Quien nunca cierra la app se queda con la versión
// vieja, así que se le recuerda con suavidad: a los 2 días, luego cada 3 días, y desde la semana se pide actualizar
// (cada 4 horas, con "Actualizar ahora"). Nunca se cierra la app sin que la persona pulse el botón.
const DAY_MS = 24 * 60 * 60 * 1000;
const REMIND_FIRST = 2 * DAY_MS;
const REMIND_EVERY = 3 * DAY_MS;
const REQUIRED_AFTER = 7 * DAY_MS;
const REQUIRED_EVERY = 4 * 60 * 60 * 1000;
// Actualización obligatoria: la PC está muy atrasada (3 o más versiones de diferencia, p. ej. 1.10 → 1.13) o la
// versión nueva espera hace 10 días. Se avisa con una cuenta regresiva y se instala sola (pasa directo a la última
// versión). Si en ese momento se está usando la PC, espera a que deje de usarse un minuto.
const FORCE_AFTER = 10 * DAY_MS;
const FORCE_COUNTDOWN = 10 * 60; // segundos
const FORCE_IDLE = 60; // segundos sin tocar mouse ni teclado
let forcedShown = false;

function versionsBehind(latest) {
  const [a1, a2, a3] = String(latest).split('.').map(Number);
  const [b1, b2, b3] = app.getVersion().split('.').map(Number);
  if (a1 !== b1) return a1 > b1 ? 99 : 0;
  if (a2 !== b2) return Math.max(0, a2 - b2);
  return a3 > b3 ? 0.5 : 0; // solo arreglos pequeños
}

function mustUpdate(version, pending) {
  return versionsBehind(version) >= 3 || (pending && Date.now() - pending.since >= FORCE_AFTER);
}

// Instalación obligatoria: si la ventana está oculta o bloqueada, se hace sola cuando nadie usa la PC.
function forceInstallWhenIdle() {
  if (updater.MAC) return; // en Mac la descarga la hace la persona desde el aviso
  if (powerMonitor.getSystemIdleTime() >= 5 * 60) updater.installNow();
}

// Toda PC queda al día: si hay una versión descargada y nadie usa la PC hace 15 minutos (mouse y teclado quietos),
// se instala sola. MultiChat se cierra unos segundos y vuelve a abrirse con las cuentas. Mientras trabajas, nunca.
const IDLE_INSTALL = 15 * 60;
function instalarSiNoSeUsa() {
  if (updater.MAC || store.get().settings.autoUpdateIdle === false) return;
  if (updater.state.status !== 'ready' || !updater.isNewer(updater.state.version)) return;
  if (powerMonitor.getSystemIdleTime() < IDLE_INSTALL) return;
  updater.installNow();
}

// La descarga automática falló varias veces (antivirus, red de la empresa, disco lleno): se avisa una vez al día con
// la opción de bajar el instalador a mano. Instalarlo encima conserva las cuentas y ajustes.
function avisarFalloDescarga(state) {
  if (!state || state.status !== 'error' || (state.fallos || 0) < 3) return;
  const s = store.get().settings;
  if (Date.now() - (s.updateErrorNoticeAt || 0) < DAY_MS) return;
  s.updateErrorNoticeAt = Date.now();
  store.save();
  notifier.show({
    kind: 'update-error',
    accountName: 'MultiChat Pro',
    title: '⚠ MultiChat no pudo descargar su actualización',
    body: `Tienes la v${app.getVersion()}. Clic para bajar el instalador nuevo: se instala encima y conserva tus cuentas.`,
    canReply: false,
  });
}

function updateReminder() {
  const data = store.get();
  const pending = data.updatePending;
  if (pending && !updater.isNewer(pending.version)) {
    delete data.updatePending; // ya se actualizó
    store.save();
    return;
  }
  const st = updater.state;
  if (st.status !== 'ready' || !st.version) return;
  if (!pending) {
    data.updatePending = { version: st.version, since: Date.now(), lastNag: Date.now(), nags: 0 };
    store.save();
    if (versionsBehind(st.version) < 3) return;
  }
  if (pending.version !== st.version) {
    pending.version = st.version; // salió otra más nueva: se cuenta desde la primera que quedó pendiente
    store.save();
  }
  const age0 = Date.now() - pending.since;
  if (mustUpdate(st.version, pending)) {
    if (!win || win.isDestroyed() || !win.isVisible() || locked) {
      forceInstallWhenIdle();
      return;
    }
    if (forcedShown) return;
    forcedShown = true;
    win.webContents.send('ui:update-ready', {
      version: st.version, items: changesFor(st.version), mode: 'forced', days: Math.floor(age0 / DAY_MS),
      behind: versionsBehind(st.version) >= 3, current: app.getVersion(), seconds: FORCE_COUNTDOWN, mac: updater.MAC,
    });
    return;
  }
  if (!win || win.isDestroyed() || !win.isVisible() || locked) return;
  const now = Date.now();
  const age = now - pending.since;
  const sinceNag = now - pending.lastNag;
  let mode = null;
  if (age >= REQUIRED_AFTER) {
    if (sinceNag >= REQUIRED_EVERY || pending.nags === 0 || !pending.required) mode = 'required';
  } else if (age >= REMIND_FIRST && (pending.nags === 0 || sinceNag >= REMIND_EVERY)) {
    mode = 'reminder';
  }
  if (!mode) return;
  pending.lastNag = now;
  pending.nags = (pending.nags || 0) + 1;
  if (mode === 'required') pending.required = true;
  store.save();
  win.webContents.send('ui:update-ready', { version: st.version, items: changesFor(st.version), mode, days: Math.floor(age / DAY_MS), mac: updater.MAC });
}

function seedTicketProfiles() {
  const data = store.get();
  // Las PCs nuevas empiezan sin remitentes: cada negocio agrega el suyo (nombre, logo, QR, datos) la primera vez que
  // hace un ticket. Las PCs que ya tenían remitentes los conservan tal cual.
  if (!data.ticketProfilesSeeded) {
    data.ticketProfilesSeeded = true;
    store.save();
  }
  // Una vez: recorta los bordes en blanco de los logos subidos antes de la v1.2.2, para que salgan a su tamaño.
  if (!data.ticketLogosTrimmed) {
    data.ticketLogosTrimmed = true;
    for (const profile of data.ticketProfiles) if (profile.logo) ticketImages.trimStored(profile.logo);
    store.save();
  }
}

function ticketProfileView(profile) {
  return { ...profile, logoUrl: ticketImages.dataUrl(profile.logo), qrUrl: ticketImages.dataUrl(profile.qr) };
}

// Abre el panel del ticket con los datos detectados en el texto que el usuario seleccionó.
function openTicketFor(id, selection = '') {
  if (locked) return;
  const acc = findAccount(id || activeId);
  win.webContents.send('ticket:new', {
    accountId: acc ? acc.id : null,
    channel: acc ? CHANNEL_BY_SERVICE[acc.service] || 'WhatsApp' : 'WhatsApp',
    prefill: tickets.parseSelection(selection, sales.parseSelection(selection.replace(/[*_~]/g, ''))),
  });
}

// ---------- Formularios para pedir los datos de envío ----------

function shippingForms() {
  const settings = store.get().settings;
  // Los formularios guardados se respetan; las empresas nuevas (Marvisur, Flores, Cruz del Sur) toman el original.
  settings.shippingForms = { ...tickets.DEFAULT_FORMS, ...(settings.shippingForms || {}) };
  return settings.shippingForms;
}

// Pega el formulario de Shalom u Olva en el chat abierto; el usuario lo revisa y presiona Enter.
// Ese chat queda "esperando datos de envío": cuando el cliente responda, se avisa para abrir el ticket ya lleno.
async function pasteShippingForm(carrier) {
  const view = views.get(activeId);
  const text = shippingForms()[carrier];
  if (!view || locked || !text) return;
  view.webContents.focus();
  await pasteText(view.webContents, text);
  const chat = await openChatTitle(view.webContents);
  if (chat && shipwatch.start(activeId, chat, carrier)) pushState();
}

// ---------- Esperando datos de envío (ver shipwatch.js) ----------

// Nombre del chat abierto en WhatsApp (el del encabezado).
// ---------- Agencias Shalom enviadas a cada chat (para el ticket) ----------
const ENVIADAS_MS = 7 * DAY_MS;
function recordarAgenciasEnviadas(accountId, chat, agencias) {
  const data = store.get();
  const todas = data.agenciasEnviadas && typeof data.agenciasEnviadas === 'object' ? data.agenciasEnviadas : {};
  for (const [k, v] of Object.entries(todas)) if (!v || Date.now() - v.at > ENVIADAS_MS) delete todas[k];
  todas[`${accountId}|${String(chat).toLowerCase()}`] = {
    at: Date.now(),
    lista: agencias.map((a) => ({
      nombre: String(a.nombre || '').slice(0, 80), direccion: String(a.direccion || '').slice(0, 300), ubicacion: String(a.ubicacion || '').slice(0, 160),
    })),
  };
  const claves = Object.keys(todas);
  if (claves.length > 400) for (const k of claves.sort((a, b) => todas[a].at - todas[b].at).slice(0, claves.length - 400)) delete todas[k];
  data.agenciasEnviadas = todas;
  store.save();
}
// ---------- El cliente confirmó la agencia que le mandaste ----------
// Después de pegar agencias en un chat, si el cliente responde "sí, correcto", "la 2" o el nombre de una de ellas,
// avisa "✅ Vanessa confirmó Av. Grau · Imprimir ticket" y el ticket se abre lleno: la agencia elegida (destino y
// dirección) y el nombre, DNI y celular que el cliente escribió en el chat. Solo se lee el chat abierto.
const agConfirmadas = new Map(); // id -> { accountId, chat, prefill }
function claveEnviadas(accountId, chat) { return `${accountId}|${String(chat).toLowerCase()}`; }

// Qué agencia eligió el cliente según su mensaje (o null si no se sabe). lista: agencias que se le mandaron.
function agenciaElegida(lista, texto) {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const keycaps = { '1️⃣': 1, '2️⃣': 2, '3️⃣': 3, '4️⃣': 4, '5️⃣': 5, '6️⃣': 6, '7️⃣': 7, '8️⃣': 8, '9️⃣': 9, '🔟': 10 };
  for (const [k, n] of Object.entries(keycaps)) if (String(texto).includes(k) && lista[n - 1]) return lista[n - 1];
  const num = /(?:^|\b(?:la|el|opcion|agencia|numero|nro|n)\s*)(\d{1,2})\b/.exec(t);
  if (num && lista.length > 1 && lista[Number(num[1]) - 1]) return lista[Number(num[1]) - 1];
  const palabras = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/)
    .filter((w) => w.length >= 4 && !['agencia', 'shalom', 'calle', 'jiron', 'avenida'].includes(w));
  // La agencia cuyo nombre tiene más palabras en el mensaje ("la de grau", "castilla porfa"), si es una sola.
  const puntos = lista.map((a) => palabras(a.nombre).filter((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(t)).length);
  const max = Math.max(0, ...puntos);
  if (max > 0 && puntos.filter((x) => x === max).length === 1) return lista[puntos.indexOf(max)];
  return lista.length === 1 ? lista[0] : null;
}

function revisarConfirmacionAgencia(accountId, chat, msgs) {
  const data = store.get();
  const e = (data.agenciasEnviadas || {})[claveEnviadas(accountId, chat)];
  if (!e || e.avisado || Date.now() - e.at > DAY_MS || !Array.isArray(msgs)) return;
  // Mensaje de agencias que mandaste (el último) y lo que el cliente escribió después.
  let desde = -1;
  msgs.forEach((m, i) => { if (m.out && /agencias? shalom (en|mas cercanas)/i.test(m.text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''))) desde = i; });
  if (desde < 0) return;
  const respuestas = msgs.slice(desde + 1).filter((m) => !m.out).map((m) => m.text);
  if (!respuestas.length) return;
  const elegida = respuestas.map((r) => agenciaElegida(e.lista, r)).filter(Boolean).pop() || null;
  const confirma = respuestas.some((r) => shipwatch.CONFIRM.test(r));
  if (!confirma && !(elegida && e.lista.length > 1)) return;
  if (!elegida && e.lista.length !== 1) return; // dijo "sí" pero mandaste varias: se elige en el ticket
  e.avisado = true;
  store.save();
  // Datos del cliente escritos en el chat (antes o después de la agencia).
  const delCliente = msgs.filter((m) => !m.out).map((m) => m.text).slice(-15).join('\n');
  const leidos = tickets.parseSelection(delCliente, {}, 'Shalom');
  const prefill = { name: leidos.name, dni: leidos.dni, phone: leidos.phone };
  for (const k of Object.keys(prefill)) if (!prefill[k]) delete prefill[k];
  const ag = elegida || e.lista[0];
  Object.assign(prefill, { carrier: 'Shalom', destination: ag.ubicacion || ag.nombre, address: ag.direccion });
  const id = Date.now().toString(36);
  agConfirmadas.set(id, { accountId, chat, prefill });
  const acc = findAccount(accountId);
  const faltan = tickets.missingFields(prefill, 'Shalom');
  notifier.show({
    kind: 'agconfirm',
    agId: id,
    accountId,
    accountName: acc ? acc.name : 'MultiChat Pro',
    title: `✅ ${prefill.name || chat} confirmó la agencia ${ag.nombre}`,
    body: faltan.length ? `Clic para abrir el ticket. Falta: ${faltan.join(', ')}.` : 'Clic para abrir el ticket ya lleno e imprimir.',
    canReply: false,
  });
}

function chatMsgsScript() {
  return `(() => {
    const main = document.querySelector('#main');
    if (!main) return null;
    const head = main.querySelector('header');
    const el = head && (head.querySelector('span[title]') || head.querySelector('span[dir="auto"]'));
    const title = el ? (el.getAttribute('title') || el.textContent || '').trim() : '';
    let nodes = [...main.querySelectorAll('div[data-id]')].filter((n) => !n.parentElement || !n.parentElement.closest('div[data-id]'));
    const msgs = nodes.slice(-40).map((n) => {
      const id = n.getAttribute('data-id') || '';
      const out = id.startsWith('true_');
      const copy = n.querySelector('[data-pre-plain-text]');
      const sel = (copy && copy.querySelector('.selectable-text')) || n.querySelector('.selectable-text');
      return { out, text: ((sel && sel.innerText) || (copy && copy.innerText) || '').slice(0, 3000) };
    }).filter((m) => m.text);
    return { title, msgs };
  })()`;
}

// Cada 3 s, solo si en la cuenta que estás viendo hay agencias enviadas hoy sin confirmar.
async function pollAgenciaConfirmada() {
  if (locked || !activeId || !win || !win.isVisible()) return;
  const acc = findAccount(activeId);
  if (!acc || acc.service !== 'whatsapp') return;
  const env = store.get().agenciasEnviadas || {};
  if (!Object.entries(env).some(([k, v]) => k.startsWith(`${activeId}|`) && v && !v.avisado && Date.now() - v.at < DAY_MS)) return;
  const view = views.get(activeId);
  if (!view) return;
  let r = null;
  try { r = await view.webContents.executeJavaScript(chatMsgsScript(), true); } catch { return; }
  if (r && r.title) revisarConfirmacionAgencia(activeId, r.title, r.msgs);
}

function abrirTicketAgenciaConfirmada(id) {
  const c = agConfirmadas.get(id);
  if (!c) return;
  showWindow();
  openPayChat({ accountId: c.accountId, chat: c.chat }).catch(() => {}).finally(() => {
    const acc = findAccount(c.accountId);
    win.webContents.send('ticket:new', { accountId: c.accountId, channel: acc ? CHANNEL_BY_SERVICE[acc.service] || 'WhatsApp' : 'WhatsApp', prefill: c.prefill, missing: tickets.missingFields(c.prefill, 'Shalom') });
  });
}

async function agenciasEnviadas(accountId) {
  const id = accountId || activeId;
  const view = views.get(id);
  if (!view) return null;
  const chat = await openChatTitle(view.webContents);
  const e = chat && (store.get().agenciasEnviadas || {})[`${id}|${chat.toLowerCase()}`];
  return e && Date.now() - e.at < ENVIADAS_MS ? { chat, at: e.at, lista: e.lista } : null;
}

async function openChatTitle(wc) {
  try {
    return String(await wc.executeJavaScript(`(() => {
      const head = document.querySelector('#main header');
      if (!head) return '';
      const el = head.querySelector('span[title]') || head.querySelector('[dir="auto"]');
      return el ? (el.getAttribute('title') || el.textContent || '') : '';
    })()`, true) || '').trim();
  } catch {
    return '';
  }
}

// Primeras líneas de los formularios (para encontrar en el chat el último formulario enviado).
function formMarkers() {
  return Object.values(shippingForms())
    .map((f) => String(f).split('\n')[0].replace(/[*_~]/g, '').replace(/[^\p{L}\p{N} ]/gu, '').trim())
    .filter((line) => line.length > 6);
}

// Lee del chat abierto SOLO lo escrito después del último formulario de envío que mandaste en ese chat.
// Cada mensaje de WhatsApp Web lleva data-id "true_…" (tuyo) o "false_…" (del cliente) y data-pre-plain-text
// ("[10:03 p. m., 6/11/2026] Melisa: "); si eso cambiara, se usan las clases message-out / message-in.
function pageTextsScript(markers) {
  return `(() => {
    const main = document.querySelector('#main');
    if (!main) return null;
    const head = main.querySelector('header');
    const el = head && (head.querySelector('span[title]') || head.querySelector('span[dir="auto"]') || head.querySelector('[dir="auto"]'));
    const title = el ? (el.getAttribute('title') || el.textContent || '').trim() : '';
    const clean = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    const markers = ${JSON.stringify(markers)}.map(clean);
    let nodes = [...main.querySelectorAll('div[data-id]')].filter((n) => !n.parentElement || !n.parentElement.closest('div[data-id]'));
    if (!nodes.length) nodes = [...main.querySelectorAll('.message-in, .message-out')];
    const msgs = nodes.map((n) => {
      const id = n.getAttribute('data-id') || '';
      const out = id.startsWith('true_') || (!id.startsWith('false_') && Boolean(n.matches('.message-out') || n.querySelector('.message-out')));
      const copy = n.querySelector('[data-pre-plain-text]');
      const sel = (copy && copy.querySelector('.selectable-text')) || n.querySelector('.selectable-text');
      const text = (sel && sel.innerText) || (copy && copy.innerText) || '';
      return { id, out, text, pre: copy ? copy.getAttribute('data-pre-plain-text') || '' : '' };
    }).filter((m) => m.text);
    let start = -1;
    msgs.forEach((m, i) => {
      if (!m.out) return;
      const t = clean(m.text);
      if (/datos para tu envio|por favor completa y envianos/.test(t) || markers.some((k) => k && t.includes(k))) start = i;
    });
    const debug = { title, messages: msgs.length, mine: msgs.filter((m) => m.out).length, theirs: msgs.filter((m) => !m.out).length, formFound: start >= 0 };
    if (start < 0) return { title, texts: null, debug };
    const form = msgs[start];
    const after = msgs.slice(start + 1);
    return {
      title,
      formId: form.id || form.pre + form.text.slice(0, 40),
      formCarrier: /olva/.test(clean(form.text)) ? 'Olva' : 'Shalom',
      formPre: form.pre,
      texts: after.filter((m) => !m.out).map((m) => m.text),
      outTexts: after.filter((m) => m.out).map((m) => m.text),
      debug,
    };
  })()`;
}

// Formularios ya atendidos (impresos), para no volver a avisar al abrir otra vez ese chat. Solo en memoria.
const finishedForms = new Set();

// ¿El formulario se mandó hoy? Por la fecha de data-pre-plain-text ("[10:01 p. m., 6/11/2026] Yo: ").
function formIsRecent(pre) {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(String(pre || ''));
  if (!m) return true;
  const now = new Date();
  const [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const sameDay = (day, month) => y === now.getFullYear() && month === now.getMonth() + 1 && Math.abs(day - now.getDate()) <= 1;
  return sameDay(a, b) || sameDay(b, a);
}

async function readShipChat(view) {
  try {
    return await view.webContents.executeJavaScript(pageTextsScript(formMarkers()), true);
  } catch {
    return null;
  }
}

// En las cuentas de WhatsApp cargadas, el chat abierto: si ahí está el formulario de envío que mandaste hoy, ese chat
// queda esperando datos (aunque el formulario no se haya pegado con el botón 📝).
// Para ahorrar: la cuenta que se está viendo se revisa cada 3 s; las demás solo si esperan datos, cada 9 s.
let shipTick = 0;
async function pollShipChats() {
  if (locked || screensaver.isBlack()) return; // con la pantalla en negro no se revisan chats (menos trabajo)
  shipTick += 1;
  for (const acc of openAccounts()) {
    if (acc.service !== 'whatsapp') continue;
    const view = views.get(acc.id);
    if (!view) continue;
    // Con MultiChat en primer plano se revisa cada 3 s; si estás en otro programa, cada 9 s (menos procesador).
    const visible = acc.id === activeId && win && win.isVisible() && !win.isMinimized() && (win.isFocused() || shipTick % 3 === 0);
    if (!visible && (shipTick % 3 !== 0 || !shipwatch.forAccount(acc.id).length)) continue;
    const result = await readShipChat(view);
    if (!result || !result.texts || !result.title) continue;
    let entry = shipwatch.find(acc.id, result.title);
    if (!entry && !finishedForms.has(result.formId) && formIsRecent(result.formPre)) {
      entry = shipwatch.start(acc.id, result.title, result.formCarrier);
      if (entry) entry.formId = result.formId;
      pushState();
    }
    if (entry) announceShip(shipwatch.setPageTexts(entry, result.texts, result.outTexts));
  }
}

// ⚙ → Ventas y envíos → "Revisar lectura de datos de envío": muestra qué lee la app del chat abierto.
async function showShipDebug() {
  const view = views.get(activeId);
  const result = view ? await readShipChat(view) : null;
  const d = result && result.debug;
  const data = result && result.texts ? tickets.parseSelection(result.texts.join('\n'), {}, result.formCarrier) : null;
  const official = result && result.outTexts ? result.outTexts.map((t) => tickets.parseShalomAgency(t)).filter(Boolean).pop() : null;
  const entry = result && result.title ? shipwatch.find(activeId, result.title) : null;
  dialog.showMessageBox(win, {
    type: 'info',
    title: 'Lectura de datos de envío',
    message: !d ? 'No se encontró un chat abierto en esta cuenta.' : `Chat: ${d.title || '(sin nombre)'}`,
    detail: d ? [
      `Mensajes en pantalla: ${d.messages} (tuyos ${d.mine}, del cliente ${d.theirs})`,
      `Formulario de envío encontrado: ${d.formFound ? `sí (${result.formCarrier})` : 'no'}`,
      `Esperando datos: ${entry ? `sí (${entry.stage === 'confirmar' ? 'por confirmar' : 'esperando'})` : 'no'}`,
      data ? `Datos leídos: ${Object.entries(data).map(([k, v]) => `${k}: ${v}`).join(' · ') || '(ninguno todavía)'}` : '',
      official ? `Ficha oficial Shalom: ${Object.values(official).join(' · ')}` : '',
      '',
      'Si algo no se lee bien, envía una captura de esta ventana al creador.',
    ].filter((l) => l !== '').join('\n') : '',
  });
}

function announceShip(event) {
  if (!event || locked) return;
  const { entry, missing } = event;
  const acc = findAccount(entry.accountId);
  const name = entry.data.name || entry.chat;
  const carrier = entry.data.carrier || entry.carrier;
  const confirmed = event.kind === 'confirmed';
  notifier.show({
    kind: 'shipdata',
    shipId: entry.id,
    confirmed,
    accountId: entry.accountId,
    accountName: acc ? acc.name : 'MultiChat Pro',
    title: confirmed ? `✅ ${name} confirmó sus datos · ${carrier}` : `📦 ${name} envió sus datos · ${carrier}`,
    body: missing.length
      ? `Falta: ${missing.join(', ')}. Abre el ticket para revisar.`
      : confirmed ? 'Listo para imprimir.'
        : entry.official ? 'Con los datos oficiales de la agencia Shalom. Revisa, mándale para confirmar e imprime.'
          : 'Datos completos: revisa, mándale para confirmar e imprime.',
    canReply: false,
  });
  pushState();
}

// Abre el ticket con los datos que mandó el cliente, en su cuenta.
function openShipTicket(entry) {
  if (!entry || locked) return;
  showWindow();
  const acc = findAccount(entry.accountId);
  if (acc) setActive(acc.id);
  win.webContents.send('ticket:new', {
    accountId: acc ? acc.id : null,
    channel: acc ? CHANNEL_BY_SERVICE[acc.service] || 'WhatsApp' : 'WhatsApp',
    prefill: { ...entry.data, carrier: entry.data.carrier || entry.carrier },
    missing: tickets.missingFields(entry.data, entry.data.carrier || entry.carrier),
  });
}

// Mensaje "Opciones de envío" (informativo: el chat NO queda esperando datos).
function shippingInfo() {
  const settings = store.get().settings;
  if (typeof settings.shippingInfo !== 'string' || !settings.shippingInfo.trim()) {
    // La PC con el remitente Fertisem recibe su propio texto; las demás, la plantilla general.
    const fertisem = store.get().ticketProfiles.some((p) => /fertisem/i.test(`${p.name} ${p.sender}`));
    settings.shippingInfo = fertisem ? tickets.FERTISEM_INFO : tickets.DEFAULT_INFO;
    store.save();
  }
  return settings.shippingInfo;
}

async function pasteShippingInfo() {
  const view = views.get(activeId);
  if (!view || locked) return;
  view.webContents.focus();
  await pasteText(view.webContents, shippingInfo());
}

function shippingFormItems() {
  return [
    { label: '📋 Opciones de envío (para que el cliente elija)', click: () => pasteShippingInfo() },
    { label: '🏢 Buscar agencias Shalom por lugar…', click: () => win.webContents.send('ui:agencias', { carrier: 'Shalom' }) },
    { label: '🏢 Buscar agencias Olva (tiendas y agentes)…', click: () => win.webContents.send('ui:agencias', { carrier: 'Olva' }) },
    { type: 'separator' },
    { label: 'Formulario Shalom (agencia)', click: () => pasteShippingForm('Shalom') },
    { label: 'Formulario Olva (domicilio)', click: () => pasteShippingForm('Olva') },
    { label: 'Otras empresas', submenu: tickets.FORM_CARRIERS.filter((c) => !['Shalom', 'Olva'].includes(c)).map((c) => ({ label: `Formulario ${c} (agencia)`, click: () => pasteShippingForm(c) })) },
    { type: 'separator' },
    { label: 'Editar formularios…', click: () => win.webContents.send('ui:forms') },
  ];
}

function saveShippingForms(forms) {
  if (!forms || typeof forms !== 'object') return { ok: false, error: 'Datos no válidos.' };
  const clean = {};
  for (const carrier of tickets.FORM_CARRIERS) {
    clean[carrier] = String(forms[carrier] || '').slice(0, 2000).trim() || tickets.DEFAULT_FORMS[carrier];
  }
  store.get().settings.shippingForms = clean;
  if (typeof forms[tickets.INFO_KEY] === 'string') {
    store.get().settings.shippingInfo = forms[tickets.INFO_KEY].slice(0, 3000).trim() || tickets.DEFAULT_INFO;
  }
  store.save();
  return { ok: true };
}

async function openTicketFromSelection() {
  const view = views.get(activeId);
  let selection = '';
  if (view) {
    try {
      selection = String(await view.webContents.executeJavaScript('String(window.getSelection())', true));
    } catch {
      selection = '';
    }
  }
  openTicketFor(activeId, selection);
}

// Dibuja el ticket en una ventana oculta con la medida del papel: 72 × 297 mm, siempre la misma.
// Con la hoja igual a la de la ticketera, el ticket empieza arriba (sin espacio en blanco).
async function renderTicketWindow(ticket) {
  const profiles = store.get().ticketProfiles;
  const profile = profiles.find((p) => p.id === ticket.profileId) || profiles[0] || {};
  const page = new BrowserWindow({ show: false, width: 320, height: 1200, webPreferences: { sandbox: true, contextIsolation: true } });
  await page.loadFile(path.join(__dirname, '..', 'ui', 'ticket.html'));
  await page.webContents.executeJavaScript(`
    renderTicket(document.getElementById('page'), ${JSON.stringify(ticket)}, ${JSON.stringify(ticketProfileView(profile))});
    Promise.all([...document.images].map((img) => img.complete ? 1 : new Promise((r) => { img.addEventListener('load', r); img.addEventListener('error', r); })));
  `);
  const heightMm = tickets.PAGE_MM.height;
  return { page, heightMm };
}

// Imprime (con el diálogo de Windows para elegir la ticketera) o guarda el ticket en PDF.
// `printer`: nombre de la ticketera para imprimir directo (sin diálogo); vacío = mostrar el diálogo de Windows.
// No se guarda ningún dato del destinatario: solo se imprime.
async function printTicket(input, { pdf = false, printer = '', reprint = false, editId = '' } = {}) {
  const ticket = tickets.sanitizeTicket(input || {});
  if (!ticket.name) return { ok: false, error: 'Escribe el nombre del destinatario.' };
  const { page, heightMm } = await renderTicketWindow(ticket);
  let result;
  try {
    if (pdf) {
      const data = await page.webContents.printToPDF({
        pageSize: { width: tickets.PAGE_MM.width / 25.4, height: heightMm / 25.4 },
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        printBackground: true,
        preferCSSPageSize: true,
      });
      const safeName = ticket.name.replace(/[^\w áéíóúñÁÉÍÓÚÑ-]/g, '').trim().replace(/\s+/g, '-').slice(0, 40) || 'cliente';
      const { canceled, filePath } = await dialog.showSaveDialog(win, {
        title: 'Guardar ticket en PDF',
        defaultPath: `ticket-${ticket.carrier.toLowerCase()}-${safeName}.pdf`,
        filters: [{ name: 'PDF', extensions: ['pdf'] }],
      });
      if (canceled || !filePath) return { ok: false, canceled: true };
      fs.writeFileSync(filePath, data);
      result = { ok: true, file: filePath };
    } else {
      const printers = await page.webContents.getPrintersAsync();
      const device = printers.find((p) => p.name === printer);
      if (printer && !device) return { ok: false, error: `No se encuentra la impresora "${printer}". Revisa que esté conectada.` };
      result = await new Promise((resolve) => {
        page.webContents.print({
          silent: Boolean(device),
          deviceName: device ? device.name : undefined,
          printBackground: true,
          margins: { marginType: 'none' },
          pageSize: { width: Math.round(tickets.PAGE_MM.width * 1000), height: Math.round(heightMm * 1000) },
        }, (success, reason) => resolve(success ? { ok: true } : { ok: false, canceled: reason === 'Print job canceled', error: reason }));
      });
    }
  } finally {
    page.destroy();
  }
  store.get().settings.lastTicketProfile = ticket.profileId;
  if (!pdf && result.ok) store.get().settings.ticketPrinter = printer;
  store.save();
  // Historial de impresiones del día (se borra solo al día siguiente); una reimpresión no se anota de nuevo.
  if (result.ok && !reprint) {
    // Se guarda también el chat abierto al imprimir, para {pedido} en las respuestas rápidas.
    let chat = '';
    let chatAccountId = activeId;
    const view = views.get(activeId);
    if (view && !locked) chat = await openChatTitle(view.webContents);
    if (!editId || !paylog.updatePrint(String(editId), ticket, { pdf })) {
      paylog.addPrint(ticket, { pdf, chat, accountId: chatAccountId });
      try { ventasmapa.registrar(ticket); } catch { /* el mapa es opcional */ }
    }
    pushPayments();
    // Ticket Shalom nuevo (impreso o en PDF): se abre Shalom Pro para registrarlo (se puede apagar en ⚙).
    // No se repite si el ticket ya tiene N° de orden (ya está registrado) o si ese DNI se registró hace poco.
    const mismoDni = proPendiente && proPendiente.datos.dni && proPendiente.datos.dni === String(ticket.dni || '').replace(/\D/g, '') && Date.now() - proPendiente.at < 60 * 60_000;
    if (!editId && ticket.carrier === 'Shalom' && !String(ticket.orderNumber || '').trim() && store.get().settings.shalomProAuto !== false && !mismoDni) {
      setTimeout(() => llenarShalomPro(ticket, { chat, accountId: chatAccountId }).catch(() => {}), 300);
    }
    for (const e of shipwatch.doneFor(ticket)) if (e.formId) finishedForms.add(e.formId);
    pushState();
  }
  return result;
}

// Lista del día para el panel "Impresiones de hoy" (lo justo para mostrar; el ticket completo queda para reimprimir).
function printsState() {
  const prints = locked ? [] : paylog.read().prints;
  const count = (test) => prints.filter(test).length;
  return {
    total: prints.length,
    shalom: count((p) => p.ticket.carrier === 'Shalom'),
    olva: count((p) => p.ticket.carrier === 'Olva'),
    others: count((p) => p.ticket.carrier !== 'Shalom' && p.ticket.carrier !== 'Olva'),
    list: prints.map(({ id, at, pdf, ticket, editedAt }) => ({
      id,
      at,
      pdf,
      edited: Boolean(editedAt),
      carrier: ticket.carrier,
      name: ticket.name,
      place: [ticket.destination, ticket.agent, ticket.district].filter(Boolean).join(' · ') || ticket.address || '',
      orderNumber: ticket.orderNumber,
      dni: ticket.dni || '',
      phone: ticket.phone || '',
      operation: ticket.operation || '',
      payInfo: ticket.payInfo || '',
    })),
  };
}

async function reprintTicket(id) {
  const saved = paylog.findPrint(String(id));
  if (!saved) return { ok: false, error: 'Ese ticket ya no está en el historial de hoy.' };
  return printTicket(saved.ticket, { printer: store.get().settings.ticketPrinter || '', reprint: true });
}

// Abre imágenes que nativeImage no lee (WebP, GIF, BMP) con Chromium y las pasa a PNG.
async function decodeImage(file) {
  const image = nativeImage.createFromPath(file);
  if (!image.isEmpty()) return image;
  const page = new BrowserWindow({ show: false, webPreferences: { sandbox: true, contextIsolation: true } });
  try {
    await page.loadURL(pathToFileURL(file).href);
    const dataUrl = await page.webContents.executeJavaScript(`(async () => {
      const img = document.querySelector('img');
      if (!img) return '';
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return canvas.toDataURL('image/png');
    })()`);
    return dataUrl ? nativeImage.createFromDataURL(dataUrl) : image;
  } catch {
    return image;
  } finally {
    page.destroy();
  }
}

async function pickTicketImage(kind) {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Elegir imagen (logo o QR)',
    properties: ['openFile'],
    filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'] }],
  });
  if (canceled || !filePaths[0]) return null;
  const name = ticketImages.importImage(await decodeImage(filePaths[0]), { trim: kind === 'logo' });
  if (!name) return null;
  const { width, height } = ticketImages.load(name).getSize();
  return { name, url: ticketImages.dataUrl(name), width, height };
}

function saveTicketProfiles(list) {
  if (!Array.isArray(list) || !list.length) return { ok: false, error: 'Agrega al menos un remitente (tu empresa).' };
  const clean = list.slice(0, 20).map((p) => tickets.sanitizeProfile(p || {}, ticketImages));
  store.get().ticketProfiles = clean;
  store.save();
  ticketImages.cleanup(clean.flatMap((p) => [p.logo, p.qr]).filter(Boolean));
  return { ok: true };
}

// ---------- Envíos (Shalom / Olva) ----------

function shipmentView(sale) {
  return { ...sale, receiptThumb: sale.receipt ? receipts.thumbnail(sale.receipt) : null };
}

function saveSaleAndRefresh(sale) {
  const result = sales.save(sale);
  if (result.ok) receipts.cleanup(sales.usedReceipts());
  pushState();
  return result;
}

async function attachReceipt(id) {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Foto de la boleta o guía de envío',
    properties: ['openFile'],
    filters: [{ name: 'Imágenes', extensions: ['png', 'jpg', 'jpeg'] }],
  });
  if (canceled || !filePaths[0]) return null;
  const name = receipts.importImage(filePaths[0]);
  if (!name) return null;
  const result = sales.updateShipment(id, { receipt: name });
  receipts.cleanup(sales.usedReceipts());
  return result.ok ? shipmentView(result.sale) : null;
}

function trackShipment(id) {
  const sale = sales.get(id);
  if (!sale) return { ok: false };
  const url = store.get().settings.trackingUrls[sale.carrier];
  if (!url) return { ok: false, needUrl: sale.carrier === 'Shalom' || sale.carrier === 'Olva', carrier: sale.carrier };
  if (sale.orderNumber) copyText(sale.orderNumber);
  if (!safeOpenExternal(url)) return { ok: false, needUrl: true, carrier: sale.carrier };
  return { ok: true, copied: Boolean(sale.orderNumber) };
}

function setTrackingUrl(carrier, url) {
  const clean = String(url || '').trim();
  if (!['Shalom', 'Olva'].includes(carrier)) return { ok: false, error: 'Empresa no válida.' };
  if (clean && !/^https?:\/\/[^\s]+$/i.test(clean)) return { ok: false, error: 'Pega la dirección completa, por ejemplo https://…' };
  store.get().settings.trackingUrls[carrier] = clean;
  store.save();
  return { ok: true };
}

function shippingMessage(sale) {
  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 12 ? 'Buenos días' : hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const firstName = sale.customer.split(' ')[0] || '';
  const url = store.get().settings.trackingUrls[sale.carrier];
  const lines = [`${greeting}${firstName ? ` ${firstName}` : ''} 👋`];
  if (sale.carrier === 'Recojo en tienda') {
    lines.push('Tu pedido ya está listo para recoger en tienda 🏪');
  } else {
    lines.push(`Tu pedido fue enviado por ${sale.carrier} 🚚`);
    if (sale.orderNumber) lines.push(`N° de orden: ${sale.orderNumber}`);
    if (sale.destination) lines.push(`Destino: ${sale.destination}`);
    if (url) lines.push(`Puedes rastrearlo aquí: ${url}`);
    if (sale.receipt) lines.push('Te adjuntamos la foto de la boleta.');
  }
  lines.push('¡Gracias por tu compra! 🐾');
  return lines.join('\n');
}

// Espera (en la página de WhatsApp) a que el chat esté abierto y listo para escribir.
async function waitForComposer(wc, timeout) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const ready = await wc.executeJavaScript(
      "(() => { const box = document.querySelector('#main footer [contenteditable=\"true\"]'); if (box) box.focus(); return Boolean(box); })()", true,
    ).catch(() => false);
    if (ready) return true;
    await sleep(500);
  }
  return false;
}

// Pega la boleta y el mensaje de envío en el chat del cliente. El usuario revisa y presiona Enter.
// Si la venta tiene celular y es WhatsApp, abre ese chat con el enlace oficial de WhatsApp.
async function sendShipmentToCustomer(id) {
  const sale = sales.get(id);
  if (!sale || locked) return { ok: false, error: 'Venta no encontrada.' };
  const acc = openAccounts().find((a) => a.name === sale.account) || findAccount(activeId);
  if (!acc) return { ok: false, error: 'Abre la cuenta de WhatsApp de esta venta.' };
  setActive(acc.id);
  const wc = views.get(acc.id).webContents;
  let openedChat = false;
  if (acc.service === 'whatsapp' && sale.phone) {
    const phone = sale.phone.length === 9 ? `51${sale.phone}` : sale.phone;
    await wc.loadURL(`https://web.whatsapp.com/send?phone=${phone}`).catch(() => {});
    openedChat = await waitForComposer(wc, 25_000);
  }
  wc.focus();
  const image = sale.receipt ? receipts.load(sale.receipt) : null;
  if (image) {
    await copyImage(image);
    wc.paste();
    await sleep(900);
  }
  await pasteText(wc, shippingMessage(sale));
  return { ok: true, openedChat };
}

async function exportSales() {
  const date = new Date().toISOString().slice(0, 10);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Exportar ventas a Excel',
    defaultPath: `ventas-${date}.csv`,
    filters: [{ name: 'Excel (CSV)', extensions: ['csv'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, sales.toCsv());
  shell.showItemInFolder(filePath);
  return true;
}

// ---------- Copia de seguridad ----------

const SAFE_ID = /^[a-z]+-[a-z0-9]+$/;

async function exportBackup() {
  const date = new Date().toISOString().slice(0, 10);
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Exportar configuración',
    defaultPath: `multichat-pro-${date}.json`,
    filters: [{ name: 'Copia de MultiChat Pro', extensions: ['json'] }],
  });
  if (canceled || !filePath) return;
  const data = store.get();
  const backup = {
    app: APP_NAME,
    version: app.getVersion(),
    exportedAt: new Date().toISOString(),
    accounts: data.accounts,
    templates: data.templates,
    settings: { ...data.settings, shalomProLogin: undefined, rapifacLogin: undefined, rapifacLogins: undefined, facturacion: undefined },
  };
  fs.writeFileSync(filePath, JSON.stringify(backup, null, 2));
  dialog.showMessageBox(win, {
    type: 'info',
    title: 'Copia de seguridad',
    message: 'Configuración exportada.',
    detail: 'Incluye tus pestañas (nombres, colores, ajustes), respuestas rápidas y configuración.\nNo incluye las sesiones de WhatsApp ni la contraseña.',
  });
}

async function importBackup() {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Importar configuración',
    properties: ['openFile'],
    filters: [{ name: 'Copia de MultiChat Pro', extensions: ['json'] }],
  });
  if (canceled || !filePaths[0]) return;
  let backup;
  try {
    backup = JSON.parse(fs.readFileSync(filePaths[0], 'utf8'));
    if (backup.app !== APP_NAME || !Array.isArray(backup.accounts)) throw new Error('formato');
  } catch {
    dialog.showMessageBox(win, { type: 'error', title: 'Importar', message: 'El archivo no es una copia válida de MultiChat Pro.' });
    return;
  }
  const data = store.get();
  let added = 0;
  for (const a of backup.accounts) {
    if (!a || !SAFE_ID.test(a.id) || !SERVICES[a.service] || findAccount(a.id)) continue;
    data.accounts.push({
      id: a.id,
      service: a.service,
      name: String(a.name || SERVICES[a.service].short).slice(0, 40),
      keepAlive: Boolean(a.keepAlive),
      muted: Boolean(a.muted),
      closed: Boolean(a.closed),
      tag: TAG_COLORS.some(([, c]) => c === a.tag) ? a.tag : null,
      zoom: ZOOM_STEPS.includes(a.zoom) ? a.zoom : 1,
    });
    added++;
  }
  const templates = Array.isArray(backup.templates) ? backup.templates : [];
  const known = new Set(data.templates.map((t) => t.id));
  saveTemplates([...data.templates, ...templates.filter((t) => t && !known.has(t.id))].slice(0, MAX_TEMPLATES));
  if (backup.settings && typeof backup.settings === 'object') {
    for (const [key, value] of Object.entries(store.DEFAULTS.settings)) {
      if (key !== 'dnd' && typeof backup.settings[key] === typeof value) data.settings[key] = backup.settings[key];
    }
  }
  store.save();
  win.setAlwaysOnTop(data.settings.alwaysOnTop);
  applyLayout();
  pushState();
  dialog.showMessageBox(win, {
    type: 'info',
    title: 'Importar',
    message: `Se importaron ${added} pestañas y tus respuestas rápidas.`,
    detail: added ? 'Las cuentas nuevas pedirán escanear el código QR la primera vez.' : '',
  });
}

// ---------- Tamaño de la ventana según la pantalla ----------
// La ventana nunca queda más grande que el espacio libre de la pantalla (sin contar la barra de Windows / el Dock).
// Si quedara debajo de la barra, WhatsApp abriría sus menús (Eliminar, Reenviar…) en una parte que no se ve.
function areaLibre(bounds) {
  try {
    return (bounds ? screen.getDisplayMatching(bounds) : screen.getPrimaryDisplay()).workArea;
  } catch {
    return null;
  }
}
function ajustarA(area, b) {
  const width = Math.min(Math.max(760, b.width), area.width);
  const height = Math.min(Math.max(480, b.height), area.height);
  const x = Math.min(Math.max(b.x, area.x), area.x + area.width - width);
  const y = Math.min(Math.max(b.y, area.y), area.y + area.height - height);
  return { x, y, width, height };
}
function ventanaInicial() {
  const guardada = store.get().settings.ventana;
  const valida = guardada && [guardada.x, guardada.y, guardada.width, guardada.height].every(Number.isFinite);
  const area = areaLibre(valida ? guardada : null);
  if (!area) return { bounds: { width: 1280, height: 820 }, maximizar: false };
  const base = valida ? guardada : {
    width: 1280,
    height: 820,
    x: area.x + Math.round((area.width - 1280) / 2),
    y: area.y + Math.round((area.height - 820) / 2),
  };
  // Pantallas chicas (laptops 1366 × 768): se abre maximizada para aprovechar todo el espacio.
  const chica = area.width < 1300 || area.height < 860;
  return { bounds: ajustarA(area, base), maximizar: valida ? Boolean(guardada.max) : chica };
}
let guardarVentanaTimer = null;
function recordarVentana() {
  clearTimeout(guardarVentanaTimer);
  guardarVentanaTimer = setTimeout(() => {
    if (!win || win.isDestroyed() || win.isMinimized() || win.isFullScreen()) return;
    const max = win.isMaximized();
    store.get().settings.ventana = { ...(max ? win.getNormalBounds() : win.getBounds()), max };
    store.save();
  }, 800);
}
// Si la ventana quedó más grande que la pantalla (otro monitor, cambio de resolución), se acomoda.
function acomodarVentana() {
  if (!win || win.isDestroyed() || win.isMaximized() || win.isFullScreen() || win.isMinimized()) return;
  const actual = win.getBounds();
  const area = areaLibre(actual);
  if (!area) return;
  const nuevo = ajustarA(area, actual);
  if (['x', 'y', 'width', 'height'].some((k) => nuevo[k] !== actual[k])) win.setBounds(nuevo);
}

function createWindow() {
  const inicio = ventanaInicial();
  win = new BrowserWindow({
    ...inicio.bounds,
    minWidth: 760,
    minHeight: 480,
    title: APP_NAME,
    icon: ICON,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#140b2e',
    webPreferences: {
      preload: path.join(__dirname, 'preload-ui.js'),
      contextIsolation: true,
      sandbox: true,
      autoplayPolicy: 'no-user-gesture-required', // el "ding" de los pagos suena aunque no se haya hecho clic
      backgroundThrottling: false, // la voz de los pagos funciona igual con la ventana oculta o la pantalla apagada
    },
  });
  win.setMenuBarVisibility(false);
  win.setAlwaysOnTop(store.get().settings.alwaysOnTop);
  win.on('focus', applyPrivacyBlur);
  win.on('blur', applyPrivacyBlur);
  // Burbuja flotante: se esconde al volver a MultiChat.
  win.on('focus', () => bubble.hide());
  // Bienvenida del día: la primera vez que se ve la ventana en el día.
  win.on('show', () => setTimeout(maybeWelcome, 1500));
  win.on('focus', () => setTimeout(maybeWelcome, 1500));
  // La ventana de MultiChat no puede irse a otra página ni abrir ventanas: los enlaces van al navegador.
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); safeOpenExternal(url); } });
  win.webContents.setWindowOpenHandler(({ url }) => { safeOpenExternal(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, '..', 'ui', 'index.html'));
  // Maximizar se hace al mostrarla (maximize() en una ventana oculta la mostraría al abrir escondida en la bandeja).
  if (inicio.maximizar) win.once('show', () => win.maximize());
  win.once('ready-to-show', () => {
    if (!startHidden) win.show();
    acomodarVentana();
  });
  win.on('resize', () => {
    applyLayout();
    pushState();
    recordarVentana();
  });
  win.on('move', recordarVentana);
  win.on('moved', acomodarVentana);
  win.on('maximize', recordarVentana);
  win.on('unmaximize', () => { acomodarVentana(); recordarVentana(); });
  screen.on('display-metrics-changed', acomodarVentana);
  screen.on('display-removed', acomodarVentana);
  win.on('close', (event) => {
    if (!quitting && store.get().settings.closeToTray) {
      event.preventDefault();
      win.hide();
    }
  });
  win.on('page-title-updated', (e) => e.preventDefault());
  win.webContents.on('before-input-event', (event, input) => handleShortcut(event, input));
  // La barra siempre al 100 %: si se agranda con Ctrl + rueda, los paneles dejan de calzar con los chats.
  win.webContents.on('did-finish-load', () => win.webContents.setZoomFactor(1));
  win.webContents.on('zoom-changed', () => win.webContents.setZoomFactor(1));
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function pushState() {
  if (!win || win.isDestroyed()) return;
  const data = store.get();
  const list = openAccounts().map((a) => ({
    ...a,
    serviceName: SERVICES[a.service].name,
    color: SERVICES[a.service].color,
    unread: unread.get(a.id) || 0,
    waitingSince: waitingSince.get(a.id) || 0,
    waitingData: shipwatch.forAccount(a.id).map((e) => ({ chat: e.chat, carrier: e.carrier, stage: e.stage })),
    favicon: favicons.get(a.id) || null,
    loaded: views.has(a.id),
  }));
  const total = list.reduce((sum, a) => sum + (a.muted ? 0 : a.unread), 0);
  win.setTitle(total ? `(${total}) ${APP_NAME}` : APP_NAME);
  if (tray) tray.setToolTip(total ? `${APP_NAME} — ${total} sin leer` : APP_NAME);
  if (process.platform !== 'win32') app.setBadgeCount(total);
  win.webContents.send('state', {
    accounts: list,
    activeId,
    total,
    layout: data.settings.layout,
    gridShown: isGrid() ? gridCount() : 1,
    gridTotal: openAccounts().length,
    tiles: tiles.filter((t) => t.header),
    locked,
    dnd: dndActive(),
    dark: nativeTheme.shouldUseDarkColors,
    reminderCount: data.reminders.length,
    extraButtons: Boolean(data.settings.extraButtons),
    facturacion: data.settings.facturacion && (data.settings.facturacion.oculto || data.settings.facturacion.sistema === 'ninguno') ? 'ninguno' : '',
    pendingShipments: sales.pendingShipments().length,
    templateCount: data.templates.length,
    hasPassword: Boolean(data.lock),
    securityQuestion: data.lock ? data.lock.question : null,
    version: app.getVersion(),
    creator: CREATOR,
    creatorYape: CREATOR_YAPE,
    bubble: data.settings.bubble === true,
    replyAlertMinutes: data.settings.replyAlertMinutes || 10,
    accent: data.settings.accent || 'violeta',
    animations: data.settings.animations !== false,
    compact: Boolean(data.settings.compact),
    season: seasonForUi(),
    infoBar: data.settings.infoBar === false ? null : { fx: data.settings.fx || null, next: nextSpecialDate() },
  });
  bubble.update();
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip(APP_NAME);
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: `Abrir ${APP_NAME}`, click: showWindow },
    { label: 'Bloquear', click: lockApp },
    { type: 'separator' },
    { label: 'Salir', click: quit },
  ]));
  tray.on('click', showWindow);
}

function quit() {
  quitting = true;
  app.quit();
}

// ---------- Contraseña ----------

function lockApp() {
  if (!store.get().lock || locked) return;
  locked = true;
  applyLayout();
  pushState();
}

function unlockApp() {
  locked = false;
  applyLayout();
  views.get(activeId)?.webContents.focus();
  pushState();
}

// Pequeña espera tras un intento fallido para que no se pueda adivinar a la fuerza.
const failDelay = () => new Promise((resolve) => setTimeout(resolve, 700));

async function tryUnlock(password) {
  const lock = store.get().lock;
  if (!lock || !verifySecret(password, lock.password)) {
    await failDelay();
    return false;
  }
  unlockApp();
  return true;
}

async function resetPassword(answer, password) {
  const lock = store.get().lock;
  if (!lock) return { ok: false, error: 'No hay contraseña configurada.' };
  if (String(password || '').length < MIN_PASSWORD) {
    return { ok: false, error: `La nueva contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` };
  }
  if (!verifySecret(normalizeAnswer(answer), lock.answer)) {
    await failDelay();
    return { ok: false, error: 'La respuesta no es correcta.' };
  }
  lock.password = hashSecret(password);
  store.save();
  unlockApp();
  return { ok: true };
}

async function savePassword({ mode, current, password, question, answer }) {
  const data = store.get();
  if (mode !== 'setup') {
    if (!data.lock || !verifySecret(current, data.lock.password)) {
      await failDelay();
      return { ok: false, error: 'La contraseña actual no es correcta.' };
    }
  }
  if (mode === 'remove') {
    data.lock = null;
    store.save();
    pushState();
    return { ok: true };
  }
  if (String(password || '').length < MIN_PASSWORD) {
    return { ok: false, error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.` };
  }
  if (mode === 'setup') {
    const q = String(question || '').trim();
    const a = normalizeAnswer(answer);
    if (!q || !a) return { ok: false, error: 'Escribe la pregunta de seguridad y su respuesta.' };
    data.lock = { password: hashSecret(password), question: q.slice(0, 120), answer: hashSecret(a) };
  } else {
    data.lock.password = hashSecret(password);
  }
  store.save();
  pushState();
  return { ok: true };
}

function checkAutoLock() {
  const minutes = store.get().settings.autoLockMinutes;
  if (minutes && powerMonitor.getSystemIdleTime() >= minutes * 60) lockApp();
}

// ---------- Menús ----------

// ---------- Agencias Shalom: lista completa al día (nuevas y cerradas) ----------
let agenciasLuego = null;
let reintentosAgencias = 0;
async function revisarAgenciasShalom(forzar = false) {
  // La renovación completa lee unas 500 fichas: se hace cuando nadie usa la PC (3 min) y no está con batería,
  // para no calentar la máquina mientras atiendes. Si no se puede ahora, se vuelve a intentar en 30 minutos.
  if (!forzar) {
    const ocupada = powerMonitor.getSystemIdleTime() < 180;
    let bateria = false;
    try { bateria = powerMonitor.isOnBatteryPower(); } catch { /* sin dato */ }
    if ((ocupada || bateria) && shalomagencias.necesitaRenovar && shalomagencias.necesitaRenovar()) {
      clearTimeout(agenciasLuego);
      agenciasLuego = setTimeout(revisarAgenciasShalom, 30 * 60_000);
      return;
    }
  }
  const cambios = await shalomagencias.actualizarIndice({ forzar }).catch(() => null);
  const est = shalomagencias.estado();
  if (win && !win.isDestroyed()) win.webContents.send('ui:agencias-estado', est);
  // Si la página de Shalom no respondió (internet lento, página caída), se vuelve a intentar en 45 minutos
  // en vez de esperar 6 horas (máximo 4 reintentos seguidos).
  if (est && est.fallo && Date.now() - est.fallo.at < 60_000 && reintentosAgencias < 4) {
    reintentosAgencias += 1;
    setTimeout(revisarAgenciasShalom, 45 * 60_000);
  } else if (est && !est.fallo) reintentosAgencias = 0;
  if (!cambios || (!cambios.nuevas.length && !cambios.cerradas.length)) return;
  const partes = [];
  if (cambios.nuevas.length) partes.push(`${cambios.nuevas.length} nueva${cambios.nuevas.length === 1 ? '' : 's'}`);
  if (cambios.cerradas.length) partes.push(`${cambios.cerradas.length} cerrada${cambios.cerradas.length === 1 ? '' : 's'}`);
  const ejemplos = [...cambios.nuevas.slice(0, 2).map((a) => `🆕 ${a.nombre} (${a.dep})`), ...cambios.cerradas.slice(0, 2).map((a) => `❌ ${a.nombre} (${a.dep})`)];
  notifier.show({
    kind: 'agencias',
    accountName: 'MultiChat Pro',
    title: `🏢 Agencias Shalom: ${partes.join(', ')}`,
    body: ejemplos.join(' · '),
    canReply: false,
  });
}

// ---------- Mismos ajustes en varias PCs (carpeta de OneDrive / Google Drive) ----------
function startSync() {
  sync.start({
    store,
    onApplied: (pc) => {
      pushState();
      notifier.show({
        kind: 'vip-info',
        accountName: 'MultiChat Pro',
        title: '🔄 Ajustes actualizados',
        body: `Se tomaron las respuestas rápidas, remitentes y formularios de ${pc}.`,
        canReply: false,
      });
    },
  });
}

async function chooseSyncFolder() {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: 'Elige la carpeta compartida (OneDrive, Google Drive o Dropbox)',
    properties: ['openDirectory', 'createDirectory'],
  });
  if (canceled || !filePaths[0]) return;
  const settings = store.get().settings;
  settings.syncFolder = filePaths[0];
  settings.syncAppliedAt = 0;
  store.save();
  startSync();
  win.webContents.send('ui:settings-refresh');
}

// ---------- Tema por temporada (colores y saludo en fechas especiales del Perú) ----------
function nthSunday(year, month, n) {
  const d = new Date(year, month, 1);
  const first = (7 - d.getDay()) % 7; // días hasta el primer domingo
  return new Date(year, month, 1 + first + (n - 1) * 7);
}
function currentSeason(now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  const day = now.getDate();
  const within = (from, to) => now >= from && now <= to;
  const madre = nthSunday(y, 4, 2); // 2.º domingo de mayo
  const padre = nthSunday(y, 5, 3); // 3.er domingo de junio
  const semanaAntes = (d) => [new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6), new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59)];
  if ((m === 11 && day >= 31) || (m === 0 && day <= 6)) return { id: 'anionuevo', emoji: '🎆', saludo: '¡Feliz Año Nuevo!', colors: ['#b45309', '#f59e0b'] };
  if (m === 1 && day >= 10 && day <= 14) return { id: 'sanvalentin', emoji: '💘', saludo: '¡Feliz Día del Amor y la Amistad!', colors: ['#be123c', '#f43f5e'] };
  if (within(...semanaAntes(madre))) return { id: 'madre', emoji: '💐', saludo: '¡Feliz Día de la Madre!', colors: ['#be185d', '#a855f7'] };
  if (within(...semanaAntes(padre))) return { id: 'padre', emoji: '👔', saludo: '¡Feliz Día del Padre!', colors: ['#1d4ed8', '#0ea5e9'] };
  if (m === 6 && day >= 20) return { id: 'patrias', emoji: '🇵🇪', saludo: '¡Felices Fiestas Patrias!', colors: ['#c8102e', '#ef4444'] };
  if (m === 9 && day >= 25) return { id: 'criolla', emoji: '🎸', saludo: '¡Feliz Día de la Canción Criolla!', colors: ['#c2410c', '#7c3aed'] };
  if (m === 11 && day <= 30) return { id: 'navidad', emoji: '🎄', saludo: '¡Feliz Navidad!', colors: ['#b91c1c', '#15803d'] };
  return null;
}
// Próxima fecha especial (para la barra): nombre, emoji y días que faltan (solo si faltan 45 días o menos).
function nextSpecialDate(now = new Date()) {
  const hoy = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const fechas = [];
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
    fechas.push(
      { nombre: 'Año Nuevo', emoji: '🎆', d: new Date(y, 0, 1) },
      { nombre: 'San Valentín', emoji: '💘', d: new Date(y, 1, 14) },
      { nombre: 'Día de la Madre', emoji: '💐', d: nthSunday(y, 4, 2) },
      { nombre: 'Día del Padre', emoji: '👔', d: nthSunday(y, 5, 3) },
      { nombre: 'Fiestas Patrias', emoji: '🇵🇪', d: new Date(y, 6, 28) },
      { nombre: 'Canción Criolla', emoji: '🎸', d: new Date(y, 9, 31) },
      { nombre: 'Navidad', emoji: '🎄', d: new Date(y, 11, 25) },
    );
  }
  const prox = fechas.map((f) => ({ ...f, dias: Math.round((f.d - hoy) / 86400000) })).filter((f) => f.dias >= 0).sort((a, b) => a.dias - b.dias)[0];
  return prox && prox.dias <= 45 ? { nombre: prox.nombre, emoji: prox.emoji, dias: prox.dias } : null;
}

function seasonForUi() {
  return store.get().settings.seasonal === false ? null : currentSeason();
}

// ---------- Clientes VIP: sus mensajes avisan con un sonido especial y una estrella ----------
const vipKey = (accountId, chat) => `${accountId}|${String(chat || '').replace(/\s+/g, ' ').trim().toLowerCase()}`;
function isVip(accountId, chat) {
  const list = store.get().settings.vipChats;
  return Array.isArray(list) && Boolean(chat) && list.includes(vipKey(accountId, chat));
}
function toggleVip(accountId, chat) {
  if (!accountId || !chat) return;
  const settings = store.get().settings;
  const list = Array.isArray(settings.vipChats) ? settings.vipChats : [];
  const key = vipKey(accountId, chat);
  settings.vipChats = list.includes(key) ? list.filter((k) => k !== key) : [...list, key].slice(-200);
  store.save();
  notifier.show({
    kind: 'vip-info',
    accountName: 'MultiChat Pro',
    title: settings.vipChats.includes(key) ? `⭐ ${chat} ahora es cliente VIP` : `${chat} ya no es VIP`,
    body: settings.vipChats.includes(key) ? 'Sus mensajes te avisarán con un sonido especial.' : 'Sus mensajes avisan como los demás.',
    canReply: false,
    vip: settings.vipChats.includes(key),
  });
}

async function showEditMenu(wc, params) {
  const template = [];
  const accountId = idForWebContents(wc);
  const chatAbierto = accountId ? await openChatTitle(wc) : '';
  // Palabra mal escrita: sugerencias del corrector arriba de todo.
  if (params.misspelledWord) {
    const sugerencias = (params.dictionarySuggestions || []).slice(0, 5);
    template.push(
      ...(sugerencias.length
        ? sugerencias.map((s) => ({ label: `✏️ ${s}`, click: () => wc.replaceMisspelling(s) }))
        : [{ label: 'Sin sugerencias', enabled: false }]),
      { label: `Agregar "${params.misspelledWord}" al diccionario`, click: () => wc.session.addWordToSpellCheckerDictionary(params.misspelledWord) },
      { type: 'separator' },
    );
  }
  if (params.linkURL) {
    template.push(
      { label: 'Abrir enlace en el navegador', click: () => safeOpenExternal(params.linkURL) },
      { label: 'Copiar enlace', click: () => copyText(params.linkURL) },
      { type: 'separator' },
    );
  }
  if (params.hasImageContents) {
    template.push(
      { label: '🛡️ Verificar pago de esta captura (Yape / Plin)', click: () => verifyImageAt(wc, params.x, params.y) },
      { label: '📦 Consultar envío Shalom con este ticket', click: () => shipFromImageAt(wc, params.x, params.y) },
      { label: '🚚 Avisar al cliente que su pedido fue enviado (foto de la guía)', click: () => avisoEnvioDesdeImagen(wc, params.x, params.y) },
      { label: 'Copiar imagen', click: () => wc.copyImageAt(params.x, params.y) },
      { type: 'separator' },
    );
  }
  const selection = params.selectionText.trim();
  template.push(
    {
      label: selection ? '✨ Sugerir respuesta con IA para lo seleccionado' : '✨ Sugerir respuesta con IA…',
      click: () => openAssistant(idForWebContents(wc), selection),
    },
    {
      label: selection ? '🖨 Imprimir ticket de envío con lo seleccionado' : '🖨 Imprimir ticket de envío…',
      click: () => openTicketFor(idForWebContents(wc), selection),
    },
    { label: '📝 Pedir datos de envío', submenu: shippingFormItems() },
    // Texto corto seleccionado sin números (p. ej. "Huancayo"): ver las agencias Shalom de ese lugar.
    ...(selection && selection.length <= 40 && !/\d/.test(selection) && /[a-záéíóúñ]{3,}/i.test(selection) ? [{
      label: `🏢 Ver agencias Shalom en "${selection.slice(0, 30)}"`,
      click: () => win.webContents.send('ui:agencias', { lugar: selection, carrier: 'Shalom' }),
    }, {
      label: `🏢 Ver agencias Olva en "${selection.slice(0, 30)}"`,
      click: () => win.webContents.send('ui:agencias', { lugar: selection, carrier: 'Olva' }),
    }] : []),
    // Mensaje del cliente con su dirección ("Av. San Juan Mz A, Santiago de Surco 15058"): agencias de su distrito.
    ...(selection && (selection.length > 40 || /\d/.test(selection)) && shalomagencias.lugarDeTexto(selection) ? [{
      label: `🏢 Agencias Shalom cerca de "${shalomagencias.lugarDeTexto(selection).lugar.slice(0, 30)}"`,
      click: () => win.webContents.send('ui:agencias', shalomagencias.lugarDeTexto(selection)),
    }] : []),
    ...(sunatruc.detectar(selection) ? [{
      label: sunatruc.detectar(selection).tipo === 'ruc'
        ? `🔎 Consultar RUC ${sunatruc.detectar(selection).numero} en SUNAT`
        : `🔎 Buscar datos del DNI ${sunatruc.detectar(selection).numero}`,
      click: () => consultarSunat(sunatruc.detectar(selection)),
    }] : []),
    { label: 'Recordarme de este chat…', click: () => openReminderDialog(idForWebContents(wc), selection.slice(0, 300)) },
    ...(chatAbierto ? [{
      label: isVip(accountId, chatAbierto) ? `⭐ Quitar VIP a ${chatAbierto.slice(0, 30)}` : `⭐ Marcar a ${chatAbierto.slice(0, 30)} como VIP`,
      click: () => toggleVip(accountId, chatAbierto),
    }] : []),
    { type: 'separator' },
    { label: 'Cortar', role: 'cut', enabled: params.editFlags.canCut },
    { label: 'Copiar', role: 'copy', enabled: params.editFlags.canCopy },
    { label: 'Pegar', role: 'paste', enabled: params.editFlags.canPaste },
    { type: 'separator' },
    { label: 'Seleccionar todo', role: 'selectAll' },
  );
  Menu.buildFromTemplate(template).popup({ window: win });
}

function showAddMenu() {
  const template = Object.entries(SERVICES).map(([key, svc]) => ({
    label: svc.name,
    click: () => addAccount(key),
  }));
  const closed = accounts().filter((a) => a.closed && SERVICES[a.service]);
  template.push(
    { type: 'separator' },
    {
      label: 'Pestañas cerradas',
      enabled: closed.length > 0,
      submenu: closed.map((a) => ({
        label: `${a.name} (${SERVICES[a.service].name})`,
        submenu: [
          { label: 'Volver a abrir', click: () => reopenTab(a.id) },
          { label: 'Eliminar definitivamente…', click: () => confirmDelete(a.id) },
        ],
      })),
    },
  );
  Menu.buildFromTemplate(template).popup({ window: win });
}

// Mueve una pestaña un lugar a la izquierda (-1) o a la derecha (+1).
function moveTab(id, dir) {
  const open = openAccounts();
  const i = open.findIndex((a) => a.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= open.length) return;
  [open[i], open[j]] = [open[j], open[i]];
  const rest = accounts().filter((a) => !open.includes(a));
  store.get().accounts = [...open, ...rest];
  store.save();
  applyLayout();
  pushState();
}

function showTabMenu(id) {
  const acc = findAccount(id);
  if (!acc) return;
  const loaded = views.has(id);
  Menu.buildFromTemplate([
    { label: 'Renombrar', click: () => win.webContents.send('tab:start-rename', id) },
    { label: '⬅ Mover a la izquierda', enabled: openAccounts().indexOf(acc) > 0, click: () => moveTab(id, -1) },
    { label: 'Mover a la derecha ➡', enabled: openAccounts().indexOf(acc) < openAccounts().length - 1, click: () => moveTab(id, 1) },
    { label: '🖨 Imprimir ticket de envío…', click: () => openTicketFor(id) },
    { label: 'Recordarme de esta cuenta…', click: () => openReminderDialog(id) },
    { label: 'Recargar', enabled: loaded, click: () => views.get(id)?.webContents.reload() },
    { type: 'separator' },
    {
      label: 'Siempre activa (no se suspende)',
      type: 'checkbox',
      checked: acc.keepAlive,
      click: () => { acc.keepAlive = !acc.keepAlive; store.save(); pushState(); },
    },
    {
      label: 'Silenciar notificaciones',
      type: 'checkbox',
      checked: acc.muted,
      click: () => {
        acc.muted = !acc.muted;
        store.save();
        syncNotifyState();
        pushState();
      },
    },
    {
      label: 'Color de etiqueta',
      submenu: TAG_COLORS.map(([label, color]) => ({
        label,
        type: 'radio',
        checked: (acc.tag || null) === color,
        click: () => { acc.tag = color; store.save(); pushState(); },
      })),
    },
    {
      label: `Zoom (${Math.round((acc.zoom || 1) * 100)}%)`,
      submenu: ZOOM_STEPS.map((z) => ({
        label: `${Math.round(z * 100)}%`,
        type: 'radio',
        checked: Math.abs((acc.zoom || 1) - z) < 0.001,
        click: () => setZoom(id, z),
      })),
    },
    {
      label: 'Suspender ahora (liberar memoria)',
      enabled: loaded && !tiles.some((t) => t.id === id),
      click: () => hibernate(id),
    },
    { type: 'separator' },
    { label: 'Cerrar pestaña', accelerator: 'CmdOrCtrl+W', click: () => closeTab(id) },
    { label: 'Eliminar cuenta…', click: () => confirmDelete(id) },
  ]).popup({ window: win });
}

function setLayout(layout) {
  store.get().settings.layout = layout;
  store.save();
  applyLayout();
  pushState();
}

// ---------- Bienvenida del día (una vez al día, al abrir o mostrar la ventana) ----------

// ---------- Calificar MultiChat ----------
// Se pide la calificación una vez al día hasta que el cliente la envíe. En una PC nueva, desde el día siguiente a la
// instalación (el primer día es para configurar); en las que ya se usaban, desde ahora. Se envía por WhatsApp al
// creador: se abre el chat con el texto listo y el cliente presiona Enviar.
const RATE_AFTER = 24 * 60 * 60 * 1000;
const RATE_AGAIN = 24 * 60 * 60 * 1000;

function maybeRatePrompt() {
  const data = store.get();
  const { settings } = data;
  const now = Date.now();
  if (!settings.firstSeen) {
    // Ya se usaba antes (tiene cuentas): se puede pedir desde hoy. PC nueva: desde mañana.
    settings.firstSeen = data.accounts.length && !settings.onboardingPending ? now - RATE_AFTER : now;
    store.save();
  }
  if (settings.rated || locked || !win || !win.isVisible() || onboardingVisible) return;
  if (now - settings.firstSeen < RATE_AFTER || now < (settings.rateNextAt || 0)) return;
  settings.rateNextAt = now + RATE_AGAIN;
  store.save();
  win.webContents.send('ui:rate');
}

function sendRating(data) {
  const stars = Math.min(5, Math.max(1, Math.round(Number(data && data.stars) || 0)));
  const clean = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const text = [
    `${'⭐'.repeat(stars)} *Calificación de MultiChat Pro*`,
    `Estrellas: ${stars}/5`,
    clean(data.text, 300) && `Comentario: ${clean(data.text, 300)}`,
    clean(data.name, 40) && `Nombre: ${clean(data.name, 40)}`,
    `Publicar en la página: ${data.publish ? 'Sí' : 'No'}`,
    `Versión ${app.getVersion()} · ${process.platform === 'darwin' ? 'Mac' : 'Windows'}`,
  ].filter(Boolean).join('\n');
  const { settings } = store.get();
  settings.rated = true;
  store.save();
  shell.openExternal(`https://wa.me/${CREATOR_WHATSAPP}?text=${encodeURIComponent(text)}`).catch(() => copyText(text));
}

// Primer inicio guiado (solo PCs nuevas: sin cuentas ni remitentes). En las que ya se usan no aparece.
let onboardingVisible = false;
function maybeOnboarding() {
  const data = store.get();
  if (data.settings.onboarded) return false;
  // Ya se usaba antes de esta versión (tiene cuentas o remitentes): no se muestra. Si la guía quedó a medias, vuelve.
  if (!data.settings.onboardingPending && (data.accounts.length || data.ticketProfiles.length)) {
    data.settings.onboarded = true;
    store.save();
    return false;
  }
  data.settings.onboardingPending = true;
  data.settings.lastWelcome = paylog.dayKey(); // hoy no hace falta la bienvenida del día
  store.save();
  if (win && !win.isDestroyed()) win.webContents.send('ui:onboarding');
  onboardingVisible = true;
  setTimeout(() => { onboardingVisible = false; }, 10 * 60 * 1000);
  return true;
}

function onboardingState() {
  const data = store.get();
  return {
    whatsapp: data.accounts.some((a) => a.service === 'whatsapp'),
    accounts: data.accounts.length,
    company: data.ticketProfiles.length > 0,
    printer: typeof data.settings.ticketPrinter === 'string' && data.settings.ticketPrinter !== '',
    printerName: data.settings.ticketPrinter || '',
    phone: Boolean(data.settings.phoneType),
    mac: process.platform === 'darwin',
  };
}

function maybeWelcome() {
  const { settings } = store.get();
  const today = paylog.dayKey();
  if (locked || settings.welcome === false || settings.lastWelcome === today || !win || !win.isVisible()) return;
  settings.lastWelcome = today;
  store.save();
  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 12 ? 'Buenos días' : hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const icon = hour >= 5 && hour < 12 ? '☀️' : hour >= 12 && hour < 19 ? '🌤️' : '🌙';
  const sum = (list) => ({ count: list.length, total: list.reduce((t, p) => t + p.amount, 0) });
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const todayReminders = reminders().filter((r) => new Date(r.at) <= end).slice(0, 4).map((r) => {
    const acc = findAccount(r.accountId);
    return { at: r.at, note: r.note || 'Revisar este chat', account: acc ? acc.name : '' };
  });
  const profile = store.get().ticketProfiles[0];
  const season = seasonForUi();
  win.webContents.send('ui:welcome', {
    season,
    greeting,
    icon,
    name: profile ? profile.name : '',
    date: new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }),
    today: sum(paylog.read().payments),
    prints: paylog.read().prints.length,
    pendingShipments: sales.pendingShipments().length,
    unread: openAccounts().reduce((t, a) => t + (a.muted ? 0 : unread.get(a.id) || 0), 0),
    reminders: todayReminders,
  });
}

// ---------- Panel de configuración (se desliza desde la derecha) ----------
// main.js describe las opciones (secciones, interruptores, listas y acciones) y la ventana las dibuja.

const ACCENTS = ['violeta', 'azul', 'verde', 'naranja', 'rosa'];

function settingsPanel() {
  const data = store.get();
  const s = data.settings;
  const hasLock = Boolean(data.lock);
  const toggle = (id, label, value, hint) => ({ id, type: 'toggle', label, value: Boolean(value), hint });
  const action = (id, label, hint) => ({ id, type: 'action', label, hint });
  const minutes = (values, never, fmt) => values.map((v) => ({ value: v, label: v ? fmt(v) : never }));
  return {
    phoneType: s.phoneType || '',
    quick: [
      { id: hasLock ? 'lockNow' : 'passwordSetup', icon: '🔒', label: hasLock ? 'Bloquear' : 'Contraseña' },
      { id: 'themeToggle', icon: nativeTheme.shouldUseDarkColors ? '☀️' : '🌙', label: nativeTheme.shouldUseDarkColors ? 'Modo claro' : 'Modo oscuro' },
      { id: 'dndToggle', icon: '🔕', label: 'No molestar', on: s.dnd.enabled },
      { id: 'layoutToggle', icon: '⊞', label: 'Cuadrícula', on: isGrid() },
    ],
    sections: [
      {
        id: 'avisos', icon: '🔔', title: 'Avisos y notificaciones', color: '#f59e0b',
        items: [
          toggle('dnd.schedule', 'Avisar solo en horario de atención', s.dnd.schedule),
          { id: 'dnd.hours', type: 'choice', label: 'Horario de atención', value: s.dnd.hours, options: ATTENTION_HOURS.map(([a, b]) => ({ value: `${b}-${a}`, label: `${a} a ${b}` })) },
          toggle('customNotifications', 'Notificaciones con botón Responder', s.customNotifications),
          toggle('bubble', 'Burbuja flotante al llegar mensajes o pagos', s.bubble === true, '3 segundos si usas otra app, 2 minutos con la PC sin uso'),
        ],
      },
      {
        id: 'pagos', icon: '💳', title: 'Pagos (Yape, Plin, BBVA)', color: '#16a34a',
        items: [
          action('paymentsPanel', 'Ver pagos de hoy y notificaciones del celular'),
          action('onboarding', '🚀 Guía de inicio (4 pasos)'),
          toggle('phoneWatch', 'Avisar si Enlace Móvil se cierra (los Yape no llegarían)', s.phoneWatch !== false),
          action('phoneGuide', '📱 Conectar mi celular (Android o iPhone)', s.phoneType === 'iphone' ? 'iPhone' : s.phoneType === 'android' ? 'Android' : 'Elige tu celular'),
          toggle('paymentAlerts', 'Avisar cuando llegue un pago', s.paymentAlerts),
          toggle('paymentVoice', 'Decir los pagos en voz alta', s.paymentVoice),
          toggle('readAllPhone', 'Leer en voz alta todas las notificaciones del celular', s.readAllPhone),
          toggle('keepAwake', 'Seguir avisando con la pantalla apagada', s.keepAwake, '⚠ La laptop no se duerme y puede calentarse. Apagado: la PC se suspende normal y los pagos se registran al volver'),
          { id: 'blackScreenMinutes', type: 'choice', label: 'Poner la pantalla en negro después de', value: s.blackScreenMinutes || 5, options: [2, 5, 10, 15, 30].map((v) => ({ value: v, label: `${v} minutos sin usar la PC` })) },
          action('testPayment', '🔊 Probar aviso y voz'),
          action('verifyPayment', '🛡️ Verificar la captura de un cliente'),
          action('phoneLinkCheck', 'Revisar notificaciones de Enlace Móvil'),
        ],
      },
      {
        id: 'ventas', icon: '📦', title: 'Ventas y envíos', color: '#0ea5e9',
        items: [
          action('guia', '🎓 Modo vendedor nuevo (guía paso a paso)', s.guiaOn ? 'Activado: la guía se ve al costado del chat' : 'Para quien recién empieza a atender'),
          action('sales', 'Registro de ventas'),
          action('printsPanel', '🖨 Impresiones de hoy (reimprimir)'),
          action('shipDebug', 'Revisar lectura de datos de envío (chat abierto)'),
          action('shipments', 'Envíos pendientes'),
          action('ticketProfiles', 'Remitentes de tickets (logo, QR, datos)'),
          action('forms', 'Formularios de envío (Shalom / Olva)'),
          action('trackShalom', 'Página de rastreo de Shalom', s.trackingUrls.Shalom || 'Sin configurar'),
          action('trackOlva', 'Página de rastreo de Olva', s.trackingUrls.Olva || 'Sin configurar'),
        ],
      },
      {
        id: 'herramientas', icon: '⚡', title: 'Herramientas', color: '#8b5cf6',
        items: [
          action('templates', 'Respuestas rápidas'),
          action('assistant', '✨ Asistente con IA'),
          action('remindersList', '⏰ Recordatorios', `${(store.get().reminders || []).length} pendiente${(store.get().reminders || []).length === 1 ? '' : 's'}`),
          action('flyer', '🎨 Crear estado u oferta'),
        ],
      },
      {
        id: 'apariencia', icon: '🎨', title: 'Apariencia', color: '#ec4899',
        items: [
          { id: 'accent', type: 'accent', label: 'Color de la app', value: ACCENTS.includes(s.accent) ? s.accent : 'violeta', options: ACCENTS },
          { id: 'theme', type: 'choice', label: 'Modo', value: s.theme, options: [{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }, { value: 'system', label: 'Igual que Windows' }] },
          toggle('animations', 'Animaciones', s.animations !== false),
          toggle('compact', 'Modo compacto (barra y pestañas más pequeñas, para laptops)', Boolean(s.compact)),
          toggle('infoBar', 'Dólar del día y próxima fecha especial en la barra', s.infoBar !== false, 'Tipo de cambio de SUNAT (compra y venta) y cuántos días faltan para Navidad, Fiestas Patrias…'),
          toggle('extraButtons', 'Mostrar los botones ✨ IA y ⏰ Recordatorios en la barra', Boolean(s.extraButtons), 'Ocultos dejan más espacio; igual están aquí en ⚙ y en el clic derecho del chat'),
          toggle('seasonal', 'Tema por temporada (Navidad, Fiestas Patrias, Día de la Madre…)', s.seasonal !== false, 'Cambia los colores y el saludo en fechas especiales; vuelve solo a tu color'),
          toggle('spellcheck', 'Corrector de ortografía al escribir', s.spellcheck !== false, 'Subraya en rojo lo mal escrito; clic derecho para ver sugerencias'),
          toggle('welcome', 'Bienvenida del día al abrir', s.welcome !== false),
        ],
      },
      {
        id: 'seguridad', icon: '🔐', title: 'Seguridad', color: '#ef4444',
        items: [
          ...(hasLock ? [
            action('lockNow', 'Bloquear ahora', 'Ctrl+L'),
            action('passwordChange', 'Cambiar contraseña'),
            action('passwordRemove', 'Quitar contraseña'),
            { id: 'autoLockMinutes', type: 'choice', label: 'Bloqueo automático', value: s.autoLockMinutes, options: minutes([0, 5, 15, 30, 60], 'Nunca', (v) => (v === 60 ? 'Tras 1 hora sin usar la PC' : `Tras ${v} minutos sin usar la PC`)) },
          ] : [action('passwordSetup', 'Poner contraseña')]),
          toggle('privacyBlur', 'Difuminar chats al salir de la app', s.privacyBlur),
        ],
      },
      {
        id: 'sistema', icon: '🖥️', title: 'Ventana y sistema', color: '#06b6d4',
        items: [
          toggle('openAtLogin', 'Iniciar con Windows', s.openAtLogin),
          toggle('closeToTray', 'Al cerrar, seguir en la bandeja', s.closeToTray),
          toggle('alwaysOnTop', 'Mantener siempre encima', s.alwaysOnTop, 'No se esconde al hacer clic en otro programa'),
          { id: 'hibernateMinutes', type: 'choice', label: 'Suspender cuentas inactivas', value: s.hibernateMinutes, options: minutes([0, 5, 15, 30, 60], 'Nunca', (v) => (v === 60 ? 'Después de 1 hora' : `Después de ${v} minutos`)) },
          toggle('heavyReload', 'Recargar sola una cuenta que usa mucha memoria (solo si no la estás usando)', s.heavyReload !== false, 'Evita que la PC se ponga lenta cuando WhatsApp Web lleva muchos días abierto'),
          action('exportBackup', 'Exportar copia de seguridad'),
          action('importBackup', 'Importar copia de seguridad'),
          action('memory', 'Ver uso de memoria'),
        ],
      },
      {
        id: 'acerca', icon: 'ℹ️', title: 'MultiChat Pro', color: '#64748b',
        items: [
          action('about', 'Acerca de, novedades y actualizaciones', `Versión ${app.getVersion()}`),
          action('checkUpdates', 'Buscar actualizaciones'),
          toggle('autoUpdateIdle', 'Instalar las actualizaciones solas cuando nadie usa la PC', s.autoUpdateIdle !== false, 'Después de 15 minutos sin mouse ni teclado: se cierra unos segundos y vuelve a abrirse con tus cuentas. Así todas tus PCs quedan al día.'),
          action('rate', '⭐ Calificar MultiChat'),
          action('syncFolder', '🔄 Mismos ajustes en varias PCs', s.syncFolder ? `Carpeta: ${s.syncFolder}${s.syncLastAt ? ` · último cambio ${new Date(s.syncLastAt).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ''}` : 'Elige una carpeta de OneDrive o Google Drive'),
          ...(s.syncFolder ? [action('syncOff', 'Dejar de compartir ajustes en esta PC')] : []),
          action('agencias', '🏢 Buscar agencias Shalom por lugar'),
          action('shalomPro', '📦 Abrir Shalom Pro', 'Se abre en una ventana aparte; la cierras al terminar'),
          action('facturacion', '🧾 Boleta o factura (Rapifac)', 'Cuentas de facturación de esta PC (no pasan a otras computadoras)'),
          toggle('facturacionVisible', '🧾 Mostrar facturación en esta PC', !(s.facturacion && (s.facturacion.oculto || s.facturacion.sistema === 'ninguno')), 'Botón 🧾 de la barra y "Boleta / Factura" en Pagos de hoy'),
          ...(s.rapifacLogins && Object.keys(s.rapifacLogins).length ? [action('rapifacOlvidar', '🔒 Olvidar usuarios de Rapifac', 'Guardados cifrados solo en esta PC')] : []),
          ...(s.shalomProLogin ? [action('shalomProOlvidar', '🔒 Olvidar usuario y contraseña de Shalom Pro', `Guardado en esta PC: ${s.shalomProLogin.user}`)] : []),
          toggle('shalomProAuto', '📦 Al imprimir un ticket Shalom, abrir Shalom Pro para registrarlo', s.shalomProAuto !== false, 'MultiChat pone origen Mala, destino y DNI; tú eliges el tamaño, la declaración, la clave y presionas Registrar'),
          action('mapaVentas', '🗺️ Mapa de tus ventas', 'A qué departamentos envías más (de tus tickets)'),
          action('rucSunat', '🔎 Consultar RUC (SUNAT) o DNI (gratis)'),
          action('coffee', '☕ Invítale un cafecito al creador'),
          action('quit', `Salir de ${APP_NAME}`),
        ],
      },
    ],
  };
}

// Ejecuta una opción del panel. Devuelve el panel actualizado (o null si la opción abrió otra ventana).
function settingsDo(id, value) {
  const { settings } = store.get();
  const send = (channel, payload) => win.webContents.send(channel, payload);
  const flip = (key, after) => {
    settings[key] = Boolean(value);
    store.save();
    if (after) after();
  };
  const actions = {
    'dnd.schedule': () => updateDnd({ schedule: Boolean(value) }),
    'dnd.hours': () => updateDnd({ hours: String(value), schedule: true }),
    customNotifications: () => flip('customNotifications', syncNotifyState),
    bubble: () => setBubbleEnabled(Boolean(value)),
    paymentAlerts: () => flip('paymentAlerts', pushPayments),
    paymentVoice: () => flip('paymentVoice'),
    readAllPhone: () => flip('readAllPhone'),
    keepAwake: () => flip('keepAwake', syncKeepAwake),
    privacyBlur: () => flip('privacyBlur', applyPrivacyBlur),
    openAtLogin: () => flip('openAtLogin', () => app.setLoginItemSettings({ openAtLogin: settings.openAtLogin, args: ['--hidden'] })),
    closeToTray: () => flip('closeToTray'),
    alwaysOnTop: () => flip('alwaysOnTop', () => win.setAlwaysOnTop(settings.alwaysOnTop)),
    animations: () => flip('animations', pushState),
    compact: () => flip('compact', () => { pushState(); applyLayout(); }),
    seasonal: () => flip('seasonal', pushState),
    infoBar: () => flip('infoBar', pushState),
    extraButtons: () => flip('extraButtons', pushState),
    spellcheck: () => flip('spellcheck', () => { for (const ses of configuredSessions) syncSpellcheck(ses); }),
    welcome: () => flip('welcome'),
    accent: () => {
      if (ACCENTS.includes(value)) settings.accent = value;
      store.save();
      pushState();
    },
    theme: () => setTheme(String(value)),
    autoLockMinutes: () => { settings.autoLockMinutes = Number(value) || 0; store.save(); },
    hibernateMinutes: () => { settings.hibernateMinutes = Number(value) || 0; store.save(); },
    phoneType: () => { if (['android', 'iphone'].includes(value)) { settings.phoneType = value; store.save(); } },
    blackScreenMinutes: () => { settings.blackScreenMinutes = Math.max(1, Number(value) || 5); store.save(); screensaver.sync(); },
    themeToggle: () => setTheme(nativeTheme.shouldUseDarkColors ? 'light' : 'dark'),
    dndToggle: () => updateDnd({ enabled: !settings.dnd.enabled }),
    layoutToggle: () => cycleLayout(),
  };
  const windows = {
    lockNow: lockApp,
    passwordSetup: () => send('ui:password', 'setup'),
    passwordChange: () => send('ui:password', 'change'),
    passwordRemove: () => send('ui:password', 'remove'),
    paymentsPanel: () => send('ui:payments-panel'),
    phoneGuide: () => send('ui:phone-guide'),
    phoneWatch: () => flip('phoneWatch'),
    heavyReload: () => flip('heavyReload'),
    autoUpdateIdle: () => flip('autoUpdateIdle'),
    shalomProAuto: () => flip('shalomProAuto'),
    shalomPro: () => abrirVentanaPro(),
    facturacion: () => send('ui:boleta', {}),
    rapifacOlvidar: () => { settings.rapifacLogin = null; settings.rapifacLogins = {}; store.save(); send('ui:settings-refresh'); },
    facturacionVisible: () => { const f = factConfig(); f.oculto = !f.oculto; store.save(); pushState(); send('ui:settings-refresh'); },
    shalomProOlvidar: () => { settings.shalomProLogin = null; settings.shalomProLoginNo = false; store.save(); send('ui:settings-refresh'); },
    onboarding: () => send('ui:onboarding'),
    rucSunat: () => send('ui:ruc', { status: 'pedir' }),
    agencias: () => send('ui:agencias', {}),
    mapaVentas: () => send('ui:mapa-ventas', {}),
    guia: () => send('ui:guia', {}),
    syncFolder: () => chooseSyncFolder(),
    syncOff: () => {
      settings.syncFolder = '';
      store.save();
      sync.start({ store });
      send('ui:settings-refresh');
    },
    rate: () => send('ui:rate-now'),
    testPayment: () => onPayment({ app: 'Yape', name: 'Melissa Galvez', amount: 50, at: Date.now(), test: true }),
    verifyPayment: () => send('ui:verify', { status: 'ask' }),
    phoneLinkCheck: showPhoneLinkCheck,
    sales: () => send('ui:sales'),
    shipments: () => send('ui:shipments'),
    printsPanel: () => send('ui:prints-panel'),
    shipDebug: showShipDebug,
    ticketProfiles: () => send('ui:ticket-profiles'),
    forms: () => send('ui:forms'),
    trackShalom: () => send('ui:tracking-url', { carrier: 'Shalom', url: settings.trackingUrls.Shalom }),
    trackOlva: () => send('ui:tracking-url', { carrier: 'Olva', url: settings.trackingUrls.Olva }),
    templates: openTemplatesDialog,
    assistant: openAssistantFromSelection,
    remindersList: () => showRemindersMenu(),
    flyer: () => send('ui:flyer'),
    exportBackup,
    importBackup,
    memory: showMemory,
    about: () => send('ui:about'),
    checkUpdates: () => updater.checkNow(),
    coffee: () => send('ui:coffee'),
    quit,
  };
  if (actions[id]) {
    actions[id]();
    return settingsPanel();
  }
  if (windows[id]) windows[id]();
  return null;
}

function showSettingsMenu() {
  const data = store.get();
  const settings = data.settings;
  const radio = (key, value, label) => ({
    label,
    type: 'radio',
    checked: settings[key] === value,
    click: () => { settings[key] = value; store.save(); },
  });
  const openPasswordDialog = (mode) => win.webContents.send('ui:password', mode);

  const security = data.lock
    ? [
      { label: 'Bloquear ahora', accelerator: 'CmdOrCtrl+L', click: lockApp },
      { label: 'Cambiar contraseña…', click: () => openPasswordDialog('change') },
      { label: 'Quitar contraseña…', click: () => openPasswordDialog('remove') },
      {
        label: 'Bloqueo automático',
        submenu: [
          radio('autoLockMinutes', 0, 'Nunca'),
          radio('autoLockMinutes', 5, 'Tras 5 minutos sin usar la PC'),
          radio('autoLockMinutes', 15, 'Tras 15 minutos sin usar la PC'),
          radio('autoLockMinutes', 30, 'Tras 30 minutos sin usar la PC'),
          radio('autoLockMinutes', 60, 'Tras 1 hora sin usar la PC'),
        ],
      },
    ]
    : [{ label: 'Poner contraseña…', click: () => openPasswordDialog('setup') }];

  Menu.buildFromTemplate([
    {
      label: 'Vista',
      submenu: [
        { label: 'Una cuenta a la vez', type: 'radio', checked: !isGrid(), click: () => setLayout('single') },
        { label: 'Varias a la vez (cuadrícula)', type: 'radio', checked: isGrid(), accelerator: 'CmdOrCtrl+G', click: () => setLayout('grid') },
      ],
    },
    {
      label: 'Horario de atención y no molestar',
      submenu: [
        {
          label: 'Avisar solo en horario de atención',
          type: 'checkbox',
          checked: settings.dnd.schedule,
          click: () => updateDnd({ schedule: !settings.dnd.schedule }),
        },
        { type: 'separator' },
        ...ATTENTION_HOURS.map(([start, end]) => ({
          label: `Atención de ${start} a ${end}`,
          type: 'radio',
          checked: settings.dnd.hours === `${end}-${start}`,
          click: () => updateDnd({ hours: `${end}-${start}`, schedule: true }),
        })),
        { type: 'separator' },
        {
          label: 'No molestar ahora (silenciar todo)',
          type: 'checkbox',
          checked: settings.dnd.enabled,
          click: () => updateDnd({ enabled: !settings.dnd.enabled }),
        },
      ],
    },
    {
      label: 'Apariencia',
      submenu: [
        { label: 'Claro', type: 'radio', checked: settings.theme === 'light', click: () => setTheme('light') },
        { label: 'Oscuro', type: 'radio', checked: settings.theme === 'dark', click: () => setTheme('dark') },
        { label: 'Igual que Windows', type: 'radio', checked: settings.theme === 'system', click: () => setTheme('system') },
      ],
    },
    {
      label: 'Notificaciones con botón Responder',
      type: 'checkbox',
      checked: settings.customNotifications,
      click: () => {
        settings.customNotifications = !settings.customNotifications;
        store.save();
        syncNotifyState();
      },
    },
    {
      label: 'Avisos de Yape y Plin (Enlace Móvil)',
      submenu: [
        {
          label: 'Avisar cuando llegue un Yape o Plin',
          type: 'checkbox',
          checked: settings.paymentAlerts,
          click: () => { settings.paymentAlerts = !settings.paymentAlerts; store.save(); pushPayments(); },
        },
        {
          label: 'Decir los pagos en voz alta',
          type: 'checkbox',
          checked: settings.paymentVoice,
          click: () => { settings.paymentVoice = !settings.paymentVoice; store.save(); },
        },
        {
          label: 'Probar aviso y voz',
          click: () => onPayment({ app: 'Yape', name: 'Melissa Galvez', amount: 50, at: Date.now(), test: true }),
        },
        { type: 'separator' },
        { label: 'Pagos de hoy…', click: showTodayPayments },
        { label: 'Revisar notificaciones de Enlace Móvil…', click: showPhoneLinkCheck },
      ],
    },
    {
      label: 'Burbuja flotante al llegar mensajes o pagos (3 segundos)',
      type: 'checkbox',
      checked: settings.bubble === true,
      click: () => setBubbleEnabled(settings.bubble !== true),
    },
    { label: '🎨 Crear estado u oferta…', click: () => win.webContents.send('ui:flyer') },
    { label: 'Respuestas rápidas…', click: openTemplatesDialog },
    {
      label: 'Páginas de rastreo',
      submenu: ['Shalom', 'Olva'].map((carrier) => ({
        label: `${carrier}: ${settings.trackingUrls[carrier] || '(sin configurar)'}…`,
        click: () => win.webContents.send('ui:tracking-url', { carrier, url: settings.trackingUrls[carrier] }),
      })),
    },
    { type: 'separator' },
    ...security,
    {
      label: 'Difuminar chats al salir de la app',
      type: 'checkbox',
      checked: settings.privacyBlur,
      click: () => { settings.privacyBlur = !settings.privacyBlur; store.save(); applyPrivacyBlur(); },
    },
    { type: 'separator' },
    {
      label: 'Mantener siempre encima (no se esconde al hacer clic en otro programa)',
      type: 'checkbox',
      checked: settings.alwaysOnTop,
      click: () => {
        settings.alwaysOnTop = !settings.alwaysOnTop;
        win.setAlwaysOnTop(settings.alwaysOnTop);
        store.save();
      },
    },
    {
      label: 'Suspender cuentas inactivas',
      submenu: [
        radio('hibernateMinutes', 0, 'Nunca'),
        radio('hibernateMinutes', 5, 'Después de 5 minutos'),
        radio('hibernateMinutes', 15, 'Después de 15 minutos'),
        radio('hibernateMinutes', 30, 'Después de 30 minutos'),
        radio('hibernateMinutes', 60, 'Después de 1 hora'),
      ],
    },
    {
      label: 'Al cerrar, seguir en la bandeja',
      type: 'checkbox',
      checked: settings.closeToTray,
      click: () => { settings.closeToTray = !settings.closeToTray; store.save(); },
    },
    {
      label: 'Iniciar con el sistema',
      type: 'checkbox',
      checked: settings.openAtLogin,
      click: () => {
        settings.openAtLogin = !settings.openAtLogin;
        app.setLoginItemSettings({ openAtLogin: settings.openAtLogin, args: ['--hidden'] });
        store.save();
      },
    },
    {
      label: 'Copia de seguridad',
      submenu: [
        { label: 'Exportar configuración…', click: exportBackup },
        { label: 'Importar configuración…', click: importBackup },
      ],
    },
    { type: 'separator' },
    { label: 'Ver uso de memoria', click: showMemory },
    { label: 'Registro de ventas…', click: () => win.webContents.send('ui:sales') },
    { label: 'Envíos pendientes…', click: () => win.webContents.send('ui:shipments') },
    { label: 'Remitentes de tickets (logo, QR, datos)…', click: () => win.webContents.send('ui:ticket-profiles') },
    { label: 'Formularios de envío (Shalom / Olva)…', click: () => win.webContents.send('ui:forms') },
    { type: 'separator' },
    { label: '☕ Invítale un cafecito al creador', click: () => win.webContents.send('ui:coffee') },
    { label: 'Buscar actualizaciones…', click: () => updater.checkNow() },
    { label: `Acerca de ${APP_NAME}`, click: showAbout },
    { type: 'separator' },
    { label: `Salir de ${APP_NAME}`, click: quit },
  ]).popup({ window: win });
}

function showAbout() {
  dialog.showMessageBox(win, {
    type: 'info',
    icon: nativeImage.createFromPath(ICON).resize({ width: 64, height: 64 }),
    title: `Acerca de ${APP_NAME}`,
    message: `${APP_NAME}  v${app.getVersion()}`,
    detail: `Creado por ${CREATOR}\n\nVarias cuentas de WhatsApp, Telegram, Meta Business Suite y más en una sola app.\n\n☕ ¿Te ayuda en tu negocio? Invítale un cafecito al creador por Yape: ${CREATOR_YAPE.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}\n\nInstalada en: ${path.dirname(app.getPath('exe'))}`,
  });
}

function showMemory() {
  const metrics = app.getAppMetrics();
  const mbByPid = new Map(metrics.map((m) => [m.pid, (m.memory.workingSetSize || 0) / 1024]));
  const lines = [];
  let accountsTotal = 0;
  for (const acc of openAccounts()) {
    const view = views.get(acc.id);
    if (!view) {
      lines.push(`${acc.name}: suspendida (0 MB)`);
      continue;
    }
    const mb = mbByPid.get(view.webContents.getOSProcessId()) || 0;
    accountsTotal += mb;
    lines.push(`${acc.name}: ${Math.round(mb)} MB${acc.keepAlive ? ' · siempre activa' : ''}`);
  }
  const total = metrics.reduce((sum, m) => sum + (m.memory.workingSetSize || 0), 0) / 1024;
  dialog.showMessageBox(win, {
    type: 'info',
    title: 'Uso de memoria',
    message: `Total de ${APP_NAME}: ${Math.round(total)} MB`,
    detail: `${lines.join('\n') || 'No hay cuentas.'}\n\nApp base (barra, procesos internos): ${Math.round(total - accountsTotal)} MB`,
  });
}

// ---------- Atajos ----------

function handleShortcut(event, input) {
  if (input.type !== 'keyDown' || !(input.control || input.meta) || locked) return;
  const list = openAccounts();
  const key = input.key.toLowerCase();
  if (/^[1-9]$/.test(key)) {
    const acc = list[Number(key) - 1];
    if (acc) setActive(acc.id);
  } else if (key === 'tab' && list.length) {
    const i = list.findIndex((a) => a.id === activeId);
    const next = list[(i + (input.shift ? -1 : 1) + list.length) % list.length];
    setActive(next.id);
  } else if (key === 'w' && activeId) {
    closeTab(activeId);
  } else if (key === 'l') {
    lockApp();
  } else if (key === 'g') {
    cycleLayout();
  } else if (key === 'r' && input.shift) {
    showQuickMenu();
  } else if (key === 'p') {
    openTicketFromSelection();
  } else if (key === 'k' && !input.shift && !input.alt) {
    // Buscador rápido: escribir lo que se quiere hacer ("ticket", "agencias Huancayo", "pagos"…).
    showWindow();
    win.webContents.focus();
    win.webContents.send('ui:palette');
  } else if (key === '=' || key === '+') {
    stepZoom(1);
  } else if (key === '-') {
    stepZoom(-1);
  } else if (key === '0') {
    stepZoom(0);
  } else {
    return;
  }
  event.preventDefault();
}

// ---------- IPC ----------

function registerIpc() {
  ipcMain.on('ui:ready', pushState);
  ipcMain.on('ui:overlay', (_e, open) => {
    overlayOpen = Boolean(open);
    applyLayout();
    pushState();
  });
  ipcMain.on('tab:select', (_e, id) => setActive(id));
  ipcMain.on('tab:menu', (_e, id) => showTabMenu(id));
  ipcMain.on('tab:close', (_e, id) => closeTab(id));
  ipcMain.on('add:menu', showAddMenu);
  ipcMain.on('add:service', (_e, service) => addAccount(service));
  ipcMain.on('settings:menu', showSettingsMenu);
  ipcMain.handle('settings:panel', () => (locked ? null : settingsPanel()));
  ipcMain.handle('settings:do', (_e, id, value) => (locked ? null : settingsDo(String(id), value)));
  ipcMain.on('layout:toggle', () => cycleLayout());
  ipcMain.on('lock:now', lockApp);
  ipcMain.on('quick:menu', showQuickMenu);
  ipcMain.on('ui:panel', (_e, width) => {
    panelWidth = Math.max(0, Math.min(1000, Number(width) || 0));
    applyLayout();
    pushState();
  });
  ipcMain.handle('sales:list', () => (locked ? [] : sales.list()));
  ipcMain.handle('sales:save', (_e, sale) => (locked ? { ok: false, error: 'La app está bloqueada.' } : saveSaleAndRefresh(sale)));
  ipcMain.handle('sales:delete', (_e, id) => {
    if (locked) return;
    sales.remove(id);
    receipts.cleanup(sales.usedReceipts());
    pushState();
  });
  ipcMain.handle('ship:list', () => (locked ? [] : sales.pendingShipments().map(shipmentView)));
  ipcMain.handle('ship:update', (_e, id, changes) => {
    if (locked) return { ok: false };
    const result = sales.updateShipment(id, changes || {});
    pushState();
    return result.ok ? { ok: true, sale: shipmentView(result.sale) } : result;
  });
  ipcMain.handle('ship:attach-receipt', (_e, id) => (locked ? null : attachReceipt(id)));
  ipcMain.handle('ship:track', (_e, id) => (locked ? { ok: false } : trackShipment(id)));
  ipcMain.handle('ship:set-url', (_e, carrier, url) => (locked ? { ok: false } : setTrackingUrl(carrier, url)));
  ipcMain.handle('ship:send', (_e, id) => (locked ? { ok: false } : sendShipmentToCustomer(id)));
  ipcMain.handle('sales:export', () => (locked ? false : exportSales()));
  // El botón de la luna apaga "no molestar" del todo (también el horario) o lo enciende ya.
  ipcMain.on('dnd:toggle', () => updateDnd(dndActive() ? { enabled: false, schedule: false } : { enabled: true }));
  ipcMain.handle('templates:get', () => store.get().templates.map((t) => ({
    ...t,
    images: (t.images || []).map((name) => ({ name, thumb: media.thumbnail(name) })).filter((img) => img.thumb),
  })));
  ipcMain.handle('templates:pick-images', () => (locked ? [] : pickTemplateImages()));
  ipcMain.handle('templates:save', (_e, list) => saveTemplates(list));
  ipcMain.handle('lock:unlock', (_e, password) => tryUnlock(password));
  ipcMain.handle('lock:reset', (_e, answer, password) => resetPassword(answer, password));
  ipcMain.handle('lock:save', (_e, payload) => savePassword(payload || {}));
  ipcMain.on('tab:rename', (_e, id, name) => {
    const acc = findAccount(id);
    const clean = String(name || '').trim().slice(0, 40);
    if (acc && clean) {
      acc.name = clean;
      store.save();
      syncNotifyState();
    }
    pushState();
  });
  ipcMain.on('tab:reorder', (_e, ids) => {
    const byId = new Map(accounts().map((a) => [a.id, a]));
    const open = ids.map((id) => byId.get(id)).filter((a) => a && !a.closed);
    if (open.length === openAccounts().length && new Set(open).size === open.length) {
      // Las demás (cerradas o de servicios desconocidos) se conservan al final.
      const rest = accounts().filter((a) => !open.includes(a));
      store.get().accounts = [...open, ...rest];
      store.save();
    }
    applyLayout();
    pushState();
  });
  ipcMain.on('badge:icon', (_e, dataUrl, count) => {
    if (process.platform !== 'win32' || !win) return;
    const image = count ? nativeImage.createFromDataURL(dataUrl) : null;
    win.setOverlayIcon(image, count ? `${count} sin leer` : '');
  });
  ipcMain.on('svc:notify', (event, payload) => {
    const id = idForWebContents(event.sender);
    if (!id || !payload || !Number.isInteger(payload.id)) return;
    // ¿Es la respuesta de un chat que espera datos de envío?
    if (!locked) announceShip(shipwatch.addNotification(id, payload.title, payload.body));
    paymatch.noteMessage(id, payload.title, payload.body, payload.id);
    showServiceNotification(id, payload);
  });
  ipcMain.handle('ticket:profiles', () => (locked ? [] : store.get().ticketProfiles.map(ticketProfileView)));
  ipcMain.handle('ticket:save-profiles', (_e, list) => (locked ? { ok: false } : saveTicketProfiles(list)));
  ipcMain.handle('ticket:pick-image', (_e, kind) => (locked ? null : pickTicketImage(kind)));
  ipcMain.handle('templates:insert', (_e, i) => {
    const t = store.get().templates[Number(i)];
    if (locked || !t) return false;
    insertTemplate(t);
    return true;
  });
  ipcMain.handle('palette:accounts', () => (locked ? [] : openAccounts().map((a) => ({ id: a.id, name: a.name, service: a.service }))));
  // Capturas de pago vistas en un chat (preload de la cuenta): ¿hace falta leerlas? y leerlas.
  ipcMain.handle('svc:need-op', (e) => !locked && process.platform === 'win32' && esVistaDeCuenta(e.sender) && findAccount(idForWebContents(e.sender))?.service === 'whatsapp' && pagosSinOperacion().length > 0);
  ipcMain.handle('svc:capture', (e, dataUrl) => (esVistaDeCuenta(e.sender) ? leerCapturaPago(dataUrl) : null));
  ipcMain.handle('pay:set-operation', (_e, at, op) => (locked ? false : paylog.setOperation(Number(at), op)));
  // Pagos de hoy para el ticket: el más parecido al destinatario (o al chat del pago) primero.
  ipcMain.handle('pay:for-ticket', (_e, name) => {
    if (locked) return [];
    const nombre = String(name || '');
    return paylog.read().payments.map((p) => ({
      at: p.at, app: p.app === 'BBVA' ? 'Plin' : p.app, name: p.name, amount: p.amount, operation: p.operation || '',
      score: nombre ? Math.max(paymatch.score(p.name, nombre), p.chat ? paymatch.score(p.name, p.chat.title) && paymatch.score(nombre, p.chat.title) : 0) : 0,
    })).sort((a, b) => b.score - a.score || b.at - a.at);
  });
  ipcMain.handle('ticket:print', (_e, ticket, options) => (locked ? { ok: false } : printTicket(ticket, { pdf: Boolean(options && options.pdf), printer: options && options.printer, editId: options && options.editId })));
  ipcMain.handle('prints:get', (_e, id) => {
    if (locked) return null;
    const saved = paylog.findPrint(String(id));
    return saved ? { id: saved.id, at: saved.at, ticket: saved.ticket } : null;
  });
  ipcMain.handle('prints:state', () => printsState());
  ipcMain.handle('prints:reprint', (_e, id) => (locked ? { ok: false } : reprintTicket(id)));
  ipcMain.handle('ticket:last-profile', () => store.get().settings.lastTicketProfile || '');
  // Pega en el chat abierto los datos del envío para que el cliente los confirme (el usuario presiona Enter).
  ipcMain.handle('ticket:to-chat', async (_e, text) => {
    const view = views.get(activeId);
    const message = String(text || '').slice(0, 3000);
    if (!view || locked || !message) {
      await copyText(message);
      return { ok: false };
    }
    view.webContents.focus();
    await pasteText(view.webContents, message);
    // Se mandaron los datos para que el cliente confirme: su "sí, correcto" avisará que ya se puede imprimir.
    const entry = shipwatch.find(activeId, await openChatTitle(view.webContents));
    if (entry) shipwatch.markConfirming(entry);
    return { ok: true };
  });
  ipcMain.on('forms:menu', () => {
    if (!locked) Menu.buildFromTemplate(shippingFormItems()).popup({ window: win });
  });
  ipcMain.handle('forms:get', () => ({
    forms: { [tickets.INFO_KEY]: shippingInfo(), ...shippingForms() },
    defaults: { [tickets.INFO_KEY]: store.get().ticketProfiles.some((p) => /fertisem/i.test(`${p.name} ${p.sender}`)) ? tickets.FERTISEM_INFO : tickets.DEFAULT_INFO, ...tickets.DEFAULT_FORMS },
  }));
  ipcMain.handle('forms:save', (_e, forms) => (locked ? { ok: false } : saveShippingForms(forms)));
  ipcMain.handle('ticket:printers', async () => {
    const printers = await win.webContents.getPrintersAsync();
    const saved = store.get().settings.ticketPrinter;
    return {
      printers: printers.map((p) => ({ name: p.name, label: p.displayName || p.name, isDefault: Boolean(p.isDefault) })),
      selected: saved === undefined ? null : saved,
    };
  });
  ipcMain.on('ticket:from-selection', openTicketFromSelection);
  ipcMain.on('coffee:copy', () => copyText(CREATOR_YAPE));
  ipcMain.handle('app:about', () => ({
    name: APP_NAME,
    version: app.getVersion(),
    creator: CREATOR,
    year: new Date().getFullYear(),
    installedAt: path.dirname(app.getPath('exe')),
    update: updater.state,
    changelog: CHANGELOG,
    equipos: sync.equipos(),
  }));
  ipcMain.handle('update:check', () => updater.check());
  ipcMain.on('update:download', () => { shell.openExternal(updater.DOWNLOAD_PAGE).catch(() => {}); });
  ipcMain.handle('update:install-now', (_e, opts = {}) => {
    // Al terminar la cuenta regresiva: si alguien está usando la PC, se espera a que la deje un minuto.
    if (opts && opts.auto && updater.MAC) return { ok: false, wait: true };
    if (opts && opts.auto && powerMonitor.getSystemIdleTime() < FORCE_IDLE) return { ok: false, wait: true };
    if (updater.state.status !== 'ready') return { ok: false, error: 'La actualización todavía se está descargando. Inténtalo en unos minutos.' };
    return updater.installNow() ? { ok: true } : { ok: false, error: 'No se pudo iniciar la actualización. Cierra y vuelve a abrir MultiChat.' };
  });
  ipcMain.handle('payments:state', () => paymentsState());
  ipcMain.handle('onboarding:state', () => onboardingState());
  ipcMain.on('rate:send', (_e, data) => { if (!locked) sendRating(data || {}); });
  ipcMain.on('rate:later', (_e, reason) => {
    const { settings } = store.get();
    settings.rateNextAt = Date.now() + RATE_AGAIN; // vuelve a pedirse mañana
    store.save();
  });
  ipcMain.on('onboarding:done', () => {
    store.get().settings.onboarded = true;
    store.save();
  });
  ipcMain.on('onboarding:printer', (_e, name) => {
    store.get().settings.ticketPrinter = String(name || '').slice(0, 200);
    store.save();
  });
  // Constancia del pago (imagen hecha por MultiChat) pegada en el chat del cliente; el vendedor presiona Enter.
  ipcMain.handle('payments:receipt', async (_e, at, dataUrl) => {
    if (locked) return { ok: false };
    const p = paylog.read().payments.find((x) => x.at === Number(at));
    const image = flyerImage(dataUrl);
    if (!p || !image || image.isEmpty()) return { ok: false };
    let view = views.get(activeId);
    if (p.chat && findAccount(p.chat.accountId)) {
      const abierto = await openPayChat({ chatAccountId: p.chat.accountId, chat: p.chat.title, chatNotifId: p.chat.notifId });
      view = abierto ? views.get(p.chat.accountId) : null;
    }
    await copyImage(image);
    if (!view) return { ok: true, copied: true };
    view.webContents.focus();
    view.webContents.paste();
    return { ok: true };
  });
  ipcMain.on('payments:confirm', (_e, at) => {
    const p = paylog.read().payments.find((x) => x.at === Number(at));
    if (p && p.chat && !locked) confirmPayment({ chatAccountId: p.chat.accountId, chat: p.chat.title, chatNotifId: p.chat.notifId, amount: p.amount, app: p.app, name: p.name });
  });
  ipcMain.on('payments:open-chat', (_e, at) => {
    const p = paylog.read().payments.find((x) => x.at === Number(at));
    if (p && p.chat) openPayChat({ chatAccountId: p.chat.accountId, chat: p.chat.title, chatNotifId: p.chat.notifId });
  });
  ipcMain.handle('flyer:pick-image', () => (locked ? null : pickFlyerImage()));
  ipcMain.on('ai:open', () => { if (!locked) openAssistantFromSelection(); });
  ipcMain.handle('ai:config', () => (locked ? { hasKey: false, context: '' } : assistantConfig()));
  ipcMain.handle('ai:save-config', (_e, config) => (locked ? { ok: false } : saveAssistantConfig(config)));
  ipcMain.handle('ai:suggest', async (_e, text, accountName) => {
    if (locked) return { ok: false, error: 'La app está bloqueada.' };
    const { settings } = store.get();
    // Sin clave de Anthropic (gratis): respuestas armadas con "Datos de tu negocio", sin IA.
    if (!assistant.decryptKey(settings.aiKey)) return localreply.sugerir(text, settings.aiContext);
    const result = await assistant.suggest({ storedKey: settings.aiKey, businessContext: settings.aiContext, customerMessage: text, accountName });
    if (result.ok) return result;
    const local = localreply.sugerir(text, settings.aiContext);
    return local.ok ? { ...local, aiError: result.error } : result;
  });
  // Envío por Shalom: consulta el rastreo público y la IA propone 3 respuestas solo con ese resultado.
  ipcMain.handle('ship:detect', (_e, text) => shalomtrack.detectar(text));
  ipcMain.handle('agencias:buscar', (_e, lugar) => (locked ? { ok: false } : shalomagencias.buscar(lugar)));
  ipcMain.handle('envio:tickets', () => (locked ? [] : ticketsParaAviso()));
  ipcMain.handle('shalompro:llenar', (_e, t) => (locked || !t || typeof t !== 'object' ? { ok: false } : llenarShalomPro(t)));
  ipcMain.handle('shalompro:enviar-clave', () => enviarClaveShalomPro());
  ipcMain.handle('rf:datos', (_e, payAt) => (locked ? null : datosBoleta(payAt)));
  ipcMain.handle('rf:llenar', (_e, d) => (locked || !d || typeof d !== 'object' ? { ok: false } : llenarRapifac(d)));
  ipcMain.handle('rf:cuentas', (_e, c) => {
    if (locked || !c || typeof c !== 'object') return null;
    const f = factConfig();
    const limpio = (x, n) => String(x || '').trim().slice(0, n);
    if (c.op === 'guardar' && c.cuenta) {
      const nombre = limpio(c.cuenta.nombre, 40) || 'Rapifac';
      const vendedor = limpio(c.cuenta.vendedor, 40) || 'VENTA ONLINE';
      const formato = c.cuenta.formato === 'Ticket' ? 'Ticket' : 'A4';
      const ya = f.cuentas.find((x) => x.id === c.cuenta.id);
      if (ya) Object.assign(ya, { nombre, vendedor, formato });
      else if (f.cuentas.length < 10) { const id = Date.now().toString(36); f.cuentas.push({ id, nombre, sistema: 'rapifac', vendedor, formato }); f.activa = id; }
    } else if (c.op === 'activa' && f.cuentas.some((x) => x.id === c.id)) f.activa = c.id;
    else if (c.op === 'quitar' && f.cuentas.length > 1 && c.id !== 'principal') {
      f.cuentas = f.cuentas.filter((x) => x.id !== c.id);
      if (store.get().settings.rapifacLogins) delete store.get().settings.rapifacLogins[c.id];
      if (f.activa === c.id) f.activa = f.cuentas[0].id;
    }
    store.save();
    return f;
  });
  ipcMain.handle('envio:leer-copiada', async () => {
    if (locked) return { ok: false };
    const r = await readShipTicket(await readClipboardImage());
    return { ...r, sugerido: sugerirTicket(r.texto, ticketsParaAviso()), texto: undefined };
  });
  ipcMain.handle('envio:avisar', (_e, printId, texto) => (locked ? { ok: false } : avisarEnvio(String(printId || ''), texto)));
  ipcMain.handle('agencias:enviadas', (_e, accountId) => (locked ? null : agenciasEnviadas(accountId).catch(() => null)));
  ipcMain.handle('agencias:por-destino', (_e, texto) => {
    if (locked) return null;
    const a = shalomagencias.agenciaPorDestino(String(texto || '').slice(0, 160));
    return a ? { nombre: a.nombre, direccion: a.direccion, ubicacion: a.ubicacion || '' } : null;
  });
  ipcMain.handle('agencias:completar', (_e, lugar) => (locked ? [] : shalomagencias.completar(lugar)));
  ipcMain.handle('agencias:tardara', (_e, lugar) => shalomagencias.tardara(lugar));
  // ---- Modo vendedor nuevo (guía) ----
  const pasosGuia = () => guia.limpiar(store.get().settings.guiaPasos) || guia.PASOS;
  ipcMain.handle('guia:get', () => (locked ? null : { on: Boolean(store.get().settings.guiaOn), pasos: pasosGuia(), acciones: guia.ACCIONES, base: guia.PASOS }));
  ipcMain.handle('guia:on', (_e, on) => {
    store.get().settings.guiaOn = Boolean(on);
    store.save();
    return true;
  });
  ipcMain.handle('guia:save', (_e, pasos) => {
    if (locked) return { ok: false };
    const limpios = pasos === null ? null : guia.limpiar(pasos);
    store.get().settings.guiaPasos = limpios;
    store.save();
    return { ok: true, pasos: limpios || guia.PASOS };
  });
  // Chat que se está atendiendo y si ya tiene pago o ticket hoy (para marcar esos pasos solos).
  ipcMain.handle('guia:chat', async () => {
    const view = views.get(activeId);
    if (locked || !view) return { chat: '' };
    const chat = await openChatTitle(view.webContents);
    if (!chat) return { chat: '' };
    const hoy = paylog.read();
    const mismo = (t) => String(t || '').trim().toLowerCase() === chat.toLowerCase();
    return {
      chat,
      accountId: activeId,
      pagado: hoy.payments.some((p) => p.chat && mismo(p.chat.title)),
      impreso: hoy.prints.some((p) => mismo(p.chat)),
    };
  });
  ipcMain.handle('guia:accion', (_e, accion) => {
    if (locked) return false;
    const acciones = {
      respuestas: () => showQuickMenu(),
      opciones: () => pasteShippingInfo(),
      agencias: () => win.webContents.send('ui:agencias', {}),
      formulario: () => Menu.buildFromTemplate(shippingFormItems()).popup({ window: win }),
      pagos: () => win.webContents.send('ui:payments-panel'),
      verificar: () => { win.webContents.send('ui:verify', { status: 'reading' }); readClipboardImage().then(verifyImage); },
      ticket: () => openTicketFromSelection(),
    };
    if (!acciones[accion]) return false;
    acciones[accion]();
    return true;
  });
  ipcMain.handle('mapa:datos', (_e, periodo) => {
    if (locked) return null;
    let forma = null;
    try { forma = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'ui', 'peru-mapa.json'), 'utf8')); } catch { /* sin mapa */ }
    return { forma, resumen: ventasmapa.resumen(['mes', 'anterior', '3m', 'ano', 'todo'].includes(periodo) ? periodo : 'mes') };
  });
  ipcMain.handle('agencias:estado', () => shalomagencias.estado());
  ipcMain.handle('agencias:actualizar', async () => { await revisarAgenciasShalom(true); return shalomagencias.estado(); });
  // Agencias elegidas → mensaje en el chat abierto (el vendedor presiona Enter).
  // Agencias Olva (tiendas y agentes), lista oficial de olvacourier.com/ubicanos.
  ipcMain.handle('olva:buscar', (_e, lugar) => (locked ? { ok: false } : olvaagencias.buscar(lugar)));
  ipcMain.handle('olva:por-nombre', (_e, texto) => (locked ? null : olvaagencias.porNombre(texto)));
  ipcMain.handle('olva:estado', () => olvaagencias.estado());
  ipcMain.handle('olva:pegar', async (_e, lugar, agencias) => {
    if (locked || !Array.isArray(agencias) || !agencias.length) return { ok: false };
    const texto = olvaagencias.mensaje(String(lugar || '').slice(0, 60), agencias.slice(0, 30).map((a) => ({
      nombre: String(a.nombre || '').slice(0, 160), direccion: String(a.direccion || '').slice(0, 240),
      tipo: a.tipo === 'Agente' ? 'Agente' : 'Tienda', dist: String(a.dist || '').slice(0, 60),
      horario: String(a.horario || '').slice(0, 120), km: Number.isFinite(a.km) ? Math.round(a.km) : 0,
    })));
    const view = views.get(activeId);
    if (!view) { await copyText(texto); return { ok: true, copied: true }; }
    view.webContents.focus();
    await pasteText(view.webContents, texto);
    return { ok: true };
  });
  ipcMain.handle('agencias:pegar', async (_e, lugar, agencias) => {
    if (locked || !Array.isArray(agencias) || !agencias.length) return { ok: false };
    const texto = shalomagencias.mensaje(String(lugar || ''), agencias.slice(0, 30).map((a) => ({
      nombre: String(a.nombre || '').slice(0, 80),
      direccion: String(a.direccion || '').slice(0, 300),
      tipo: String(a.tipo || '').slice(0, 30),
      ubicacion: String(a.ubicacion || '').slice(0, 160),
      envia: String(a.envia || '').slice(0, 60),
      recibe: String(a.recibe || '').slice(0, 60),
      horario: Array.isArray(a.horario) ? a.horario.slice(0, 4).map((h) => String(h).slice(0, 80)) : [],
      telefono: String(a.telefono || '').slice(0, 30),
      km: Number.isFinite(a.km) ? Math.round(a.km) : 0,
    })));
    const view = views.get(activeId);
    if (!view) { await copyText(texto); return { ok: true, copied: true }; }
    view.webContents.focus();
    await pasteText(view.webContents, texto);
    // Se recuerda qué agencias se le mandaron a este chat: al hacer su ticket se ponen solas (o se eligen).
    const chat = await openChatTitle(view.webContents);
    if (chat) recordarAgenciasEnviadas(activeId, chat, agencias.slice(0, 30));
    return { ok: true };
  });
  // Solo páginas permitidas, en el navegador de la persona.
  ipcMain.on('app:open-url', (_e, url) => {
    if (url === 'https://eldni.com/pe/buscar-datos-por-dni') shell.openExternal(url).catch(() => {});
  });
  // Ticket: DNI escrito y destinatario vacío → buscar el nombre (la ventana se cierra sola al tenerlo).
  ipcMain.on('dni:nombre', (_e, dni) => {
    const n = String(dni || '').replace(/\D/g, '');
    if (locked || !/^\d{8}$/.test(n)) return;
    sunatruc.abrirEldni({
      dni: n,
      parent: win,
      onName: (name) => { if (win && !win.isDestroyed()) win.webContents.send('ui:dni-name', { dni: n, name }); },
    });
  });
  ipcMain.on('ruc:consultar', (_e, numero) => {
    const q = sunatruc.detectar(String(numero || ''));
    if (q) consultarSunat(q);
    else if (win) win.webContents.send('ui:ruc', { status: 'resultado', ok: false, error: 'numero' });
  });
  ipcMain.handle('ship:from-clipboard', async () => (locked ? { ok: false } : readShipTicket(await readClipboardImage())));
  ipcMain.handle('ship:track-reply', async (_e, { orden, codigo, text } = {}) => {
    if (locked) return { ok: false, error: 'La app está bloqueada.' };
    const rastreo = await shalomtrack.rastrear(orden, codigo);
    const { settings } = store.get();
    // Sin clave de Anthropic (gratis): MultiChat arma las 3 respuestas con el resultado de Shalom.
    if (!assistant.decryptKey(settings.aiKey)) return { ok: true, replies: shalomtrack.respuestas(rastreo), rastreo, local: true };
    const { codigo_corregido: _fix, ...paraIa } = rastreo; // la IA no necesita (ni debe escribir) el código
    const result = await assistant.suggestShipping({ storedKey: settings.aiKey, customerMessage: text, rastreo: paraIa });
    // Si la IA falla (sin saldo, sin internet...), igual quedan las respuestas armadas por MultiChat.
    if (!result.ok) return { ok: true, replies: shalomtrack.respuestas(rastreo), rastreo, local: true, aiError: result.error };
    return { ...result, rastreo };
  });
  // La respuesta elegida se pega en el chat abierto; el usuario la revisa y presiona Enter.
  ipcMain.handle('ai:paste', async (_e, text) => {
    const view = views.get(activeId);
    if (locked || !view || typeof text !== 'string') return { ok: false };
    view.webContents.focus();
    await pasteText(view.webContents, text.slice(0, 4000));
    return { ok: true };
  });
  ipcMain.handle('flyer:save', (_e, dataUrl) => (locked ? { ok: false } : saveFlyer(dataUrl)));
  ipcMain.handle('flyer:paste', (_e, dataUrl) => pasteFlyer(dataUrl));
  // Verificar: captura copiada (Ctrl+C / recorte) o un monto escrito a mano.
  ipcMain.on('verify:clipboard', () => {
    if (locked) return;
    win.webContents.send('ui:verify', { status: 'reading' });
    readClipboardImage().then(verifyImage);
  });
  ipcMain.on('verify:manual', (_e, amount, time, ref) => {
    if (locked) return;
    const value = Number(String(amount).replace(',', '.'));
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(time || ''));
    // Código de seguridad (3 dígitos) o N° de operación (6 a 12 dígitos), escrito a mano.
    const r = String(ref || '').replace(/\D/g, '');
    sendVerifyResult({
      amount: value > 0 ? value : null, time: m ? { h: Number(m[1]), m: Number(m[2]) } : null, date: null,
      operation: r.length >= 6 ? r : '', code: r.length === 3 ? r : '', app: '',
    }, { manual: true });
  });
  ipcMain.on('payments:set', (_e, key, value) => { if (!locked) setPaymentOption(key, value); });
  ipcMain.on('payments:test', () => { if (!locked) onPayment({ app: 'Yape', name: 'Melissa Galvez', amount: 50, at: Date.now(), test: true }); });
  ipcMain.on('payments:open-phone-link', () => shell.openExternal('ms-phone:').catch(() => {}));
  ipcMain.on('theme:toggle', () => setTheme(nativeTheme.shouldUseDarkColors ? 'light' : 'dark'));
  ipcMain.on('reminders:menu', showRemindersMenu);
  ipcMain.handle('reminders:save', (_e, reminder) => (locked ? { ok: false, error: 'La app está bloqueada.' } : saveReminder(reminder || {})));
  notifier.register({ open: openFromNotification, reply: replyFromNotification });
  ipcMain.on('svc:notification-click', (event) => {
    const id = idForWebContents(event.sender);
    showWindow();
    if (id) setActive(id);
  });
}

// ---------- Avisos de Yape y Plin (por Enlace Móvil de Windows) ----------

let paymentWatcher = null;

// Yape → "te yapeó"; Plin y cobros de BBVA Empresas → "te plineó".
const PAY_VERB = { Yape: 'te yapeó', Plin: 'te plineó', BBVA: 'te plineó' };
const PAY_LABEL = { Yape: 'Yape', Plin: 'Plin · BBVA', BBVA: 'Plin · BBVA Empresas' };

// "Yape · correo BCP" cuando el pago se tomó del correo de constancia del BCP (aviso del nuevo Outlook).
const payLabel = (p) => (p.source === 'mail' ? `${PAY_LABEL[p.app]} · correo BCP` : PAY_LABEL[p.app]);

const money = (n) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Monto para decirlo en voz alta: "50 soles", "25 soles con 50 céntimos", "1 sol".
function spokenMoney(n) {
  const soles = Math.floor(n + 1e-9);
  const cents = Math.round((n - soles) * 100);
  const main = soles === 1 ? '1 sol' : `${soles} soles`;
  if (!soles) return `${cents} céntimos`;
  return cents ? `${main} con ${cents} céntimos` : main;
}

function announcePayment(payment) {
  if (!store.get().settings.paymentVoice || !win || win.isDestroyed()) return;
  const text = locked
    ? `Recibiste un ${payment.app}`
    : `${payment.repeated ? 'Atención, pago repetido. ' : ''}${payment.name.replace(/\*/g, '')} ${PAY_VERB[payment.app]} ${spokenMoney(payment.amount)}`
      // Código de seguridad dígito por dígito ("4, 2, 7") para compararlo con la captura del cliente.
      + (payment.code ? `. Código de seguridad: ${payment.code.split('').join(', ')}` : '');
  sayAloud(text);
}

const todayPayments = () => paylog.read().payments;

// Voz en voz alta con el motor de Windows (suena aunque haya música, la ventana esté oculta o la pantalla apagada);
// si Windows no tiene voz en español, la dice la ventana.
function sayAloud(text) {
  voice.speak(text, (t) => { if (win && !win.isDestroyed()) win.webContents.send('ui:speak', t); });
}

// payment.catchUp: llegó mientras MultiChat estaba cerrado; solo se registra, sin aviso ni voz.
function onPayment(payment) {
  // El mismo yapeo puede llegar por el celular y por el correo del BCP: si ya hay uno del mismo monto en los últimos
  // 5 minutos que vino por el otro camino, no se cuenta ni se avisa dos veces.
  if (!payment.test && paylog.read(paylog.dayKey(payment.at)).payments.some((p) => Math.abs(p.amount - payment.amount) < 0.005
    && Math.abs(p.at - payment.at) < 5 * 60000 && (p.source === 'mail') !== (payment.source === 'mail'))) return;
  // ¿Pago repetido? Mismo nombre y mismo monto hace menos de 15 minutos (captura reenviada o doble pago).
  const norm = (s) => paymatch.words(s).join(' ');
  if (!payment.test && paylog.read(paylog.dayKey(payment.at)).payments.some((p) => Math.abs(p.amount - payment.amount) < 0.005
    && norm(p.name) === norm(payment.name) && Math.abs(p.at - payment.at) < 15 * 60000 && (p.source === 'mail') === (payment.source === 'mail'))) {
    payment.repeated = true;
  }
  // ¿De qué chat es? (sugerencia: nombre parecido o el único que mandó una foto hace poco)
  const waitingChats = shipwatch.all ? shipwatch.all() : [];
  const found = payment.catchUp ? null : paymatch.match(payment.name, waitingChats);
  if (found && findAccount(found.accountId)) payment.chat = { accountId: found.accountId, title: found.chat, why: found.why, notifId: found.notifId };
  if (!payment.test) paylog.addPayment(payment);
  pushPayments();
  if (payment.catchUp || (!payment.test && !store.get().settings.paymentAlerts)) return;
  const list = todayPayments();
  const verb = PAY_VERB[payment.app];
  // Los pagos se avisan siempre, también en "no molestar": son ventas.
  notifier.show({
    kind: 'payment',
    payApp: payment.app,
    accountName: payLabel(payment),
    title: locked ? `Pago recibido por ${payment.app}` : `${payment.repeated ? '⚠ Pago repetido · ' : ''}${payment.name} ${verb} ${money(payment.amount)}${payment.code ? ` · Cód. ${payment.code}` : ''}`,
    body: locked ? 'Desbloquea MultiChat Pro para ver el detalle'
      : payment.test ? 'Prueba: así llegarán los pagos de Yape y Plin'
        : payment.chat ? `💬 ${payment.chat.why === 'foto' ? '¿Es de' : 'Chat:'} ${payment.chat.title}${payment.chat.why === 'foto' ? '? (mandó una foto)' : ''} · ${findAccount(payment.chat.accountId).name} — clic para abrirlo`
          : `Hoy: ${list.length} pago${list.length === 1 ? '' : 's'} · ${money(list.reduce((t, p) => t + p.amount, 0))}`,
    canReply: false,
    ...(payment.chat && !locked ? { chatAccountId: payment.chat.accountId, chat: payment.chat.title, chatNotifId: payment.chat.notifId, amount: payment.amount, app: payment.app, name: payment.name } : {}),
  });
  announcePayment(payment);
  if (!locked) bubble.showPayment(`${payment.app === 'Yape' ? '💜' : '💚'} + ${money(payment.amount)} · ${payment.name.split(' ')[0]}`);
}

let lastPhoneAt = 0;

function onPhoneNotification(item) {
  lastPhoneAt = Math.max(lastPhoneAt, item.at);
  paylog.addNotification(item);
  // "Leer todas las notificaciones del celular": los pagos ya se dicen aparte; se respeta el horario de atención.
  const { settings } = store.get();
  if (!item.catchUp && settings.readAllPhone && !item.payment && !locked && !dndActive() && win && !win.isDestroyed()) {
    const [app, ...rest] = item.texts;
    sayAloud(`${rest.length ? `${app}. ${rest.join('. ')}` : app}`.slice(0, 220));
  }
  pushPayments();
}

// El panel de pagos (botón de la barra) se actualiza en vivo.
// ---------- N° de operación leído de la captura del cliente ----------
const esVistaDeCuenta = (wc) => [...views.values()].some((v) => v.webContents === wc);
// Pagos de hoy (de las últimas 3 horas) que todavía no tienen N° de operación.
function pagosSinOperacion() {
  return paylog.read().payments.filter((p) => !p.operation && Date.now() - p.at < 3 * 60 * 60 * 1000);
}
let lecturasMinuto = { at: 0, n: 0 };
async function leerCapturaPago(dataUrl) {
  if (locked || process.platform !== 'win32' || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,') || dataUrl.length > 12_000_000) return null;
  const sin = pagosSinOperacion();
  if (!sin.length) return null;
  // Máximo 12 lecturas por minuto (el lector de Windows usa un poco de CPU).
  if (Date.now() - lecturasMinuto.at > 60_000) lecturasMinuto = { at: Date.now(), n: 0 };
  if (++lecturasMinuto.n > 12) return null;
  const img = nativeImage.createFromDataURL(dataUrl);
  if (img.isEmpty()) return null;
  const { width } = img.getSize();
  const grande = width < 900 ? img.resize({ width: width * 2, quality: 'best' }) : img;
  const info = verify.parseReceipt(await verify.readImageText(grande.toPNG()));
  if (!info.operation || !info.amount) return null;
  // Mismo monto y, si se pueden comparar, mismo código de seguridad o la hora de la captura cerca del aviso.
  const cerca = (p) => {
    if (!info.time) return true;
    const d = new Date(p.at);
    return Math.abs(d.getHours() * 60 + d.getMinutes() - (info.time.h * 60 + info.time.m)) <= 15;
  };
  const mismoMonto = sin.filter((p) => Math.abs(p.amount - info.amount) < 0.01);
  let elegidos = info.code ? mismoMonto.filter((p) => p.code === info.code) : [];
  if (!elegidos.length) elegidos = mismoMonto.filter((p) => !p.code || !info.code).filter(cerca);
  if (elegidos.length !== 1) return null;
  // El mismo N° no puede quedar en dos pagos.
  if (paylog.read().payments.some((p) => p.operation === info.operation)) return null;
  paylog.setOperation(elegidos[0].at, info.operation);
  pushPayments();
  return { ok: true, operation: info.operation };
}

function pushPayments() {
  if (win && !win.isDestroyed()) win.webContents.send('payments:update');
}

async function paymentsState() {
  const { settings } = store.get();
  const log = locked ? { payments: [], notifications: [], prints: [] } : paylog.read();
  const dbFound = process.platform === 'win32' && fs.existsSync(payments.databasePath());
  return {
    prints: log.prints.length,
    alerts: settings.paymentAlerts,
    voice: settings.paymentVoice,
    readAll: settings.readAllPhone,
    keepAwake: settings.keepAwake,
    windows: process.platform === 'win32',
    phoneLink: { running: await payments.phoneLinkRunning(), dbFound, lastAt: lastPhoneAt, watching: Boolean(paymentWatcher && paymentWatcher.running) },
    today: log.payments.map((p) => ({
      app: p.app, label: payLabel(p), name: p.name, amount: p.amount, at: p.at, repeated: Boolean(p.repeated), code: p.code || '', operation: p.operation || '',
      chat: p.chat && findAccount(p.chat.accountId) ? { title: p.chat.title, account: findAccount(p.chat.accountId).name, why: p.chat.why } : null,
    })),
    total: log.payments.reduce((t, p) => t + p.amount, 0),
    recent: log.notifications.slice(0, 60),
  };
}

function setPaymentOption(key, value) {
  const map = { alerts: 'paymentAlerts', voice: 'paymentVoice', readAll: 'readAllPhone', keepAwake: 'keepAwake' };
  if (!map[key]) return;
  store.get().settings[map[key]] = Boolean(value);
  store.save();
  if (key === 'keepAwake') syncKeepAwake();
}

function setBubbleEnabled(enabled) {
  store.get().settings.bubble = enabled;
  store.save();
  if (!enabled) bubble.hide();
  pushState();
}

// "Seguir avisando con la pantalla apagada": ver screensaver.js (pantalla negra de MultiChat, la laptop sigue despierta).
function syncKeepAwake() {
  screensaver.sync();
}

function syncPaymentWatcher() {
  if (process.platform !== 'win32') return;
  // Siempre vigila (los avisos se activan o no con "paymentAlerts"), así el panel muestra lo que llega del celular.
  // Retoma desde la última notificación leída: lo que llegó con MultiChat cerrado se registra (sin avisar).
  paymentWatcher = paymentWatcher || payments.createWatcher({
    onPayment,
    onPhoneNotification,
    initialId: store.get().settings.phoneLastId || null,
    onProgress: (id) => {
      store.get().settings.phoneLastId = id;
      store.save();
    },
  });
  paymentWatcher.start();
}

// ---------- Verificador de pagos (capturas de Yape / Plin) ----------

// Pagos registrados del día de trabajo actual.
function paymentsForReceipt(info) {
  return paylog.read().payments; // solo se guarda el día de trabajo actual
}

function sendVerifyResult(info, extra = {}) {
  const result = verify.match(info, paymentsForReceipt(info));
  // Pago confirmado con la captura del cliente: su N° de operación queda guardado para la boleta y el ticket.
  if (result.status === 'confirmed' && info.operation && result.matches.length === 1 && !result.matches[0].operation) {
    paylog.setOperation(result.matches[0].at, info.operation);
    result.matches[0] = { ...result.matches[0], operation: info.operation };
  }
  win.webContents.send('ui:verify', {
    ...result,
    info,
    matches: result.matches.map((p) => ({ app: p.app, label: payLabel(p), name: p.name, amount: p.amount, at: p.at, diffMin: p.diffMin, code: p.code || '', operation: p.operation || '' })),
    ...extra,
  });
}

// Clic derecho en una imagen del chat → se lee su texto y se compara con los pagos que llegaron.
// Foto del ticket de Shalom → N° de orden y código (lector de texto de Windows) → asistente con la consulta lista.
async function readShipTicket(image) {
  if (!image || image.isEmpty()) return { ok: false, error: 'No se pudo tomar la imagen. Cópiala (clic derecho → Copiar imagen) y vuelve a intentar.' };
  if (process.platform !== 'win32') return { ok: false, error: 'La lectura de fotos funciona en Windows. Escribe el N° de orden y el código del ticket.' };
  // Agrandar ayuda a leer la letra chica del ticket.
  const { width } = image.getSize();
  const big = width && width < 1600 ? image.resize({ width: width * 2, quality: 'best' }) : image;
  const text = await verify.readImageText(big.toPNG());
  const found = shalomtrack.desdeTicket(text);
  if (!found.orden && !found.codigo) return { ok: false, error: 'No se encontró el N° de orden ni el código en la foto. Escríbelos del ticket.', texto: text };
  return { ok: true, ...found, texto: text };
}

// ---------- Aviso de envío al cliente con la foto de la guía de Shalom ----------
// Se lee el N° de orden y el código de la guía, se busca de quién es entre los tickets impresos hoy (por el nombre
// que aparece en la guía) y se deja listo el mensaje "Tu pedido fue enviado" para pegarlo en su chat (tú das Enter).
function ticketsParaAviso() {
  return paylog.read().prints.map((p) => ({
    id: p.id, at: p.at, name: p.ticket.name || '', carrier: p.ticket.carrier || '', destination: p.ticket.destination || '',
    agent: p.ticket.agent || '', address: p.ticket.address || '', olvaMode: p.ticket.olvaMode || '', chat: p.chat || '', conChat: Boolean(p.chat && p.accountId),
  }));
}
function sugerirTicket(texto, lista) {
  const t = String(texto || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const puntos = lista.map((p) => String(p.name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/\s+/).filter((w) => w.length >= 3 && t.includes(w)).length);
  const max = Math.max(0, ...puntos);
  return max >= 2 && puntos.filter((x) => x === max).length === 1 ? lista[puntos.indexOf(max)].id : '';
}
async function avisoEnvioDesdeImagen(wc, x, y) {
  if (locked) return;
  showWindow();
  win.webContents.send('ui:aviso-envio', { leyendo: true });
  wc.copyImageAt(x, y);
  await sleep(400);
  const r = await readShipTicket(await readClipboardImage());
  const lista = ticketsParaAviso();
  win.webContents.send('ui:aviso-envio', { ...r, lista, sugerido: sugerirTicket(r.texto, lista), texto: undefined });
}
async function avisarEnvio(printId, texto) {
  const p = paylog.read().prints.find((x) => x.id === printId);
  const msg = String(texto || '').slice(0, 2000);
  if (!msg) return { ok: false };
  if (p && p.chat && p.accountId && findAccount(p.accountId) && await openPayChat({ accountId: p.accountId, chat: p.chat }).catch(() => false)) {
    const view = views.get(p.accountId);
    view.webContents.focus();
    await pasteText(view.webContents, msg);
    return { ok: true };
  }
  await copyText(msg);
  return { ok: true, copied: true };
}

// ---------- Boleta / factura en Rapifac (solo en esta PC) ----------
// El vendedor dice qué emitir (boleta o factura, documento del cliente, productos, Yape o Plin y N° de operación) y
// MultiChat lo llena en Rapifac en una ventana emergente. El vendedor revisa y presiona Emitir; en "Vendedor" se elige
// Venta Online. La configuración y el usuario son de esta PC: no se sincronizan ni van en copias de seguridad.
let rfWin = null;
let rfTimer = null;
let rfOcupado = false;
let rfPendiente = null; // { datos, at, h, numero, emitirAt, avisadoListo, hecho, payAt }
let rfTecleado = null;
let rfNavAt = 0;
let rfCuentaId = ''; // cuenta de facturación abierta en la ventana
let rfUltimo = null; // último comprobante emitido: { numero, chat, at, h, pdfListo } (para pasar su PDF al chat)
const CUENTAS_RF = ['YAPE', 'PLIN', 'TRANSFERENCIA', 'TARJETA', 'CAJA'];
const sesionesRf = new WeakSet();
// Cuentas de facturación de esta PC (por ejemplo una por empresa). La primera se crea sola: "Rapifac".
function factConfig() {
  const s = store.get().settings;
  let f = s.facturacion;
  if (!f || typeof f !== 'object' || !Array.isArray(f.cuentas) || !f.cuentas.length) {
    const viejo = f && typeof f === 'object' ? f : {};
    f = { cuentas: [{ id: 'principal', nombre: 'Rapifac', sistema: 'rapifac', vendedor: viejo.vendedor || 'VENTA ONLINE' }], activa: 'principal', oculto: viejo.sistema === 'ninguno' };
    s.facturacion = f;
    store.save();
  }
  if (s.rapifacLogin) { s.rapifacLogins = { ...(s.rapifacLogins || {}), principal: s.rapifacLogin }; s.rapifacLogin = null; store.save(); }
  return f;
}
function cuentaFact(id) {
  const f = factConfig();
  return f.cuentas.find((c) => c.id === (id || f.activa)) || f.cuentas[0];
}
const particionRf = (id) => (id === 'principal' ? 'persist:rapifac' : `persist:rapifac-${id}`);
function loginRf(id = rfCuentaId || factConfig().activa) {
  const g = (store.get().settings.rapifacLogins || {})[id];
  if (!g || !g.ruc || !g.dni || !g.pass) return null;
  const pass = assistant.decryptKey(g.pass);
  return pass ? { ruc: g.ruc, dni: g.dni, pass } : null;
}
function guardarLoginRf() {
  const datos = rfTecleado;
  rfTecleado = null;
  if (!datos || !safeStorage.isEncryptionAvailable()) return;
  const g = loginRf();
  if (g && g.ruc === datos.ruc && g.dni === datos.dni && g.pass === datos.pass) return;
  const s = store.get().settings;
  s.rapifacLogins = { ...(s.rapifacLogins || {}), [rfCuentaId || 'principal']: { ruc: datos.ruc, dni: datos.dni, pass: assistant.encryptKey(datos.pass) } };
  store.save();
  notifier.show({ kind: 'vip-info', accountName: 'Rapifac', canReply: false, title: '🔒 Usuario de Rapifac guardado en esta PC', body: 'Cifrado con Windows, solo en esta computadora. Cuando Rapifac cierre la sesión, MultiChat entra solo. Para borrarlo: ⚙ → Facturación.' });
}
function abrirVentanaRf(cuentaId = factConfig().activa) {
  // Otra cuenta de facturación: se cierra la ventana de la anterior (cada cuenta tiene su propia sesión).
  if (rfWin && !rfWin.isDestroyed() && rfCuentaId !== cuentaId) { rfWin.destroy(); rfWin = null; }
  if (rfWin && !rfWin.isDestroyed()) {
    if (rfWin.isMinimized()) rfWin.restore();
    rfWin.show();
    rfWin.focus();
    if (!rfTimer) rfTimer = setInterval(pasoRapifac, 1200);
    return rfWin;
  }
  rfCuentaId = cuentaId;
  const ses = session.fromPartition(particionRf(cuentaId));
  setupSession(ses);
  if (!sesionesRf.has(ses)) { sesionesRf.add(ses); ses.on('will-download', pdfRapifac); }
  const b = win && !win.isDestroyed() ? win.getBounds() : { x: 0, y: 0, width: 1366, height: 900 };
  const ancho = Math.min(1380, Math.max(900, b.width - 60));
  const alto = Math.min(860, Math.max(600, b.height - 40));
  rfWin = new BrowserWindow({
    parent: win || undefined, x: Math.round(b.x + (b.width - ancho) / 2), y: Math.round(b.y + (b.height - alto) / 2),
    width: ancho, height: alto, minWidth: 900, minHeight: 600, title: 'Rapifac · MultiChat', icon: ICON, autoHideMenuBar: true, show: false,
    webPreferences: { session: ses, contextIsolation: true, sandbox: true, spellcheck: false },
  });
  const wc = rfWin.webContents;
  wc.setWindowOpenHandler(({ url }) => (/^(blob|data):|\.pdf(\?|$)/i.test(url) ? (wc.downloadURL(url), { action: 'deny' }) : hostMatches(url, rapifac.HOSTS)
    ? { action: 'allow', overrideBrowserWindowOptions: { width: 1000, height: 760, autoHideMenuBar: true, icon: ICON, parent: rfWin } }
    : (safeOpenExternal(url), { action: 'deny' })));
  wc.on('will-navigate', (e, url) => { if (!hostMatches(url, rapifac.HOSTS) && !/^(file|blob|data):/.test(url)) { e.preventDefault(); safeOpenExternal(url); } });
  wc.on('context-menu', (_e, params) => Menu.buildFromTemplate([
    ...(params.isEditable ? [{ role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }] : [{ role: 'copy', label: 'Copiar', enabled: Boolean(params.selectionText) }]),
    { type: 'separator' },
    { label: 'Volver a cargar', click: () => wc.reload() },
  ]).popup({ window: rfWin }));
  wc.on('console-message', (e, _level, message) => {
    const m = String((e && e.message) || message || '');
    if (!hostMatches(wc.getURL(), rapifac.HOSTS) && !/^file:/.test(wc.getURL())) return;
    if (m === '__mc_rf_emitir__') { if (rfPendiente && !rfPendiente.hecho) { rfPendiente.emitirAt = Date.now(); rfPendiente.h.emitir = 1; } }
    else if (m.startsWith('__mc_rflogin__')) {
      try {
        const j = JSON.parse(m.slice(14));
        if (/^\d{11}$/.test(j.ruc) && /^\d{8,9}$/.test(j.dni) && j.pass) rfTecleado = { ruc: j.ruc, dni: j.dni, pass: String(j.pass).slice(0, 200) };
      } catch { /* nada */ }
    }
  });
  const titulo = `${cuentaFact(cuentaId).nombre} · Facturación · MultiChat`;
  rfWin.setTitle(titulo);
  wc.on('page-title-updated', (e) => { e.preventDefault(); if (rfWin) rfWin.setTitle(titulo); });
  rfWin.once('ready-to-show', () => { if (rfWin && !rfWin.isDestroyed()) rfWin.show(); });
  // La ✕ la oculta: la próxima vez aparece al instante, con la sesión abierta.
  rfWin.on('close', (e) => { if (!quitting) { e.preventDefault(); rfWin.hide(); } });
  rfWin.on('hide', () => { if (!rfPendiente || rfPendiente.hecho) { clearInterval(rfTimer); rfTimer = null; } });
  const esta = rfWin;
  rfWin.on('closed', () => { if (rfWin === esta) { rfWin = null; clearInterval(rfTimer); rfTimer = null; } });
  clearInterval(rfTimer);
  rfTimer = setInterval(pasoRapifac, 1200);
  wc.loadURL(rapifac.URL_REGISTRO);
  return rfWin;
}
// Última cotización enviada en el chat abierto (el PDF "COTIZACION-C001-2015-....pdf"): el cliente paga la última.
async function ultimaCotizacionChat() {
  const view = activeId && views.get(activeId);
  if (!view || locked) return '';
  try {
    const t = await view.webContents.executeJavaScript(`(() => { const m = document.querySelector('#main'); return m ? m.innerText.slice(-30000) : ''; })()`, true);
    const todas = [...String(t || '').matchAll(/COTIZACI[OÓ]N[-_ ]([A-Z]\d{3})[-_ ](\d{1,8})/gi)];
    const u = todas[todas.length - 1];
    return u ? `${u[1].toUpperCase()}-${Number(u[2])}` : '';
  } catch { return ''; }
}
// Datos para el formulario de MultiChat: el pago, y el DNI/nombre del último ticket del mismo chat.
async function datosBoleta(payAt) {
  const hoy = paylog.read();
  const pago = payAt ? hoy.payments.find((p) => p.at === Number(payAt)) : null;
  let doc = '', nombre = '';
  const chat = pago && pago.chat ? pago.chat.title : '';
  if (chat) {
    const t = hoy.prints.find((x) => x.chat === chat && x.ticket);
    if (t) { doc = String(t.ticket.dni || '').replace(/\D/g, ''); nombre = String(t.ticket.name || ''); }
  }
  return {
    pago: pago ? { at: pago.at, amount: pago.amount, app: pago.app, name: pago.name, operation: pago.operation || '', chat } : null,
    doc, nombre, config: factConfig(), coti: await ultimaCotizacionChat(),
  };
}
async function llenarRapifac(d) {
  const f = cuentaFact(d.cuentaFact);
  if (locked || !f || f.sistema !== 'rapifac') return { ok: false, error: 'Elige una cuenta de facturación.' };
  const doc = String(d.doc || '').replace(/\D/g, '');
  const tipo = d.tipo === 'factura' ? 'factura' : 'boleta';

  if (doc && doc.length !== 8 && doc.length !== 11) return { ok: false, error: 'El documento debe ser DNI (8) o RUC (11).' };
  const items = rapifac.leerProductos(d.productos);
  // Cotización: "2015" o "C001-2015" (serie C001 si no se escribe).
  const mc = String(d.cotizacion || '').toUpperCase().replace(/\s/g, '').match(/^(?:([A-Z]\d{3})-?)?0*(\d{1,8})$/);
  const coti = mc ? { serie: mc[1] || 'C001', num: mc[2] } : null;
  if (d.cotizacion && String(d.cotizacion).trim() && !coti) return { ok: false, error: 'Escribe la cotización así: 2015 o C001-2015.' };
  if (!coti && !items.length) return { ok: false, error: 'Escribe los productos o el N° de cotización.' };
  // Con cotización, el cliente viene de ella; sin cotización, la factura necesita el RUC.
  if (tipo === 'factura' && !coti && doc.length !== 11) return { ok: false, error: 'Para factura escribe el RUC del cliente (11 dígitos).' };
  if (tipo === 'factura' && doc && doc.length !== 11) return { ok: false, error: 'Para factura el documento debe ser RUC (11 dígitos).' };
  const datos = {
    tipo, doc, nombre: String(d.nombre || '').slice(0, 100), items,
    cuenta: CUENTAS_RF.includes(d.cuenta) ? d.cuenta : '',
    formato: f.formato === 'Ticket' ? 'Ticket' : 'A4',
    coti,
    op: String(d.op || '').replace(/\D/g, '').slice(0, 14),
    vendedor: String(f.vendedor || 'VENTA ONLINE').slice(0, 40),
    monto: Number(d.monto) || 0,
  };
  // Chat del cliente (para pasarle el PDF): el del pago, o el chat abierto ahora en MultiChat.
  const pago = d.payAt ? paylog.read().payments.find((x) => x.at === Number(d.payAt)) : null;
  let chat = pago && pago.chat && pago.chat.title ? { accountId: pago.chat.accountId, title: pago.chat.title, notifId: pago.chat.notifId } : null;
  if (!chat && activeId && views.get(activeId)) {
    const title = await openChatTitle(views.get(activeId).webContents).catch(() => '');
    if (title) chat = { accountId: activeId, title };
  }
  rfPendiente = { datos, at: Date.now(), h: {}, payAt: Number(d.payAt) || 0, hecho: false, chat };
  const v = abrirVentanaRf(f.id);
  if (rfWin && !rfWin.isDestroyed() && !/Comprobantes\/Registro/i.test(rfWin.webContents.getURL())) rfWin.webContents.loadURL(rapifac.URL_REGISTRO);
  v.focus();
  return { ok: true };
}
async function pasoRapifac() {
  const view = rfWin && !rfWin.isDestroyed() ? rfWin : null;
  if (!view) { clearInterval(rfTimer); rfTimer = null; return; }
  const p = rfPendiente && !rfPendiente.hecho && Date.now() - rfPendiente.at < 30 * 60_000 ? rfPendiente : null;
  const u = !p && rfUltimo && !rfUltimo.pdfListo && Date.now() - rfUltimo.at < 5 * 60_000 ? rfUltimo : null;
  if (!p && !view.isVisible()) { clearInterval(rfTimer); rfTimer = null; return; } // sin nada que hacer: se apaga
  if (locked || rfOcupado || view.webContents.isLoading()) return;
  rfOcupado = true;
  const login = loginRf();
  const f = cuentaFact(rfCuentaId);
  const datos = { ...(p ? p.datos : {}), login, autoLogin: Boolean(login), pendiente: Boolean(p) && !p.emitirAt, pdf: Boolean(u), vendedor: f.vendedorAuto === false ? '' : (p ? p.datos.vendedor : f.vendedor || '') };
  let r;
  try { r = await view.webContents.executeJavaScript(rapifac.stepScript(datos, p ? p.h : u ? u.h : {}), true); } catch { r = null; } finally { rfOcupado = false; }
  if (!r) return;
  if (u && r.intentados.includes('pdf')) u.h.pdf = 1;
  // N° de operación: se teclea en la casilla que la página dejó lista (como lo haría una persona).
  if (r.teclear && p) view.webContents.insertText(String(r.teclear));
  if (r.paso === 'login' || r.paso === 'cuentas') { for (const k of r.intentados) if (p) p.h[k] = (p.h[k] || 0) + 1; return; }
  if (rfTecleado) guardarLoginRf();
  // Entró al menú o a la lista de ventas: se va directo al registro del comprobante.
  if (p && r.paso === 'sistema' && Date.now() - rfNavAt > 6000) { rfNavAt = Date.now(); view.webContents.loadURL(rapifac.URL_REGISTRO); return; }
  if (!p) return;
  for (const k of r.intentados) p.h[k] = (p.h[k] || 0) + 1;
  if (r.paso === 'registro' && r.numero && !p.emitirAt) p.numero = r.numero;
  win.webContents.send('ui:rf-estado', { texto: rapifac.resumen(r), avisos: r.avisos, listo: Boolean(r.listo), total: r.total || 0 });
  if (r.listo && !p.avisadoListo) {
    p.avisadoListo = true;
    const dif = p.datos.monto && r.total && Math.abs(r.total - p.datos.monto) > 0.009;
    notifier.show({
      kind: 'vip-info', accountName: 'Rapifac', canReply: false,
      title: `🧾 ${p.datos.tipo === 'factura' ? 'Factura' : 'Boleta'} lista para revisar${r.total ? ` · S/ ${r.total.toFixed(2)}` : ''}`,
      body: (dif ? `⚠ El total (S/ ${r.total.toFixed(2)}) no es igual al pago (S/ ${p.datos.monto.toFixed(2)}): revisa precios o cantidades. ` : '')
        + 'Revisa y presiona Emitir. En "Vendedor" elijo ' + p.datos.vendedor + '.',
    });
  }
  // Emitida: después de Emitir y Vendedor aparece el diálogo de imprimir/PDF o el número del comprobante avanza.
  if (p.emitirAt && (r.dialogoImprimir || (r.paso === 'registro' && r.numero && p.numero && r.numero !== p.numero))) {
    p.hecho = true;
    const doc = p.numero || '';
    if (p.payAt && doc) paylog.setComprobante && paylog.setComprobante(p.payAt, doc);
    rfUltimo = { numero: doc, chat: p.chat, at: Date.now(), h: {}, tipo: p.datos.tipo };
    pushPayments();
    win.webContents.send('ui:rf-emitida', { doc });
    notifier.show({ kind: 'vip-info', accountName: 'Rapifac', canReply: false, title: `✅ ${p.datos.tipo === 'factura' ? 'Factura' : 'Boleta'} ${doc} emitida`, body: `Quedó anotada en Pagos de hoy. ${p.chat ? `Al bajar el PDF lo pongo en el chat de ${p.chat.title} (tú presionas Enter).` : 'Elige imprimir o PDF en Rapifac.'}` });
  }
}
// PDF que baja Rapifac: se guarda en Documentos/MultiChat/Comprobantes y, si es del comprobante recién emitido,
// se adjunta en el chat del cliente (WhatsApp muestra la vista previa; el usuario presiona Enter).
function pdfRapifac(_e, item) {
  const nombre = String(item.getFilename() || `comprobante-${Date.now()}.pdf`).replace(/[\\/:*?"<>|]+/g, '_');
  const dir = path.join(app.getPath('documents'), 'MultiChat', 'Comprobantes');
  try { fs.mkdirSync(dir, { recursive: true }); } catch { /* ya existe */ }
  const destino = path.join(dir, /\.pdf$/i.test(nombre) ? nombre : `${nombre}.pdf`);
  item.setSavePath(destino);
  item.once('done', async (_ev, estado) => {
    if (estado !== 'completed') return;
    const u = rfUltimo && !rfUltimo.pdfListo && Date.now() - rfUltimo.at < 15 * 60_000 ? rfUltimo : null;
    if (u) u.pdfListo = destino;
    if (rfWin && !rfWin.isDestroyed() && rfWin.isVisible() && u) rfWin.hide();
    const ok = u && u.chat ? await adjuntarArchivoChat(u.chat, destino).catch(() => false) : false;
    notifier.show({
      kind: 'vip-info', accountName: 'Rapifac', canReply: false,
      title: ok ? `📄 PDF ${u.numero || ''} listo en el chat de ${u.chat.title}` : `📄 PDF guardado: ${path.basename(destino)}`,
      body: ok ? 'Revisa y presiona Enter para enviarlo.' : 'Está en Documentos › MultiChat › Comprobantes. Arrástralo al chat del cliente.',
    });
    if (!ok) shell.showItemInFolder(destino);
  });
}
// Adjunta un archivo en el chat (como arrastrarlo o pegarlo). Nunca lo envía: el usuario presiona Enter.
async function adjuntarArchivoChat(chat, archivo) {
  if (locked || !chat || !chat.title) return false;
  const abierto = await openPayChat({ chatAccountId: chat.accountId, chat: chat.title, chatNotifId: chat.notifId }).catch(() => false);
  const view = abierto && views.get(chat.accountId);
  if (!view) return false;
  const datos = fs.readFileSync(archivo);
  if (datos.length > 15 * 1024 * 1024) return false;
  view.webContents.focus();
  return view.webContents.executeJavaScript(`(async () => {
    const bytes = Uint8Array.from(atob(${JSON.stringify(datos.toString('base64'))}), (c) => c.charCodeAt(0));
    const file = new File([bytes], ${JSON.stringify(path.basename(archivo))}, { type: 'application/pdf' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const caja = document.querySelector('footer [contenteditable="true"]') || document.querySelector('[contenteditable="true"][data-tab]') || document.querySelector('[contenteditable="true"]');
    if (caja) {
      caja.focus();
      const ev = new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true });
      caja.dispatchEvent(ev);
      if (ev.defaultPrevented) return true; // el chat tomó el archivo (muestra la vista previa)
    }
    const zona = document.querySelector('#main') || document.body;
    for (const ty of ['dragenter', 'dragover', 'drop']) zona.dispatchEvent(new DragEvent(ty, { dataTransfer: dt, bubbles: true, cancelable: true }));
    return true;
  })()`, true).catch(() => false);
}

// ---------- Shalom Pro: llenar el registro de envío con el ticket ----------
// El vendedor abre "nuevo envío" en Shalom Pro y elige el tamaño del paquete; MultiChat llena los campos vacíos
// (destinatario, origen Mala y destino) con los datos del ticket. El vendedor revisa y presiona Registrar. Luego se
// lee de la pantalla el N° de orden y la clave, y se deja el mensaje listo para el chat del cliente (él da Enter).
let proPendiente = null; // sesión de registro: { datos, chat, accountId, at, h, clave, agencia, direccion, avisado, texto }
let proTimer = null;
let proOcupado = false;
// Shalom Pro se abre en una ventana aparte (no como pestaña): aparece para registrar y la cierras al terminar.
// La sesión (tu usuario de Shalom Pro) queda guardada en la PC. Si antes había una pestaña Shalom Pro, se usa
// su misma sesión para no tener que volver a entrar, y la pestaña se quita.
let proWin = null;
function particionPro() {
  const settings = store.get().settings;
  const viejas = accounts().filter((a) => a.service === 'shalompro');
  if (viejas.length) {
    if (!settings.shalomProPartition) settings.shalomProPartition = `persist:${viejas[0].id}`;
    store.get().accounts = accounts().filter((a) => a.service !== 'shalompro');
    for (const v of viejas) destroyView(v.id);
    store.save();
    pushState();
  }
  return settings.shalomProPartition || 'persist:shalompro';
}
// Título de la ventana de Shalom Pro: muestra la clave anotada para que el vendedor vea que se capturó.
function tituloPro() {
  if (!proWin || proWin.isDestroyed()) return;
  const p = proPendiente && !proPendiente.avisado ? proPendiente : null;
  proWin.setTitle(`Shalom Pro · MultiChat${p && p.clave ? ` · 🔑 Clave ${p.clave} anotada (va en el mensaje al cliente)` : ''}`);
}
function abrirVentanaPro() {
  if (proWin && !proWin.isDestroyed()) {
    if (proWin.isMinimized()) proWin.restore();
    proWin.show();
    proWin.focus();
    return proWin;
  }
  const ses = session.fromPartition(particionPro());
  setupSession(ses);
  if (!sesionesPro.has(ses)) {
    sesionesPro.add(ses);
    ses.on('will-download', rotuloShalomPro);
    // Shalom abre el rótulo en una ventanita con el visor de PDF: se convierte en descarga para pasarlo al chat.
    ses.webRequest.onHeadersReceived({ urls: ['*://*.shalom.pe/*', '*://shalom.pe/*', '*://*.shalom.com.pe/*'] }, (det, cb) => {
      const h = det.responseHeaders || {};
      const tipo = Object.keys(h).find((k) => k.toLowerCase() === 'content-type');
      if (det.resourceType === 'mainFrame' && tipo && /application\/pdf/i.test(String(h[tipo]))) {
        for (const k of Object.keys(h)) if (k.toLowerCase() === 'content-disposition') delete h[k];
        h['Content-Disposition'] = ['attachment; filename="rotulo.pdf"'];
      }
      cb({ responseHeaders: h });
    });
  }
  // Ventana emergente encima de MultiChat (centrada sobre ella), del tamaño justo para el registro.
  const b = win && !win.isDestroyed() ? win.getBounds() : { x: 0, y: 0, width: 1280, height: 900 };
  const ancho = Math.min(1120, Math.max(760, b.width - 80));
  const alto = Math.min(820, Math.max(560, b.height - 60));
  proWin = new BrowserWindow({
    parent: win || undefined, x: Math.round(b.x + (b.width - ancho) / 2), y: Math.round(b.y + (b.height - alto) / 2),
    width: ancho, height: alto, minWidth: 760, minHeight: 560, title: 'Shalom Pro', icon: ICON, autoHideMenuBar: true, show: false,
    webPreferences: { session: ses, contextIsolation: true, sandbox: true, spellcheck: false },
  });
  const wc = proWin.webContents;
  wc.setWindowOpenHandler(({ url }) => (/^(blob|data):|\.pdf(\?|$)/i.test(url) ? (wc.downloadURL(url), { action: 'deny' }) : hostMatches(url, ['shalom.pe', 'shalom.com.pe'])
    ? { action: 'allow', overrideBrowserWindowOptions: { width: 900, height: 720, autoHideMenuBar: true, icon: ICON, parent: proWin } }
    : (safeOpenExternal(url), { action: 'deny' })));
  wc.on('will-navigate', (e, url) => { if (!hostMatches(url, ['shalom.pe', 'shalom.com.pe', 'google.com', 'gstatic.com']) && !/^file:/.test(url)) { e.preventDefault(); safeOpenExternal(url); } });
  wc.on('context-menu', (_e, params) => menuPro(wc, params));
  // La página avisa al instante la clave de 4 dígitos que marcas y el usuario con que entras (ver shalompro.js).
  wc.on('console-message', (e, _level, message) => {
    const m = String((e && e.message) || message || '');
    if (!hostMatches(wc.getURL(), ['shalom.pe']) && !/^file:/.test(wc.getURL())) return;
    if (m.startsWith('__mc_clave__')) { const c = m.slice(12); if (/^\d{4}$/.test(c) && proPendiente && !proPendiente.avisado && !proPendiente.finalAt) proPendiente.clave = c; }
    else if (m.startsWith('__mc_login__')) { try { const j = JSON.parse(m.slice(12)); if (j.user && j.pass) proTecleado = { user: String(j.user).slice(0, 80), pass: String(j.pass).slice(0, 200) }; } catch { /* nada */ } }
  });
  wc.on('page-title-updated', (e) => { e.preventDefault(); tituloPro(); });
  proWin.once('ready-to-show', () => { if (proWin && !proWin.isDestroyed()) proWin.show(); });
  // La ✕ la oculta (no la cierra): la próxima vez aparece al instante y con la sesión abierta.
  proWin.on('close', (e) => { if (!quitting) { e.preventDefault(); proWin.hide(); } });
  proWin.on('closed', () => { proWin = null; clearInterval(proTimer); });
  clearInterval(proTimer);
  proTimer = setInterval(pasoShalomPro, 1000);
  wc.loadURL(SERVICES_PRO_URL());
  return proWin;
}
const SERVICES_PRO_URL = () => shalompro.URL;
function menuPro(wc, params) {
  const sel = String(params.selectionText || '').trim();
  const template = [
    { label: '🔑 Avisar al cliente: N° de orden y clave de esta pantalla', click: () => claveDesdePantalla(wc, sel) },
    ...(proPendiente && proPendiente.texto ? [{ label: `📲 Pegar el mensaje en el chat de ${String(proPendiente.chat || 'el cliente').slice(0, 30)}`, click: () => enviarClaveShalomPro() }] : []),
    { type: 'separator' },
    ...(params.isEditable ? [{ role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }] : [{ role: 'copy', label: 'Copiar', enabled: Boolean(sel) }]),
    { type: 'separator' },
    { label: 'Volver a cargar', click: () => wc.reload() },
  ];
  Menu.buildFromTemplate(template).popup({ window: BrowserWindow.fromWebContents(wc) || undefined });
}
// Empieza a registrar este ticket en Shalom Pro. `ctx` = { chat, accountId } del cliente (si ya se sabe).
async function llenarShalomPro(t, ctx = null) {
  if (locked) return { ok: false };
  let chat = ctx ? ctx.chat || '' : '';
  let accountId = ctx ? ctx.accountId || '' : '';
  if (!ctx && views.get(activeId)) {
    accountId = activeId;
    chat = await openChatTitle(views.get(activeId).webContents).catch(() => '');
  }
  const ventana = abrirVentanaPro();
  if (!ventana) return { ok: false, error: 'No se pudo abrir Shalom Pro.' };
  const agencia = shalomagencias.agenciaPorDestino(t.destination || '') || null;
  const origenTxt = store.get().settings.shalomProOrigen || shalompro.ORIGEN;
  const origen = shalomagencias.agenciaPorDestino(origenTxt);
  const datos = {
    dni: String(t.dni || '').replace(/\D/g, '').slice(0, 12),
    nombre: String(t.name || '').trim().slice(0, 80),
    celular: String(t.phone || '').replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, '').slice(0, 12),
    origen: shalompro.consultaAgencia(origen, origenTxt),
    destino: shalompro.consultaAgencia(agencia, t.destination),
    registrar: true,
  };
  proPendiente = {
    datos, chat, accountId, at: Date.now(), h: {}, clave: '', avisado: false, llenados: [], faltan: [],
    agencia: agencia ? `${agencia.nombre}${agencia.dep ? ` (${agencia.dep})` : ''}` : String(t.destination || '').split('/').pop().trim(),
    direccion: (agencia && agencia.direccion) || t.address || '',
  };
  pasoShalomPro();
  ventana.focus();
  notifier.show({
    kind: 'vip-info', accountName: 'Shalom Pro', canReply: false,
    title: `📦 Registrando a ${datos.nombre.split(' ')[0] || 'tu cliente'} en Shalom Pro`,
    body: 'Elige el tamaño del paquete y presiona Continuar. Yo pongo origen Mala, destino y DNI. La declaración, la clave y Registrar los haces tú.',
  });
  return { ok: true, chat };
}
// Cada 1,5 s mira en qué paso está Shalom Pro y llena lo que toca (una sola vez cada cosa).
// Usuario y contraseña de Shalom Pro guardados en esta PC (cifrados con Windows; no se comparten ni van en copias).
function loginPro() {
  const g = store.get().settings.shalomProLogin;
  if (!g || !g.user || !g.pass) return null;
  const pass = assistant.decryptKey(g.pass);
  return pass ? { user: g.user, pass } : null;
}
let proLoginVisto = false; // ya se avisó que Shalom cerró la sesión
let proTecleado = null; // lo que escribiste en el inicio de sesión (para ofrecer guardarlo)
// Entraste a Shalom Pro: tu usuario y contraseña se guardan en esta PC (cifrados con Windows) para la próxima vez.
function guardarLoginAuto() {
  const datos = proTecleado;
  proTecleado = null;
  const s = store.get().settings;
  if (!datos || !datos.user || !datos.pass || !safeStorage.isEncryptionAvailable()) return;
  const g = loginPro();
  if (g && g.user === datos.user && g.pass === datos.pass) return;
  s.shalomProLogin = { user: datos.user, pass: assistant.encryptKey(datos.pass) };
  store.save();
  notifier.show({ kind: 'vip-info', accountName: 'Shalom Pro', canReply: false, title: '🔒 Usuario de Shalom Pro guardado en esta PC', body: 'Cifrado con Windows. Cuando Shalom cierre la sesión, MultiChat entra solo. Para borrarlo: ⚙ → MultiChat Pro.' });
}
// Cada segundo (mientras la ventana de Shalom Pro está abierta) mira en qué paso está y llena lo que toca.
async function pasoShalomPro() {
  const p = proPendiente && !proPendiente.avisado && Date.now() - proPendiente.at < 40 * 60_000 ? proPendiente : null;
  const view = proWin && !proWin.isDestroyed() ? proWin : null;
  if (!view) { clearInterval(proTimer); return; }
  if (locked || proOcupado || view.webContents.isLoading() || (!view.isVisible() && !p)) return;
  proOcupado = true;
  const login = loginPro();
  const datos = { ...(p ? p.datos : {}), login, autoLogin: Boolean(login), verDetalle: Boolean(p), rotulo: Boolean(p && p.finalAt && (p.codigo || Date.now() - p.finalAt > 6000)) };
  let r;
  try { r = await view.webContents.executeJavaScript(shalompro.stepScript(datos, p ? p.h : { login: proLoginVisto ? 1 : 0 }), true); } catch { r = null; } finally { proOcupado = false; }
  if (!r || (p && proPendiente !== p)) return;
  if (r.paso === 'login') {
    if (r.user && r.pass) proTecleado = { user: r.user, pass: r.pass };
    if (!proLoginVisto) {
      proLoginVisto = true;
      if (p) {
        // Sesión cerrada en medio de un registro: al volver a entrar, se empieza de nuevo desde "Registra".
        p.h = { login: r.intentados.includes('login') ? 1 : 0 };
        p.at = Date.now();
        notifier.show({
          kind: 'vip-info', accountName: 'Shalom Pro', canReply: false,
          title: '🔒 Shalom Pro cerró la sesión por seguridad',
          body: login ? 'Estoy entrando con tu usuario guardado y sigo con el registro.' : 'Ingresa de nuevo con tu usuario (lo guardo para la próxima) y sigo con el registro.',
        });
      }
    }
    return;
  }
  if (proLoginVisto) { proLoginVisto = false; guardarLoginAuto(); }
  else if (proTecleado && r.paso !== 'otro') guardarLoginAuto();
  if (!p) return;
  for (const k of r.intentados) p.h[k] = (p.h[k] || 0) + 1;
  if (r.intentados.includes('dni')) p.h.dniAt = Date.now();
  p.llenados.push(...r.llenados);
  p.faltan = r.faltan;
  // Cada cliente tiene su propia clave: en los pasos de antes de la clave no hay ninguna anotada.
  if (['inicio', 'producto', 'ruta', 'personas'].includes(r.paso) && !p.finalAt) p.clave = '';
  if (r.clave && !p.finalAt) p.clave = r.clave;
  if (r.codigo && p.finalAt) p.codigo = r.codigo;
  // La clave o el código pueden estar en un marco interno o en una ventanita de Shalom ("Ver Detalle").
  if (p.clave !== p.claveTitulo) { p.claveTitulo = p.clave; tituloPro(); }
  if (r.paso === 'clave' || r.paso === 'otro' || (p.finalAt && !p.codigo)) {
    for (const m of await leerMarcosPro()) {
      if (m.clave && !p.finalAt) p.clave = m.clave;
      const l = shalompro.leer(m.texto);
      if (l.codigo && p.finalAt && !p.codigo) p.codigo = l.codigo;
    }
    if (proPendiente !== p) return;
  }
  p.paso = r.paso;
  if (r.llenados.length || r.faltan.length) win.webContents.send('ui:shalompro-estado', { llenados: p.llenados, faltan: p.faltan });
  if (r.paso === 'final' && r.orden && !p.finalAt) { p.finalAt = Date.now(); p.orden = r.orden; p.registro = r.registro; }
  if (!p.finalAt) return;
  // Se espera hasta 8 s el código de "Ver Detalle" para mandar todo en un solo mensaje.
  if (!p.codigo && Date.now() - p.finalAt < 15000) return;
  // Y el rótulo (PDF) que baja "Descargar rótulo", para mandarlo junto con el mensaje.
  if (!p.rotulo && Date.now() - p.finalAt < (p.h.rotulo ? 25000 : 9000)) return;
  r = { ...r, orden: p.orden, registro: p.registro, codigo: p.codigo || '' };
  // Envío registrado: mensaje para el cliente con la orden y la clave que escribiste.
  p.avisado = true;
  tituloPro();
  ocultarProLuego();
  Object.assign(p, { orden: r.orden, registro: r.registro, codigo: r.codigo });
  p.texto = shalompro.mensaje({ nombre: p.datos.nombre, orden: r.orden, clave: p.clave, codigo: r.codigo, agencia: p.agencia, direccion: p.direccion });
  await copyText(p.texto);
  win.webContents.send('ui:shalompro-orden', { orden: r.orden, clave: p.clave });
  // Con el rótulo ya bajado: se abre solo el chat del cliente con el rótulo y los datos (el usuario presiona Enter).
  if (p.rotulo && p.chat) {
    const env = await enviarClaveShalomPro().catch(() => null);
    if (env && env.ok && !env.copied) {
      notifier.show({ kind: 'vip-info', accountName: 'Shalom Pro', canReply: false, title: `📲 Rótulo y datos de la orden ${r.orden} listos en el chat de ${p.chat}`, body: `Clave ${p.clave || '(no la vi: agrégala)'}${r.codigo ? ` · código ${r.codigo}` : ''}. Revisa y presiona Enter para enviarlo.` });
      return;
    }
  }
  notifier.show({
    kind: 'shalompro', accountName: 'Shalom Pro', canReply: false,
    title: `🔑 Registrado: ${p.datos.nombre.split(' ')[0] || 'cliente'} · orden ${r.orden}${r.codigo ? ` · código ${r.codigo}` : ''}${p.clave ? ` · clave ${p.clave}` : ''}`,
    body: (p.chat ? `Clic para pegar ${p.rotulo ? 'el rótulo con ' : ''}el mensaje en el chat de ${p.chat} (tú presionas Enter).` : 'Mensaje copiado: pégalo en el chat del cliente con Ctrl+V.')
      + (!p.clave ? ' ⚠ No vi la clave de 4 dígitos: agrégala al mensaje.' : '') + (!r.codigo ? ' ⚠ No vi el código: está en el rótulo.' : ''),
  });
}
// Rótulo que baja Shalom Pro ("Descargar rótulo"): se guarda en Documentos/MultiChat/Rotulos y va al chat del
// cliente junto con el mensaje de la orden, el código y la clave.
const sesionesPro = new WeakSet();
function rotuloShalomPro(_e, item, origen) {
  // Si el PDF venía en una ventanita aparte, esa ventanita (ya vacía) se cierra.
  const vent = origen && proWin && !proWin.isDestroyed() && origen !== proWin.webContents ? BrowserWindow.fromWebContents(origen) : null;
  if (vent && vent !== proWin && vent !== win) setTimeout(() => { if (!vent.isDestroyed()) vent.close(); }, 300);
  const p = proPendiente && proPendiente.finalAt && Date.now() - proPendiente.finalAt < 30 * 60_000 ? proPendiente : null;
  const dir = path.join(app.getPath('documents'), 'MultiChat', 'Rotulos');
  try { fs.mkdirSync(dir, { recursive: true }); } catch { /* ya existe */ }
  const base = p && p.orden ? `rotulo-${p.orden}` : String(item.getFilename() || `rotulo-${Date.now()}`).replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]+/g, '_');
  const destino = path.join(dir, `${base}.pdf`);
  item.setSavePath(destino);
  item.once('done', async (_ev, estado) => {
    if (estado !== 'completed') return;
    if (!p || p.rotulo) {
      notifier.show({ kind: 'vip-info', accountName: 'Shalom Pro', canReply: false, title: '📄 Rótulo guardado', body: `Está en Documentos › MultiChat › Rotulos (${path.basename(destino)}).` });
      return;
    }
    p.rotulo = destino;
    // El mensaje ya estaba listo pero sin pegar: se pegan juntos (rótulo + mensaje) en el chat del cliente.
    if (p.avisado && !p.pegado && p.texto) {
      const r = await enviarClaveShalomPro().catch(() => null);
      if (r && r.ok && !r.copied) notifier.show({ kind: 'vip-info', accountName: 'Shalom Pro', canReply: false, title: `📄 Rótulo y datos de la orden ${p.orden || ''} listos en el chat de ${p.chat}`, body: 'Revisa y presiona Enter para enviarlo.' });
      return;
    }
    // El mensaje ya se pegó solo: el rótulo se adjunta aparte en el mismo chat.
    if (p.pegado && p.chat && p.accountId && await adjuntarArchivoChat({ accountId: p.accountId, title: p.chat }, destino).catch(() => false)) {
      notifier.show({ kind: 'vip-info', accountName: 'Shalom Pro', canReply: false, title: `📄 Rótulo de la orden ${p.orden || ''} listo en el chat de ${p.chat}`, body: 'Revisa y presiona Enter para enviarlo.' });
    }
  });
}
// Marcos internos y ventanitas de Shalom (solo de shalom.pe; nunca los de verificación/captcha).
async function leerMarcosPro() {
  if (!proWin || proWin.isDestroyed()) return [];
  const marcos = proWin.webContents.mainFrame.framesInSubtree.filter((f) => f !== proWin.webContents.mainFrame);
  for (const w of proWin.getChildWindows()) if (!w.isDestroyed()) marcos.push(...w.webContents.mainFrame.framesInSubtree);
  const out = [];
  for (const f of marcos.filter((x) => hostMatches(x.url, ['shalom.pe', 'shalom.com.pe']))) {
    try { const m = await f.executeJavaScript(shalompro.marcoScript(), true); if (m) out.push(m); } catch { /* marco que se cerró */ }
  }
  return out;
}
// Envío registrado: la ventana se oculta sola a los 20 s (tiempo para descargar el rótulo) o al pegar el mensaje
// en el chat. Vuelve a aparecer con "📦 Registrar en Shalom Pro", al imprimir un ticket Shalom o desde ⚙.
function ocultarProLuego() {
  const p = proPendiente;
  setTimeout(() => {
    if (proPendiente === p && proWin && !proWin.isDestroyed() && proWin.isVisible()) proWin.hide();
  }, 20000);
}
async function enviarClaveShalomPro() {
  const p = proPendiente;
  if (proWin && !proWin.isDestroyed()) proWin.hide();
  if (!p || !p.texto || locked) return { ok: false };
  // Con rótulo: se adjunta el PDF y el mensaje va como su descripción (un solo envío; el usuario presiona Enter).
  if (p.rotulo && p.chat && p.accountId && findAccount(p.accountId) && fs.existsSync(p.rotulo)
    && await adjuntarArchivoChat({ accountId: p.accountId, title: p.chat }, p.rotulo).catch(() => false)) {
    p.pegado = true;
    await sleep(1200);
    const view = views.get(p.accountId);
    if (view) await pasteText(view.webContents, p.texto);
    return { ok: true };
  }
  if (p.chat && p.accountId && findAccount(p.accountId) && await openPayChat({ accountId: p.accountId, chat: p.chat }).catch(() => false)) {
    const view = views.get(p.accountId);
    view.webContents.focus();
    await pasteText(view.webContents, p.texto);
    p.pegado = true;
    return { ok: true };
  }
  await copyText(p.texto);
  if (p.rotulo) shell.showItemInFolder(p.rotulo); // sin chat conocido: el rótulo queda a la mano para arrastrarlo
  return { ok: true, copied: true };
}
// Clic derecho en Shalom Pro: leer orden, código y clave de lo que se ve (o de lo seleccionado) y avisar al cliente.
async function claveDesdePantalla(wc, seleccion) {
  let texto = seleccion;
  if (!texto) { try { texto = await wc.executeJavaScript(shalompro.textScript(), true); } catch { texto = ''; } }
  const leido = shalompro.leer(texto);
  const p = proPendiente;
  const clave = leido.clave || (p && p.clave) || '';
  const lista = ticketsParaAviso();
  showWindow();
  win.webContents.send('ui:aviso-envio', {
    ok: Boolean(leido.orden), orden: leido.orden || (p && p.orden) || '', codigo: leido.codigo || clave, lista,
    sugerido: sugerirTicket(`${p ? p.datos.nombre : ''} ${String(texto).slice(0, 3000)}`, lista),
    error: leido.orden ? '' : 'No se encontró el N° de orden en la pantalla. Escríbelo.',
  });
}

async function shipFromImageAt(wc, x, y) {
  if (locked) return;
  const acc = findAccount(idForWebContents(wc) || activeId);
  win.webContents.send('ui:ai', { text: '', accountName: acc ? acc.name : '', ship: { reading: true } });
  wc.copyImageAt(x, y);
  await new Promise((r) => setTimeout(r, 400));
  const found = await readShipTicket(await readClipboardImage());
  win.webContents.send('ui:ai-ship', found);
}

// Consulta RUC / DNI en la página oficial de SUNAT (ventana visible). El resultado se muestra para copiarlo.
function consultarSunat(q) {
  if (locked || !q) return;
  // DNI: no va a SUNAT; se abre eldni.com con el DNI escrito (el DNI también queda copiado).
  if (q.tipo === 'dni') {
    copyText(q.numero);
    sunatruc.abrirEldni({
      dni: q.numero,
      parent: win,
      onName: (name) => { if (win && !win.isDestroyed()) win.webContents.send('ui:ruc', { status: 'dni-nombre', ...q, name }); },
    });
    win.webContents.send('ui:ruc', { status: 'dni', ...q });
    return;
  }
  win.webContents.send('ui:ruc', { status: 'buscando', ...q });
  const ventanaSunat = sunatruc.consultar({
    ...q,
    parent: win,
    onResult: (result) => {
      if (result.ok && ventanaSunat && !ventanaSunat.isDestroyed()) ventanaSunat.close();
      if (win && !win.isDestroyed()) win.webContents.send('ui:ruc', { status: 'resultado', ...q, ...result });
    },
  });
}

async function verifyImageAt(wc, x, y) {
  if (locked) return;
  win.webContents.send('ui:verify', { status: 'reading' });
  wc.copyImageAt(x, y);
  await new Promise((r) => setTimeout(r, 400));
  await verifyImage(await readClipboardImage());
}

async function verifyImage(image) {
  if (!image || image.isEmpty()) {
    win.webContents.send('ui:verify', { status: 'unreadable', info: {}, matches: [], reason: 'No se pudo tomar la imagen.' });
    return;
  }
  const text = await verify.readImageText(image.toPNG());
  if (!text) {
    win.webContents.send('ui:verify', {
      status: 'unreadable',
      info: {},
      matches: [],
      reason: process.platform === 'win32' ? 'Windows no pudo leer el texto de la imagen.' : 'La lectura de capturas funciona en Windows.',
    });
    return;
  }
  sendVerifyResult(verify.parseReceipt(text));
}

function showTodayPayments() {
  if (locked) return;
  win.webContents.send('ui:payments-panel');
}

// Muestra las últimas notificaciones de Enlace Móvil tal como llegan, para ajustar el formato si un pago no se reconoce.
function showPhoneLinkCheck() {
  if (locked) return;
  const watcher = paymentWatcher || payments.createWatcher({ onPayment });
  const recent = process.platform === 'win32' ? watcher.recentPhoneLink() : null;
  dialog.showMessageBox(win, {
    type: recent && recent.length ? 'info' : 'warning',
    title: 'Revisar Enlace Móvil',
    message: recent === null
      ? 'No se encontraron notificaciones de Windows. ¿Enlace Móvil está instalado y conectado al iPhone?'
      : recent.length ? 'Últimas notificaciones que llegaron por Enlace Móvil:' : 'Enlace Móvil todavía no mostró notificaciones.',
    detail: recent && recent.length
      ? recent.map((t, i) => `${i + 1}. ${t}`).join('\n\n') + '\n\nSi un Yape o Plin aparece aquí pero no se avisó, envía una captura de esta ventana al creador.'
      : 'En el iPhone: Ajustes → Bluetooth (conectado a la PC) y Ajustes → Notificaciones → Yape / BBVA → "Compartir notificaciones" activado.',
  });
}

// ---------- Inicio ----------

function init() {
  store.load();
  // Hay una versión nueva descargada: se instala ahora, antes de abrir las cuentas (ventanita "Actualizando…").
  if (updater.installPendingOnStart()) {
    store.get().settings.openHiddenOnce = startHidden;
    store.flush();
    return;
  }
  // Una vez (v1.8.1): "Mantener siempre encima" deja la ventana por encima de todos los programas aunque se haga
  // clic en otro; se apaga por si quedó activado sin querer. Se puede volver a activar en ⚙.
  // Una vez (v1.8.2): la burbuja pasa a estar apagada de fábrica (ocupa espacio en pantallas chicas).
  if (!store.get().settings.bubbleReset) {
    store.get().settings.bubbleReset = true;
    store.get().settings.bubble = false;
    store.save();
  }
  // Una vez (v1.17.4): "Seguir avisando con la pantalla apagada" no deja que la laptop se duerma y la calienta;
  // se apaga para todos, así Windows apaga la pantalla y suspende la PC normal. Se puede volver a activar en ⚙.
  if (!store.get().settings.keepAwakeReset) {
    store.get().settings.keepAwakeReset = true;
    store.get().settings.keepAwake = false;
    store.save();
  }
  if (!store.get().settings.alwaysOnTopReset) {
    store.get().settings.alwaysOnTopReset = true;
    store.get().settings.alwaysOnTop = false;
    store.save();
  }
  // Reabierta después de instalar una actualización al iniciar oculta (con Windows): sigue en la bandeja.
  if (store.get().settings.openHiddenOnce) {
    startHidden = true;
    store.get().settings.openHiddenOnce = false;
    store.save();
  }
  sales.load();
  seedTemplates();
  seedTicketProfiles();
  applyTheme();
  nativeTheme.on('updated', pushState);
  app.setAppUserModelId('com.multichat.app');
  registerIpc();
  createWindow();
  createTray();
  setMacMenu();

  const data = store.get();
  locked = Boolean(data.lock);

  setTimeout(() => olvaagencias.actualizar().catch(() => {}), 25_000);
  setInterval(() => olvaagencias.actualizar().catch(() => {}), 60 * 60_000); // revisa cada hora; descarga si pasaron 6 h
  particionPro(); // la pestaña Shalom Pro de la versión anterior pasa a ser ventana aparte (misma sesión)
  // Al abrir solo se cargan la última cuenta usada y las marcadas como "siempre activa".
  for (const acc of openAccounts()) {
    if (acc.keepAlive) createView(acc);
  }
  const first = openAccounts().find((a) => a.id === data.activeId) || openAccounts()[0];
  activeId = first ? first.id : null;
  applyLayout();
  pushState();

  // "Iniciar con el sistema" siempre apunta a esta instalación: se reescribe (o se borra) en cada inicio,
  // así Windows no sigue abriendo una copia vieja de la app.
  app.setLoginItemSettings({ openAtLogin: Boolean(data.settings.openAtLogin), args: ['--hidden'] });

  bubble.init({
    getState: () => {
      const accounts = openAccounts().map((a) => ({ name: a.name, unread: a.muted ? 0 : unread.get(a.id) || 0 }));
      return { unread: locked ? 0 : accounts.reduce((t, a) => t + a.unread, 0), accounts: locked ? [] : accounts };
    },
    settings: () => store.get().settings,
    save: () => store.save(),
    onOpen: () => {
      showWindow();
      const waiting = openAccounts().find((a) => !a.muted && unread.get(a.id));
      if (waiting && !locked) setActive(waiting.id);
    },
    onMenu: (bubbleWindow) => Menu.buildFromTemplate([
      { label: `Abrir ${APP_NAME}`, click: showWindow },
      { label: 'Ocultar la burbuja', click: () => setBubbleEnabled(false) },
    ]).popup({ window: bubbleWindow }),
  });
  // Solo se guarda el día de trabajo actual (desde las 7:00 a. m.): lo de días anteriores se borra.
  paylog.purgeOldDays();
  let workday = paylog.dayKey();
  setInterval(() => {
    if (paylog.dayKey() === workday) return;
    workday = paylog.dayKey();
    paylog.purgeOldDays();
    pushPayments();
  }, 60_000);
  // Pagos de hoy que una versión anterior no reconoció (quedaron como notificación): se suman ahora.
  try { paylog.recover(payments.parsePayment, paylog.dayKey(), payments.securityCode); } catch { /* registro dañado: se ignora */ }
  syncPaymentWatcher();
  screensaver.init(() => store.get().settings);
  setInterval(pollShipChats, 3000);
  setInterval(pollAgenciaConfirmada, 3000);
  setTimeout(announceUpdated, 4000);
  setTimeout(() => { if (!maybeOnboarding()) maybeWelcome(); }, 2500);
  startSync();
  fx.start({ store, onChange: pushState }); // dólar del día (SUNAT)
  setTimeout(checkPhoneLink, 60_000);
  setInterval(reloadHeavyTabs, 10 * 60_000);
  // Lista completa de agencias Shalom: se renueva una vez al día en segundo plano y avisa nuevas o cerradas.
  setTimeout(revisarAgenciasShalom, 90_000);
  setTimeout(() => { try { ventasmapa.iniciar(paylog.read().prints); } catch { /* opcional */ } }, 5000);
  setInterval(revisarAgenciasShalom, 6 * 60 * 60_000);
  setInterval(checkPhoneLink, 2 * 60_000);
  setTimeout(maybeRatePrompt, 20_000); // después de la bienvenida del día
  setInterval(maybeRatePrompt, 30 * 60 * 1000);
  setTimeout(updateReminder, 60_000);
  setInterval(instalarSiNoSeUsa, 60_000);
  setInterval(updateReminder, 10 * 60_000);
  updater.start({
    getWindow: () => win,
    onChange: (state) => {
      if (win && !win.isDestroyed()) win.webContents.send('update:state', state);
      avisarFalloDescarga(state);
    },
    // Aviso encima de la app (sin cerrarla). Si la app está oculta en la bandeja, una notificación chiquita.
    notify: (version) => {
      if (versionsBehind(version) >= 3) { updateReminder(); return; }
      if (win && !win.isDestroyed() && win.isVisible() && !locked) {
        win.webContents.send('ui:update-ready', { version, items: changesFor(version), mac: updater.MAC });
      } else {
        notifier.show({
          kind: 'update',
          version,
          accountName: 'MultiChat Pro',
          title: updater.MAC ? `Versión ${version} disponible` : `Versión ${version} descargada`,
          body: updater.MAC ? 'Abre MultiChat para descargarla.' : 'Se instalará sola la próxima vez que abras MultiChat. No se cierra nada ahora.',
          canReply: false,
        });
      }
    },
  });
  setInterval(hibernateIdle, 60_000);
  setInterval(checkAutoLock, 30_000);
  setInterval(checkDndSchedule, 30_000);
  setInterval(checkReminders, 20_000);
  checkReminders();
  powerMonitor.on('lock-screen', () => {
    if (store.get().settings.autoLockMinutes) lockApp();
  });
}

app.on('before-quit', () => {
  quitting = true;
  notifier.closeAll();
  store.flush();
});
// Mac: menú de la app con Editar (Cmd+C / Cmd+V / Cmd+A funcionan en los chats). Sin "Recargar" para no
// recargar WhatsApp por error. Los demás atajos (Cmd+W, Cmd+L, Cmd+P...) los maneja MultiChat.
function setMacMenu() {
  if (process.platform !== 'darwin') return;
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'MultiChat', submenu: [
      { role: 'about', label: 'Acerca de MultiChat' },
      { type: 'separator' },
      { role: 'hide', label: 'Ocultar MultiChat' },
      { role: 'hideOthers', label: 'Ocultar otros' },
      { role: 'unhide', label: 'Mostrar todo' },
      { type: 'separator' },
      { label: 'Salir de MultiChat', accelerator: 'Cmd+Q', click: () => quit() },
    ] },
    { label: 'Editar', submenu: [
      { role: 'undo', label: 'Deshacer' },
      { role: 'redo', label: 'Rehacer' },
      { type: 'separator' },
      { role: 'cut', label: 'Cortar' },
      { role: 'copy', label: 'Copiar' },
      { role: 'paste', label: 'Pegar' },
      { role: 'selectAll', label: 'Seleccionar todo' },
    ] },
    { label: 'Ventana', submenu: [
      { role: 'minimize', label: 'Minimizar' },
      { role: 'zoom', label: 'Zoom' },
      { role: 'togglefullscreen', label: 'Pantalla completa' },
    ] },
  ]));
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') quit();
});
app.on('activate', showWindow);
