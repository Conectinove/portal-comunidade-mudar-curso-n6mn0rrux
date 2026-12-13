// src/services/planSubscription.ts
// FRENTE 2: assinatura mensal de cursos selecionados (R$ 49,90/mês) via Asaas.
// Cria a assinatura no hook asaas_plan_subscription.js (POST público da landing)
// e lê a assinatura do aluno logado pelo GET /me do MESMO hook — nunca direto da
// collection plan_subscriptions (regras nulas, só server-side; a query antiga
// dava 400 porque consultava campos que não existem mais na coleção).

import pb from '@/lib/pocketbase/client'
import type { CourseRecord } from '@/types/community'

export const PLAN_PRICE = 49.9
export const PLAN_PRICE_LABEL = 'R$ 49,90/mês'

/** Estado da assinatura como o hook GET /me devolve (campos reais da coleção). */
export interface PlanSubscriptionState {
  id: string
  user: string
  email: string
  name: string
  asaas_customer_id: string
  asaas_subscription_id: string
  coupon_code: string
  status: 'pending' | 'active' | 'overdue' | 'canceled' | string
  value: number
  payment_type: string
  created: string
}

export interface PlanSubscriptionMeResponse {
  success: boolean
  subscription: PlanSubscriptionState | null
  message?: string
}

interface SubscribeInput {
  name: string
  email: string
  cpf: string
  payment_method: 'pix' | 'boleto' | 'credito'
  coupon?: string
  phone?: string
  // cartão (só credito)
  installments?: number
  card_holder_name?: string
  card_number?: string
  card_expiry_month?: string
  card_expiry_year?: string
  card_ccv?: string
  postal_code?: string
  address_number?: string
}

interface SubscribeResponse {
  success: boolean
  message?: string
  subscription_id?: string
  status?: string
  asaas?: {
    subscription_id?: string
    first_payment_id?: string
    pix_payload?: string
    pix_qrcode_image?: string
    bank_slip_url?: string
    bank_slip_code?: string
    invoice_url?: string
    due_date?: string
  }
}

/** Cria a assinatura mensal no Asaas (hook público, sem auth). */
export async function subscribeToPlan(input: SubscribeInput): Promise<SubscribeResponse> {
  return (await pb.send('/backend/v1/asaas/plan-subscription', {
    method: 'POST',
    body: JSON.stringify(input),
    headers: { 'Content-Type': 'application/json' },
  })) as SubscribeResponse
}

/**
 * Assinatura do usuário logado — via GET /backend/v1/asaas/plan-subscription/me
 * do hook (a coleção tem regras nulas; leitura direta pelo cliente dá 400/403).
 */
export async function getMyPlanSubscription(): Promise<PlanSubscriptionState | null> {
  try {
    const res = await pb.send<PlanSubscriptionMeResponse>(
      '/backend/v1/asaas/plan-subscription/me',
      { method: 'GET' },
    )
    return res?.subscription || null
  } catch {
    return null
  }
}

/** Cursos publicados marcados como inclusos no plano (liberados aos assinantes). */
export async function listPlanIncludedCourses(): Promise<CourseRecord[]> {
  try {
    return await pb.collection('courses').getFullList<CourseRecord>({
      filter: 'is_published = true && included_in_plan = true',
      sort: '-is_destaque_home,-created',
      fields:
        'id,title,slug,description,course_cover,module_banner_image,accent_color,instructor_name,is_destaque_home',
      requestKey: null,
    })
  } catch {
    return []
  }
}
