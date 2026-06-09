import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { decksApi, type DeckCreate, type DeckResponse } from "@/lib/api/decks"

export const deckKeys = {
  all: ["decks"] as const,
  lists: () => [...deckKeys.all, "list"] as const,
  detail: (id: string) => [...deckKeys.all, "detail", id] as const,
  due: (id: string) => [...deckKeys.all, "due", id] as const,
  cards: (id: string) => [...deckKeys.all, "cards", id] as const,
}

export function useDecks() {
  return useQuery({
    queryKey: deckKeys.lists(),
    queryFn: decksApi.list,
    staleTime: 1000 * 60 * 2,
  })
}

export function useDeck(id: string) {
  return useQuery({
    queryKey: deckKeys.detail(id),
    queryFn: () => decksApi.getById(id),
    enabled: !!id,
  })
}

export function useDueCards(deckId: string) {
  return useQuery({
    queryKey: deckKeys.due(deckId),
    queryFn: () => decksApi.getDueCards(deckId),
    enabled: !!deckId,
    staleTime: 0, // sempre fresco — depende do horário
  })
}

export function useDeckCards(deckId: string) {
  return useQuery({
    queryKey: deckKeys.cards(deckId),
    queryFn: () => decksApi.getCards(deckId),
    enabled: !!deckId,
  })
}

export function useCreateDeck() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: decksApi.create,
    onSuccess: (newDeck) => {
      // Adiciona no cache sem refetch — UI atualiza instantaneamente
      queryClient.setQueryData<DeckResponse[]>(deckKeys.lists(), (old = []) => [newDeck, ...old])
    },
  })
}

export function useDeleteDeck() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: decksApi.delete,
    onSuccess: (_, id) => {
      queryClient.setQueryData<DeckResponse[]>(deckKeys.lists(), (old = []) =>
        old.filter((d) => d.id !== id)
      )
    },
  })
}
