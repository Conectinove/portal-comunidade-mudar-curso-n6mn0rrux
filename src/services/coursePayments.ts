import pb from '@/lib/pocketbase/client'
import type { CourseRecord } from '@/types/community'

export interface CoursePaymentRecord {
  id: string
  user: string
  course: string
  amount: number
  currency?: string
  method: 'pix' | 'cartao' | 'boleto'
  status: 'pending' | 'confirmed' | 'expired' | 'refunded' | 'cancelled'
  asaas_payment_id?: string
  asaas_customer_id?: string
  invoice_url?: string
  bank_slip_url?: string
  bank_slip_code?: string
  pix_qrcode_payload?: string
  pix_qrcode_image?: string
  paid_at?: string
  attempts?: number
  metadata?: Record<string, unknown> | string
  created: string
  updated: string
  expand?: {
    user?: {
      id: string
      name?: string
      email?: string
      avatar?: string
    }
    course?: CourseRecord
  }
}

export interface CourseCheckoutPayload {
  course_id: string
  method: 'pix' | 'cartao' | 'boleto'
  installments?: number
  name?: string
  email?: string
  cpf?: string
  coupon?: string
}

export interface CourseCheckoutResponse {
  success: boolean
  already_enrolled?: boolean
  payment_id?: string
  status?: 'pending' | 'confirmed' | 'expired' | 'refunded' | 'cancelled'
  amount?: number
  currency?: string
  method?: 'pix' | 'cartao' | 'boleto'
  is_configured?: boolean
  asaas_payment_id?: string
  asaas_customer_id?: string
  invoice_url?: string
  bank_slip_url?: string
  bank_slip_code?: string
  pix_qrcode_payload?: string
  pix_qrcode_image?: string
  course_title?: string
  message: string
  enrollment_id?: string
  coupon_applied?: {
    id?: string
    code?: string
    discount_type?: string
    discount_value?: number
    discount_amount?: number
  }
  discount_amount?: number
}

export interface CheckPaymentStatusResponse {
  confirmed: boolean
  status: 'pending' | 'confirmed' | 'expired' | 'refunded' | 'cancelled'
  payment_id: string
  course_id: string
  method?: string
  amount?: number
  paid_at?: string | null
  pix_qrcode_payload?: string | null
  pix_qrcode_image?: string | null
  invoice_url?: string | null
  bank_slip_url?: string | null
  bank_slip_code?: string | null
  message: string
}

const getBackendBase = (): string => {
  return (import.meta.env.VITE_POCKETBASE_URL || '').replace(/\/$/, '')
}

/**
 * Cria ou solicita cobrança de R$ 497,00 no Asaas para o curso especificado
 */
export async function createCourseCheckout(
  payload: CourseCheckoutPayload,
): Promise<CourseCheckoutResponse> {
  const url = `${getBackendBase()}/backend/v1/asaas/checkout-course`
  const token = pb.authStore.token

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}))
    throw new Error(errorBody.message || `Erro ${res.status} ao processar checkout`)
  }

  return (await res.json()) as CourseCheckoutResponse
}

/**
 * Consulta o status atualizado do pagamento junto ao backend / Asaas
 */
export async function checkCoursePaymentStatus(
  paymentId: string,
): Promise<CheckPaymentStatusResponse> {
  const url = `${getBackendBase()}/backend/v1/asaas/check-payment/${encodeURIComponent(paymentId)}`
  const token = pb.authStore.token

  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}))
    throw new Error(errorBody.message || `Erro ${res.status} ao consultar status`)
  }

  return (await res.json()) as CheckPaymentStatusResponse
}

/**
 * Lista os pagamentos de cursos do usuário logado (ou todos para admin)
 */
export async function listUserCoursePayments(userId?: string): Promise<CoursePaymentRecord[]> {
  const uid = userId || pb.authStore.record?.id
  const filter = uid ? `user = "${uid}"` : ''

  return pb.collection('course_payments').getFullList<CoursePaymentRecord>({
    filter,
    sort: '-created',
    expand: 'course,user',
    requestKey: null,
  })
}

/**
 * Lista todos os pagamentos de cursos para a gestão/admin
 */
export async function listAllCoursePayments(): Promise<CoursePaymentRecord[]> {
  return pb.collection('course_payments').getFullList<CoursePaymentRecord>({
    sort: '-created',
    expand: 'course,user',
    requestKey: null,
  })
}
