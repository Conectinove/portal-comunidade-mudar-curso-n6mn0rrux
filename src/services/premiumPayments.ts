import pb from '@/lib/pocketbase/client'

export interface PremiumSubscriptionResponse {
  success: boolean
  already_premium?: boolean
  is_configured?: boolean
  subscription_id?: string
  asaas_customer_id?: string
  invoice_url?: string
  value?: number
  cycle?: string
  message: string
}

/**
 * Cria a assinatura Premium recorrente (R$ 29,90/mês, ciclo MONTHLY) no Asaas
 * via rota backend /backend/v1/asaas/premium-subscription (rota registrada em
 * pocketbase/hooks/asaas_premium_subscription.js).
 * Usa pb.send() — fetch com path relativo não funciona neste projeto —
 * e passa o body como objeto (o SDK serializa em JSON).
 */
export async function createPremiumSubscription(payload: {
  name?: string
  email?: string
  cpf?: string
  method?: 'pix' | 'cartao'
}): Promise<PremiumSubscriptionResponse> {
  return pb.send<PremiumSubscriptionResponse>('/backend/v1/asaas/premium-subscription', {
    method: 'POST',
    body: payload,
  })
}
