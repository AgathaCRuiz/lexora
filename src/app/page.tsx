import { redirect } from "next/navigation"
import { routes } from "@/config/site"

// Rota raiz redireciona para o dashboard
// Quando auth estiver pronto: redirecionar para /login se não autenticado
export default function RootPage() {
  redirect(routes.dashboard)
}
