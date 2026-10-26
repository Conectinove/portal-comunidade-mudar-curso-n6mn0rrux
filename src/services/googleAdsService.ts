/**
 * Serviço de Integração com Google Ads (Google Conversion Tracking via gtag.js).
 * Suporta ID de Conversão (AW-XXXXXXXXX) e Labels de conversão customizáveis por evento:
 * - Compra finalizada no checkout (valor em BRL + id da transação)
 * - Lead capturado nas landing pages de Carreiras (creative_leads)
 * - Cadastro de empresa/parceria (company_registrations)
 * - Cadastro de nova conta no portal (signup)
 *
 * Sem ID configurado no painel, nada é carregado e nenhuma chamada externa é disparada.
 */
import { getPortalConfig } from './portalConfigService'

export interface GoogleAdsConfig {
  ads_conversion_id: string // Ex: AW-123456789 ou 123456789
  enabled: boolean
  labels?: {
    purchase?: string // Ex: AbCdEfGhIjKlMnOpQr
    lead_creative?: string
    company_partner?: string
    user_signup?: string
  }
}

const SCRIPT_TAG_ID = 'google-ads-gtag-script'

class GoogleAdsService {
  private conversionId = ''
  private enabled = false
  private labels: NonNullable<GoogleAdsConfig['labels']> = {}
  private isLoaded = false
  private pendingEvents: Array<() => void> = []

  /**
   * Inicializa o script gtag do Google Ads dinamicamente caso haja ID configurado.
   */
  public async initFromConfig(): Promise<void> {
    try {
      const cfg = await getPortalConfig()
      const adsConfig = (cfg as any).google_ads as GoogleAdsConfig | undefined

      if (!adsConfig || !adsConfig.ads_conversion_id || adsConfig.enabled === false) {
        this.cleanup()
        return
      }

      const rawId = adsConfig.ads_conversion_id.trim()
      const normalizedId = rawId.startsWith('AW-') ? rawId : `AW-${rawId}`

      this.conversionId = normalizedId
      this.enabled = true
      this.labels = adsConfig.labels || {}

      this.injectScript(normalizedId)
    } catch (err) {
      console.debug('[googleAdsService] Configuração do Ads não carregada:', err)
    }
  }

  /**
   * Remove tags anteriores e desabilita
   */
  public cleanup(): void {
    this.conversionId = ''
    this.enabled = false
    this.isLoaded = false
    if (typeof document !== 'undefined') {
      const script = document.getElementById(SCRIPT_TAG_ID)
      if (script) script.remove()
    }
  }

  /**
   * Injeta o script gtag.js se ainda não existir
   */
  private injectScript(adsId: string): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return

    const existing = document.getElementById(SCRIPT_TAG_ID)
    if (existing && existing.getAttribute('data-ads-id') === adsId) {
      this.isLoaded = true
      this.flushPending()
      return
    }

    if (existing) existing.remove()

    const win = window as any
    win.dataLayer = win.dataLayer || []
    if (typeof win.gtag !== 'function') {
      win.gtag = function (...args: any[]) {
        win.dataLayer.push(args)
      }
    }

    win.gtag('js', new Date())
    win.gtag('config', adsId)

    const script = document.createElement('script')
    script.id = SCRIPT_TAG_ID
    script.async = true
    script.setAttribute('data-ads-id', adsId)
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(adsId)}`
    script.onload = () => {
      this.isLoaded = true
      this.flushPending()
    }
    script.onerror = () => {
      console.warn('[googleAdsService] Falha ao carregar script do Google Ads.')
    }

    document.head.appendChild(script)
  }

  private flushPending(): void {
    while (this.pendingEvents.length > 0) {
      const fn = this.pendingEvents.shift()
      try {
        fn?.()
      } catch (e) {
        console.debug('[googleAdsService] Erro ao executar evento pendente:', e)
      }
    }
  }

  /**
   * Envio base de conversão para o Google Ads
   */
  private sendConversion(
    labelKey: keyof NonNullable<GoogleAdsConfig['labels']>,
    params: Record<string, any> = {},
  ): void {
    if (!this.enabled || !this.conversionId) {
      return // Sem ID configurado, nada carrega e nenhum erro gerado
    }

    const run = () => {
      const win = window as any
      if (typeof win.gtag !== 'function') return

      const label = this.labels[labelKey]?.trim() || ''
      const sendTo = label ? `${this.conversionId}/${label}` : this.conversionId

      // Anonimização mandatória: SEM PII
      const sanitized = { ...params }
      delete sanitized.email
      delete sanitized.user_email
      delete sanitized.name
      delete sanitized.user_name
      delete sanitized.phone
      delete sanitized.whatsapp

      win.gtag('event', 'conversion', {
        send_to: sendTo,
        ...sanitized,
      })
    }

    if (this.isLoaded) {
      run()
    } else {
      this.pendingEvents.push(run)
    }
  }

  // =========================================================================
  // EVENTOS DE CONVERSÃO REAIS DO GOOGLE ADS
  // =========================================================================

  /**
   * 1. Compra Concluída no Checkout (com valor em BRL e ID da transação)
   * Suporta tanto chamada com objeto { transactionId, value, currency? }
   * quanto a sobrecarga posicional (value: number, transactionId?: string, currency?: string).
   */
  public trackPurchaseConversion(
    paramsOrValue:
      | {
          transactionId: string
          value: number
          currency?: string
        }
      | number,
    maybeTxId?: string,
    maybeCurrency?: string,
  ): void {
    let transactionId = ''
    let value = 0
    let currency = 'BRL'

    if (typeof paramsOrValue === 'number') {
      value = paramsOrValue
      transactionId = maybeTxId || ''
      currency = maybeCurrency || 'BRL'
    } else if (paramsOrValue && typeof paramsOrValue === 'object') {
      value = Number(paramsOrValue.value) || 0
      transactionId = paramsOrValue.transactionId || ''
      currency = paramsOrValue.currency || 'BRL'
    }

    this.sendConversion('purchase', {
      transaction_id: transactionId,
      value,
      currency,
    })
  }

  /**
   * Retorna o status de configuração do Google Ads diretamente da memória
   * ou checando se há ID AW- configurado.
   */
  public getStatus(): { isConfigured: boolean; enabled: boolean; conversionId: string } {
    return {
      isConfigured: Boolean(this.conversionId && this.conversionId.length > 0),
      enabled: this.enabled,
      conversionId: this.conversionId,
    }
  }

  /**
   * Checagem assíncrona garantindo leitura da configuração atual do portal
   */
  public async checkConfigStatus(): Promise<{
    isConfigured: boolean
    enabled: boolean
    hasPurchaseLabel: boolean
    hasLeadLabel: boolean
    conversionIdMasked: string
  }> {
    try {
      const cfg = await getPortalConfig()
      const ads = (cfg as any).google_ads as GoogleAdsConfig | undefined
      const id = ads?.ads_conversion_id?.trim() || this.conversionId
      const isConfigured = Boolean(id && (id.startsWith('AW-') || id.length >= 6))
      const enabled = Boolean(ads ? ads.enabled : this.enabled)

      let conversionIdMasked = ''
      if (isConfigured && id) {
        const clean = id.startsWith('AW-') ? id : `AW-${id}`
        conversionIdMasked = `${clean.slice(0, 5)}•••${clean.slice(-2)}`
      }

      return {
        isConfigured,
        enabled,
        hasPurchaseLabel: Boolean(ads?.labels?.purchase?.trim()),
        hasLeadLabel: Boolean(ads?.labels?.lead_creative?.trim()),
        conversionIdMasked,
      }
    } catch {
      return {
        isConfigured: Boolean(this.conversionId),
        enabled: this.enabled,
        hasPurchaseLabel: Boolean(this.labels?.purchase),
        hasLeadLabel: Boolean(this.labels?.lead_creative),
        conversionIdMasked: this.conversionId ? 'AW-•••' : '',
      }
    }
  }

  /**
   * 2. Lead Capturado na Landing de Carreiras (creative_leads)
   */
  public trackCreativeLeadConversion(leadId?: string, careerTrack?: string): void {
    this.sendConversion('lead_creative', {
      lead_type: 'creative_lead',
      track: careerTrack || 'geral',
      lead_id: leadId || undefined,
    })
  }

  /**
   * 3. Cadastro de Empresa ou Parceria B2B (company_registrations)
   */
  public trackCompanyRegistrationConversion(companyName?: string): void {
    this.sendConversion('company_partner', {
      lead_type: 'company_b2b',
      interest: 'partnership',
    })
  }

  /**
   * 4. Cadastro de nova conta no portal (signup)
   */
  public trackAccountRegistrationConversion(): void {
    this.sendConversion('user_signup', {
      method: 'portal_signup',
    })
  }
}

export const googleAdsService = new GoogleAdsService()
export default googleAdsService
