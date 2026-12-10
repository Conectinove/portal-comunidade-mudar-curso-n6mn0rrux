import pb from '@/lib/pocketbase/client'

export interface PremiumSubscriptionResponse {
  success: boolean
  already_premium?: boolean
  is_configured?: boolean
  invalid_coupon?: boolean
  subscription_id?: string
  asaas_customer_id?: string
  invoice_url?: string
  value?: number
  original_value?: number
  coupon_applied?: {
    id: string
    code: string
    discount_type: 'percentage' | 'fixed'
    discount_value: number
    discount_amount: number
  }
  discount_amount?: number
  cycle?: string
  message: string
}

export interface CouponValidationResponse {
  valid: boolean
  code?: string
  discount_type?: 'percentage' | 'fixed'
  discount_value?: number
  discount_amount?: number
  final_value?: number
  message: string
}

export interface PremiumCancelResponse {
  success: boolean
  subscription_id?: string
  asaas_cancelled?: boolean
  role?: string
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
  coupon?: string
}): Promise<PremiumSubscriptionResponse> {
  return pb.send<PremiumSubscriptionResponse>('/backend/v1/asaas/premium-subscription', {
    method: 'POST',
    body: payload,
  })
}

/** Valida um cupom de desconto sobre um valor base (rota /backend/v1/coupons/validate). */
export async function validateCoupon(
  code: string,
  value: number,
): Promise<CouponValidationResponse> {
  return pb.send<CouponValidationResponse>(
    '/backend/v1/coupons/validate?code=' +
      encodeURIComponent(code.trim()) +
      '&value=' +
      encodeURIComponent(String(value)),
    { method: 'GET' },
  )
}

/** Cancela a assinatura Premium no Asaas e rebaixa o usuário para 'estudante'. */
export async function cancelPremiumSubscription(payload: {
  subscription_id?: string
  user_id?: string
}): Promise<PremiumCancelResponse> {
  return pb.send<PremiumCancelResponse>('/backend/v1/asaas/premium-cancel', {
    method: 'POST',
    body: payload,
  })
}
