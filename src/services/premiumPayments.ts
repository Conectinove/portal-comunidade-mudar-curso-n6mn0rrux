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
  /** Código copia-e-cola do PIX (campo `payload` da resposta pixQrCode do Asaas). */
  pix_qrcode_payload?: string
  /** QR code em base64 (campo `encodedImage` da resposta pixQrCode do Asaas). */
  pix_qrcode_image?: string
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

/**
 * Valida um cupom de desconto sobre um valor base (rota /backend/v1/coupons/validate).
 * A rota é POST (hook coupon_validate.js) e retorna `calculated_discount` —
 * aqui normalizamos para `discount_amount`/`final_value`, que o checkout consome.
 */
export async function validateCoupon(
  code: string,
  value: number,
): Promise<CouponValidationResponse> {
  const res = await pb.send<{
    valid: boolean
    code?: string
    discount_type?: 'percentage' | 'fixed'
    discount_value?: number
    calculated_discount?: number
    message?: string
  }>('/backend/v1/coupons/validate', {
    method: 'POST',
    body: { code: code.trim(), price: value },
  })

  if (!res?.valid) {
    return {
      valid: false,
      message: res?.message || 'Cupom inválido ou expirado.',
    }
  }

  const discountAmount = Math.min(value, Number(res.calculated_discount) || 0)
  return {
    valid: true,
    code: res.code,
    discount_type: res.discount_type,
    discount_value: res.discount_value,
    discount_amount: discountAmount,
    final_value: Math.max(0, value - discountAmount),
    message: 'Cupom válido.',
  }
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
