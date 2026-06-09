"use client"

import { useState, useRef } from "react"
import { useDecks } from "@/lib/hooks/useDecks"
import { useQueryClient } from "@tanstack/react-query"
import apiClient from "@/lib/api/client"
import { deckKeys } from "@/lib/hooks/useDecks"
import type { DeckResponse } from "@/lib/api/decks"

type UploadState = "idle" | "uploading" | "generating" | "done" | "error"

interface GeneratedCard {
  front: string
  back: string
  hint?: string
  tags: string[]
}

export default function UploadPage() {
  const { data: decks = [] } = useDecks()
  const queryClient = useQueryClient()

  const [file, setFile] = useState<File | null>(null)
  const [selectedDeck, setSelectedDeck] = useState("")
  const [cardCount, setCardCount] = useState(15)
  const [state, setState] = useState<UploadState>("idle")
  const [generatedCards, setGeneratedCards] = useState<GeneratedCard[]>([])
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) {
      if (f.size > 20 * 1024 * 1024) {
        setError("Arquivo muito grande. Máximo 20MB.")
        return
      }
      setFile(f)
      setError("")
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f?.type === "application/pdf") {
      setFile(f)
      setError("")
    } else {
      setError("Apenas arquivos PDF são aceitos")
    }
  }

  const handleSubmit = async () => {
    if (!file) return
    setState("uploading")
    setError("")

    try {
      const formData = new FormData()
      formData.append("file", file)
      if (selectedDeck) formData.append("deck_id", selectedDeck)
      formData.append("card_count", String(cardCount))

      setState("generating")
      const res = await apiClient.post("/ai/generate/pdf", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })

      const data = res.data.data
      setGeneratedCards(data.cards)
      setMessage(res.data.message)
      setState("done")

      // Invalida cache dos decks para atualizar card_count
      queryClient.invalidateQueries({ queryKey: deckKeys.lists() })

    } catch (err) {
      setError((err as Error).message)
      setState("error")
    }
  }

  const handleReset = () => {
    setFile(null)
    setGeneratedCards([])
    setState("idle")
    setError("")
    setMessage("")
    if (fileRef.current) fileRef.current.value = ""
  }

  return (
    <div className="max-w-2xl flex flex-col gap-6">

      <div>
        <h2 className="text-lg font-medium text-[#1A1A1A]">Upload de PDF</h2>
        <p className="text-sm text-[#AAAAAA] mt-1">
          Envie um PDF e a IA vai gerar flashcards automaticamente
        </p>
      </div>

      {state === "done" ? (
        /* Resultado */
        <div className="flex flex-col gap-4">
          <div className="bg-[#D9F3E8] border border-[#6DD4A4] rounded-2xl p-4 flex items-center gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <p className="text-sm font-medium text-[#0F4A30]">{message}</p>
              {selectedDeck && (
                <p className="text-xs text-[#1D7A50] mt-0.5">
                  Cards adicionados ao deck selecionado
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-[#1A1A1A]">Cards gerados ({generatedCards.length})</p>
            <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
              {generatedCards.map((card, i) => (
                <div key={i} className="bg-white border border-[#F0EEF8] rounded-xl p-4">
                  <p className="text-sm font-medium text-[#1A1A1A]">{card.front}</p>
                  <p className="text-sm text-[#6A6A6A] mt-1">{card.back}</p>
                  {card.hint && (
                    <p className="text-xs text-[#AAAAAA] mt-1 italic">{card.hint}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button onClick={handleReset}
            className="px-4 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#6A6A6A] hover:bg-[#F5F5F5] transition-all">
            Enviar outro PDF
          </button>
        </div>
      ) : (
        /* Upload form */
        <div className="flex flex-col gap-4">

          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className={`
              border-2 border-dashed rounded-2xl p-10 flex flex-col items-center gap-3
              cursor-pointer transition-all
              ${file ? "border-[#C8C0F5] bg-[#F5F3FF]" : "border-[#E8E8E8] bg-white hover:border-[#C8C0F5] hover:bg-[#F5F3FF]"}
            `}>
            <input ref={fileRef} type="file" accept=".pdf" onChange={handleFileChange} className="hidden" />
            {file ? (
              <>
                <span className="text-4xl">📄</span>
                <p className="text-sm font-medium text-[#5A4FCF]">{file.name}</p>
                <p className="text-xs text-[#AAAAAA]">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </>
            ) : (
              <>
                <span className="text-4xl">📎</span>
                <p className="text-sm font-medium text-[#1A1A1A]">Arraste um PDF aqui</p>
                <p className="text-xs text-[#AAAAAA]">ou clique para selecionar · máx 20MB</p>
              </>
            )}
          </div>

          {/* Configurações */}
          <div className="bg-white border border-[#F0EEF8] rounded-2xl p-5 flex flex-col gap-4">

            <div>
              <label className="text-xs font-medium text-[#6A6A6A] block mb-2">
                Adicionar ao deck (opcional)
              </label>
              <select
                value={selectedDeck}
                onChange={(e) => setSelectedDeck(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E8E8] text-sm text-[#1A1A1A] focus:outline-none focus:border-[#C8C0F5] transition-all bg-white">
                <option value="">Não adicionar a nenhum deck</option>
                {decks.map((d: DeckResponse) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#6A6A6A] block mb-2">
                Quantidade de cards: <span className="text-[#5A4FCF]">{cardCount}</span>
              </label>
              <input
                type="range" min={3} max={30} value={cardCount}
                onChange={(e) => setCardCount(Number(e.target.value))}
                className="w-full accent-[#C8C0F5]"
              />
              <div className="flex justify-between text-[10px] text-[#AAAAAA] mt-1">
                <span>3</span><span>30</span>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-[#FDE8DC] border border-[#F4A98A] rounded-xl p-3 text-sm text-[#7A2E0E]">
              {error}
            </div>
          )}

          {/* Aviso sobre a API Groq */}
          {!process.env.NEXT_PUBLIC_API_URL?.includes("localhost") === false && (
            <div className="bg-[#FDF6DC] border border-[#F5D98A] rounded-xl p-3 text-xs text-[#7A5E0E]">
              💡 Certifique-se que a <strong>GROQ_API_KEY</strong> está configurada no backend para a geração funcionar.
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={!file || state === "uploading" || state === "generating"}
            className="w-full py-3 rounded-xl bg-[#C8C0F5] text-sm font-medium text-[#2D2480] hover:bg-[#B5AAF0] disabled:opacity-50 disabled:cursor-not-allowed transition-all">
            {state === "uploading" ? "Enviando PDF..." :
             state === "generating" ? "✨ IA gerando cards..." :
             "Gerar flashcards com IA"}
          </button>
        </div>
      )}
    </div>
  )
}
