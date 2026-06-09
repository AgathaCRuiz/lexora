import axios, { type AxiosInstance, type AxiosError } from "axios"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000"

export const apiClient: AxiosInstance = axios.create({
  baseURL: `${BASE_URL}/api/v1`,
  headers: { "Content-Type": "application/json" },
  timeout: 60000, // 60s — necessário para chamadas de IA (Groq)
})

// Injeta o JWT em toda requisição automaticamente
apiClient.interceptors.request.use((config) => {
  // typeof window garante que só roda no browser (não no SSR do Next.js)
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("lexora_token")
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Trata erros globalmente
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail: unknown }>) => {
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("lexora_token")
      localStorage.removeItem("lexora_refresh")
      // Remove o cookie também — o middleware verifica ele
      document.cookie = "lexora_token=; path=/; max-age=0"
      window.location.href = "/login"
    }

    // Extrai a mensagem de erro de forma segura
    // FastAPI pode retornar detail como string, array de objetos, ou objeto
    const rawDetail = error.response?.data?.detail
    let message: string
    if (typeof rawDetail === "string") {
      message = rawDetail
    } else if (Array.isArray(rawDetail)) {
      message = rawDetail.map((e: Record<string, unknown>) => e.msg || JSON.stringify(e)).join("; ")
    } else if (rawDetail && typeof rawDetail === "object") {
      message = JSON.stringify(rawDetail)
    } else {
      message = error.message
    }

    // Loga o erro completo no console para debug
    console.error("[API Error]", {
      status: error.response?.status,
      url: error.config?.url,
      rawDetail,
      message,
    })

    return Promise.reject(new Error(message))
  }
)

export default apiClient
