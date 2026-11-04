/**
 * multiPlatformAdsService.ts
 *
 * Motor unificado de rastreamento de anúncios multi-plataforma:
 * - Google Ads (gtag.js)
 * - Facebook / Meta Pixel (fbq.js + CAPI)
 * - TikTok Ads Pixel (ttq.js)
 * - LinkedIn Ads Insight Tag (lintrk.js)
 *
 * Princípios de resiliência:
 * - Tolerância total a IDs vazios / não configurados (no-op silencioso)
 * - Disparo coordenado em eventos principais: page_view, purchase / matrícula, certificate_issued, lead
 * - Scripts injetados apenas quando os IDs válidos estiverem configurados
 */
import pb from '@/lib/pocketbase/client'
import { googleAdsService } from './googleAdsService'
import { facebookAdsService } from './facebookAdsService'

export interface MultiPlatformAdConfig {
  google_ads_conversion_id: string
  facebook_pixel_id: string
  tiktok_pixel_id: string
  linkedin_partner_id: string
  tiktok_conversion_token?: string
  linkedin_conversion_id?: string
  enabled: boolean
}

export const DEFAULT_MULTI_PLATFORM_CONFIG: MultiPlatformAdConfig = {
  google_ads_conversion_id: '',
  facebook_pixel_id: '',
  tiktok_pixel_id: '',
  linkedin_partner_id: '',
  enabled: true,
}

const SETTING_KEY = 'multi_platform_ads_config'

class MultiPlatformAdsService {
  private configCache: MultiPlatformAdConfig | null = null

  /**
   * Obtém a configuração de todas as plataformas salvas no PocketBase (ou app_settings / localStorage)
   */
  public async getConfig(): Promise<MultiPlatformAdConfig> {
    if (this.configCache) return this.configCache

    try {
      const record = await pb
        .collection('app_settings')
        .getFirstListItem(`key = '${SETTING_KEY}'`, { requestKey: null })
        .catch(() => null)

      if (record?.value_text) {
        const parsed = JSON.parse(record.value_text)
        this.configCache = {
          ...DEFAULT_MULTI_PLATFORM_CONFIG,
          ...parsed,
        }
        return this.configCache!
      }
    } catch {
      // fallback abaixo
    }

    // Fallback: verificar se há tiktok_pixel_id em marketing_seo_tracking_config
    try {
      const seoRec = await pb
        .collection('app_settings')
        .getFirstListItem(`key = 'marketing_seo_tracking_config'`, { requestKey: null })
        .catch(() => null)

      if (seoRec?.value_text) {
        const seoData = JSON.parse(seoRec.value_text)
        this.configCache = {
          google_ads_conversion_id: seoData.google_ads_conversion_id || '',
          facebook_pixel_id: seoData.meta_pixel_id || seoData.facebook_pixel_id || '',
          tiktok_pixel_id: seoData.tiktok_pixel_id || '',
          linkedin_partner_id: seoData.linkedin_partner_id || '',
          enabled: true,
        }
        return this.configCache!
      }
    } catch {
      // fallback
    }

    this.configCache = { ...DEFAULT_MULTI_PLATFORM_CONFIG }
    return this.configCache!
  }

  /**
   * Salva as configurações de todas as plataformas no PocketBase
   */
  public async saveConfig(
    partial: Partial<MultiPlatformAdConfig>,
  ): Promise<{ success: boolean; config: MultiPlatformAdConfig }> {
    const current = await this.getConfig()
    const merged: MultiPlatformAdConfig = {
      ...current,
      ...partial,
    }

    try {
      const existing = await pb
        .collection('app_settings')
        .getFirstListItem(`key = '${SETTING_KEY}'`, { requestKey: null })
        .catch(() => null)

      const payload = {
        key: SETTING_KEY,
        value_text: JSON.stringify(merged),
        description:
          'Configuração Unificada de Plataformas de Anúncios (Google, Meta, TikTok, LinkedIn)',
        value_bool: merged.enabled,
      }

      if (existing) {
        await pb.collection('app_settings').update(existing.id, payload)
      } else {
        await pb.collection('app_settings').create(payload)
      }

      this.configCache = merged

      // Notifica listeners no browser para reinicializar scripts
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ad_platforms_config_updated', { detail: merged }))
      }

      return { success: true, config: merged }
    } catch (err) {
      console.warn('[MultiPlatformAdsService] Erro ao salvar configuração:', err)
      this.configCache = merged
      return { success: false, config: merged }
    }
  }

  /**
   * Injeta os scripts de TikTok Ads e LinkedIn Ads dinamicamente quando IDs configurados
   */
  public async initClientScripts(): Promise<void> {
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    const config = await this.getConfig()
    const win = window as any

    // 1. TikTok Pixel
    const ttId = config.tiktok_pixel_id?.trim()
    const TT_SCRIPT_ID = 'tiktok-pixel-script'
    const existingTt = document.getElementById(TT_SCRIPT_ID)

    if (ttId && ttId.length >= 5) {
      if (!existingTt) {
        try {
          win.TiktokAnalyticsObject = 'ttq'
          const ttq: any = (win.ttq = win.ttq || [])
          ttq.methods = [
            'page',
            'track',
            'identify',
            'instances',
            'debug',
            'on',
            'off',
            'once',
            'ready',
            'alias',
            'group',
            'enableCookie',
            'disableCookie',
          ]
          ttq.setAndDefer = function (t: any, e: any) {
            t[e] = function () {
              t.push([e].concat(Array.prototype.slice.call(arguments, 0)))
            }
          }
          for (let i = 0; i < ttq.methods.length; i++) {
            ttq.setAndDefer(ttq, ttq.methods[i])
          }
          ttq.instance = function (t: any) {
            const e = ttq._i[t] || []
            for (let n = 0; n < ttq.methods.length; n++) {
              ttq.setAndDefer(e, ttq.methods[n])
            }
            return e
          }
          ttq.load = function (e: any, n: any) {
            const i = 'https://analytics.tiktok.com/i18n/pixel/events.js'
            ttq._i = ttq._i || {}
            ttq._i[e] = []
            ttq._i[e]._u = i
            ttq._t = ttq._t || {}
            ttq._t[e] = +new Date()
            ttq._o = ttq._o || {}
            ttq._o[e] = n || {}
            const o = document.createElement('script')
            o.type = 'text/javascript'
            o.async = true
            o.src = i + '?sdkid=' + e + '&lib=ttq'
            o.id = TT_SCRIPT_ID
            const a = document.getElementsByTagName('script')[0]
            a?.parentNode?.insertBefore(o, a)
          }

          ttq.load(ttId)
          ttq.page()
        } catch (e) {
          console.warn('[MultiPlatformAds] Falha ao inicializar TikTok Pixel:', e)
        }
      }
    } else if (existingTt) {
      existingTt.remove()
    }

    // 2. LinkedIn Insight Tag (Partner ID)
    const liId = config.linkedin_partner_id?.trim()
    const LI_SCRIPT_ID = 'linkedin-insight-script'
    const existingLi = document.getElementById(LI_SCRIPT_ID)

    if (liId && liId.length >= 4) {
      if (!existingLi) {
        try {
          win._linkedin_partner_id = liId
          win._linkedin_data_partner_ids = win._linkedin_data_partner_ids || []
          if (!win._linkedin_data_partner_ids.includes(liId)) {
            win._linkedin_data_partner_ids.push(liId)
          }

          const s = document.createElement('script')
          s.type = 'text/javascript'
          s.async = true
          s.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js'
          s.id = LI_SCRIPT_ID
          const head = document.getElementsByTagName('head')[0]
          head?.appendChild(s)
        } catch (e) {
          console.warn('[MultiPlatformAds] Falha ao inicializar LinkedIn Insight Tag:', e)
        }
      }
    } else if (existingLi) {
      existingLi.remove()
    }
  }

  /**
   * Dispara PageView em todas as plataformas ativas
   */
  public async trackPageView(url?: string): Promise<void> {
    if (typeof window === 'undefined') return
    const win = window as any

    // Meta Pixel
    try {
      if (typeof win.fbq === 'function') {
        win.fbq('track', 'PageView')
      }
    } catch {
      /* ignore */
    }

    // TikTok
    try {
      if (win.ttq && typeof win.ttq.page === 'function') {
        win.ttq.page()
      }
    } catch {
      /* ignore */
    }

    // LinkedIn
    try {
      if (typeof win.lintrk === 'function') {
        win.lintrk('track', { conversion_id: 0 })
      }
    } catch {
      /* ignore */
    }
  }

  /**
   * Dispara evento de Conversão / Matrícula / Purchase em todas as plataformas configuradas
   */
  public async trackPurchase(params: {
    transactionId: string
    value: number
    currency?: string
    productTitle: string
    paymentMethod?: string
  }): Promise<{ dispatched: string[] }> {
    const dispatched: string[] = []
    const win = typeof window !== 'undefined' ? (window as any) : null

    // 1. Google Ads
    try {
      googleAdsService.trackPurchaseConversion({
        transactionId: params.transactionId,
        value: params.value,
        currency: params.currency || 'BRL',
      })
      dispatched.push('Google Ads')
    } catch {
      /* ignore */
    }

    // 2. Facebook / Meta Ads
    try {
      void facebookAdsService.trackPurchase({
        value: params.value,
        currency: params.currency || 'BRL',
        orderId: params.transactionId,
        contentName: params.productTitle,
      })
      dispatched.push('Facebook Ads')
    } catch {
      /* ignore */
    }

    // 3. TikTok Ads (CompletePayment)
    try {
      if (win && win.ttq && typeof win.ttq.track === 'function') {
        win.ttq.track('CompletePayment', {
          content_type: 'product',
          content_name: params.productTitle,
          value: params.value,
          currency: params.currency || 'BRL',
          order_id: params.transactionId,
        })
        dispatched.push('TikTok Ads')
      }
    } catch {
      /* ignore */
    }

    // 4. LinkedIn Ads (Conversion)
    try {
      const cfg = await this.getConfig()
      if (win && typeof win.lintrk === 'function') {
        const convId = cfg.linkedin_conversion_id ? Number(cfg.linkedin_conversion_id) : undefined
        if (convId) {
          win.lintrk('track', { conversion_id: convId })
          dispatched.push('LinkedIn Ads')
        }
      }
    } catch {
      /* ignore */
    }

    return { dispatched }
  }

  /**
   * Dispara evento de Certificado Emitido em todas as plataformas configuradas
   */
  public async trackCertificateIssued(params: {
    courseTitle: string
    certificateCode: string
    studentName?: string
  }): Promise<{ dispatched: string[] }> {
    const dispatched: string[] = []
    const win = typeof window !== 'undefined' ? (window as any) : null

    // 1. Google Ads
    try {
      googleAdsService.trackCertificateIssuedConversion({
        courseTitle: params.courseTitle,
        certificateCode: params.certificateCode,
      })
      dispatched.push('Google Ads')
    } catch {
      /* ignore */
    }

    // 2. Facebook Pixel (Custom Event CertificateIssued)
    try {
      if (win && typeof win.fbq === 'function') {
        win.fbq('trackCustom', 'CertificateIssued', {
          content_name: params.courseTitle,
          certificate_code: params.certificateCode,
        })
        dispatched.push('Facebook Ads')
      }
    } catch {
      /* ignore */
    }

    // 3. TikTok Ads (Achievement / CompleteRegistration)
    try {
      if (win && win.ttq && typeof win.ttq.track === 'function') {
        win.ttq.track('CompleteRegistration', {
          content_name: `Certificado: ${params.courseTitle}`,
          certificate_code: params.certificateCode,
        })
        dispatched.push('TikTok Ads')
      }
    } catch {
      /* ignore */
    }

    // 4. LinkedIn Ads (Lead / Conversion)
    try {
      if (win && typeof win.lintrk === 'function') {
        win.lintrk('track', { conversion_id: 1 })
        dispatched.push('LinkedIn Ads')
      }
    } catch {
      /* ignore */
    }

    return { dispatched }
  }

  /**
   * Dispara Lead gerado
   */
  public async trackLead(params: {
    source: string
    title?: string
    value?: number
  }): Promise<void> {
    const win = typeof window !== 'undefined' ? (window as any) : null

    // Google Ads
    try {
      googleAdsService.trackLeadConversion({
        source: params.source,
        value: params.value,
      })
    } catch {
      /* ignore */
    }

    // Facebook
    try {
      void facebookAdsService.trackEvent('Lead', {
        content_name: params.title || params.source,
        value: params.value || 0,
      })
    } catch {
      /* ignore */
    }

    // TikTok
    try {
      if (win?.ttq && typeof win.ttq.track === 'function') {
        win.ttq.track('SubmitForm', {
          content_name: params.title || params.source,
        })
      }
    } catch {
      /* ignore */
    }
  }
}

export const multiPlatformAdsService = new MultiPlatformAdsService()
export default multiPlatformAdsService
