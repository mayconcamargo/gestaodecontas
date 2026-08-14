import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // pdf-parse (nota fiscal) depende de @napi-rs/canvas, um binário nativo —
  // não dá pra empacotar num chunk ESM do Turbopack, precisa ficar de fora
  // do bundle e ser carregado direto do node_modules em runtime.
  serverExternalPackages: ["pdf-parse", "@napi-rs/canvas"],
  // padrão do Next é 1mb — o formulário de Suporte aceita até 10 anexos somando 15mb.
  experimental: {
    serverActions: { bodySizeLimit: "20mb" },
  },
};

export default nextConfig;
