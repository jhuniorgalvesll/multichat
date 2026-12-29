'use strict';

// Novedades que se muestran en el panel de MultiChat Pro (clic en el logo). La más nueva primero.
module.exports = [
  {
    version: '1.46.2',
    items: [
      '📱 Segundo destinatario: ahora también tiene su celular (junto al DNI). Sale en el ticket ("DNI … CEL …") y en el mensaje de datos para el cliente.',
    ],
  },
  {
    version: '1.46.1',
    items: [
      '👥 El segundo destinatario ahora va plegado en una sola línea ("▸ 👥 Segundo destinatario (opcional)"): haz clic para abrirlo. Así el formulario del ticket no se alarga. Se abre solo cuando ya tiene datos.',
    ],
  },
  {
    version: '1.46.0',
    items: [
      '👥 Ticket con "Otra" empresa de envío (Marvisur, Flores, Cruz del Sur…): segundo destinatario opcional, por si el primero no puede recoger. Al escribir su DNI, el nombre se busca y se llena solo, igual que el principal.',
      '🖨 En el ticket sale como "O RECOGE: nombre · DNI", y también va en el mensaje de datos para que el cliente lo confirme.',
    ],
  },
  {
    version: '1.45.2',
    items: [
      '🔑 Shalom Pro: cada registro toma solo la clave que marcas en ese momento. Ya no se cuela la clave del cliente anterior (aunque Shalom la deje escrita).',
      '📲 Con el rótulo bajado, se abre solo el chat del cliente con el rótulo y todos los datos (orden, código, clave y agencia). Revisas y presionas Enter.',
    ],
  },
  {
    version: '1.45.1',
    items: [
      '📄 Shalom Pro: el rótulo que Shalom abre en una ventanita de PDF ahora se captura (ya no tienes que bajarlo desde Google). Se guarda y va al chat del cliente con la orden, el código y la clave.',
      '📲 Si ya tenías el mensaje listo, al bajar el rótulo se pegan juntos en el chat del cliente; tú presionas Enter.',
    ],
  },
  {
    version: '1.45.0',
    items: [
      '📄 Shalom Pro: al terminar el registro, MultiChat presiona "Descargar rótulo" y guarda el PDF (Documentos › MultiChat › Rotulos).',
      '📲 Al pegar en el chat del cliente va el rótulo con el mensaje como descripción (N° de orden, código, clave y agencia): un solo envío, tú presionas Enter.',
      '🔁 Si el mensaje ya se pegó y luego bajas el rótulo, se adjunta aparte en el mismo chat.',
    ],
  },
  {
    version: '1.44.0',
    items: [
      '📑 Facturar desde una cotización: en el panel 🧾 escribe el N° de cotización (ej. 2015). MultiChat elige boleta o factura, abre "Recuperar" en Rapifac, busca Cotizaciones → Número de documento → C001-2015 → Seleccionar, y se importan el cliente y todos los productos con sus cantidades.',
      '🔎 Si en el chat abierto enviaste cotizaciones, el panel te ofrece "Usar C001-2015 (la última del chat)": el cliente paga la última.',
      '💳 Luego pone la cuenta (Yape, Plin, Transferencia), el N° de operación y A4. Tú presionas Emitir; se elige VENTA ONLINE y el PDF va al chat del cliente.',
    ],
  },
  {
    version: '1.43.0',
    items: [
      '💳 Facturación: la cuenta se elige según cómo pagó el cliente: Yape → YAPE, Plin → PLIN, banco → TRANSFERENCIA (también Tarjeta o Efectivo).',
      '🔢 El N° de operación ahora se teclea de verdad en Rapifac (antes a veces quedaba vacío). Si falta, te aviso.',
      '📄 Antes de emitir se pone el formato A4 (lo cambias a Ticket en ✏️ Editar cuenta). Después de Emitir y VENTA ONLINE, MultiChat baja el PDF y lo pone en el chat del cliente: tú presionas Enter.',
      '📁 Los PDF quedan en Documentos › MultiChat › Comprobantes.',
    ],
  },
  {
    version: '1.42.2',
    items: [
      '🔑 Shalom Pro: apenas marcas la clave de 4 dígitos, el título de la ventana dice "🔑 Clave 2895 anotada", así sabes que ya se capturó y que irá en el mensaje al cliente.',
      '🛠 Se reconoce mejor la pantalla "¡Crea tu Clave de Seguridad!" (título en dos líneas, teclado de Shalom y casillas ocultas).',
    ],
  },
  {
    version: '1.42.1',
    items: [
      '🔑 Shalom Pro: ahora sí anota la clave de 4 dígitos aunque Shalom la oculte con puntitos o la pida en 4 casillas (lee los números que marcas en su teclado). Va en el mensaje para el cliente.',
      '🔎 El código de rastreo (ej. 37JW) se lee también de "Ver Detalle" aunque se abra en una ventanita o diga "Código de rastreo"; espero un poco más para que salga todo en un solo mensaje: orden, código y clave.',
    ],
  },
  {
    version: '1.42.0',
    items: [
      '🧾 Botón de facturación en la barra (en lugar de ⚡): abre la boleta o factura en un panel al costado del chat, así sigues viendo la conversación mientras llenas.',
      '💾 Lo que escribes no se borra al cerrar el panel: queda guardado hasta que emitas el comprobante (o presiones "Limpiar").',
      '🏢 Cuentas de facturación: elige con qué cuenta facturas o agrega otra (por ejemplo otra empresa), cada una con su propio usuario y vendedor. Sin paso de configuración: la primera cuenta se crea sola.',
      '⚡ Las respuestas rápidas siguen en clic derecho y en Ctrl+K → "Insertar respuesta rápida".',
    ],
  },
  {
    version: '1.41.0',
    items: [
      '🧾 Boleta o factura en Rapifac: en Pagos de hoy, cada pago tiene "🧾 Boleta / Factura". Eliges boleta o factura, el DNI o RUC y escribes los productos (ej. "2 x CD 600"). MultiChat abre Rapifac en una ventana emergente y llena: tipo, cliente (lo busca o lo registra con Reniec/Sunat), productos de tu inventario con su cantidad, cuenta YAPE o PLIN y el N° de operación.',
      '✋ Tú revisas y presionas Emitir; en "Vendedor" se elige VENTA ONLINE solo. Si un producto tiene varios parecidos, la lista queda abierta para que elijas. Te aviso si el total no coincide con el pago.',
      '🔒 Solo en esta PC: la primera vez eliges tu sistema de facturación; en otras computadoras queda apagado hasta configurarlo. El RUC, DNI y contraseña de Rapifac se guardan cifrados y MultiChat entra solo cuando se cierra la sesión.',
    ],
  },
  {
    version: '1.40.0',
    items: [
      '🌿 MultiChat más liviano (la PC calienta menos): los avisos de Yape y Plin de Enlace Móvil solo se leen cuando llega algo nuevo (antes se revisaba la base de avisos cada 5 segundos aunque no hubiera nada).',
      '🌿 La lista completa de agencias Shalom se renueva cuando nadie usa la PC (y no con batería), con menos trabajo de dibujo; ya no mientras atiendes.',
      '🌿 Si estás en otro programa, MultiChat revisa los chats con menos frecuencia y detiene sus animaciones. En laptop con batería, las cuentas sin usar se suspenden a los 5 minutos.',
      '🛠 Corregido: el Creador de estados y ofertas volvió a funcionar.',
    ],
  },
  {
    version: '1.39.1',
    items: ['🏢 Agencias Olva más a la mano: clic derecho en el chat → 📝 Pedir datos de envío → "Buscar agencias Olva", y al seleccionar un lugar (ej. "Huancayo") → clic derecho → "Ver agencias Olva en Huancayo". También en el buscador rápido (Ctrl+K): escribe "olva".'],
  },
  {
    version: '1.39.0',
    items: [
      '🏢 Agencias Olva: el buscador de agencias ahora tiene Shalom | Olva y se elige solo según la empresa del ticket. Con Olva salen todas sus tiendas y agentes del Perú (lista oficial, 433), diferenciados (🏬 Tienda / 🤝 Agente), con su horario y si están 🟢 abiertos o 🔴 cerrados ahora.',
      '🖨 En el ticket Olva "recojo en agencia": botón "Buscar agencia Olva" y "Usar en el ticket" pone el nombre y la dirección de la agencia. Si escribes el nombre (ej. Chachapoyas), la dirección se llena sola.',
      '🔄 La lista de Olva se actualiza sola cada 6 horas (las agencias nuevas aparecen y las cerradas desaparecen).',
    ],
  },
  {
    version: '1.38.1',
    items: ['🧾 N° de operación también de los Plin de Interbank (y BBVA / Scotiabank) que llegan a tu Yape: la captura "Plineo exitoso · Código de operación 75203157" ahora se lee sola al abrir el chat del cliente y el número queda en Pagos de hoy para copiarlo a Rapifac.'],
  },
  {
    version: '1.38.0',
    items: [
      '🔑 El mensaje de Shalom Pro para el cliente ahora lleva todo: N° de orden, código (lo lee de "Ver Detalle"), la clave de 4 dígitos que marcaste (se captura al instante, aunque presiones Continuar enseguida), la agencia y cómo rastrear su envío.',
      '🔒 Shalom Pro entra solo: tu usuario y contraseña se guardan al entrar (cifrados, solo en esta PC) y, cuando Shalom cierra la sesión, MultiChat los escribe, marca "Recuérdame" y presiona Iniciar sesión. Para borrarlos: ⚙ → MultiChat Pro.',
    ],
  },
  {
    version: '1.37.1',
    items: ['🪟 Shalom Pro como ventana emergente encima de MultiChat: aparece al presionar "📦 Registrar en Shalom Pro" o al imprimir un ticket Shalom, y se oculta sola 20 segundos después de registrar el envío (o al pegar el mensaje en el chat del cliente). La ✕ también la oculta; la sesión queda abierta para la próxima vez.'],
  },
  {
    version: '1.37.0',
    items: [
      '🔒 Shalom Pro cierra la sesión tras 15 minutos sin uso (seguridad de Shalom): MultiChat te avisa y, cuando vuelves a entrar, sigue el registro desde "Registra" y vuelve a poner origen, destino y DNI.',
      '🔑 Opcional: guardar tu usuario y contraseña de Shalom Pro en esta PC (cifrados con Windows; no se comparten con otras PCs ni van en la copia de seguridad). Cuando Shalom cierre la sesión se escriben solos y tú solo presionas Ingresar. Para borrarlos: ⚙ → MultiChat Pro → "Olvidar usuario y contraseña de Shalom Pro".',
    ],
  },
  {
    version: '1.36.1',
    items: ['🪟 Shalom Pro ahora se abre en una ventana aparte (no como pestaña fija): aparece al registrar un envío y la cierras cuando terminas. Tu sesión de Shalom Pro sigue guardada. Para abrirla a mano: ⚙ → MultiChat Pro → "📦 Abrir Shalom Pro".'],
  },
  {
    version: '1.36.0',
    items: [
      '📦 Shalom Pro paso a paso, como lo haces tú: al imprimir (o guardar en PDF) un ticket Shalom, se abre Shalom Pro en "Registra". Tú eliges el tamaño y Continuar; MultiChat elige Origen (LIMA / CAÑETE / MALA / MALA) y el Destino del ticket, y escribe el DNI del cliente (si Shalom no lo conoce, también nombres, apellidos y celular). La declaración jurada, la clave de 4 dígitos y Registrar los haces tú.',
      '🔑 Al terminar ("Envío registrado · N° de registro V333 - 108269159"), MultiChat pone la orden en el ticket y deja copiado el mensaje para el cliente con la orden, la clave de seguridad que creaste, la agencia y su dirección. Clic en el aviso y se pega en su chat (tú presionas Enter). Se puede apagar en ⚙ → MultiChat Pro.',
    ],
  },
  {
    version: '1.35.0',
    items: [
      '📦 Registrar en Shalom Pro desde el ticket: Shalom Pro se abre como pestaña de MultiChat (entras con tu cuenta una vez). En el ticket del cliente presiona "📦 Registrar en Shalom Pro": se llenan solos el origen (Mala), el destino, el DNI, el nombre y el celular. Tú eliges el tamaño del paquete y presionas Registrar.',
      '🔑 Al registrar, MultiChat lee el N° de orden y la clave de la pantalla, pone la orden en el ticket y deja copiado el mensaje para el cliente. Clic en el aviso y se pega en su chat (tú presionas Enter). También: clic derecho en Shalom Pro → "Avisar al cliente: N° de orden y clave".',
    ],
  },
  {
    version: '1.34.1',
    items: ['🏢 La dirección de la agencia Shalom se llena sola también con la ficha corta (por ejemplo "Lurigancho / Chosica" o "Lima / Lurigancho / Chosica"), además de la ficha completa "Lima / Lima / Lurigancho / Chosica". Solo con Shalom.'],
  },
  {
    version: '1.34.0',
    items: [
      '✅ Aviso cuando el cliente confirma la agencia: después de mandarle agencias Shalom, si responde "sí, correcto", "la 2" o el nombre de la agencia, aparece "Cliente confirmó la agencia X · 🖨 Imprimir ticket". Un clic y se abre el ticket ya lleno con la agencia, su dirección y los datos que el cliente escribió en el chat (nombre, DNI, celular). Tú revisas e imprimes.',
      '🚚 Avisar envío al cliente con la foto de la guía: clic derecho en la foto de la guía de Shalom (o "🚚 Avisar envío" en Impresiones de hoy, o Ctrl+K). MultiChat lee el N° de orden y el código, reconoce al cliente entre los tickets de hoy y deja pegado en su chat el mensaje "¡Tu pedido ya fue enviado!" con la orden, el código y la agencia. Tú solo presionas Enter.',
    ],
  },
  {
    version: '1.33.0',
    items: ['🏢 El ticket recuerda la agencia Shalom que le mandaste al cliente: si le enviaste una sola, al abrir su ticket el destino y la dirección ya están puestos. Si le enviaste varias, arriba del destino aparecen "Agencias que le enviaste" y eliges con un clic la que confirmó.'],
  },
  {
    version: '1.32.2',
    items: ['🏢 Ticket de Shalom con la dirección de la agencia automática: al poner el destino de la ficha (por ejemplo "Piura / Piura / Piura / Av. Grau"), la dirección de esa agencia se llena sola desde la lista oficial. Si escribiste otra dirección a mano, se respeta. Solo con Shalom.'],
  },
  {
    version: '1.32.1',
    items: ['🖨 El ticket de envío vuelve a ser como antes: se quitaron "Pago del cliente" y "N° de operación" del formulario y de la etiqueta impresa. El N° de operación sigue en Pagos de hoy para copiarlo a la boleta.'],
  },
  {
    version: '1.32.0',
    items: ['🧾 N° de operación automático: cuando el cliente te manda la captura de su Yape o Plin y abres su chat, MultiChat lee la captura (en tu PC, sin internet) y guarda el N° de operación en ese pago de "Pagos de hoy". Solo haces clic en el número para copiarlo y lo pegas en Rapifac (Nro Op). Se reconoce el pago por el monto y el código de seguridad (o la hora).'],
  },
  {
    version: '1.31.0',
    items: [
      '💻 Todas tus PCs al día: si una versión nueva ya se descargó y nadie usa la PC por 15 minutos, se instala sola (MultiChat se cierra unos segundos y vuelve a abrirse con tus cuentas). Mientras trabajas, nunca. Se puede apagar en ⚙ → MultiChat Pro.',
      '⬇️ Si la descarga automática falla (antivirus, internet de la empresa), se reintenta cada 10 minutos y, si sigue fallando, te avisa con un botón para bajar el instalador.',
      '🖥️ Con "Mismos ajustes en varias PCs", en Acerca de ves qué versión tiene cada PC y cuál está atrasada.',
    ],
  },
  {
    version: '1.30.0',
    items: [
      '🔍 Buscador rápido (Ctrl + K): desde cualquier chat presiona Ctrl + K y escribe lo que quieres: "ticket", "agencias Huancayo", "pagos", el nombre de un cliente, una respuesta rápida, una cuenta o un RUC/DNI. Enter y listo. También con la lupa de la barra.',
      '🧾 N° de operación para la boleta o factura: en Pagos de hoy cada pago muestra su N° de operación y se copia con un clic. Se guarda solo al verificar la captura del cliente, o lo escribes una vez. En el ticket eliges el pago del cliente (se sugiere solo por su nombre) y se imprime "PAGO: Yape · S/ 50.00 · OP. 12345678". También se copia desde Impresiones de hoy y desde el buscador (escribe parte del número).',
    ],
  },
  {
    version: '1.29.2',
    items: ['🏢 Agencias Shalom siempre al día: la lista viene renovada (508 agencias, con 9 locales nuevos como Collasuyo y Huayruropata en Cusco o El Ferrocarril en Santa Anita). Las agencias recién abiertas salen con la etiqueta "🆕 Agencia nueva" por 30 días. Si al buscar aparece un local que aún no estaba en tu lista, se agrega al momento. Si la página de Shalom no responde, se reintenta en 45 minutos en vez de esperar 6 horas. Si Shalom solo corrige la dirección de una agencia, ya no se avisa como cerrada y nueva.'],
  },
  {
    version: '1.29.1',
    items: ['🏢 Agencias más directas: al buscar ya no sale todo marcado. Cada agencia tiene su botón "💬 Enviar" para mandar solo esa al chat, puedes marcar una o varias, y "Seleccionar todas" las marca todas de un clic (hasta 30). Si mandas una sola, el mensaje dice "Agencia Shalom en…".'],
  },
  {
    version: '1.29.0',
    items: [
      '🏢 Agencias Shalom en cualquier lugar del Perú: ahora entiende ciudades con otro nombre que su distrito (Puerto Maldonado, Pucallpa…) y nombres mal escritos (Huancabelica). Si el pueblo no tiene agencia Shalom (Lircay, Puquio, Kimbiri…), te muestra al instante las más cercanas con sus kilómetros, y el mensaje para el cliente lo dice.',
      '📦 Olva con dos tipos de envío: al elegir Olva en el ticket, escoge "Envío a domicilio" (dirección de la casa, distrito y referencias) o "Recojo en agencia" (solo el nombre y la dirección de la agencia Olva). El ticket imprime solo los datos de ese tipo y lo marca bien visible.',
    ],
  },
  {
    version: '1.28.2',
    items: ['🗑️ Menús de WhatsApp completos: en el último mensaje del chat (por ejemplo un PDF), el menú ya no queda cortado abajo. Si no cabe, MultiChat lo sube para que se vea "Eliminar"; si es más alto que la ventana, le pone su propio scroll.'],
  },
  {
    version: '1.28.1',
    items: ['🪟 La ventana se ajusta a tu pantalla: ya no queda debajo de la barra de Windows, así los menús de WhatsApp (Eliminar, Reenviar…) se ven completos. En laptops con pantalla pequeña se abre maximizada, y recuerda el tamaño y la posición que le des. Si la pasas a otro monitor, se acomoda sola.'],
  },
  {
    version: '1.28.0',
    items: ['🎓 Modo vendedor nuevo: una guía al costado del chat con los pasos para atender una venta (saludar, entender qué necesita, precio, envío, agencia, datos, cobrar, verificar el pago, ticket y despedida). Cada paso trae un consejo y un botón que lo hace (pegar el mensaje, abrir agencias, el ticket…). Cada cliente lleva su avance, y el pago y el ticket se marcan solos. Puedes escribir tus propios pasos. Está en ⚙ → Ventas y envíos.'],
  },
  {
    version: '1.27.0',
    items: ['🗺️ Mapa de tus ventas: un mapa del Perú que se pinta según a qué departamentos envías más, con el ranking y las provincias o distritos (Huancayo, Cañete, San Juan de Miraflores…). Se arma solo con tus tickets impresos; puedes ver este mes, el mes pasado, 3 meses, 12 meses o todo. Solo guarda cantidades, en tu PC. Está en ⚙ → MultiChat Pro → Mapa de tus ventas.'],
  },
  {
    version: '1.26.1',
    items: ['🏢 Mensaje de agencias más limpio: cada agencia sale como en la ficha oficial de Shalom (nombre, ubicación, dirección, tamaño con pesos, horario y teléfono), cada dato en su línea y con espacios, para que en el celular no se vea apretado. Las agencias salen ordenadas por provincia y distrito.'],
  },
  {
    version: '1.26.0',
    items: ['🏢 Agencias Shalom con su ficha completa, igual que en la página oficial: ubicación (Lima / Cañete / Mala), dirección, cuánto peso envía y recibe cada agencia, y horario. Todo eso se ve en la ventana de agencias y se pega en el chat del cliente. Buscar una provincia (Huancayo, Cañete…) trae también sus distritos.'],
  },
  {
    version: '1.25.2',
    items: ['🏢 Ventana de agencias: "Cerrar" y "Pegar en el chat" se ven siempre, aunque la pantalla sea baja (la lista se achica y tiene su propio scroll). Se puede mover arrastrando el título; doble clic la centra. Arreglada la actualización diaria de la lista en Windows ("mostró solo 0 agencias").'],
  },
  {
    version: '1.25.1',
    items: ['📞 Llamadas de WhatsApp: MultiChat ya no bloquea la ventana de la llamada y permite elegir parlante o audífonos y compartir pantalla (tú eliges qué pantalla). Las llamadas desde el navegador las está activando WhatsApp poco a poco: si los botones siguen grises, tu cuenta todavía no las tiene.'],
  },
  {
    version: '1.25.0',
    items: ['⚡ Agencias Shalom al instante: la app ya trae las 501 agencias del Perú, así que aparecen mientras escribes (Huancayo, Surco, Junín…) sin esperar. En segundo plano revisa la página de Shalom (máx. 8 s) y suma las que falten; la lista se sigue actualizando sola cada día.'],
  },
  {
    version: '1.24.0',
    items: ['🏢 Agencias Shalom al día: MultiChat guarda la lista completa de la página oficial (unas 500 agencias de todo el Perú), la actualiza sola cada día y avisa qué agencias son nuevas y cuáles cerraron.'],
  },
  {
    version: '1.23.3',
    items: ['Agencias Shalom más rápidas: "SURCO" ya no se queda buscando. La lista de Lima y Callao se prepara sola al abrir la app, y mientras busca se ven los segundos.'],
  },
  {
    version: '1.23.2',
    items: ['Agencias Shalom: ahora encuentra todas las agencias del distrito aunque escribas el nombre corto (Surco, SJL, SJM, SMP, VES, VMT, Magdalena, Chosica…) o un distrito de Lima con nombre repetido en provincias (San Miguel, Miraflores). Departamentos y provincias traen todas sus agencias.'],
  },
  {
    version: '1.23.1',
    items: ['Agencias Shalom: corregido "no muestra agencias" en lugares como Santiago de Surco. Ahora se puede seleccionar el mensaje del cliente con su dirección → clic derecho → "Agencias Shalom cerca de…", y la agencia de su misma calle sale primero.'],
  },
  {
    version: '1.23.0',
    items: ['🏢 Agencias Shalom por lugar: escribe Huancayo, Ayacucho o San Juan de Miraflores y salen las agencias de la página oficial de Shalom; marcas las que quieres y se pegan en el chat para que el cliente elija.'],
  },
  {
    version: '1.22.1',
    items: ['Verificador de pagos: compara también el código de seguridad (Yape) y el N° de operación (Yape y Plin). Si no coinciden avisa "⚠ El código NO coincide" (posible captura editada).'],
  },
  {
    version: '1.22.0',
    items: [
      '✅ Confirmar pago en 1 clic: en el aviso del Yape y en Pagos de hoy, abre el chat del cliente y pega "¡Recibimos tu pago!".',
      '🧾 Constancia al chat: imagen con monto, nombre, hora y código del pago, para mandarla al cliente.',
      '⚠ Aviso si Enlace Móvil se cierra (los Yape no llegarían), con voz.',
      '🔎 Buscar en Impresiones de hoy por nombre, DNI, celular o N° de pedido.',
      'Las cuentas que usan mucha memoria y no estás usando se recargan solas (la PC no se pone lenta).',
    ],
  },
  {
    version: '1.21.6',
    items: ['Más seguridad: los enlaces de los chats solo abren páginas web, correo o teléfono (no programas de Windows); sin ventanas emergentes de publicidad en SUNAT, eldni y Shalom; el programa ya no se puede usar para correr otro código.'],
  },
  {
    version: '1.21.5',
    items: ['Barra más limpia: los botones ✨ IA y ⏰ Recordatorios se quitaron (más espacio para las pestañas). Siguen en ⚙ → Herramientas y en el clic derecho del chat.'],
  },
  {
    version: '1.21.4',
    items: ['Corregido: el dólar del día ya aparece en la barra. Ahora es el tipo de cambio de SUNAT (compra y venta).'],
  },
  {
    version: '1.21.3',
    items: ['Botón de ventanas de una en una: un clic muestra 2 cuentas, otro clic 3, y así hasta todas; el siguiente vuelve a una. El botón muestra cuántas se ven.'],
  },
  {
    version: '1.21.2',
    items: ['En la barra, en letra fina: dólar del día (oficial del BCRP; pasa el mouse para ver compra y venta) y cuántos días faltan para la próxima fecha especial (Navidad, Fiestas Patrias, Día de la Madre…).'],
  },
  {
    version: '1.21.1',
    items: ['Pestañas movibles: arrástralas a la izquierda o a la derecha y quedan en ese orden. También: clic derecho en la pestaña → "Mover a la izquierda / derecha".'],
  },
  {
    version: '1.21.0',
    items: [
      'Clientes VIP: clic derecho en el chat → "⭐ Marcar como VIP". Sus mensajes avisan con estrella, borde dorado y un sonido especial.',
      'Corrector de ortografía en español al escribir: clic derecho sobre la palabra subrayada para ver sugerencias.',
      'Mismos ajustes en varias PCs: eliges una carpeta de OneDrive o Google Drive y las respuestas rápidas, remitentes y formularios se comparten solos.',
      'Tema por temporada: colores y saludo en Navidad, Año Nuevo, Fiestas Patrias, Día de la Madre y más.',
    ],
  },
  {
    version: '1.20.0',
    items: ['📝 Pedir datos de envío → "📋 Opciones de envío (para que el cliente elija)": pega en el chat la información de Olva y Shalom ordenada para WhatsApp. Se edita en "Editar formularios".'],
  },
  {
    version: '1.19.8',
    items: ['Consulta RUC → "Pegar en el chat": solo la razón social (o nombre) y el RUC.'],
  },
  {
    version: '1.19.7',
    items: ['Corregido: "Pegar en el chat" y "Usar en el ticket" ya no usan el nombre de una consulta anterior. Con RUC se pegan sus datos completos (nombre, RUC, DNI, estado, condición y domicilio).'],
  },
  {
    version: '1.19.6',
    items: ['Ticket de envío: con el DNI escrito y el destinatario vacío, el nombre se busca y se llena solo.'],
  },
  {
    version: '1.19.5',
    items: ['Consulta DNI: el nombre completo llega solo a MultiChat. Botones "💬 Pegar en el chat" (nombre y DNI para WhatsApp) y "🖨 Usar en el ticket" (destinatario y DNI).'],
  },
  {
    version: '1.19.4',
    items: ['Consulta: el RUC va a SUNAT y el DNI abre directo la búsqueda de datos por DNI con el número escrito (ya no pasa por SUNAT).'],
  },
  {
    version: '1.19.3',
    items: ['Consulta RUC/DNI → "🖨 Usar en el ticket": el nombre y el DNI pasan al ticket de envío para imprimirlo. Si el DNI no tiene RUC, pegas el nombre y listo.'],
  },
  {
    version: '1.19.2',
    items: ['DNI sin RUC: botón "Buscar nombre en eldni.com" que abre esa página con el DNI copiado (lo pegas con Ctrl+V).'],
  },
  {
    version: '1.19.1',
    items: ['Consulta DNI: si la persona no tiene RUC, MultiChat lo dice claro y cierra la ventana de SUNAT.'],
  },
  {
    version: '1.19.0',
    items: ['Consultar RUC o DNI en SUNAT gratis: selecciona el número en el chat → clic derecho → "🔎 Consultar en SUNAT" (o ⚙ → Consultar RUC o DNI). Abre la página oficial y te muestra los datos para copiar.'],
  },
  {
    version: '1.18.5',
    items: ['"✨ Sugerir 3 respuestas" gratis: sin clave, MultiChat arma las respuestas con tus "Datos de tu negocio" (precios, envíos, pagos, horario), sin IA.'],
  },
  {
    version: '1.18.4',
    items: ['Consultar envío gratis: sin clave de Anthropic, MultiChat arma las 3 respuestas con lo que dice Shalom (sin IA y sin costo).'],
  },
  {
    version: '1.18.3',
    items: ['Consultar envío: si la foto del ticket se leyó con una letra confundida (W por V, O por 0…), la app prueba las parecidas y corrige el código sola.'],
  },
  {
    version: '1.18.2',
    items: ['Actualizaciones: botón "Actualizar ahora" en el aviso y en el panel del logo (se cierra unos segundos y vuelve a abrirse). "Buscar actualizaciones" encuentra la versión más nueva aunque ya haya otra descargada.'],
  },
  {
    version: '1.18.1',
    items: [
      'Consultar envío: corregido el estado leído de Shalom (a veces decía "Entregado" cuando estaba "En origen").',
      'Clic derecho sobre la foto del ticket de Shalom → "📦 Consultar envío Shalom con este ticket": lee el N° de orden y el código de la foto.',
    ],
  },
  {
    version: '1.18.0',
    items: ['Asistente con IA: "📦 Consultar envío" revisa el rastreo de Shalom con el N° de orden y el código del ticket y propone 3 respuestas solo con lo que dice Shalom.'],
  },
  {
    version: '1.17.4',
    items: ['La PC vuelve a apagar la pantalla y suspenderse normal (ya no se calienta). "Seguir avisando con la pantalla apagada" queda apagado; se puede activar en ⚙ → Pagos.'],
  },
  {
    version: '1.17.3',
    items: ['Pagos de hoy: los Yape que llegaron antes de la actualización también muestran su código de seguridad.'],
  },
  {
    version: '1.17.2',
    items: ['Yape: la voz también dice el código de seguridad (3 dígitos), y se ve en el aviso y en Pagos de hoy.'],
  },
  {
    version: '1.17.1',
    items: ['La calificación se pide una vez al día hasta que la envíes (en PCs nuevas, desde el día siguiente a instalar).'],
  },
  {
    version: '1.17.0',
    items: [
      'Nuevo "⭐ Calificar MultiChat" (clic en el logo o en ⚙): elige estrellas, escribe tu comentario y envíalo por WhatsApp.',
    ],
  },
  {
    version: '1.16.0',
    items: [
      'Pago ↔ chat: al llegar un Yape te sugiere el chat del cliente y con un clic se abre.',
      'Aviso de pago repetido (mismo nombre y monto en menos de 15 minutos).',
      'Ticket: código del pedido en barras, QR o los dos (Remitentes).',
      'Formularios y botones para Marvisur, Flores y Cruz del Sur.',
      'Respuestas rápidas con {cliente} y {pedido}.',
      'Modo compacto (⚙ → Apariencia) y guía de inicio de 4 pasos para PCs nuevas.',
    ],
  },
  {
    version: '1.15.0',
    items: [
      'MultiChat ahora también para Mac (chip Apple M1, M2, M3, M4 e Intel).',
      'En Mac: los pagos se dicen con la voz de Mac, Cmd+C / Cmd+V funcionan en los chats y los atajos se muestran con ⌘.',
    ],
  },
  {
    version: '1.14.0',
    items: [
      'Actualización obligatoria: si la PC está muy atrasada (3 versiones o más) o la actualización espera 10 días, aparece un aviso con cuenta regresiva de 10 minutos y se actualiza sola, directo a la última versión.',
      'Si estás usando la PC cuando termina la cuenta, espera a que la dejes un minuto. Tus cuentas siguen conectadas.',
    ],
  },
  {
    version: '1.13.0',
    items: [
      'Recordatorio de actualización: si una versión nueva espera más de 2 días sin instalarse, aparece un aviso suave (cada 3 días). Desde la semana se pide actualizar.',
      'Botón "Actualizar ahora": MultiChat se cierra unos segundos, se actualiza y vuelve a abrirse solo, con tus cuentas conectadas.',
    ],
  },
  {
    version: '1.12.1',
    items: ['Remitentes de tickets: en una PC nueva la app empieza sin remitentes y pide agregar los datos de tu propia empresa la primera vez. Si ya tenías remitentes, se quedan igual.'],
  },
  {
    version: '1.12.0',
    items: [
      'Más liviana: el instalador y la app pesan menos, abre más rápido y usa menos memoria (las cuentas sin usar se duermen a los 15 minutos y los chats se revisan con menos frecuencia).',
      'Nuevo "📱 Conectar mi celular": eliges Android o iPhone y te muestra solo los pasos de tu celular para que lleguen los avisos de Yape, Plin y tu banco.',
    ],
  },
  {
    version: '1.11.0',
    items: [
      'Pantalla apagada: MultiChat pone la pantalla en negro sin dejar que la laptop se duerma, así los Yape se dicen y se registran al instante.',
      'Impresiones de hoy: botón ✏️ Editar para corregir un ticket y volver a imprimirlo (reemplaza al anterior).',
    ],
  },
  {
    version: '1.10.8',
    items: ['La voz de los pagos ahora usa el motor de voz de Windows: suena siempre, aunque estés escuchando música o YouTube, con voz de mujer y al volumen máximo.'],
  },
  {
    version: '1.10.7',
    items: ['Ficha de agencia copiada de la página de Shalom: se lee bien aunque venga en otro orden ("a km", "Grande / Co") o con el lugar partido en dos líneas.'],
  },
  {
    version: '1.10.6',
    items: ['Corregido: al seleccionar el mensaje del cliente junto con la ficha de Shalom, el Destino ahora es "Lima / Cañete / Mala / Mala" (no "MALA") y la Dirección es la completa.'],
  },
  {
    version: '1.10.5',
    items: ['Ticket con Shalom: solo se ven Destino y Dirección de la agencia (los demás campos se ocultan y quedan vacíos).'],
  },
  {
    version: '1.10.4',
    items: ['El aviso "Falta: apellidos (nombre completo)" ahora también vale para Olva y cualquier otra empresa.'],
  },
  {
    version: '1.10.3',
    items: [
      'Olva: después de la dirección de la casa, las líneas sin título van a Referencia 1, Referencia 2 y Nota.',
      'Shalom: avisa si el destinatario no tiene nombre y apellidos completos ("Falta: apellidos").',
      'Las frases como "En un momento le envío los datos" ya no se toman como datos.',
    ],
  },
  {
    version: '1.10.2',
    items: ['Shalom con ficha oficial: DESTINO = "Lima / Cañete / Mala / Mala" y DIRECCIÓN = la línea completa con su referencia (Olva sigue igual).'],
  },
  {
    version: '1.10.1',
    items: [
      'Los datos de envío se detectan aunque el formulario no se haya mandado con el botón 📝 (basta con que esté en el chat abierto, enviado hoy).',
      'Lectura más segura de los mensajes de WhatsApp Web.',
      'Nuevo en ⚙ → Ventas y envíos: "Revisar lectura de datos de envío" para ver qué está leyendo la app.',
    ],
  },
  {
    version: '1.10.0',
    items: [
      'Datos de envío automáticos: después de mandar el formulario, cuando el cliente responde te avisa "📦 envió sus datos" y abre el ticket ya lleno.',
      'Entiende respuestas sin títulos y en varios mensajes, y te dice qué falta (por ejemplo, el DNI).',
      'Shalom: usa la ficha oficial de la agencia que le mandas al cliente (agencia, destino, dirección y referencia).',
      'Cuando el cliente responde "sí, correcto" a tus datos de confirmación, avisa "✅ listo para imprimir".',
    ],
  },
  {
    version: '1.9.3',
    items: [
      'Pagos solo del día de trabajo (desde las 7:00 a. m.): al día siguiente se borran solos y empieza en S/ 0.00.',
      'Se quitaron los días anteriores y el Excel.',
      'Nuevo: Impresiones de hoy, con Reimprimir y cuántos tickets de Shalom y Olva. También se borra al día siguiente.',
    ],
  },
  {
    version: '1.9.2',
    items: [
      'Yapeos que llegan por correo del BCP ("Recibiste un yapeo de S/ 1,157.00 de …"): se avisan, se dicen en voz y se suman.',
      'Se toman del aviso del nuevo Outlook; los demás correos se ignoran y no se guardan.',
    ],
  },
  {
    version: '1.9.1',
    items: [
      'Corregido: los Yape con el nombre oculto ("Yodver Lim*") no se sumaban. Ahora sí, y se recuperan los de hoy y ayer.',
      'El total cobrado muestra cuántos Yape y cuántos Plin hay, con su suma.',
    ],
  },
  {
    version: '1.9.0',
    items: [
      'Configuración nueva: panel que se desliza desde la derecha, con buscador, accesos rápidos y secciones.',
      'Bienvenida del día: lo cobrado ayer y hoy, envíos pendientes, mensajes y recordatorios.',
      'Los botones de la barra muestran su nombre al pasar el mouse.',
      'Color de la app a elección: violeta, azul, verde, naranja o rosa.',
      'Animaciones: cambio de pestaña, ventanas y el total cobrado.',
    ],
  },
  {
    version: '1.8.4',
    items: ['La burbuja aparece solo 3 segundos si estás usando otra app, y 2 minutos si la PC está sin uso.'],
  },
  {
    version: '1.8.3',
    items: [
      'Las pestañas se achican solas para que entren todas; con muchas, se ve solo el ícono con su contador.',
      'Se quitó el botón de ofertas de la barra (sigue en ⚙ → Crear estado u oferta).',
    ],
  },
  {
    version: '1.8.2',
    items: [
      'Corregido el error al verificar una captura copiada ("clipboard.readImage is not a function").',
      'La burbuja flotante viene apagada; si la activas, aparece 2 minutos al llegar un mensaje o pago.',
    ],
  },
  {
    version: '1.8.1',
    items: ['MultiChat ya no se queda encima de los demás programas: al hacer clic en otro, pasa atrás como cualquier ventana.'],
  },
  {
    version: '1.8.0',
    items: [
      'Asistente con IA: selecciona el mensaje del cliente y te sugiere 3 respuestas para pegar en el chat.',
      'Usa los datos de tu negocio (precios, envíos, pagos) y no inventa: tú revisas y envías.',
    ],
  },
  {
    version: '1.7.0',
    items: [
      'Verificador de pagos: clic derecho en la captura del cliente → te dice si el pago llegó o si puede ser falsa.',
      'Creador de estados y ofertas: foto, precio y logo en una imagen lista para pegar o subir a estados.',
    ],
  },
  {
    version: '1.6.0',
    items: [
      'Sigue diciendo los pagos con la pantalla apagada (la laptop no se suspende).',
      'Registro diario de pagos y notificaciones del celular, con días anteriores y exportar a Excel.',
      'Registra también los pagos que llegaron con MultiChat cerrado.',
      'Semáforo de respuesta: cada pestaña muestra cuánto espera el cliente (verde, amarillo, rojo).',
      'Burbuja flotante encima de otros programas con los mensajes sin leer y los pagos.',
    ],
  },
  {
    version: '1.5.3',
    items: [
      'Los cobros de BBVA Empresas se anuncian como Plin: "Melissa Galvez te plineó 50 soles".',
      'Los de Yape: "Melissa Galvez te yapeó 50 soles".',
    ],
  },
  {
    version: '1.5.2',
    items: [
      'Las actualizaciones nunca cierran MultiChat: se avisa con una ventanita encima de la app.',
      'La versión nueva se instala al volver a abrir MultiChat, con la ventanita "Actualizando…".',
    ],
  },
  {
    version: '1.5.1',
    items: [
      'Las actualizaciones ya no cierran la app: se instalan solas al cerrarla o de madrugada.',
      'Ventanita "Actualizando…" al instalar y aviso "Actualizada a la versión…".',
    ],
  },
  {
    version: '1.5.0',
    items: [
      'Panel de MultiChat Pro: versión, actualizaciones y datos del creador.',
      'Nuevo botón de pagos: Yape, Plin y BBVA del día, y todo lo que llega del celular por Enlace Móvil.',
      'Detecta si Enlace Móvil está abierto y conectado.',
      'Opción para leer en voz alta todas las notificaciones del celular.',
    ],
  },
  { version: '1.4.1', items: ['Cobros con QR de BBVA Empresas.', 'Íconos de la barra más profesionales.'] },
  { version: '1.4.0', items: ['Diseño nuevo.', 'Voz de mujer y "ding" para los pagos.'] },
  { version: '1.3.3', items: ['Aviso de actualización dentro de la app ("Actualizar ahora").'] },
  { version: '1.3.2', items: ['Los pagos se dicen en voz alta.'] },
  { version: '1.3.0', items: ['Avisos de Yape y Plin por Enlace Móvil.', 'Actualización automática.'] },
];
