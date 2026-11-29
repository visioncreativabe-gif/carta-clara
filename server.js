// Servidor local para probar Carta Clara en tu ordenador: `npm run dev`
// Sirve la carpeta /public y la función /api/explicar igual que Vercel.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import handler from "./api/explicar.js";

// Carga .env si existe (sin dependencias)
if (existsSync(".env")) {
  for (const linea of readFileSync(".env", "utf8").split("\n")) {
    const m = linea.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}

const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml" };
const PUERTO = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");

  if (url.pathname === "/api/explicar") {
    let cuerpo = "";
    for await (const trozo of req) cuerpo += trozo;
    req.body = cuerpo ? JSON.parse(cuerpo) : {};
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
    return handler(req, res);
  }

  const ruta = normalize(url.pathname === "/" ? "/index.html" : url.pathname).replace(/^(\.\.[/\\])+/, "");
  try {
    const datos = await readFile(join("public", ruta));
    res.writeHead(200, { "content-type": TIPOS[extname(ruta)] || "application/octet-stream" });
    res.end(datos);
  } catch {
    res.writeHead(404); res.end("No encontrado");
  }
}).listen(PUERTO, () => {
  console.log(`Carta Clara funcionando en http://localhost:${PUERTO}`);
  if (!process.env.ANTHROPIC_API_KEY) console.log("Sin ANTHROPIC_API_KEY: la app funciona en modo demostración.");
});
