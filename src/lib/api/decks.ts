import apiClient from "./client"

export interface DeckResponse {
  id: string
  user_id: string
  title: string
  description?: string
  language?: string
  tags: string[]
  is_public: boolean
  cover_color: "purple" | "peach" | "mint" | "sky" | "amber"
  card_count: number
  due_count: number
  created_at: string
  updated_at: string
}

export interface DeckCreate {
  title: string
  description?: string
  language?: string
  tags?: string[]
  cover_color?: string
}

export interface FlashcardResponse {
  id: string
  deck_id: string
  front: string
  back: string
  hint?: string
  tags: string[]
  ai_generated: boolean
  review?: {
    stability?: number
    difficulty?: number
    state: string
    reps: number
    lapses: number
    due: string
    last_review?: string
  }
  created_at: string
  updated_at: string
}

export const decksApi = {
  list: async (): Promise<DeckResponse[]> => {
    const res = await apiClient.get("/decks")
    return res.data.data
  },

  getById: async (id: string): Promise<DeckResponse> => {
    const res = await apiClient.get(`/decks/${id}`)
    return res.data.data
  },

  create: async (payload: DeckCreate): Promise<DeckResponse> => {
    const res = await apiClient.post("/decks", payload)
    return res.data.data
  },

  update: async (id: string, payload: Partial<DeckCreate>): Promise<DeckResponse> => {
    const res = await apiClient.patch(`/decks/${id}`, payload)
    return res.data.data
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/decks/${id}`)
  },

  getCards: async (deckId: string): Promise<FlashcardResponse[]> => {
    const res = await apiClient.get(`/decks/${deckId}/cards`)
    return res.data.data
  },

  getDueCards: async (deckId: string): Promise<FlashcardResponse[]> => {
    const res = await apiClient.get(`/decks/${deckId}/due`)
    return res.data.data
  },

  createCard: async (deckId: string, payload: { front: string; back: string; hint?: string; tags?: string[] }): Promise<FlashcardResponse> => {
    const res = await apiClient.post(`/decks/${deckId}/cards`, payload)
    return res.data.data
  },
}
