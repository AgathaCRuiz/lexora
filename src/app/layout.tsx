import type { Metadata } from "next"
import "../styles/globals.css"
import { Providers } from "./providers"
import { siteConfig } from "@/config/site"

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
  keywords: ["flashcards", "estudo", "repetição espaçada", "IA", "inglês"],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className="antialiased font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
