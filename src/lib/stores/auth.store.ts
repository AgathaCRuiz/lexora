"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import { authApi, type UserResponse, type LoginPayload, type RegisterPayload } from "@/lib/api/auth"

interface AuthState {
  user: UserResponse | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  error: string | null

  // Actions
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
  fetchMe: () => Promise<void>
  updateUser: (partial: Partial<UserResponse>) => void  // ← novo
  clearError: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (payload) => {
        set({ isLoading: true, error: null })
        try {
          const tokens = await authApi.login(payload)
          localStorage.setItem("lexora_token", tokens.access_token)
          localStorage.setItem("lexora_refresh", tokens.refresh_token)
          document.cookie = `lexora_token=${tokens.access_token}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`
          const user = await authApi.me()
          set({ user, token: tokens.access_token, isAuthenticated: true, isLoading: false })
        } catch (err) {
          const message = (err as Error).message
          set({ error: message, isLoading: false })
          throw err
        }
      },

      register: async (payload) => {
        set({ isLoading: true, error: null })
        try {
          await authApi.register(payload)
          await get().login({ email: payload.email, password: payload.password })
        } catch (err) {
          const message = (err as Error).message
          set({ error: message, isLoading: false })
          throw err
        }
      },

      logout: () => {
        localStorage.removeItem("lexora_token")
        localStorage.removeItem("lexora_refresh")
        document.cookie = "lexora_token=; path=/; max-age=0"
        set({ user: null, token: null, isAuthenticated: false })
        window.location.href = "/login"
      },

      fetchMe: async () => {
        try {
          const user = await authApi.me()
          set({ user, isAuthenticated: true })
        } catch {
          set({ user: null, token: null, isAuthenticated: false })
        }
      },

      // Atualiza campos específicos do usuário sem sobrescrever tudo
      // Usado após PATCH /auth/me para manter o store sincronizado com o banco
      updateUser: (partial) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...partial } : null,
        })),

      clearError: () => set({ error: null }),
    }),
    {
      name: "lexora-auth",
      skipHydration: true,
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)