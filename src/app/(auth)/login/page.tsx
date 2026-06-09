"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuthStore } from "@/lib/stores/auth.store"

/** Só renderiza os children no cliente, após hidratação. Evita mismatch SSR. */
function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null
  return <>{children}</>
}

function DevBypass({ onBypass }: { onBypass: () => void }) {
  const [isDev, setIsDev] = useState(false)
  useEffect(() => {
    setIsDev(window.location.hostname === "localhost")
  }, [])
  if (!isDev) return null
  return (
    <div className="mt-4 pt-4 border-t border-[#F0EEF8]">
      <p className="text-xs text-[#AAAAAA] mb-2 text-center">
        🔧 Modo desenvolvimento
      </p>
      <button
        type="button"
        onClick={onBypass}
        className="w-full py-2 rounded-xl bg-[#FDE8DC] border border-[#F4A98A] text-sm font-medium text-[#C45A20] hover:bg-[#FAD5C3] transition-all"
      >
        Entrar sem backend (dev bypass)
      </button>
    </div>
  )
}

export default function LoginPage() {
  const router = useRouter()
  const store = useAuthStore()
  const { login, isLoading, error, clearError } = store

  const [form, setForm] = useState({ email: "", password: "" })

  // DEBUG: Loga o estado do store em todo render
  useEffect(() => {
    console.log("[LoginPage] store state:", {
      isAuthenticated: store.isAuthenticated,
      isLoading: store.isLoading,
      hasUser: !!store.user,
      hasToken: !!store.token,
      error: store.error,
    })
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("[LoginPage] handleSubmit disparado", { email: form.email })

    try {
      console.log("[LoginPage] chamando store.login...")
      await login(form)
      console.log("[LoginPage] login OK, redirecionando para /dashboard")
      router.push("/dashboard")
    } catch (err) {
      console.error("[LoginPage] submit error:", err)
      // erro já está no store
    }
  }

  // Dev bypass: faz login fake sem chamar o backend
  const handleDevBypass = () => {
    console.log("[LoginPage] DEV BYPASS ativado")
    useAuthStore.setState({
      user: {
        id: "dev-1",
        email: "dev@lexora.app",
        name: "Dev User",
        avatar_url: undefined,
        plan: "pro",
        settings: {},
        created_at: new Date().toISOString(),
      },
      token: "dev-token-fake",
      isAuthenticated: true,
      isLoading: false,
      error: null,
    })
    router.push("/dashboard")
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-[#C8C0F5] rounded-2xl flex items-center justify-center mx-auto mb-3">
            <span className="text-2xl">🧠</span>
          </div>
          <h1 className="text-xl font-medium text-[#1A1A1A]">Lexora</h1>
          <p className="text-sm text-[#AAAAAA] mt-1">Bem-vinda de volta!</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-[#F0EEF8] p-6 shadow-sm">
          <h2 className="text-base font-medium text-[#1A1A1A] mb-5">Entrar na conta</h2>

          {error && (
            <div className="bg-[#FDE8DC] border border-[#F4A98A] rounded-xl p-3 mb-4 text-sm text-[#7A2E0E] flex items-center justify-between">
              <span>{error}</span>
              <button onClick={clearError} className="text-[#C45A20] hover:text-[#7A2E0E] ml-2">✕</button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="seu@email.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">Senha</label>
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] disabled:opacity-60 disabled:cursor-not-allowed transition-all mt-1"
            >
              {isLoading ? "Entrando..." : "Entrar"}
            </button>
          </form>

          {/* 🔧 Dev Bypass — só aparece em desenvolvimento */}
          <DevBypass onBypass={handleDevBypass} />
        </div>

        <p className="text-center text-sm text-[#AAAAAA] mt-4">
          Não tem conta?{" "}
          <Link href="/register" className="text-[#7B6FD4] hover:underline font-medium">
            Criar conta
          </Link>
        </p>
      </div>
    </div>
  )
}
