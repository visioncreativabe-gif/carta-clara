// Vista previa de Carta Clara: simula el servidor con cartas de ejemplo,
// para enseñar la app sin clave de API. Solo se usa en la versión de demostración.
(() => {
  const dia = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  const dmy = (iso) => iso.split("-").reverse().join("/");

  const EJEMPLOS = {
    agua: {
      icono: "💡", nombre: "Factura del agua", nota: "en neerlandés",
      membrete: "Waterbedrijf Kust (voorbeeld)", color: "#1b6fa8",
      lineas: () => ["Factuur nr. 2026-448812", "Periode: 01/09/2026 – 30/11/2026", "", "Geachte klant,", "",
        "Te betalen bedrag: € 86,40", `Vervaldatum: ${dmy(dia(12))}`, "Gestructureerde mededeling:", "+++123/4567/89012+++", "",
        "Indien u een domiciliëring heeft,", "hoeft u niets te doen.", "", "Klantendienst: 078 00 00 00"],
      resultado: () => ({
        titulo: "Factura del agua – 4.º trimestre", categoria: "suministros", remitente: "Waterbedrijf Kust (ejemplo)",
        idioma_original: "neerlandés", urgencia: "media", fecha_limite: dia(12), que_es_la_fecha: "Último día para pagar sin recargo",
        resumen: "Es la factura del agua de los últimos tres meses. Tienes que pagar 86,40 €. Si tienes domiciliación bancaria, se cobra sola y no tienes que hacer nada.",
        importe: "86,40 €", referencia: "+++123/4567/89012+++", contacto: "Atención al cliente: 078 00 00 00",
        pasos: ["Mira si tienes domiciliación bancaria (en la carta pone «domiciliëring»).", "Si no la tienes, paga 86,40 € por transferencia con la referencia +++123/4567/89012+++.", "Guarda el justificante de pago."],
        palabras_dificiles: [{ palabra: "Vervaldatum", significado: "Fecha límite para pagar." }, { palabra: "Gestructureerde mededeling", significado: "Código que pones en la transferencia para que sepan que el pago es tuyo." }],
      }),
    },
    colegio: {
      icono: "🎒", nombre: "Excursión del colegio", nota: "en francés",
      membrete: "École Les Dunes (exemple)", color: "#2a9d8f",
      lineas: () => ["Objet : Excursion au Musée des Sciences", "", "Chers parents,", "",
        `La classe de 3e année visitera le musée le ${dmy(dia(14))}.`, "Départ 8h30, retour vers 16h00.", "",
        "Merci de rendre l'autorisation parentale signée", `et de verser 12 € avant le ${dmy(dia(5))}`, "sur le compte de l'école,",
        "communication : nom de l'enfant + « Excursion ».", "", "Prévoir un pique-nique et une gourde.", "", "La direction"],
      resultado: () => ({
        titulo: "Excursión escolar: autorización y pago", categoria: "colegio", remitente: "École Les Dunes (ejemplo)",
        idioma_original: "francés", urgencia: "media", fecha_limite: dia(5), que_es_la_fecha: "Entregar la autorización firmada y pagar",
        resumen: `La clase de tu hijo va de excursión a un museo de ciencias el ${dmy(dia(14))}. El colegio necesita tu permiso firmado y 12 € antes del ${dmy(dia(5))}.`,
        importe: "12 €", referencia: "Nombre del niño + «Excursion»", contacto: "Dirección del colegio",
        pasos: ["Firma la autorización (autorisation parentale) y métela en la mochila.", "Paga 12 € a la cuenta del colegio poniendo el nombre del niño + «Excursion».", "El día de la excursión: comida para llevar y botella de agua. Salida 8:30, vuelta 16:00."],
        palabras_dificiles: [{ palabra: "Autorisation parentale", significado: "Permiso firmado por los padres." }, { palabra: "Communication", significado: "El texto que escribes en la transferencia." }, { palabra: "Pique-nique", significado: "Comida para llevar." }],
      }),
    },
    multa: {
      icono: "🚓", nombre: "Multa de tráfico", nota: "en neerlandés",
      membrete: "Verkeersboetes (voorbeeld)", color: "#c0392b",
      lineas: () => ["Onmiddellijke inning – snelheidsovertreding", "", "Vastgesteld op: N34, De Haan", "Toegelaten snelheid: 50 km/u", "Gemeten snelheid: 63 km/u", "",
        "Te betalen bedrag: € 53,00", `Betalen binnen 15 dagen: vóór ${dmy(dia(9))}`, "", "Was u niet de bestuurder? Vul dan het", "formulier 'identificatie bestuurder' in.", "",
        "Bij niet-betaling volgt een", "procedure bij de rechtbank."],
      resultado: () => ({
        titulo: "Multa por exceso de velocidad", categoria: "multa", remitente: "Servicio de multas de tráfico (ejemplo)",
        idioma_original: "neerlandés", urgencia: "alta", fecha_limite: dia(9), que_es_la_fecha: "Último día para pagar sin ir a juicio",
        resumen: "Te han multado por ir a 63 km/h donde el límite era 50 km/h. Si pagas 53 € a tiempo, el asunto se cierra. Si no pagas, puede acabar en el juzgado y costar más.",
        importe: "53,00 €", referencia: "La que aparece en el formulario de pago", contacto: null,
        pasos: ["Si conducías tú: paga 53 € antes de la fecha límite con la referencia de la carta.", "Si conducía otra persona: rellena el formulario de identificación del conductor.", "Guarda el justificante de pago."],
        palabras_dificiles: [{ palabra: "Onmiddellijke inning", significado: "Propuesta de pago: si pagas, se acaba el caso." }, { palabra: "Bestuurder", significado: "Quien conducía el coche." }, { palabra: "Rechtbank", significado: "Juzgado." }],
      }),
    },
    estafa: {
      icono: "⚠️", nombre: "Paquete «retenido»", nota: "posible estafa",
      membrete: "Aviso de entrega", color: "#7f8c8d",
      lineas: () => ["Estimado cliente:", "", "Su paquete está RETENIDO en aduanas.", "Para liberarlo debe pagar 2,99 €", "de gastos de envío en las próximas 24 h.", "",
        "Pague aquí: paquete-retenido.example/pago", "", "Si no paga, el paquete será devuelto.", "", "Departamento de Envíos"],
      resultado: () => ({
        titulo: "Aviso de paquete retenido", categoria: "compras", remitente: "Desconocido (se hace pasar por empresa de envíos)",
        idioma_original: "español", urgencia: "baja", fecha_limite: null, que_es_la_fecha: null,
        resumen: "Dice que tienes un paquete retenido y que pagues 2,99 € en un enlace para recibirlo. Tiene todas las señales de una estafa.",
        aviso: "No pagues ni abras el enlace. Pide una cantidad pequeña por una web que no es oficial, no dice tu nombre ni un número de seguimiento real y te mete prisa (24 h). Así intentan robar los datos de tu tarjeta.",
        importe: "2,99 € (no pagar)", referencia: null, contacto: null,
        pasos: ["No abras el enlace ni metas los datos de tu tarjeta.", "Si esperas un paquete, búscalo en la web oficial del transportista escribiendo tú la dirección.", "Borra el mensaje. Si ya pagaste, llama a tu banco para bloquear la tarjeta."],
        palabras_dificiles: [],
      }),
    },
  };

  const RESPUESTAS = [
    [/tarde|retraso|late|no pago|no pag/i, "Si pagas después de la fecha límite, lo normal es que te cobren un recargo y te manden un recordatorio. Si ves que no llegas, llama al contacto de la carta antes de que venza y pregunta si puedes pagar a plazos."],
    [/plazo|cuotas|fraccion/i, "La carta no habla de pagar a plazos, pero muchas empresas lo aceptan si lo pides antes de la fecha límite. Llama al contacto que aparece en la carta."],
    [/firma|firmar/i, "Firma donde pone «signature» o «handtekening», normalmente al final de la hoja, y pon la fecha de hoy."],
  ];

  let elegido = null;
  const resp = (obj) => new Response(JSON.stringify(obj), { status: 200, headers: { "content-type": "application/json" } });
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const fetchReal = window.fetch.bind(window);

  window.fetch = async (url, opts = {}) => {
    if (!String(url).includes("/api/explicar")) return fetchReal(url, opts);
    const body = JSON.parse(opts.body || "{}");
    if (body.modo === "preguntar") {
      await espera(900);
      const hit = RESPUESTAS.find(([re]) => re.test(body.pregunta || ""));
      return resp({ respuesta: hit ? hit[1] : "En la versión real te respondo según el texto exacto de tu carta. En esta vista previa solo hay algunas respuestas de ejemplo: prueba con «¿Qué pasa si pago tarde?»." });
    }
    await espera(2600);
    const ej = EJEMPLOS[elegido] || EJEMPLOS.agua;
    elegido = null;
    const r = ej.resultado();
    return resp({ demo: true, aviso: null, texto_original: ej.lineas().join("\n"), ...r });
  };

  // El visor de la vista previa no permite diálogos ni descargas.
  window.confirm = () => true;
  const avisar = (msg) => { const t = document.getElementById("toast"); if (t) { t.textContent = msg; t.hidden = false; setTimeout(() => (t.hidden = true), 3200); } };
  const clickOrig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download) return avisar("En la app instalada esto se descarga. En la vista previa está desactivado.");
    return clickOrig.call(this);
  };

  // Dibuja la carta de ejemplo como si fuera una foto.
  function dibujarCarta(ej) {
    const c = document.createElement("canvas"); c.width = 900; c.height = 1200;
    const g = c.getContext("2d");
    g.fillStyle = "#e9e4da"; g.fillRect(0, 0, 900, 1200);
    g.save(); g.translate(450, 600); g.rotate(-0.012); g.translate(-450, -600);
    g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 24; g.shadowOffsetY = 8;
    g.fillStyle = "#fffefb"; g.fillRect(60, 50, 780, 1100); g.shadowColor = "transparent";
    g.fillStyle = ej.color; g.fillRect(60, 50, 780, 14);
    g.fillStyle = ej.color; g.font = "bold 34px Georgia, serif"; g.fillText(ej.membrete, 110, 150);
    g.fillStyle = "#555"; g.font = "20px Arial, sans-serif"; g.fillText(`${dmy(dia(0))}`, 640, 210);
    g.fillStyle = "#222"; g.font = "25px Arial, sans-serif";
    ej.lineas().forEach((l, i) => g.fillText(l, 110, 290 + i * 44));
    g.restore();
    return new Promise((ok) => c.toBlob((b) => ok(new File([b], "carta.jpg", { type: "image/jpeg" })), "image/jpeg", 0.9));
  }

  async function probar(clave) {
    elegido = clave;
    const file = await dibujarCarta(EJEMPLOS[clave]);
    const dt = new DataTransfer(); dt.items.add(file);
    const input = document.getElementById("in-archivo");
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    for (let i = 0; i < 40 && document.getElementById("v-previa").hidden; i++) await espera(50);
    await espera(700);
    document.getElementById("btn-explicar").click();
  }

  document.addEventListener("DOMContentLoaded", () => {
    const hero = document.querySelector("#v-inicio .hero");
    const caja = document.createElement("div");
    caja.className = "ejemplos";
    caja.innerHTML = `
      <h2 class="sec">Prueba con una carta de ejemplo</h2>
      <div class="ej-grid">
        ${Object.entries(EJEMPLOS).map(([k, e]) => `
          <button class="ej" data-k="${k}"><span class="ej-ico">${e.icono}</span><b>${e.nombre}</b><small>${e.nota}</small></button>`).join("")}
      </div>
      <p class="muted">Vista previa: la app lee estas cartas de ejemplo. Con la IA conectada lee cualquier carta real.</p>`;
    hero.after(caja);
    caja.querySelectorAll(".ej").forEach((b) => b.addEventListener("click", () => probar(b.dataset.k)));

    const tira = document.createElement("div");
    tira.className = "tira-demo";
    tira.textContent = "Vista previa · modo demostración";
    document.querySelector(".top").appendChild(tira);
  });
})();
