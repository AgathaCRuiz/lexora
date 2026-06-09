import apiClient from "./client"
import type { ApiResponse, AIGenerationJob, GeneratedCard } from "@/types"

export const aiApi = {
  // Gera flashcards a partir de texto (chama Groq no backend)
  // Retorna um job — geração é assíncrona (pode levar 5-15s)
  generateFromText: async (payload: {
    text: string
    deckId?: string
    cardCount?: number
    language?: string
  }): Promise<AIGenerationJob> => {
    const res = await apiClient.post<ApiResponse<AIGenerationJob>>(
      "/ai/generate/text",
      payload
    )
    return res.data.data
  },

  // Upload de PDF e geração de cards
  generateFromPdf: async (file: File, deckId?: string): Promise<AIGenerationJob> => {
    const formData = new FormData()
    formData.append("file", file)
    if (deckId) formData.append("deck_id", deckId)

    const res = await apiClient.post<ApiResponse<AIGenerationJob>>(
      "/ai/generate/pdf",
      formData,
      { headers: { "Content-Type": "multipart/form-data" } }
    )
    return res.data.data
  },

  // Polling do status de um job de geração
  getJobStatus: async (jobId: string): Promise<AIGenerationJob & { cards?: GeneratedCard[] }> => {
    const res = await apiClient.get<ApiResponse<AIGenerationJob & { cards?: GeneratedCard[] }>>(
      `/ai/jobs/${jobId}`
    )
    return res.data.data
  },

  // Chat com o tutor IA — streaming via SSE (Server-Sent Events)
  // Retorna a URL do endpoint de streaming para o hook consumir
  getTutorStreamUrl: (sessionId: string) =>
    `${process.env.NEXT_PUBLIC_API_URL}/api/v1/ai/tutor/${sessionId}/stream`,
}
