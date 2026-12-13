import pb from '@/lib/pocketbase/client'
import type { CourseRecord } from '@/types/community'

// Convenção do projeto: o frontend NUNCA usa fetch() com path relativo — o
// pb.send() resolve a URL certa contra a base do PocketBase (o host estático
// do frontend não faz proxy para o backend).
interface AsaasCheckoutError {
  message?: string
}

async function pbPost<T>(path: string, body: unknown): Promise<T> {
  return pb.send<T>(path, { method: 'POST', body })
}

async function pbGet<T>(path: string): Promise<T> {
  return pb.send<T>(path, { method: 'GET' })
}

export type CoursePaymentMethod = 'pix' | 'cartao' | 'credito' | 'boleto'

export interface CoursePaymentRecord {
  id: string
  user: string
  course: string
  amount: number
  currency?: string
  method: CoursePaymentMethod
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
  installments?: number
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
  method: CoursePaymentMethod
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
  method?: CoursePaymentMethod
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

/**
 * Cria ou solicita cobrança no Asaas para o curso especificado
 * (preço real da coleção courses, lido pelo hook no backend)
 */
export async function createCourseCheckout(
  payload: CourseCheckoutPayload,
): Promise<CourseCheckoutResponse> {
  try {
    return await pbPost<CourseCheckoutResponse>('/backend/v1/asaas/checkout-course', payload)
  } catch (err) {
    const e = err as AsaasCheckoutError
    throw new Error(e?.message || 'Erro ao processar checkout')
  }
}

/**
 * Consulta o status atualizado do pagamento junto ao backend / Asaas
 */
export async function checkCoursePaymentStatus(
  paymentId: string,
): Promise<CheckPaymentStatusResponse> {
  const path = `/backend/v1/asaas/check-payment/${encodeURIComponent(paymentId)}`
  try {
    return await pbGet<CheckPaymentStatusResponse>(path)
  } catch (err) {
    const e = err as AsaasCheckoutError
    throw new Error(e?.message || 'Erro ao consultar status')
  }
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
