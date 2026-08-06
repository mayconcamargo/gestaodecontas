// Service worker mínimo — existe principalmente para satisfazer o critério
// de "instalável" do Chrome/Android (manifest + service worker com um
// handler de fetch). Estratégia: network-first, sempre. Isso é intencional
// num app financeiro — nunca queremos mostrar saldo/gasto desatualizado como
// se fosse o dado atual só porque o dispositivo está offline. O cache serve
// só como fallback de última hora quando a rede falha de verdade.

const CACHE = "camfinx-shell-v1";
const SHELL = ["/manifest.webmanifest", "/icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((chaves) =>
      Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(event.request)
      .then((resposta) => {
        const copia = resposta.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copia)).catch(() => {});
        return resposta;
      })
      .catch(() => caches.match(event.request))
  );
});
