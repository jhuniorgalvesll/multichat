'use strict';

// Preload de cada cuenta (WhatsApp, Telegram, ...). Las notificaciones de la página pasan
// por aquí: se muestran como notificaciones de MultiChat (con nombre de la cuenta y botón
// "Responder"), se ocultan con la app bloqueada y no avisan si la cuenta está silenciada,
// en "no molestar" o fuera del horario de atención.
const { ipcRenderer, webFrame } = require('electron');

window.addEventListener('message', (event) => {
  if (event.source !== window || !event.data) return;
  if (event.data.__multichat === 'notification-click') {
    ipcRenderer.send('svc:notification-click');
  } else if (event.data.__multichat === 'notify') {
    const { id, title, body, icon } = event.data;
    ipcRenderer.send('svc:notify', { id, title: String(title || ''), body: String(body || ''), icon: String(icon || '') });
  }
});

ipcRenderer.on('notify-state', (_e, state) => {
  window.postMessage({ __multichat: 'notify-state', ...state }, '*');
});

// La app pide "abrir" una notificación: la página hace lo mismo que con un clic (abrir el chat).
ipcRenderer.on('notify-open', (_e, id) => {
  window.postMessage({ __multichat: 'notify-open', id }, '*');
});

function patchNotification() {
  const Native = window.Notification;
  if (!Native) return;
  const state = { locked: false, suppress: false, account: '', custom: false };
  const pending = new Map(); // id -> notificación entregada a MultiChat
  let lastId = 0;

  window.addEventListener('message', (event) => {
    if (event.source !== window || !event.data) return;
    if (event.data.__multichat === 'notify-state') {
      state.locked = Boolean(event.data.locked);
      state.suppress = Boolean(event.data.suppress);
      state.account = String(event.data.account || '');
      state.custom = Boolean(event.data.custom);
    } else if (event.data.__multichat === 'notify-open') {
      const n = pending.get(event.data.id);
      if (!n) return;
      const click = new Event('click');
      if (typeof n.onclick === 'function') n.onclick.call(n, click);
      n.dispatchEvent(click);
    }
  });

  // Notificación que muestra MultiChat en lugar de Windows. La página la recibe como si fuera normal.
  function handOver(title, options) {
    const id = ++lastId;
    const n = new EventTarget();
    Object.assign(n, { title, body: (options && options.body) || '', tag: (options && options.tag) || '', data: options && options.data, onclick: null, onclose: null, onshow: null, onerror: null });
    n.close = () => pending.delete(id);
    pending.set(id, n);
    if (pending.size > 50) pending.delete(pending.keys().next().value);
    const icon = options && typeof options.icon === 'string' ? options.icon : '';
    window.postMessage({ __multichat: 'notify', id, title, body: n.body, icon }, '*');
    return n;
  }

  // Devuelve null si no hay que avisar; si no, el título y opciones a mostrar.
  function rewrite(title, options) {
    if (state.suppress) return null;
    if (state.locked) {
      return [state.account || 'MultiChat Pro', { body: 'Tienes un mensaje nuevo', silent: options && options.silent }];
    }
    return [state.account ? `${state.account} · ${title}` : title, options];
  }

  class MultiChatNotification extends Native {
    constructor(title, options) {
      if (state.suppress) {
        // Notificación "silenciosa": la página la crea, pero no se muestra nada.
        const silent = new EventTarget();
        silent.close = () => {};
        return silent;
      }
      if (state.custom) return handOver(title, options);
      super(...rewrite(title, options));
      this.addEventListener('click', () => {
        window.postMessage({ __multichat: 'notification-click' }, '*');
      });
    }
  }
  window.Notification = MultiChatNotification;

  // Algunas páginas avisan a través de su service worker en lugar de `new Notification`.
  const proto = window.ServiceWorkerRegistration && window.ServiceWorkerRegistration.prototype;
  if (proto && proto.showNotification) {
    const original = proto.showNotification;
    proto.showNotification = function showNotification(title, options) {
      if (state.suppress) return Promise.resolve();
      if (state.custom) {
        handOver(title, options);
        return Promise.resolve();
      }
      return original.apply(this, rewrite(title, options));
    };
  }
}

webFrame.executeJavaScript(`(${patchNotification.toString()})();`);

// ---- Menús que se salen de la ventana ----
// En pantallas bajas (laptops de 768 px), el menú de un mensaje que está abajo (Responder, Reenviar… Eliminar) no cabe
// ni arriba ni abajo y la página lo deja cortado: "Eliminar" queda fuera de la vista. Aquí, cuando aparece un menú,
// si se sale por abajo se sube lo necesario, y si es más alto que la ventana se le pone su propio scroll.
// Solo se mueve el menú en la pantalla: no se toca nada más de la página ni se hace clic en nada.
(() => {
  const MARGEN = 8;
  const ITEMS = 'li, [role="menuitem"], [role="button"], [role="option"]';
  const posicionado = (el) => {
    const p = getComputedStyle(el).position;
    return p === 'absolute' || p === 'fixed';
  };
  // El contenedor flotante del menú: el ancestro posicionado más cercano de una lista con 3 o más opciones.
  function menusVisibles() {
    const out = new Set();
    for (const lista of document.querySelectorAll('[role="application"], [role="menu"], ul')) {
      const n = lista.querySelectorAll(ITEMS).length;
      if (n < 3 || n > 20 || !lista.offsetParent) continue;
      let el = lista;
      for (let k = 0; k < 6 && el && el !== document.body; k++) {
        if (posicionado(el)) { out.add(el); break; }
        el = el.parentElement;
      }
    }
    return [...out];
  }
  function acomodar() {
    const alto = window.innerHeight;
    for (const menu of menusVisibles()) {
      // Se mide en su lugar original (sin lo que se movió antes: la página puede reusar el mismo menú).
      if (menu.dataset.mcSubido) {
        menu.style.translate = '';
        menu.style.maxHeight = '';
        menu.style.overflowY = '';
        delete menu.dataset.mcSubido;
      }
      const r = menu.getBoundingClientRect();
      // Paneles de la página (lista de chats, conversación) no son menús.
      if (r.width < 60 || r.width > window.innerWidth * 0.6 || r.height < 40 || r.height > alto * 0.9 || menu.querySelector('[contenteditable="true"]')) continue;
      const sobra = r.bottom - (alto - MARGEN);
      if (sobra <= 1) continue;
      // Subirlo lo que se sale, sin pasarse del borde de arriba.
      const subir = Math.min(sobra, Math.max(0, r.top - MARGEN));
      menu.dataset.mcSubido = String(subir);
      if (subir > 0) menu.style.translate = `0 -${subir}px`;
      // Si aun así no cabe (más alto que la ventana): scroll propio dentro del menú.
      if (r.bottom - subir > alto - MARGEN) {
        menu.style.maxHeight = `${Math.max(120, alto - (r.top - subir) - MARGEN)}px`;
        menu.style.overflowY = 'auto';
      }
    }
  }
  let pendiente = 0;
  const revisar = () => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => {
      pendiente = 0;
      try { acomodar(); } catch { /* la página cambió */ }
    });
  };
  // Liviano: solo se revisa justo después de un clic o del clic derecho (cuando se abren los menús).
  for (const ev of ['click', 'contextmenu', 'keydown']) {
    window.addEventListener(ev, () => { revisar(); setTimeout(revisar, 120); setTimeout(revisar, 400); }, true);
  }
})();

// ---------- N° de operación desde la captura del cliente ----------
// Si hoy llegó un Yape o Plin que todavía no tiene N° de operación, las capturas nuevas que se ven en el chat
// abierto se pasan al lector de texto de Windows (en la PC, sin internet) para sacar el monto, el código de
// seguridad y el N° de operación, y guardarlo en "Pagos de hoy" (para copiarlo en la boleta). Solo se leen las
// imágenes que ya están en pantalla; no se abre ni se descarga nada, y cada imagen se lee una sola vez.
(() => {
  if (!/whatsapp|telegram/.test(location.hostname)) return;
  const vistas = new Set();
  let ocupado = false;
  async function revisar() {
    if (ocupado || document.hidden) return;
    const imgs = [...document.querySelectorAll('img[src^="blob:"]')]
      .filter((img) => img.complete && img.naturalWidth >= 250 && img.naturalHeight >= 250 && !vistas.has(img.src))
      .slice(-3);
    if (!imgs.length) return;
    ocupado = true;
    try {
      const falta = await ipcRenderer.invoke('svc:need-op').catch(() => false);
      for (const img of imgs) {
        vistas.add(img.src);
        if (!falta) continue;
        // Las capturas de Yape/Plin son verticales (celular).
        // Capturas de Yape (alargadas) y de Plin de Interbank/BBVA (casi cuadradas); las fotos anchas se saltan.
        if (img.naturalHeight < img.naturalWidth * 0.75) continue;
        const escala = Math.min(1, 1400 / img.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.naturalWidth * escala);
        canvas.height = Math.round(img.naturalHeight * escala);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        let dataUrl = '';
        try { dataUrl = canvas.toDataURL('image/png'); } catch { continue; }
        await ipcRenderer.invoke('svc:capture', dataUrl).catch(() => null);
      }
    } finally {
      ocupado = false;
    }
    if (vistas.size > 500) vistas.clear();
  }
  setInterval(revisar, 4000);
})();
