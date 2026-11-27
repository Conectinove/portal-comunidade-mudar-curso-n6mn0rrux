import { useEffect, useState } from 'react'
import {
  getCentralCustomizationConfig,
  getPageCustomization,
  type PageCustomizationEntry,
} from '@/services/centralCustomizationService'

/**
 * Lê a personalização persistida (banner/cor) de uma página-alvo do portal
 * e reage a atualizações disparadas pelo painel da /central.
 */
export function usePageCustomization(pageId: string): PageCustomizationEntry | null {
  const [entry, setEntry] = useState<PageCustomizationEntry | null>(null)

  useEffect(() => {
    let mounted = true
    getCentralCustomizationConfig()
      .then((cfg) => {
        if (mounted) setEntry(getPageCustomization(cfg, pageId))
      })
      .catch(() => {
        /* sem configuração: página fica com o comportamento padrão */
      })

    const handleUpdate = (e: Event) => {
      const cfg = (e as CustomEvent).detail
      if (cfg && mounted) setEntry(getPageCustomization(cfg, pageId))
    }
    window.addEventListener('centralCustomizationUpdated', handleUpdate)

    return () => {
      mounted = false
      window.removeEventListener('centralCustomizationUpdated', handleUpdate)
    }
  }, [pageId])

  return entry
}
