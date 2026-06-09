// Tipos centrais do domínio Lexora
// Por que tipos separados do backend? Frontend pode ter campos extras
// (estado de UI, dados calculados) que o backend não conhece.

// ─── Usuário ─────────────────────────────────────────────
export interface User {
  id: string
  email: string
  name: string
  avatarUrl?: string
  plan: "free" | "pro"
  createdAt: string
  settings: UserSettings
}

export interface UserSettings {
  dailyGoal: number          // cards por dia
  timezone: string
  notifications: boolean
  theme: "light" | "dark" | "system"
  studyReminder?: string     // "08:00"
}

// ─── Deck ────────────────────────────────────────────────
export interface Deck {
  id: string
  userId: string
  title: string
  description?: string
  language?: string
  tags: string[]
  isPublic: boolean
  coverColor: DeckColor
  cardCount: number
  dueCount: number           // calculado: cards para hoje
  createdAt: string
  updatedAt: string
}

export type DeckColor = "purple" | "peach" | "mint" | "sky" | "amber"

// ─── Flashcard ───────────────────────────────────────────
export interface Flashcard {
  id: string
  deckId: string
  front: string
  back: string
  hint?: string
  tags: string[]
  mediaUrls?: { type: "image" | "audio"; url: string }[]
  sourceChunkId?: string    // de onde a IA gerou
  createdAt: string
  updatedAt: string
  // Estado FSRS — presente quando o card tem histórico
  review?: CardReview
}

// ─── FSRS — Algoritmo de Repetição Espaçada ──────────────
// FSRS é o algoritmo moderno (2022) que substitui o SM-2 do Anki.
// Cada card por usuário tem seu próprio estado.
export interface CardReview {
  id: string
  userId: string
  flashcardId: string
  stability: number          // quanto tempo a memória dura
  difficulty: number         // 1-10, dificuldade intrínseca do card
  elapsedDays: number
  scheduledDays: number      // intervalo atual
  reps: number               // total de revisões
  lapses: number             // quantas vezes esqueceu
  state: ReviewState
  due: string                // próxima revisão (ISO date)
  lastReview?: string
}

export type ReviewState = "new" | "learning" | "review" | "relearning"

// Rating do usuário após ver a resposta (mapeado para FSRS)
export type ReviewRating = 1 | 2 | 3 | 4
// 1 = Again (errou), 2 = Hard, 3 = Good, 4 = Easy

// ─── Sessão de Estudo ─────────────────────────────────────
export interface StudySession {
  deckId: string
  cards: Flashcard[]
  currentIndex: number
  results: SessionResult[]
  startedAt: string
}

export interface SessionResult {
  flashcardId: string
  rating: ReviewRating
  responseTimeMs: number
  reviewedAt: string
}

// ─── Analytics ───────────────────────────────────────────
export interface DailyStats {
  date: string
  cardsReviewed: number
  correctRate: number        // 0-1
  studyTimeMinutes: number
  newCardsLearned: number
}

export interface OverallStats {
  totalCards: number
  totalDecks: number
  totalReviews: number
  currentStreak: number
  longestStreak: number
  averageCorrectRate: number
  totalStudyTimeMinutes: number
  cardsCreatedByAI: number
}

// ─── IA ──────────────────────────────────────────────────
export interface GeneratedCard {
  front: string
  back: string
  hint?: string
  tags: string[]
}

export interface AIGenerationJob {
  id: string
  status: "pending" | "processing" | "done" | "error"
  sourceType: "text" | "pdf" | "url"
  cardCount?: number
  deckId?: string
  error?: string
  createdAt: string
}

// ─── API responses ────────────────────────────────────────
// Padrão de resposta do backend FastAPI
export interface ApiResponse<T> {
  data: T
  message?: string
}

export interface ApiError {
  detail: string
  code?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}
