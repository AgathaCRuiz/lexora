"use client"

import { useState } from "react"
import { useDecks, useCreateDeck, useDeleteDeck } from "@/lib/hooks/useDecks"
import { DeckCard } from "@/components/shared/DeckCard"
import type { DeckResponse } from "@/lib/api/decks"

const COLORS = ["purple", "peach", "mint", "sky", "amber"] as const

export default function DecksPage() {
  const { data: decks = [], isLoading } = useDecks()
  const createDeck = useCreateDeck()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: "", description: "", language: "pt", cover_color: "purple" })
  const [error, setError] = useState("")

  const totalDue = decks.reduce((sum: number, d: DeckResponse) => sum + d.due_count, 0)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    try {
      await createDeck.mutateAsync(form)
      setShowModal(false)
      setForm({ title: "", description: "", language: "pt", cover_color: "purple" })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="max-w-5xl flex flex-col gap-5">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-[#1A1A1A]">
            {isLoading ? "..." : `${decks.length} decks`}
          </h2>
          <p className="text-sm text-[#AAAAAA] mt-0.5">
            {totalDue > 0 ? `${totalDue} cards para revisar hoje` : "Tudo em dia!"}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
          + Novo deck
        </button>
      </div>

      {/* Grid de decks */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-[#F5F5F5] rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {decks.map((deck: DeckResponse) => (
            <DeckCard key={deck.id} deck={deck} />
          ))}
          <button
            onClick={() => setShowModal(true)}
            className="rounded-2xl border-2 border-dashed border-[#E8E8E8] p-5 flex flex-col items-center justify-center gap-2 text-[#AAAAAA] hover:border-[#C8C0F5] hover:text-[#7B6FD4] hover:bg-[#F5F3FF] transition-all min-h-[140px]">
            <span className="text-2xl">+</span>
            <span className="text-sm">Criar novo deck</span>
          </button>
        </div>
      )}

      {/* Modal criar deck */}
      {showModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-[#F0EEF8] p-6 w-full max-w-md shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-medium text-[#1A1A1A]">Novo deck</h3>
              <button onClick={() => setShowModal(false)} className="text-[#AAAAAA] hover:text-[#1A1A1A] text-lg">✕</button>
            </div>

            {error && (
              <div className="bg-[#FDE8DC] border border-[#F4A98A] rounded-xl p-3 mb-4 text-sm text-[#7A2E0E]">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">Título *</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="ex: English Vocabulary B2"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">Descrição</label>
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="opcional"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#6A6A6A] block mb-2">Cor</label>
                <div className="flex gap-2">
                  {COLORS.map((color) => {
                    const bg = {
                      purple: "bg-[#EDE9FF]", peach: "bg-[#FDE8DC]",
                      mint: "bg-[#D9F3E8]", sky: "bg-[#D6EEFF]", amber: "bg-[#FDF6DC]"
                    }[color]
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm({ ...form, cover_color: color })}
                        className={`w-8 h-8 rounded-full ${bg} border-2 transition-all ${
                          form.cover_color === color ? "border-[#5A4FCF] scale-110" : "border-transparent"
                        }`}
                      />
                    )
                  })}
                </div>
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#6A6A6A] hover:bg-[#F5F5F5] transition-all">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createDeck.isPending}
                  className="flex-1 py-2.5 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] disabled:opacity-60 transition-all">
                  {createDeck.isPending ? "Criando..." : "Criar deck"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
