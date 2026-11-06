import { useEffect } from 'react'
import { isTargetWaLink, trackWaLinkClick } from '@/services/waLinkTrackerService'

/**
 * Componente que intercepta globalmente qualquer clique em links direcionados
 * ao WhatsApp oficial https://wa.me/556984129320.
 *
 * Registra o evento na coleção wa_link_clicks antes da navegação.
 * Qualquer falha na gravação NUNCA impede ou atrasa a navegação do usuário.
 */
export function WaLinkClickInterceptor() {
  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      try {
        const target = e.target as HTMLElement | null
        if (!target) return

        // Procura a tag <a> mais próxima
        const anchor = target.closest('a') as HTMLAnchorElement | null
        if (!anchor) return

        const href = anchor.href || anchor.getAttribute('href') || ''
        if (!href) return

        if (isTargetWaLink(href)) {
          // Dispara rastreamento assíncrono sem travar a navegação
          trackWaLinkClick(href, window.location.pathname + window.location.search).catch((err) => {
            console.warn('[WaLinkInterceptor] Erro não bloqueante ao registrar clique:', err)
          })
        }
      } catch (err) {
        console.warn('[WaLinkInterceptor] Erro no handler de clique:', err)
      }
    }

    document.addEventListener('click', handleDocumentClick, { capture: true, passive: true })
    return () => {
      document.removeEventListener('click', handleDocumentClick, { capture: true })
    }
  }, [])

  return null
}
