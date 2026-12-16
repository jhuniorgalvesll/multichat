'use strict';

// Boleta o factura en Rapifac (https://sistema.rapifac.com), con la cuenta del propio negocio, solo en esta PC.
// MultiChat acompaña el registro como lo hace el vendedor:
//   1. Si la sesión se cerró: "Inicia nueva sesión" → RUC, DNI y contraseña guardados (cifrados) → Iniciar Sesión.
//   2. Registro de comprobante: elige Boleta o Factura.
//   3. Cliente: con DNI o RUC busca al cliente; si no existe, "Cliente Nuevo" → Reniec/Sunat → Guardar.
//      Boleta sin documento: queda "Clientes varios".
//   4. Productos: escribe cada producto en "Buscar producto"; si hay uno solo que coincide lo marca y presiona
//      Agregar y pone la cantidad. Si hay varios, la lista queda abierta para que el vendedor elija.
//   5. Cuenta YAPE o PLIN y el N° de operación.
//   6. El vendedor revisa y presiona Emitir (MultiChat NUNCA lo presiona). En la ventanita "Vendedor" se elige
//      "Venta Online" (lo pidió el dueño), y Rapifac pregunta si imprimir o PDF (lo elige el vendedor).
// No usa la API interna de Rapifac ni salta verificaciones: solo escribe en la página como una persona.

const BASE = 'https://sistema.rapifac.com';
const URL_REGISTRO = `${BASE}/Comprobantes/Registro?TipoComprobante=03`;
const HOSTS = ['rapifac.com'];

// Productos escritos por el vendedor: "2 x cd 600", "cd 600 x2", "cd 600" → { q, cant }.
function leerProductos(texto) {
  return String(texto || '').split(/\n|;/).map((l) => l.trim()).filter(Boolean).slice(0, 20).map((l) => {
    let cant = 1;
    let q = l;
    let m = q.match(/^(\d+(?:[.,]\d+)?)\s*(?:x|\*|und?\.?|unid(?:ades)?)?\s+(.+)$/i);
    if (m && !/^\d+\s*(ml|l|gr?|kg|cc|lt)\b/i.test(q)) { cant = Number(m[1].replace(',', '.')); q = m[2]; }
    else if ((m = q.match(/^(.+?)\s*(?:x|\*)\s*(\d+(?:[.,]\d+)?)$/i))) { q = m[1]; cant = Number(m[2].replace(',', '.')); }
    return { q: q.trim().slice(0, 80), cant: cant > 0 && cant < 10000 ? cant : 1 };
  });
}

// Corre dentro de la página. d = { tipo: 'boleta'|'factura', doc, nombre, items: [{q,cant}], cuenta: 'YAPE'|'PLIN'|'TRANSFERENCIA'|..., formato: 'A4'|'Ticket', pdf, coti: {serie, num},
// op, vendedor, login: {ruc,dni,pass}, autoLogin, pendiente }. h = lo que ya se intentó (para no repetir).
function stepScript(d, h) {
  return `(async () => {
    const d = ${JSON.stringify(d)};
    const h = ${JSON.stringify(h || {})};
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/\\s+/g, ' ').trim();
    const palabras = (s) => norm(s).replace(/[^a-z0-9.]+/g, ' ').trim().split(' ').filter(Boolean);
    const visible = (el) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') return false;
      if (!innerWidth || !innerHeight) return el.offsetParent !== null || cs.position === 'fixed';
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    // Vigía (una vez por página): avisa al instante cuando presionas Emitir y el RUC/DNI/contraseña con que entras.
    if (!window.__mcRfVigia) {
      window.__mcRfVigia = true;
      const n = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim();
      let ultimo = '';
      const login = () => {
        const pw = [...document.querySelectorAll('input[type=password]')].filter((i) => i.offsetParent !== null);
        if (pw.length !== 1) return;
        const ins = [...document.querySelectorAll('input')].filter((i) => i.offsetParent !== null && !/^(hidden|checkbox|radio|submit|button|password)$/i.test(i.type || ''));
        const num = ins.map((i) => String(i.value || '').replace(/\\D/g, ''));
        const ruc = num.find((v) => v.length === 11) || '';
        const dni = num.find((v) => v.length >= 8 && v.length <= 9) || '';
        if (ruc && dni && pw[0].value) {
          const j = JSON.stringify({ ruc, dni, pass: pw[0].value });
          if (j !== ultimo) { ultimo = j; console.debug('__mc_rflogin__' + j); }
        }
      };
      for (const ev of ['input', 'change', 'keyup', 'keydown', 'mousedown', 'submit']) document.addEventListener(ev, () => { try { login(); } catch { /* nada */ } }, true);
      document.addEventListener('mousedown', (e) => {
        const b = e.target && e.target.closest && e.target.closest('button, a, input[type=button], input[type=submit], [role=button]');
        if (b && /^emitir$/.test(n(b.textContent || b.value))) console.debug('__mc_rf_emitir__');
      }, true);
    }
    function escribir(el, valor) {
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, valor);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: String(valor).slice(-1) }));
      el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: String(valor).slice(-1) }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const clic = (el) => { for (const ty of ['mousedown', 'mouseup', 'click']) el.dispatchEvent(new MouseEvent(ty, { bubbles: true, cancelable: true, view: window })); };
    const elegirSelect = (sel, re) => {
      const op = [...sel.options].find((o) => re.test(norm(o.textContent)));
      if (!op || sel.value === op.value) return false;
      sel.value = op.value;
      sel.dispatchEvent(new Event('input', { bubbles: true }));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    };
    // Botón visible por su texto exacto (dentro de "raiz" si se da).
    const boton = (re, raiz = document) => [...raiz.querySelectorAll('button, a, input[type=button], input[type=submit], [role=button], .btn')]
      .find((b) => visible(b) && !b.disabled && re.test(norm(b.textContent || b.value)));
    // Campo por la etiqueta que tiene a su izquierda ("Comprobante:", "Cliente:", "Nro Op"...).
    function campo(re, raiz = document) {
      const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const nodo = w.currentNode;
        const s = norm(nodo.textContent).replace(/[:*+]/g, '').trim();
        if (!s || !re.test(s) || !nodo.parentElement || !visible(nodo.parentElement)) continue;
        if (nodo.parentElement.closest('button, option, select, li')) continue;
        let n = nodo.parentElement;
        for (let i = 0; i < 4 && n; i++, n = n.parentElement) {
          const c = [...n.querySelectorAll('input:not([type=hidden]):not([type=checkbox]), select, textarea')]
            .filter((x) => visible(x) && (nodo.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING));
          if (c.length) return c[0];
        }
      }
      return null;
    }
    const texto = document.body ? document.body.innerText : '';
    const t = norm(texto);
    const out = { paso: 'otro', llenados: [], faltan: [], intentados: [], avisos: [], url: location.href };
    const host = location.hostname;

    // ---- Iniciar sesión ----
    if (/selecciona una cuenta/.test(t) && /inicia nueva sesion/.test(t)) {
      out.paso = 'cuentas';
      const b = [...document.querySelectorAll('a, button, span, div, p')].find((x) => visible(x) && norm(x.textContent) === 'inicia nueva sesion');
      if (b && d.login && (h.nueva || 0) < 2) { clic(b); out.intentados.push('nueva'); }
      return out;
    }
    const pw = [...document.querySelectorAll('input[type=password]')].filter(visible);
    if (pw.length === 1 && /iniciar sesion/.test(t)) {
      out.paso = 'login';
      const ruc = campo(/^ruc$/), dni = campo(/^dni$/);
      if (d.login && ruc && dni) {
        let lleno = false;
        if (!ruc.value) { escribir(ruc, d.login.ruc); lleno = true; }
        if (!dni.value) { escribir(dni, d.login.dni); lleno = true; }
        if (!pw[0].value) { escribir(pw[0], d.login.pass); lleno = true; }
        if (lleno) return out;
        if (d.autoLogin && (h.login || 0) < 2 && ruc.value === d.login.ruc && dni.value === d.login.dni) {
          const b = boton(/^iniciar sesion$/);
          if (b) { clic(b); out.intentados.push('login'); }
        }
      }
      return out;
    }
    if (!/(^|\\.)rapifac\\.com$/.test(host) && !/^file:/.test(location.href)) return out;
    const titulo = (t.match(/registro de (boleta|factura)/) || [])[1];
    if (!titulo) { out.paso = /menu principal|ventas/.test(t) ? 'sistema' : 'otro'; return out; }
    out.paso = 'registro';
    // N° del comprobante que se está llenando (B001 - 34732).
    const docCampo = campo(/^documento$/);
    if (docCampo) {
      const fila = docCampo.parentElement && docCampo.parentElement.parentElement;
      const vals = fila ? [...fila.querySelectorAll('input')].filter(visible).map((i) => String(i.value || '').trim()).filter(Boolean) : [docCampo.value];
      out.numero = vals.slice(0, 2).join('-');
    }
    // Ventanita "Vendedor" (aparece cuando el vendedor presiona Emitir): se elige "Venta Online".
    const vend = d.vendedor && [...document.querySelectorAll('.modal, [role=dialog], .swal2-popup, .modal-content')].find((m) => visible(m) && /^\\s*vendedor/.test(norm(m.innerText)));
    if (vend) {
      out.paso = 'vendedor';
      const quiero = norm(d.vendedor);
      const op = [...vend.querySelectorAll('button, a, [role=button], .card, li, div')].filter((x) => visible(x) && norm(x.textContent).includes(quiero) && norm(x.textContent).length < quiero.length + 40)
        .sort((a, b) => b.querySelectorAll('*').length - a.querySelectorAll('*').length)[0];
      if (op && h.emitir && (h.vendedor || 0) < 2) { clic(op); out.intentados.push('vendedor'); out.llenados.push('vendedor ' + d.vendedor); }
      return out;
    }
    const dlgImp = [...document.querySelectorAll('.modal, [role=dialog], .swal2-popup')].filter(visible).find((m) => /imprimir|vista de impresion|descargar pdf|\\bpdf\\b/.test(norm(m.innerText)));
    if (dlgImp) {
      out.dialogoImprimir = true;
      // Ya emitido: se descarga el PDF (no cambia nada del comprobante) para pasarlo al chat del cliente.
      if (d.pdf && (h.pdf || 0) < 1) {
        const b = boton(/^(pdf|descargar pdf|descargar|ver pdf|a4 pdf|pdf a4)$/, dlgImp);
        if (b) { clic(b); out.intentados.push('pdf'); }
      }
    }
    if (!d.pendiente) return out;

    // 0. Formato del comprobante (esquina: A4 / Ticket), para que el PDF salga como lo envías.
    if (d.formato) {
      const fmt = [...document.querySelectorAll('select')].find((x) => visible(x) && [...x.options].some((o) => /^a4$/.test(norm(o.textContent))) && [...x.options].some((o) => /ticket/.test(norm(o.textContent))));
      if (fmt) {
        const actual = norm(fmt.options[fmt.selectedIndex] ? fmt.options[fmt.selectedIndex].textContent : '');
        if (actual !== norm(d.formato)) {
          if ((h.formato || 0) < 3) { elegirSelect(fmt, new RegExp('^' + norm(d.formato) + '$')); out.intentados.push('formato'); return out; }
          out.faltan.push('formato ' + d.formato);
        } else out.llenados.push(d.formato);
      }
    }
    // 1. Boleta o factura.
    const comp = campo(/^comprobante$/);
    if (comp && comp.tagName === 'SELECT') {
      const actual = norm(comp.options[comp.selectedIndex] ? comp.options[comp.selectedIndex].textContent : '');
      if (!actual.includes(d.tipo)) {
        if ((h.tipo || 0) < 3) { elegirSelect(comp, new RegExp(d.tipo)); out.intentados.push('tipo'); }
        else out.faltan.push('elegir ' + d.tipo);
        return out;
      }
      if (h.tipo) out.llenados.push(d.tipo);
    }

    // 1b. Importar una cotización ("Recuperar" → Cotizaciones → Número de documento → Buscar → Seleccionar).
    if (d.coti && !h.cotiHecha) {
      const rec = [...document.querySelectorAll('.modal, [role=dialog], .modal-content')].find((m) => visible(m) && /recuperar comprobante/.test(norm(m.innerText)));
      const obs = campo(/^observacion$/);
      const yaImportada = obs && norm(obs.value).replace(/\\s/g, '').includes(norm(d.coti.serie + '-' + d.coti.num));
      if (yaImportada || (!rec && h.cotiSel)) { out.intentados.push('cotiHecha'); out.llenados.push('cotización ' + d.coti.serie + '-' + d.coti.num); }
      else if (!rec) {
        const b = boton(/^recuperar$/);
        if (b && (h.recuperar || 0) < 3) { clic(b); out.intentados.push('recuperar'); }
        else out.faltan.push('abrir Recuperar');
        return out;
      } else {
        out.paso = 'cotizacion';
        const td = campo(/^tipo documento$/, rec);
        if (td && td.tagName === 'SELECT' && !/cotizacion/.test(norm(td.options[td.selectedIndex] ? td.options[td.selectedIndex].textContent : ''))) {
          if ((h.cotiTipo || 0) < 3) { elegirSelect(td, /cotizacion/); out.intentados.push('cotiTipo'); return out; }
        }
        const tb = campo(/^tipo busqueda$/, rec);
        if (tb && tb.tagName === 'SELECT' && !/numero de documento/.test(norm(tb.options[tb.selectedIndex] ? tb.options[tb.selectedIndex].textContent : ''))) {
          if ((h.cotiBusq || 0) < 3) { elegirSelect(tb, /numero de documento/); out.intentados.push('cotiBusq'); return out; }
        }
        const fila = [...rec.querySelectorAll('tr')].find((tr) => {
          const tx = norm(tr.innerText).replace(/\\s+/g, ' ');
          return new RegExp('\\\\b' + norm(d.coti.serie) + '\\\\b').test(tx) && new RegExp('\\\\b' + d.coti.num + '\\\\b').test(tx) && boton(/seleccionar/, tr);
        });
        if (fila) {
          if ((h.cotiSel || 0) < 2) { clic(boton(/seleccionar/, fila)); out.intentados.push('cotiSel'); }
          return out;
        }
        // Serie y correlativo: las dos casillas de texto junto a "Buscar".
        const cajas = [...rec.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio])')].filter((x) => visible(x) && !x.closest('table'));
        const buscar = boton(/^buscar$/, rec);
        if (cajas.length >= 2 && buscar) {
          const [cs, cn] = cajas.slice(-2);
          if (norm(cs.value) !== norm(d.coti.serie) || String(cn.value).trim() !== d.coti.num) {
            if ((h.cotiEscribir || 0) < 3) { escribir(cs, d.coti.serie); escribir(cn, d.coti.num); out.intentados.push('cotiEscribir'); return out; }
          }
          if ((h.cotiBuscar || 0) < 3) { clic(buscar); out.intentados.push('cotiBuscar'); return out; }
        }
        out.faltan.push('no encontré la cotización ' + d.coti.serie + '-' + d.coti.num);
        return out;
      }
    }

    // 2. Cliente.
    const modal = [...document.querySelectorAll('.modal, [role=dialog], .modal-content')].find((m) => visible(m) && /registro de persona/.test(norm(m.innerText)));
    const cli = campo(/^cliente$/);
    const docCli = String(d.doc || '');
    const mCli = cli ? String(cli.value || '').match(/^\\s*(\\d+)\\s*-\\s*\\S/) : null;
    const cliOk = !docCli || Boolean(mCli && mCli[1] === docCli);
    if (modal && docCli && !cliOk) {
      out.paso = 'cliente';
      const tipoDoc = campo(/^tipo documento$/, modal);
      if (tipoDoc && tipoDoc.tagName === 'SELECT' && elegirSelect(tipoDoc, docCli.length === 11 ? /ruc/ : /dni/)) { out.intentados.push('tipoDoc'); return out; }
      const num = campo(/^numero$/, modal);
      if (num && String(num.value || '').replace(/\\D/g, '') !== docCli) { escribir(num, docCli); out.intentados.push('numero'); return out; }
      const nom = campo(/razon social/, modal);
      if (nom && !String(nom.value || '').trim()) {
        if ((h.reniec || 0) < 2) { const b = boton(/^(reniec|sunat)$/, modal) || boton(/reniec|sunat/, modal); if (b) { clic(b); out.intentados.push('reniec'); } }
        else if ((h.reniec || 0) >= 2 && (h.espera || 0) >= 4 && d.nombre && docCli.length === 8) { escribir(nom, d.nombre.toUpperCase()); out.avisos.push('Reniec no respondió: puse el nombre del ticket'); }
        else out.intentados.push('espera');
        return out;
      }
      if (nom && (h.guardar || 0) < 1) { const b = boton(/^guardar$/, modal); if (b) { clic(b); out.intentados.push('guardar'); out.llenados.push('cliente ' + nom.value); } }
      else out.faltan.push('revisa el cliente y presiona Guardar');
      return out;
    }
    if (docCli && !cliOk && cli) {
      // Primero se busca si el cliente ya existe (escribiendo su DNI/RUC en "Cliente"); si no aparece, Cliente Nuevo.
      if (!h.busca) { escribir(cli, docCli); out.intentados.push('busca'); return out; }
      const ops = [...document.querySelectorAll('li, [role=option], .dropdown-item, .ui-menu-item, .autocomplete-item, .list-group-item, .tt-suggestion, .typeahead li a')]
        .filter((o) => visible(o) && String(o.textContent || '').replace(/\\D/g, '').includes(docCli) && norm(o.textContent).length < 160);
      if (ops.length) { clic(ops[ops.length - 1]); out.intentados.push('eligeCli'); return out; }
      if ((h.busca || 0) < 4) { out.intentados.push('busca'); return out; }
      if ((h.nuevo || 0) < 2) { const b = boton(/^cliente nuevo$/); if (b) { clic(b); out.intentados.push('nuevo'); } return out; }
      out.faltan.push('cliente ' + docCli);
      return out;
    }
    if (docCli && cliOk) out.llenados.push('cliente');

    // 3. Productos (uno por pasada). Ya agregado = hay una fila con todas las palabras buscadas.
    const filas = [...document.querySelectorAll('tbody tr, tr')].filter((tr) => visible(tr) && tr.querySelector('input'));
    const textoFila = (tr) => norm([...tr.querySelectorAll('input, td')].map((x) => x.value || x.textContent || '').join(' '));
    const tieneTodo = (s, q) => palabras(q).every((p) => s.includes(p));
    const buscador = [...document.querySelectorAll('input')].find((i) => visible(i) && /buscar producto/.test(norm(i.placeholder)));
    for (let i = 0; i < (d.items || []).length; i++) {
      const it = d.items[i];
      const fila = filas.find((tr) => tieneTodo(textoFila(tr), it.q));
      if (fila) {
        if (it.cant !== 1 && !h['c' + i]) {
          const nums = [...fila.querySelectorAll('input')].filter((x) => visible(x) && !x.readOnly && !x.disabled && /^\\d+([.,]\\d+)?$/.test(String(x.value || '').trim()));
          if (nums[0]) { escribir(nums[0], String(it.cant)); nums[0].dispatchEvent(new Event('blur', { bubbles: true })); out.intentados.push('c' + i); return out; }
        }
        const stock = fila.innerText.match(/(\\d+(?:\\.\\d+)?)/);
        const stockTd = [...fila.querySelectorAll('td')].map((td) => td.innerText.trim()).find((x) => /^\\d+\\.\\d{2}$/.test(x));
        if (stockTd && Number(stockTd) < it.cant) out.avisos.push('Poco stock de ' + it.q + ': ' + stockTd);
        out.llenados.push(it.q + (it.cant !== 1 ? ' x' + it.cant : ''));
        continue;
      }
      if (!buscador) { out.faltan.push(it.q); return out; }
      if ((h['q' + i] || 0) === 0 || norm(buscador.value) !== norm(it.q)) {
        if ((h['q' + i] || 0) >= 3) { out.faltan.push('elige ' + it.q); return out; }
        escribir(buscador, it.q); out.intentados.push('q' + i); return out;
      }
      const cajas = [...document.querySelectorAll('input[type=checkbox]')].filter((c) => visible(c) && !(c.closest('tr') && filas.includes(c.closest('tr'))))
        .map((c) => ({ c, txt: norm((c.closest('li, label, tr, .item, div') || c.parentElement).textContent) }))
        .filter((x) => x.txt && x.txt.length < 200);
      if (!cajas.length) {
        if ((h['w' + i] || 0) < 6) { out.intentados.push('w' + i); return out; }
        out.faltan.push('no encontré ' + it.q); return out;
      }
      const sinPrecio = (s) => s.replace(/s\\/\\s*[\\d.,]+\\s*$/, '').trim();
      let cand = cajas.filter((x) => tieneTodo(x.txt, it.q));
      const exacto = cand.filter((x) => sinPrecio(x.txt) === norm(it.q));
      if (exacto.length === 1) cand = exacto;
      if (cand.length === 1) {
        if (!cand[0].c.checked) clic(cand[0].c);
        await sleep(150);
        const ag = boton(/^agregar$/);
        if (ag) clic(ag);
        out.intentados.push('a' + i);
        return out;
      }
      out.paso = 'elegir';
      out.faltan.push((cand.length ? 'elige ' : 'no encontré ') + it.q + (cand.length ? ' (' + cand.length + ' parecidos)' : ''));
      return out;
    }

    // 4. Cuenta (YAPE / PLIN) y N° de operación.
    const cuenta = campo(/cuenta$/);
    if (d.cuenta && cuenta && cuenta.tagName === 'SELECT') {
      const actual = norm(cuenta.options[cuenta.selectedIndex] ? cuenta.options[cuenta.selectedIndex].textContent : '');
      if (actual !== norm(d.cuenta)) {
        if ((h.cuenta || 0) < 3) { elegirSelect(cuenta, new RegExp('^' + norm(d.cuenta) + '$')); out.intentados.push('cuenta'); }
        else out.faltan.push('cuenta ' + d.cuenta);
        return out;
      }
      out.llenados.push('cuenta ' + d.cuenta);
    }
    if (d.op) {
      const nro = campo(/^nro\\.? ?op/);
      if (nro && String(nro.value || '').replace(/\\D/g, '') !== d.op) {
        // Se teclea de verdad (como una persona): algunas casillas no aceptan el valor puesto por código.
        if ((h.op || 0) < 3) { nro.focus(); nro.select(); out.teclear = d.op; out.intentados.push('op'); return out; }
        out.faltan.push('N° de operación');
      } else if (nro) out.llenados.push('N° op ' + d.op);
      else if (d.cuenta) { out.intentados.push('esperaOp'); if ((h.esperaOp || 0) < 4) return out; out.faltan.push('N° de operación'); }
    }
    const total = campo(/^importe total$/);
    out.total = total ? Number(String(total.value || '').replace(/[^\\d.]/g, '')) || 0 : 0;
    out.listo = true;
    return out;
  })()`;
}

// Mensaje corto para el aviso en MultiChat.
function resumen(r) {
  const partes = [];
  if (r.llenados && r.llenados.length) partes.push(`✓ ${[...new Set(r.llenados)].join(' · ')}`);
  if (r.faltan && r.faltan.length) partes.push(`⚠ ${r.faltan.join(' · ')}`);
  return partes.join('  ');
}

module.exports = { URL_REGISTRO, BASE, HOSTS, leerProductos, stepScript, resumen };
