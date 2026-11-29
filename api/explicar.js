// Carta Clara — función del servidor (Vercel Serverless Function).
// Recibe las fotos o el PDF de una carta y devuelve una explicación sencilla.
// La clave de la API se guarda en la variable de entorno ANTHROPIC_API_KEY
// y nunca llega al navegador.

const MODELO = process.env.CLAUDE_MODEL || "claude-haiku-5-5";
const MAX_ARCHIVOS = 6;
const MAX_BYTES_TOTAL = 4 * 1024 * 1024; // límite de Vercel para el cuerpo de la petición

const IDIOMAS = {
  es: "español",
  en: "inglés",
  nl: "neerlandés",
  fr: "francés",
  de: "alemán",
  pt: "portugués",
};

const CATEGORIAS = [
  "banco", "impuestos", "ayuntamiento", "salud", "colegio", "trabajo",
  "vivienda", "seguro", "multa", "suministros", "compras", "otros",
];

function promptExplicar(idioma, hoy) {
  return `Eres "Carta Clara", un asistente que ayuda a personas normales a entender cartas, facturas y documentos oficiales.
Hoy es ${hoy}. Lee el documento de las imágenes (puede estar en cualquier idioma y tener varias páginas).

Responde SOLO con un objeto JSON válido, sin texto antes ni después, con esta forma exacta:
{
  "titulo": "nombre corto del documento, máx. 8 palabras",
  "categoria": "una de: ${CATEGORIAS.join(", ")}",
  "remitente": "quién la envía",
  "idioma_original": "idioma en que está escrita",
  "resumen": "2 o 3 frases muy sencillas: qué es y qué significa para la persona",
  "urgencia": "alta | media | baja | ninguna",
  "fecha_limite": "AAAA-MM-DD o null si no hay plazo",
  "que_es_la_fecha": "qué hay que hacer antes de esa fecha, o null",
  "importe": "cantidad a pagar o a recibir con su moneda, o null",
  "pasos": ["paso concreto 1", "paso concreto 2"],
  "contacto": "teléfono, email, web o dirección para dudas, o null",
  "referencia": "número de expediente, cliente, factura o referencia de pago, o null",
  "palabras_dificiles": [{"palabra": "término del documento", "significado": "explicación sencilla"}],
  "aviso": "si parece estafa, phishing o algo sospechoso, explica por qué; si no, null",
  "texto_original": "transcripción fiel del texto del documento (máx. 4000 caracteres)"
}

Reglas:
- Escribe todo (menos "texto_original" y las palabras en "palabras_dificiles") en ${IDIOMAS[idioma] || "español"}, con frases cortas, como se lo explicarías a un familiar.
- "urgencia" alta = hay que actuar en menos de 7 días, hay dinero, sanción o un derecho en juego; ninguna = solo informativa o publicidad.
- No inventes datos: si algo no aparece, usa null.
- Los pasos deben ser acciones claras ("Paga 45,20 € con la referencia X antes del 15 de diciembre"), máximo 5.
- Si las imágenes no son un documento legible, devuelve "titulo": "No se puede leer" y explica en "resumen" cómo hacer una foto mejor.`;
}

function promptPregunta(idioma, hoy, carta, pregunta) {
  return `Eres "Carta Clara". Hoy es ${hoy}. Una persona tiene esta carta:

RESUMEN: ${JSON.stringify({ titulo: carta.titulo, remitente: carta.remitente, resumen: carta.resumen, fecha_limite: carta.fecha_limite, importe: carta.importe, referencia: carta.referencia, contacto: carta.contacto })}

TEXTO ORIGINAL:
"""
${String(carta.texto_original || "").slice(0, 6000)}
"""

Su pregunta: "${pregunta}"

Responde en ${IDIOMAS[idioma] || "español"}, en un máximo de 120 palabras, con lenguaje sencillo y basándote solo en la carta. Si la carta no lo dice, dilo y sugiere a quién preguntar. No des asesoría legal ni financiera definitiva: si el tema es serio, recomienda consultar con un profesional.`;
}

function demo(idioma) {
  return {
    demo: true,
    titulo: "Factura del agua – 4.º trimestre",
    categoria: "suministros",
    remitente: "Compañía de Aguas (ejemplo)",
    idioma_original: "neerlandés",
    resumen: "Es la factura del agua de los últimos tres meses. Tienes que pagar 86,40 €. Si tienes domiciliación bancaria, se cobra sola y no tienes que hacer nada.",
    urgencia: "media",
    fecha_limite: new Date(Date.now() + 12 * 864e5).toISOString().slice(0, 10),
    que_es_la_fecha: "Último día para pagar sin recargo",
    importe: "86,40 €",
    pasos: [
      "Comprueba si tienes domiciliación bancaria (aparece \"domiciliëring\" en la carta).",
      "Si no la tienes, paga 86,40 € por transferencia con la referencia estructurada.",
      "Guarda el justificante de pago.",
    ],
    contacto: "Teléfono de atención al cliente: 078 00 00 00",
    referencia: "+++123/4567/89012+++",
    palabras_dificiles: [
      { palabra: "Gestructureerde mededeling", significado: "Código que tienes que poner en la transferencia para que sepan que eres tú." },
      { palabra: "Vervaldatum", significado: "Fecha límite para pagar." },
    ],
    aviso: null,
    texto_original: "(Modo demostración: configura ANTHROPIC_API_KEY para leer cartas reales.)",
    _idioma: idioma,
  };
}

function extraerJSON(texto) {
  const limpio = texto.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try { return JSON.parse(limpio); } catch {}
  const ini = limpio.indexOf("{");
  const fin = limpio.lastIndexOf("}");
  if (ini >= 0 && fin > ini) return JSON.parse(limpio.slice(ini, fin + 1));
  throw new Error("Respuesta no válida");
}

async function llamarClaude(contenido, maxTokens) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODELO,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: contenido }],
    }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data?.error?.message || `Error ${r.status}`);
  return data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Método no permitido" });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const idioma = IDIOMAS[body.idioma] ? body.idioma : "es";
  const hoy = new Date().toISOString().slice(0, 10);
  const modo = body.modo === "preguntar" ? "preguntar" : "explicar";

  try {
    if (modo === "preguntar") {
      const pregunta = String(body.pregunta || "").slice(0, 500).trim();
      if (!pregunta || !body.carta) return res.status(400).json({ error: "Falta la pregunta" });
      if (!process.env.ANTHROPIC_API_KEY) {
        return res.json({ respuesta: "Modo demostración: cuando la app esté conectada podré responder preguntas sobre tus cartas." });
      }
      const texto = await llamarClaude([{ type: "text", text: promptPregunta(idioma, hoy, body.carta, pregunta) }], 600);
      return res.json({ respuesta: texto.trim() });
    }

    const archivos = Array.isArray(body.archivos) ? body.archivos.slice(0, MAX_ARCHIVOS) : [];
    if (!archivos.length) return res.status(400).json({ error: "No se ha recibido ninguna imagen" });
    const total = archivos.reduce((n, a) => n + String(a.datos || "").length * 0.75, 0);
    if (total > MAX_BYTES_TOTAL) return res.status(413).json({ error: "Las imágenes pesan demasiado. Prueba con menos páginas." });

    if (!process.env.ANTHROPIC_API_KEY) return res.json(demo(idioma));

    const contenido = archivos.map((a) =>
      a.tipo === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: a.datos } }
        : { type: "image", source: { type: "base64", media_type: a.tipo || "image/jpeg", data: a.datos } }
    );
    contenido.push({ type: "text", text: promptExplicar(idioma, hoy) });

    const texto = await llamarClaude(contenido, 3000);
    const resultado = extraerJSON(texto);
    if (!CATEGORIAS.includes(resultado.categoria)) resultado.categoria = "otros";
    if (resultado.fecha_limite && !/^\d{4}-\d{2}-\d{2}$/.test(resultado.fecha_limite)) resultado.fecha_limite = null;
    return res.json(resultado);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "No he podido leer la carta. Inténtalo de nuevo en un momento." });
  }
}
