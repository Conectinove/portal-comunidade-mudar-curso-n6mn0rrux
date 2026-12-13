// src/services/planSubscription.ts
// FRENTE 2: assinatura mensal de cursos selecionados (R$ 49,90/mês) via Asaas.
// Cria/gerencia assinatura no hook asaas_plan_subscription.js (rotas públicas da landing)
// e lista a assinatura ativa do aluno logado direto da collection plan_subscriptions.

import pb from '@/lib/pocketbase/client'

export const PLAN_PRICE = 49.9
export const PLAN_PRICE_LABEL = 'R$ 49,90/mês'

export interface PlanSubscriptionRecord {
  id: string
  user: string
  customer: string
  subscription_id: string
  status: 'active' | 'pending' | 'overdue' | 'canceled' | 'inactive'
  value: number
  coupon_code: string
  next_due_date: string
  created: string
  expand?: {
    user?: { id: string; name: string; email: string }
  }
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

/** Assinatura do usuário logado (perfil do aluno, frente 2c). */
export async function getMyPlanSubscription(): Promise<PlanSubscriptionRecord | null> {
  try {
    const rec = await pb
      .collection('plan_subscriptions')
      .getFirstListItem(
        `user = "${pb.authStore.record?.id}" && status != "canceled" && status != "inactive"`,
        { sort: '-created' },
      )
    return rec as unknown as PlanSubscriptionRecord
  } catch {
    return null
  }
}
