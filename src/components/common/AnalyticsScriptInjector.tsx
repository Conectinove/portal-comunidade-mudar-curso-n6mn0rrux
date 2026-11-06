import React, { useEffect } from 'react'
import pb from '@/lib/pocketbase/client'
import { getTrackingConfig } from '@/services/marketingSeoService'
import { applyGoogleAnalytics } from '@/services/portalConfigService'
import { googleAdsService } from '@/services/googleAdsService'

/**
 * Injetor dinâmico e global de ferramentas de Telemetria e SEO:
 * - Google Analytics 4 (gtag.js)
 * - Google Ads Conversion Tracking (gtag.js com IDs AW-)
 * - Meta Pixel (fbq via fbevents.js no client + CAPI server-side)
 *
 * Princípios de segurança:
 * - Tolera campos vazios sem erro no console e sem disparar scripts quebrados
 * - Reativo: sincroniza caso as configurações no Admin sejam salvas
 * - Desliga/limpa tags caso os IDs sejam removidos
 */
export const AnalyticsScriptInjector: React.FC = () => {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    let isMounted = true

    async function setupTrackingScripts() {
      try {
        // 1. Busca configurações salvas na coleção app_settings
        const trackingConfig = await getTrackingConfig().catch(() => null)
        if (!isMounted) return

        // -------------------------------------------------------------
        // A) GOOGLE ANALYTICS 4 (GA4)
        // -------------------------------------------------------------
        let gaId = trackingConfig?.ga_measurement_id?.trim()
        if (!gaId || !gaId.startsWith('G-')) {
          // Tenta ler diretamente da chave ga_measurement_id em app_settings
          try {
            const gaRec = await pb
              .collection('app_settings')
              .getFirstListItem('key = "ga_measurement_id"', { requestKey: null })
            if (gaRec?.value_text?.trim()?.startsWith('G-')) {
              gaId = gaRec.value_text.trim()
            }
          } catch {
            /* ignore */
          }
        }

        if (gaId && gaId.startsWith('G-')) {
          applyGoogleAnalytics(gaId, true)
        }

        // -------------------------------------------------------------
        // B) GOOGLE ADS (AW-XXXXXXX)
        // -------------------------------------------------------------
        const gadsId = trackingConfig?.google_ads_conversion_id?.trim()
        if (gadsId && (gadsId.startsWith('AW-') || gadsId.length >= 6)) {
          void googleAdsService.initFromConfig()
        }

        // -------------------------------------------------------------
        // C) META PIXEL (FACEBOOK PIXEL - SCRIPT CLIENT-SIDE)
        // -------------------------------------------------------------
        const metaPixelId = trackingConfig?.facebook_pixel_id?.trim()
        const SCRIPT_FB_ID = 'meta-pixel-script'
        const existingFbScript = document.getElementById(SCRIPT_FB_ID)

        if (metaPixelId && metaPixelId.length >= 6) {
          if (!existingFbScript) {
            const win = window as any
            if (!win.fbq) {
              const fbq: any = function (...args: any[]) {
                if (fbq.callMethod) {
                  fbq.callMethod(...args)
                } else {
                  fbq.queue.push(args)
                }
              }
              win.fbq = fbq
              win._fbq = fbq
              fbq.push = fbq
              fbq.loaded = true
              fbq.version = '2.0'
              fbq.queue = []

              const script = document.createElement('script')
              script.id = SCRIPT_FB_ID
              script.async = true
              script.src = 'https://connect.facebook.net/en_US/fbevents.js'
              document.head.appendChild(script)
            }

            try {
              win.fbq('init', metaPixelId)
              win.fbq('track', 'PageView')
            } catch {
              /* ignore */
            }
          }
        } else {
          // Se o campo estiver vazio, garante limpeza sem erros
          if (existingFbScript) {
            existingFbScript.remove()
          }
        }

        // -------------------------------------------------------------
        // D) TIKTOK, LINKEDIN, PINTEREST & TABOOLA (MULTI-PLATFORM ENGINE)
        // -------------------------------------------------------------
        const { multiPlatformAdsService } = await import('@/services/multiPlatformAdsService')
        // Invalida cache local para forçar nova leitura se as configs mudaram
        ;(multiPlatformAdsService as any).configCache = null
        await multiPlatformAdsService.initClientScripts()
      } catch (err) {
        console.warn('[AnalyticsScriptInjector] Aviso ao configurar scripts de telemetria:', err)
      }
    }

    void setupTrackingScripts()

    // Ouve evento disparado pelo Admin quando salvar novas configurações de SEO ou de anúncios
    const handleSeoUpdated = () => {
      void setupTrackingScripts()
    }

    window.addEventListener('mudarcurso_seo_overrides_updated', handleSeoUpdated)
    window.addEventListener('portalConfigUpdated', handleSeoUpdated)
    window.addEventListener('ad_platforms_config_updated', handleSeoUpdated)

    return () => {
      isMounted = false
      window.removeEventListener('mudarcurso_seo_overrides_updated', handleSeoUpdated)
      window.removeEventListener('portalConfigUpdated', handleSeoUpdated)
      window.removeEventListener('ad_platforms_config_updated', handleSeoUpdated)
    }
  }, [])

  return null
}
