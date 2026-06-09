"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useAuthStore } from "@/lib/stores/auth.store"

export default function RegisterPage() {
  const router = useRouter()
  const { register, isLoading, error, clearError } = useAuthStore()

  const [form, setForm] = useState({ name: "", email: "", password: "" })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await register(form)
      router.push("/dashboard")
    } catch {
      // erro já está no store
    }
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
          <p className="text-sm text-[#AAAAAA] mt-1">Crie sua conta gratuita</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl border border-[#F0EEF8] p-6 shadow-sm">
          <h2 className="text-base font-medium text-[#1A1A1A] mb-5">Criar conta</h2>

          {error && (
            <div className="bg-[#FDE8DC] border border-[#F4A98A] rounded-xl p-3 mb-4 text-sm text-[#7A2E0E] flex items-center justify-between">
              <span>{error}</span>
              <button onClick={clearError} className="text-[#C45A20] ml-2">✕</button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">Nome</label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Seu nome"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
              />
            </div>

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
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="mínimo 8 caracteres"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
              />
              <p className="text-[11px] text-[#AAAAAA] mt-1">Precisa ter letras e números</p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] disabled:opacity-60 disabled:cursor-not-allowed transition-all mt-1"
            >
              {isLoading ? "Criando conta..." : "Criar conta"}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-[#AAAAAA] mt-4">
          Já tem conta?{" "}
          <Link href="/login" className="text-[#7B6FD4] hover:underline font-medium">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  )
}
