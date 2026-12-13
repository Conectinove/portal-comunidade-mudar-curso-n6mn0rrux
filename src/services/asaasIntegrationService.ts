/**
 * Serviço frontend para gerenciamento da integração com o Asaas e status do webhook
 */
import pb from '@/lib/pocketbase/client'

export interface AsaasFunnelSettings {
  enablePix: boolean
  enableBoleto: boolean
  enableCard: boolean
  authorCommissionPercent: number
  notifyEmailOnConfirm?: boolean
  autoEnrollmentOnPayment?: boolean
}

export interface AsaasIntegrationStatus {
  configured: boolean
  webhook_token_configured: boolean
  masked_key: string | null
  settings: AsaasFunnelSettings
}

export interface AsaasTestCheckoutResult {
  success: boolean
  configured: boolean
  valid?: boolean
  error_code?: string
  message: string
  instruction?: string
  environment?: string
  status_code?: number
  latency_ms?: number
  total_remote_payments?: number
  key_origin?: string
  charge_test?: {
    status: string
    deleted_cleanly: boolean
  }
}

export interface AsaasPixRealResult {
  success: boolean
  configured: boolean
  environment?: string
  asaas_payment_id?: string
  amount?: number
  invoice_url?: string
  pix_qrcode_image?: string
  pix_copypaste?: string
  message?: string
  error?: string
  logs?: string[]
}

export const asaasIntegrationService = {
  /**
   * Consulta o status real da chave Asaas e configurações salvas no Skip Cloud
   */
  async getStatus(): Promise<AsaasIntegrationStatus> {
    try {
      const baseUrl = pb.baseUrl || window.location.origin
      const response = await fetch(`${baseUrl}/backend/v1/asaas/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(pb.authStore.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
        },
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const data = await response.json()
      return {
        configured: Boolean(data.configured),
        webhook_token_configured: Boolean(data.webhook_token_configured),
        masked_key: data.masked_key || null,
        settings: {
          enablePix: data.settings?.enablePix !== false,
          enableBoleto: data.settings?.enableBoleto !== false,
          enableCard: data.settings?.enableCard !== false,
          authorCommissionPercent: Number(data.settings?.authorCommissionPercent) || 10,
          notifyEmailOnConfirm: data.settings?.notifyEmailOnConfirm !== false,
          autoEnrollmentOnPayment: data.settings?.autoEnrollmentOnPayment !== false,
        },
      }
    } catch (err) {
      console.warn('[asaasIntegrationService] Falha ao verificar status do Asaas:', err)
      return {
        configured: false,
        webhook_token_configured: false,
        masked_key: null,
        settings: {
          enablePix: true,
          enableBoleto: true,
          enableCard: true,
          authorCommissionPercent: 10,
          notifyEmailOnConfirm: true,
          autoEnrollmentOnPayment: true,
        },
      }
    }
  },

  /**
   * Executa teste real do checkout Asaas via endpoint server-side /backend/v1/asaas/test-checkout
   */
  async testRealCheckout(): Promise<AsaasTestCheckoutResult> {
    try {
      const baseUrl = pb.baseUrl || window.location.origin
      const response = await fetch(`${baseUrl}/backend/v1/asaas/test-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(pb.authStore.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
        },
      })

      if (!response.ok) {
        return {
          success: false,
          configured: false,
          error_code: `HTTP_${response.status}`,
          message: `Falha na requisição ao backend (HTTP ${response.status}).`,
        }
      }

      const data = await response.json()
      return data
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro de conexão'
      return {
        success: false,
        configured: false,
        error_code: 'CLIENT_NETWORK_ERROR',
        message: `Não foi possível contactar o servidor: ${msg}`,
      }
    }
  },

  /**
   * Teste REAL de pagamento Pix: cria cobrança PERSISTIDA de R$ 1,00 no Asaas
   * (hook asaas_pix_real.js) e retorna QR Code + link pagável. Nada é excluído.
   */
  async testPixReal(): Promise<AsaasPixRealResult> {
    try {
      const baseUrl = pb.baseUrl || window.location.origin
      const response = await fetch(`${baseUrl}/backend/v1/asaas/pix-test`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(pb.authStore.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
        },
      })

      const data = (await response.json().catch(() => null)) as AsaasPixRealResult | null
      if (data) return data
      return {
        success: false,
        configured: false,
        error: `HTTP_${response.status}`,
        message: `Falha na requisição ao backend (HTTP ${response.status}).`,
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro de conexão'
      return {
        success: false,
        configured: false,
        error: 'CLIENT_NETWORK_ERROR',
        message: `Não foi possível contactar o servidor: ${msg}`,
      }
    }
  },

  /**
   * Salva configurações de pagamentos/comissão
   */
  async saveSettings(settings: AsaasFunnelSettings): Promise<boolean> {
    try {
      const baseUrl = pb.baseUrl || window.location.origin
      const response = await fetch(`${baseUrl}/backend/v1/asaas/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(pb.authStore.token ? { Authorization: `Bearer ${pb.authStore.token}` } : {}),
        },
        body: JSON.stringify(settings),
      })
      return response.ok
    } catch (err) {
      console.error('[asaasIntegrationService] Erro ao salvar configurações:', err)
      return false
    }
  },

  /**
   * Retorna a URL pública completa do webhook para ser colada no Asaas
   */
  getWebhookUrl(): string {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com.br'
    const baseUrl = pb.baseUrl || origin
    return `${baseUrl}/backend/v1/asaas/webhook`
  },
}
