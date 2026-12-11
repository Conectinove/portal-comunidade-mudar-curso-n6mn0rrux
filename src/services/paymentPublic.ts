import pb from '@/lib/pocketbase/client'

/**
 * Serviço público de pagamento — página /obrigado (sem login).
 * Consulta o hook obrigado_payment.js (rota pública GET /backend/v1/payments/public-summary),
 * que lê course_payments por asaas_payment_id OU id interno via query ?ref=.
 * O endpoint responde { found: false } para ref inexistente/vazia — nunca expõe
 * dados de outro pagamento.
 */
export interface PublicPaymentCourse {
  id: string
  title: string
  slug: string
}

export interface PublicPaymentInstructions {
  pix_payload: string
  pix_qrcode_image: string
  bank_slip_code: string
  bank_slip_url: string
  invoice_url: string
}

export interface PublicPaymentSummary {
  id: string
  asaas_payment_id: string
  status: 'pending' | 'confirmed' | 'expired' | 'refunded' | 'cancelled' | string
  amount: number
  method: 'pix' | 'boleto' | 'cartao' | string
  student_name: string
  course: PublicPaymentCourse
  coupon_code: string
  coupon_discount: number
  instructions: PublicPaymentInstructions
}

export interface PublicPaymentResponse {
  found: boolean
  payment?: PublicPaymentSummary
}

export async function getPublicPaymentSummary(ref: string): Promise<PublicPaymentResponse> {
  try {
    return await pb.send<PublicPaymentResponse>('/backend/v1/payments/public-summary', {
      method: 'GET',
      query: { ref },
    })
  } catch {
    // Falha de rede/500: mesma semântica de "não encontrado" — sem dados sensíveis
    return { found: false }
  }
}
