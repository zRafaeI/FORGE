import type { MetadataRoute } from "next";

/** Manifesto do app instalável (PWA): nome, cores e ícones exibidos pelo sistema. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FORGE — disciplina, rotina e evolução",
    short_name: "FORGE",
    description: "Sistema pessoal de disciplina, rotina, hábitos e evolução.",
    lang: "pt-BR",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#011510",
    theme_color: "#011510",
    categories: ["productivity", "lifestyle", "health"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Atalhos ao segurar o ícone do app (Android e computador). A ação roda ao abrir a página.
    shortcuts: [
      { name: "Fechar o dia", short_name: "Fechar o dia", description: "Nota do dia e promessa para amanhã", url: "/?acao=fechar-dia", icons: [{ src: "/icons/sc-fechar.png", sizes: "192x192", type: "image/png" }] },
      { name: "+ Água (250 ml)", short_name: "+ Água", description: "Somar um copo de água no dia", url: "/alimentacao?acao=agua", icons: [{ src: "/icons/sc-agua.png", sizes: "192x192", type: "image/png" }] },
      { name: "Registrar corrida", short_name: "Corrida", description: "Registrar uma corrida", url: "/treinamento?acao=corrida", icons: [{ src: "/icons/sc-corrida.png", sizes: "192x192", type: "image/png" }] },
      { name: "Registrar treino", short_name: "Treino", description: "Registrar um treino de musculação", url: "/treinamento?acao=treino", icons: [{ src: "/icons/sc-treino.png", sizes: "192x192", type: "image/png" }] },
    ],
  };
}
