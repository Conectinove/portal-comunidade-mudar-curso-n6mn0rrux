/**
 * Serviço de Integração com Facebook Ads (Meta Pixel & Conversions API - CAPI).
 * Dispara eventos server-side e sincroniza status no frontend com segurança.
 *
 * O token nunca é exposto ao cliente.
 * 4 Eventos suportados:
 * 1. Purchase (compra finalizada com valor BRL, orderId)
 * 2. Lead (captura de lead em Carreiras / Landing)
 * 3. CompleteRegistration (cadastro de conta de aluno)
 * 4. Lead (cadastro de empresa / B2B)
 */
import pb from '@/lib/pocketbase/client'

export interface MetaAdsStatus {
  configured: boolean
  enabled: boolean
  pixel_id_masked: string
  has_access_token: boolean
  has_test_code: boolean
  test_event_code?: string
}

export interface MetaAdsTestResult {
  success: boolean
  connected: boolean
  pixel_id?: string
  pixel_name?: string
  creation_time?: string
  response_time_ms?: number
  message: string
  error_code?: number
  raw_error?: string
}

class FacebookAdsService {
  private cachedStatus: MetaAdsStatus | null = null
  private statusPromise: Promise<MetaAdsStatus> | null = null

  /**
   * Consulta status público mascarado do Facebook Ads no backend
   */
  public async getStatus(forceRefresh = false): Promise<MetaAdsStatus> {
    if (!forceRefresh && this.cachedStatus) {
      return this.cachedStatus
    }
    if (this.statusPromise && !forceRefresh) {
      return this.statusPromise
    }

    this.statusPromise = (async () => {
      try {
        const res = await pb.send<MetaAdsStatus>('/backend/v1/meta-ads/status', {
          method: 'GET',
          requestKey: null,
        })
        this.cachedStatus = res
        return res
      } catch {
        const fallback: MetaAdsStatus = {
          configured: false,
          enabled: false,
          pixel_id_masked: '',
          has_access_token: false,
          has_test_code: false,
        }
        this.cachedStatus = fallback
        return fallback
      } finally {
        this.statusPromise = null
      }
    })()

    return this.statusPromise
  }

  /**
   * Salva credenciais (Apenas Admin Master)
   */
  public async saveSettings(payload: {
    pixel_id: string
    access_token?: string
    test_event_code?: string
    is_active?: boolean
  }): Promise<{ success: boolean; message?: string }> {
    const res = await pb.send<{ success: boolean; message?: string }>(
      '/backend/v1/meta-ads/settings',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${pb.authStore.token}`,
        },
        body: JSON.stringify(payload),
      },
    )
    await this.getStatus(true)
    return res
  }

  /**
   * Dispara teste na Graph API server-side
   */
  public async testIntegration(): Promise<MetaAdsTestResult> {
    const res = await pb.send<MetaAdsTestResult>('/backend/v1/meta-ads/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${pb.authStore.token}`,
      },
    })
    return res
  }

  /**
   * Disparo genérico server-side via Conversions API
   */
  public async trackEvent(eventName: string, params: Record<string, unknown> = {}): Promise<void> {
    try {
      const status = await this.getStatus()
      if (!status.enabled || !status.configured) {
        return // Se não configurado, nada dispara
      }

      const currentUrl =
        typeof window !== 'undefined' ? window.location.href : 'https://mudarcurso.com.br'

      await pb.send('/backend/v1/meta-ads/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          event_name: eventName,
          event_source_url: currentUrl,
          ...params,
        }),
        requestKey: null,
      })
    } catch {
      // Disparo em background não deve bloquear a UX
    }
  }

  // 1. Compra Concluída (Purchase)
  public trackPurchase(params: {
    value: number
    orderId?: string
    email?: string
    phone?: string
    currency?: string
    contentName?: string
  }): void {
    void this.trackEvent('Purchase', {
      value: params.value,
      currency: params.currency || 'BRL',
      order_id: params.orderId,
      email: params.email,
      phone: params.phone,
      content_name: params.contentName || 'Curso MudarCurso',
    })
  }

  // 2. Lead Capturado (Carreiras / Landing)
  public trackLead(params: {
    leadId?: string
    email?: string
    phone?: string
    track?: string
  }): void {
    void this.trackEvent('Lead', {
      content_name: params.track || 'Lead Carreiras Criativas',
      content_category: 'lead_capture',
      order_id: params.leadId,
      email: params.email,
      phone: params.phone,
    })
  }

  // 3. Cadastro de Empresa / Parceria B2B
  public trackCompanyRegistration(params: {
    companyName?: string
    email?: string
    phone?: string
  }): void {
    void this.trackEvent('Lead', {
      content_name: params.companyName || 'Cadastro Empresa B2B',
      content_category: 'company_registration',
      email: params.email,
      phone: params.phone,
    })
  }

  // 4. Cadastro de Conta de Usuário (CompleteRegistration)
  public trackRegistration(params: { email?: string; phone?: string; method?: string }): void {
    void this.trackEvent('CompleteRegistration', {
      content_name: params.method || 'Portal Aluno Signup',
      email: params.email,
      phone: params.phone,
    })
  }
}

export const facebookAdsService = new FacebookAdsService()
export default facebookAdsService
