import { useState, useEffect } from 'react'
import { getPortalLogo } from '@/services/community'
import type { PortalLogoConfig } from '@/types/community'
import pb from '@/lib/pocketbase/client'

let cachedLogo: PortalLogoConfig | null = null
const listeners = new Set<(logo: PortalLogoConfig | null) => void>()

export function setCachedPortalLogo(newLogo: PortalLogoConfig | null) {
  cachedLogo = newLogo
  listeners.forEach((listener) => listener(newLogo))
}

export function usePortalLogo(): {
  logo: PortalLogoConfig | null
  loading: boolean
  reload: () => Promise<void>
  saveLogo: (newLogo: PortalLogoConfig) => Promise<void>
} {
  const [logo, setLogo] = useState<PortalLogoConfig | null>(cachedLogo)
  const [loading, setLoading] = useState<boolean>(!cachedLogo)

  const reload = async () => {
    try {
      const res = await getPortalLogo()
      setCachedPortalLogo(res)
      setLogo(res)
    } catch {
      // fallback
    } finally {
      setLoading(false)
    }
  }

  const saveLogo = async (newLogo: PortalLogoConfig) => {
    const { updatePortalLogo } = await import('@/services/community')
    await updatePortalLogo(newLogo)
    setCachedPortalLogo(newLogo)
    setLogo(newLogo)
  }

  useEffect(() => {
    const handler = (l: PortalLogoConfig | null) => setLogo(l)
    listeners.add(handler)

    if (!cachedLogo) {
      reload()
    }

    // Ouve alterações realtime em app_settings se disponível
    let unsub: (() => void) | undefined
    pb.collection('app_settings')
      .subscribe('*', (e) => {
        if (e.record && e.record.key === 'portal_logo_config') {
          try {
            const parsed = e.record.value_text ? JSON.parse(e.record.value_text) : null
            setCachedPortalLogo(parsed)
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
      if (unsub) unsub()
    }
  }, [])

  return { logo, loading, reload, saveLogo }
}
