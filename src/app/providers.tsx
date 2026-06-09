"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { ThemeProvider } from "next-themes"
import { useState } from "react"
import { AuthHydration } from "@/components/auth/auth-hydration"

// Providers globais do app
// Por que "use client"? QueryClient e ThemeProvider precisam de estado no cliente.
// O layout root pode ser Server Component — só os providers são client.
// Esse padrão evita marcar o app inteiro como client side.

export function Providers({ children }: { children: React.ReactNode }) {
  // useState garante que cada usuário tem sua própria instância do QueryClient
  // (importante para SSR — evita vazamento de cache entre requisições)
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60,        // 1 min padrão
            retry: 1,                    // 1 retry em erros de rede
            refetchOnWindowFocus: false, // menos agressivo
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        enableColorScheme={false}
        disableTransitionOnChange
      >
          <AuthHydration />
          {children}
      </ThemeProvider>
      {/* DevTools só aparece em desenvolvimento */}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools initialIsOpen={false} />
      )}
    </QueryClientProvider>
  )
}
