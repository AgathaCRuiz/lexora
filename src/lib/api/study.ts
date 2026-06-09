import apiClient from "./client"
import type { ApiResponse, ReviewRating, SessionResult } from "@/types"

export const studyApi = {
  // Submete o resultado de uma revisão
  // O backend aplica o algoritmo FSRS e agenda o próximo intervalo
  submitReview: async (payload: {
    flashcardId: string
    rating: ReviewRating
    responseTimeMs: number
  }): Promise<{ nextDue: string; scheduledDays: number }> => {
    const res = await apiClient.post<ApiResponse<{ nextDue: string; scheduledDays: number }>>(
      "/study/review",
      payload
    )
    return res.data.data
  },

  // Salva o resultado completo de uma sessão
  submitSession: async (payload: {
    deckId: string
    results: SessionResult[]
    durationMs: number
  }): Promise<void> => {
    await apiClient.post("/study/session", payload)
  },
}
