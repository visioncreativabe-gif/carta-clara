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
mobile/          → app nativa para iPhone y Android (Expo)
.github/         → compilación automática con Expo desde GitHub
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

## App para iPhone y Android (Expo)

La carpeta `mobile/` es la app nativa, hecha con Expo SDK 58. Lleva Carta Clara dentro y le añade:

- 🔔 **Avisos de plazos** aunque la app esté cerrada: X días antes y el mismo día, a las 9:00.
- 📤 **Menú de compartir** para el calendario (.ics) y la copia de seguridad.
- ↩️ **Botón atrás de Android** que navega dentro de la app.
- 📷 **Cámara y galería** con sus permisos en español.
- 📴 **Modo demostración** con las 4 cartas de ejemplo si todavía no hay servidor o no hay conexión.

Cuando la web esté publicada en Vercel, pon su dirección en `mobile/app.json` → `"extra": { "appUrl": "https://tu-app.vercel.app" }`.

### Compilación automática (Expo + GitHub)

El repositorio está conectado al proyecto de Expo `@dario9212/carta-clara`, con base directory `mobile`.

- **Cada cambio que se sube a `main`** compila solo un **APK de Android** para instalar y probar (`mobile/.eas/workflows/android-apk.yml`). Lo verás en expo.dev → proyecto → **Workflows**.
- **Versiones para las tiendas** (Google Play + App Store): en expo.dev → **Workflows** → *Versiones para las tiendas* → **Run** (`mobile/.eas/workflows/tiendas.yml`).

### Compilar con GitHub Actions (alternativa)

1. Crea una cuenta gratis en [expo.dev](https://expo.dev).
2. En expo.dev ve a **Account settings → Access tokens → Create token** y copia el token.
3. En este repositorio de GitHub ve a **Settings → Secrets and variables → Actions → New repository secret**. Nombre: `EXPO_TOKEN`. Valor: el token.
4. Ve a **Actions → Compilar app (Expo) → Run workflow** y elige la plataforma y el perfil:
   - `android` + `preview` → un **APK** para instalar directamente en cualquier Android.
   - `production` → los archivos para subir a Google Play o a la App Store.
5. Sigue la compilación en expo.dev, en tu proyecto, apartado **Builds**. Al terminar tendrás el enlace de descarga o un código QR.

### iPhone

Apple exige una cuenta de **Apple Developer** (99 $/año) para instalar apps en iPhone y publicarlas. La primera vez hay que crear los certificados desde un ordenador (vale Windows, Mac o Linux):

```bash
cd mobile
npm install
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile production
```

El asistente te pide iniciar sesión con tu cuenta de Apple y crea los certificados. A partir de ahí, en expo.dev → **Workflows** → **iPhone (TestFlight)** → **Run** la app se compila y se sube sola a **TestFlight**. Desde la app TestFlight la instalas en tu iPhone.

### Probar en el móvil mientras desarrollas

```bash
cd mobile
npm install
npx expo start
```

Escanea el QR con la app **Expo Go**.

## Próximos pasos

- [x] App nativa para iPhone y Android con avisos de plazos.
- [ ] Publicar la web en Vercel y poner su dirección en la app.
- [ ] Límite de cartas gratis al mes y versión Pro con pago único.
- [ ] Compartir una carta con un familiar ("ayuda a mamá con esta carta").
- [ ] Publicar en Google Play y en la App Store.
- [ ] Interfaz traducida a más idiomas.

---

Carta Clara ayuda a entender documentos, pero no sustituye el consejo de un abogado, gestor o asesor.
