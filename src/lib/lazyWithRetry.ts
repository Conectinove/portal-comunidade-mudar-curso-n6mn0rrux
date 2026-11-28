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
      const mod = await factory()
      // Carregamento OK: limpa a marca de reload para que uma falha futura
      // (ex.: próximo deploy) possa recuperar novamente nesta mesma URL.
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(RELOAD_STORAGE_KEY)
      }
      return mod
    } catch (error: any) {
      const msg = typeof error?.message === 'string' ? error.message : ''
      const isDynamicImportError =
        msg.includes('Failed to fetch dynamically imported module') ||
        msg.includes('Importing a module script failed') ||
        msg.includes('error loading dynamically imported module') ||
        msg.includes('dynamically imported module') ||
        msg.includes('Failed to fetch') ||
        msg.includes('Loading CSS chunk') ||
        msg.includes('Loading chunk') ||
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
