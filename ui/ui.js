'use strict';

const api = window.multichat;
const $ = (id) => document.getElementById(id);
const tabsEl = $('tabs');
const emptyEl = $('empty');
const servicesEl = $('services');
const tileHeadsEl = $('tile-heads');

const SERVICES = [
  ['whatsapp', 'WhatsApp', '#25D366'],
  ['telegram', 'Telegram', '#2AABEE'],
  ['messenger', 'Messenger', '#0866FF'],
  ['instagram', 'Instagram', '#E1306C'],
  ['metabusiness', 'Meta Business Suite', '#0081FB'],
  ['discord', 'Discord', '#5865F2'],
  ['slack', 'Slack', '#4A154B'],
];

// Íconos simples (blancos) de cada app, para las pestañas y la pantalla de inicio.
const SERVICE_GLYPHS = {
  whatsapp: '<svg viewBox="0 0 24 24"><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.2-.2-.2-.5-.4z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24"><path d="M21.4 4.1 2.9 11.2c-1.3.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.8.8s.6-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.5-1.3zM9.8 14.6l-.4 3.9-1.6-5 9.9-6.2-7.9 7.3z"/></svg>',
  messenger: '<svg viewBox="0 0 24 24"><path d="M12 2.2C6.5 2.2 2.2 6.2 2.2 11.6c0 2.8 1.2 5.3 3.1 7v3.2l3-1.7c1.1.3 2.3.5 3.7.5 5.5 0 9.8-4 9.8-9S17.5 2.2 12 2.2zm1 12.2-2.5-2.7-4.9 2.7 5.4-5.7 2.6 2.7 4.8-2.7z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24"><path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm4.9-8.9a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2zM20 4a5.4 5.4 0 0 0-3.9-1.8C14.9 2 9.1 2 7.9 2.2A5.4 5.4 0 0 0 4 4a5.4 5.4 0 0 0-1.8 3.9C2 9.1 2 14.9 2.2 16.1A5.4 5.4 0 0 0 4 20a5.4 5.4 0 0 0 3.9 1.8c1.2.1 7 .1 8.2 0A5.4 5.4 0 0 0 20 20a5.4 5.4 0 0 0 1.8-3.9c.1-1.2.1-7 0-8.2A5.4 5.4 0 0 0 20 4zm-1.8 13.9a3.2 3.2 0 0 1-1.8 1.8c-1.3.5-4.3.4-4.4.4s-3.1.1-4.4-.4a3.2 3.2 0 0 1-1.8-1.8C5.3 16.6 5.4 13.6 5.4 12s-.1-4.6.4-5.9a3.2 3.2 0 0 1 1.8-1.8C8.9 3.8 11.9 3.9 12 3.9s3.1-.1 4.4.4a3.2 3.2 0 0 1 1.8 1.8c.5 1.3.4 4.3.4 5.9s.1 4.6-.4 5.9z"/></svg>',
  metabusiness: '<svg viewBox="0 0 24 24"><path d="M17.3 6.3c-2 0-3.5 1.6-5.3 4.2-1.8-2.6-3.3-4.2-5.3-4.2C3.9 6.3 2 9.3 2 12.6 2 15.4 3.4 17.7 6 17.7c2 0 3.3-1.4 6-5.6 2.7 4.2 4 5.6 6 5.6 2.6 0 4-2.3 4-5.1 0-3.3-1.9-6.3-4.7-6.3zM6.1 15.8c-1.4 0-2.1-1.3-2.1-3.2 0-2.4 1.2-4.4 2.6-4.4 1.2 0 2.2 1.2 4.3 4.3-1.9 2.8-3.4 3.3-4.8 3.3zm11.8 0c-1.4 0-2.9-.5-4.8-3.3 2.1-3.1 3.1-4.3 4.3-4.3 1.4 0 2.6 2 2.6 4.4 0 1.9-.7 3.2-2.1 3.2z"/></svg>',
  discord: '<svg viewBox="0 0 24 24"><path d="M19.3 5.3A16.4 16.4 0 0 0 15.2 4l-.5 1a15.2 15.2 0 0 0-5.4 0l-.5-1a16.4 16.4 0 0 0-4.1 1.3A17 17 0 0 0 2 16.8a16.6 16.6 0 0 0 5 2.5l1.1-1.7a10.6 10.6 0 0 1-1.7-.8l.4-.3a11.8 11.8 0 0 0 10.4 0l.4.3a10.6 10.6 0 0 1-1.7.8l1.1 1.7a16.6 16.6 0 0 0 5-2.5 17 17 0 0 0-2.7-11.5zM8.9 14.5c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.2 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>',
  slack: '<svg viewBox="0 0 24 24"><path d="M6.2 14.4a2 2 0 1 1-2-2h2zm1 0a2 2 0 0 1 4 0v5a2 2 0 1 1-4 0zm2-8.2a2 2 0 1 1 2-2v2zm0 1a2 2 0 0 1 0 4h-5a2 2 0 1 1 0-4zm8.2 2a2 2 0 1 1 2 2h-2zm-1 0a2 2 0 0 1-4 0v-5a2 2 0 1 1 4 0zm-2 8.2a2 2 0 1 1-2 2v-2zm0-1a2 2 0 0 1 0-4h5a2 2 0 1 1 0 4z"/></svg>',
};

let state = { accounts: [], activeId: null, total: 0, tiles: [], locked: false };
let renamingId = null;
let renameDraft = null;
let draggedId = null;
let dragStartOrder = '';
let lastBadge = -1;
let wasLocked = null;

// ---------- Pestañas ----------

function dotFor(acc) {
  return serviceDot(acc.service, acc.serviceName, acc.color);
}

// Cuadradito de color con el ícono de la app (o su inicial si no hay ícono).
function serviceDot(service, name, color) {
  const dot = document.createElement('span');
  dot.className = 'dot';
  dot.style.setProperty('--svc', color);
  if (service === 'instagram') dot.style.background = 'linear-gradient(45deg, #f9a825, #e1306c 50%, #833ab4)';
  if (SERVICE_GLYPHS[service]) dot.innerHTML = SERVICE_GLYPHS[service];
  else dot.textContent = (name || '?')[0];
  return dot;
}

// Semáforo de respuesta: cuánto lleva esperando el cliente. Verde < 5 min, amarillo, rojo desde el límite.
function waitLevel(since) {
  const min = (Date.now() - since) / 60000;
  const limit = state.replyAlertMinutes || 10;
  return { min, level: min >= limit ? 'red' : min >= limit / 2 ? 'yellow' : 'green' };
}

function waitText(min) {
  if (min < 1) return 'ahora';
  if (min < 60) return `${Math.floor(min)} min`;
  return `${Math.floor(min / 60)} h`;
}

function waitChip(since) {
  const { min, level } = waitLevel(since);
  const chip = document.createElement('span');
  chip.className = `wait wait-${level}`;
  chip.dataset.since = since;
  chip.textContent = waitText(min);
  chip.title = 'Tiempo que lleva esperando respuesta';
  return chip;
}

// Ahorro: con MultiChat detrás de otro programa o minimizado, las animaciones de la barra se detienen.
function marcarQuieto() { document.body.classList.toggle('quieto', document.hidden || !document.hasFocus()); }
window.addEventListener('blur', marcarQuieto);
window.addEventListener('focus', marcarQuieto);
document.addEventListener('visibilitychange', marcarQuieto);

// Actualiza los tiempos cada 20 segundos sin redibujar las pestañas.
setInterval(() => {
  for (const chip of document.querySelectorAll('.wait')) {
    const { min, level } = waitLevel(Number(chip.dataset.since));
    chip.textContent = waitText(min);
    chip.className = `wait wait-${level}`;
  }
}, 20000);

function badgeFor(acc) {
  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.classList.toggle('muted', acc.muted);
  badge.textContent = acc.unread > 99 ? '99+' : acc.unread;
  return badge;
}

function renameInput(acc) {
  const input = document.createElement('input');
  input.className = 'rename';
  const firstTime = renameDraft === null;
  input.value = firstTime ? acc.name : renameDraft;
  input.addEventListener('input', () => { renameDraft = input.value; });
  const finish = (save) => {
    if (renamingId !== acc.id) return;
    renamingId = null;
    renameDraft = null;
    if (save) api.rename(acc.id, input.value);
    else render();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  });
  input.addEventListener('blur', () => finish(true));
  requestAnimationFrame(() => {
    input.focus();
    if (firstTime) input.select();
  });
  return input;
}

function renderTab(acc) {
  const tab = document.createElement('button');
  tab.className = 'tab';
  tab.style.setProperty('--svc', acc.color);
  tab.classList.toggle('active', acc.id === state.activeId);
  tab.classList.toggle('suspended', !acc.loaded);
  tab.title = `${acc.name} · ${acc.serviceName}${acc.loaded ? '' : ' (suspendida)'}`;
  if (acc.tag) {
    tab.classList.add('tagged');
    tab.style.setProperty('--tag', acc.tag);
  }
  tab.draggable = renamingId !== acc.id;
  tab.dataset.id = acc.id;

  tab.append(dotFor(acc));
  if (renamingId === acc.id) {
    tab.append(renameInput(acc));
  } else {
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = acc.name;
    tab.append(label);
  }
  if (acc.unread) tab.append(badgeFor(acc));
  if (acc.unread && acc.waitingSince && !acc.muted) tab.append(waitChip(acc.waitingSince));
  if (acc.waitingData && acc.waitingData.length) {
    const chip = Object.assign(document.createElement('span'), { className: 'ship-chip', textContent: `📦${acc.waitingData.length > 1 ? acc.waitingData.length : ''}` });
    chip.title = `Esperando datos de envío: ${acc.waitingData.map((w) => `${w.chat} (${w.carrier}${w.stage === 'confirmar' ? ', por confirmar' : ''})`).join(' · ')}`;
    tab.append(chip);
  }

  const close = document.createElement('span');
  close.className = 'close';
  close.title = 'Cerrar pestaña (Ctrl+W)';
  close.innerHTML = '<svg viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8"/></svg>';
  close.addEventListener('click', (e) => {
    e.stopPropagation();
    api.closeTab(acc.id);
  });
  tab.append(close);

  tab.addEventListener('click', () => {
    if (renamingId !== acc.id) api.select(acc.id);
  });
  tab.addEventListener('auxclick', (e) => {
    if (e.button === 1) api.closeTab(acc.id); // clic con la rueda del mouse
  });
  tab.addEventListener('dblclick', (e) => {
    if (!e.target.closest('.close')) startRename(acc.id);
  });
  tab.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    api.tabMenu(acc.id);
  });

  tab.addEventListener('dragstart', (e) => {
    draggedId = acc.id;
    dragStartOrder = [...tabsEl.children].map((el) => el.dataset.id).join(',');
    tab.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', acc.id); // necesario para que el arrastre funcione en todos los sistemas
  });
  // Al soltar (sobre cualquier pestaña, también sobre la misma) se guarda el nuevo orden.
  tab.addEventListener('dragend', () => {
    tab.classList.remove('dragging');
    const order = [...tabsEl.children].map((el) => el.dataset.id);
    draggedId = null;
    if (order.join(',') !== dragStartOrder) api.reorder(order);
    else render();
  });
  tab.addEventListener('dragover', (e) => {
    if (!draggedId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedId === acc.id) return;
    const dragged = tabsEl.querySelector(`[data-id="${draggedId}"]`);
    const { left, width } = tab.getBoundingClientRect();
    tab.parentNode.insertBefore(dragged, e.clientX < left + width / 2 ? tab : tab.nextSibling);
  });
  tab.addEventListener('drop', (e) => e.preventDefault());

  return tab;
}

function startRename(id) {
  renamingId = id;
  renameDraft = null;
  render();
}

// En la vista de cuadrícula, cada cuenta lleva arriba su nombre y sus no leídos.
function renderTileHeads() {
  const byId = new Map(state.accounts.map((a) => [a.id, a]));
  tileHeadsEl.replaceChildren(...state.tiles.map((tile) => {
    const acc = byId.get(tile.id);
    const head = document.createElement('div');
    head.className = 'tile-head';
    if (acc) head.style.setProperty('--svc', acc.color);
    head.classList.toggle('active', tile.id === state.activeId);
    if (acc && acc.tag) {
      head.classList.add('tagged');
      head.style.setProperty('--tag', acc.tag);
    }
    head.style.left = `${tile.x}px`;
    head.style.top = `${tile.y}px`;
    head.style.width = `${tile.width}px`;
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = acc ? acc.name : '';
    head.append(acc ? dotFor(acc) : '', label);
    if (acc && acc.unread) head.append(badgeFor(acc));
    head.addEventListener('click', () => api.select(tile.id));
    head.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      api.tabMenu(tile.id);
    });
    return head;
  }));
}

// Ancho de las pestañas según el espacio libre de la barra: normal (190 px) si entran todas; si no, más angostas,
// y con muchas, solo el ícono con su contador (el nombre se ve al pasar el mouse).
function fitTabs() {
  const n = tabsEl.children.length;
  const bar = document.querySelector('.bar');
  const measure = () => {
    const others = [...bar.children].filter((el) => el !== tabsEl && !el.classList.contains('spacer'))
      .reduce((sum, el) => sum + el.offsetWidth + 6, 0);
    return Math.floor((bar.clientWidth - others - 30 - 6 * (n - 1)) / Math.max(n, 1));
  };
  // En ventanas angostas el logo queda sin el texto "MultiChat PRO" para dar lugar a las pestañas.
  bar.classList.remove('bar-tight');
  if (!n) return;
  if (measure() < 60) bar.classList.add('bar-tight');
  const width = Math.max(40, Math.min(190, measure()));
  tabsEl.style.setProperty('--tab-w', `${width}px`);
  tabsEl.classList.toggle('tabs-mid', width < 130);
  tabsEl.classList.toggle('tabs-mini', width < 92);
}
window.addEventListener('resize', fitTabs);

let lastActiveId = null;

// Línea fina en la barra: dólar del día (BCRP) y próxima fecha especial.
function renderInfoBar() {
  const box = $('info-bar');
  const info = state.infoBar;
  const partes = [];
  if (info && info.fx) {
    const f = info.fx;
    const sunat = f.fuente === 'SUNAT';
    partes.push(Object.assign(document.createElement('span'), {
      className: 'info-fx',
      textContent: sunat ? `$ C ${Number(f.compra).toFixed(3)} · V ${Number(f.venta).toFixed(3)}` : `$ ≈ ${Number(f.venta).toFixed(3)}`,
      title: sunat
        ? `Dólar SUNAT del ${f.dia}\nCompra: S/ ${Number(f.compra).toFixed(3)} · Venta: S/ ${Number(f.venta).toFixed(3)}`
        : `Dólar referencial del ${f.dia} (SUNAT no respondió): S/ ${Number(f.venta).toFixed(3)}`,
    }));
  }
  if (info && info.next) {
    const n = info.next;
    partes.push(Object.assign(document.createElement('span'), {
      className: 'info-next',
      textContent: `${n.emoji} ${n.dias === 0 ? 'hoy' : n.dias === 1 ? 'mañana' : `en ${n.dias} días`}`,
      title: n.dias === 0 ? `Hoy es ${n.nombre}` : `Faltan ${n.dias} día${n.dias === 1 ? '' : 's'} para ${n.nombre}: prepara tus ofertas`,
    }));
  }
  box.replaceChildren(...partes);
  box.hidden = !partes.length;
}

function applyLook() {
  renderInfoBar();
  // En fechas especiales (si está activado) se usan los colores de la temporada.
  const [a, b] = (state.season && state.season.colors) || ACCENT_COLORS[state.accent] || ACCENT_COLORS.violeta;
  document.body.dataset.season = state.season ? state.season.id : '';
  const pro = document.querySelector('.brand-name .pro');
  if (pro) pro.textContent = state.season ? `PRO ${state.season.emoji}` : 'PRO';
  document.documentElement.style.setProperty('--acc1', a);
  document.documentElement.style.setProperty('--acc2', b);
  document.body.classList.toggle('no-anim', state.animations === false);
  if (document.body.classList.contains('compact') !== Boolean(state.compact)) {
    document.body.classList.toggle('compact', Boolean(state.compact));
    if (typeof fitTabs === 'function') requestAnimationFrame(fitTabs);
  }
}

function render() {
  applyLook();
  // Mientras se arrastra una pestaña no se redibuja la barra (si no, vuelve a su lugar en medio del arrastre).
  if (!draggedId) tabsEl.replaceChildren(...state.accounts.map(renderTab));
  // Animación al cambiar de pestaña (solo cuando cambia, no en cada actualización).
  if (state.activeId !== lastActiveId) {
    tabsEl.querySelector('.tab.active')?.classList.add('just-active');
    lastActiveId = state.activeId;
  }
  fitTabs();
  emptyEl.hidden = state.accounts.length > 0;
  tabsEl.querySelector('.tab.active')?.scrollIntoView({ inline: 'nearest' });
  renderTileHeads();

  const grid = state.layout === 'grid';
  const shown = grid ? state.gridShown || 2 : 1;
  const total = state.gridTotal || 0;
  const full = grid && shown >= total;
  // Cada clic agrega una ventana más (2, 3, … todas); con todas a la vista, el siguiente vuelve a una.
  $('layout-grid').hidden = full;
  $('layout-single').hidden = !full;
  $('layout').dataset.n = grid ? String(shown) : '';
  $('layout').title = full ? 'Ver una cuenta a la vez (Ctrl+G)'
    : total < 2 ? 'Agrega otra cuenta para ver varias a la vez'
      : `Ver ${shown + 1} cuentas a la vez (Ctrl+G)`;
  $('lock-btn').hidden = !state.hasPassword;
  $('theme-moon').hidden = state.dark;
  $('theme-sun').hidden = !state.dark;
  $('theme').title = state.dark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  // ✨ IA y ⏰ Recordatorios: ocultos en la barra (están en ⚙ y en el clic derecho), salvo que se activen.
  $('ai-btn').hidden = !state.extraButtons;
  $('reminders').hidden = !state.extraButtons;
  $('reminder-count').hidden = !state.reminderCount;
  $('reminder-count').textContent = state.reminderCount;

  for (const el of document.querySelectorAll('.js-version')) el.textContent = `v${state.version}`;
  for (const el of document.querySelectorAll('.js-creator')) el.textContent = state.creator;

  renderLock();
  updateTaskbarBadge(state.total);
}

// Ícono con el número de no leídos para la barra de tareas de Windows.
function updateTaskbarBadge(count) {
  if (count === lastBadge) return;
  lastBadge = count;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.arc(16, 16, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${count > 9 ? 16 : 20}px Segoe UI, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(count > 99 ? '99+' : String(count), 16, 17);
  api.setBadgeIcon(canvas.toDataURL(), count);
}

// ---------- Pantalla de bloqueo ----------

function showUnlockForm() {
  $('reset-form').hidden = true;
  $('unlock-form').hidden = false;
  $('unlock-error').textContent = '';
  $('unlock-pw').value = '';
  $('unlock-pw').focus();
}

function renderLock() {
  if (state.locked === wasLocked) return;
  wasLocked = state.locked;
  $('lock').hidden = !state.locked;
  if (state.locked) {
    closePasswordDialog();
    closeTemplatesDialog();
    closeSalesList();
    closeSalePanel();
    closeReminderDialog();
    closeShipments();
    closeUrlDialog();
    closeCoffee();
    closeTicketPanel();
    closeProfiles();
    closeForms();
    showUnlockForm();
  }
}

async function withBusy(form, task) {
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    await task();
  } finally {
    submit.disabled = false;
  }
}

$('unlock-form').addEventListener('submit', (e) => {
  e.preventDefault();
  withBusy(e.target, async () => {
    const ok = await api.unlock($('unlock-pw').value);
    if (!ok) {
      $('unlock-error').textContent = 'Contraseña incorrecta.';
      $('unlock-pw').select();
    }
  });
});

$('forgot').addEventListener('click', () => {
  $('unlock-form').hidden = true;
  $('reset-form').hidden = false;
  $('reset-question').textContent = state.securityQuestion || '';
  for (const id of ['reset-answer', 'reset-pw', 'reset-pw2']) $(id).value = '';
  $('reset-error').textContent = '';
  $('reset-answer').focus();
});

$('back-unlock').addEventListener('click', showUnlockForm);

$('reset-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if ($('reset-pw').value !== $('reset-pw2').value) {
    $('reset-error').textContent = 'Las contraseñas nuevas no coinciden.';
    return;
  }
  withBusy(e.target, async () => {
    const result = await api.resetPassword($('reset-answer').value, $('reset-pw').value);
    if (!result.ok) $('reset-error').textContent = result.error;
  });
});

// ---------- Poner / cambiar / quitar contraseña ----------

const PASSWORD_DIALOG = {
  setup: { title: 'Poner contraseña', submit: 'Guardar' },
  change: { title: 'Cambiar contraseña', submit: 'Cambiar' },
  remove: { title: 'Quitar contraseña', submit: 'Quitar contraseña' },
};
let passwordMode = null;

function openPasswordDialog(mode) {
  closeCoffee();
  if (templatesOpen) closeTemplatesDialog();
  closeSalesList();
  closeShipments();
  closeReminderDialog();
  passwordMode = mode;
  $('pw-title').textContent = PASSWORD_DIALOG[mode].title;
  $('pw-submit').textContent = PASSWORD_DIALOG[mode].submit;
  for (const el of document.querySelectorAll('#pw-form [data-show]')) {
    el.hidden = !el.dataset.show.split(' ').includes(mode);
  }
  for (const input of document.querySelectorAll('#pw-form input')) input.value = '';
  $('pw-question').selectedIndex = 0;
  $('pw-custom-label').hidden = true;
  $('pw-error').textContent = '';
  $('pw-modal').hidden = false;
  api.setOverlay(true);
  $('pw-form').querySelector('label:not([hidden]) input').focus();
}

function closePasswordDialog() {
  if (!passwordMode) return;
  passwordMode = null;
  $('pw-modal').hidden = true;
  api.setOverlay(false);
}

$('pw-question').addEventListener('change', () => {
  $('pw-custom-label').hidden = $('pw-question').value !== 'custom';
});

$('pw-cancel').addEventListener('click', closePasswordDialog);

$('pw-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePasswordDialog();
});

$('pw-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const mode = passwordMode;
  if (mode !== 'remove' && $('pw-new').value !== $('pw-new2').value) {
    $('pw-error').textContent = 'Las contraseñas no coinciden.';
    return;
  }
  const question = $('pw-question').value === 'custom' ? $('pw-custom').value : $('pw-question').value;
  withBusy(e.target, async () => {
    const result = await api.savePassword({
      mode,
      current: $('pw-current').value,
      password: $('pw-new').value,
      question,
      answer: $('pw-answer').value,
    });
    if (result.ok) closePasswordDialog();
    else $('pw-error').textContent = result.error;
  });
});

// ---------- Respuestas rápidas ----------

let templatesOpen = false;

function templateImage(row, img) {
  const box = document.createElement('div');
  box.className = 'tpl-img';
  box.dataset.name = img.name;
  const pic = document.createElement('img');
  pic.src = img.thumb;
  pic.alt = '';
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.title = 'Quitar foto';
  remove.textContent = '✕';
  remove.addEventListener('click', () => box.remove());
  box.append(pic, remove);
  row.querySelector('.tpl-add-img').before(box);
}

function templateRow(t = { id: '', title: '', text: '', images: [] }) {
  const row = document.createElement('div');
  row.className = 'tpl-row';
  row.dataset.id = t.id;
  const title = document.createElement('input');
  title.className = 'tpl-title';
  title.placeholder = 'Nombre (ej.: Saludo, Precios, Horario)';
  title.maxLength = 40;
  title.value = t.title;
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'tpl-del';
  del.title = 'Eliminar';
  del.textContent = '✕';
  del.addEventListener('click', () => {
    row.remove();
    updateTemplatesEmpty();
  });
  const text = document.createElement('textarea');
  text.className = 'tpl-text';
  text.placeholder = 'Texto de la respuesta';
  text.maxLength = 2000;
  text.value = t.text;
  const images = document.createElement('div');
  images.className = 'tpl-images';
  const add = document.createElement('button');
  add.type = 'button';
  add.className = 'tpl-add-img';
  add.textContent = '📷 Agregar foto';
  add.addEventListener('click', async () => {
    for (const img of await api.pickTemplateImages()) templateImage(row, img);
  });
  images.append(add);
  row.append(title, del, text, images);
  for (const img of t.images || []) templateImage(row, img);
  return row;
}

function updateTemplatesEmpty() {
  const list = $('tpl-list');
  list.querySelector('.tpl-empty')?.remove();
  if (!list.querySelector('.tpl-row')) {
    const empty = document.createElement('p');
    empty.className = 'tpl-empty';
    empty.textContent = 'Todavía no tienes respuestas rápidas.';
    list.append(empty);
  }
}

async function openTemplatesDialog() {
  if (templatesOpen || passwordMode || state.locked) return;
  closeCoffee();
  closeSalesList();
  closeShipments();
  closeReminderDialog();
  templatesOpen = true;
  const templates = await api.getTemplates();
  $('tpl-list').replaceChildren(...templates.map(templateRow));
  updateTemplatesEmpty();
  $('tpl-error').textContent = '';
  $('tpl-modal').hidden = false;
  api.setOverlay(true);
}

function closeTemplatesDialog() {
  if (!templatesOpen) return;
  templatesOpen = false;
  $('tpl-modal').hidden = true;
  api.setOverlay(false);
}

$('tpl-add').addEventListener('click', () => {
  const row = templateRow();
  $('tpl-list').append(row);
  updateTemplatesEmpty();
  row.querySelector('input').focus();
});

$('tpl-cancel').addEventListener('click', closeTemplatesDialog);

$('tpl-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeTemplatesDialog();
});

$('tpl-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const list = [...document.querySelectorAll('#tpl-list .tpl-row')].map((row) => ({
    id: row.dataset.id,
    title: row.querySelector('.tpl-title').value,
    text: row.querySelector('.tpl-text').value,
    images: [...row.querySelectorAll('.tpl-img')].map((el) => el.dataset.name),
  }));
  withBusy(e.target, async () => {
    const result = await api.saveTemplates(list);
    if (result.ok) closeTemplatesDialog();
    else $('tpl-error').textContent = result.error;
  });
});

// ---------- Ventas ----------

const PANEL_WIDTH = 400; // igual que .side-panel en ui.css
const SALE_FIELDS = [
  'customer', 'dni', 'phone', 'product', 'quantity', 'amount', 'payment', 'notes',
  'carrier', 'orderNumber', 'shipStatus', 'destination', 'shippingCost',
];
const FIELD_LABELS = {
  customer: 'nombre', dni: 'DNI', phone: 'celular', amount: 'monto', carrier: 'empresa de envío', destination: 'destino',
};
let salePanelOpen = false;
let editingSaleId = null;
let editingReceipt = '';
let reopenAfterEdit = 'sales'; // a qué lista volver después de editar una venta

function updateShipFields() {
  $('ship-detail').hidden = !$('sale-carrier').value;
}
$('sale-carrier').addEventListener('change', updateShipFields);
let salesListOpen = false;
let allSales = [];

const money = (n) => `S/ ${Number(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function toLocalInput(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function fillAccountSelect(select, selected, withAll) {
  const names = [...new Set(state.accounts.map((a) => a.name))];
  if (selected && !names.includes(selected)) names.push(selected);
  const options = names.map((name) => new Option(name, name, false, name === selected));
  if (withAll) options.unshift(new Option('Todas las cuentas', '', false, !selected));
  select.replaceChildren(...options);
}

function openSalePanel({ sale = null, accountId = null, prefill = {} } = {}) {
  if (state.locked) return;
  closeCoffee();
  closeTicketPanel();
  closeBoleta();
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  editingSaleId = sale ? sale.id : null;
  editingReceipt = sale ? sale.receipt || '' : '';
  const accountName = sale ? sale.account
    : (state.accounts.find((a) => a.id === (accountId || state.activeId)) || {}).name || '';
  fillAccountSelect($('sale-account'), accountName, false);
  $('sale-date').value = toLocalInput(sale ? sale.date : new Date());
  const values = { ...(sale || { quantity: 1, payment: 'Efectivo', ...prefill }) };
  if (!values.shipStatus) values.shipStatus = 'Por enviar';
  if (!values.shippingCost) values.shippingCost = '';
  for (const field of SALE_FIELDS) {
    const el = $(`sale-${field}`);
    el.value = values[field] ?? (field === 'quantity' ? 1 : '');
    el.classList.toggle('auto', !sale && prefill[field] !== undefined);
  }
  updateShipFields();
  const detected = Object.keys(prefill).filter((k) => FIELD_LABELS[k]).map((k) => FIELD_LABELS[k]);
  $('sale-detected').hidden = sale || !detected.length;
  $('sale-detected').textContent = `Detectado en el mensaje: ${detected.join(', ')}. Revisa que esté bien.`;
  $('sale-title').textContent = sale ? 'Editar venta' : 'Registrar venta';
  $('sale-error').textContent = '';
  $('sale-panel').hidden = false;
  if (!salePanelOpen) pedirPanel('otro', PANEL_WIDTH);
  salePanelOpen = true;
  const firstEmpty = ['sale-customer', 'sale-dni', 'sale-phone', 'sale-product'].find((id) => !$(id).value);
  $(firstEmpty || 'sale-product').focus();
}

function closeSalePanel() {
  if (!salePanelOpen) return;
  salePanelOpen = false;
  editingSaleId = null;
  $('sale-panel').hidden = true;
  pedirPanel('otro', 0);
}

$('sale-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = new Date($('sale-date').value);
  const sale = {
    id: editingSaleId,
    account: $('sale-account').value,
    date: Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString(),
  };
  for (const field of SALE_FIELDS) sale[field] = $(`sale-${field}`).value;
  sale.receipt = editingReceipt;
  withBusy(e.target, async () => {
    const result = await api.saveSale(sale);
    if (!result.ok) {
      $('sale-error').textContent = result.error;
      return;
    }
    const reopen = editingSaleId ? reopenAfterEdit : null;
    closeSalePanel();
    if (reopen === 'shipments') openShipments();
    else if (reopen) openSalesList();
  });
});

for (const id of ['sale-close', 'sale-cancel']) $(id).addEventListener('click', closeSalePanel);
$('sale-panel').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSalePanel();
});
for (const field of SALE_FIELDS) {
  $(`sale-${field}`).addEventListener('input', (e) => e.target.classList.remove('auto'));
}

function renderSales() {
  const query = $('sales-search').value.trim().toLowerCase();
  const account = $('sales-filter').value;
  const rows = allSales.filter((sale) => (!account || sale.account === account)
    && (!query || [sale.customer, sale.dni, sale.phone, sale.product, sale.notes].join(' ').toLowerCase().includes(query)));
  $('sales-body').replaceChildren(...rows.map((sale) => {
    const tr = document.createElement('tr');
    const cells = [
      new Date(sale.date).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' }),
      sale.account, sale.customer, sale.dni, sale.phone,
      sale.quantity > 1 ? `${sale.quantity} × ${sale.product}` : sale.product,
      money(sale.amount), sale.payment,
    ];
    cells.forEach((value, i) => {
      const td = document.createElement('td');
      td.textContent = value;
      if (i === 2 || i === 5) td.className = 'wrap';
      if (i === 6) td.className = 'num';
      tr.append(td);
    });
    const del = document.createElement('button');
    del.textContent = 'Eliminar';
    del.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!confirm(`¿Eliminar la venta de ${sale.customer || sale.dni || sale.phone}?`)) return;
      await api.deleteSale(sale.id);
      allSales = await api.listSales();
      renderSales();
    });
    const td = document.createElement('td');
    td.append(del);
    tr.append(td);
    tr.addEventListener('click', () => {
      reopenAfterEdit = 'sales';
      openSalePanel({ sale });
    });
    return tr;
  }));
  $('sales-empty').hidden = rows.length > 0;
  const total = rows.reduce((sum, sale) => sum + sale.amount, 0);
  $('sales-total').textContent = `${rows.length} ${rows.length === 1 ? 'venta' : 'ventas'} · Total ${money(total)}`;
  renderSalesSummary(account ? allSales.filter((sale) => sale.account === account) : allSales);
}

// Resumen: hoy, semana, mes, ticket promedio, productos más vendidos y ventas por cuenta.
function renderSalesSummary(list) {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfDay);
  startOfWeek.setDate(startOfDay.getDate() - ((startOfDay.getDay() + 6) % 7)); // lunes
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const since = (from) => list.filter((sale) => new Date(sale.date) >= from);
  const sum = (rows) => rows.reduce((total, sale) => total + sale.amount, 0);
  const plural = (n) => `${n} ${n === 1 ? 'venta' : 'ventas'}`;
  const kpi = (label, value, sub) => {
    const el = document.createElement('div');
    el.className = 'kpi';
    for (const [cls, text] of [['k-label', label], ['k-value', value], ['k-sub', sub]]) {
      const div = document.createElement('div');
      div.className = cls;
      div.textContent = text;
      el.append(div);
    }
    return el;
  };
  const today = since(startOfDay);
  const week = since(startOfWeek);
  const month = since(startOfMonth);
  $('sales-kpis').replaceChildren(
    kpi('Hoy', money(sum(today)), plural(today.length)),
    kpi('Esta semana', money(sum(week)), plural(week.length)),
    kpi('Este mes', money(sum(month)), plural(month.length)),
    kpi('Ticket promedio', money(list.length ? sum(list) / list.length : 0), 'por venta'),
  );

  const ranking = (key) => {
    const totals = new Map();
    for (const sale of list) {
      const name = sale[key] || '—';
      totals.set(name, (totals.get(name) || 0) + sale.amount);
    }
    return [...totals].sort((a, b) => b[1] - a[1]).slice(0, 5);
  };
  const block = (title, rows) => {
    const box = document.createElement('div');
    const h3 = document.createElement('h3');
    h3.textContent = title;
    box.append(h3);
    const max = rows.length ? rows[0][1] || 1 : 1;
    for (const [name, value] of rows) {
      const row = document.createElement('div');
      row.className = 'bar-row';
      row.innerHTML = '<span class="name"></span><span class="val"></span><div class="track"><div class="fill"></div></div>';
      row.querySelector('.name').textContent = name;
      row.querySelector('.val').textContent = money(value);
      row.querySelector('.fill').style.width = `${Math.max(2, (value / max) * 100)}%`;
      box.append(row);
    }
    return box;
  };
  $('sales-insights').replaceChildren(
    block('Productos más vendidos', ranking('product')),
    block('Ventas por cuenta', ranking('account')),
  );
  $('sales-insights').hidden = list.length === 0;
}

async function openSalesList() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalePanel();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  allSales = await api.listSales();
  const accounts = [...new Set([...state.accounts.map((a) => a.name), ...allSales.map((s) => s.account)])].filter(Boolean);
  $('sales-filter').replaceChildren(new Option('Todas las cuentas', ''), ...accounts.map((n) => new Option(n, n)));
  $('sales-search').value = '';
  renderSales();
  $('sales-modal').hidden = false;
  if (!salesListOpen) api.setOverlay(true);
  salesListOpen = true;
  $('sales-search').focus();
}

function closeSalesList() {
  if (!salesListOpen) return;
  salesListOpen = false;
  $('sales-modal').hidden = true;
  api.setOverlay(false);
}

$('sales-search').addEventListener('input', renderSales);
$('sales-filter').addEventListener('change', renderSales);
$('sales-close').addEventListener('click', closeSalesList);
$('sales-new').addEventListener('click', () => openSalePanel());
$('sales-export').addEventListener('click', () => api.exportSales());
$('sales-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSalesList();
});

// ---------- Envíos pendientes ----------

let shipmentsOpen = false;
let shipments = [];

function shipButton(label, onClick, primary = false) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = primary ? 'act primary' : 'act';
  btn.textContent = label;
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    onClick(btn);
  });
  return btn;
}

function shipCell(...children) {
  const td = document.createElement('td');
  td.append(...children);
  return td;
}

function textWithSub(main, sub) {
  const frag = document.createDocumentFragment();
  frag.append(main || '—');
  if (sub) {
    const span = document.createElement('span');
    span.className = 'sub';
    span.textContent = sub;
    frag.append(span);
  }
  return frag;
}

function renderShipments() {
  const query = $('ship-search').value.trim().toLowerCase();
  const carrier = $('ship-filter').value;
  const rows = shipments.filter((sale) => (!carrier || sale.carrier === carrier)
    && (!query || [sale.customer, sale.dni, sale.phone, sale.orderNumber, sale.destination].join(' ').toLowerCase().includes(query)));

  $('ship-body').replaceChildren(...rows.map((sale) => {
    const tr = document.createElement('tr');
    const date = new Date(sale.date).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit' });

    const order = document.createElement('input');
    order.className = 'inline';
    order.value = sale.orderNumber;
    order.placeholder = 'N° de orden';
    order.addEventListener('click', (e) => e.stopPropagation());
    order.addEventListener('change', async () => {
      const result = await api.updateShipment(sale.id, { orderNumber: order.value });
      if (result.ok) Object.assign(sale, result.sale);
    });

    const status = document.createElement('select');
    status.className = 'inline status-pill';
    for (const s of ['Por enviar', 'Enviado', 'En agencia', 'Entregado']) status.append(new Option(s, s, false, s === sale.shipStatus));
    status.dataset.s = sale.shipStatus;
    status.addEventListener('click', (e) => e.stopPropagation());
    status.addEventListener('change', async () => {
      await api.updateShipment(sale.id, { shipStatus: status.value });
      if (status.value === 'Entregado') {
        shipments = shipments.filter((s) => s.id !== sale.id);
        renderShipments();
      } else {
        sale.shipStatus = status.value;
        status.dataset.s = status.value;
      }
    });

    const receipt = document.createElement('div');
    const attach = async () => {
      const updated = await api.attachReceipt(sale.id);
      if (updated) {
        Object.assign(sale, updated);
        renderShipments();
      }
    };
    if (sale.receiptThumb) {
      const img = document.createElement('img');
      img.className = 'receipt-thumb';
      img.src = sale.receiptThumb;
      img.title = 'Cambiar foto de la boleta';
      img.addEventListener('click', (e) => {
        e.stopPropagation();
        attach();
      });
      receipt.append(img);
    } else {
      receipt.append(shipButton('📷 Adjuntar', attach));
    }

    const track = shipButton('Rastrear', async () => {
      const result = await api.trackShipment(sale.id);
      if (result.needUrl) openUrlDialog({ carrier: result.carrier, url: '', thenTrack: sale.id });
    });
    const send = shipButton('Enviar al cliente', async (btn) => {
      btn.disabled = true;
      closeShipments();
      const result = await api.sendShipment(sale.id);
      if (!result.ok) alert(result.error);
    }, true);
    const trackable = sale.carrier === 'Shalom' || sale.carrier === 'Olva';

    tr.append(
      shipCell(date),
      shipCell(textWithSub(sale.customer, [sale.dni && `DNI ${sale.dni}`, sale.phone].filter(Boolean).join(' · '))),
      shipCell(textWithSub(sale.carrier, sale.account)),
      shipCell(order),
      shipCell(sale.destination || '—'),
      shipCell(status),
      shipCell(receipt),
      shipCell(...(trackable ? [track, send] : [send])),
    );
    tr.children[4].className = 'wrap';
    tr.lastElementChild.className = 'ship-actions';
    tr.addEventListener('click', () => {
      reopenAfterEdit = 'shipments';
      closeShipments();
      openSalePanel({ sale });
    });
    return tr;
  }));
  $('ship-empty').hidden = rows.length > 0;
}

async function openShipments() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalePanel();
  closeSalesList();
  closeTemplatesDialog();
  closeReminderDialog();
  shipments = await api.listShipments();
  renderShipments();
  $('ship-modal').hidden = false;
  if (!shipmentsOpen) api.setOverlay(true);
  shipmentsOpen = true;
}

function closeShipments() {
  if (!shipmentsOpen) return;
  shipmentsOpen = false;
  $('ship-modal').hidden = true;
  api.setOverlay(false);
}

$('ship-close').addEventListener('click', closeShipments);
$('ship-search').addEventListener('input', renderShipments);
$('ship-filter').addEventListener('change', renderShipments);
$('ship-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeShipments();
});

// ---------- Página de rastreo ----------

let urlDialog = null; // { carrier, thenTrack, reopenShipments }

function openUrlDialog({ carrier, url = '', thenTrack = null }) {
  if (state.locked) return;
  const reopenShipments = shipmentsOpen;
  closeShipments();
  urlDialog = { carrier, thenTrack, reopenShipments };
  $('url-title').textContent = `Página de rastreo de ${carrier}`;
  $('url-input').value = url || '';
  $('url-error').textContent = '';
  $('url-modal').hidden = false;
  api.setOverlay(true);
  $('url-input').focus();
}

function closeUrlDialog() {
  if (!urlDialog) return;
  const { reopenShipments } = urlDialog;
  urlDialog = null;
  $('url-modal').hidden = true;
  api.setOverlay(false);
  if (reopenShipments && !state.locked) openShipments();
}

$('url-cancel').addEventListener('click', closeUrlDialog);
$('url-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeUrlDialog();
});
$('url-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const { carrier, thenTrack } = urlDialog;
  withBusy(e.target, async () => {
    const result = await api.setTrackingUrl(carrier, $('url-input').value);
    if (!result.ok) {
      $('url-error').textContent = result.error;
      return;
    }
    closeUrlDialog();
    if (thenTrack) api.trackShipment(thenTrack);
  });
});

// ---------- Ticket de envío (ticketera) ----------

// En pantallas grandes: formulario + vista previa en tamaño real. En laptops: solo el formulario
// y la vista previa chica en la esquina (clic para agrandarla).
const TICKET_PANEL_WIDE = 700;
const TICKET_PANEL_COMPACT = 430;
const WIDE_SCREEN = 1500;
const TICKET_FIELDS = [
  'profileId', 'channel', 'name', 'dni', 'phone', 'name2', 'dni2', 'phone2', 'destination', 'agent', 'address', 'district',
  'reference', 'reference2', 'note', 'orderNumber',
];
// Datos del remitente editables en cada ticket → campo del remitente del que se llenan.
const TICKET_SENDER_FIELDS = {
  origin: 'origin', sender: 'sender', senderAddress: 'address', email: 'email', website: 'website', storePhone: 'phone',
};
const TICKET_LABELS = {
  name: 'nombre', dni: 'DNI', phone: 'celular', name2: '2.º destinatario', dni2: 'DNI del 2.º destinatario', phone2: 'celular del 2.º destinatario', destination: 'destino', agent: 'agencia', address: 'dirección',
  district: 'distrito', reference: 'referencia 1', reference2: 'referencia 2', note: 'nota',
};
let ticketPanelOpen = false;
let ticketPanelWidth = 0;

function layoutTicketPanel() {
  const width = window.innerWidth >= WIDE_SCREEN ? TICKET_PANEL_WIDE : TICKET_PANEL_COMPACT;
  const compact = width === TICKET_PANEL_COMPACT;
  $('ticket-panel').classList.toggle('compact', compact);
  $('ticket-panel').style.setProperty('--panel-w', `${width}px`);
  $('ticket-preview-label').textContent = compact ? 'Vista previa (clic para agrandar)' : 'Vista previa · 72 × 297 mm';
  if (!compact) $('ticket-preview-wrap').classList.remove('expanded');
  if (width !== ticketPanelWidth) {
    ticketPanelWidth = width;
    pedirPanel('otro', width);
  }
}
let ticketCarrier = 'Shalom';
let olvaMode = 'domicilio'; // Olva: 'domicilio' (a la casa) o 'agencia' (el cliente recoge en una agencia Olva)
let ticketProfiles = [];
// Olva: campos que se usan en cada tipo de envío (los demás se ocultan y no se imprimen).
const OLVA_AGENCIA_HIDDEN = ['destination', 'district', 'reference', 'reference2', 'note'];

function ticketData() {
  const data = { carrier: ticketCarrier === 'Otra' ? $('ticket-carrierName').value.trim() : ticketCarrier };
  for (const field of TICKET_FIELDS) data[field] = $(`ticket-${field}`).value;
  for (const field of Object.keys(TICKET_SENDER_FIELDS)) data[field] = $(`ticket-${field}`).value;
  if (ticketCarrier === 'Olva') {
    data.olvaMode = olvaMode;
    // Lo escrito en los campos ocultos se guarda en el formulario (por si se cambia de tipo), pero no se imprime.
    if (olvaMode === 'agencia') for (const f of OLVA_AGENCIA_HIDDEN) data[f] = '';
    else data.agent = '';
  }
  // Segundo destinatario: solo con otras empresas de envío (Marvisur, Flores…), que lo aceptan.
  if (ticketCarrier !== 'Otra') { data.name2 = ''; data.dni2 = ''; data.phone2 = ''; }
  return data;
}


// Shalom: al poner el destino de la ficha ("Piura / Piura / Piura / Av. Grau"), la dirección de esa agencia se
// llena sola desde la lista oficial (si está vacía o la había puesto la app). Solo con Shalom.
let dirAgenciaAuto = '';
async function completarDireccionShalom() {
  if (ticketCarrier !== 'Shalom') return;
  const destino = $('ticket-destination').value.trim();
  const actual = $('ticket-address').value.trim();
  if (!destino || (actual && actual !== dirAgenciaAuto)) return;
  const a = await api.agenciaPorDestino(destino).catch(() => null);
  if (!a || ticketCarrier !== 'Shalom' || $('ticket-destination').value.trim() !== destino) return;
  if ($('ticket-address').value.trim() && $('ticket-address').value.trim() !== dirAgenciaAuto) return;
  $('ticket-address').value = a.direccion;
  dirAgenciaAuto = a.direccion;
  $('ticket-address').classList.add('auto');
  updateTicketPreview();
}
// ---------- Boleta o factura (solo en esta PC): panel al costado del chat ----------
// Lo escrito queda guardado (borrador) aunque se cierre el panel; se borra al emitir o con "Limpiar".
let bolOpen = false;
let bolPayAt = 0;
let bolMonto = 0;
let bolTipo = 'boleta';
let bolConfig = null; // { cuentas:[{id,nombre,vendedor}], activa }
const BOL_KEY = 'bol-borrador';
function bolGuardar() {
  const b = { tipo: bolTipo, coti: $('bol-coti').value, doc: $('bol-doc').value, nombre: $('bol-nombre').value, prod: $('bol-prod').value, cuenta: $('bol-cuenta').value, op: $('bol-op').value, payAt: bolPayAt, monto: bolMonto, info: $('bol-info').textContent, at: Date.now() };
  try { localStorage.setItem(BOL_KEY, JSON.stringify(b)); } catch { /* sin almacenamiento */ }
}
function bolBorrador() {
  try {
    const b = JSON.parse(localStorage.getItem(BOL_KEY) || 'null');
    return b && Date.now() - b.at < 3 * 86400000 ? b : null; // se olvida a los 3 días
  } catch { return null; }
}
function bolLimpiar() {
  try { localStorage.removeItem(BOL_KEY); } catch { /* nada */ }
  bolPayAt = 0; bolMonto = 0;
  ponerTipoBol('boleta');
  for (const id of ['bol-doc', 'bol-nombre', 'bol-prod', 'bol-op', 'bol-coti']) $(id).value = '';
  $('bol-cuenta').value = 'YAPE';
  $('bol-info').textContent = 'Rapifac pone el precio de tu inventario y descuenta el stock.';
  $('bol-estado').textContent = '';
}
// Cómo pagó → cuenta de Rapifac: Yape → YAPE; Plin (BBVA, Interbank, Scotiabank) → PLIN; banco → TRANSFERENCIA.
const cuentaDePago = (app) => (/yape/i.test(app) ? 'YAPE' : /plin|bbva|interbank|scotia/i.test(app) ? 'PLIN' : 'TRANSFERENCIA');
function ponerTipoBol(t) {
  bolTipo = t === 'factura' ? 'factura' : 'boleta';
  for (const b of document.querySelectorAll('#bol-tipo button')) b.classList.toggle('on', b.dataset.t === bolTipo);
  $('bol-doc-lab').textContent = bolTipo === 'factura' ? 'RUC del cliente (vacío si viene en la cotización)' : 'DNI del cliente (vacío = el de la cotización o Clientes varios)';
  $('bol-doc').placeholder = bolTipo === 'factura' ? 'RUC (11)' : 'DNI (8) o RUC (11)';
}
for (const b of document.querySelectorAll('#bol-tipo button')) b.addEventListener('click', () => { ponerTipoBol(b.dataset.t); bolGuardar(); });
for (const id of ['bol-doc', 'bol-prod', 'bol-op', 'bol-cuenta', 'bol-coti']) $(id).addEventListener('input', bolGuardar);
$('bol-coti-chat').addEventListener('click', () => { $('bol-coti').value = $('bol-coti-chat').dataset.coti; bolGuardar(); });
function pintarCuentasFact() {
  const sel = $('bol-fact');
  const ops = (bolConfig ? bolConfig.cuentas : []).map((c) => new Option(`${c.nombre} · ${c.vendedor} · ${c.formato || 'A4'}`, c.id));
  ops.push(new Option('✏️ Editar esta cuenta…', '__editar'), new Option('＋ Agregar cuenta de facturación…', '__nueva'));
  sel.replaceChildren(...ops);
  if (bolConfig) sel.value = bolConfig.activa;
}
function editarCuentaFact(nueva) {
  const c = nueva ? null : bolConfig.cuentas.find((x) => x.id === bolConfig.activa);
  $('bol-edit').hidden = false;
  $('bol-edit').dataset.id = c ? c.id : '';
  $('bol-edit-nombre').value = c ? c.nombre : '';
  $('bol-edit-vendedor').value = c ? c.vendedor : 'VENTA ONLINE';
  $('bol-edit-formato').value = c && c.formato === 'Ticket' ? 'Ticket' : 'A4';
  $('bol-edit-quitar').hidden = !c || c.id === 'principal';
  $('bol-edit-nombre').focus();
}
$('bol-fact').addEventListener('change', async () => {
  const v = $('bol-fact').value;
  if (v === '__editar' || v === '__nueva') { pintarCuentasFact(); editarCuentaFact(v === '__nueva'); return; }
  bolConfig = await api.rfCuentas({ op: 'activa', id: v });
  pintarCuentasFact();
});
async function guardarCuentaFact(op) {
  const id = $('bol-edit').dataset.id;
  bolConfig = await api.rfCuentas(op === 'quitar' ? { op, id } : { op: 'guardar', cuenta: { id, nombre: $('bol-edit-nombre').value, vendedor: $('bol-edit-vendedor').value, formato: $('bol-edit-formato').value } });
  $('bol-edit').hidden = true;
  pintarCuentasFact();
}
$('bol-edit-ok').addEventListener('click', () => guardarCuentaFact('guardar'));
$('bol-edit-quitar').addEventListener('click', () => guardarCuentaFact('quitar'));
$('bol-edit-cancelar').addEventListener('click', () => { $('bol-edit').hidden = true; });
async function openBoleta(payAt = 0) {
  if (state.locked || passwordMode) return;
  if (drawerOpen) closeDrawer();
  const d = await api.rfDatos(payAt).catch(() => null);
  if (!d) return;
  closeTicketPanel();
  closeSalePanel();
  bolConfig = d.config;
  pintarCuentasFact();
  const b = bolBorrador();
  if (b) {
    ponerTipoBol(b.tipo);
    $('bol-coti').value = b.coti || '';
    $('bol-doc').value = b.doc || ''; $('bol-nombre').value = b.nombre || ''; $('bol-prod').value = b.prod || '';
    $('bol-cuenta').value = b.cuenta || ''; $('bol-op').value = b.op || '';
    bolPayAt = b.payAt || 0; bolMonto = b.monto || 0;
    $('bol-info').textContent = b.info || '';
  } else if (!bolOpen) bolLimpiar();
  // Desde un pago: se ponen los datos del pago (y del cliente si se imprimió su ticket); los productos escritos se quedan.
  if (d.pago && d.pago.at !== bolPayAt) {
    bolPayAt = d.pago.at;
    bolMonto = d.pago.amount;
    if (d.doc || !b) { ponerTipoBol(d.doc && d.doc.length === 11 ? 'factura' : 'boleta'); $('bol-doc').value = d.doc || ''; $('bol-nombre').value = d.nombre || ''; }
    $('bol-cuenta').value = cuentaDePago(d.pago.app);
    $('bol-op').value = d.pago.operation || '';
    $('bol-info').textContent = `Pago de ${d.pago.name} · S/ ${Number(d.pago.amount).toFixed(2)}${d.pago.chat ? ` · chat ${d.pago.chat}` : ''}. Rapifac pone el precio de tu inventario; te aviso si el total no coincide.`;
    bolGuardar();
  }
  // La última cotización enviada en el chat abierto (el cliente paga la última).
  $('bol-coti-chat').hidden = !d.coti || $('bol-coti').value.toUpperCase() === d.coti;
  if (d.coti) { $('bol-coti-chat').dataset.coti = d.coti; $('bol-coti-chat').textContent = `Usar ${d.coti} (la última del chat)`; }
  if (!$('bol-info').textContent) $('bol-info').textContent = 'Rapifac pone el precio de tu inventario y descuenta el stock.';
  $('bol-panel').hidden = false;
  if (!bolOpen) pedirPanel('otro', PANEL_WIDTH);
  bolOpen = true;
  setTimeout(() => $('bol-prod').focus(), 50);
}
function closeBoleta() {
  if (!bolOpen) return;
  bolGuardar();
  bolOpen = false;
  $('bol-edit').hidden = true;
  $('bol-panel').hidden = true;
  pedirPanel('otro', 0);
}
$('bol-btn').addEventListener('click', () => (bolOpen ? closeBoleta() : openBoleta(0)));
$('bol-close').addEventListener('click', closeBoleta);
$('bol-panel').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBoleta(); });
$('bol-limpiar').addEventListener('click', () => { bolLimpiar(); $('bol-prod').focus(); });
$('bol-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const doc = $('bol-doc').value.replace(/\D/g, '');
  if (!$('bol-prod').value.trim() && !$('bol-coti').value.trim()) { $('bol-estado').textContent = '⚠ Escribe el N° de cotización o al menos un producto (como lo buscas en Rapifac).'; $('bol-coti').focus(); return; }
  const sinOp = /^(YAPE|PLIN|TRANSFERENCIA)$/.test($('bol-cuenta').value) && !$('bol-op').value.trim();
  bolGuardar();
  $('bol-go').disabled = true;
  const r = await api.rfLlenar({ tipo: bolTipo, doc, nombre: $('bol-nombre').value, productos: $('bol-prod').value, cotizacion: $('bol-coti').value, cuenta: $('bol-cuenta').value, op: $('bol-op').value, monto: bolMonto, payAt: bolPayAt, cuentaFact: bolConfig ? bolConfig.activa : '' }).catch(() => null);
  $('bol-go').disabled = false;
  $('bol-estado').textContent = r && r.ok
    ? `⏳ Llenando en Rapifac… revisa la ventana y presiona Emitir.${sinOp ? ' ⚠ Falta el N° de operación: escríbelo aquí o en Rapifac.' : ''}`
    : `⚠ ${(r && r.error) || 'No se pudo abrir Rapifac.'}`;
});
api.onBoleta(() => openBoleta(0));
api.onRfEstado((d) => {
  if (!d || !d.texto) return;
  $('bol-estado').textContent = d.texto;
});
api.onRfEmitida((d) => {
  bolLimpiar();
  $('bol-estado').textContent = `✅ ${d && d.doc ? d.doc : 'Comprobante'} emitido. Listo para el siguiente.`;
});

// Olva "recojo en agencia": elegir la agencia (tienda o agente) de la lista oficial y poner su dirección.
let dirOlvaAuto = '';
function ponerAgenciaOlva(a) {
  olvaMode = 'agencia';
  setTicketCarrier('Olva');
  $('ticket-agent').value = a.nombre;
  const dir = `${a.direccion}${a.dist ? ` - ${a.dist}` : ''}${a.tipo === 'Agente' ? ' (agente Olva)' : ''}`;
  $('ticket-address').value = dir;
  dirOlvaAuto = dir;
  for (const id of ['ticket-agent', 'ticket-address']) $(id).classList.add('auto');
  updateTicketPreview();
}
$('ticket-olva-ag').addEventListener('click', () => {
  // Busca por el destino del cliente (el distrito, lo último que se escribió); si no hay, por la agencia escrita.
  const dest = $('ticket-destination').value.split(/[\/,\-]/).map((x) => x.trim()).filter((x) => x.length >= 3);
  openAgencias(dest.length ? dest[dest.length - 1] : $('ticket-agent').value.trim().split(' - ')[0], '', false, 'Olva');
});
let olvaTecleo = 0;
$('ticket-agent').addEventListener('input', () => {
  if (ticketCarrier !== 'Olva' || olvaMode !== 'agencia') return;
  clearTimeout(olvaTecleo);
  olvaTecleo = setTimeout(async () => {
    const actual = $('ticket-address').value.trim();
    if (actual && actual !== dirOlvaAuto) return; // la dirección la escribiste tú
    const a = await api.olvaPorNombre($('ticket-agent').value).catch(() => null);
    if (!a || ticketCarrier !== 'Olva') return;
    const dir = `${a.direccion}${a.dist ? ` - ${a.dist}` : ''}${a.tipo === 'Agente' ? ' (agente Olva)' : ''}`;
    $('ticket-address').value = dir;
    dirOlvaAuto = dir;
    $('ticket-address').classList.add('auto');
    updateTicketPreview();
  }, 400);
});

// Agencias Shalom que se le mandaron a este cliente (desde la ventana de agencias): si fue una sola, se pone
// sola en el ticket; si fueron varias, se elige con un clic la que el cliente confirmó.
let ticketEnviadas = [];
function ponerAgenciaEnviada(a) {
  const ubic = String(a.ubicacion || '').trim();
  $('ticket-destination').value = ubic || a.nombre;
  $('ticket-address').value = a.direccion;
  dirAgenciaAuto = a.direccion;
  for (const id of ['ticket-destination', 'ticket-address']) $(id).classList.add('auto');
  for (const b of document.querySelectorAll('#ticket-enviadas-list button')) b.classList.toggle('on', b.dataset.k === a.nombre);
  updateTicketPreview();
}
function pintarEnviadas() {
  const ver = ticketCarrier === 'Shalom' && ticketEnviadas.length > 1;
  $('ticket-enviadas').hidden = !ver;
  if (!ver) return;
  const actual = $('ticket-destination').value.trim().toLowerCase();
  $('ticket-enviadas-list').replaceChildren(...ticketEnviadas.map((a) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: a.nombre, title: `${a.ubicacion || ''}\n${a.direccion}` });
    b.dataset.k = a.nombre;
    b.classList.toggle('on', !!actual && [a.ubicacion, a.nombre].some((x) => String(x || '').trim().toLowerCase() === actual));
    b.addEventListener('click', () => ponerAgenciaEnviada(a));
    return b;
  }));
}
async function cargarEnviadas(accountId, prefill) {
  ticketEnviadas = [];
  $('ticket-enviadas').hidden = true;
  const r = await api.agenciasEnviadas(accountId).catch(() => null);
  if (!r || !r.lista || !r.lista.length || !ticketPanelOpen) return;
  ticketEnviadas = r.lista;
  // Una sola agencia enviada y el ticket sin destino ni dirección: se pone sola.
  if (ticketEnviadas.length === 1 && ticketCarrier === 'Shalom' && !prefill.destination && !prefill.address && !$('ticket-destination').value.trim()) {
    ponerAgenciaEnviada(ticketEnviadas[0]);
  }
  pintarEnviadas();
}

let destinoTecleo = 0;
$('ticket-destination').addEventListener('input', () => {
  clearTimeout(destinoTecleo);
  destinoTecleo = setTimeout(completarDireccionShalom, 400);
});

function fillSenderFields() {
  const profile = ticketProfiles.find((p) => p.id === $('ticket-profileId').value) || ticketProfiles[0] || {};
  for (const [field, key] of Object.entries(TICKET_SENDER_FIELDS)) $(`ticket-${field}`).value = profile[key] || '';
}

function updateTicketPreview() {
  const data = ticketData();
  const profile = ticketProfiles.find((p) => p.id === data.profileId) || ticketProfiles[0] || {};
  const root = window.renderTicket($('ticket-preview'), data, profile);
  $('ticket-fit').hidden = !root.dataset.fit;
}

// Shalom solo usa Destino ("Lima / Cañete / Mala / Mala") y Dirección (la de la agencia, con su referencia), como
// en sus tickets: los demás campos de destino se ocultan y quedan vacíos. Lo que tenían se pasa a esos dos campos.
const SHALOM_HIDDEN = ['agent', 'district', 'reference', 'reference2', 'note'];

function shapeForShalom() {
  const val = (id) => $(`ticket-${id}`).value.trim();
  const agent = val('agent');
  if (agent && !val('destination')) $('ticket-destination').value = agent;
  else if (agent && !val('address')) $('ticket-address').value = agent;
  const extras = [val('district'), val('reference') && `Referencia: ${val('reference')}`, val('reference2'), val('note')].filter(Boolean);
  if (extras.length) $('ticket-address').value = [val('address'), ...extras].filter(Boolean).join(' . ').slice(0, 220);
  for (const id of SHALOM_HIDDEN) $(`ticket-${id}`).value = '';
}

for (const b of document.querySelectorAll('#ticket-carrier-quick button')) {
  b.addEventListener('click', () => {
    $('ticket-carrierName').value = b.dataset.name;
    updateTicketPreview();
  });
}

function setTicketCarrier(carrier) {
  ticketCarrier = ['Shalom', 'Olva', 'Otra'].includes(carrier) ? carrier : 'Shalom';
  for (const btn of document.querySelectorAll('#ticket-carrier button')) btn.classList.toggle('on', btn.dataset.carrier === ticketCarrier);
  $('ticket-carrierName-label').hidden = ticketCarrier !== 'Otra';
  $('ticket-carrier-quick').hidden = ticketCarrier !== 'Otra';
  $('ticket-dest2').hidden = ticketCarrier !== 'Otra';
  const shalom = ticketCarrier === 'Shalom';
  const olva = ticketCarrier === 'Olva';
  if (shalom) { shapeForShalom(); setTimeout(completarDireccionShalom, 0); }
  $('ticket-shalompro').hidden = !shalom;
  pintarEnviadas();
  $('ticket-olvaMode').hidden = !olva;
  for (const btn of document.querySelectorAll('#ticket-olvaMode button')) btn.classList.toggle('on', btn.dataset.mode === olvaMode);
  const olvaAgencia = olva && olvaMode === 'agencia';
  for (const id of SHALOM_HIDDEN) $(`ticket-${id}`).closest('label').hidden = shalom;
  if (olva) {
    $('ticket-agent').closest('label').hidden = !olvaAgencia;
    $('ticket-olva-ag').hidden = !olvaAgencia;
    for (const id of OLVA_AGENCIA_HIDDEN) $(`ticket-${id}`).closest('label').hidden = olvaAgencia;
  } else $('ticket-destination').closest('label').hidden = false;
  $('ticket-agent').closest('label').firstChild.textContent = olva ? 'Nombre de la agencia Olva ' : shalom ? 'Nombre de la agencia (Shalom) ' : 'Nombre de la agencia ';
  $('ticket-address').closest('label').firstChild.textContent = shalom ? 'Dirección de la agencia (con su referencia) '
    : olvaAgencia ? 'Dirección de la agencia Olva ' : olva ? 'Dirección de la casa ' : 'Dirección (de la agencia o de la casa) ';
  $('ticket-destination').closest('label').firstChild.textContent = shalom ? 'Destino ' : 'Destino (opcional) ';
  $('ticket-destination').placeholder = shalom ? 'Lima / Cañete / Mala / Mala' : 'LIMA / LIMA / SANTIAGO DE SURCO';
  updateTicketPreview();
  if (ticketCarrier === 'Otra' && ticketPanelOpen) $('ticket-carrierName').focus();
}

// Texto con los títulos en negrita de WhatsApp (*así*), para que el cliente confirme sus datos.
function ticketSummary() {
  const data = ticketData();
  const lines = ['*DATOS DE ENVÍO* 📦'];
  const add = (label, value) => {
    if (String(value || '').trim()) lines.push(`*${label}:* ${String(value).trim()}`);
  };
  add('Empresa de envío', data.olvaMode ? `${data.carrier} (${data.olvaMode === 'agencia' ? 'recojo en agencia' : 'envío a domicilio'})` : data.carrier);
  add('Destinatario', data.name);
  add('DNI', data.dni);
  add('Celular', data.phone);
  add('Segundo destinatario (puede recoger)', data.name2);
  add('DNI del segundo destinatario', data.dni2);
  add('Celular del segundo destinatario', data.phone2);
  add('Destino', data.destination);
  add('Agencia', data.agent);
  add(data.agent ? 'Dirección de la agencia' : 'Dirección', data.address);
  add('Distrito', data.district);
  add(data.reference2 ? 'Referencia 1' : 'Referencia', data.reference);
  add('Referencia 2', data.reference2);
  add('Nota', data.note);
  lines.push('', '¿Tus datos están correctos? ✅ Confírmanos para enviar tu pedido.');
  return lines.join('\n');
}

// Lista de impresoras: la ticketera elegida queda guardada para imprimir directo la próxima vez.
async function loadTicketPrinters() {
  const { printers, selected } = await api.ticketPrinters();
  const current = selected !== null ? selected : (printers.find((p) => p.isDefault) || {}).name || '';
  const options = printers.map((p) => new Option(`${p.label}${p.isDefault ? ' (predeterminada)' : ''}`, p.name, false, p.name === current));
  options.push(new Option('Elegir cada vez (mostrar el diálogo de Windows)', '', false, current === ''));
  $('ticket-printer').replaceChildren(...options);
}

const NEW_PROFILE = '__nuevo';
let profileBeforeNew = '';
let selectNewestProfile = false;

async function loadTicketProfiles(selected) {
  ticketProfiles = await api.ticketProfiles();
  let current = selected || $('ticket-profileId').value || (await api.lastTicketProfile());
  if (selectNewestProfile && ticketProfiles.length) current = ticketProfiles[ticketProfiles.length - 1].id;
  selectNewestProfile = false;
  $('ticket-profileId').replaceChildren(
    ...(ticketProfiles.length ? [] : [new Option('— Agrega tu empresa —', '', true, true)]),
    ...ticketProfiles.map((p) => new Option(p.name, p.id, false, p.id === current)),
    new Option('+ Agregar empresa…', NEW_PROFILE),
  );
  profileBeforeNew = $('ticket-profileId').value;
}

// Ticket abierto para corregir uno de "Impresiones de hoy": al imprimir, reemplaza a ese en el historial.
let editingPrint = null; // { id, at } o null

async function openTicketPanel({ accountId = null, channel = 'WhatsApp', prefill = {}, missing = [], editPrint = null } = {}) {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  closeSalePanel();
  closeBoleta();
  editingPrint = editPrint;
  await Promise.all([loadTicketProfiles(prefill.profileId || undefined), loadTicketPrinters()]);
  fillSenderFields();
  for (const field of TICKET_FIELDS.filter((f) => f !== 'profileId')) {
    const el = $(`ticket-${field}`);
    el.value = prefill[field] || '';
    el.classList.toggle('auto', Boolean(prefill[field]) && !editPrint);
  }
  // Al corregir un ticket ya impreso se respetan también los datos del remitente que tenía.
  if (editPrint) for (const field of Object.keys(TICKET_SENDER_FIELDS)) if (typeof prefill[field] === 'string') $(`ticket-${field}`).value = prefill[field];
  $('ticket-channel').value = channel;
  const detected = Object.keys(prefill).filter((k) => TICKET_LABELS[k] && prefill[k]).map((k) => TICKET_LABELS[k]);
  $('ticket-detected').hidden = !detected.length && !missing.length && !editPrint;
  $('ticket-detected').textContent = editPrint
    ? `✏️ Corrigiendo el ticket de las ${hhmm(editPrint.at)}: al imprimir (o guardar PDF) reemplaza al anterior en "Impresiones de hoy".`
    : `Detectado en el mensaje: ${detected.join(', ')}. Revisa que esté bien.`
      + (missing.length ? ` ⚠ Falta: ${missing.join(', ')}.` : '');
  $('ticket-detected').classList.toggle('has-missing', missing.length > 0);
  $('ticket-error').textContent = '';
  // Olva: recojo en agencia si así se imprimió o si el cliente mandó el nombre de una agencia.
  olvaMode = prefill.olvaMode === 'agencia' || (!prefill.olvaMode && prefill.agent && !prefill.district && !prefill.reference) ? 'agencia' : 'domicilio';
  if (prefill.carrier && !['Shalom', 'Olva'].includes(prefill.carrier)) {
    $('ticket-carrierName').value = prefill.carrier;
    setTicketCarrier('Otra');
  } else {
    setTicketCarrier(prefill.carrier || ticketCarrier);
  }
  $('ticket-panel').hidden = false;
  $('ticket-pro-state').hidden = true;
  $('ticket-preview-wrap').classList.remove('expanded');
  dirAgenciaAuto = '';
  completarDireccionShalom();
  if (!editPrint) cargarEnviadas(accountId, prefill); else { ticketEnviadas = []; $('ticket-enviadas').hidden = true; }
  ticketPanelOpen = true;
  layoutTicketPanel();
  $(['ticket-name', 'ticket-phone', 'ticket-destination'].find((id) => !$(id).value) || 'ticket-orderNumber').focus();
  $('ticket-dni-hint').textContent = '';
  $('ticket-dni2-hint').textContent = '';
  // Segundo destinatario plegado; se abre solo si ya trae datos.
  $('ticket-dest2').open = Boolean($('ticket-name2').value || $('ticket-dni2').value || $('ticket-phone2').value);
  dniBuscado = '';
  dniBuscados[''] = ''; dniBuscados[2] = '';
  buscarNombreDelDni();
  // Primera vez (PC nueva): todavía no hay remitente; se pide agregar los datos de la empresa.
  if (!ticketProfiles.length) {
    await openProfiles({ addNew: true });
    $('prof-error').textContent = 'Primero agrega los datos de tu empresa (remitente): nombre, logo, QR y dirección. Se guardan para todos tus tickets.';
  }
}

function closeTicketPanel() {
  if (!ticketPanelOpen) return;
  ticketPanelOpen = false;
  ticketPanelWidth = 0;
  $('ticket-panel').hidden = true;
  pedirPanel('otro', 0);
}

async function submitTicket(pdf) {
  const form = $('ticket-form');
  await withBusy(form, async () => {
    $('ticket-error').textContent = '';
    if (!ticketProfiles.length) {
      $('ticket-error').textContent = 'Agrega primero tu empresa (remitente) en "+ Agregar empresa…".';
      return;
    }
    const result = await api.printTicket(ticketData(), { pdf, printer: $('ticket-printer').value, editId: editingPrint ? editingPrint.id : '' });
    if (result.ok) closeTicketPanel();
    else if (!result.canceled) $('ticket-error').textContent = result.error || 'No se pudo imprimir.';
  });
}

for (const btn of document.querySelectorAll('#ticket-carrier button')) {
  btn.addEventListener('click', () => setTicketCarrier(btn.dataset.carrier));
}
for (const btn of document.querySelectorAll('#ticket-olvaMode button')) {
  btn.addEventListener('click', () => { olvaMode = btn.dataset.mode; setTicketCarrier('Olva'); });
}
$('ticket-form').addEventListener('input', (e) => {
  e.target.classList.remove('auto');
  updateTicketPreview();
});
$('ticket-form').addEventListener('change', (e) => {
  if (e.target.id === 'ticket-profileId' && e.target.value === NEW_PROFILE) {
    // "+ Agregar empresa…": se abre la ventana de remitentes con una fila nueva.
    e.target.value = profileBeforeNew;
    openProfiles({ addNew: true });
    return;
  }
  if (e.target.id === 'ticket-profileId') {
    profileBeforeNew = e.target.value;
    fillSenderFields();
  }
  updateTicketPreview();
});
$('ticket-form').addEventListener('submit', (e) => {
  e.preventDefault();
  submitTicket(false);
});
$('ticket-pdf').addEventListener('click', () => submitTicket(true));

// 📦 Registrar en Shalom Pro: se abre la pestaña de Shalom Pro y se llenan los campos vacíos del registro con este
// ticket. El tamaño del paquete y el botón Registrar los eliges tú. Después llega el aviso con la orden y la clave.
$('ticket-shalompro').addEventListener('click', async () => {
  const d = ticketData();
  const estado = $('ticket-pro-state');
  estado.hidden = false;
  estado.textContent = '⏳ Abriendo Shalom Pro y llenando…';
  $('ticket-shalompro').disabled = true;
  const r = await api.shalomProLlenar(d).catch(() => null);
  $('ticket-shalompro').disabled = false;
  estado.textContent = r && r.ok
    ? 'Shalom Pro abierto. Elige el tamaño del paquete y presiona Continuar: yo pongo origen Mala, destino y DNI. La declaración, la clave de 4 dígitos y Registrar los haces tú.'
    : (r && r.error) || 'No se pudo abrir Shalom Pro.';
});
api.onShalomProEstado((d) => {
  if (!ticketPanelOpen || !d) return;
  $('ticket-pro-state').hidden = false;
  $('ticket-pro-state').textContent = (d.llenados.length ? `✓ Puse: ${[...new Set(d.llenados)].join(', ')}.` : '')
    + (d.faltan.length ? ` Falta: ${d.faltan.join(', ')}.` : '');
});
api.onShalomProOrden((d) => {
  if (!ticketPanelOpen || !d || !d.orden) return;
  if (!$('ticket-orderNumber').value.trim()) { $('ticket-orderNumber').value = d.orden; updateTicketPreview(); }
  $('ticket-pro-state').hidden = false;
  $('ticket-pro-state').textContent = `✓ Registrado en Shalom Pro: orden ${d.orden}${d.clave ? ` · clave ${d.clave}` : ''}. El mensaje para el cliente está copiado (o haz clic en el aviso para pegarlo en su chat).`;
});
$('ticket-to-chat').addEventListener('click', async () => {
  const result = await api.ticketToChat(ticketSummary());
  $('ticket-to-chat').textContent = result.ok ? '✓ Datos pegados en el chat: revisa y presiona Enter' : '✓ Datos copiados: pégalos en el chat con Ctrl+V';
  setTimeout(() => { $('ticket-to-chat').textContent = '📋 Enviar datos al cliente para confirmar'; }, 4000);
});
$('ticket-close').addEventListener('click', closeTicketPanel);
$('ticket-preview-wrap').addEventListener('click', () => {
  if ($('ticket-panel').classList.contains('compact')) $('ticket-preview-wrap').classList.toggle('expanded');
});
window.addEventListener('resize', () => {
  if (ticketPanelOpen) layoutTicketPanel();
});
$('ticket-panel').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeTicketPanel();
});

// ---------- Remitentes de los tickets ----------

let profilesOpen = false;
const PROFILE_FIELDS = [
  ['name', 'Nombre del remitente (para elegirlo)'], ['slogan', 'Lema bajo el logo (opcional)'],
  ['origin', 'Origen'],
  ['sender', 'Remitente (texto del recuadro)'], ['phone', 'Teléfono'],
  ['address', 'Dirección', 'full'], ['email', 'Correo'], ['website', 'Tienda online'],
  ['note', 'Texto "Importante"', 'full', 'textarea'],
];

// Letras recomendadas por dato, para que cada uno quepa en su línea del ticket de 72 mm.
// Pasarse no rompe nada (el ticket se ajusta solo), pero el texto se parte en más líneas o la letra se achica.
const PROFILE_LIMITS = {
  name: 25, slogan: 32, origin: 20, sender: 40, phone: 15, address: 45, email: 35, website: 28, note: 900,
};

// Ticket de ejemplo con muchos datos (envío Olva a domicilio), para revisar si una empresa cabe en 297 mm.
const SAMPLE_TICKET = {
  carrier: 'Olva', channel: 'WhatsApp', name: 'María Fernanda Quispe Huamán', dni: '45678912', phone: '987654321',
  destination: 'Lima / Lima / San Juan de Lurigancho', address: 'Av. Próceres de la Independencia 1234, Dpto. 301',
  district: 'San Juan de Lurigancho', reference: 'Frente al parque central', reference2: 'Puerta verde, 2.º piso',
  note: 'Llamar antes de llegar', orderNumber: '123456789012',
};

// Dibuja un ticket de prueba con los datos que se están escribiendo y avisa si cabe en 72 × 297 mm.
async function checkProfileFit(row) {
  if (!row.isConnected) return;
  const profile = {};
  for (const input of row.querySelectorAll('input[data-key], textarea[data-key], select[data-key]')) {
    profile[input.dataset.key] = input.type === 'checkbox' ? input.checked : input.value;
  }
  for (const box of row.querySelectorAll('.prof-image')) {
    const img = box.querySelector('img');
    profile[`${box.dataset.key}Url`] = !img.hidden && img.src ? img.src : '';
  }
  const preview = row.querySelector('.prof-preview');
  const status = row.querySelector('.prof-check-fit span');
  // Se mide en una copia invisible (la vista previa puede estar oculta), ya con el logo cargado.
  const probe = document.createElement('div');
  probe.className = 'prof-probe';
  document.body.append(probe);
  const copy = window.renderTicket(probe, SAMPLE_TICKET, profile);
  await Promise.all([...copy.querySelectorAll('img')].map((img) => img.decode().catch(() => {})));
  window.fitTicket(copy);
  const usage = window.ticketUsage(copy);
  const fit = copy.dataset.fit;
  probe.remove();
  if (!preview.hidden) window.renderTicket(preview, SAMPLE_TICKET, profile);
  if (!usage) return;
  status.className = fit ? 'warn' : 'ok';
  status.textContent = fit
    ? '⚠ Con un pedido largo no cabe en 297 mm: la app achicará la letra. Acorta el texto "Importante" o la dirección.'
    : `✓ Cabe bien en 72 × 297 mm: el ticket de prueba usa ${usage.usedMm} mm y sobran ${usage.freeMm} mm.`;
}

// Avisos del logo según la imagen ya recortada.
function logoWarning(width, height) {
  if (!width || !height) return '';
  const ratio = width / height;
  if (width < 500 && height < 300) return '⚠ Imagen chica: puede salir borrosa. Usa una de al menos 1260 × 390 px.';
  if (ratio < 0.8) return '⚠ Logo vertical: saldrá angosto. Mejor un logo horizontal (más ancho que alto).';
  if (ratio > 6) return '⚠ Logo muy alargado: saldrá bajito. Lo ideal es unas 3 veces más ancho que alto.';
  return '';
}

function profileImage(row, key, label, profile) {
  const box = document.createElement('div');
  box.className = 'prof-image';
  box.dataset.key = key;
  box.dataset.name = profile[key] || '';
  const img = document.createElement('img');
  img.alt = '';
  img.hidden = !profile[`${key}Url`];
  if (profile[`${key}Url`]) img.src = profile[`${key}Url`];
  const pick = document.createElement('button');
  pick.type = 'button';
  pick.textContent = profile[key] ? `Cambiar ${label}` : `Elegir ${label}`;
  pick.addEventListener('click', async () => {
    const chosen = await api.pickTicketImage(key);
    if (!chosen) return;
    box.dataset.name = chosen.name;
    img.src = chosen.url;
    img.hidden = false;
    pick.textContent = `Cambiar ${label}`;
    if (key === 'logo') warn.textContent = logoWarning(chosen.width, chosen.height);
    if (key === 'qr') warn.textContent = Math.abs(chosen.width - chosen.height) > chosen.width * 0.15
      ? '⚠ El QR debe ser cuadrado: recórtalo para que no salga deformado.' : '';
    row.dispatchEvent(new Event('input'));
  });
  const warn = document.createElement('span');
  warn.className = 'prof-warn';
  box.append(`${label}:`, img, pick, warn);
  return box;
}

function profileRow(profile = { note: '' }) {
  const row = document.createElement('div');
  row.className = 'prof-row';
  row.dataset.id = profile.id || '';
  for (const [key, label, wide, kind] of PROFILE_FIELDS) {
    const wrap = document.createElement('label');
    if (wide) wrap.className = 'full';
    const input = document.createElement(kind || 'input');
    input.dataset.key = key;
    input.value = profile[key] || '';
    const limit = PROFILE_LIMITS[key];
    const count = document.createElement('span');
    count.className = 'prof-count';
    const updateCount = () => {
      const n = input.value.length;
      count.textContent = `${n} / ${limit} letras${n > limit ? ' · muy largo, acórtalo' : ''}`;
      count.classList.toggle('over', n > limit);
    };
    input.addEventListener('input', updateCount);
    updateCount();
    wrap.append(label, input, count);
    row.append(wrap);
  }
  const size = document.createElement('label');
  const sizeSelect = document.createElement('select');
  sizeSelect.dataset.key = 'textSize';
  sizeSelect.append(new Option('Normal', 'normal'), new Option('Más pequeña', 'small'));
  sizeSelect.value = profile.textSize === 'small' ? 'small' : 'normal';
  size.append('Tamaño de letra del ticket', sizeSelect);
  const webQr = document.createElement('label');
  webQr.className = 'prof-check';
  const webQrInput = document.createElement('input');
  webQrInput.type = 'checkbox';
  webQrInput.dataset.key = 'webQr';
  webQrInput.checked = profile.webQr !== false;
  webQr.append(webQrInput, ' Imprimir también el QR de la tienda online (se crea solo con la dirección web)');
  const code = document.createElement('label');
  const codeSelect = document.createElement('select');
  codeSelect.dataset.key = 'orderCode';
  codeSelect.append(new Option('Código de barras', 'barcode'), new Option('Código QR (al escanearlo con el celular se ven los datos)', 'qr'), new Option('Los dos', 'both'));
  codeSelect.value = ['qr', 'both'].includes(profile.orderCode) ? profile.orderCode : 'barcode';
  code.append('Código del N° de pedido', codeSelect);
  row.append(size, code, webQr);
  const images = document.createElement('div');
  images.className = 'prof-images';
  images.append(profileImage(row, 'logo', 'logo', profile), profileImage(row, 'qr', 'QR', profile));
  const check = document.createElement('div');
  check.className = 'prof-check-fit';
  const status = document.createElement('span');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Ver ticket de prueba';
  const preview = document.createElement('div');
  preview.className = 'prof-preview';
  preview.hidden = true;
  toggle.addEventListener('click', () => {
    preview.hidden = !preview.hidden;
    toggle.textContent = preview.hidden ? 'Ver ticket de prueba' : 'Ocultar ticket de prueba';
    checkProfileFit(row);
  });
  check.append(status, toggle);
  let timer = 0;
  row.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => checkProfileFit(row), 250);
  });
  row.addEventListener('change', () => checkProfileFit(row));
  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'prof-del';
  del.textContent = 'Eliminar remitente';
  del.addEventListener('click', () => row.remove());
  const hint = document.createElement('p');
  hint.className = 'prof-hint';
  hint.textContent = 'Logo: horizontal, unas 3 veces más ancho que alto, de 1260 × 390 px (en el ticket mide 42 × 13 mm); '
    + 'los bordes en blanco se recortan solos. QR de WhatsApp: cuadrado, de al menos 600 × 600 px. '
    + 'Texto "Importante": hasta 900 letras.';
  row.append(images, hint, check, preview, del);
  requestAnimationFrame(() => checkProfileFit(row));
  return row;
}

// Una empresa nueva empieza con los datos del primer remitente (dirección, correo, tienda, teléfono, QR, nota...),
// porque casi siempre son los mismos: solo se cambia el nombre y el logo.
let firstProfile = null;

function newProfileData() {
  if (!firstProfile) return { note: '' };
  const { id, name, logo, logoUrl, slogan, ...shared } = firstProfile;
  return shared;
}

async function openProfiles({ addNew = false } = {}) {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  const list = await api.ticketProfiles();
  firstProfile = list[0] || null;
  $('prof-list').replaceChildren(...list.map(profileRow));
  $('prof-error').textContent = '';
  $('prof-modal').hidden = false;
  if (!profilesOpen) api.setOverlay(true);
  profilesOpen = true;
  if (addNew) {
    const row = profileRow(newProfileData());
    $('prof-list').append(row);
    row.scrollIntoView();
    row.querySelector('input').focus();
    selectNewestProfile = true;
  }
}

function closeProfiles(saved = false) {
  if (!profilesOpen) return;
  if (!saved) selectNewestProfile = false;
  profilesOpen = false;
  $('prof-modal').hidden = true;
  api.setOverlay(false);
  if (typeof onbResume === 'function') onbResume();
}

$('prof-add').addEventListener('click', () => {
  const row = profileRow(newProfileData());
  $('prof-list').append(row);
  row.querySelector('input').focus();
});
$('prof-cancel').addEventListener('click', () => closeProfiles());
$('prof-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeProfiles();
});
$('prof-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const list = [...document.querySelectorAll('#prof-list .prof-row')].map((row) => {
    const profile = { id: row.dataset.id };
    for (const input of row.querySelectorAll('[data-key]')) {
      profile[input.dataset.key] = input.type === 'checkbox' ? input.checked : input.value;
    }
    for (const box of row.querySelectorAll('.prof-image')) profile[box.dataset.key] = box.dataset.name;
    return profile;
  });
  withBusy(e.target, async () => {
    const result = await api.saveTicketProfiles(list);
    if (!result.ok) {
      $('prof-error').textContent = result.error || 'No se pudo guardar.';
      return;
    }
    closeProfiles(true);
    if (ticketPanelOpen) {
      await loadTicketProfiles();
      fillSenderFields();
      updateTicketPreview();
    }
  });
});

// ---------- Formularios de envío ----------

let formsOpen = false;
let formDefaults = {};

async function openForms() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  closeProfiles();
  const { forms, defaults } = await api.getForms();
  formDefaults = defaults;
  const label = { Shalom: 'Shalom (agencia)', Olva: 'Olva (domicilio)', 'Opciones de envío': '📋 Opciones de envío (mensaje para que el cliente elija; no espera datos)' };
  $('forms-list').replaceChildren(...Object.keys(defaults).map((carrier) => {
    const wrap = document.createElement('label');
    const area = Object.assign(document.createElement('textarea'), { rows: carrier === 'Olva' ? 11 : carrier === 'Opciones de envío' ? 14 : 9, value: forms[carrier] || defaults[carrier] });
    area.dataset.carrier = carrier;
    wrap.append(`${label[carrier] || `${carrier} (agencia)`} `, area);
    return wrap;
  }));
  $('forms-modal').hidden = false;
  if (!formsOpen) api.setOverlay(true);
  formsOpen = true;
}

function closeForms() {
  if (!formsOpen) return;
  formsOpen = false;
  $('forms-modal').hidden = true;
  api.setOverlay(false);
}

$('ask-data').addEventListener('click', () => api.formsMenu());
$('forms-cancel').addEventListener('click', closeForms);
$('forms-reset').addEventListener('click', () => {
  for (const area of document.querySelectorAll('#forms-list textarea')) area.value = formDefaults[area.dataset.carrier] || '';
});
$('forms-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeForms();
});
$('forms-form').addEventListener('submit', (e) => {
  e.preventDefault();
  withBusy(e.target, async () => {
    const forms = {};
    for (const area of document.querySelectorAll('#forms-list textarea')) forms[area.dataset.carrier] = area.value;
    const result = await api.saveForms(forms);
    if (result.ok) closeForms();
  });
});

// ---------- Cafecito para el creador ----------

let coffeeOpen = false;

function openCoffee() {
  if (state.locked || passwordMode) return;
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  $('coffee-number').textContent = String(state.creatorYape || '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
  $('coffee-copy').textContent = 'Copiar número';
  $('coffee-modal').hidden = false;
  if (!coffeeOpen) api.setOverlay(true);
  coffeeOpen = true;
}

function closeCoffee() {
  closeDrawer(); // las otras ventanas llaman a closeCoffee() antes de abrirse: también cierran los paneles laterales
  if (typeof closeVerify === 'function' && verifyOpen) closeVerify();
  if (typeof closeFlyer === 'function' && flyer.open) closeFlyer();
  if (typeof closeAssistantPanel === 'function' && aiOpen) closeAssistantPanel();
  if (welcomeOpen) closeWelcome();
  if (typeof closePhoneGuide === 'function' && phoneOpen) closePhoneGuide();
  if (!coffeeOpen) return;
  coffeeOpen = false;
  $('coffee-modal').hidden = true;
  api.setOverlay(false);
}

// ---------- Paneles laterales: MultiChat Pro (logo) y Pagos y celular ----------

let drawerOpen = ''; // '' | 'about' | 'pay'

function openDrawer(name) {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  closeReminderDialog();
  if (drawerOpen && drawerOpen !== name) closeDrawer();
  $(`${name}-modal`).hidden = false;
  if (!drawerOpen) api.setOverlay(true);
  drawerOpen = name;
  if (name === 'about') loadAbout();
  else if (name === 'settings') loadSettings();
  else if (name === 'prints') loadPrints();
  else loadPayments();
}

function closeDrawer() {
  if (!drawerOpen) return;
  $(`${drawerOpen}-modal`).hidden = true;
  drawerOpen = '';
  api.setOverlay(false);
}

for (const name of ['about', 'pay', 'settings', 'prints']) {
  $(`${name}-close`).addEventListener('click', closeDrawer);
  $(`${name}-modal`).addEventListener('click', (e) => {
    if (e.target === $(`${name}-modal`)) closeDrawer();
  });
  $(`${name}-modal`).addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDrawer();
  });
}

$('brand').addEventListener('click', () => (drawerOpen === 'about' ? closeDrawer() : openDrawer('about')));
$('pay-btn').addEventListener('click', () => (drawerOpen === 'pay' ? closeDrawer() : openDrawer('pay')));
api.onPaymentsPanel(() => openDrawer('pay'));
api.onPrintsPanel(() => openDrawer('prints'));
$('pay-prints').addEventListener('click', () => openDrawer('prints'));
$('about-coffee').addEventListener('click', () => {
  closeDrawer();
  openCoffee();
});

// -- Impresiones de hoy: historial del día con Reimprimir (se borra solo al día siguiente) --

async function loadPrints() {
  const data = await api.printsState();
  $('prints-total').textContent = data.total;
  $('prints-split').replaceChildren(...[['Shalom', data.shalom], ['Olva', data.olva], ['Otras', data.others]]
    .filter(([name, n]) => n || name !== 'Otras')
    .map(([name, n]) => {
      const chip = Object.assign(document.createElement('span'), { className: 'pay-chip' });
      chip.append(Object.assign(document.createElement('b'), { textContent: String(n) }), ` ${name}`);
      return chip;
    }));
  $('prints-list').replaceChildren(...(data.list.length ? data.list.map((p) => {
    const row = document.createElement('div');
    row.className = 'print-row';
    row.dataset.search = [p.name, p.dni, p.phone, p.orderNumber, p.place, p.carrier, p.operation].join(' ');
    const badge = Object.assign(document.createElement('span'), { className: `print-carrier ${String(p.carrier).toLowerCase()}`, textContent: p.carrier });
    const info = Object.assign(document.createElement('div'), { className: 'pay-who', textContent: p.name });
    info.append(Object.assign(document.createElement('small'), {
      textContent: `${hhmm(p.at)}${p.edited ? ' · corregido' : ''}${p.pdf ? ' · PDF' : ''}${p.place ? ` · ${p.place}` : ''}${p.orderNumber ? ` · N° ${p.orderNumber}` : ''}`,
    }));
    if (p.operation) {
      const op = Object.assign(document.createElement('button'), { type: 'button', className: 'pay-op', textContent: `${p.payInfo ? `${p.payInfo} · ` : ''}N° op. ${p.operation} 📋` });
      op.title = 'Copiar el N° de operación (para la boleta o factura)';
      op.addEventListener('click', async () => {
        await navigator.clipboard.writeText(p.operation).catch(() => {});
        op.textContent = `✓ Copiado ${p.operation}`;
        setTimeout(() => { op.textContent = `${p.payInfo ? `${p.payInfo} · ` : ''}N° op. ${p.operation} 📋`; }, 1500);
      });
      info.append(op);
    }
    const edit = Object.assign(document.createElement('button'), { type: 'button', className: 'drawer-btn small', textContent: '✏️ Editar', title: 'Corregir algún dato y volver a imprimir' });
    edit.addEventListener('click', async () => {
      const saved = await api.getPrint(p.id);
      if (!saved) return;
      closeDrawer();
      openTicketPanel({ channel: saved.ticket.channel || 'WhatsApp', prefill: saved.ticket, editPrint: { id: saved.id, at: saved.at } });
    });
    const again = Object.assign(document.createElement('button'), { type: 'button', className: 'drawer-btn small', textContent: '🖨 Reimprimir' });
    again.addEventListener('click', async () => {
      again.disabled = true;
      again.textContent = 'Imprimiendo…';
      const result = await api.reprint(p.id);
      again.textContent = result.ok ? '✓ Listo' : '⚠ No se pudo';
      if (!result.ok && result.error) again.title = result.error;
      setTimeout(() => { again.disabled = false; again.textContent = '🖨 Reimprimir'; }, 2500);
    });
    const aviso = Object.assign(document.createElement('button'), { type: 'button', className: 'drawer-btn small', textContent: '🚚 Avisar envío', title: 'Mensaje "Tu pedido fue enviado" con el N° de orden y código de la guía' });
    aviso.addEventListener('click', () => abrirAvisoEnvio({ printId: p.id }));
    const actions = Object.assign(document.createElement('div'), { className: 'print-actions' });
    actions.append(edit, again, aviso);
    row.append(badge, info, actions);
    return row;
  }) : [Object.assign(document.createElement('p'), { className: 'drawer-empty', textContent: 'Todavía no imprimiste tickets hoy.' })]));
  $('prints-search').hidden = data.list.length < 2;
  filterPrints();
}

// Buscar en las impresiones de hoy (sin tildes ni mayúsculas; números sin espacios).
const sinTildes = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function filterPrints() {
  const q = sinTildes($('prints-search').value).trim();
  const qNum = q.replace(/\s+/g, '');
  let visibles = 0;
  for (const row of document.querySelectorAll('#prints-list .print-row')) {
    const t = sinTildes(row.dataset.search);
    const ok = !q || q.split(/\s+/).every((w) => t.includes(w)) || (qNum.length >= 3 && /^\d+$/.test(qNum) && t.replace(/\s+/g, '').includes(qNum));
    row.hidden = !ok;
    if (ok) visibles += 1;
  }
  $('prints-none').hidden = !q || visibles > 0;
}
$('prints-search').addEventListener('input', filterPrints);

// -- Conectar el celular (Android o iPhone) --

let phoneOpen = false;
function showPhoneSteps(type) {
  for (const b of document.querySelectorAll('#phone-tabs button')) b.classList.toggle('on', b.dataset.phone === type);
  $('phone-steps-android').hidden = type !== 'android';
  $('phone-steps-iphone').hidden = type !== 'iphone';
}
async function openPhoneGuide() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  const panel = await api.settingsPanel();
  if (api.platform !== 'darwin') showPhoneSteps((panel && panel.phoneType) || 'android');
  $('phone-modal').hidden = false;
  if (!phoneOpen) api.setOverlay(true);
  phoneOpen = true;
}
function closePhoneGuide() {
  if (!phoneOpen) return;
  phoneOpen = false;
  $('phone-modal').hidden = true;
  api.setOverlay(false);
  if (typeof onbResume === 'function') onbResume();
}
for (const b of document.querySelectorAll('#phone-tabs button')) {
  b.addEventListener('click', () => {
    showPhoneSteps(b.dataset.phone);
    api.settingsDo('phoneType', b.dataset.phone);
  });
}
$('phone-close').addEventListener('click', closePhoneGuide);
$('phone-open-link').addEventListener('click', () => api.openPhoneLink());
$('phone-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closePhoneGuide(); });
$('pay-phone').addEventListener('click', () => openPhoneGuide());
api.onPhoneGuide(openPhoneGuide);

// -- Configuración --

const ACCENT_COLORS = {
  violeta: ['#7c3aed', '#db2777'],
  azul: ['#2563eb', '#06b6d4'],
  verde: ['#059669', '#84cc16'],
  naranja: ['#ea580c', '#f59e0b'],
  rosa: ['#db2777', '#f43f5e'],
};
let settingsOpenSections = new Set(['avisos']);

function settingRow(item) {
  const row = document.createElement('div');
  row.className = `set-row set-${item.type}`;
  row.dataset.search = `${item.label} ${item.hint || ''}`.toLowerCase();
  const text = document.createElement('div');
  text.className = 'set-text';
  text.append(Object.assign(document.createElement('div'), { className: 'set-label', textContent: item.label }));
  if (item.hint) text.append(Object.assign(document.createElement('div'), { className: 'set-hint', textContent: item.hint }));
  row.append(text);
  const run = async (value) => {
    const next = await api.settingsDo(item.id, value);
    if (next) renderSettings(next);
    else closeDrawer();
  };
  if (item.type === 'toggle') {
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', checked: item.value, className: 'set-switch' });
    input.addEventListener('change', () => run(input.checked));
    row.append(input);
    row.addEventListener('click', (e) => { if (e.target !== input) { input.checked = !input.checked; run(input.checked); } });
  } else if (item.type === 'choice') {
    const select = document.createElement('select');
    select.className = 'set-select';
    for (const o of item.options) select.append(new Option(o.label, o.value, false, String(o.value) === String(item.value)));
    select.addEventListener('change', () => run(select.value));
    row.append(select);
  } else if (item.type === 'accent') {
    const dots = document.createElement('div');
    dots.className = 'accent-dots';
    for (const name of item.options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.title = name[0].toUpperCase() + name.slice(1);
      b.className = `accent-dot${name === item.value ? ' on' : ''}`;
      b.style.background = `linear-gradient(135deg, ${ACCENT_COLORS[name].join(', ')})`;
      b.addEventListener('click', () => run(name));
      dots.append(b);
    }
    row.append(dots);
  } else {
    row.append(Object.assign(document.createElement('span'), { className: 'set-chevron', textContent: '›' }));
    row.addEventListener('click', () => run());
  }
  return row;
}

function renderSettings(panel) {
  $('settings-quick').replaceChildren(...panel.quick.map((q) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `quick-btn${q.on ? ' on' : ''}`;
    b.append(Object.assign(document.createElement('span'), { className: 'quick-icon', textContent: q.icon }), q.label);
    b.addEventListener('click', async () => {
      const next = await api.settingsDo(q.id);
      if (next) renderSettings(next);
      else closeDrawer();
    });
    return b;
  }));
  $('settings-sections').replaceChildren(...panel.sections.map((section) => {
    const box = document.createElement('details');
    box.className = 'set-section';
    box.dataset.id = section.id;
    box.open = settingsOpenSections.has(section.id);
    box.style.setProperty('--sec', section.color);
    const summary = document.createElement('summary');
    summary.append(Object.assign(document.createElement('span'), { className: 'sec-icon', textContent: section.icon }), section.title);
    box.append(summary, ...section.items.map(settingRow));
    box.addEventListener('toggle', () => {
      if (box.open) settingsOpenSections.add(section.id);
      else settingsOpenSections.delete(section.id);
    });
    return box;
  }));
  filterSettings();
}

function filterSettings() {
  const q = $('settings-search').value.trim().toLowerCase();
  let any = false;
  for (const section of document.querySelectorAll('.set-section')) {
    let visible = 0;
    const title = section.querySelector('summary').textContent.toLowerCase();
    for (const row of section.querySelectorAll('.set-row')) {
      const show = !q || row.dataset.search.includes(q) || title.includes(q);
      row.hidden = !show;
      if (show) visible += 1;
    }
    section.hidden = !visible;
    if (q && visible) section.open = true;
    any = any || visible > 0;
  }
  $('settings-quick').hidden = Boolean(q);
  $('settings-none').hidden = any;
}

async function loadSettings() {
  $('settings-search').value = '';
  const panel = await api.settingsPanel();
  if (panel) renderSettings(panel);
  setTimeout(() => $('settings-search').focus(), 50);
}

$('settings-search').addEventListener('input', filterSettings);

// -- Botones de la barra con su nombre: al pasar el mouse el botón se estira y muestra el nombre (y el atajo) --

function syncButtonLabel(button) {
  const title = button.getAttribute('title');
  if (title === null) return;
  const shortcut = (title.match(/\((Ctrl[^)]*)\)/) || [])[1] || '';
  const name = title.replace(/\s*\([^)]*\)\s*$/, '').split(' · ')[0].trim();
  let label = button.querySelector('.btn-label');
  if (!label) {
    label = document.createElement('span');
    label.className = 'btn-label';
    button.append(label);
  }
  label.textContent = name;
  if (shortcut) label.append(Object.assign(document.createElement('kbd'), { textContent: shortcut }));
  button.setAttribute('aria-label', title);
  button.removeAttribute('title');
}

for (const button of document.querySelectorAll('.toolbar .icon-btn')) syncButtonLabel(button);
new MutationObserver((changes) => {
  for (const change of changes) if (change.target.classList.contains('icon-btn')) syncButtonLabel(change.target);
}).observe(document.querySelector('.toolbar'), { subtree: true, attributes: true, attributeFilter: ['title'] });

// -- Bienvenida del día --

let welcomeOpen = false;

// Cuenta del 0 al número final (animación); sin animaciones, pone el número directo.
function countUp(el, to, format) {
  if (state.animations === false) {
    el.textContent = format(to);
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - start) / 900);
    el.textContent = format(to * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

api.onWelcome((data) => {
  if (state.locked || passwordMode) return;
  closeCoffee();
  $('wel-icon').textContent = data.season ? data.season.emoji : data.icon;
  $('wel-title').textContent = data.name ? `${data.greeting}, ${data.name}` : `${data.greeting}`;
  if (data.season) $('wel-title').textContent += ` · ${data.season.saludo}`;
  $('wel-date').textContent = data.date;
  const money = (n) => `S/ ${Math.round(n).toLocaleString('es-PE')}`;
  countUp($('wel-yesterday'), data.prints, (n) => String(Math.round(n)));
  $('wel-yesterday-label').textContent = 'Tickets impresos hoy';
  countUp($('wel-today'), data.today.total, money);
  $('wel-today-label').textContent = `Cobrado hoy · ${data.today.count} pago${data.today.count === 1 ? '' : 's'}`;
  countUp($('wel-ship'), data.pendingShipments, (n) => String(Math.round(n)));
  countUp($('wel-unread'), data.unread, (n) => String(Math.round(n)));
  $('wel-rem').replaceChildren(...(data.reminders.length ? [
    Object.assign(document.createElement('div'), { className: 'wel-rem-title', textContent: '⏰ Recordatorios de hoy' }),
    ...data.reminders.map((r) => Object.assign(document.createElement('div'), {
      className: 'wel-rem-item',
      textContent: `${new Date(r.at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })} · ${r.account ? `${r.account}: ` : ''}${r.note}`,
    })),
  ] : []));
  $('welcome-modal').hidden = false;
  if (!welcomeOpen) api.setOverlay(true);
  welcomeOpen = true;
  $('wel-go').focus();
});

function closeWelcome() {
  if (!welcomeOpen) return;
  welcomeOpen = false;
  $('welcome-modal').hidden = true;
  api.setOverlay(false);
}

$('wel-go').addEventListener('click', closeWelcome);
$('welcome-modal').addEventListener('click', (e) => { if (e.target === $('welcome-modal')) closeWelcome(); });
$('welcome-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeWelcome(); });

// -- Panel de MultiChat Pro --

const UPDATE_TEXT = {
  idle: ['Actualizaciones automáticas', 'Se revisan solas. Nunca se cierra la app mientras trabajas.', 'Buscar actualizaciones'],
  checking: ['Buscando actualizaciones…', 'Un momento.', ''],
  downloading: ['Descargando la versión {v}…', 'Te avisaremos cuando esté lista.', ''],
  ready: ['Versión {v} lista', 'Pulsa "Actualizar ahora": MultiChat se cierra unos segundos y vuelve a abrirse solo, con tus cuentas. O se instala sola la próxima vez que lo abras.', 'Actualizar ahora'],
  latest: ['Tienes la última versión', 'Las actualizaciones se revisan solas.', 'Buscar de nuevo'],
  error: ['No se pudo revisar o descargar', 'Se vuelve a intentar solo cada 10 minutos. Si sigue igual, baja el instalador: se instala encima y conserva tus cuentas.', 'Intentar de nuevo'],
  dev: ['Actualizaciones automáticas', 'Funcionan en la app instalada.', ''],
};

function showUpdateState(update) {
  const status = UPDATE_TEXT[update.status] ? update.status : 'idle';
  const [title, sub, action] = UPDATE_TEXT[status].map((t) => t.replace('{v}', update.version ? `v${update.version}` : ''));
  $('update-card').dataset.status = status;
  $('update-title').textContent = title;
  $('update-sub').textContent = sub;
  $('update-action').textContent = action;
  $('update-action').hidden = !action;
  $('update-download').hidden = status !== 'error';
}

async function loadAbout() {
  const info = await api.about();
  $('about-version').textContent = `Versión ${info.version}`;
  $('creator-rights').textContent = `© ${info.year} ${info.creator}. Todos los derechos reservados.`;
  showUpdateState(info.update);
  pintarEquipos(info.equipos || [], info.version, info.update && info.update.latest);
  $('changelog').replaceChildren(...info.changelog.slice(0, 5).map((entry, i) => {
    const box = document.createElement('div');
    box.className = 'change';
    const head = document.createElement('div');
    head.className = 'change-version';
    head.textContent = `v${entry.version}${i === 0 && entry.version === info.version ? ' · instalada' : ''}`;
    const list = document.createElement('ul');
    for (const item of entry.items) {
      const li = document.createElement('li');
      li.textContent = item;
      list.append(li);
    }
    box.append(head, list);
    return box;
  }));
}

$('update-action').addEventListener('click', async () => {
  if ($('update-card').dataset.status === 'ready') {
    $('update-action').disabled = true;
    $('update-action').textContent = 'Actualizando…';
    const result = await api.installUpdateNow();
    $('update-action').disabled = false;
    if (result && result.ok && api.platform === 'darwin') $('update-sub').textContent = 'Descargando… Abre el archivo y arrastra MultiChat a Aplicaciones.';
    else if (!result || !result.ok) $('update-sub').textContent = (result && result.error) || 'No se pudo actualizar ahora. Cierra MultiChat (clic derecho en el ícono junto al reloj → Salir) y ábrelo de nuevo.';
    return;
  }
  showUpdateState({ status: 'checking' });
  showUpdateState(await api.checkUpdate());
});
api.onAboutPanel(() => openDrawer('about'));

// Aviso de versión nueva encima de la app: no cierra ni reinicia nada.
let updatePopupOpen = false;
let updateMode = 'ready';
let forcedTimer = null;
function startForcedCountdown(seconds) {
  clearInterval(forcedTimer);
  let left = seconds;
  const tick = async () => {
    if (left > 0) {
      $('upd-countdown').textContent = `Se actualizará sola en ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
      left -= 1;
      return;
    }
    const result = await api.installUpdateNow({ auto: true });
    if (result && result.wait) $('upd-countdown').textContent = 'Se actualizará apenas dejes de usar la PC un minuto.';
    else if (result && !result.ok) $('upd-error').textContent = result.error || '';
    left = 30; // vuelve a intentar en 30 s
  };
  tick();
  forcedTimer = setInterval(tick, 1000);
}
api.onUpdateReady(({ version, items, mode = 'ready', days = 0, behind = false, current = '', seconds = 600, mac = false }) => {
  if (state.locked || passwordMode) return;
  closeCoffee();
  updateMode = mode;
  const card = $('update-modal').querySelector('.update-pop');
  card.classList.toggle('required', mode === 'required');
  $('upd-tag').classList.toggle('pending', mode === 'reminder');
  card.classList.toggle('required', mode === 'required' || mode === 'forced');
  $('upd-countdown').hidden = mode !== 'forced' || mac;
  $('upd-later').hidden = mode === 'forced';
  if (mode === 'forced' && !mac) startForcedCountdown(seconds);
  else clearInterval(forcedTimer);
  $('upd-tag').textContent = { ready: 'Actualización lista', reminder: 'Actualización pendiente', required: 'Actualización necesaria', forced: 'Actualización obligatoria' }[mode] || 'Actualización lista';
  $('upd-hint').innerHTML = {
    ready: 'Ya se descargó. Pulsa <b>Actualizar ahora</b> (se cierra unos segundos y vuelve a abrirse con tus cuentas) o sigue trabajando: <b>se instalará sola la próxima vez que abras MultiChat</b>.',
    reminder: `Esta versión te espera hace <b>${days} días</b>. Actualiza cuando tengas un momento: MultiChat se cierra unos segundos y vuelve a abrirse solo. <b>Tus cuentas siguen conectadas.</b>`,
    forced: behind
      ? `Tu MultiChat (versión ${current}) está <b>muy desactualizado</b>. Se actualizará a la <b>última versión</b> para que todo funcione bien. Toma menos de un minuto y <b>tus cuentas siguen conectadas</b>.`
      : `La actualización espera hace <b>${days} días</b>. Se instalará ahora para que todo funcione bien. Toma menos de un minuto y <b>tus cuentas siguen conectadas</b>.`,
    required: `Tienes una actualización pendiente hace <b>${days} días</b>. Para que todo siga funcionando bien, <b>actualiza ahora</b>: toma menos de un minuto y tus cuentas siguen conectadas.`,
  }[mode];
  if (mac) {
    // Mac: la versión nueva se descarga y se arrastra a Aplicaciones (reemplazar). Cuentas y ajustes se mantienen.
    const how = 'Pulsa <b>Descargar</b>, abre el archivo y arrastra MultiChat a <b>Aplicaciones</b> (elige <b>Reemplazar</b>). Tus cuentas siguen conectadas.';
    $('upd-hint').innerHTML = {
      ready: `Hay una versión nueva de MultiChat. ${how}`,
      reminder: `Esta versión te espera hace <b>${days} días</b>. ${how}`,
      required: `Tienes una actualización pendiente hace <b>${days} días</b>. Para que todo siga funcionando bien, actualiza ahora. ${how}`,
      forced: `Tu MultiChat${current ? ` (versión ${current})` : ''} está <b>muy desactualizado</b>: actualízalo para que todo funcione bien. ${how}`,
    }[mode];
  }
  $('upd-now').textContent = mac ? 'Descargar versión nueva' : 'Actualizar ahora';
  $('upd-error').textContent = '';
  // Siempre hay "Actualizar ahora"; en el aviso de versión lista, el otro botón es "Después".
  $('upd-ok').hidden = true;
  $('upd-ok').previousElementSibling.hidden = false;
  $('upd-later').textContent = mode === 'required' ? 'Recordarme en 4 horas' : mode === 'ready' ? 'Después' : 'Más tarde';
  $('upd-version').textContent = `Versión ${version}`;
  $('upd-items').replaceChildren(...(items || []).map((text) => Object.assign(document.createElement('li'), { textContent: text })));
  $('upd-items').hidden = !(items && items.length);
  $('update-modal').hidden = false;
  if (!updatePopupOpen) api.setOverlay(true);
  updatePopupOpen = true;
  $('upd-now').focus();
});
$('upd-later').addEventListener('click', () => closeUpdatePopup());
$('upd-now').addEventListener('click', async () => {
  const btn = $('upd-now');
  btn.disabled = true;
  btn.textContent = 'Actualizando…';
  const result = await api.installUpdateNow();
  if (api.platform === 'darwin' && result && result.ok) {
    btn.disabled = false;
    btn.textContent = 'Descargar versión nueva';
    $('upd-countdown').hidden = false;
    $('upd-countdown').textContent = 'Descargando… Al terminar, abre el archivo y arrastra MultiChat a Aplicaciones.';
    return;
  }
  if (!result || !result.ok) {
    btn.disabled = false;
    btn.textContent = api.platform === 'darwin' ? 'Descargar versión nueva' : 'Actualizar ahora';
    $('upd-error').textContent = (result && result.error) || 'No se pudo actualizar ahora.';
  }
});
function closeUpdatePopup() {
  if (!updatePopupOpen) return;
  updatePopupOpen = false;
  $('update-modal').hidden = true;
  api.setOverlay(false);
}
$('update-download').addEventListener('click', () => api.updateDownload());
// Versión de cada PC que usa la misma carpeta de "Mismos ajustes en varias PCs".
function pintarEquipos(lista, propia, ultima) {
  $('equipos-card').hidden = lista.length < 2;
  if (lista.length < 2) return;
  const num = (v) => String(v).split('.').map(Number);
  const mayor = (a, b) => { const x = num(a); const y = num(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
  const top = [propia, ultima, ...lista.map((e) => e.version)].filter(Boolean).reduce((m, v) => (mayor(v, m) ? v : m));
  $('equipos-list').replaceChildren(...lista.map((e) => {
    const row = Object.assign(document.createElement('div'), { className: 'equipo-row' });
    const atrasada = mayor(top, e.version);
    row.append(
      Object.assign(document.createElement('b'), { textContent: `${e.pc}${e.estaPC ? ' (esta PC)' : ''}` }),
      Object.assign(document.createElement('span'), { className: atrasada ? 'equipo-viejo' : 'equipo-ok', textContent: atrasada ? `⚠ v${e.version} · atrasada` : `✓ v${e.version}` }),
      Object.assign(document.createElement('small'), { textContent: `visto ${new Date(e.at).toLocaleString('es-PE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`.replace(/\.$/, '') }),
    );
    return row;
  }));
}
$('upd-ok').addEventListener('click', closeUpdatePopup);
$('update-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && updateMode !== 'required' && updateMode !== 'forced') closeUpdatePopup();
});
api.onUpdateState((update) => {
  if (drawerOpen === 'about') showUpdateState(update);
});

// -- Panel de pagos y celular --

const PAY_ICON = { Yape: 'yape', Plin: 'plin', BBVA: 'bbva' };
const soles = (n) => `S/ ${Number(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const hhmm = (at) => new Date(at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

function agoText(at) {
  if (!at) return '';
  const min = Math.round((Date.now() - at) / 60000);
  if (min < 1) return 'hace un momento';
  if (min < 60) return `hace ${min} min`;
  return `a las ${hhmm(at)}`;
}

async function loadPayments() {
  const data = await api.paymentsState();
  $('pay-prints').textContent = `🖨 Impresiones de hoy (${data.prints})`;
  // Enlace Móvil: abierto / cerrado / no disponible
  const link = data.phoneLink;
  let status = 'off';
  let sub = 'Ábrelo y conecta tu iPhone para recibir los avisos.';
  if (!data.windows) sub = 'Disponible solo en Windows.';
  else if (link.running) {
    status = 'on';
    sub = link.lastAt ? `Conectado · última notificación ${agoText(link.lastAt)}` : 'Abierto · esperando notificaciones del celular';
  } else if (link.running === null && link.dbFound) {
    status = 'unknown';
    sub = 'Recibiendo notificaciones de Windows';
  }
  $('link-card').dataset.status = status;
  $('link-title').textContent = status === 'on' ? 'Enlace Móvil conectado' : status === 'unknown' ? 'Enlace Móvil' : 'Enlace Móvil cerrado';
  $('link-sub').textContent = sub;
  $('link-open').hidden = !data.windows || status === 'on';

  const prevTotal = Number($('pay-total').dataset.value || 0);
  $('pay-total').dataset.value = data.total;
  if (data.total > prevTotal && state.animations !== false) {
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / 800);
      $('pay-total').textContent = soles(prevTotal + (data.total - prevTotal) * (1 - (1 - t) ** 3));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    $('pay-total').closest('.pay-total').classList.remove('bump');
    void $('pay-total').offsetWidth;
    $('pay-total').closest('.pay-total').classList.add('bump');
  } else $('pay-total').textContent = soles(data.total);
  $('pay-total-count').textContent = `${data.today.length} pago${data.today.length === 1 ? '' : 's'}`;
  // Cuántos Yape y cuántos Plin (los cobros de BBVA Empresas cuentan como Plin), con su suma.
  const groups = [['Yape', (p) => p.app === 'Yape'], ['Plin', (p) => p.app !== 'Yape']].map(([name, test]) => {
    const list = data.today.filter(test);
    return { name, count: list.length, total: list.reduce((t, p) => t + p.amount, 0) };
  });
  $('pay-split').replaceChildren(...groups.map((g) => {
    const chip = document.createElement('span');
    chip.className = `pay-chip ${g.name.toLowerCase()}`;
    chip.append(Object.assign(document.createElement('b'), { textContent: `${g.count} ${g.name}` }), ` · ${soles(g.total)}`);
    return chip;
  }));
  $('pay-list').replaceChildren(...(data.today.length ? data.today.slice().reverse().map((p) => {
    const row = document.createElement('div');
    row.className = `pay-row ${PAY_ICON[p.app] || 'plin'}`;
    const badge = document.createElement('span');
    badge.className = 'pay-app';
    badge.textContent = p.app === 'BBVA' ? 'Plin' : p.app;
    const who = document.createElement('div');
    who.className = 'pay-who';
    who.textContent = p.name;
    const when = document.createElement('small');
    when.textContent = `${p.label} · ${hhmm(p.at)}${p.code ? ` · Cód. ${p.code}` : ''}`;
    who.append(when);
    who.append(filaOperacion(p));
    if (p.repeated) {
      const warn = Object.assign(document.createElement('span'), { className: 'pay-repeated', textContent: '⚠ repetido' });
      warn.title = 'Mismo nombre y monto hace menos de 15 minutos: revisa que no sea la misma captura o un doble pago.';
      who.append(warn);
    }
    if (p.chat) {
      const open = Object.assign(document.createElement('button'), { type: 'button', className: 'pay-chat' });
      open.textContent = `💬 ${p.chat.why === 'foto' ? '¿' : ''}${p.chat.title}${p.chat.why === 'foto' ? '?' : ''}`;
      open.title = `Abrir el chat en ${p.chat.account}${p.chat.why === 'foto' ? ' (sugerido: mandó una foto justo antes del pago)' : ''}`;
      open.addEventListener('click', () => { closeDrawer(); api.openPayChat(p.at); });
      const ok = Object.assign(document.createElement('button'), { type: 'button', className: 'pay-confirm', textContent: '✅ Confirmar pago' });
      ok.title = 'Abre su chat y pega "¡Recibimos tu pago!" (tú presionas Enter)';
      ok.addEventListener('click', () => { closeDrawer(); api.confirmPay(p.at); });
      who.append(open, ok);
    }
    const recibo = Object.assign(document.createElement('button'), { type: 'button', className: 'pay-chat', textContent: '🧾 Constancia al chat' });
    recibo.title = p.chat ? `Pega en el chat de ${p.chat.title} una imagen con el pago recibido (tú presionas Enter)` : 'Pega en el chat abierto una imagen con el pago recibido (tú presionas Enter)';
    recibo.addEventListener('click', async () => {
      recibo.disabled = true;
      const dataUrl = await makePayReceipt(p);
      const r = await api.payReceipt(p.at, dataUrl);
      recibo.disabled = false;
      if (r && r.ok && !r.copied) closeDrawer();
      else recibo.textContent = r && r.copied ? '✓ Copiada: abre el chat y pégala con Ctrl+V' : '⚠ No se pudo crear la constancia';
    });
    who.append(recibo);
    if (state.facturacion !== 'ninguno') {
      const bol = Object.assign(document.createElement('button'), { type: 'button', className: 'pay-chat pay-bol', textContent: p.comprobante ? `🧾 ${p.comprobante}` : '🧾 Boleta / Factura' });
      bol.title = p.comprobante ? `Comprobante emitido: ${p.comprobante}` : 'Llenar la boleta o factura en Rapifac con este pago (tú presionas Emitir)';
      bol.addEventListener('click', () => openBoleta(p.at));
      who.append(bol);
    }
    const amount = document.createElement('div');
    amount.className = 'pay-amount';
    amount.textContent = soles(p.amount);
    row.append(badge, who, amount);
    return row;
  }) : [Object.assign(document.createElement('p'), { className: 'drawer-empty', textContent: 'Todavía no llegaron pagos hoy.' })]));

  $('opt-alerts').checked = data.alerts;
  $('opt-voice').checked = data.voice;
  $('opt-readall').checked = data.readAll;
  $('opt-awake').checked = data.keepAwake;

  $('phone-list').replaceChildren(...(data.recent.length ? data.recent.map((n) => {
    const row = document.createElement('div');
    row.className = 'phone-row';
    row.classList.toggle('is-payment', n.payment);
    const [app, ...rest] = n.texts;
    const head = document.createElement('div');
    head.className = 'phone-app';
    head.textContent = app;
    const time = document.createElement('span');
    time.textContent = hhmm(n.at);
    head.append(time);
    const body = document.createElement('div');
    body.className = 'phone-text';
    body.textContent = rest.join(' · ');
    row.append(head, body);
    return row;
  }) : [Object.assign(document.createElement('p'), { className: 'drawer-empty', textContent: 'Aquí aparecen las notificaciones que llegan del celular mientras MultiChat está abierto.' })]));

  $('pay-count').hidden = !data.today.length;
  $('pay-count').textContent = data.today.length;
}

// N° de operación del pago: clic para copiarlo (boleta o factura). Si el aviso no lo trajo, se escribe una vez
// (o se guarda solo al verificar la captura del cliente).
function filaOperacion(p) {
  const box = Object.assign(document.createElement('small'), { className: 'pay-op-row' });
  const pintar = () => {
    box.replaceChildren();
    if (p.operation) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'pay-op', textContent: `N° op. ${p.operation} 📋` });
      b.title = 'Copiar el N° de operación (para la boleta o factura)';
      b.addEventListener('click', async () => {
        await navigator.clipboard.writeText(p.operation).catch(() => {});
        b.textContent = `✓ Copiado ${p.operation}`;
        setTimeout(() => { b.textContent = `N° op. ${p.operation} 📋`; }, 1500);
      });
      const edit = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn pay-op-add', textContent: '✏️' });
      edit.title = 'Corregir el N° de operación';
      edit.addEventListener('click', () => escribir());
      box.append(b, ' ', edit);
    } else {
      const add = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn pay-op-add', textContent: '＋ N° de operación' });
      add.title = 'Escríbelo una vez (de tu app Yape o de la captura del cliente) y luego lo copias en 1 clic';
      add.addEventListener('click', () => escribir());
      box.append(add);
    }
  };
  const escribir = () => {
    const input = Object.assign(document.createElement('input'), { className: 'pay-op-input', inputmode: 'numeric', maxLength: 14, value: p.operation || '', placeholder: 'N° de operación' });
    const guardar = async () => {
      const op = input.value.replace(/\D/g, '');
      if (op !== (p.operation || '')) { await api.paySetOperation(p.at, op); p.operation = op; }
      pintar();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); guardar(); } if (e.key === 'Escape') pintar(); });
    input.addEventListener('blur', guardar);
    box.replaceChildren(input);
    input.focus();
  };
  pintar();
  return box;
}

for (const [id, key] of [['opt-alerts', 'alerts'], ['opt-voice', 'voice'], ['opt-readall', 'readAll'], ['opt-awake', 'keepAwake']]) {
  $(id).addEventListener('change', () => api.setPaymentOption(key, $(id).checked));
}
$('pay-test').addEventListener('click', () => api.testPayment());
$('pay-verify').addEventListener('click', () => {
  closeDrawer();
  showVerify({ status: 'ask' });
});

// ---------- Verificador de pagos ----------

let verifyOpen = false;
const VERIFY = {
  reading: ['⏳', 'Leyendo la captura…', 'Un momento.'],
  ask: ['🛡️', 'Verificar un pago', 'Haz clic derecho sobre la captura que te mandó el cliente → "Verificar pago de esta captura". O escribe el monto aquí abajo.'],
  confirmed: ['✅', 'Pago confirmado', 'Este pago sí llegó a tu cuenta.'],
  probable: ['🟡', 'Hay un pago de ese monto', 'Revisa que el nombre y la hora coincidan antes de despachar.'],
  mismatch: ['⚠️', 'El código NO coincide', 'Hay un pago de ese monto, pero el código de seguridad o el N° de operación de la captura es distinto. Puede ser una captura editada o de otro pago: revisa tu app de Yape o del banco antes de despachar.'],
  'not-found': ['❌', 'Este pago NO llegó', 'No hay ningún pago de ese monto. Puede ser una captura falsa: revisa tu app de Yape o BBVA antes de despachar.'],
  unreadable: ['❓', 'No pude leer el monto', 'Escribe el monto de la captura aquí abajo para buscarlo.'],
};

function showVerify(result) {
  if (state.locked || passwordMode) return;
  closeCoffee();
  const [icon, title, text] = VERIFY[result.status] || VERIFY.ask;
  $('verify-card').dataset.status = result.status;
  $('verify-icon').textContent = icon;
  $('verify-title').textContent = result.status === 'not-found' && result.info && result.info.amount
    ? `No llegó ningún pago de ${soles(result.info.amount)}` : title;
  const porQue = result.status === 'confirmed' && result.check === 'code' ? ' ✓ El código de seguridad coincide.'
    : result.status === 'confirmed' && result.check === 'operation' ? ' ✓ El N° de operación coincide.' : '';
  $('verify-text').textContent = `${result.reason ? `${result.reason} ` : ''}${text}${porQue}`;
  const info = result.info || {};
  const read = [];
  if (info.amount && !result.manual) read.push(`Monto ${soles(info.amount)}`);
  if (info.time && !result.manual) read.push(`Hora ${String(info.time.h).padStart(2, '0')}:${String(info.time.m).padStart(2, '0')}`);
  if (info.operation) read.push(`Operación ${info.operation}`);
  if (info.code) read.push(`Código ${info.code}`);
  if (info.app) read.push(info.app);
  $('verify-read').textContent = read.length ? `En la captura: ${read.join(' · ')}` : '';
  $('verify-read').hidden = !read.length;
  $('verify-matches').replaceChildren(...(result.matches || []).map((p) => {
    const row = document.createElement('div');
    row.className = `pay-row ${PAY_ICON[p.app] || 'plin'}`;
    const badge = Object.assign(document.createElement('span'), { className: 'pay-app', textContent: p.app === 'BBVA' ? 'Plin' : p.app });
    const who = Object.assign(document.createElement('div'), { className: 'pay-who', textContent: p.name });
    const when = document.createElement('small');
    const day = new Date(p.at).toDateString() === new Date().toDateString() ? 'hoy' : new Date(p.at).toLocaleDateString('es-PE');
    when.textContent = `${p.label} · ${day} ${hhmm(p.at)}${p.code ? ` · Cód. ${p.code}` : ''}${p.operation ? ` · Op. ${p.operation}` : ''}`;
    who.append(when);
    const amount = Object.assign(document.createElement('div'), { className: 'pay-amount', textContent: soles(p.amount) });
    row.append(badge, who, amount);
    return row;
  }));
  $('verify-modal').hidden = false;
  if (!verifyOpen) api.setOverlay(true);
  verifyOpen = true;
  if (result.status === 'unreadable' || result.status === 'ask') $('verify-amount').focus();
}

function closeVerify() {
  if (!verifyOpen) return;
  verifyOpen = false;
  $('verify-modal').hidden = true;
  api.setOverlay(false);
}

api.onVerify(showVerify);
$('verify-close').addEventListener('click', closeVerify);
$('verify-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeVerify();
});
$('verify-check').addEventListener('click', () => api.verifyManual($('verify-amount').value, $('verify-time').value.trim(), $('verify-ref').value.trim()));
$('verify-amount').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('verify-check').click();
});
$('verify-paste').addEventListener('click', () => api.verifyClipboard());
$('link-open').addEventListener('click', () => api.openPhoneLink());
api.onPaymentsUpdate(() => {
  if (drawerOpen === 'prints') loadPrints();
  if (drawerOpen === 'pay') loadPayments();
  else api.paymentsState().then((data) => {
    $('pay-count').hidden = !data.today.length;
    $('pay-count').textContent = data.today.length;
  });
});
setInterval(() => { if (drawerOpen === 'pay') loadPayments(); }, 15000);
$('coffee-close').addEventListener('click', closeCoffee);
$('coffee-modal').addEventListener('click', (e) => {
  if (e.target === $('coffee-modal')) closeCoffee();
});
$('coffee-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeCoffee();
});
$('coffee-copy').addEventListener('click', () => {
  api.copyCreatorYape();
  $('coffee-copy').textContent = '¡Número copiado! Gracias 💜';
});

// ---------- Recordatorios ----------

let reminderOpen = false;

function setReminderTime(date) {
  $('rem-at').value = toLocalInput(date);
}

function openReminderDialog({ accountId = null, note = '' } = {}) {
  if (state.locked || passwordMode) return;
  closeCoffee();
  closeSalesList();
  closeShipments();
  closeTemplatesDialog();
  const selected = state.accounts.find((a) => a.id === (accountId || state.activeId));
  $('rem-account').replaceChildren(...state.accounts.map((a) => new Option(a.name, a.id, false, selected && a.id === selected.id)));
  $('rem-note').value = note;
  setReminderTime(new Date(Date.now() + 60 * 60_000));
  for (const chip of document.querySelectorAll('#rem-chips button')) chip.classList.toggle('on', chip.dataset.min === '60');
  $('rem-error').textContent = '';
  $('rem-modal').hidden = false;
  if (!reminderOpen) api.setOverlay(true);
  reminderOpen = true;
  $('rem-note').focus();
}

function closeReminderDialog() {
  if (!reminderOpen) return;
  reminderOpen = false;
  $('rem-modal').hidden = true;
  api.setOverlay(false);
}

for (const chip of document.querySelectorAll('#rem-chips button')) {
  chip.addEventListener('click', () => {
    let date;
    if (chip.dataset.min) {
      date = new Date(Date.now() + Number(chip.dataset.min) * 60_000);
    } else {
      date = new Date();
      date.setDate(date.getDate() + 1);
      date.setHours(Number(chip.dataset.tomorrow), 0, 0, 0);
    }
    setReminderTime(date);
    for (const other of document.querySelectorAll('#rem-chips button')) other.classList.toggle('on', other === chip);
  });
}

$('rem-at').addEventListener('input', () => {
  for (const chip of document.querySelectorAll('#rem-chips button')) chip.classList.remove('on');
});
$('rem-cancel').addEventListener('click', closeReminderDialog);
$('rem-modal').addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeReminderDialog();
});

$('rem-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const at = new Date($('rem-at').value);
  withBusy(e.target, async () => {
    const result = await api.saveReminder({
      accountId: $('rem-account').value,
      note: $('rem-note').value,
      at: Number.isNaN(at.getTime()) ? '' : at.toISOString(),
    });
    if (result.ok) closeReminderDialog();
    else $('rem-error').textContent = result.error;
  });
});

// ---------- Inicio ----------

for (const [key, name, color] of SERVICES) {
  const btn = document.createElement('button');
  btn.className = 'service';
  btn.style.setProperty('--svc', color);
  const hint = document.createElement('small');
  hint.textContent = '+ Agregar cuenta';
  btn.append(serviceDot(key, name, color), name, hint);
  btn.addEventListener('click', () => api.addService(key));
  servicesEl.append(btn);
}

$('add').addEventListener('click', () => api.addMenu());
$('settings').addEventListener('click', () => (drawerOpen === 'settings' ? closeDrawer() : openDrawer('settings')));
$('layout').addEventListener('click', () => api.toggleLayout());
$('lock-btn').addEventListener('click', () => api.lockNow());
$('theme').addEventListener('click', () => api.toggleTheme());
$('reminders').addEventListener('click', () => api.remindersMenu());
$('print-ticket').addEventListener('click', () => (ticketPanelOpen ? closeTicketPanel() : api.ticketFromSelection()));
tabsEl.addEventListener('wheel', (e) => { tabsEl.scrollLeft += e.deltaY; }, { passive: true });

api.onState((next) => {
  state = next;
  $('bol-btn').hidden = state.facturacion === 'ninguno' || state.locked;
  if (renamingId && !state.accounts.some((a) => a.id === renamingId)) renamingId = null;
  render();
});
api.onStartRename(startRename);
api.onPasswordDialog(openPasswordDialog);
api.onTemplatesDialog(openTemplatesDialog);
api.onNewSale(openSalePanel);
api.onReminderDialog(openReminderDialog);
api.onTrackingUrlDialog(openUrlDialog);
api.onCoffeeDialog(openCoffee);
api.onNewTicket(openTicketPanel);
api.onSalesList(openSalesList);
api.onShipments(openShipments);
api.onTicketProfiles(openProfiles);
api.onFormsDialog(openForms);

// ---------- Voz: anuncia los pagos de Yape y Plin ----------
// Usa las voces en español que trae Windows (funcionan sin internet). Se prefiere una voz de mujer
// y, si está instalada, una voz "natural" (más humana).
const FEMALE_VOICES = /sabina|helena|laura|dalia|paloma|elvira|elena|lupe|lucia|lucía|camila|valentina|ximena|renata|female|mujer/i;
const MALE_VOICES = /ra[uú]l|pablo|jorge|alvaro|álvaro|gerardo|alonso|male|hombre/i;

function spanishVoice() {
  const voices = speechSynthesis.getVoices().filter((v) => /^es\b|^es-/i.test(v.lang));
  const score = (v) => (FEMALE_VOICES.test(v.name) ? 0 : MALE_VOICES.test(v.name) ? 20 : 10)
    + (/natural|neural|online/i.test(v.name) ? 0 : 5)
    + (['es-PE', 'es-MX', 'es-US', 'es-419', 'es-ES'].indexOf(v.lang) + 1 || 6);
  return voices.sort((a, b) => score(a) - score(b))[0] || null;
}

// "Ding" corto antes de hablar, para que el aviso se note aunque haya ruido.
function chime() {
  try {
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    for (const [freq, at] of [[880, 0], [1318.5, 0.14]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, now + at);
      gain.gain.linearRampToValueAtTime(0.9, now + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + at + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + at);
      osc.stop(now + at + 0.5);
    }
    setTimeout(() => ctx.close(), 1200);
  } catch { /* sin sonido */ }
}

function speak(text) {
  if (!('speechSynthesis' in window) || !text) return;
  const say = () => {
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = spanishVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice ? voice.lang : 'es-PE';
    utterance.volume = 1; // al máximo (el resto lo da el volumen de Windows)
    utterance.rate = 1;
    utterance.pitch = 1.05;
    chime();
    // Chrome a veces deja la voz "trabada" (en pausa) cuando la ventana está en segundo plano: se destraba antes.
    if (speechSynthesis.paused) speechSynthesis.resume();
    setTimeout(() => speechSynthesis.speak(utterance), 550); // si llegan varios pagos, se dicen uno tras otro
  };
  if (speechSynthesis.getVoices().length) return say();
  // Las voces de Windows cargan unos instantes después de abrir la app.
  let done = false;
  const once = () => { if (!done) { done = true; say(); } };
  speechSynthesis.addEventListener('voiceschanged', once, { once: true });
  setTimeout(once, 1500);
}

api.onSpeak(speak);
api.ready();

// -- Mac: los atajos se muestran con ⌘ en vez de Ctrl, y los avisos del celular (Enlace Móvil) son solo de Windows --
if (api.platform === 'darwin') {
  document.body.classList.add('mac');
  const swap = (t) => t.replace(/Ctrl\+/g, '⌘');
  for (const el of document.querySelectorAll('[title]')) el.title = swap(el.title);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (n.nodeValue.includes('Ctrl+')) n.nodeValue = swap(n.nodeValue);
  new MutationObserver((list) => {
    for (const m of list) if (m.type === 'attributes' && m.target.title && m.target.title.includes('Ctrl+')) m.target.title = swap(m.target.title);
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['title'] });
  $('pay-phone').textContent = '📱 Avisos del celular (solo en Windows)';
  for (const id of ['phone-tabs', 'phone-steps-android', 'phone-steps-iphone', 'phone-open-link']) $(id).hidden = true;
  const note = document.querySelector('#phone-modal .note');
  note.innerHTML = 'Los avisos de Yape, Plin y del banco llegan a la PC con <b>Enlace Móvil</b>, que es una app de Windows. En Mac, MultiChat funciona igual con tus cuentas, respuestas rápidas y tickets; los avisos de pagos del celular se usan en una PC con Windows.';
}

// -- Primer inicio guiado (4 pasos) --

let onbOpen = false;
async function refreshOnboarding() {
  const st = await api.onboardingState();
  const mark = (n, done, label) => {
    $(`onb-${n}`).classList.toggle('done', done);
    const btn = $(`onb-${n}`).querySelector('button');
    btn.textContent = done ? '✓ Listo' : label;
  };
  mark(1, st.whatsapp, 'Agregar');
  mark(2, st.company, 'Agregar');
  mark(3, st.printer, 'Elegir');
  if (st.printer) $('onb-3-sub').textContent = `Impresora: ${st.printerName}`;
  mark(4, st.phone, 'Conectar');
  $('onb-4').hidden = st.mac; // los avisos del celular son solo de Windows
  return st;
}
async function openOnboarding() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  await refreshOnboarding();
  $('onb-modal').hidden = false;
  if (!onbOpen) api.setOverlay(true);
  onbOpen = true;
}
function closeOnboarding(done) {
  if (!onbOpen) return;
  onbOpen = false;
  $('onb-modal').hidden = true;
  api.setOverlay(false);
  if (done) api.onboardingDone();
}
// Al cerrar otra ventana (QR de WhatsApp, empresa, celular) se vuelve a la guía si quedó a medias.
let onbReturn = false;
function onbResume() {
  if (!onbReturn) return;
  onbReturn = false;
  setTimeout(openOnboarding, 400);
}
$('onb-modal').addEventListener('click', async (e) => {
  const step = e.target.closest('button[data-step]');
  if (!step) return;
  const n = step.dataset.step;
  if (n === '1') {
    closeOnboarding(false); // la guía vuelve a salir al abrir MultiChat o desde ⚙ → Guía de inicio
    api.addService('whatsapp');
  } else if (n === '2') {
    closeOnboarding(false);
    onbReturn = true;
    await openProfiles({ addNew: true });
  } else if (n === '3') {
    const { printers, selected } = await api.ticketPrinters();
    const sel = $('onb-printer');
    sel.replaceChildren(new Option('— Elige tu impresora —', ''), ...printers.map((p) => new Option(p.label, p.name, false, p.name === selected)));
    sel.hidden = false;
    if (!printers.length) $('onb-3-sub').textContent = 'No se encontró ninguna impresora. Conéctala y vuelve a intentar (o elígela después al imprimir).';
    sel.focus();
  } else if (n === '4') {
    closeOnboarding(false);
    onbReturn = true;
    await openPhoneGuide();
  }
});
$('onb-printer').addEventListener('change', async (e) => {
  if (!e.target.value) return;
  api.onboardingPrinter(e.target.value);
  e.target.hidden = true;
  await refreshOnboarding();
});
$('onb-skip').addEventListener('click', () => closeOnboarding(false));
$('onb-done').addEventListener('click', () => closeOnboarding(true));
$('onb-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOnboarding(false); });
api.onOnboarding(openOnboarding);

// -- Calificar MultiChat --

let rateOpen = false;
let rateValue = 0;
const RATE_TEXT = ['Toca las estrellas', 'Mala', 'Regular', 'Buena', 'Muy buena', '¡Excelente!'];
function paintStars(v) {
  for (const b of document.querySelectorAll('#rate-stars button')) b.classList.toggle('on', Number(b.dataset.v) <= v);
  $('rate-label').textContent = RATE_TEXT[v] || RATE_TEXT[0];
}
function openRate(fromPrompt = false) {
  if (state.locked || passwordMode) return;
  closeCoffee();
  if (drawerOpen) closeDrawer();
  rateValue = 0;
  paintStars(0);
  $('rate-text').value = '';
  $('rate-error').textContent = '';
  $('rate-later').textContent = fromPrompt ? 'Mañana' : 'Ahora no';
  $('rate-modal').hidden = false;
  if (!rateOpen) api.setOverlay(true);
  rateOpen = true;
}
function closeRate(reason) {
  if (!rateOpen) return;
  rateOpen = false;
  $('rate-modal').hidden = true;
  api.setOverlay(false);
  if (reason) api.rateLater(reason);
}
for (const b of document.querySelectorAll('#rate-stars button')) {
  b.addEventListener('click', () => { rateValue = Number(b.dataset.v); paintStars(rateValue); $('rate-error').textContent = ''; });
  b.addEventListener('mouseenter', () => paintStars(Number(b.dataset.v)));
}
$('rate-stars').addEventListener('mouseleave', () => paintStars(rateValue));
$('rate-form').addEventListener('submit', (e) => {
  e.preventDefault();
  if (!rateValue) {
    $('rate-error').textContent = 'Elige de 1 a 5 estrellas.';
    return;
  }
  api.sendRating({ stars: rateValue, text: $('rate-text').value, name: $('rate-name').value, publish: $('rate-public').checked });
  closeRate();
});
$('rate-later').addEventListener('click', () => closeRate('later'));
$('rate-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeRate('later'); });
$('about-rate').addEventListener('click', () => openRate(false));
// Si en ese momento hay otra ventana abierta (bienvenida, guía, aviso de actualización), espera a que se cierre.
function ratePromptWhenFree() {
  const busy = (typeof welcomeOpen !== 'undefined' && welcomeOpen) || onbOpen || updatePopupOpen || ticketPanelOpen || drawerOpen;
  if (busy) setTimeout(ratePromptWhenFree, 30000);
  else openRate(true);
}
api.onRatePrompt(ratePromptWhenFree);
api.onRateNow(() => openRate(false));

// -- Consulta RUC / DNI en SUNAT --

let rucOpen = false;
let rucTexto = '';
let rucPersona = null; // { name, dni } para el ticket
const RUC_CAMPOS = [['ruc', 'RUC'], ['tipo', 'Tipo'], ['nombreComercial', 'Nombre comercial'], ['estadoContribuyente', 'Estado'], ['condicion', 'Condición'], ['domicilio', 'Domicilio fiscal']];
function openRuc() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  if (drawerOpen) closeDrawer();
  $('ruc-modal').hidden = false;
  if (!rucOpen) api.setOverlay(true);
  rucOpen = true;
}
function closeRuc() {
  if (!rucOpen) return;
  rucOpen = false;
  $('ruc-modal').hidden = true;
  api.setOverlay(false);
}
api.onRuc((d) => {
  // Un resultado de otra consulta (por ejemplo, un DNI anterior que terminó tarde) se ignora.
  if (d.numero && (d.status === 'resultado' || d.status === 'dni-nombre') && d.numero !== $('ruc-num').value.replace(/\D/g, '')) return;
  openRuc();
  if (d.numero) $('ruc-num').value = d.numero;
  // Cada consulta nueva empieza limpia: sin el nombre ni los datos de la anterior.
  if (d.status === 'pedir' || d.status === 'buscando' || d.status === 'dni') {
    rucPersona = null;
    $('ruc-name').value = '';
  }
  if (d.status !== 'resultado') {
    $('ruc-ticket').hidden = true;
    $('ruc-eldni').hidden = true;
    $('ruc-name-box').hidden = true;
  }
  if (d.status !== 'dni-nombre') $('ruc-chat').hidden = !(d.status === 'resultado' && d.ok);
  if (d.status === 'pedir') {
    $('ruc-state').textContent = '';
    $('ruc-data').hidden = true;
    $('ruc-copy').hidden = true;
    $('ruc-num').focus();
    return;
  }
  if (d.status === 'dni-nombre') {
    $('ruc-name').value = d.name;
    rucPersona = { fuente: 'dni', name: d.name, dni: d.numero };
    $('ruc-state').textContent = `✓ ${d.name} · DNI ${d.numero}`;
    $('ruc-name-box').hidden = false;
    $('ruc-ticket').hidden = false;
    $('ruc-chat').hidden = false;
    $('ruc-eldni').hidden = true;
    return;
  }
  if (d.status === 'dni') {
    $('ruc-state').textContent = `Se abrió la búsqueda del DNI ${d.numero} en otra ventana (el DNI también quedó copiado). Copia ahí el nombre completo, pégalo aquí y pulsa "Usar en el ticket".`;
    $('ruc-data').hidden = true;
    $('ruc-copy').hidden = true;
    $('ruc-eldni').hidden = false;
    $('ruc-eldni').textContent = '🌐 Abrir de nuevo la búsqueda';
    $('ruc-name-box').hidden = false;
    $('ruc-ticket').hidden = false;
    $('ruc-name').value = '';
    rucPersona = { fuente: 'dni', name: '', dni: d.numero };
    setTimeout(() => $('ruc-name').focus(), 300);
    return;
  }
  if (d.status === 'buscando') {
    $('ruc-state').textContent = `Consultando ${d.tipo === 'ruc' ? 'RUC' : 'DNI'} ${d.numero} en la ventana de SUNAT… (si pide verificación, márcala allí)`;
    $('ruc-data').hidden = true;
    $('ruc-copy').hidden = true;
    return;
  }
  const sinRuc = d.status === 'dni' || (d.status === 'resultado' && !d.ok && d.error === 'no_encontrado' && d.tipo === 'dni');
  $('ruc-eldni').hidden = !sinRuc;
  // DNI sin RUC: se escribe o pega el nombre y se usa en el ticket.
  $('ruc-name-box').hidden = !sinRuc;
  if (sinRuc) {
    rucPersona = { fuente: 'dni', name: '', dni: d.numero };
    $('ruc-name').value = '';
  }
  $('ruc-ticket').hidden = !sinRuc && !(d.status === 'resultado' && d.ok);
  if (!d.ok) {
    $('ruc-state').textContent = {
      no_encontrado: d.tipo === 'dni' ? 'Ese DNI no tiene RUC en SUNAT (la persona no es contribuyente). Para ver el nombre puedes buscarlo tú en eldni.com: el DNI queda copiado, pégalo con Ctrl+V.' : 'SUNAT no encontró ese RUC. Revisa los 11 dígitos.',
      varios: `SUNAT encontró ${d.n || 'varios'} resultados: elige uno en la ventana de SUNAT.`,
      numero: 'Escribe un RUC de 11 dígitos o un DNI de 8 dígitos.',
      cerrada: 'Se cerró la ventana de SUNAT.',
      tiempo: 'SUNAT no respondió a tiempo. Inténtalo de nuevo.',
    }[d.error] || 'No se pudo consultar SUNAT. Inténtalo de nuevo.';
    return;
  }
  $('ruc-state').textContent = '✓ Datos de SUNAT';
  // "20100130204 - EMPRESA SAC" → nombre; con RUC 10 el DNI son los 8 dígitos del medio.
  const [rucNum, ...resto] = String(d.datos.ruc || '').split(' - ');
  const numRuc = rucNum.replace(/\D/g, '');
  const limpio = (v) => (v && v.trim() !== '-' ? v.trim() : '');
  rucPersona = {
    fuente: 'ruc',
    name: resto.join(' - ').trim(),
    dni: d.tipo === 'dni' ? d.numero : (numRuc.startsWith('10') ? numRuc.slice(2, 10) : ''),
    ruc: numRuc,
    estado: limpio(d.datos.estadoContribuyente),
    condicion: limpio(d.datos.condicion),
    domicilio: limpio(d.datos.domicilio),
  };
  $('ruc-name').value = '';
  const filas = RUC_CAMPOS.filter(([k]) => d.datos[k]).map(([k, label]) => [label, d.datos[k]]);
  rucTexto = filas.map(([l, v]) => `${l}: ${v}`).join('\n');
  $('ruc-data').replaceChildren(...filas.map(([l, v]) => {
    const row = document.createElement('div');
    row.append(Object.assign(document.createElement('b'), { textContent: `${l}: ` }), v);
    return row;
  }));
  $('ruc-data').hidden = false;
  $('ruc-copy').hidden = false;
});
$('ruc-form').addEventListener('submit', (e) => {
  e.preventDefault();
  api.consultarRuc($('ruc-num').value.replace(/\D/g, ''));
});
$('ruc-num').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, ''); });
$('ruc-copy').addEventListener('click', async () => {
  await navigator.clipboard.writeText(rucTexto).catch(() => {});
  $('ruc-copy').textContent = '✓ Copiado';
  setTimeout(() => { $('ruc-copy').textContent = '📋 Copiar datos'; }, 1500);
});
$('ruc-close').addEventListener('click', closeRuc);
$('ruc-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeRuc(); });

// DNI sin RUC: abre eldni.com en el navegador con el DNI copiado (la persona lo pega y busca; MultiChat no lee esa página).
$('ruc-eldni').addEventListener('click', async () => {
  const dni = $('ruc-num').value.replace(/\D/g, '');
  api.consultarRuc(dni); // vuelve a abrir la búsqueda del DNI
});

// Datos de la consulta → ticket de envío (se completa la agencia o dirección y se imprime).
// Nombre a usar: con RUC, el de SUNAT; con DNI, el del campo "Nombre completo" (que se puede corregir).
function rucNombre() {
  if (!rucPersona) return '';
  const n = rucPersona.fuente === 'ruc' ? rucPersona.name : ($('ruc-name').value || rucPersona.name);
  return String(n || '').replace(/\s+/g, ' ').trim();
}

$('ruc-ticket').addEventListener('click', () => {
  if (!rucPersona) return;
  const name = rucNombre();
  if (!name) {
    $('ruc-state').textContent = 'Escribe o pega el nombre completo para el ticket.';
    $('ruc-name').focus();
    return;
  }
  closeRuc();
  openTicketPanel({ prefill: { name, ...(rucPersona.dni ? { dni: rucPersona.dni } : {}) } });
});

// Nombre y DNI listos en el chat abierto (para WhatsApp); la persona revisa y presiona Enter.
$('ruc-chat').addEventListener('click', async () => {
  if (!rucPersona) return;
  const name = rucNombre();
  const p = rucPersona;
  // Con RUC: solo nombre o razón social y RUC. Con DNI: nombre y DNI.
  const lineas = p.fuente === 'ruc'
    ? [name && `*${p.ruc.startsWith('10') ? 'Nombre' : 'Razón social'}:* ${name}`, p.ruc && `*RUC:* ${p.ruc}`].filter(Boolean)
    : [name && `*Nombre:* ${name}`, p.dni && `*DNI:* ${p.dni}`].filter(Boolean);
  if (!lineas.length) return;
  const result = await api.pasteReply(lineas.join('\n'));
  if (result && result.ok) closeRuc();
  else {
    await navigator.clipboard.writeText(lineas.join('\n')).catch(() => {});
    $('ruc-state').textContent = 'Copiado: abre el chat y pégalo con Ctrl+V.';
  }
});

// -- Ticket: con el DNI escrito y el destinatario vacío, se busca el nombre y se llena solo --
let dniBuscado = '';
// Vale para el destinatario y para el segundo destinatario (opcional): sufijo '' o '2'.
const dniBuscados = { '': '', 2: '' };
function buscarNombreDelDni(n = '') {
  if (!ticketPanelOpen) return;
  const dni = $(`ticket-dni${n}`).value.replace(/\D/g, '');
  if (!/^\d{8}$/.test(dni) || $(`ticket-name${n}`).value.trim() || dni === dniBuscados[n]) return;
  dniBuscados[n] = dni;
  if (!n) dniBuscado = dni;
  $(`ticket-dni${n}-hint`).textContent = '🔎 Buscando el nombre…';
  api.buscarNombreDni(dni);
}
const dniTimers = {};
for (const n of ['', '2']) {
  $(`ticket-dni${n}`).addEventListener('input', () => {
    clearTimeout(dniTimers[n]);
    if (!/^\d{8}$/.test($(`ticket-dni${n}`).value.replace(/\D/g, ''))) $(`ticket-dni${n}-hint`).textContent = '';
    dniTimers[n] = setTimeout(() => buscarNombreDelDni(n), 700);
  });
}
api.onDniName(({ dni, name }) => {
  if (!ticketPanelOpen) return;
  for (const n of ['', '2']) {
    if ($(`ticket-dni${n}`).value.replace(/\D/g, '') !== dni) continue;
    if (!$(`ticket-name${n}`).value.trim()) {
      $(`ticket-name${n}`).value = name;
      $(`ticket-name${n}`).classList.add('auto');
      updateTicketPreview();
    }
    $(`ticket-dni${n}-hint`).textContent = '✓ Nombre encontrado por DNI: revísalo';
  }
});

// Ajustes que cambian después (por ejemplo, al elegir la carpeta compartida): se vuelve a dibujar la lista.
api.onSettingsRefresh(async () => {
  const panel = await api.settingsPanel();
  if (panel) {
    if (drawerOpen !== 'settings') openDrawer('settings');
    renderSettings(panel);
  }
});

// -- Constancia de pago recibido (imagen para el cliente). No imita el comprobante de Yape ni del banco:
//    dice claramente que la emite el negocio. --
let receiptBrand = null;
async function receiptBrandInfo() {
  if (receiptBrand) return receiptBrand;
  const list = await api.ticketProfiles().catch(() => []);
  const p = (list && list[0]) || {};
  receiptBrand = { name: p.name || '', logo: p.logoUrl || '' };
  setTimeout(() => { receiptBrand = null; }, 60000);
  return receiptBrand;
}
const cargarImagen = (src) => new Promise((resolve) => { if (!src) return resolve(null); const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(null); i.src = src; });
async function makePayReceipt(p) {
  const brand = await receiptBrandInfo();
  const W = 720;
  const H = 860;
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  const color = { Yape: ['#742284', '#a855f7'], Plin: ['#0e7490', '#06b6d4'], BBVA: ['#1d4ed8', '#0ea5e9'] }[p.app] || ['#4c1d95', '#7c3aed'];
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, color[0]);
  grad.addColorStop(1, color[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, 230);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.font = '700 46px Inter, "Segoe UI", sans-serif';
  g.fillText('✓ Pago recibido', W / 2, 105);
  g.font = '500 26px Inter, "Segoe UI", sans-serif';
  g.fillText('Constancia del negocio', W / 2, 155);
  g.fillStyle = '#111827';
  g.font = '800 92px Inter, "Segoe UI", sans-serif';
  g.fillText(`S/ ${Number(p.amount).toFixed(2)}`, W / 2, 360);
  const filas = [
    ['De', String(p.name || '').replace(/\s+/g, ' ')],
    ['Medio', p.app === 'BBVA' ? 'Plin / transferencia' : p.app],
    ['Fecha', new Date(p.at).toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })],
    ['Hora', new Date(p.at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })],
    ...(p.code ? [['Código de seguridad', p.code]] : []),
  ];
  g.textAlign = 'left';
  let y = 450;
  for (const [k, v] of filas) {
    g.fillStyle = '#6b7280';
    g.font = '500 26px Inter, "Segoe UI", sans-serif';
    g.fillText(k, 70, y);
    g.fillStyle = '#111827';
    g.font = '700 30px Inter, "Segoe UI", sans-serif';
    g.textAlign = 'right';
    g.fillText(v.length > 30 ? `${v.slice(0, 29)}…` : v, W - 70, y);
    g.textAlign = 'left';
    g.strokeStyle = '#e5e7eb';
    g.beginPath(); g.moveTo(70, y + 22); g.lineTo(W - 70, y + 22); g.stroke();
    y += 66;
  }
  const logo = await cargarImagen(brand.logo);
  g.textAlign = 'center';
  if (logo) {
    const h = 70;
    const w = Math.min(320, (logo.width / logo.height) * h);
    g.drawImage(logo, (W - w) / 2, H - 170, w, h);
  }
  g.fillStyle = '#6b7280';
  g.font = '500 24px Inter, "Segoe UI", sans-serif';
  g.fillText(brand.name ? `Gracias por tu compra · ${brand.name}` : 'Gracias por tu compra', W / 2, H - 60);
  return c.toDataURL('image/png');
}

// -- Agencias Shalom por lugar --
let agOpen = false;
let agResult = null;
let agDireccion = ''; // dirección del cliente (para poner primero la agencia que coincide)
// Shalom u Olva. Con el ticket abierto se elige sola según la empresa del ticket.
let agCarrier = 'Shalom';
let agTab = ''; // Olva: '' (todo), 'Tienda' o 'Agente'
function ponerCarrierAg(c) {
  agCarrier = c === 'Olva' ? 'Olva' : 'Shalom';
  const olva = agCarrier === 'Olva';
  for (const b of document.querySelectorAll('#ag-carrier button')) b.classList.toggle('on', b.dataset.c === agCarrier);
  $('ag-titulo').textContent = olva ? '🏢 Agencias Olva' : '🏢 Agencias Shalom';
  $('ag-ayuda').textContent = olva
    ? 'Escribe el departamento, provincia o distrito del cliente: salen las tiendas y los agentes de Olva con su horario (lista oficial de Olva, se actualiza sola).'
    : 'Escribe el departamento, provincia o distrito del cliente: las agencias aparecen al instante (lista oficial de Shalom, se actualiza sola cada día).';
  $('ag-tabs').hidden = !olva;
  if (olva) {
    api.olvaEstado().then((e) => {
      if (agCarrier !== 'Olva' || !e) return;
      const cuando = e.at ? `actualizada ${new Date(e.at).toDateString() === new Date().toDateString() ? 'hoy' : new Date(e.at).toLocaleDateString('es-PE')} ${new Date(e.at).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}` : 'incluida en la app (se actualiza sola desde Olva)';
      $('ag-info').textContent = `Lista oficial de Olva: ${e.total} (${e.tiendas} tiendas · ${e.agentes} agentes) · ${cuando.replace(/\.$/, "")}. "Abierto/Cerrado" es según su horario y la hora de ahora.`;
    }).catch(() => {});
  } else api.agenciasEstado().then((e) => { if (agCarrier === 'Shalom') pintarEstadoAgencias(e); });
}
for (const b of document.querySelectorAll('#ag-carrier button')) {
  b.addEventListener('click', () => {
    if (b.dataset.c === agCarrier) return;
    ponerCarrierAg(b.dataset.c);
    agResult = null;
    $('ag-list').replaceChildren();
    if ($('ag-lugar').value.trim().length >= 3) buscarAgencias(); else $('ag-state').textContent = '';
  });
}
for (const b of document.querySelectorAll('#ag-tabs button')) {
  b.addEventListener('click', () => {
    agTab = b.dataset.t;
    for (const x of document.querySelectorAll('#ag-tabs button')) x.classList.toggle('on', x === b);
    if (agResult && agResult.ok) pintarAgencias(agResult.lugar);
  });
}
// Estado de la lista completa: "501 agencias · actualizada hoy 08:15 · 2 nuevas, 1 cerrada" + Actualizar.
function pintarEstadoAgencias(e, verCambios = false) {
  const box = $('ag-info');
  box.replaceChildren();
  if (!e) {
    box.append('Lista completa de agencias: todavía no se descargó (se hace sola en segundo plano). ');
  } else {
    const dia = new Date(e.at).toDateString() === new Date().toDateString() ? 'hoy' : new Date(e.at).toLocaleDateString('es-PE');
    box.append(e.incluida
      ? `Lista oficial: ${e.total} agencias · del ${new Date(e.at).toLocaleDateString('es-PE')} (incluida en la app)`
      : `Lista oficial: ${e.total} agencias · actualizada ${dia} ${hhmm(e.at)}`);
    if (e.actualizando) box.append(' · actualizando en segundo plano…');
    else if (e.fallo) box.append(` · última actualización no se pudo (${e.fallo.error}, ${hhmm(e.fallo.at)}); se usa la lista anterior`);
    if (e.cambios) {
      const c = e.cambios;
      const t = [c.nNuevas && `${c.nNuevas} nueva${c.nNuevas === 1 ? '' : 's'}`, c.nCerradas && `${c.nCerradas} cerrada${c.nCerradas === 1 ? '' : 's'}`].filter(Boolean).join(', ');
      const ver = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn', textContent: `· últimos cambios: ${t}` });
      const det = Object.assign(document.createElement('div'), { className: 'ag-cambios' });
      det.hidden = !verCambios;
      for (const a of c.nuevas) det.append(Object.assign(document.createElement('div'), { textContent: `🆕 ${a.nombre} — ${a.direccion} (${a.dep})` }));
      for (const a of c.cerradas) det.append(Object.assign(document.createElement('div'), { textContent: `❌ ${a.nombre} — ${a.direccion} (${a.dep}) · ya no figura en la página de Shalom` }));
      ver.addEventListener('click', () => { det.hidden = !det.hidden; });
      box.append(' ', ver, det);
    }
  }
  const act = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn', textContent: '🔄 Actualizar ahora' });
  act.addEventListener('click', async () => {
    act.disabled = true;
    act.textContent = 'Actualizando la lista de todo el Perú con pesos y horarios… (unos 5 minutos)';
    pintarEstadoAgencias(await api.agenciasActualizar(), true);
  });
  box.append(' ', act);
}
api.onAgenciasEstado((e) => { if (agOpen && agCarrier === 'Shalom') pintarEstadoAgencias(e); });

function openAgencias(lugar, direccion = '', verCambios = false, carrier = '') {
  agDireccion = direccion || '';
  ponerCarrierAg(carrier || (ticketPanelOpen && ['Shalom', 'Olva'].includes(ticketCarrier) ? ticketCarrier : agCarrier));
  if (agCarrier === 'Shalom') api.agenciasEstado().then((e) => pintarEstadoAgencias(e, verCambios));
  if (state.locked || passwordMode) return;
  closeCoffee();
  if (drawerOpen) closeDrawer();
  $('ag-modal').hidden = false;
  if (!agOpen) api.setOverlay(true);
  agOpen = true;
  if (lugar) {
    $('ag-lugar').value = lugar;
    buscarAgencias();
  } else {
    setTimeout(() => $('ag-lugar').focus(), 50);
  }
}
function closeAgencias() {
  if (!agOpen) return;
  agOpen = false;
  $('ag-modal').hidden = true;
  api.setOverlay(false);
}
function marcadas() {
  return [...document.querySelectorAll('#ag-list input[type=checkbox]:checked')].map((c) => agResult.agencias[Number(c.dataset.i)]);
}
const AG_MAX = 30; // agencias por mensaje
function actualizarBotonAg() {
  const n = agResult && agResult.ok ? marcadas().length : 0;
  const total = Math.min(AG_MAX, document.querySelectorAll('#ag-list input[type=checkbox]').length);
  $('ag-paste').hidden = !n;
  $('ag-paste').textContent = `💬 Pegar ${n} agencia${n === 1 ? '' : 's'} en el chat`;
  $('ag-tools').hidden = total < 2;
  $('ag-all').textContent = n && n >= total ? '✖️ Quitar todas' : `☑️ Seleccionar todas (${total})`;
}
// Seleccionar todas / quitar todas (hasta 30 por mensaje).
$('ag-all').addEventListener('click', () => {
  const checks = [...document.querySelectorAll('#ag-list input[type=checkbox]')];
  const total = Math.min(AG_MAX, checks.length);
  const todas = marcadas().length >= total;
  checks.forEach((c, i) => { c.checked = !todas && i < AG_MAX; });
  actualizarBotonAg();
});
async function pegarAg(lista) {
  const r = agCarrier === 'Olva' ? await api.olvaPegar(agResult.lugar, lista) : await api.pegarAgencias(agResult.lugar, lista);
  if (r && r.ok && !r.copied) closeAgencias();
  else if (r && r.copied) $('ag-state').textContent = 'Copiado: abre el chat del cliente y pégalo con Ctrl+V.';
}
let agTurno = 0;
// auto = true: búsqueda mientras se escribe (solo en la lista guardada, al instante; no pregunta a Shalom).
async function buscarAgencias(auto = false) {
  const lugar = $('ag-lugar').value.trim();
  if (lugar.length < 3) { $('ag-state').textContent = 'Escribe al menos 3 letras.'; return; }
  const turno = ++agTurno;
  if (agCarrier === 'Olva') {
    const r = await api.olvaBuscar(lugar).catch(() => null);
    if (turno !== agTurno) return;
    agResult = r;
    pintarAgencias(lugar);
    return;
  }
  const largo = await api.agenciasTardara(lugar);
  if (turno !== agTurno) return;
  if (largo && auto) {
    $('ag-state').textContent = `"${lugar}": sigue escribiendo o pulsa Buscar para preguntar a la página de Shalom (máx. 8 s).`;
    $('ag-list').replaceChildren();
    $('ag-paste').hidden = true; $('ag-tools').hidden = true;
    return;
  }
  $('ag-go').disabled = true;
  const inicio = Date.now();
  const mostrar = () => {
    const s = Math.round((Date.now() - inicio) / 1000);
    $('ag-state').textContent = `🔎 Preguntando a la página de Shalom por ${lugar}… ${s} s (máx. 8 s)`;
  };
  if (largo) mostrar();
  const reloj = largo ? setInterval(mostrar, 1000) : 0;
  if (largo) { $('ag-list').replaceChildren(); $('ag-paste').hidden = true; $('ag-tools').hidden = true; }
  const r = await api.buscarAgencias(lugar);
  clearInterval(reloj);
  $('ag-go').disabled = false;
  if (turno !== agTurno) return;
  agResult = r;
  pintarAgencias(lugar);
  // Lo de la lista sale al instante; en segundo plano se pregunta a Shalom por agencias que falten (máx. 8 s).
  if (r && r.ok && r.agencias.some((x) => x.fuente === 'lista')) {
    const extra = await api.agenciasCompletar(lugar).catch(() => []);
    if (turno !== agTurno || !agOpen || !extra || !extra.length) return;
    const marcadasAntes = new Set(marcadas());
    agResult.agencias.push(...extra);
    pintarAgencias(lugar, marcadasAntes);
  }
}
// Olva: tiendas y agentes, con su horario y si está abierto ahora. Las pestañas Todo / Tiendas / Agentes filtran.
function pintarOlva(lugar) {
  const r = agResult;
  if (!r || !r.ok) { $('ag-list').replaceChildren(); $('ag-paste').hidden = true; $('ag-tools').hidden = true; $('ag-state').textContent = 'No se pudo buscar.'; return; }
  if (!r.agencias.length) { $('ag-list').replaceChildren(); $('ag-paste').hidden = true; $('ag-tools').hidden = true; $('ag-state').textContent = `No encontré agencias Olva para "${lugar}". Prueba con la provincia o el departamento.`; return; }
  const t = r.agencias.filter((a) => a.tipo === 'Tienda').length;
  const g = r.agencias.length - t;
  const c = r.cercanas;
  $('ag-state').textContent = (c
    ? `No hay agencia Olva en ${c.nombre} (${c.prov}, ${c.dep})${c.corregido ? ' — así lo entendí' : ''}. Estas son las más cercanas (km en línea recta).`
    : `${r.agencias.length} en ${r.lugar}${r.corregido ? ` (busqué "${r.corregido}")` : ''}: ${t} tienda${t === 1 ? '' : 's'} y ${g} agente${g === 1 ? '' : 's'}.`)
    + (agTab ? ` Mostrando solo ${agTab === 'Tienda' ? 'tiendas' : 'agentes'}.` : '');
  const paraTicket = ticketPanelOpen && ticketCarrier === 'Olva';
  const filas = r.agencias.map((a, i) => ({ a, i })).filter(({ a }) => !agTab || a.tipo === agTab);
  $('ag-list').replaceChildren(...filas.map(({ a, i }) => {
    const row = document.createElement('label');
    row.className = 'ag-row';
    const check = Object.assign(document.createElement('input'), { type: 'checkbox' });
    check.dataset.i = String(i);
    check.addEventListener('change', () => { if (marcadas().length > AG_MAX) check.checked = false; actualizarBotonAg(); });
    const text = document.createElement('div');
    text.append(Object.assign(document.createElement('b'), { textContent: a.nombre }));
    if (a.ubicacion) text.append(Object.assign(document.createElement('small'), { className: 'ag-ubic', textContent: `🗺️ ${a.ubicacion}` }));
    if (a.km) text.append(Object.assign(document.createElement('small'), { className: 'ag-ubic', textContent: `🚗 A unos ${a.km} km de ${c ? c.nombre : lugar}` }));
    text.append(Object.assign(document.createElement('small'), { textContent: `📍 ${a.direccion}` }));
    if (a.horario) text.append(Object.assign(document.createElement('small'), { textContent: `🕗 ${a.horario}` }));
    const chips = document.createElement('div');
    chips.className = 'ag-chips';
    chips.append(Object.assign(document.createElement('span'), { className: `ag-tipo${a.tipo === 'Agente' ? ' ag-agente' : ''}`, textContent: a.tipo === 'Agente' ? '🤝 Agente' : '🏬 Tienda' }));
    if (a.abierto === true) chips.append(Object.assign(document.createElement('span'), { className: 'ag-tipo ag-abierto', textContent: '● Abierto ahora' }));
    if (a.abierto === false) chips.append(Object.assign(document.createElement('span'), { className: 'ag-tipo ag-cerrado', textContent: `● Cerrado ahora${a.proxima ? ` · ${a.proxima}` : ''}` }));
    if (a.abierto === null) chips.append(Object.assign(document.createElement('span'), { className: 'ag-tipo', textContent: 'Horario no publicado' }));
    text.append(chips);
    if (paraTicket) {
      const usar = Object.assign(document.createElement('button'), { type: 'button', className: 'ag-uno ag-ticket', textContent: '🖨 Usar en el ticket', title: 'Poner esta agencia y su dirección en el ticket (recojo en agencia)' });
      usar.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); ponerAgenciaOlva(a); closeAgencias(); });
      text.append(usar);
    }
    const uno = Object.assign(document.createElement('button'), { type: 'button', className: 'ag-uno', textContent: '💬 Enviar', title: 'Pegar solo esta agencia en el chat' });
    uno.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); pegarAg([a]); });
    row.append(check, text, uno);
    return row;
  }));
  if (!filas.length) $('ag-state').textContent += ` No hay ${agTab === 'Tienda' ? 'tiendas' : 'agentes'} aquí: mira "Todo".`;
  actualizarBotonAg();
}
function pintarAgencias(lugar, marcadasAntes = null) {
  if (agCarrier === 'Olva') { pintarOlva(lugar); return; }
  if (!agResult || !agResult.ok || !agResult.agencias.length) { $('ag-list').replaceChildren(); $('ag-paste').hidden = true; $('ag-tools').hidden = true; }
  if (!agResult || !agResult.ok) {
    $('ag-state').textContent = 'No se pudo consultar la página de Shalom. Revisa tu internet e inténtalo de nuevo.';
    return;
  }
  if (!agResult.agencias.length) {
    $('ag-state').textContent = `No encontré agencias de Shalom para "${lugar}"${agResult.sinRespuesta ? ' (la página de Shalom no respondió en 8 s)' : ''}. Prueba con la provincia o el departamento.`;
    return;
  }
  // Con la dirección del cliente: primero la agencia cuya dirección se parece más (misma avenida, manzana…).
  const palabras = (s) => sinTildes(s).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((w) => w.length >= 2 && !['ref', 'referencia', 'de', 'la', 'el', 'los', 'las', 'del', 'con', 'entre', 'frente', 'nro', 'cdra', 'cuadra', 'cuadras', 'altura', 'al'].includes(w));
  const cliente = new Set(palabras(agDireccion));
  let cercana = -1;
  if (cliente.size && !marcadasAntes) {
    const puntaje = agResult.agencias.map((a) => palabras(a.direccion).filter((w) => cliente.has(w)).length);
    const max = Math.max(...puntaje);
    if (max >= 2) {
      cercana = puntaje.indexOf(max);
      const [a] = agResult.agencias.splice(cercana, 1);
      agResult.agencias.unshift(a);
      cercana = 0;
    }
  }
  const c = agResult.cercanas;
  $('ag-state').textContent = c
    ? `No hay agencia Shalom en ${c.nombre} (${c.prov}, ${c.dep})${c.corregido ? ' — así lo entendí' : ''}. Estas son las ${agResult.agencias.length} más cercanas (km en línea recta).${c.varios ? ' Hay varios lugares con ese nombre: escribe también la provincia o el departamento para precisar.' : ''}`
    : `${agResult.agencias.length} agencia${agResult.agencias.length === 1 ? '' : 's'} en ${agResult.lugar}.${agResult.corregido ? ` (Busqué "${agResult.corregido}")` : ''}${cercana === 0 ? ' La primera queda en la misma calle que el cliente.' : ''}`;
  $('ag-list').replaceChildren(...agResult.agencias.map((a, i) => {
    const row = document.createElement('label');
    row.className = 'ag-row';
    // Ninguna marcada al inicio: tú eliges una, varias o "Seleccionar todas".
    const check = Object.assign(document.createElement('input'), { type: 'checkbox', checked: marcadasAntes ? marcadasAntes.has(a) : false });
    check.dataset.i = String(i);
    check.addEventListener('change', () => {
      if (marcadas().length > AG_MAX) check.checked = false;
      actualizarBotonAg();
    });
    const text = document.createElement('div');
    text.append(Object.assign(document.createElement('b'), { textContent: a.nombre }));
    // Ubicación oficial sin el nombre de la agencia ("Lima / Cañete / Mala").
    const ubic = String(a.ubicacion || '').split('/').map((x) => x.trim()).filter(Boolean);
    if (ubic.length >= 4) ubic.pop();
    if (ubic.length) text.append(Object.assign(document.createElement('small'), { className: 'ag-ubic', textContent: `🗺️ ${ubic.join(' / ')}` }));
    if (a.km && c) text.append(Object.assign(document.createElement('small'), { className: 'ag-ubic', textContent: `🚗 A unos ${a.km} km de ${c.nombre}` }));
    text.append(Object.assign(document.createElement('small'), { textContent: `📍 ${a.direccion}` }));
    const kg = (t) => String(t || '').toLowerCase().replace(/\bm3\b/g, 'm³');
    if (a.envia || a.recibe) text.append(Object.assign(document.createElement('small'), { className: 'ag-peso', textContent: `⚖️ ${[a.envia && `Envía ${kg(a.envia)}`, a.recibe && `Recibe ${kg(a.recibe)}`].filter(Boolean).join(' · ')}` }));
    if (Array.isArray(a.horario) && a.horario.length) text.append(Object.assign(document.createElement('small'), { textContent: `🕗 ${a.horario.join(' · ').toLowerCase()}` }));
    if (a.nueva) text.append(Object.assign(document.createElement('span'), { className: 'ag-tipo ag-nueva', textContent: '🆕 Agencia nueva' }));
    if (a.tipo) text.append(Object.assign(document.createElement('span'), { className: 'ag-tipo', textContent: a.tipo }));
    if (a.fuente === 'shalom' && marcadasAntes) text.append(Object.assign(document.createElement('span'), { className: 'ag-tipo', textContent: '➕ Encontrada en la página de Shalom' }));
    if (a.fuente === 'direccion' && !a.ubicacion) text.append(Object.assign(document.createElement('span'), { className: 'ag-tipo', textContent: 'Por su dirección' }));
    if (i === 0 && cercana === 0) text.append(Object.assign(document.createElement('span'), { className: 'ag-tipo ag-cerca', textContent: '📍 Cerca de la dirección del cliente' }));
    // Directo: pega solo esta agencia en el chat (tú presionas Enter).
    const uno = Object.assign(document.createElement('button'), { type: 'button', className: 'ag-uno', textContent: '💬 Enviar', title: 'Pegar solo esta agencia en el chat' });
    uno.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); pegarAg([a]); });
    row.append(check, text, uno);
    return row;
  }));
  actualizarBotonAg();
}
$('ag-form').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(agTecleo); buscarAgencias(); });
// Resultados automáticos mientras se escribe (desde la lista guardada, al instante).
let agTecleo = 0;
$('ag-lugar').addEventListener('input', () => {
  clearTimeout(agTecleo);
  agTecleo = setTimeout(() => { if ($('ag-lugar').value.trim().length >= 3) buscarAgencias(true); }, 350);
});
$('ag-paste').addEventListener('click', () => pegarAg(marcadas()));
$('ag-close').addEventListener('click', closeAgencias);
// La ventana de agencias se puede mover arrastrando el título (doble clic la vuelve al centro).
(() => {
  const card = $('ag-form');
  const titulo = card.querySelector('h2');
  let dx = 0; let dy = 0; let inicio = null;
  const mover = () => { card.style.transform = dx || dy ? `translate(${dx}px, ${dy}px)` : ''; };
  titulo.title = 'Arrastra para mover · doble clic para centrar';
  titulo.addEventListener('pointerdown', (e) => {
    inicio = { x: e.clientX - dx, y: e.clientY - dy };
    titulo.setPointerCapture(e.pointerId);
  });
  titulo.addEventListener('pointermove', (e) => {
    if (!inicio) return;
    // Siempre queda a la vista al menos el título.
    const { innerWidth: w, innerHeight: h } = window;
    dx = Math.max(-w / 2 + 80, Math.min(w / 2 - 80, e.clientX - inicio.x));
    dy = Math.max(-(h - card.offsetHeight) / 2 - 10, Math.min(h / 2 - 60, e.clientY - inicio.y));
    mover();
  });
  titulo.addEventListener('pointerup', () => { inicio = null; });
  titulo.addEventListener('dblclick', () => { dx = 0; dy = 0; mover(); });
})();
$('ag-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAgencias(); });
api.onAgencias((d) => openAgencias(d && d.lugar, d && d.direccion, Boolean(d && d.cambios), (d && d.carrier) || ''));

// -- Mapa de tus ventas (departamentos según los tickets impresos) --
let mapaOpen = false;
let mapaPeriodo = 'mes';
let mapaSel = '';
const mapaNorm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function mapaColor(f) {
  // De lila claro (pocos envíos) a morado intenso (muchos).
  const a = [237, 233, 254];
  const b = [109, 40, 217];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(',')})`;
}
async function pintarMapa() {
  const d = await api.mapaDatos(mapaPeriodo);
  if (!d) return;
  document.querySelectorAll('#mapa-periodos button').forEach((b) => b.classList.toggle('on', b.dataset.p === mapaPeriodo));
  const r = d.resumen;
  const porDep = new Map(r.deps.map((x) => [mapaNorm(x.dep), x]));
  const max = Math.max(1, ...r.deps.filter((x) => x.dep !== 'Sin reconocer').map((x) => x.n));
  // Mapa
  const box = $('mapa-svg');
  box.replaceChildren();
  if (d.forma) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${d.forma.w} ${d.forma.h}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Mapa del Perú por departamentos');
    for (const [dep, dpath] of Object.entries(d.forma.paths)) {
      const x = porDep.get(mapaNorm(dep));
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', dpath);
      p.setAttribute('fill', x ? mapaColor(0.18 + 0.82 * (x.n / max)) : '#e5e7eb');
      if (mapaNorm(dep) === mapaNorm(mapaSel)) p.classList.add('sel');
      const t = document.createElementNS(ns, 'title');
      t.textContent = `${dep}: ${x ? x.n : 0} envío${x && x.n === 1 ? '' : 's'}`;
      p.append(t);
      p.addEventListener('click', () => { mapaSel = mapaNorm(mapaSel) === mapaNorm(dep) ? '' : dep; pintarMapa(); });
      svg.append(p);
    }
    box.append(svg);
  }
  // Total y ranking
  const nombres = { mes: 'este mes', anterior: 'el mes pasado', '3m': 'los últimos 3 meses', ano: 'los últimos 12 meses', todo: 'todo el tiempo' };
  const reconocidos = r.deps.filter((x) => x.dep !== 'Sin reconocer');
  $('mapa-total').replaceChildren(
    Object.assign(document.createElement('b'), { textContent: `${r.total} envío${r.total === 1 ? '' : 's'}` }),
    `en ${nombres[mapaPeriodo]} · ${reconocidos.length} departamento${reconocidos.length === 1 ? '' : 's'}`,
  );
  const lista = $('mapa-ranking');
  if (!r.deps.length) {
    lista.replaceChildren(Object.assign(document.createElement('div'), { className: 'mapa-vacio', textContent: 'Todavía no hay envíos en este periodo. Cada ticket que imprimas suma a su departamento.' }));
    return;
  }
  lista.replaceChildren(...r.deps.map((x, i) => {
    const fila = document.createElement('div');
    fila.className = `mapa-fila${mapaNorm(x.dep) === mapaNorm(mapaSel) ? ' sel' : ''}`;
    const pct = r.total ? Math.round((x.n / r.total) * 100) : 0;
    fila.append(
      Object.assign(document.createElement('b'), { textContent: `${x.dep === 'Sin reconocer' ? '❔' : `${i + 1}.`} ${x.dep}` }),
      Object.assign(document.createElement('span'), { textContent: `${x.n} · ${pct}%` }),
    );
    const barra = document.createElement('div');
    barra.className = 'barra';
    const relleno = document.createElement('i');
    relleno.style.width = `${Math.max(3, (x.n / Math.max(1, r.deps[0].n)) * 100)}%`;
    barra.append(relleno);
    fila.append(barra);
    if (x.provincias.length && (mapaNorm(x.dep) === mapaNorm(mapaSel) || i < 3)) {
      fila.append(Object.assign(document.createElement('small'), { textContent: x.provincias.map((p) => `${p.nombre} (${p.n})`).join(' · ') }));
    }
    if (x.dep === 'Sin reconocer') fila.append(Object.assign(document.createElement('small'), { textContent: 'Tickets sin destino claro (escribe la agencia o la ciudad en "Destino").' }));
    fila.addEventListener('click', () => { mapaSel = mapaNorm(mapaSel) === mapaNorm(x.dep) ? '' : x.dep; pintarMapa(); });
    return fila;
  }));
  const sel = lista.querySelector('.mapa-fila.sel');
  if (sel) sel.scrollIntoView({ block: 'nearest' });
}
function openMapa() {
  if (state.locked || passwordMode) return;
  closeCoffee();
  if (drawerOpen) closeDrawer();
  $('mapa-modal').hidden = false;
  if (!mapaOpen) api.setOverlay(true);
  mapaOpen = true;
  pintarMapa();
}
function closeMapa() {
  if (!mapaOpen) return;
  mapaOpen = false;
  $('mapa-modal').hidden = true;
  api.setOverlay(false);
}
document.querySelectorAll('#mapa-periodos button').forEach((b) => b.addEventListener('click', () => { mapaPeriodo = b.dataset.p; pintarMapa(); }));
$('mapa-close').addEventListener('click', closeMapa);
$('mapa-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMapa(); });
$('mapa-modal').addEventListener('click', (e) => { if (e.target === $('mapa-modal')) closeMapa(); });
api.onMapaVentas(openMapa);

// -- Paneles a la derecha: la guía de venta convive con el ticket y el registro de venta --
// Cada panel pide su ancho; el área de los chats se achica por el más ancho que esté abierto.
const panelPedidos = { otro: 0, guia: 0 };
function pedirPanel(quien, ancho) {
  panelPedidos[quien] = Math.max(0, Number(ancho) || 0);
  api.setPanel(Math.max(...Object.values(panelPedidos)));
}

// -- Modo vendedor nuevo: guía paso a paso al costado del chat --
let guiaDatos = null;          // { on, pasos, acciones, base }
let guiaChat = { chat: '' };   // chat que se está atendiendo
let guiaAbierto = -1;          // paso desplegado a mano
let guiaTimer = 0;
const GUIA_KEY = 'guia-progreso';
function guiaProgreso() {
  try { return JSON.parse(localStorage.getItem(GUIA_KEY) || '{}') || {}; } catch { return {}; }
}
function guiaGuardar(p) {
  // Se olvida lo de hace más de 3 días.
  const limite = Date.now() - 3 * 86400000;
  for (const k of Object.keys(p)) if (!p[k] || p[k].at < limite) delete p[k];
  try { localStorage.setItem(GUIA_KEY, JSON.stringify(p)); } catch { /* sin almacenamiento */ }
}
const guiaClave = () => (guiaChat.chat ? `${guiaChat.accountId}|${guiaChat.chat.toLowerCase()}` : '');
function guiaHechos() {
  const k = guiaClave();
  const p = guiaProgreso();
  const hechos = new Set(k && p[k] ? p[k].hechos : []);
  // Pasos que MultiChat ya sabe que se hicieron: pago recibido de ese chat y ticket impreso.
  guiaDatos.pasos.forEach((paso, i) => {
    if (guiaChat.pagado && paso.accion === 'pagos') hechos.add(i);
    if (guiaChat.impreso && paso.accion === 'ticket') hechos.add(i);
  });
  return hechos;
}
function guiaMarcar(i, hecho) {
  const k = guiaClave();
  if (!k) return;
  const p = guiaProgreso();
  const set = new Set(p[k] ? p[k].hechos : []);
  if (hecho) set.add(i); else set.delete(i);
  p[k] = { hechos: [...set], at: Date.now() };
  guiaGuardar(p);
  guiaAbierto = -1;
  pintarGuia();
}
const GUIA_BOTON = {
  texto: '💬 Pegar mensaje', respuestas: '⚡ Respuestas rápidas', opciones: '🚚 Pegar opciones de envío',
  agencias: '🏢 Buscar agencias', formulario: '📝 Pegar formulario', pagos: '💳 Ver pagos de hoy',
  verificar: '🛡️ Verificar captura copiada', ticket: '🖨️ Abrir ticket',
};
function pintarGuia() {
  if (!guiaDatos) return;
  const pasos = guiaDatos.pasos;
  const hechos = guiaHechos();
  const actual = pasos.findIndex((_p, i) => !hechos.has(i));
  $('guia-chat').replaceChildren();
  if (guiaChat.chat) $('guia-chat').append('Atendiendo a ', Object.assign(document.createElement('b'), { textContent: guiaChat.chat }), ` · paso ${actual < 0 ? pasos.length : actual + 1} de ${pasos.length}`);
  else $('guia-chat').append('Abre el chat de un cliente para empezar. Cada cliente lleva su propio avance.');
  $('guia-barra').style.width = `${Math.round((hechos.size / Math.max(1, pasos.length)) * 100)}%`;
  $('guia-pasos').replaceChildren(...pasos.map((paso, i) => {
    const li = document.createElement('li');
    const hecho = hechos.has(i);
    li.className = `guia-paso${hecho ? ' hecho' : ''}${i === actual && guiaChat.chat ? ' actual' : ''}${i === guiaAbierto ? ' abierto' : ''}`;
    const fila = document.createElement('div');
    fila.className = 'fila';
    const check = Object.assign(document.createElement('button'), { type: 'button', className: 'check', textContent: hecho ? '✓' : '', title: hecho ? 'Marcar como pendiente' : 'Marcar como hecho' });
    check.addEventListener('click', (e) => { e.stopPropagation(); guiaMarcar(i, !hecho); });
    fila.append(check, Object.assign(document.createElement('span'), { className: 'titulo', textContent: paso.titulo }));
    fila.addEventListener('click', () => { guiaAbierto = guiaAbierto === i ? -1 : i; pintarGuia(); });
    const det = document.createElement('div');
    det.className = 'det';
    if (paso.consejo) det.append(Object.assign(document.createElement('div'), { className: 'consejo', textContent: `💡 ${paso.consejo}` }));
    if (paso.texto) det.append(Object.assign(document.createElement('div'), { className: 'mensaje', textContent: paso.texto }));
    if ((paso.accion === 'pagos' && guiaChat.pagado) || (paso.accion === 'ticket' && guiaChat.impreso)) {
      det.append(Object.assign(document.createElement('div'), { className: 'guia-auto', textContent: paso.accion === 'pagos' ? '✓ MultiChat ya recibió un pago de este chat hoy.' : '✓ Ya se imprimió un ticket de este chat hoy.' }));
    }
    const botones = document.createElement('div');
    botones.className = 'botones';
    const etiqueta = GUIA_BOTON[paso.accion];
    if (etiqueta && (paso.accion !== 'texto' || paso.texto)) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'primary', textContent: etiqueta });
      b.addEventListener('click', async () => {
        if (paso.accion === 'texto') await api.pasteReply(paso.texto);
        else await api.guiaAccion(paso.accion);
        // Pegar un mensaje cuenta como hecho (el vendedor igual lo revisa y envía con Enter).
        if (['texto', 'opciones', 'formulario'].includes(paso.accion)) guiaMarcar(i, true);
      });
      botones.append(b);
    }
    if (!hecho) {
      const listo = Object.assign(document.createElement('button'), { type: 'button', textContent: '✓ Listo, siguiente' });
      listo.addEventListener('click', () => guiaMarcar(i, true));
      botones.append(listo);
    }
    det.append(botones);
    li.append(fila, det);
    return li;
  }));
  const actualEl = $('guia-pasos').querySelector('.guia-paso.actual');
  if (actualEl) actualEl.scrollIntoView({ block: 'nearest' });
}
async function revisarChatGuia() {
  if ($('guia-panel').hidden || document.hidden) return;
  const c = await api.guiaChat().catch(() => null);
  if (!c) return;
  const cambio = c.chat !== guiaChat.chat || c.accountId !== guiaChat.accountId || c.pagado !== guiaChat.pagado || c.impreso !== guiaChat.impreso;
  guiaChat = c;
  if (cambio) { guiaAbierto = -1; pintarGuia(); }
}
async function abrirGuia() {
  guiaDatos = await api.guiaGet();
  if (!guiaDatos) return;
  if (drawerOpen) closeDrawer();
  await api.guiaOn(true);
  $('guia-panel').hidden = false;
  pedirPanel('guia', 300);
  pintarGuia();
  revisarChatGuia();
  clearInterval(guiaTimer);
  guiaTimer = setInterval(revisarChatGuia, 3000); // liviano: solo lee el nombre del chat abierto
}
function cerrarGuia() {
  $('guia-panel').hidden = true;
  clearInterval(guiaTimer);
  pedirPanel('guia', 0);
  api.guiaOn(false);
}
$('guia-close').addEventListener('click', cerrarGuia);
$('guia-reiniciar').addEventListener('click', () => {
  const k = guiaClave();
  if (!k) return;
  const p = guiaProgreso();
  delete p[k];
  guiaGuardar(p);
  pintarGuia();
});
api.onGuia(() => ($('guia-panel').hidden ? abrirGuia() : cerrarGuia()));
api.guiaGet().then((d) => { if (d && d.on) abrirGuia(); });

// Editor de pasos (el dueño escribe cómo se atiende en su negocio).
let guiaEdit = [];
function pintarEditorGuia() {
  const lista = $('guia-edit-lista');
  lista.replaceChildren(...guiaEdit.map((p, i) => {
    const box = document.createElement('div');
    box.className = 'guia-edit-paso';
    const campo = (etiqueta, el, ancho = false) => {
      const l = document.createElement('label');
      if (ancho) l.className = 'ancho';
      l.append(etiqueta, el);
      return l;
    };
    const titulo = Object.assign(document.createElement('input'), { value: p.titulo, maxLength: 60, placeholder: 'Ej.: 👋 Saludar' });
    titulo.addEventListener('input', () => { p.titulo = titulo.value; });
    const accion = document.createElement('select');
    for (const [k, v] of Object.entries(guiaDatos.acciones)) accion.append(new Option(v || 'Sin botón (solo consejo)', k, false, k === p.accion));
    accion.addEventListener('change', () => { p.accion = accion.value; });
    const consejo = Object.assign(document.createElement('textarea'), { value: p.consejo, maxLength: 400, placeholder: 'Qué debe hacer o tener en cuenta el vendedor' });
    consejo.addEventListener('input', () => { p.consejo = consejo.value; });
    const texto = Object.assign(document.createElement('textarea'), { value: p.texto, maxLength: 2000, placeholder: 'Mensaje para pegar en el chat (para el botón "Pegar mensaje")' });
    texto.addEventListener('input', () => { p.texto = texto.value; });
    const quitar = Object.assign(document.createElement('button'), { type: 'button', className: 'link-btn quitar', textContent: '🗑 Quitar este paso' });
    quitar.addEventListener('click', () => { guiaEdit.splice(i, 1); pintarEditorGuia(); });
    box.append(campo(`Paso ${i + 1}`, titulo), campo('Botón', accion), campo('Consejo', consejo, true), campo('Mensaje', texto, true), quitar);
    return box;
  }));
}
$('guia-editar').addEventListener('click', () => {
  guiaEdit = guiaDatos.pasos.map((p) => ({ ...p }));
  pintarEditorGuia();
  $('guia-edit-modal').hidden = false;
  api.setOverlay(true);
});
const cerrarEditorGuia = () => { $('guia-edit-modal').hidden = true; api.setOverlay(false); };
$('guia-edit-cancel').addEventListener('click', cerrarEditorGuia);
$('guia-edit-add').addEventListener('click', () => {
  if (guiaEdit.length >= 15) return;
  guiaEdit.push({ titulo: '', consejo: '', texto: '', accion: 'texto' });
  pintarEditorGuia();
  $('guia-edit-lista').lastElementChild.scrollIntoView({ block: 'nearest' });
});
$('guia-edit-base').addEventListener('click', () => { guiaEdit = guiaDatos.base.map((p) => ({ ...p })); pintarEditorGuia(); });
$('guia-edit-save').addEventListener('click', async () => {
  const r = await api.guiaSave(guiaEdit);
  if (r && r.ok) guiaDatos.pasos = r.pasos;
  cerrarEditorGuia();
  pintarGuia();
});

// ---------- Buscador rápido (Ctrl + K) ----------
// Se escribe lo que se quiere hacer y Enter: abre la ventana, va a la cuenta, pega una respuesta rápida, copia el
// N° de operación de un pago… Todo lo que pega queda en el chat para que tú presiones Enter.
let palOpen = false;
let palDatos = { cuentas: [], plantillas: [], pagos: [], impresiones: [] };
let palItems = [];
let palSel = 0;
const palNorm = (s) => sinTildes(s).replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
const palHaz = (id) => () => api.settingsDo(id);
const PAL_COMANDOS = [
  ['🖨', 'Nuevo ticket de envío', 'imprimir etiqueta shalom olva envio', () => openTicketPanel({})],
  ['🏢', 'Agencias Shalom', 'buscar agencia lugar', () => openAgencias('', '', false, 'Shalom')],
  ['🧾', 'Boleta o factura (facturación)', 'boleta factura rapifac comprobante emitir facturacion', () => openBoleta(0)],
  ['🏢', 'Agencias Olva (tiendas y agentes)', 'buscar agencia olva agente tienda lugar', () => openAgencias('', '', false, 'Olva')],
  ['💰', 'Pagos de hoy', 'yape plin cobros dinero caja', () => openDrawer('pay')],
  ['🧾', 'Impresiones de hoy', 'tickets impresos reimprimir', () => openDrawer('prints')],
  ['🚚', 'Avisar envío al cliente (guía)', 'enviado guia orden codigo despacho aviso', () => abrirAvisoEnvio({})],
  ['🛡️', 'Verificar pago (captura del cliente)', 'comprobante yape falso verificar', palHaz('verifyPayment')],
  ['🔎', 'Consultar RUC o DNI', 'sunat ruc dni factura boleta', palHaz('rucSunat')],
  ['📈', 'Ventas', 'registrar venta resumen', palHaz('sales')],
  ['📦', 'Envíos pendientes', 'rastrear despacho seguimiento', palHaz('shipments')],
  ['🗺️', 'Mapa de tus ventas', 'departamentos mapa', palHaz('mapaVentas')],
  ['🎓', 'Modo vendedor nuevo (guía)', 'pasos guia vendedor', palHaz('guia')],
  ['🎨', 'Creador de estados y ofertas', 'flyer imagen oferta estado', palHaz('flyer')],
  ['✨', 'Asistente con IA', 'ia respuesta sugerir', palHaz('assistant')],
  ['⏰', 'Recordatorios', 'recordar alarma', palHaz('remindersList')],
  ['⚡', 'Insertar respuesta rápida', 'plantillas mensajes rapidas', () => api.quickMenu()],
  ['💬', 'Administrar respuestas rápidas', 'plantillas mensajes', palHaz('templates')],
  ['📋', 'Formularios de envío', 'pedir datos formulario', palHaz('forms')],
  ['🏷️', 'Remitentes de tickets', 'empresa logo remitente', palHaz('ticketProfiles')],
  ['⚙️', 'Configuración', 'ajustes opciones settings', () => openDrawer('settings')],
  ['🌙', 'Cambiar modo claro / oscuro', 'tema oscuro claro noche', palHaz('themeToggle')],
  ['🔕', 'No molestar (activar / quitar)', 'silencio sonido', palHaz('dndToggle')],
  ['🔒', 'Bloquear MultiChat', 'contraseña bloquear', palHaz('lockNow')],
  ['🔄', 'Buscar actualizaciones', 'version actualizar', palHaz('checkUpdates')],
  ['ℹ️', 'Novedades y acerca de', 'novedades version acerca', () => openDrawer('about')],
].map(([ico, label, extra, run]) => ({ ico, label, grupo: 'Acción', clave: palNorm(`${label} ${extra}`), run }));

async function abrirPaleta() {
  if (state.locked || passwordMode) return;
  if (palOpen) { $('pal-input').select(); return; }
  closeCoffee();
  if (drawerOpen) closeDrawer();
  if (agOpen) closeAgencias();
  palOpen = true;
  $('pal-modal').hidden = false;
  api.setOverlay(true);
  $('pal-input').value = '';
  $('pal-input').placeholder = '¿Qué quieres hacer? Ej.: ticket, agencias Huancayo, pagos, María, 20601234567';
  palSel = 0;
  pintarPaleta();
  setTimeout(() => $('pal-input').focus(), 30);
  const [cuentas, plantillas, pagos, impresiones] = await Promise.all([
    api.paletteAccounts().catch(() => []), api.getTemplates().catch(() => []),
    api.paymentsState().then((d) => d.today || []).catch(() => []), api.printsState().then((d) => d.list || []).catch(() => []),
  ]);
  palDatos = { cuentas, plantillas, pagos, impresiones };
  if (palOpen) pintarPaleta();
}
function cerrarPaleta() {
  if (!palOpen) return;
  palOpen = false;
  $('pal-modal').hidden = true;
  api.setOverlay(false);
}
async function copiarTexto(t) {
  await navigator.clipboard.writeText(t).catch(() => {});
}
function itemsPaleta(q) {
  const n = palNorm(q);
  const palabras = n.split(' ').filter(Boolean);
  const coincide = (clave) => palabras.every((w) => clave.includes(w));
  const items = [];
  const digitos = q.replace(/\D/g, '');
  // Atajos con lo escrito: "agencias Huancayo", un RUC (11 dígitos) o DNI (8 dígitos).
  const lugar = /^(agencias?|shalom|agencia shalom)\s+(.{3,})$/i.exec(q.trim());
  if (lugar) items.push({ ico: '🏢', label: `Agencias Shalom en ${lugar[2]}`, grupo: 'Buscar', run: () => openAgencias(lugar[2], '', false, 'Shalom') });
  if (lugar) items.push({ ico: '🏢', label: `Agencias Olva en ${lugar[2]}`, grupo: 'Buscar', run: () => openAgencias(lugar[2], '', false, 'Olva') });
  if (/^\d{8}$|^\d{11}$/.test(q.trim())) {
    items.push({ ico: '🔎', label: `Consultar ${digitos.length === 11 ? 'RUC' : 'DNI'} ${digitos}`, grupo: 'SUNAT', run: () => { api.settingsDo('rucSunat'); setTimeout(() => { $('ruc-num').value = digitos; $('ruc-form').requestSubmit(); }, 150); } });
  }
  if (!palabras.length) return [...items, ...PAL_COMANDOS.slice(0, 8)];
  for (const c of PAL_COMANDOS) if (coincide(c.clave)) items.push(c);
  for (const a of palDatos.cuentas) {
    if (coincide(palNorm(`${a.name} ${a.service} ir cuenta`))) items.push({ ico: '💬', label: `Ir a ${a.name}`, grupo: 'Cuenta', run: () => api.select(a.id) });
  }
  palDatos.plantillas.forEach((t, i) => {
    if (coincide(palNorm(`${t.title} ${t.text} respuesta`))) items.push({ ico: '⚡', label: t.title, sub: String(t.text).replace(/\s+/g, ' ').slice(0, 60), grupo: 'Pegar en el chat', run: () => api.templateInsert(i) });
  });
  for (const p of palDatos.pagos.slice().reverse()) {
    const clave = palNorm(`${p.name} ${p.app} pago ${p.amount} ${p.amount.toFixed(2)} ${p.operation || ''} ${p.code || ''}`);
    if (!coincide(clave) && !(digitos.length >= 4 && String(p.operation || '').includes(digitos))) continue;
    items.push(p.operation
      ? { ico: '📋', label: `${p.name} · ${p.app === 'BBVA' ? 'Plin' : p.app} S/ ${p.amount.toFixed(2)}`, sub: `copiar N° op. ${p.operation}`, grupo: `Pago ${hhmm(p.at)}`, run: () => copiarTexto(p.operation), aviso: `✓ Copiado el N° de operación ${p.operation}` }
      : { ico: '💰', label: `${p.name} · ${p.app === 'BBVA' ? 'Plin' : p.app} S/ ${p.amount.toFixed(2)}`, sub: 'ver en Pagos de hoy', grupo: `Pago ${hhmm(p.at)}`, run: () => openDrawer('pay') });
  }
  for (const p of palDatos.impresiones) {
    if (!coincide(palNorm(`${p.name} ${p.dni} ${p.phone} ${p.place} ${p.carrier} ${p.orderNumber || ''} ${p.operation || ''} ticket`))) continue;
    items.push({ ico: '🧾', label: `${p.name} · ${p.carrier}`, sub: p.place, grupo: `Ticket ${hhmm(p.at)}`, run: async () => {
      const saved = await api.getPrint(p.id);
      if (saved) openTicketPanel({ channel: saved.ticket.channel || 'WhatsApp', prefill: saved.ticket, editPrint: { id: saved.id, at: saved.at } });
    } });
  }
  return items.slice(0, 40);
}
function pintarPaleta() {
  palItems = itemsPaleta($('pal-input').value);
  palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
  $('pal-list').replaceChildren(...(palItems.length ? palItems.map((it, i) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: `pal-item${i === palSel ? ' on' : ''}` });
    const txt = Object.assign(document.createElement('span'), { className: 'pal-txt', textContent: it.label });
    if (it.sub) txt.append(Object.assign(document.createElement('small'), { textContent: it.sub }));
    b.append(Object.assign(document.createElement('span'), { className: 'pal-ico', textContent: it.ico }), txt, Object.assign(document.createElement('span'), { className: 'pal-grupo', textContent: it.grupo }));
    b.addEventListener('mousemove', () => { if (palSel !== i) { palSel = i; marcarPaleta(); } });
    b.addEventListener('click', () => ejecutarPaleta(i));
    return b;
  }) : [Object.assign(document.createElement('p'), { className: 'pal-hint', textContent: 'Nada con ese nombre. Prueba: ticket, agencias Huancayo, pagos, el nombre de un cliente o un RUC.' })]));
}
function marcarPaleta() {
  [...$('pal-list').children].forEach((el, i) => el.classList.toggle('on', i === palSel));
  const el = $('pal-list').children[palSel];
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
}
async function ejecutarPaleta(i) {
  const it = palItems[i];
  if (!it) return;
  if (it.aviso) {
    await it.run();
    $('pal-input').value = '';
    $('pal-input').placeholder = it.aviso;
    pintarPaleta();
    setTimeout(cerrarPaleta, 900);
    return;
  }
  cerrarPaleta();
  it.run();
}
$('pal-input').addEventListener('input', () => { palSel = 0; pintarPaleta(); });
$('pal-input').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); marcarPaleta(); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(0, palSel - 1); marcarPaleta(); }
  else if (e.key === 'Enter') { e.preventDefault(); ejecutarPaleta(palSel); }
  else if (e.key === 'Escape') { e.preventDefault(); cerrarPaleta(); }
});
$('pal-modal').addEventListener('click', (e) => { if (e.target === $('pal-modal')) cerrarPaleta(); });
api.onPalette(() => (palOpen ? cerrarPaleta() : abrirPaleta()));
$('pal-btn').addEventListener('click', () => (palOpen ? cerrarPaleta() : abrirPaleta()));

// ---------- Avisar al cliente que su pedido fue enviado ----------
// Con la foto de la guía de Shalom (clic derecho en la foto → Avisar…, o copiándola) se leen el N° de orden y el
// código; el cliente se elige entre los tickets impresos hoy (se sugiere por el nombre de la guía). El mensaje se
// pega en su chat y tú presionas Enter.
let envOpen = false;
let envLista = [];
let envEditado = false;
function envMensaje() {
  const p = envLista.find((x) => x.id === $('env-ticket').value);
  const orden = $('env-orden').value.trim();
  const codigo = $('env-codigo').value.trim().toUpperCase();
  const nombre = p && p.name ? p.name.trim().split(/\s+/)[0] : '';
  const empresa = p ? p.carrier : 'Shalom';
  const l = [`🚚 *¡Tu pedido ya fue enviado!* 📦`, '', `${nombre ? `Hola ${nombre.charAt(0).toUpperCase()}${nombre.slice(1).toLowerCase()}, tu` : 'Tu'} pedido salió por *${empresa}*.`, ''];
  if (orden) l.push(`🧾 *N° de orden:* ${orden}`);
  if (codigo) l.push(`🔑 *Código:* ${codigo}`);
  if (p && empresa === 'Shalom') {
    const ag = String(p.destination || p.agent || '').split('/').map((x) => x.trim()).filter(Boolean);
    if (ag.length) l.push(`🏢 *Agencia:* ${ag[ag.length - 1]}${ag.length > 1 ? ` (${ag.slice(0, -1).filter((x, i, a) => a.indexOf(x) === i).join(' / ')})` : ''}`);
    if (p.address) l.push(`📍 ${p.address}`);
    l.push('', 'Para recogerlo lleva tu DNI y este código. ¡Gracias por tu compra! 😊');
  } else if (p && empresa === 'Olva' && p.olvaMode === 'agencia') {
    if (p.agent) l.push(`🏢 *Agencia Olva:* ${p.agent}`);
    if (p.address) l.push(`📍 ${p.address}`);
    l.push('', 'Para recogerlo lleva tu DNI. ¡Gracias por tu compra! 😊');
  } else {
    if (p && p.address) l.push(`🏠 *Dirección:* ${p.address}`);
    l.push('', 'Te avisaremos cualquier novedad. ¡Gracias por tu compra! 😊');
  }
  return l.join('\n');
}
function envPintarMensaje() {
  if (!envEditado) $('env-msg').value = envMensaje();
}
async function abrirAvisoEnvio(d = {}) {
  if (state.locked || passwordMode) return;
  if (drawerOpen) closeDrawer();
  if (!envOpen) api.setOverlay(true);
  envOpen = true;
  $('env-modal').hidden = false;
  if (d.leyendo) { $('env-state').textContent = '📷 Leyendo la guía…'; return; }
  envLista = d.lista || await api.envioTickets().catch(() => []);
  $('env-ticket').replaceChildren(new Option('— Elige el cliente —', ''), ...envLista.map((p) => new Option(`${p.name} · ${p.carrier} · ${hhmm(p.at)}${p.conChat ? '' : ' (sin chat guardado)'}`, p.id)));
  if (d.printId || d.sugerido) $('env-ticket').value = d.printId || d.sugerido;
  if (d.orden !== undefined || d.codigo !== undefined) { $('env-orden').value = d.orden || ''; $('env-codigo').value = d.codigo || ''; }
  else if (d.printId) { $('env-orden').value = ''; $('env-codigo').value = ''; }
  envEditado = false;
  $('env-state').textContent = d.ok === false ? (d.error || 'No se pudo leer la guía: escribe el N° de orden y el código.')
    : !envLista.length ? 'Todavía no imprimiste tickets hoy: elige el cliente después de imprimir su ticket.'
      : d.sugerido ? '✓ Leí la guía y encontré a este cliente entre tus tickets de hoy. Revisa y pega.'
        : d.ok ? '✓ Leí la guía. Elige el cliente.' : 'Elige el cliente y escribe el N° de orden y el código (o copia la foto de la guía y pulsa Leer).';
  envPintarMensaje();
  setTimeout(() => ($('env-ticket').value ? $('env-go') : $('env-ticket')).focus(), 50);
}
function cerrarAvisoEnvio() {
  if (!envOpen) return;
  envOpen = false;
  $('env-modal').hidden = true;
  api.setOverlay(false);
}
for (const id of ['env-ticket', 'env-orden', 'env-codigo']) $(id).addEventListener('input', envPintarMensaje);
$('env-ticket').addEventListener('change', envPintarMensaje);
$('env-msg').addEventListener('input', () => { envEditado = true; });
$('env-leer').addEventListener('click', async () => {
  $('env-state').textContent = '📷 Leyendo la guía…';
  const r = await api.envioLeerCopiada();
  if (r && r.ok) {
    $('env-orden').value = r.orden || '';
    $('env-codigo').value = r.codigo || '';
    if (r.sugerido && !$('env-ticket').value) $('env-ticket').value = r.sugerido;
    $('env-state').textContent = '✓ Leí la guía.';
  } else $('env-state').textContent = (r && r.error) || 'No se pudo leer la foto. Cópiala (clic derecho → Copiar imagen) y vuelve a pulsar.';
  envPintarMensaje();
});
$('env-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!$('env-ticket').value) { $('env-state').textContent = 'Elige primero el cliente.'; return; }
  const r = await api.envioAvisar($('env-ticket').value, $('env-msg').value);
  if (r && r.ok && !r.copied) cerrarAvisoEnvio();
  else if (r && r.copied) $('env-state').textContent = '✓ Copiado: abre el chat del cliente y pégalo con Ctrl+V.';
});
$('env-close').addEventListener('click', cerrarAvisoEnvio);
$('env-modal').addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarAvisoEnvio(); });
api.onAvisoEnvio((d) => abrirAvisoEnvio(d));
