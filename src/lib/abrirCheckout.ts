import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";

/**
 * Abre o checkout do Mercado Pago. Dentro do app empacotado (Capacitor),
 * processadores de pagamento costumam bloquear/desconfiar de checkouts
 * abertos dentro da WebView do app (parece phishing pro antifraude deles) —
 * por isso abre no navegador do sistema em vez de navegar a própria WebView.
 */
export async function abrirCheckout(url: string) {
  if (Capacitor.isNativePlatform()) {
    await Browser.open({ url });
    return;
  }
  window.location.href = url;
}
