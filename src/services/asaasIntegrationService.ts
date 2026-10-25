/**
 * Serviço frontend para gerenciamento da integração com o Asaas e status do webhook
 */
import pb from '@/lib/pocketbase/client'

export interface AsaasIntegrationStatus {
  configured: boolean
  webhook_token_configured: boolean
  masked_key: string | null
  settings: {
    enablePix: boolean
    enableBoleto: boolean
    enableCard: boolean
    authorCommissionPercent: number
  }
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
        },
      }
    }
  },

  /**
   * Salva configurações de pagamentos/comissão
   */
  async saveSettings(settings: {
    enablePix: boolean
    enableBoleto: boolean
    enableCard: boolean
    authorCommissionPercent: number
  }): Promise<boolean> {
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
