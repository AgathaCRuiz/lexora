import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

// Middleware do Next.js — roda no edge antes de qualquer página
// Protege as rotas do dashboard: redireciona para login se não autenticado
// Por que middleware e não verificar em cada página?
// Uma verificação central é mais segura e não repete código.

const PUBLIC_ROUTES = ["/login", "/register", "/"]

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Deixa rotas públicas passarem
  if (PUBLIC_ROUTES.some((r) => pathname === r)) {
    return NextResponse.next()
  }

  // Verifica se tem token nos cookies ou header
  // O token fica no localStorage (client-side), então verificamos
  // via cookie que setamos no login
  const token = request.cookies.get("lexora_token")?.value

  // Se não tem token e está tentando acessar rota protegida → login
  const isProtectedRoute = (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/decks") ||
    pathname.startsWith("/study") ||
    pathname.startsWith("/analytics") ||
    pathname.startsWith("/tutor")
  )

  if (!token && isProtectedRoute) {
    // Monta a URL de login preservando a rota original como ?next=
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set("next", pathname)
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    // Aplica em todas as rotas exceto arquivos estáticos e API do Next
    "/((?!_next/static|_next/image|favicon.ico|api/).*)",
  ],
}
