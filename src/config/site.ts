// Configuração central do app
// Por que aqui? Evita magic strings espalhadas pelo código.
// Qualquer mudança de nome/url acontece em um lugar só.

export const siteConfig = {
  name: "Lexora",
  description: "Aprenda com inteligência — flashcards + IA + repetição espaçada",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  version: "0.1.0",
} as const

// Rotas centralizadas — importar daqui em vez de hardcodar strings
export const routes = {
  home: "/",
  login: "/login",
  register: "/register",
  dashboard: "/dashboard",
  decks: "/decks",
  study: (deckId: string) => `/study/${deckId}`,
  analytics: "/analytics",
  tutor: "/tutor",
  upload: "/upload",
} as const
