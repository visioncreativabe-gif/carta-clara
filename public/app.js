// Carta Clara — lógica de la app (sin dependencias)

const IDIOMAS = { es: "Español", en: "English", nl: "Nederlands", fr: "Français", de: "Deutsch", pt: "Português" };
const CATEGORIAS = {
  banco: "🏦 Banco", impuestos: "🧾 Impuestos", ayuntamiento: "🏛️ Ayuntamiento", salud: "🩺 Salud",
  colegio: "🎒 Colegio", trabajo: "💼 Trabajo", vivienda: "🏠 Vivienda", seguro: "🛡️ Seguro",
  multa: "🚓 Multa", suministros: "💡 Luz, agua, gas", compras: "🛒 Compras", otros: "📄 Otros",
};
const URGENCIA = { alta: "Urgente", media: "Importante", baja: "Poco urgente", ninguna: "Solo informativa" };

const $ = (s) => document.querySelector(s);
// Si la app corre dentro de la app nativa (Expo), usamos sus funciones: avisos, compartir, botón atrás.
const nativo = () => window.ReactNativeWebView;
const enviarNativo = (msg) => nativo()?.postMessage(JSON.stringify(msg));
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------- Ajustes ----------
const ajustes = {
  get idioma() { return localStorage.getItem("cc_idioma") || (IDIOMAS[navigator.language?.slice(0, 2)] ? navigator.language.slice(0, 2) : "es"); },
  set idioma(v) { localStorage.setItem("cc_idioma", v); },
  get aviso() { return Number(localStorage.getItem("cc_aviso") || 3); },
  set aviso(v) { localStorage.setItem("cc_aviso", v); },
};

// ---------- Base de datos local (IndexedDB) ----------
const db = {
  _db: null,
  abrir() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((ok, mal) => {
      const r = indexedDB.open("carta-clara", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("cartas", { keyPath: "id" });
      r.onsuccess = () => ok((this._db = r.result));
      r.onerror = () => mal(r.error);
    });
  },
  async tx(modo, fn) {
    const d = await this.abrir();
    return new Promise((ok, mal) => {
      const t = d.transaction("cartas", modo);
      const res = fn(t.objectStore("cartas"));
      t.oncomplete = () => ok(res?.result ?? res);
      t.onerror = () => mal(t.error);
    });
  },
  // Si el navegador bloquea IndexedDB (modo privado, visores incrustados), se guarda en memoria.
  _mem: null,
  async usar(fnIdb, fnMem) {
    if (!this._mem) {
      try { return await fnIdb(); } catch { this._mem = new Map(); }
    }
    return fnMem(this._mem);
  },
  todas() { return this.usar(() => this.tx("readonly", (s) => s.getAll()), (m) => [...m.values()]); },
  guardar(c) { return this.usar(() => this.tx("readwrite", (s) => s.put(c)), (m) => m.set(c.id, c)).finally(sincronizarAvisos); },
  borrar(id) { return this.usar(() => this.tx("readwrite", (s) => s.delete(id)), (m) => m.delete(id)).finally(sincronizarAvisos); },
  vaciar() { return this.usar(() => this.tx("readwrite", (s) => s.clear()), (m) => m.clear()).finally(sincronizarAvisos); },
};

// ---------- Utilidades ----------
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 2800);
}

function diasHasta(fecha) {
  if (!fecha) return null;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  return Math.round((new Date(fecha + "T00:00:00") - hoy) / 864e5);
}
function textoDias(d) {
  if (d === null) return "";
  if (d < 0) return `Venció hace ${-d} día${d === -1 ? "" : "s"}`;
  if (d === 0) return "¡Vence hoy!";
  if (d === 1) return "Vence mañana";
  return `Quedan ${d} días`;
}
function fechaBonita(f) {
  return f ? new Date(f + "T00:00:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
}

function leerArchivo(file) {
  return new Promise((ok, mal) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.onerror = () => mal(r.error);
    r.readAsDataURL(file);
  });
}

// Reduce la foto a un tamaño razonable para que suba rápido y ocupe poco.
async function comprimir(file, max = 1600, calidad = 0.8) {
  const url = await leerArchivo(file);
  const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", calidad);
}

// ---------- Navegación ----------
function ver(id) {
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== id));
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("activa", b.dataset.v === id));
  window.scrollTo(0, 0);
  if (id === "v-inicio") pintarPlazos();
  if (id === "v-cartas") pintarCartas();
}
document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => ver(b.dataset.v)));

// ---------- Captura de páginas ----------
let paginas = []; // { tipo, dataUrl }

async function anadirArchivos(files) {
  for (const f of files) {
    try {
      if (f.type === "application/pdf") {
        if (f.size > 3.5 * 1024 * 1024) { toast("El PDF es demasiado grande (máx. 3,5 MB)"); continue; }
        paginas.push({ tipo: "application/pdf", dataUrl: await leerArchivo(f), nombre: f.name });
      } else if (f.type.startsWith("image/")) {
        paginas.push({ tipo: "image/jpeg", dataUrl: await comprimir(f) });
      }
    } catch { toast("No he podido abrir ese archivo"); }
  }
  if (paginas.length > 6) { paginas = paginas.slice(0, 6); toast("Máximo 6 páginas por carta"); }
  if (paginas.length) { pintarMiniaturas(); ver("v-previa"); }
}

function pintarMiniaturas() {
  $("#miniaturas").innerHTML = paginas.map((p, i) => `
    <div class="mini">
      ${p.tipo === "application/pdf" ? `<span title="${esc(p.nombre)}">📄</span>` : `<img src="${p.dataUrl}" alt="Página ${i + 1}">`}
      <button data-i="${i}" aria-label="Quitar página">✕</button>
    </div>`).join("");
  $("#miniaturas").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    paginas.splice(Number(b.dataset.i), 1);
    paginas.length ? pintarMiniaturas() : ver("v-inicio");
  }));
}

["#in-camara", "#in-archivo", "#in-mas"].forEach((s) => $(s).addEventListener("change", (e) => {
  anadirArchivos([...e.target.files]); e.target.value = "";
}));
$("#btn-cancelar").addEventListener("click", () => { paginas = []; ver("v-inicio"); });

// ---------- Explicar ----------
const FRASES = ["Leyendo tu carta…", "Buscando fechas y plazos…", "Traduciendo a palabras sencillas…", "Casi listo…"];

$("#btn-explicar").addEventListener("click", async () => {
  if (!paginas.length) return;
  const idioma = $("#sel-idioma-carta").value;
  ver("v-cargando");
  let f = 0; const intervalo = setInterval(() => ($("#txt-cargando").textContent = FRASES[++f % FRASES.length]), 2500);
  try {
    const r = await fetch("/api/explicar", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        modo: "explicar", idioma,
        archivos: paginas.map((p) => ({ tipo: p.tipo, datos: p.dataUrl.split(",")[1] })),
      }),
    });
    const res = await r.json();
    if (!r.ok) throw new Error(res.error || "Error");
    const carta = {
      id: crypto.randomUUID(),
      creada: new Date().toISOString(),
      idioma,
      paginas: paginas.map((p) => (p.tipo === "application/pdf" ? { tipo: p.tipo, nombre: p.nombre } : { tipo: p.tipo, dataUrl: p.dataUrl })),
      resultado: res,
      pasosHechos: (res.pasos || []).map(() => false),
      hecha: false,
    };
    await db.guardar(carta);
    paginas = [];
    abrirCarta(carta);
  } catch (e) {
    toast(e.message || "Algo ha fallado. Inténtalo de nuevo.");
    ver("v-previa");
  } finally { clearInterval(intervalo); }
});

// ---------- Detalle ----------
let actual = null;

function abrirCarta(c) {
  actual = c;
  const r = c.resultado || {};
  const d = diasHasta(r.fecha_limite);
  const datos = [
    ["Remitente", r.remitente], ["Importe", r.importe], ["Referencia", r.referencia],
    ["Contacto", r.contacto], ["Idioma original", r.idioma_original],
  ].filter(([, v]) => v);

  $("#detalle").innerHTML = `
    ${r.demo ? `<div class="tarjeta muted">Modo demostración: esta es una carta de ejemplo.</div>` : ""}
    <p><span class="badge u-${esc(r.urgencia || "ninguna")}">${esc(URGENCIA[r.urgencia] || "Informativa")}</span>
       <span class="muted"> ${esc(CATEGORIAS[r.categoria] || CATEGORIAS.otros)}</span></p>
    <h1>${esc(r.titulo || "Carta")}</h1>
    ${r.aviso ? `<div class="tarjeta aviso"><b>⚠️ Cuidado:</b> ${esc(r.aviso)}</div>` : ""}
    <div class="tarjeta"><h3 style="margin-top:0">¿Qué es?</h3><p style="margin:0">${esc(r.resumen)}</p></div>

    ${r.fecha_limite ? `
    <div class="tarjeta plazo ${d < 0 ? "vencida" : ""}">
      <h3 style="margin-top:0">📅 ${esc(textoDias(d))}</h3>
      <p style="margin:0 0 8px">${esc(r.que_es_la_fecha || "Fecha límite")}: <b>${esc(fechaBonita(r.fecha_limite))}</b></p>
      <button id="btn-ics" class="btn peque">➕ Añadir a mi calendario</button>
    </div>` : ""}

    ${(r.pasos || []).length ? `
    <div class="tarjeta"><h3 style="margin-top:0">✅ Qué tienes que hacer</h3>
      <ul class="pasos">${r.pasos.map((p, i) => `
        <li class="${c.pasosHechos[i] ? "ok" : ""}"><input type="checkbox" data-i="${i}" ${c.pasosHechos[i] ? "checked" : ""} aria-label="Hecho"><span>${esc(p)}</span></li>`).join("")}
      </ul></div>` : ""}

    ${datos.length ? `<div class="tarjeta">${datos.map(([k, v]) => `<div class="dato"><b>${k}</b><span>${esc(v)}</span></div>`).join("")}</div>` : ""}

    ${(r.palabras_dificiles || []).length ? `
    <div class="tarjeta"><h3 style="margin-top:0">📖 Palabras difíciles</h3>
      ${r.palabras_dificiles.map((p) => `<p style="margin:6px 0"><b>${esc(p.palabra)}</b>: ${esc(p.significado)}</p>`).join("")}
    </div>` : ""}

    <div class="tarjeta"><h3 style="margin-top:0">💬 Pregunta sobre esta carta</h3>
      <textarea id="pregunta" rows="2" placeholder="Ej.: ¿Qué pasa si pago tarde?"></textarea>
      <button id="btn-preguntar" class="btn primary">Preguntar</button>
      <div id="respuesta"></div>
    </div>

    <details class="tarjeta"><summary>Ver la carta original</summary>
      ${c.paginas.map((p) => (p.dataUrl ? `<img src="${p.dataUrl}" alt="Página de la carta" style="width:100%;border-radius:10px;margin-top:10px">` : `<p>📄 ${esc(p.nombre || "PDF")}</p>`)).join("")}
      ${r.texto_original ? `<h3>Texto</h3><pre class="original">${esc(r.texto_original)}</pre>` : ""}
    </details>

    <button id="btn-hecha" class="btn ${c.hecha ? "" : "primary"}">${c.hecha ? "↩️ Marcar como pendiente" : "✔️ Ya está resuelta"}</button>
    <button id="btn-borrar" class="btn peligro">🗑️ Borrar carta</button>
    <p class="muted">Guardada el ${new Date(c.creada).toLocaleDateString("es-ES")}. Carta Clara te ayuda a entender, pero no sustituye a un profesional.</p>
  `;

  $("#detalle").querySelectorAll(".pasos input").forEach((cb) => cb.addEventListener("change", async () => {
    c.pasosHechos[cb.dataset.i] = cb.checked;
    cb.closest("li").classList.toggle("ok", cb.checked);
    if (c.pasosHechos.length && c.pasosHechos.every(Boolean) && !c.hecha) { c.hecha = true; toast("¡Todo hecho! Carta resuelta 🎉"); }
    await db.guardar(c);
  }));
  $("#btn-ics")?.addEventListener("click", () => descargarICS(c));
  $("#btn-preguntar").addEventListener("click", () => preguntar(c));
  $("#btn-hecha").addEventListener("click", async () => { c.hecha = !c.hecha; await db.guardar(c); abrirCarta(c); });
  $("#btn-borrar").addEventListener("click", async () => {
    if (!confirm("¿Borrar esta carta? No se puede deshacer.")) return;
    await db.borrar(c.id); toast("Carta borrada"); ver("v-cartas");
  });
  ver("v-detalle");
}
$("#btn-volver").addEventListener("click", () => ver("v-cartas"));

async function preguntar(c) {
  const pregunta = $("#pregunta").value.trim();
  if (!pregunta) return;
  const btn = $("#btn-preguntar");
  btn.disabled = true; btn.textContent = "Pensando…";
  try {
    const r = await fetch("/api/explicar", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ modo: "preguntar", idioma: c.idioma, pregunta, carta: c.resultado }),
    });
    const res = await r.json();
    if (!r.ok) throw new Error(res.error);
    $("#respuesta").innerHTML = `<div class="respuesta"><b>${esc(pregunta)}</b>\n${esc(res.respuesta)}</div>` + $("#respuesta").innerHTML;
    $("#pregunta").value = "";
  } catch (e) { toast(e.message || "No he podido responder"); }
  finally { btn.disabled = false; btn.textContent = "Preguntar"; }
}

// ---------- Calendario (.ics) ----------
function descargarICS(c) {
  const r = c.resultado;
  const f = r.fecha_limite.replace(/-/g, "");
  const sig = new Date(r.fecha_limite + "T00:00:00"); sig.setDate(sig.getDate() + 1);
  const fin = sig.toISOString().slice(0, 10).replace(/-/g, "");
  const limpia = (s) => String(s || "").replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Carta Clara//ES", "BEGIN:VEVENT",
    `UID:${c.id}@cartaclara`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${f}`, `DTEND;VALUE=DATE:${fin}`,
    `SUMMARY:${limpia("📄 " + (r.titulo || "Plazo de carta"))}`,
    `DESCRIPTION:${limpia([r.que_es_la_fecha, r.importe && "Importe: " + r.importe, r.referencia && "Ref.: " + r.referencia, ...(r.pasos || [])].filter(Boolean).join("\n"))}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Plazo de carta", `TRIGGER:-P${ajustes.aviso}D`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  guardarArchivo("plazo-carta-clara.ics", "text/calendar", ics);
}

// Descarga en el navegador; en la app nativa abre el menú de compartir.
function guardarArchivo(nombre, mime, texto) {
  if (nativo()) return enviarNativo({ tipo: "compartir", nombre, mime, texto });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([texto], { type: mime }));
  a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Listas ----------
function itemHTML(c) {
  const r = c.resultado || {};
  const d = diasHasta(r.fecha_limite);
  const ico = (CATEGORIAS[r.categoria] || CATEGORIAS.otros).split(" ")[0];
  return `<button class="item ${c.hecha ? "hecha" : ""}" data-id="${c.id}">
    <span class="ico">${ico}</span>
    <span><span class="t">${esc(r.titulo || "Carta")}</span><br><span class="s">${esc(r.remitente || "")}</span></span>
    <span class="der">${c.hecha ? "✔️ Resuelta" : r.fecha_limite ? `<span class="badge u-${d <= 3 ? "alta" : d <= 10 ? "media" : "baja"}">${esc(textoDias(d))}</span>` : ""}${r.importe ? `<br>${esc(r.importe)}` : ""}</span>
  </button>`;
}
function conectarItems(cont, cartas) {
  cont.querySelectorAll(".item").forEach((b) => b.addEventListener("click", () => abrirCarta(cartas.find((c) => c.id === b.dataset.id))));
}

async function pintarPlazos() {
  const cartas = (await db.todas()).filter((c) => !c.hecha && c.resultado?.fecha_limite)
    .sort((a, b) => a.resultado.fecha_limite.localeCompare(b.resultado.fecha_limite));
  const cont = $("#lista-plazos");
  cont.innerHTML = cartas.length ? cartas.slice(0, 5).map(itemHTML).join("")
    : `<div class="vacio">No tienes plazos pendientes. 🙌<br>Cuando escanees una carta con fecha límite aparecerá aquí.</div>`;
  conectarItems(cont, cartas);
}

let filtro = "todas";
async function pintarCartas() {
  const todas = (await db.todas()).sort((a, b) => b.creada.localeCompare(a.creada));
  const usadas = [...new Set(todas.map((c) => c.resultado?.categoria || "otros"))];
  $("#filtros").innerHTML = [["todas", "Todas"], ["pendientes", "Pendientes"], ...usadas.map((k) => [k, CATEGORIAS[k] || k])]
    .map(([k, t]) => `<button class="chip ${filtro === k ? "on" : ""}" data-f="${k}">${esc(t)}</button>`).join("");
  $("#filtros").querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.f; pintarCartas(); }));

  const q = $("#buscar").value.trim().toLowerCase();
  const lista = todas.filter((c) => {
    const r = c.resultado || {};
    if (filtro === "pendientes" && c.hecha) return false;
    if (!["todas", "pendientes"].includes(filtro) && (r.categoria || "otros") !== filtro) return false;
    return !q || [r.titulo, r.remitente, r.referencia, r.resumen].join(" ").toLowerCase().includes(q);
  });
  const cont = $("#lista-cartas");
  cont.innerHTML = lista.length ? lista.map(itemHTML).join("") : `<div class="vacio">${todas.length ? "No hay cartas con ese filtro." : "Aún no has guardado ninguna carta."}</div>`;
  conectarItems(cont, lista);
}
$("#buscar").addEventListener("input", pintarCartas);

// ---------- Ajustes ----------
function rellenarIdiomas(sel) {
  sel.innerHTML = Object.entries(IDIOMAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  sel.value = ajustes.idioma;
}
rellenarIdiomas($("#sel-idioma"));
rellenarIdiomas($("#sel-idioma-carta"));
$("#sel-idioma").addEventListener("change", (e) => { ajustes.idioma = e.target.value; $("#sel-idioma-carta").value = e.target.value; toast("Idioma guardado"); });
$("#sel-aviso").value = String(ajustes.aviso);
$("#sel-aviso").addEventListener("change", (e) => { ajustes.aviso = e.target.value; toast("Guardado"); sincronizarAvisos(); });

$("#btn-notif").addEventListener("click", async () => {
  if (nativo()) { enviarNativo({ tipo: "permiso" }); return sincronizarAvisos(); }
  if (!("Notification" in window)) return toast("Tu navegador no permite avisos");
  const p = await Notification.requestPermission();
  toast(p === "granted" ? "Avisos activados 🔔" : "No se han activado los avisos");
  if (p === "granted") revisarAvisos();
});

$("#btn-exportar").addEventListener("click", async () => {
  const datos = JSON.stringify({ app: "carta-clara", version: 1, cartas: await db.todas() });
  guardarArchivo(`carta-clara-copia-${new Date().toISOString().slice(0, 10)}.json`, "application/json", datos);
});
$("#in-importar").addEventListener("change", async (e) => {
  try {
    const datos = JSON.parse(await e.target.files[0].text());
    for (const c of datos.cartas || []) if (c.id && c.resultado) await db.guardar(c);
    toast(`${(datos.cartas || []).length} cartas importadas`);
  } catch { toast("Ese archivo no es una copia válida"); }
  e.target.value = "";
});
$("#btn-borrar-todo").addEventListener("click", async () => {
  if (!confirm("¿Borrar TODAS las cartas de este dispositivo? No se puede deshacer.")) return;
  await db.vaciar(); toast("Todo borrado");
});

// ---------- Avisos al abrir la app ----------
// En la app nativa, el móvil programa los avisos aunque la app esté cerrada.
async function sincronizarAvisos() {
  if (!nativo()) return;
  const cartas = (await db.todas())
    .filter((c) => !c.hecha && c.resultado?.fecha_limite && diasHasta(c.resultado.fecha_limite) >= 0)
    .map((c) => ({ id: c.id, titulo: c.resultado.titulo, fecha: c.resultado.fecha_limite, que: c.resultado.que_es_la_fecha || "" }));
  enviarNativo({ tipo: "avisos", diasAntes: ajustes.aviso, cartas });
}

// Botón «atrás» de Android: vuelve a la pantalla anterior o sale de la app.
window.ccAtras = () => {
  const visible = [...document.querySelectorAll(".view")].find((v) => !v.hidden)?.id;
  if (visible === "v-detalle") return ver("v-cartas");
  if (visible === "v-previa") { paginas = []; return ver("v-inicio"); }
  if (visible && visible !== "v-inicio" && visible !== "v-cargando") return ver("v-inicio");
  if (visible === "v-inicio") enviarNativo({ tipo: "salir" });
};

async function revisarAvisos() {
  if (nativo()) return sincronizarAvisos();
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const hoy = new Date().toISOString().slice(0, 10);
  const avisadas = JSON.parse(localStorage.getItem("cc_avisadas") || "{}");
  for (const c of await db.todas()) {
    const d = diasHasta(c.resultado?.fecha_limite);
    if (c.hecha || d === null || d < 0 || d > ajustes.aviso || avisadas[c.id] === hoy) continue;
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = { body: `${textoDias(d)} · ${c.resultado.que_es_la_fecha || ""}`, icon: "icon.svg", tag: c.id };
    reg ? reg.showNotification(c.resultado.titulo, opts) : new Notification(c.resultado.titulo, opts);
    avisadas[c.id] = hoy;
  }
  localStorage.setItem("cc_avisadas", JSON.stringify(avisadas));
}

// ---------- Inicio ----------
try { navigator.serviceWorker?.register("sw.js").catch(() => {}); } catch {}
pintarPlazos();
revisarAvisos();
