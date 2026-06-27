"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, Plus, Play, Trash2, Edit2, Sparkles } from "lucide-react"
import { useDeck, useDeckCards } from "@/lib/hooks/useDecks"
import { useQueryClient, useMutation } from "@tanstack/react-query"
import { deckKeys } from "@/lib/hooks/useDecks"
import apiClient from "@/lib/api/client"
import { cn, deckColorMap } from "@/lib/utils"
import type { FlashcardResponse } from "@/lib/api/decks"

// ─── Hooks locais ─────────────────────────────────────────────────────────────

function useCreateCard(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payload: { front: string; back: string; hint?: string }) => {
      const res = await apiClient.post(`/decks/${deckId}/cards`, payload)
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: deckKeys.cards(deckId) })
      queryClient.invalidateQueries({ queryKey: deckKeys.lists() })
      queryClient.invalidateQueries({ queryKey: deckKeys.detail(deckId) })
    },
  })
}

function useDeleteCard(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (cardId: string) => {
      await apiClient.delete(`/decks/${deckId}/cards/${cardId}`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: deckKeys.cards(deckId) })
      queryClient.invalidateQueries({ queryKey: deckKeys.lists() })
      queryClient.invalidateQueries({ queryKey: deckKeys.detail(deckId) })
    },
  })
}

function useUpdateCard(deckId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ cardId, payload }: { 
      cardId: string
      payload: { front?: string; back?: string; hint?: string }
    }) => {
      const res = await apiClient.patch(`/decks/${deckId}/cards/${cardId}`, payload)
      return res.data.data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: deckKeys.cards(deckId) })
    },
  })
}


// ─── Modal de criar card ──────────────────────────────────────────────────────

interface AddCardModalProps {
  deckId: string
  onClose: () => void
}

function AddCardModal({ deckId, onClose }: AddCardModalProps) {
  const createCard = useCreateCard(deckId)
  const [form, setForm] = useState({ front: "", back: "", hint: "" })
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    try {
      await createCard.mutateAsync({
        front: form.front.trim(),
        back: form.back.trim(),
        hint: form.hint.trim() || undefined,
      })
      // Limpa o form para adicionar outro card
      setForm({ front: "", back: "", hint: "" })
    } catch (err) {
      setError((err as Error).message)
    }
  }

  const handleClose = () => {
    setForm({ front: "", back: "", hint: "" })
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl border border-[#F0EEF8] p-6 w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-medium text-[#1A1A1A]">Novo flashcard</h3>
          <button onClick={handleClose} className="text-[#AAAAAA] hover:text-[#1A1A1A] text-lg leading-none">✕</button>
        </div>

        {error && (
          <div className="bg-[#FDE8DC] border border-[#F4A98A] rounded-xl p-3 mb-4 text-sm text-[#7A2E0E]">
            {error}
          </div>
        )}

        {createCard.isSuccess && (
          <div className="bg-[#D9F3E8] border border-[#6DD4A4] rounded-xl p-3 mb-4 text-sm text-[#0F4A30]">
            ✅ Card criado! Adicione outro ou feche.
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">
              Frente <span className="text-[#F4A98A]">*</span>
            </label>
            <textarea
              required
              value={form.front}
              onChange={(e) => setForm({ ...form, front: e.target.value })}
              placeholder="Pergunta ou conceito..."
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">
              Verso <span className="text-[#F4A98A]">*</span>
            </label>
            <textarea
              required
              value={form.back}
              onChange={(e) => setForm({ ...form, back: e.target.value })}
              placeholder="Resposta ou tradução..."
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">
              Dica / Exemplo <span className="text-[#AAAAAA]">(opcional)</span>
            </label>
            <input
              value={form.hint}
              onChange={(e) => setForm({ ...form, hint: e.target.value })}
              placeholder='ex: "She was ephemeral as a shooting star."'
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] placeholder-[#CCCCCC] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
            />
          </div>

          <div className="flex gap-3 mt-1">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#6A6A6A] hover:bg-[#F5F5F5] transition-all">
              Fechar
            </button>
            <button
              type="submit"
              disabled={createCard.isPending}
              className="flex-1 py-2.5 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] disabled:opacity-60 transition-all">
              {createCard.isPending ? "Salvando..." : "Salvar card"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

interface EditCardModalProps {
  card: FlashcardResponse
  deckId: string
  onClose: () => void
}

function EditCardModal({ card, deckId, onClose }: EditCardModalProps) {
  const updateCard = useUpdateCard(deckId)
  const [form, setForm] = useState({
    front: card.front,
    back: card.back,
    hint: card.hint ?? "",
  })
  const [error, setError] = useState("")

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    try {
      await updateCard.mutateAsync({
        cardId: card.id,
        payload: {
          front: form.front.trim(),
          back: form.back.trim(),
          hint: form.hint.trim() || undefined,
        },
      })
      onClose()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl border border-[#F0EEF8] p-6 w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-medium text-[#1A1A1A]">Editar card</h3>
          <button onClick={onClose} className="text-[#AAAAAA] hover:text-[#1A1A1A] text-lg leading-none">✕</button>
        </div>

        {error && (
          <div className="bg-[#FDE8DC] border border-[#F4A98A] rounded-xl p-3 mb-4 text-sm text-[#7A2E0E]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">
              Frente <span className="text-[#F4A98A]">*</span>
            </label>
            <textarea
              required
              value={form.front}
              onChange={(e) => setForm({ ...form, front: e.target.value })}
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">
              Verso <span className="text-[#F4A98A]">*</span>
            </label>
            <textarea
              required
              value={form.back}
              onChange={(e) => setForm({ ...form, back: e.target.value })}
              rows={2}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#6A6A6A] block mb-1.5">
              Dica <span className="text-[#AAAAAA]">(opcional)</span>
            </label>
            <input
              value={form.hint}
              onChange={(e) => setForm({ ...form, hint: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all"
            />
          </div>

          <div className="flex gap-3 mt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#6A6A6A] hover:bg-[#F5F5F5] transition-all">
              Cancelar
            </button>
            <button
              type="submit"
              disabled={updateCard.isPending}
              className="flex-1 py-2.5 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] disabled:opacity-60 transition-all">
              {updateCard.isPending ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─── Card individual na lista ─────────────────────────────────────────────────

interface CardItemProps {
  card: FlashcardResponse
  deckId: string
}

function CardItem({ card, deckId }: CardItemProps) {
  const deleteCard = useDeleteCard(deckId)
  const [expanded, setExpanded] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showEdit, setShowEdit] = useState(false)  // ← novo

  const stateLabels: Record<string, { label: string; color: string }> = {
    learning:   { label: "Aprendendo",   color: "bg-[#FDF6DC] text-[#7A5E0E]" },
    review:     { label: "Revisão",      color: "bg-[#D9F3E8] text-[#0F4A30]" },
    relearning: { label: "Reaprendendo", color: "bg-[#FDE8DC] text-[#7A2E0E]" },
  }

  const state = card.review?.state
  const stateInfo = state ? stateLabels[state] : null

  return (
    <>
      <div className={cn(
        "bg-white border rounded-xl transition-all",
        expanded ? "border-[#C8C0F5]" : "border-[#F0EEF8]"
      )}>
        <div
          className="flex items-center gap-3 p-4 cursor-pointer"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-[#1A1A1A] truncate">{card.front}</p>
            {!expanded && (
              <p className="text-xs text-[#AAAAAA] truncate mt-0.5">{card.back}</p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {card.ai_generated && (
              <span className="text-[10px] bg-[#EDE9FF] text-[#5A4FCF] px-1.5 py-0.5 rounded-md font-medium">IA</span>
            )}
            {stateInfo && (
              <span className={cn("text-[10px] px-1.5 py-0.5 rounded-md font-medium", stateInfo.color)}>
                {stateInfo.label}
              </span>
            )}
            <span className="text-[#CCCCCC] text-xs">{expanded ? "▲" : "▼"}</span>
          </div>
        </div>

        {expanded && (
          <div className="px-4 pb-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#F5F5F5] rounded-xl p-3">
                <p className="text-[10px] text-[#AAAAAA] mb-1 uppercase tracking-wider">Frente</p>
                <p className="text-sm text-[#1A1A1A]">{card.front}</p>
              </div>
              <div className="bg-[#EDE9FF] rounded-xl p-3">
                <p className="text-[10px] text-[#7B6FD4] mb-1 uppercase tracking-wider">Verso</p>
                <p className="text-sm text-[#2D2480]">{card.back}</p>
              </div>
            </div>

            {card.hint && (
              <div className="bg-[#FDF6DC] rounded-xl p-3">
                <p className="text-[10px] text-[#7A5E0E] mb-1 uppercase tracking-wider">Dica</p>
                <p className="text-xs text-[#5A3E0A] italic">{card.hint}</p>
              </div>
            )}

            {card.review && (
              <div className="flex gap-3 text-[10px] text-[#AAAAAA]">
                <span>Revisões: <strong className="text-[#6A6A6A]">{card.review.reps}</strong></span>
                <span>Erros: <strong className="text-[#6A6A6A]">{card.review.lapses}</strong></span>
                {card.review.due && (
                  <span>Próxima: <strong className="text-[#6A6A6A]">
                    {new Date(card.review.due).toLocaleDateString("pt-BR")}
                  </strong></span>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              {/* Botão editar — novo */}
              <button
                onClick={(e) => { e.stopPropagation(); setShowEdit(true) }}
                className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-[#AAAAAA] hover:text-[#5A4FCF] hover:bg-[#EDE9FF] transition-all">
                <Edit2 size={12} />
                Editar
              </button>

              {confirmDelete ? (
                <>
                  <span className="text-xs text-[#AAAAAA] self-center">Tem certeza?</span>
                  <button
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs px-3 py-1.5 rounded-lg border border-[#E8E8E8] text-[#6A6A6A] hover:bg-[#F5F5F5] transition-all">
                    Cancelar
                  </button>
                  <button
                    onClick={() => deleteCard.mutate(card.id)}
                    disabled={deleteCard.isPending}
                    className="text-xs px-3 py-1.5 rounded-lg bg-[#FDE8DC] text-[#C45A20] hover:bg-[#FCCFB8] transition-all">
                    {deleteCard.isPending ? "..." : "Deletar"}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setConfirmDelete(true)}
                  className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg text-[#AAAAAA] hover:text-[#C45A20] hover:bg-[#FDE8DC] transition-all">
                  <Trash2 size={12} />
                  Remover
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modal de edição */}
      {showEdit && (
        <EditCardModal
          card={card}
          deckId={deckId}
          onClose={() => setShowEdit(false)}
        />
      )}
    </>
  )
}

// ─── Página principal ─────────────────────────────────────────────────────────

export default function DeckDetailPage() {
  const params = useParams()
  const router = useRouter()
  const deckId = params.id as string

  const { data: deck, isLoading: deckLoading } = useDeck(deckId)
  const { data: cards = [], isLoading: cardsLoading } = useDeckCards(deckId)

  const [showAddCard, setShowAddCard] = useState(false)
  const [search, setSearch] = useState("")

  const filteredCards = cards.filter((c: FlashcardResponse) =>
    search === "" ||
    c.front.toLowerCase().includes(search.toLowerCase()) ||
    c.back.toLowerCase().includes(search.toLowerCase())
  )

  const dueCount = cards.filter((c: FlashcardResponse) => {
    if (!c.review) return true // card novo = devido
    const due = new Date(c.review.due)
    return due <= new Date()
  }).length

  if (deckLoading) {
    return (
      <div className="max-w-3xl flex flex-col gap-4">
        <div className="h-8 w-48 bg-[#F5F5F5] rounded-xl animate-pulse" />
        <div className="h-24 bg-[#F5F5F5] rounded-2xl animate-pulse" />
      </div>
    )
  }

  if (!deck) {
    return (
      <div className="max-w-3xl flex flex-col items-center gap-4 pt-12 text-center">
        <p className="text-5xl">😕</p>
        <p className="text-lg font-medium text-[#1A1A1A]">Deck não encontrado</p>
        <Link href="/decks" className="text-sm text-[#7B6FD4] hover:underline">
          ← Voltar para decks
        </Link>
      </div>
    )
  }

  const colors = deckColorMap[deck.cover_color as keyof typeof deckColorMap] ?? deckColorMap.purple

  return (
    <div className="max-w-3xl flex flex-col gap-5">

      {/* Breadcrumb */}
      <Link href="/decks"
        className="flex items-center gap-1.5 text-sm text-[#AAAAAA] hover:text-[#1A1A1A] w-fit transition-colors">
        <ArrowLeft size={14} />
        Meus decks
      </Link>

      {/* Header do deck */}
      <div className={cn("rounded-2xl p-5 border-2", colors.bg, colors.border)}>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h2 className={cn("text-xl font-medium", colors.text)}>{deck.title}</h2>
            {deck.description && (
              <p className="text-sm text-[#6A6A6A] mt-1">{deck.description}</p>
            )}
            <div className="flex gap-4 mt-3">
              <div className="text-center">
                <p className={cn("text-lg font-medium", colors.text)}>{deck.card_count}</p>
                <p className="text-[10px] text-[#AAAAAA]">cards</p>
              </div>
              <div className="text-center">
                <p className="text-lg font-medium text-[#C45A20]">{dueCount}</p>
                <p className="text-[10px] text-[#AAAAAA]">para revisar</p>
              </div>
            </div>
          </div>

          {/* Botão estudar */}
          {dueCount > 0 && (
            <button
              onClick={() => router.push(`/study/${deckId}`)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/70 hover:bg-white transition-all border border-white/50 shadow-sm">
              <Play size={14} className={colors.text} />
              <span className={cn("text-sm font-medium", colors.text)}>
                Estudar {dueCount} cards
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Ações */}
      <div className="flex items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar cards..."
          className="flex-1 px-3.5 py-2 rounded-xl border border-[#E8E8E8] text-sm focus:outline-none focus:border-[#C8C0F5] transition-all"
        />
        <Link
          href={`/upload?deck=${deckId}`}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#E8E8E8] bg-white text-sm text-[#6A6A6A] hover:border-[#C8C0F5] hover:text-[#5A4FCF] transition-all">
          <Sparkles size={14} />
          Gerar com IA
        </Link>
        <button
          onClick={() => setShowAddCard(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
          <Plus size={14} />
          Adicionar card
        </button>
      </div>

      {/* Lista de cards */}
      {cardsLoading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-[#F5F5F5] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          {search ? (
            <>
              <p className="text-3xl">🔍</p>
              <p className="text-sm text-[#AAAAAA]">Nenhum card encontrado para "{search}"</p>
            </>
          ) : (
            <>
              <p className="text-3xl">📭</p>
              <p className="text-sm font-medium text-[#1A1A1A]">Nenhum card ainda</p>
              <p className="text-xs text-[#AAAAAA] max-w-xs">
                Adicione cards manualmente ou gere automaticamente com IA a partir de um PDF ou texto
              </p>
              <div className="flex gap-3 mt-2">
                <button
                  onClick={() => setShowAddCard(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] transition-all">
                  <Plus size={14} />
                  Criar card
                </button>
                <Link
                  href={`/upload?deck=${deckId}`}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#E8E8E8] text-sm text-[#6A6A6A] hover:border-[#C8C0F5] hover:text-[#5A4FCF] transition-all">
                  <Sparkles size={14} />
                  Gerar com IA
                </Link>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-[#AAAAAA]">
            {filteredCards.length} card{filteredCards.length !== 1 ? "s" : ""}
            {search && ` encontrado${filteredCards.length !== 1 ? "s" : ""}`}
          </p>
          {filteredCards.map((card: FlashcardResponse) => (
            <CardItem key={card.id} card={card} deckId={deckId} />
          ))}
        </div>
      )}

      {/* Modal */}
      {showAddCard && (
        <AddCardModal deckId={deckId} onClose={() => setShowAddCard(false)} />
      )}
    </div>
  )
}
