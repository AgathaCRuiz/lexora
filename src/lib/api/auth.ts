import apiClient from "./client"

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface UserResponse {
  id: string
  email: string
  name: string
  avatar_url?: string
  plan: string
  settings: Record<string, unknown>
  created_at: string
}

export const authApi = {
  register: async (payload: RegisterPayload): Promise<UserResponse> => {
    const res = await apiClient.post("/auth/register", payload)
    return res.data.data
  },

  login: async (payload: LoginPayload): Promise<TokenResponse> => {
    const res = await apiClient.post("/auth/login", payload)
    return res.data.data
  },

  me: async (): Promise<UserResponse> => {
    const res = await apiClient.get("/auth/me")
    return res.data.data
  },

  refresh: async (refreshToken: string): Promise<TokenResponse> => {
    const res = await apiClient.post("/auth/refresh", { refresh_token: refreshToken })
    return res.data.data
  },
}
