"use client"

import { useState, useRef, useEffect } from "react"
import { useDecks } from "@/lib/hooks/useDecks"
import apiClient from "@/lib/api/client"
import type { DeckResponse } from "@/lib/api/decks"

interface Message {
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

const SUGGESTIONS = [
  "Explica o conceito do card que errei",
  "Me dá um exemplo prático",
  "Cria um exercício sobre este tema",
  "Por que isso é importante saber?",
]

export default function TutorPage() {
  const { data: decks = [] } = useDecks()
  const [selectedDeck, setSelectedDeck] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return

    const userMsg: Message = { role: "user", content: text, timestamp: new Date() }
    setMessages((prev) => [...prev, userMsg])
    setInput("")
    setIsLoading(true)

    try {
      const selectedDeckTitle = decks.find((d: DeckResponse) => d.id === selectedDeck)?.title

      const res = await apiClient.post("/ai/generate/text", {
        text: `Você é um tutor de estudos chamado Lexora AI. 
        ${selectedDeckTitle ? `O aluno está estudando o deck: "${selectedDeckTitle}".` : ""}
        Responda de forma clara, didática e em português.
        
        Pergunta do aluno: ${text}`,
        card_count: 1,
        language: "pt",
      })

      // Por enquanto usa o endpoint de geração como base do tutor
      // Na Fase 5 implementaremos RAG + streaming dedicado
      const assistantMsg: Message = {
        role: "assistant",
        content: res.data.data.cards[0]?.back ||
          "Desculpe, não consegui processar sua pergunta. Tente reformulá-la.",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, assistantMsg])

    } catch (err) {
      // Extrai mensagem legível independente do formato do erro
      let errorText = "Erro desconhecido"
      if (err instanceof Error) {
        errorText = err.message
      } else if (typeof err === "string") {
        errorText = err
      } else if (err && typeof err === "object") {
        errorText = JSON.stringify(err, null, 2)
      }
      console.error("[Tutor] Erro completo:", errorText, err)

      const errorMsg: Message = {
        role: "assistant",
        content: `❌ Erro ao conectar com a IA: ${errorText}`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-2xl flex flex-col h-[calc(100vh-8rem)] gap-4">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-[#1A1A1A]">Tutor IA</h2>
          <p className="text-sm text-[#AAAAAA] mt-0.5">Powered by Groq (Llama 3.3 70B)</p>
        </div>
        {decks.length > 0 && (
          <select
            value={selectedDeck}
            onChange={(e) => setSelectedDeck(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[#E8E8E8] text-xs text-[#6A6A6A] focus:outline-none focus:border-[#C8C0F5] bg-white transition-all">
            <option value="">Sem contexto de deck</option>
            {decks.map((d: DeckResponse) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </select>
        )}
      </div>

      {/* Chat area */}
      <div className="flex-1 bg-white rounded-2xl border border-[#F0EEF8] overflow-y-auto p-4 flex flex-col gap-3">

        {messages.length === 0 ? (
          /* Empty state */
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-8">
            <div className="w-16 h-16 bg-[#EDE9FF] rounded-2xl flex items-center justify-center text-3xl">
              🤖
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-[#1A1A1A]">Olá! Sou o Tutor Lexora</p>
              <p className="text-xs text-[#AAAAAA] mt-1 max-w-xs">
                Posso te ajudar a entender melhor os seus estudos.
                Selecione um deck acima para contexto ou pergunte qualquer coisa!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full max-w-sm mt-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => sendMessage(s)}
                  className="text-left px-3 py-2.5 rounded-xl border border-[#E8E8E8] text-xs text-[#6A6A6A] hover:border-[#C8C0F5] hover:bg-[#F5F3FF] hover:text-[#5A4FCF] transition-all">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Messages */
          <>
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs flex-shrink-0 ${
                  msg.role === "user" ? "bg-[#C8C0F5] text-[#2D2480]" : "bg-[#EDE9FF] text-[#5A4FCF]"
                }`}>
                  {msg.role === "user" ? "EU" : "🤖"}
                </div>
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
                  msg.role === "user"
                    ? "bg-[#C8C0F5] text-[#2D2480] rounded-tr-sm"
                    : "bg-[#F5F3FF] text-[#1A1A1A] rounded-tl-sm"
                }`}>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                  <p className={`text-[10px] mt-1 ${msg.role === "user" ? "text-[#7B6FD4]" : "text-[#AAAAAA]"}`}>
                    {msg.timestamp.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-[#EDE9FF] flex items-center justify-center text-xs flex-shrink-0">🤖</div>
                <div className="bg-[#F5F3FF] rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center h-4">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="w-1.5 h-1.5 bg-[#C8C0F5] rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && (e.preventDefault(), sendMessage(input))}
          placeholder="Pergunte qualquer coisa sobre seus estudos..."
          disabled={isLoading}
          className="flex-1 px-4 py-3 rounded-xl border border-[#E8E8E8] text-sm focus:outline-none focus:border-[#C8C0F5] focus:ring-2 focus:ring-[#EDE9FF] transition-all disabled:opacity-50"
        />
        <button
          onClick={() => sendMessage(input)}
          disabled={!input.trim() || isLoading}
          className="px-4 py-3 rounded-xl bg-[#C8C0F5] text-[#2D2480] font-medium text-sm hover:bg-[#B5AAF0] disabled:opacity-50 disabled:cursor-not-allowed transition-all">
          →
        </button>
      </div>
      <p className="text-[10px] text-center text-[#CCCCCC]">Enter para enviar · Shift+Enter para nova linha</p>
    </div>
  )
}
