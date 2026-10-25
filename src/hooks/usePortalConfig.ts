import { useState, useEffect } from 'react'
import {
  getPortalConfig,
  DEFAULT_PORTAL_CONFIG,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'
import pb from '@/lib/pocketbase/client'

let cachedConfig: PortalGlobalConfig | null = null
const listeners = new Set<(cfg: PortalGlobalConfig) => void>()

export function setCachedPortalConfig(newConfig: PortalGlobalConfig) {
  cachedConfig = newConfig
  listeners.forEach((l) => l(newConfig))
}

export function usePortalConfig(): {
  config: PortalGlobalConfig
  loading: boolean
  reload: () => Promise<void>
} {
  const [config, setConfig] = useState<PortalGlobalConfig>(cachedConfig || DEFAULT_PORTAL_CONFIG)
  const [loading, setLoading] = useState<boolean>(!cachedConfig)

  const reload = async () => {
    try {
      const res = await getPortalConfig()
      setCachedPortalConfig(res)
      setConfig(res)
    } catch {
      // fallback
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const handler = (c: PortalGlobalConfig) => setConfig(c)
    listeners.add(handler)

    if (!cachedConfig) {
      void reload()
    }

    // Escuta evento customizado local
    const onCustomEvent = (e: Event) => {
      const detail = (e as CustomEvent<PortalGlobalConfig>).detail
      if (detail) {
        setConfig(detail)
      }
    }
    window.addEventListener('portalConfigUpdated', onCustomEvent)

    // Ouve alterações realtime em app_settings
    let unsub: (() => void) | undefined
    pb.collection('app_settings')
      .subscribe('*', (e) => {
        if (e.record && e.record.key === 'portal_config') {
          try {
            const parsed = e.record.value_text ? JSON.parse(e.record.value_text) : null
            if (parsed) {
              setCachedPortalConfig(parsed)
              setConfig(parsed)
            }
          } catch {
            /* intentionally ignored */
          }
        }
      })
      .then((u) => {
        unsub = u
      })
      .catch(() => {})

    return () => {
      listeners.delete(handler)
      window.removeEventListener('portalConfigUpdated', onCustomEvent)
      if (unsub) unsub()
    }
  }, [])

  return { config, loading, reload }
}
