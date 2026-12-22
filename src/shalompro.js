'use strict';

// Shalom Pro (https://pro.shalom.pe) en una pestaña de MultiChat, con la cuenta del propio vendedor.
// MultiChat acompaña el registro paso a paso, como lo hace el vendedor:
//   1. Inicio → "Registra" (lo abre MultiChat).
//   2. ¿Qué tipo de producto? → el vendedor elige el tamaño y presiona Continuar.
//   3. ¿A dónde deseas enviar? → MultiChat elige Origen (Mala) y Destino (la agencia del ticket).
//   4. ¿Quién recibirá el envío? → MultiChat escribe el DNI (Shalom completa nombre y celular). Si Shalom no conoce
//      el DNI y deja los campos libres, se llenan con el nombre y celular del ticket.
//   5. Declaración jurada y Clave de 4 dígitos → los hace el vendedor (el teclado de la clave es de Shalom y se
//      respeta); MultiChat solo anota la clave que se escribió para pasársela al cliente.
//   6. "Envío registrado · N° de registro V333 - 108269159" → MultiChat arma el mensaje para el cliente.
// Nunca presiona Continuar, Registrar ni paga. No usa la API interna de Shalom ni salta verificaciones.

const URL = 'https://pro.shalom.pe/home';
const ORIGEN = 'Mala';

const sinTildes = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Vigía de la clave de 4 dígitos (corre en la página y en sus marcos). Anota la clave que escribe el vendedor:
// de la casilla (una o 4 casillas de un dígito) o, si la casilla no deja ver su valor, de los números que presiona en
// el teclado de Shalom. No cambia nada de la página. Deja la clave en window.__mcClaveVal y la avisa por consola.
const VIGIA_CLAVE = String.raw`
    if (!window.__mcVigiaClave) {
      window.__mcVigiaClave = true;
      const nn = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
      const attrs = (i) => nn([i.placeholder, i.getAttribute('aria-label'), i.name, i.id, i.getAttribute('formcontrolname')].join(' '));
      // Estado de la visita actual a la pantalla de la clave: cada registro empieza de cero (la clave es de cada cliente).
      const st = { en: false, viejos: new Set(), buf: '' };
      const enClave = () => /clave de seguridad|clave de 4 digitos|crea tu clave|clave secreta/.test(nn(document.body ? document.body.innerText : ''))
        || [...document.querySelectorAll('input')].some((i) => /clave|pin/.test(attrs(i)) && !/contrasena|password|usuario/.test(attrs(i)))
        || new Set([...document.querySelectorAll('button, [role="button"]')].map((b) => b.textContent.trim()).filter((x) => /^\d$/.test(x))).size === 10;
      const casillas = () => {
        const ins = [...document.querySelectorAll('input')].filter((i) => !/^(hidden|checkbox|radio|submit|button)$/i.test(i.type || ''));
        const out = ins.map((i) => String(i.value || '').replace(/\s/g, '')).filter((v) => /^\d{4}$/.test(v));
        const sueltas = ins.filter((i) => /^\d$/.test(String(i.value || '')) && (i.maxLength === 1 || i.getBoundingClientRect().width < 70));
        if (sueltas.length === 4) out.push(sueltas.map((i) => i.value).join(''));
        return out;
      };
      const avisar = (v) => { if (/^\d{4}$/.test(v) && v !== window.__mcClaveVal) { window.__mcClaveVal = v; console.debug('__mc_clave__' + v); } };
      const revisar = () => {
        if (!enClave()) { if (st.en) { st.en = false; st.buf = ''; } return; }
        if (!st.en) {
          // Recién llega a la pantalla de la clave: lo que ya estuviera escrito (de un registro anterior) no cuenta.
          st.en = true; st.buf = ''; st.viejos = new Set(casillas()); window.__mcClaveVal = '';
        }
        const v = casillas().find((x) => !st.viejos.has(x));
        if (v) avisar(v); else if (st.buf.length === 4) avisar(st.buf);
      };
      window.__mcClaveRevisar = revisar;
      window.__mcClaveOlvidar = () => { st.en = false; st.buf = ''; st.viejos = new Set(); window.__mcClaveVal = ''; };
      document.addEventListener('click', (e) => {
        if (!e.target || !e.target.closest || !enClave()) return;
        revisar();
        const el = e.target.closest('button, [role="button"], td, li, span, div, a');
        if (!el) return;
        const tx = el.textContent.trim();
        const tag = nn(tx + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (typeof el.className === 'string' ? el.className : ''));
        if (/^\d$/.test(tx)) { if (st.buf.length < 4) st.buf += tx; st.viejos = new Set(); }
        else if (/limpiar|clear/.test(tag)) { st.buf = ''; st.viejos = new Set(); }
        else if (/borrar|eliminar|backspace|delete|retroceso|⌫/.test(tag) && tx.length < 20) { st.buf = st.buf.slice(0, -1); st.viejos = new Set(); }
      }, true);
      document.addEventListener('keydown', (e) => {
        if (!enClave()) return;
        revisar();
        if (/^\d$/.test(e.key)) { if (st.buf.length < 4) st.buf += e.key; st.viejos = new Set(); } else if (e.key === 'Backspace') { st.buf = st.buf.slice(0, -1); st.viejos = new Set(); }
      }, true);
      for (const ev of ['input', 'change', 'click', 'keyup', 'mouseup']) document.addEventListener(ev, () => { setTimeout(revisar, 60); setTimeout(revisar, 400); }, true);
      setTimeout(revisar, 0);
    }
`;
// Para marcos internos y ventanitas de Shalom: instala el vigía y devuelve la clave anotada y el texto visible.
const marcoScript = () => `(() => {${VIGIA_CLAVE}
    return { clave: window.__mcClaveVal || '', texto: (document.body ? document.body.innerText : '').slice(0, 20000) };
  })()`;

// Corre dentro de la página. `d` = { dni, nombre, celular, origen: { buscar, palabras }, destino: {...} }.
// `h` = lo que ya se intentó en esta sesión ({ nav, origen, destino, dni, dniAt, nombres }), para no repetir.
// Devuelve { paso, llenados: [], faltan: [], intentados: [], clave, orden, registro, codigo }.
function stepScript(d, h) {
  return `(async () => {
    const d = ${JSON.stringify(d)};
    const h = ${JSON.stringify(h || {})};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/\\s+/g, ' ').trim();
    const limpio = (s) => ' ' + norm(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    const visible = (el) => {
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      if (!innerWidth || !innerHeight) return el.offsetParent !== null || cs.position === 'fixed';
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    const PROHIBIDO = /registrar|guardar|enviar|pagar|confirmar|continuar|eliminar|borrar|cancelar|salir|cerrar sesi|descargar/;
    // Vigía (una sola vez por página): al instante en que escribes, avisa a MultiChat la clave de 4 dígitos que
    // marcas y el usuario/contraseña con que entras. No cambia nada de la página.
    if (!window.__mcVigia) {
      window.__mcVigia = true;
      const n = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/\\s+/g, ' ');
      let ultimoLogin = '';
      const revisar = () => {
        const tx = n(document.body ? document.body.innerText : '');
        if (/clave de seguridad|clave de 4 digitos/.test(tx)) return; // la clave la anota el vigía de la clave
        const pw = [...document.querySelectorAll('input[type=password]')].filter((i) => i.offsetParent !== null);
        if (pw.length !== 1 || !/inicia(r)? sesion|ingresa|olvid|login|acceder/.test(tx)) return;
        const us = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null && !/^(hidden|checkbox|radio|submit|button|password)$/i.test(i.type || '') && (i.compareDocumentPosition(pw[0]) & Node.DOCUMENT_POSITION_FOLLOWING)).pop();
        if (us && us.value && pw[0].value) {
          const j = JSON.stringify({ user: us.value, pass: pw[0].value });
          if (j !== ultimoLogin) { ultimoLogin = j; console.debug('__mc_login__' + j); }
        }
      };
      // Al instante (antes de que la página cambie al presionar Iniciar sesión / Continuar) y un poquito después.
      for (const ev of ['input', 'change', 'click', 'keyup', 'keydown', 'mousedown', 'submit']) document.addEventListener(ev, () => { try { revisar(); } catch { /* nada */ } setTimeout(revisar, 60); }, true);
    }
${VIGIA_CLAVE}
    const texto = document.body ? document.body.innerText : '';
    const t = norm(texto);
    const out = { paso: 'otro', llenados: [], faltan: [], intentados: [], clave: '', orden: '', registro: '', codigo: '' };
    // Código de rastreo (p. ej. 37JW) en cualquier pantalla (detalle del envío, rótulo).
    const codVisto = texto.match(/[Cc](?:[oó]digo|ÓDIGO|ODIGO)(?:\\s+(?:de|DE)\\s+(?:rastreo|seguimiento|env[ií]o|recojo|RASTREO|ENV[IÍ]O))?\\s*:?\\s*([A-Z0-9]{4})\\b/);
    if (codVisto && (/[A-Z]/.test(codVisto[1]) || /orden/.test(t))) out.codigo = codVisto[1].toUpperCase();

    function etiqueta(el) {
      const partes = [el.getAttribute('aria-label'), el.getAttribute('placeholder'), el.getAttribute('name'), el.getAttribute('formcontrolname'), el.id];
      if (el.id) { const l = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (l) partes.push(l.textContent); }
      const lab = el.closest('label'); if (lab) partes.push(lab.textContent);
      const by = el.getAttribute('aria-labelledby'); if (by) for (const id of by.split(/\\s+/)) { const x = document.getElementById(id); if (x) partes.push(x.textContent); }
      if (!partes.slice(5).some(Boolean)) {
        let n = el;
        for (let i = 0; i < 4 && n.parentElement; i++) {
          if (n.parentElement.querySelectorAll('input, select, textarea').length > 1) break;
          n = n.parentElement;
          const s = n.textContent.trim();
          if (s && s.length <= 60) { partes.push(s); break; }
        }
      }
      return norm(partes.filter(Boolean).join(' | '));
    }
    // Sección: el último título corto antes del campo ("¿Quién realiza el envío?" / "¿Quién recibirá el envío?").
    function seccion(el) {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let ultima = '';
      while (w.nextNode()) {
        const n = w.currentNode;
        if (el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) break;
        const s = norm(n.textContent);
        if (!s || s.length > 45) continue;
        if (/remitente|realiza el envio|quien envia|emisor/.test(s)) ultima = 'remitente';
        else if (/destinatario|consignatario|recibira|quien recibe|receptor/.test(s)) ultima = 'destinatario';
      }
      return ultima;
    }
    function escribir(el, valor) {
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, valor);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: valor.slice(-1) }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const libre = (el) => !el.disabled && !el.readOnly && !String(el.value || '').trim();
    const puntaje = (s, palabras) => { const x = limpio(s); return palabras.reduce((n, p, i) => n + (p && x.includes(limpio(p)) ? (i === 0 ? 3 : 1) : 0), 0); };
    function mejor(opciones, palabras) {
      const pts = opciones.map((o) => puntaje(o.textContent, palabras));
      const max = Math.max(0, ...pts);
      return max >= 3 && pts.filter((p) => p === max).length === 1 ? opciones[pts.indexOf(max)] : null;
    }
    const clic = (el) => { for (const ty of ['mousedown', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window })); };
    const OPCIONES = '[role="option"], .multiselect__option, .vs__dropdown-option, .select2-results__option, .ng-option, mat-option, .el-select-dropdown__item, .p-dropdown-item, .p-autocomplete-item, .ant-select-item-option, .choices__item--choice, .v-list-item, .dropdown-item, .autocomplete-item, ul[role="listbox"] li';

    // Lista desplegable (Origen / Destino): un <select> o una lista propia de la página.
    async function elegir(caja, q, otras = []) {
      const sel = caja.tagName === 'SELECT' ? caja : caja.parentElement && caja.parentElement.querySelector('select');
      if (sel && sel.options.length > 1) {
        const op = mejor([...sel.options].filter((o) => o.value), q.palabras);
        if (op) { sel.value = op.value; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); return true; }
        if (caja.tagName === 'SELECT') return false;
      }
      const antes = new Set(document.querySelectorAll('li, ' + OPCIONES));
      clic(caja);
      await sleep(350);
      const act = document.activeElement;
      const buscador = (act && act.tagName === 'INPUT' && act.type !== 'checkbox' ? act : null)
        || (caja.tagName === 'INPUT' ? caja : caja.querySelector('input:not([type=checkbox]):not([type=radio])'))
        || [...document.querySelectorAll('.select2-search__field, .multiselect__input, .vs__search, input[type=search]')].find(visible);
      if (buscador && q.buscar) escribir(buscador, q.buscar);
      for (let i = 0; i < 14; i++) {
        await sleep(350);
        let ops = [...document.querySelectorAll(OPCIONES + ', li')]
          .filter((o) => (o.matches(OPCIONES) || !antes.has(o)) && visible(o) && !o.querySelector('button, input') && !PROHIBIDO.test(norm(o.textContent)) && norm(o.textContent).length < 140);
        ops = ops.filter((o) => !ops.some((x) => x !== o && o.contains(x))); // la opción más interna (li > span)
        const enCaja = ops.filter((o) => caja.contains(o));
        const cerca = ops.filter((o) => caja.parentElement && caja.parentElement.contains(o) && !otras.some((x) => x.contains(o)));
        const dentro = enCaja.length ? enCaja : cerca;
        if (dentro.length) ops = dentro; // primero las opciones de esta lista (otra lista puede seguir abierta)
        const op = mejor(ops, q.palabras);
        if (op) { clic(op); return true; }
      }
      return 'lista';
    }
    const VACIO = /^(|origen|destino|selecciona.*|seleccione.*|elige.*|buscar.*)$/;

    // ---- 0. Inicio de sesión (Shalom Pro cierra la sesión tras ~15 min sin uso) ----
    // Si guardaste tu usuario y contraseña en esta PC, se escriben; "Ingresar" lo presionas tú.
    const clavePass = [...document.querySelectorAll('input[type=password]')].find(visible);
    const soloUna = [...document.querySelectorAll('input[type=password]')].filter(visible).length === 1;
    if (clavePass && soloUna && !/clave de seguridad|clave de 4 digitos|nueva contrasena|cambiar contrasena/.test(t) && /inicia(r)? sesion|ingresa|olvidaste|login|acceder/.test(t)) {
      out.paso = 'login';
      const esShalom = /(^|\.)shalom\.pe$/.test(location.hostname) || location.protocol === 'file:';
      const previos = [...document.querySelectorAll('input')]
        .filter((i) => visible(i) && !/^(hidden|checkbox|radio|submit|button|password)$/i.test(i.type || '') && (i.compareDocumentPosition(clavePass) & Node.DOCUMENT_POSITION_FOLLOWING));
      const usuario = previos[previos.length - 1];
      if (esShalom) {
        if (d.login && d.login.user && d.login.pass && usuario && !usuario.value && !clavePass.value && !h.login) {
          escribir(usuario, d.login.user);
          escribir(clavePass, d.login.pass);
          out.intentados.push('login');
          out.llenados.push('usuario y contraseña');
          if (d.autoLogin) {
            const rec = [...document.querySelectorAll('input[type=checkbox]')].find((c) => /recuerd|mantener|record/.test(norm((c.closest('label') || c.parentElement || {}).textContent)));
            if (rec && !rec.checked) rec.click();
            await sleep(400);
            const btn = [...document.querySelectorAll('button, input[type=submit], a')].find((b) => visible(b) && /^(iniciar sesion|ingresar|entrar|acceder)$/.test(norm(b.textContent || b.value)));
            if (btn) { btn.click(); out.llenados.push('Iniciar sesión'); }
          }
        }
        out.user = usuario ? usuario.value : '';
        out.pass = clavePass.value;
      }
      return out;
    }
    // ---- 6. Envío registrado: "Indica tu N° de registro: V333 - 108269159" ----
    const reg = texto.match(/N[°º]?\\s*de\\s*registro\\s*:?\\s*([A-Z0-9]{1,8})\\s*[-–]\\s*(\\d{6,12})/i);
    if (reg && /envio registrado|registro online/.test(t)) {
      out.paso = 'final'; out.registro = reg[1] + ' - ' + reg[2]; out.orden = reg[2];
      // El código (p. ej. 37JW) está en "Ver Detalle": se abre solo para leerlo (no cambia nada del envío).
      if (!out.codigo && d.verDetalle && !h.detalle) {
        const ver = [...document.querySelectorAll('button, a, [role="button"]')].find((b) => visible(b) && /^ver detalle$/.test(norm(b.textContent)));
        if (ver) { out.intentados.push('detalle'); clic(ver); }
      } else if (d.rotulo && !h.rotulo) {
        // "Descargar rótulo" (solo baja el PDF del rótulo): MultiChat lo pasa al chat junto con el mensaje.
        const rot = [...document.querySelectorAll('button, a, [role="button"]')].find((b) => visible(b) && /^descargar rotulo$/.test(norm(b.textContent)));
        if (rot) { out.intentados.push('rotulo'); clic(rot); }
      }
      return out;
    }
    // ---- 5. Clave de seguridad: se anota la que escribió el vendedor ----
    if (/clave de seguridad|clave de 4 digitos|crea tu clave/.test(t)) {
      out.paso = 'clave';
      if (window.__mcClaveRevisar) window.__mcClaveRevisar();
      out.clave = window.__mcClaveVal || '';
      return out;
    }
    // ---- 4. ¿Quién recibirá el envío? ----
    if (/quien recibira el envio|quien recibe/.test(t)) {
      out.paso = 'personas';
      const campos = [...document.querySelectorAll('input')]
        .filter((el) => visible(el) && !/^(hidden|checkbox|radio|submit|button|file|password)$/i.test(el.type || ''))
        .map((el) => ({ el, txt: etiqueta(el), sec: seccion(el) }))
        .filter((c) => c.sec === 'destinatario');
      if (d.dni && !h.dni) {
        const c = campos.find((x) => /dni|documento|n.? ?doc|nro/.test(x.txt)) || campos[0];
        if (!c) { out.faltan.push('DNI'); return out; }
        out.intentados.push('dni');
        if (libre(c.el)) {
          escribir(c.el, d.dni);
          c.el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
          c.el.dispatchEvent(new Event('blur', { bubbles: true }));
          out.llenados.push('DNI');
        }
        return out;
      }
      // DNI que Shalom no conoce: los campos quedan libres y se llenan con el ticket (4 s después del DNI).
      if (h.dni && !h.nombres && h.dniAt && Date.now() - h.dniAt > 4000) {
        out.intentados.push('nombres');
        const pal = String(d.nombre || '').trim().split(/\\s+/).filter(Boolean);
        const nombres = pal.length >= 3 ? pal.slice(0, -2).join(' ') : pal[0] || '';
        const paterno = pal.length >= 3 ? pal[pal.length - 2] : pal[1] || '';
        const materno = pal.length >= 3 ? pal[pal.length - 1] : '';
        const poner = (re, valor, nombre) => { const c = campos.find((x) => re.test(x.txt)); if (c && valor && libre(c.el)) { escribir(c.el, valor); out.llenados.push(nombre); } };
        poner(/paterno/, paterno, 'apellido paterno');
        poner(/materno/, materno, 'apellido materno');
        poner(/^(?!.*apellido).*nombre/, nombres, 'nombres');
        poner(/celular|telefono|movil/, d.celular, 'celular');
      }
      return out;
    }
    // ---- 3. ¿A dónde deseas enviar? Origen y Destino ----
    if (/a donde deseas enviar/.test(t)) {
      out.paso = 'ruta';
      const SEL = 'select, [role="combobox"], .multiselect, .v-select, .vs__dropdown-toggle, .select2-selection, .ng-select, .p-dropdown, .el-select, .dropdown-toggle, input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=number])';
      let cajas = [...document.querySelectorAll(SEL)].filter((el) => visible(el) || (el.tagName === 'SELECT' && el.options.length > 1));
      cajas = cajas.filter((el) => !cajas.some((o) => o !== el && o.contains(el)) && !el.closest('header, nav'));
      const valorDe = (el) => (el.tagName === 'SELECT' ? (el.selectedIndex > 0 ? norm(el.options[el.selectedIndex].text) : '') : el.tagName === 'INPUT' ? norm(el.value) : norm(el.textContent));
      const conEtq = (re) => cajas.find((el) => re.test(etiqueta(el) + ' ' + norm(el.textContent)));
      // Lista propia de la página: la caja que dice "Origen" / "Destino" adentro (cuando está vacía).
      const porTexto = (re) => {
        const hoja = [...document.querySelectorAll('span, div, p, label, input')].find((el) => visible(el) && !el.closest('header, nav') && (el.tagName === 'INPUT' ? re.test(norm(el.placeholder)) && !el.value : !el.children.length && re.test(norm(el.textContent))));
        if (!hoja) return null;
        return hoja.closest('[role="combobox"], [class*="select"], [class*="Select"], [class*="dropdown"], [class*="multiselect"], [tabindex]') || hoja.parentElement;
      };
      const origen = conEtq(/^origen$|origen/) || porTexto(/^origen\\s*\\*?$/) || (cajas.length === 2 ? cajas[0] : null);
      const destino = conEtq(/destino/) || porTexto(/^destino\\s*\\*?$/) || (cajas.length === 2 ? cajas[1] : null);
      for (const [clave, caja, q] of [['origen', origen, d.origen], ['destino', destino, d.destino]]) {
        if (!q || !q.buscar || (h[clave] || 0) >= 2) continue;
        if (!caja) continue; // ya elegido (la caja ya no dice Origen/Destino) o todavía no aparece
        if (!VACIO.test(valorDe(caja))) continue; // ya elegido (por MultiChat o por el vendedor)
        if (caja.disabled || caja.getAttribute('aria-disabled') === 'true' || /disabled/.test(caja.className) || getComputedStyle(caja).pointerEvents === 'none' || caja.querySelector(':disabled')) continue; // destino espera al origen
        out.intentados.push(clave);
        const r = await elegir(caja, q, [origen, destino].filter((x) => x && x !== caja));
        if (r === true) out.llenados.push(clave); else out.faltan.push(clave + (r === 'lista' ? ' (elige en la lista)' : ''));
        return out; // un campo por vuelta: el destino se habilita después del origen
      }
      return out;
    }
    if (/que tipo de producto/.test(t)) { out.paso = 'producto'; return out; }
    // ---- 1. Inicio: abrir "Registra" ----
    if (!h.nav && d.registrar) {
      const ir = [...document.querySelectorAll('a, button, [role="button"], h2, h3, h4, p, span, div')]
        .filter((el) => visible(el) && /^registra$/.test(norm(el.textContent)))
        .sort((a, b) => a.textContent.length - b.textContent.length)[0];
      if (ir) { out.intentados.push('nav'); clic(ir.closest('a, button, [role="button"]') || ir); out.paso = 'inicio'; }
    }
    return out;
  })()`;
}

// Qué buscar en la lista de agencias de Shalom Pro ("AREQUIPA / AREQUIPA / AREQUIPA / AV PARRA 379").
// La primera palabra (el nombre de la agencia) pesa más; el resto (departamento, provincia, distrito) desempata.
function consultaAgencia(agencia, texto) {
  if (agencia) {
    const nombre = sinTildes(agencia.nombre).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    const ubic = String(agencia.ubicacion || agencia.dep || '').split('/').map((x) => sinTildes(x).trim()).filter(Boolean);
    return { buscar: agencia.nombre, palabras: [nombre, ...ubic.filter((u) => u !== nombre)] };
  }
  const partes = String(texto || '').split('/').map((x) => x.trim()).filter(Boolean);
  if (!partes.length) return null;
  const ult = partes[partes.length - 1];
  return { buscar: ult, palabras: [sinTildes(ult), ...partes.slice(0, -1).map(sinTildes)] };
}

function mensaje({ nombre, orden, clave, codigo, agencia, direccion }) {
  const primero = String(nombre || '').trim().split(/\s+/)[0] || '';
  const Nombre = primero ? primero.charAt(0).toUpperCase() + primero.slice(1).toLowerCase() : '';
  return [
    '📦 *¡Tu pedido ya está registrado en Shalom!*',
    '',
    `Hola${Nombre ? ` ${Nombre}` : ''}, estos son los datos para recogerlo:`,
    '',
    orden ? `🧾 *N° de orden:* ${orden}` : null,
    codigo ? `🔎 *Código:* ${codigo}` : null,
    clave ? `🔑 *Clave de 4 dígitos:* ${clave}` : null,
    agencia ? `🏢 *Agencia:* ${agencia}` : null,
    direccion ? `📍 ${direccion}` : null,
    '',
    orden && codigo ? '📲 Sigue tu envío en shalom.com.pe/rastrea con tu N° de orden y código.' : null,
    `Para recogerlo lleva tu DNI${clave ? ' y tu clave de 4 dígitos' : ''}. ¡Gracias por tu compra! 😊`,
  ].filter((l) => l !== null).join('\n');
}

// Texto suelto (selección o pantalla): N° de orden, código y clave.
function leer(texto) {
  const s = String(texto || '');
  const ord = s.match(/N[°º]?\s*de\s*registro\s*:?\s*[A-Z0-9]{1,8}\s*[-–]\s*(\d{6,12})/i)
    || s.match(/(?:n[°º.]?\s*(?:de\s*)?orden|nro\.?\s*(?:de\s*)?orden)\s*:?\s*(\d{6,12})\b/i);
  const cod = s.match(/[Cc](?:[oó]digo|ÓDIGO|ODIGO)(?:\s+(?:de|DE)\s+(?:rastreo|seguimiento|env[ií]o|recojo|RASTREO|ENV[IÍ]O))?\s*:?\s*([A-Z0-9]{4})\b/);
  const cla = s.match(/clave(?:\s*de\s*seguridad)?\s*:?\s*(\d{4})\b/i);
  return { orden: ord ? ord[1] : '', codigo: cod ? cod[1].toUpperCase() : '', clave: cla ? cla[1] : '' };
}

// Script que solo devuelve el texto visible (para el clic derecho "Avisar al cliente").
const textScript = () => '(() => (document.body ? document.body.innerText : "").slice(0, 20000))()';

module.exports = { URL, ORIGEN, stepScript, marcoScript, consultaAgencia, mensaje, leer, textScript };
