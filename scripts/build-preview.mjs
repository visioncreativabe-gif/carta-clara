// Genera preview/index.html: la app en un solo archivo, en modo demostración.
// Uso: node scripts/build-preview.mjs
import { readFile, writeFile, mkdir } from "node:fs/promises";

const leer = (f) => readFile(new URL(`../${f}`, import.meta.url), "utf8");
const [html, css, js, shim, icono] = await Promise.all([
  leer("public/index.html"), leer("public/styles.css"), leer("public/app.js"),
  leer("scripts/preview-shim.js"), leer("public/icon.svg"),
]);

const iconoData = "data:image/svg+xml;base64," + Buffer.from(icono).toString("base64");

const cssDemo = `
.tira-demo{font-size:12px;font-weight:600;opacity:.8;margin-top:2px}
.ej-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ej{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:96px;padding:14px;text-align:left;
  background:var(--tarjeta);border:1px solid var(--borde);border-radius:var(--radio);font:inherit;color:inherit;cursor:pointer}
.ej:hover{border-color:var(--azul)}
.ej:focus-visible,.btn:focus-visible,.item:focus-visible{outline:3px solid var(--acento);outline-offset:2px}
.ej-ico{font-size:26px}.ej small{color:var(--muted);font-size:14px}
.ejemplos .muted{margin-top:10px}
:root[data-theme=dark]{--texto:#eef1f5;--muted:#a3acb8;--fondo:#12161c;--tarjeta:#1c222b;--borde:#2c3440;--azul-claro:#1f2a3a}
`;

let salida = html
  .replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n${cssDemo}</style>`)
  .replace('<link rel="manifest" href="manifest.json">\n', "")
  .replace(/href="icon\.svg"/g, `href="${iconoData}"`)
  .replace(/src="icon\.svg"/g, `src="${iconoData}"`)
  .replace("<title>Carta Clara · Entiende cualquier carta en segundos</title>", "<title>Carta Clara · Vista previa</title>")
  .replace('<script type="module" src="app.js"></script>',
    `<script>\n${shim}\n</script>\n<script type="module">\n${js}\n</script>`);

await mkdir(new URL("../preview/", import.meta.url), { recursive: true });
await writeFile(new URL("../preview/index.html", import.meta.url), salida);
console.log(`preview/index.html generado (${(salida.length / 1024).toFixed(0)} KB)`);

// La app móvil lleva esta misma demo dentro, para funcionar sin servidor.
await writeFile(
  new URL("../mobile/demo-html.ts", import.meta.url),
  `// Generado por scripts/build-preview.mjs. No editar a mano.\nexport const DEMO_HTML: string = ${JSON.stringify(salida)};\n`
);
console.log("mobile/demo-html.ts generado");
