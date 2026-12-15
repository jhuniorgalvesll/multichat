'use strict';

// Agencias de Olva Courier en todo el Perú: tiendas (oficinas de Olva) y agentes (bodegas, boticas… que reciben y
// entregan envíos). Sale de la misma lista pública que usa la página oficial https://www.olvacourier.com/ubicanos/.
// Viene una copia con la app (funciona sin internet) y se actualiza sola desde Olva cada 6 horas: las que Olva
// quita dejan de aparecer y las nuevas aparecen. "Abierto / Cerrado" se calcula con el horario de cada agencia y la
// hora de la PC, igual que la página de Olva (no es que la agencia haya cerrado para siempre).
const fs = require('fs');
const path = require('path');
const { app, net } = require('electron');
const shalomagencias = require('./shalomagencias');

const URL_LISTA = 'https://www.olvacourier.com/wp-admin/admin-ajax.php?action=get_olva_stores';
const PAGINA = 'https://www.olvacourier.com/ubicanos/';
const CADA_MS = 6 * 60 * 60 * 1000;
const DIAS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
const archivo = () => path.join(app.getPath('userData'), 'olva-agencias.json');

let lista = null; // { at, agencias }
function cargar() {
  if (lista) return lista;
  let local = null;
  try { local = JSON.parse(fs.readFileSync(archivo(), 'utf8')); } catch { /* aún no se actualizó en esta PC */ }
  if (local && Array.isArray(local.agencias) && local.agencias.length >= 100) lista = local;
  else {
    try { lista = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'olva-agencias.json'), 'utf8')); } catch { lista = { at: '', agencias: [] }; }
  }
  return lista;
}

// Una fila de la lista de Olva → lo que usa MultiChat.
function compacta(x) {
  const h = x && typeof x.horario === 'object' && x.horario ? x.horario : {};
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n !== 0 ? n : null; };
  const txt = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
  return {
    id: txt(x.office_id, 20),
    nombre: txt(x.nombres, 160),
    direccion: txt(x.direccion, 240),
    tipo: x.office_type === 'AGENTE' ? 'Agente' : 'Tienda',
    dep: txt(x.department, 40), prov: txt(x.province, 60), dist: txt(x.district, 60),
    lat: num(x.lat), lng: num(x.lng),
    h: DIAS.map((d) => [txt(h[d] && h[d].open, 5), txt(h[d] && h[d].close, 5)]),
  };
}

// Descarga la lista actual de Olva (una sola consulta liviana, como al abrir su página).
let actualizando = null;
async function actualizar(forzar = false) {
  const l = cargar();
  const edad = l.at && /^\d+$/.test(String(l.at)) ? Date.now() - Number(l.at) : Infinity;
  if (!forzar && edad < CADA_MS) return { ok: true, sinCambios: true };
  if (actualizando) return actualizando;
  actualizando = (async () => {
    try {
      const r = await net.fetch(URL_LISTA, { headers: { Accept: 'application/json', Referer: PAGINA } });
      if (!r.ok) return { ok: false };
      const j = await r.json();
      let filas = j && j.data;
      if (filas && !Array.isArray(filas)) filas = filas.data;
      if (!Array.isArray(filas) || filas.length < 100) return { ok: false };
      const agencias = filas.filter((x) => x && typeof x === 'object' && x.nombres).map(compacta);
      const antes = new Set(l.agencias.map((a) => a.id));
      const nuevas = agencias.filter((a) => !antes.has(a.id)).length;
      const quitadas = l.agencias.filter((a) => !agencias.some((b) => b.id === a.id)).length;
      lista = { at: Date.now(), agencias };
      fs.writeFileSync(archivo(), JSON.stringify(lista));
      return { ok: true, total: agencias.length, nuevas, quitadas };
    } catch {
      return { ok: false };
    } finally {
      actualizando = null;
    }
  })();
  return actualizando;
}

const hhmm = (s) => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
// Abierto ahora (true/false) o null si Olva no publica su horario.
function abierto(a, ahora = new Date()) {
  if (!a.h || !a.h.some(([o]) => o)) return null;
  const [o, c] = a.h[ahora.getDay()] || [];
  const ab = hhmm(o); const ci = hhmm(c);
  if (ab === null || ci === null) return false;
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  return min >= ab && min <= ci;
}
// "L-V 08:00-19:00 · S 08:00-14:30 · D cerrado"
function horarioTexto(a) {
  if (!a.h || !a.h.some(([o]) => o)) return '';
  const r = (i) => (a.h[i] && a.h[i][0] ? `${a.h[i][0]}-${a.h[i][1]}` : 'cerrado');
  const semana = [1, 2, 3, 4, 5].map(r);
  const lv = semana.every((x) => x === semana[0]) ? [`L-V ${semana[0]}`] : ['L', 'M', 'Mi', 'J', 'V'].map((d, i) => `${d} ${semana[i]}`);
  return [...lv, `S ${r(6)}`, `D ${r(0)}`].join(' · ');
}
// Cuándo abre de nuevo (si ahora está cerrada): "abre hoy 08:00" / "abre mañana 08:00" / "abre el lunes 08:00".
function proximaApertura(a, ahora = new Date()) {
  if (abierto(a, ahora) !== false) return '';
  const NOM = ['el domingo', 'el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado'];
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  for (let k = 0; k < 7; k++) {
    const d = (ahora.getDay() + k) % 7;
    const [o] = a.h[d] || [];
    const ab = hhmm(o);
    if (ab === null || (k === 0 && ab <= min)) continue;
    return `abre ${k === 0 ? 'hoy' : k === 1 ? 'mañana' : NOM[d]} ${o}`;
  }
  return '';
}

const vista = (a, extra = {}) => {
  const ab = abierto(a);
  return { ...a, h: undefined, abierto: ab, horario: horarioTexto(a), proxima: ab === false ? proximaApertura(a) : '', ubicacion: [a.dep, a.prov, a.dist].filter(Boolean).join(' / '), ...extra };
};
const kmEntre = (a, lat, lon) => {
  const R = 6371; const r = (x) => (x * Math.PI) / 180;
  const dLat = r(a.lat - lat); const dLon = r(a.lng - lon);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(r(lat)) * Math.cos(r(a.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};
// Tiendas primero, luego agentes; dentro, por provincia y distrito.
const orden = (x, y) => (x.tipo === y.tipo ? 0 : x.tipo === 'Tienda' ? -1 : 1) || norm(`${x.prov} ${x.dist} ${x.nombre}`).localeCompare(norm(`${y.prov} ${y.dist} ${y.nombre}`));

// { ok, lugar, agencias: [...], cercanas? } — por departamento, provincia, distrito o nombre de la agencia.
function buscar(lugarIn) {
  const lugar = String(lugarIn || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const q = norm(lugar);
  if (q.length < 3) return { ok: false, error: 'corto' };
  const todas = cargar().agencias;
  const igual = (x) => norm(x) === q;
  let res = todas.filter((a) => igual(a.dist));
  if (!res.length) res = todas.filter((a) => igual(a.prov));
  if (!res.length) res = todas.filter((a) => igual(a.dep));
  if (!res.length) {
    const palabra = (x) => ` ${norm(x)} `.includes(` ${q} `);
    res = todas.filter((a) => palabra(a.nombre) || palabra(a.direccion) || palabra(a.dist) || palabra(a.prov));
  }
  if (res.length) return { ok: true, lugar, agencias: res.sort(orden).slice(0, 120).map((a) => vista(a)) };
  // Sin agencia en ese lugar (o mal escrito): las más cercanas por coordenadas.
  const p = shalomagencias.lugarPeru(lugar);
  if (p && Number.isFinite(p.lat) && Number.isFinite(p.lon)) {
    const exacto = todas.filter((a) => norm(a.dist) === norm(p.dist) && norm(a.prov) === norm(p.prov));
    if (exacto.length) return { ok: true, lugar: p.dist, corregido: p.corregido ? p.dist : '', agencias: exacto.sort(orden).map((a) => vista(a)) };
    const cerca = todas.filter((a) => a.lat !== null && a.lng !== null)
      .map((a) => ({ a, km: kmEntre(a, p.lat, p.lon) })).sort((x, y) => x.km - y.km).slice(0, 6);
    return { ok: true, lugar: `cerca de ${p.nombre}`, cercanas: { nombre: p.nombre, prov: p.prov, dep: p.dep, varios: p.varios, corregido: p.corregido }, agencias: cerca.map(({ a, km }) => vista(a, { km: Math.max(1, Math.round(km)) })) };
  }
  return { ok: true, lugar, agencias: [] };
}

// Agencia por su nombre (lo que se escribe en el ticket): solo si es una sola.
function porNombre(texto) {
  const q = norm(texto);
  if (q.length < 4) return null;
  const todas = cargar().agencias;
  const exacta = todas.filter((a) => norm(a.nombre) === q);
  if (exacta.length === 1) return vista(exacta[0]);
  const empieza = todas.filter((a) => norm(a.nombre).startsWith(q) || norm(a.nombre.split(' - ')[0]) === q);
  if (empieza.length === 1) return vista(empieza[0]);
  // "Chachapoyas" → "TIENDA OLVA CHACHAPOYAS": la palabra dentro del nombre, o la única agencia de ese distrito.
  const contiene = todas.filter((a) => ` ${norm(a.nombre)} `.includes(` ${q} `));
  if (contiene.length === 1) return vista(contiene[0]);
  const delDistrito = todas.filter((a) => norm(a.dist) === q);
  return delDistrito.length === 1 ? vista(delDistrito[0]) : null;
}

// Mensaje para el cliente (se pega en el chat; el vendedor presiona Enter).
function mensaje(lugar, agencias) {
  const cerca = /^cerca de /i.test(lugar);
  const titulo = agencias.length === 1 ? `📦 *AGENCIA OLVA${cerca ? ' MÁS CERCANA' : ''}${agencias[0].dist ? ` EN ${agencias[0].dist.toUpperCase()}` : ''}*` : `📦 *AGENCIAS OLVA ${cerca ? `MÁS CERCANAS A ${lugar.replace(/^cerca de /i, '').toUpperCase()}` : `EN ${lugar.toUpperCase()}`}*`;
  const bloques = agencias.map((a) => [
    `${a.tipo === 'Agente' ? '🤝' : '🏬'} *${a.nombre}*${a.tipo === 'Agente' ? ' (agente Olva)' : ''}`,
    `📍 ${a.direccion}${a.dist ? ` — ${a.dist}` : ''}`,
    a.km ? `🚗 A unos ${a.km} km` : '',
    a.horario ? `🕗 ${a.horario}` : '',
  ].filter(Boolean).join('\n'));
  const pie = agencias.length === 1 ? '¿Te queda bien esta agencia para recoger tu pedido?' : '¿En cuál de estas agencias te queda mejor recoger tu pedido?';
  return [titulo, '', bloques.join('\n\n'), '', pie].join('\n');
}

function estado() {
  const l = cargar();
  return { total: l.agencias.length, at: /^\d+$/.test(String(l.at)) ? Number(l.at) : null, tiendas: l.agencias.filter((a) => a.tipo === 'Tienda').length, agentes: l.agencias.filter((a) => a.tipo === 'Agente').length };
}

module.exports = { buscar, porNombre, mensaje, actualizar, estado, abierto, horarioTexto, compacta };
