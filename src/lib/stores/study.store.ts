import { create } from "zustand"
import type { Flashcard, ReviewRating, SessionResult, StudySession } from "@/types"

// Store da sessão de estudo ativo
// Mantém o estado da sessão em memória enquanto o usuário estuda.
// Ao terminar, o hook submete os results para a API.

interface StudyState {
  session: StudySession | null
  isFlipped: boolean

  // Actions
  startSession: (deckId: string, cards: Flashcard[]) => void
  flipCard: () => void
  submitRating: (rating: ReviewRating) => void
  nextCard: () => void
  endSession: () => void

  // Getters derivados
  currentCard: () => Flashcard | null
  progress: () => number
  isFinished: () => boolean
}

export const useStudyStore = create<StudyState>()((set, get) => ({
  session: null,
  isFlipped: false,

  startSession: (deckId, cards) =>
    set({
      session: {
        deckId,
        cards,
        currentIndex: 0,
        results: [],
        startedAt: new Date().toISOString(),
      },
      isFlipped: false,
    }),

  flipCard: () => set({ isFlipped: true }),

  submitRating: (rating) => {
    const { session } = get()
    if (!session) return
    const currentCard = session.cards[session.currentIndex]
    const result: SessionResult = {
      flashcardId: currentCard.id,
      rating,
      responseTimeMs: Date.now() - new Date(session.startedAt).getTime(),
      reviewedAt: new Date().toISOString(),
    }
    set((state) => ({
      session: state.session
        ? { ...state.session, results: [...state.session.results, result] }
        : null,
    }))
  },

  nextCard: () =>
    set((state) => ({
      session: state.session
        ? { ...state.session, currentIndex: state.session.currentIndex + 1 }
        : null,
      isFlipped: false,
    })),

  endSession: () => set({ session: null, isFlipped: false }),

  currentCard: () => {
    const { session } = get()
    if (!session) return null
    return session.cards[session.currentIndex] ?? null
  },

  progress: () => {
    const { session } = get()
    if (!session || session.cards.length === 0) return 0
    return Math.round((session.currentIndex / session.cards.length) * 100)
  },

  isFinished: () => {
    const { session } = get()
    if (!session) return false
    return session.currentIndex >= session.cards.length
  },
}))
