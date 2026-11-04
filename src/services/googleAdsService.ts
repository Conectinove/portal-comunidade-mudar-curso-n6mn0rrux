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

export interface GoogleAdsLabelsConfig {
  purchase?: string // Ex: AbCdEfGhIjKlMnOpQr (compra finalizada)
  lead_creative?: string // lead da landing de carreiras
  company_partner?: string // cadastro de empresa
  user_signup?: string // cadastro de conta
  certificate_issued?: string // emissão/conclusão de certificado de curso
  course_enrollment?: string // nova matrícula em curso
  lesson_completed?: string // conclusão de aula individual
  course_completed?: string // conclusão total de um curso
  track_challenge_claimed?: string // resgate de desafio ou marco de trilha
  social_share?: string // compartilhamento de post nas redes sociais
}

export interface GoogleAdsConfig {
  ads_conversion_id: string // Ex: AW-123456789 ou 123456789
  enabled: boolean
  labels?: GoogleAdsLabelsConfig
}

/** Fallback dos labels caso o usuário não configure individualmente no painel */
export const DEFAULT_GOOGLE_ADS_LABELS: Record<keyof GoogleAdsLabelsConfig, string> = {
  purchase: 'MC_PURCHASE_BRL',
  lead_creative: 'MC_LEAD_CARREIRAS',
  company_partner: 'MC_COMPANY_B2B',
  user_signup: 'MC_SIGNUP_ACCOUNT',
  certificate_issued: 'MC_CERTIFICATE_ISSUED',
  course_enrollment: 'MC_COURSE_ENROLLMENT',
  lesson_completed: 'MC_LESSON_COMPLETED',
  course_completed: 'MC_COURSE_COMPLETED',
  track_challenge_claimed: 'MC_CHALLENGE_CLAIMED',
  social_share: 'MC_SOCIAL_SHARE',
}

const SCRIPT_TAG_ID = 'google-ads-gtag-script'

class GoogleAdsService {
  private conversionId = ''
  private enabled = false
  private labels: NonNullable<GoogleAdsConfig['labels']> = { ...DEFAULT_GOOGLE_ADS_LABELS }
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
      // Mescla rótulos configurados com fallback fixo
      this.labels = {
        purchase: adsConfig.labels?.purchase?.trim() || DEFAULT_GOOGLE_ADS_LABELS.purchase,
        lead_creative:
          adsConfig.labels?.lead_creative?.trim() || DEFAULT_GOOGLE_ADS_LABELS.lead_creative,
        company_partner:
          adsConfig.labels?.company_partner?.trim() || DEFAULT_GOOGLE_ADS_LABELS.company_partner,
        user_signup: adsConfig.labels?.user_signup?.trim() || DEFAULT_GOOGLE_ADS_LABELS.user_signup,
        certificate_issued:
          adsConfig.labels?.certificate_issued?.trim() ||
          DEFAULT_GOOGLE_ADS_LABELS.certificate_issued,
        course_enrollment:
          adsConfig.labels?.course_enrollment?.trim() ||
          DEFAULT_GOOGLE_ADS_LABELS.course_enrollment,
        lesson_completed:
          adsConfig.labels?.lesson_completed?.trim() || DEFAULT_GOOGLE_ADS_LABELS.lesson_completed,
        course_completed:
          adsConfig.labels?.course_completed?.trim() || DEFAULT_GOOGLE_ADS_LABELS.course_completed,
        track_challenge_claimed:
          adsConfig.labels?.track_challenge_claimed?.trim() ||
          DEFAULT_GOOGLE_ADS_LABELS.track_challenge_claimed,
        social_share:
          adsConfig.labels?.social_share?.trim() || DEFAULT_GOOGLE_ADS_LABELS.social_share,
      }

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
    this.labels = { ...DEFAULT_GOOGLE_ADS_LABELS }
    this.isLoaded = false
    if (typeof document !== 'undefined') {
      const script = document.getElementById(SCRIPT_TAG_ID)
      if (script) script.remove()
    }
  }

  /**
   * Retorna os rótulos atualmente ativos (configurados ou fallback padrão)
   */
  public getActiveLabels(): Record<keyof GoogleAdsLabelsConfig, string> {
    return {
      purchase: this.labels.purchase || DEFAULT_GOOGLE_ADS_LABELS.purchase,
      lead_creative: this.labels.lead_creative || DEFAULT_GOOGLE_ADS_LABELS.lead_creative,
      company_partner: this.labels.company_partner || DEFAULT_GOOGLE_ADS_LABELS.company_partner,
      user_signup: this.labels.user_signup || DEFAULT_GOOGLE_ADS_LABELS.user_signup,
      certificate_issued:
        this.labels.certificate_issued || DEFAULT_GOOGLE_ADS_LABELS.certificate_issued,
      course_enrollment:
        this.labels.course_enrollment || DEFAULT_GOOGLE_ADS_LABELS.course_enrollment,
      lesson_completed: this.labels.lesson_completed || DEFAULT_GOOGLE_ADS_LABELS.lesson_completed,
      course_completed: this.labels.course_completed || DEFAULT_GOOGLE_ADS_LABELS.course_completed,
      track_challenge_claimed:
        this.labels.track_challenge_claimed || DEFAULT_GOOGLE_ADS_LABELS.track_challenge_claimed,
      social_share: this.labels.social_share || DEFAULT_GOOGLE_ADS_LABELS.social_share,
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

      const rawLabel = this.labels[labelKey]?.trim() || DEFAULT_GOOGLE_ADS_LABELS[labelKey] || ''
      const sendTo = rawLabel ? `${this.conversionId}/${rawLabel}` : this.conversionId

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
    labels: Record<keyof GoogleAdsLabelsConfig, string>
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

      const activeLabels: Record<keyof GoogleAdsLabelsConfig, string> = {
        purchase:
          ads?.labels?.purchase?.trim() ||
          this.labels?.purchase ||
          DEFAULT_GOOGLE_ADS_LABELS.purchase,
        lead_creative:
          ads?.labels?.lead_creative?.trim() ||
          this.labels?.lead_creative ||
          DEFAULT_GOOGLE_ADS_LABELS.lead_creative,
        company_partner:
          ads?.labels?.company_partner?.trim() ||
          this.labels?.company_partner ||
          DEFAULT_GOOGLE_ADS_LABELS.company_partner,
        user_signup:
          ads?.labels?.user_signup?.trim() ||
          this.labels?.user_signup ||
          DEFAULT_GOOGLE_ADS_LABELS.user_signup,
        certificate_issued:
          ads?.labels?.certificate_issued?.trim() ||
          this.labels?.certificate_issued ||
          DEFAULT_GOOGLE_ADS_LABELS.certificate_issued,
        course_enrollment:
          ads?.labels?.course_enrollment?.trim() ||
          this.labels?.course_enrollment ||
          DEFAULT_GOOGLE_ADS_LABELS.course_enrollment,
        lesson_completed:
          ads?.labels?.lesson_completed?.trim() ||
          this.labels?.lesson_completed ||
          DEFAULT_GOOGLE_ADS_LABELS.lesson_completed,
        course_completed:
          ads?.labels?.course_completed?.trim() ||
          this.labels?.course_completed ||
          DEFAULT_GOOGLE_ADS_LABELS.course_completed,
        track_challenge_claimed:
          ads?.labels?.track_challenge_claimed?.trim() ||
          this.labels?.track_challenge_claimed ||
          DEFAULT_GOOGLE_ADS_LABELS.track_challenge_claimed,
        social_share:
          ads?.labels?.social_share?.trim() ||
          this.labels?.social_share ||
          DEFAULT_GOOGLE_ADS_LABELS.social_share,
      }

      return {
        isConfigured,
        enabled,
        hasPurchaseLabel: Boolean(activeLabels.purchase),
        hasLeadLabel: Boolean(activeLabels.lead_creative),
        conversionIdMasked,
        labels: activeLabels,
      }
    } catch {
      return {
        isConfigured: Boolean(this.conversionId),
        enabled: this.enabled,
        hasPurchaseLabel: Boolean(this.labels?.purchase),
        hasLeadLabel: Boolean(this.labels?.lead_creative),
        conversionIdMasked: this.conversionId ? 'AW-•••' : '',
        labels: {
          purchase: this.labels?.purchase || DEFAULT_GOOGLE_ADS_LABELS.purchase,
          lead_creative: this.labels?.lead_creative || DEFAULT_GOOGLE_ADS_LABELS.lead_creative,
          company_partner:
            this.labels?.company_partner || DEFAULT_GOOGLE_ADS_LABELS.company_partner,
          user_signup: this.labels?.user_signup || DEFAULT_GOOGLE_ADS_LABELS.user_signup,
          certificate_issued:
            this.labels?.certificate_issued || DEFAULT_GOOGLE_ADS_LABELS.certificate_issued,
          course_enrollment:
            this.labels?.course_enrollment || DEFAULT_GOOGLE_ADS_LABELS.course_enrollment,
          lesson_completed:
            this.labels?.lesson_completed || DEFAULT_GOOGLE_ADS_LABELS.lesson_completed,
          course_completed:
            this.labels?.course_completed || DEFAULT_GOOGLE_ADS_LABELS.course_completed,
          track_challenge_claimed:
            this.labels?.track_challenge_claimed ||
            DEFAULT_GOOGLE_ADS_LABELS.track_challenge_claimed,
          social_share: this.labels?.social_share || DEFAULT_GOOGLE_ADS_LABELS.social_share,
        },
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

  /**
   * 5. Emissão ou Conclusão de Certificado de Curso
   */
  public trackCertificateIssuedConversion(params: {
    courseId?: string
    courseTitle?: string
    certificateCode?: string
    durationHours?: number
  }): void {
    this.sendConversion('certificate_issued', {
      course_id: params.courseId || undefined,
      course_title: params.courseTitle || undefined,
      certificate_code: params.certificateCode || undefined,
      duration_hours: params.durationHours || undefined,
    })
  }

  /**
   * 6. Nova Matrícula em Curso
   */
  public trackCourseEnrollmentConversion(params: {
    courseId?: string
    courseTitle?: string
    price?: number
  }): void {
    this.sendConversion('course_enrollment', {
      course_id: params.courseId || undefined,
      course_title: params.courseTitle || undefined,
      value: params.price || 0,
      currency: 'BRL',
    })
  }

  /**
   * 7. Conclusão de Aula Individual
   */
  public trackLessonCompletedConversion(params: {
    lessonId?: string
    lessonTitle?: string
    courseId?: string
  }): void {
    this.sendConversion('lesson_completed', {
      lesson_id: params.lessonId || undefined,
      lesson_title: params.lessonTitle || undefined,
      course_id: params.courseId || undefined,
    })
  }

  /**
   * 8. Conclusão Completa de Curso
   */
  public trackCourseCompletedConversion(params: { courseId?: string; courseTitle?: string }): void {
    this.sendConversion('course_completed', {
      course_id: params.courseId || undefined,
      course_title: params.courseTitle || undefined,
    })
  }

  /**
   * 9. Resgate de Desafio ou Marco de Trilha
   */
  public trackChallengeClaimedConversion(params: {
    challengeId?: string
    challengeTitle?: string
    xp?: number
    trackId?: string
  }): void {
    this.sendConversion('track_challenge_claimed', {
      challenge_id: params.challengeId || undefined,
      challenge_title: params.challengeTitle || undefined,
      xp: params.xp || 0,
      track_id: params.trackId || undefined,
    })
  }

  /**
   * 10. Compartilhamento de Conteúdo / Post em Redes Sociais (Social Share)
   */
  public trackShareConversion(params: {
    postId?: string
    postTitle?: string
    channel?: string
  }): void {
    this.sendConversion('social_share', {
      post_id: params.postId || undefined,
      content_title: params.postTitle || undefined,
      channel: params.channel || undefined,
    })
  }
}

export const googleAdsService = new GoogleAdsService()
export default googleAdsService
