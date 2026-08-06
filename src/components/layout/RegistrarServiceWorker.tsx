"use client";

import { useEffect } from "react";

/** Registra o service worker (public/sw.js) — só existe pra habilitar "instalar" o app no celular. */
export function RegistrarServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return null;
}
