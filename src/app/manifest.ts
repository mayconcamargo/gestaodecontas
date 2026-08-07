import type { MetadataRoute } from "next";

// Ícone único (1254x1254) reaproveitado do favicon/tela de login — não temos
// ferramenta de edição de imagem neste ambiente pra gerar os tamanhos exatos
// recomendados (192x192, 512x512, variante "maskable"). Funciona pra
// instalação (o arquivo é grande o bastante pros critérios do Chrome/Android),
// mas um conjunto de ícones dedicado é uma melhoria futura, não bloqueante.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CamFinx — Finanças Pessoais",
    short_name: "CamFinx",
    description: "Organize sua vida financeira com o método que fizer sentido pra você.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#EEF1F5",
    theme_color: "#10233A",
    lang: "pt-BR",
    icons: [
      { src: "/icon.png", sizes: "1254x1254", type: "image/png", purpose: "any" },
    ],
  };
}
