import { ComponentType, lazy, LazyExoticComponent } from 'react'

const RELOAD_STORAGE_KEY = 'mudarcurso_chunk_reload_key'

/**
 * Utilitário para lazy import com tolerância a falhas de download de chunks desatualizados/obsoletos.
 * Quando um novo deploy ocorre, hashes de chunks dinâmicos mudam (ex: QuizCarreira-D1KlB7d_.js deixa de existir).
 * Usuários com o app já aberto recebem TypeError: "Failed to fetch dynamically imported module".
 * Este wrapper intercepta o erro, verifica se já houve retry na sessão/URL recente e força um reload limpo
 * para obter o novo index.html com os hashes atualizados.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory()
    } catch (error: any) {
      const isDynamicImportError =
        error?.message?.includes?.('Failed to fetch dynamically imported module') ||
        error?.message?.includes?.('Importing a module script failed') ||
        error?.message?.includes?.('error loading dynamically imported module') ||
        error?.name === 'TypeError'

      if (typeof window !== 'undefined' && isDynamicImportError) {
        const currentPath = window.location.pathname + window.location.search
        const lastReload = sessionStorage.getItem(RELOAD_STORAGE_KEY)

        if (lastReload !== currentPath) {
          sessionStorage.setItem(RELOAD_STORAGE_KEY, currentPath)
          console.warn(
            '[lazyWithRetry] Falha ao carregar chunk dinâmico (possível novo deploy). Recarregando página para buscar assets atualizados...',
            error,
          )
          window.location.reload()
          // Retornar promessa que nunca resolve enquanto a página recarrega
          return new Promise<{ default: T }>(() => {})
        }
      }

      // Se já tentou reload nesta rota ou não é erro de import, limpa a chave e lança o erro
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(RELOAD_STORAGE_KEY)
      }
      throw error
    }
  })
}
