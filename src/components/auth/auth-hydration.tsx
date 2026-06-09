"use client"

import { useEffect } from "react"
import { useAuthStore } from "@/lib/stores/auth.store"

/**
 * AuthHydration — reidrata o store Zustand persist manualmente no cliente.
 *
 * O estado de autenticação usa o middleware `persist` do Zustand com
 * `skipHydration: true` para evitar race conditions com o SSR do Next.js.
 * Este componente dispara a reidratação assim que o bundle JS é carregado
 * no navegador, garantindo que tokens salvos no localStorage sejam restaurados
 * sem conflitar com o estado inicial do servidor.
 */
export function AuthHydration() {
  useEffect(() => {
    // Dispara a reidratação do store Zustand persist.
    // Se houver tokens no localStorage (ex: login anterior), o estado
    // user + token + isAuthenticated será restaurado automaticamente.
    useAuthStore.persist.rehydrate()
  }, [])

  return null
}
