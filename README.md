# 📬 Carta Clara

**Haz una foto a una carta y entiende en segundos qué es, qué tienes que hacer y para cuándo.**

Cartas del banco, del ayuntamiento, de Hacienda, del seguro, del colegio, multas o facturas: llegan en lenguaje complicado, a veces en otro idioma, y con plazos que se olvidan. Carta Clara las explica en palabras sencillas y te avisa antes de que venzan.

<p align="center">
  <img src="docs/inicio.png" width="200" alt="Pantalla de inicio">
  <img src="docs/explicacion.png" width="200" alt="Carta explicada">
  <img src="docs/multa.png" width="200" alt="Multa con plazo">
  <img src="docs/estafa.png" width="200" alt="Aviso de estafa">
</p>

## Qué hace

- 📷 **Foto o PDF:** hasta 6 páginas por carta.
- ✨ **Explicación sencilla** en español, inglés, neerlandés, francés, alemán o portugués, esté la carta en el idioma que esté.
- 📅 **Fecha límite**, con cuenta atrás y botón para añadirla al calendario (con recordatorio).
- ✅ **Pasos concretos** para marcar como hechos.
- 💶 **Datos clave:** importe, referencia de pago, contacto.
- 📖 **Palabras difíciles** explicadas.
- ⚠️ **Detector de estafas:** avisa si la carta parece phishing.
- 💬 **Preguntas sobre la carta**, por ejemplo "¿qué pasa si pago tarde?".
- 🗂️ **Archivo** con buscador y categorías.
- 🔒 **Privacidad:** las cartas se guardan solo en el móvil. Hay copia de seguridad exportable.
- 📲 **Se instala como app** (PWA) en Android e iPhone, sin pasar por las tiendas.

## Vista previa (modo demostración)

`preview/index.html` es la app en un solo archivo con 4 cartas de ejemplo (factura en neerlandés, excursión del colegio en francés, multa de tráfico y una estafa), para enseñarla sin clave de API. Se genera con:

```bash
node scripts/build-preview.mjs
```

## Estructura

```
public/          → la app (HTML, CSS, JS, manifest y service worker)
api/explicar.js  → función del servidor que lee la carta con IA (Claude)
server.js        → servidor para probarla en local
scripts/         → generador de la vista previa
preview/         → vista previa en un solo archivo
docs/            → capturas
```

## Probar en tu ordenador

```bash
cp .env.example .env     # pon tu ANTHROPIC_API_KEY (opcional)
npm run dev              # abre http://localhost:3000
```

Sin clave funciona en **modo demostración** con una carta de ejemplo.

## Publicar gratis en Vercel

1. Entra en [vercel.com](https://vercel.com) con tu cuenta de GitHub.
2. **Add New → Project** e importa este repositorio.
3. En **Environment Variables** añade `ANTHROPIC_API_KEY` con tu clave de [console.anthropic.com](https://console.anthropic.com).
4. Pulsa **Deploy**. En un minuto tendrás la app en una dirección como `carta-clara.vercel.app`.

## Próximos pasos

- [ ] Avisos push reales, aunque la app esté cerrada.
- [ ] Límite de cartas gratis al mes y versión Pro con pago único.
- [ ] Compartir una carta con un familiar ("ayuda a mamá con esta carta").
- [ ] Iconos PNG para las tiendas y versión en Google Play.
- [ ] Interfaz traducida a más idiomas.

---

Carta Clara ayuda a entender documentos, pero no sustituye el consejo de un abogado, gestor o asesor.
