// Carta Clara — app nativa (iOS y Android) con Expo.
// Muestra la app web dentro de un WebView y le añade funciones del móvil:
// avisos de plazos aunque la app esté cerrada, menú de compartir y botón «atrás».
import { useCallback, useEffect, useRef, useState, type ComponentType, type Ref } from "react";
import { BackHandler, Linking, Platform, StyleSheet, View, useColorScheme } from "react-native";
import { WebView as WebViewBase, type WebViewMessageEvent, type WebViewProps } from "react-native-webview";
import type { WebViewHttpErrorEvent } from "react-native-webview/lib/WebViewTypes";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import * as Sharing from "expo-sharing";
import { File, Paths } from "expo-file-system";
import { DEMO_HTML } from "./demo-html";

SplashScreen.preventAutoHideAsync().catch(() => {});

// Los tipos de react-native-webview no declaran «ref» con React 19, aunque funciona.
type ControlWeb = { injectJavaScript: (js: string) => void; reload: () => void };
const WebView = WebViewBase as unknown as ComponentType<WebViewProps & { ref?: Ref<ControlWeb> }>;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Dirección de la app publicada (Vercel). Vacía = modo demostración con cartas de ejemplo.
const APP_URL: string = String(Constants.expoConfig?.extra?.appUrl ?? "").replace(/\/$/, "");
const DEMO_BASE = "https://demo.cartaclara.app/";
const AZUL = "#1d3557";
const CANAL = "plazos";
const MAX_AVISOS = 60; // iOS admite un máximo de 64 avisos programados

type CartaAviso = { id: string; titulo: string; fecha: string; que: string };
type Mensaje =
  | { tipo: "avisos"; diasAntes: number; cartas: CartaAviso[] }
  | { tipo: "permiso" }
  | { tipo: "compartir"; nombre: string; mime: string; texto: string }
  | { tipo: "salir" };

async function prepararCanal() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: "Plazos de cartas",
      importance: AndroidImportance.HIGH,
    });
  }
}

async function pedirPermiso(): Promise<boolean> {
  await prepararCanal();
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const nuevo = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return nuevo.granted;
}

// Fecha AAAA-MM-DD a las 9:00 de la mañana, hora local, restando días.
function nueveDeLaManana(fecha: string, restarDias = 0): Date {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(a, m - 1, d - restarDias, 9, 0, 0);
}

async function programarAvisos(diasAntes: number, cartas: CartaAviso[]) {
  const permiso = await Notifications.getPermissionsAsync();
  if (!permiso.granted) return;
  await prepararCanal();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const ahora = Date.now();
  const avisos: { fecha: Date; titulo: string; cuerpo: string; id: string }[] = [];

  for (const c of cartas) {
    const antes = nueveDeLaManana(c.fecha, diasAntes);
    if (diasAntes > 0 && antes.getTime() > ahora) {
      avisos.push({
        id: c.id, fecha: antes, titulo: `📅 ${c.titulo}`,
        cuerpo: `Quedan ${diasAntes} día${diasAntes === 1 ? "" : "s"}. ${c.que}`.trim(),
      });
    }
    const dia = nueveDeLaManana(c.fecha);
    if (dia.getTime() > ahora) {
      avisos.push({ id: c.id, fecha: dia, titulo: `⏰ Hoy vence: ${c.titulo}`, cuerpo: c.que || "Último día del plazo." });
    }
  }

  avisos.sort((x, y) => x.fecha.getTime() - y.fecha.getTime());
  for (const a of avisos.slice(0, MAX_AVISOS)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: a.titulo, body: a.cuerpo, data: { id: a.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: a.fecha, channelId: CANAL },
    });
  }
}

async function compartirArchivo(nombre: string, mime: string, texto: string) {
  const limpio = nombre.replace(/[^\w.\-]/g, "_");
  const archivo = new File(Paths.cache, limpio);
  archivo.create({ overwrite: true });
  await archivo.write(texto);
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(archivo.uri, { mimeType: mime, dialogTitle: "Guardar o abrir con…" });
  }
}

function Pantalla() {
  const web = useRef<ControlWeb>(null);
  const insets = useSafeAreaInsets();
  const oscuro = useColorScheme() === "dark";
  const [modo, setModo] = useState<"web" | "demo">(APP_URL ? "web" : "demo");

  const ocultarSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Botón «atrás» de Android: navega dentro de la app; en el inicio, sale.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      web.current?.injectJavaScript("window.ccAtras && window.ccAtras(); true;");
      return true;
    });
    return () => sub.remove();
  }, []);

  // Si no se puede cargar la app publicada (sin conexión, error), pasa a la demo.
  const pasarADemo = useCallback(() => {
    if (modo === "web") setModo("demo");
    ocultarSplash();
  }, [modo, ocultarSplash]);

  const alMensaje = useCallback(async (e: WebViewMessageEvent) => {
    let msg: Mensaje;
    try { msg = JSON.parse(e.nativeEvent.data); } catch { return; }
    try {
      if (msg.tipo === "avisos") await programarAvisos(Number(msg.diasAntes) || 0, msg.cartas || []);
      else if (msg.tipo === "permiso") await pedirPermiso();
      else if (msg.tipo === "compartir") await compartirArchivo(msg.nombre, msg.mime, msg.texto);
      else if (msg.tipo === "salir") BackHandler.exitApp();
    } catch (err) {
      console.warn("Carta Clara:", err);
    }
  }, []);

  // Los enlaces a otras webs se abren en el navegador del móvil.
  const permitirCarga = useCallback((req: { url: string }) => {
    const url = req.url;
    const propio =
      url.startsWith("about:") || url.startsWith("data:") || url.startsWith("blob:") ||
      url.startsWith(DEMO_BASE) || (APP_URL !== "" && url.startsWith(APP_URL));
    if (propio) return true;
    Linking.openURL(url).catch(() => {});
    return false;
  }, []);

  const origen = modo === "web" ? { uri: APP_URL } : { html: DEMO_HTML, baseUrl: DEMO_BASE };

  return (
    <View style={[estilos.raiz, { paddingTop: insets.top }]}>
      <StatusBar style="light" />
      <WebView
        key={modo}
        ref={web}
        source={origen}
        style={estilos.web}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        allowFileAccess
        allowsInlineMediaPlayback
        setSupportMultipleWindows={false}
        allowsBackForwardNavigationGestures={false}
        bounces={false}
        overScrollMode="never"
        onShouldStartLoadWithRequest={permitirCarga}
        onMessage={alMensaje}
        onLoadEnd={ocultarSplash}
        onError={pasarADemo}
        onHttpError={(e: WebViewHttpErrorEvent) => { if (e.nativeEvent.statusCode >= 500) pasarADemo(); }}
        onContentProcessDidTerminate={() => web.current?.reload()}
        onRenderProcessGone={() => web.current?.reload()}
      />
      <View style={{ height: insets.bottom, backgroundColor: oscuro ? "#1c222b" : "#ffffff" }} />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Pantalla />
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: AZUL },
  web: { flex: 1, backgroundColor: "transparent" },
});
