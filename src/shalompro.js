'use strict';

// Shalom Pro (https://pro.shalom.pe) en una pestaña de MultiChat, con la cuenta del propio vendedor.
// MultiChat solo LLENA los campos vacíos del formulario de envío que el vendedor tiene abierto (como si los
// escribiera): destinatario (DNI, nombre, celular), origen y destino. Nunca presiona "Registrar" ni paga: eso lo
// hace el vendedor. Después, lee de la pantalla el N° de orden y la clave para avisarle al cliente.
// No usa la API interna de Shalom ni salta verificaciones: solo la página que el vendedor ve.

const URL = 'https://pro.shalom.pe/home';
const ORIGEN = 'Mala';

const sinTildes = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Corre dentro de la página. `d` = { dni, nombre, celular, origen: { buscar, palabras }, destino: { buscar, palabras } }.
// Devuelve { ok, llenados: [...], faltan: [...], formulario: bool }.
function fillScript(d) {
  return `(async () => {
    const d = ${JSON.stringify(d)};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/\\s+/g, ' ').trim();
    const visible = (el) => {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      if (!innerWidth || !innerHeight) return el.offsetParent !== null || cs.position === 'fixed'; // pestaña sin tamaño todavía
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const PROHIBIDO = /registrar|guardar|enviar|pagar|confirmar|eliminar|borrar|cancelar|salir|cerrar sesi/;

    // Texto que describe un campo: su etiqueta, placeholder, nombre o el texto corto que tiene justo antes.
    function etiqueta(el) {
      const partes = [el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.getAttribute('name'), el.id, el.getAttribute('formcontrolname')];
      if (el.id) { const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (l) partes.push(l.textContent); }
      const lab = el.closest('label'); if (lab) partes.push(lab.textContent);
      const by = el.getAttribute('aria-labelledby'); if (by) for (const id of by.split(/\\s+/)) { const x = document.getElementById(id); if (x) partes.push(x.textContent); }
      // Sin etiqueta propia: el texto corto de su contenedor, solo si ese contenedor no tiene otros campos
      // (p. ej. <div><span>DNI</span><input></div>).
      if (!partes.slice(5).some(Boolean)) {
        let n = el;
        for (let i = 0; i < 4 && n.parentElement; i++) {
          if (n.parentElement.querySelectorAll('input, select, textarea').length > 1) break;
          n = n.parentElement;
          const t = n.textContent.trim();
          if (t && t.length <= 60) { partes.push(t); break; }
        }
      }
      return norm(partes.filter(Boolean).join(' | '));
    }
    // Sección del formulario: el último título corto antes del campo que diga remitente o destinatario.
    function seccion(el) {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let ultima = '';
      while (w.nextNode()) {
        const t = w.currentNode;
        if (el.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) break;
        const s = norm(t.textContent);
        if (s.length > 40) continue;
        if (/remitente|quien envia|emisor/.test(s)) ultima = 'remitente';
        else if (/destinatario|consignatario|quien recibe|receptor/.test(s)) ultima = 'destinatario';
      }
      return ultima;
    }
    const campos = [...document.querySelectorAll('input, select, textarea, [role="combobox"]')]
      .filter((el) => visible(el) && !el.disabled && !el.readOnly && !/^(hidden|checkbox|radio|submit|button|file|password)$/i.test(el.type || ''))
      .map((el) => ({ el, txt: etiqueta(el), sec: seccion(el) }));

    const valor = (el) => (el.tagName === 'SELECT' ? (el.selectedIndex > 0 ? el.value : '') : el.value !== undefined ? String(el.value || '').trim() : norm(el.textContent));
    function escribir(el, texto) {
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, texto);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: texto.slice(-1) }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function buscar(re, { evitar = null, preferir = 'destinatario' } = {}) {
      const lista = campos.filter((c) => re.test(c.txt) && !(evitar && evitar.test(c.txt)));
      return lista.find((c) => c.sec === preferir) || (lista.filter((c) => c.sec !== 'remitente').length === 1 ? lista.find((c) => c.sec !== 'remitente') : null);
    }
    const limpio = (s) => ' ' + norm(s).replace(/[^a-z0-9\u00f1]+/g, ' ').trim() + ' ';
    const puntaje = (texto, palabras) => { const t = limpio(texto); return palabras.reduce((s, p, i) => s + (p && t.includes(limpio(p)) ? (i === 0 ? 3 : 1) : 0), 0); };
    function mejor(opciones, palabras) {
      const pts = opciones.map((o) => puntaje(o.textContent, palabras));
      const max = Math.max(0, ...pts);
      return max >= 3 && pts.filter((p) => p === max).length === 1 ? opciones[pts.indexOf(max)] : null;
    }
    const OPCIONES = '[role="option"], mat-option, .ng-option, .vs__dropdown-option, .select2-results__option, .el-select-dropdown__item, .p-autocomplete-item, .p-dropdown-item, .dropdown-item, .autocomplete-item, ul[role="listbox"] li, .list-group-item, datalist option';
    async function elegir(c, q) {
      const el = c.el;
      if (el.tagName === 'SELECT') {
        const op = mejor([...el.options].filter((o) => o.value), q.palabras);
        if (!op) return false;
        el.value = op.value; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      }
      let input = el;
      if (el.tagName !== 'INPUT') { el.click(); await sleep(300); input = document.activeElement && document.activeElement.tagName === 'INPUT' ? document.activeElement : el.querySelector('input'); }
      if (!input) return false;
      escribir(input, q.buscar);
      for (let i = 0; i < 12; i++) {
        await sleep(350);
        const ops = [...document.querySelectorAll(OPCIONES)].filter((o) => visible(o) && !PROHIBIDO.test(norm(o.textContent)) && !o.querySelector('button'));
        const op = mejor(ops, q.palabras);
        if (op) {
          for (const t of ['mousedown', 'mouseup', 'click']) op.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }));
          return true;
        }
      }
      return 'lista'; // escribió la búsqueda; quedan opciones para que el vendedor elija
    }

    const llenados = [], faltan = [];
    const formulario = campos.some((c) => /destino|destinatario|consignatario/.test(c.txt + ' ' + c.sec));
    if (!formulario) return { ok: false, formulario: false, llenados, faltan };

    const dni = d.dni && buscar(/dni|documento|n.? ?doc|nro.? ?doc/, { evitar: /tipo de doc/ });
    if (dni && !valor(dni.el)) { escribir(dni.el, d.dni); dni.el.dispatchEvent(new Event('blur', { bubbles: true })); llenados.push('DNI'); await sleep(1800); }
    else if (d.dni && !dni) faltan.push('DNI');
    const nombre = d.nombre && buscar(/nombre|razon social|apellido/, { evitar: /usuario|empresa remit/ });
    if (nombre && !valor(nombre.el)) { escribir(nombre.el, d.nombre); llenados.push('nombre'); }
    else if (d.nombre && !nombre) faltan.push('nombre');
    const cel = d.celular && buscar(/celular|telefono|movil|whatsapp/);
    if (cel && !valor(cel.el)) { escribir(cel.el, d.celular); llenados.push('celular'); }
    else if (d.celular && !cel) faltan.push('celular');

    for (const [clave, re, q] of [['origen', /origen|agencia de salida|desde/, d.origen], ['destino', /destino|agencia de llegada|hasta/, d.destino]]) {
      if (!q || !q.buscar) continue;
      const c = campos.find((x) => re.test(x.txt) && !/direccion/.test(x.txt));
      if (!c) { faltan.push(clave); continue; }
      if (valor(c.el) && norm(valor(c.el)) !== norm(q.buscar)) continue; // ya elegido (por el vendedor o recordado)
      const r = await elegir(c, q);
      if (r === true) llenados.push(clave);
      else faltan.push(clave + (r === 'lista' ? ' (elige en la lista)' : ''));
      await sleep(500);
    }
    return { ok: true, formulario: true, llenados, faltan };
  })()`;
}

// Corre dentro de la página: N° de orden y clave que se ven (texto y campos), y si aparece el nombre del cliente.
function readScript(nombre) {
  return `(() => {
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
    const campos = [...document.querySelectorAll('input')].map((i) => {
      const l = (i.id && document.querySelector('label[for="' + CSS.escape(i.id) + '"]')) || i.closest('label');
      return [i.getAttribute('placeholder'), i.getAttribute('name'), i.getAttribute('aria-label'), l && l.textContent].join(' ') + ': ' + i.value;
    }).join('\\n');
    const texto = (document.body ? document.body.innerText : '') + '\\n' + campos;
    const t = norm(texto);
    const nombre = norm(${JSON.stringify(nombre || '')}).split(/\\s+/).filter((w) => w.length >= 3);
    return { texto: texto.slice(0, 20000), conNombre: nombre.filter((w) => t.includes(w)).length };
  })()`;
}

// Del texto de la página: todos los N° de orden y claves que aparecen con su etiqueta.
function leer(texto) {
  const t = String(texto || '');
  const ordenes = [...t.matchAll(/(?:n[°º.]?\s*(?:de\s*)?orden|nro\.?\s*(?:de\s*)?orden|orden(?:\s*n[°º.]?)?|ticket|gu[ií]a)\s*[:#\-]?\s*\n?\s*(\d{6,12})\b/gi)].map((m) => m[1]);
  const claves = [...t.matchAll(/(?:clave|c[oó]digo)(?:\s*(?:de\s*)?(?:seguridad|recojo|entrega))?\s*[:#\-]?\s*\n?\s*([A-Za-z0-9]{4})\b/gi)]
    .map((m) => m[1].toUpperCase()).filter((c) => !/^(ORDE|ENVI|SEGU|RECO|ENTR|PARA|DEL|DEST)/.test(c));
  return { ordenes: [...new Set(ordenes)], claves: [...new Set(claves)] };
}

// Qué buscar en la lista de agencias de Shalom Pro. La primera palabra (el nombre de la agencia) pesa más.
function consultaAgencia(agencia, texto) {
  if (agencia) {
    const nombre = sinTildes(agencia.nombre).replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
    const ubic = String(agencia.ubicacion || agencia.dep || '').split('/').map((x) => sinTildes(x).trim()).filter(Boolean);
    return { buscar: agencia.nombre, palabras: [nombre, ...ubic.filter((u) => u !== nombre)] };
  }
  const partes = String(texto || '').split('/').map((x) => x.trim()).filter(Boolean);
  if (!partes.length) return null;
  const ult = partes[partes.length - 1];
  return { buscar: ult, palabras: [sinTildes(ult), ...partes.slice(0, -1).map(sinTildes)] };
}

function mensaje({ nombre, orden, clave, agencia, direccion }) {
  const primero = String(nombre || '').trim().split(/\s+/)[0] || '';
  const Nombre = primero ? primero.charAt(0).toUpperCase() + primero.slice(1).toLowerCase() : '';
  return [
    '📦 *¡Tu pedido ya está registrado en Shalom!*',
    '',
    `Hola${Nombre ? ` ${Nombre}` : ''}, estos son los datos para recogerlo:`,
    '',
    orden ? `🧾 *N° de orden:* ${orden}` : '',
    clave ? `🔑 *Clave:* ${clave}` : '',
    agencia ? `🏢 *Agencia:* ${agencia}` : '',
    direccion ? `📍 ${direccion}` : '',
    '',
    'Para recogerlo lleva tu DNI y esta clave. Te avisamos cuando salga 🚚 ¡Gracias por tu compra! 😊',
  ].filter((l, i, a) => l || (a[i - 1] && i < a.length - 1)).join('\n');
}

module.exports = { URL, ORIGEN, fillScript, readScript, leer, consultaAgencia, mensaje };
