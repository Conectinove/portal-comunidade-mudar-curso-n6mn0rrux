import pb from '@/lib/pocketbase/client'
import {
  getAdminSection,
  saveAdminSection,
  type AdminSectionState,
  type AdminSettingsKey,
} from '@/lib/adminSettingsClient'

/**
 * Serviço de /portais — Configurações da Plataforma.
 * Persistência por seção em app_settings (chave portais_<secao>) via hooks
 * server-side /backend/v1/admin-settings/<key>, com auditoria de→para gravada
 * pelo hook admin_settings.js na chave portais_auditoria.
 * Leituras de dados reais usam a SDK do PocketBase apontando pb.baseUrl.
 */

export const PORTAIS_SETTINGS_PREFIX = 'portais_'

export type PortaisSectionId =
  | 'geral'
  | 'aparencia'
  | 'notificacoes'
  | 'permissoes'
  | 'seguranca'
  | 'auditoria'
  | 'integracoes'
  | 'categorias'
  | 'planos'
  | 'cadastros'
  | 'analytics'
  | 'gamificacao'
  | 'conteudo'
  | 'navegacao'
  | 'app_premium'
  | 'licenciado'

export function portaisSettingsKey(section: PortaisSectionId): string {
  return `${PORTAIS_SETTINGS_PREFIX}${section}`
}

export type PortaisSectionState = AdminSectionState & {
  savedAt?: string
  // extras de /portais
  pl_portal_name?: string
  pl_support_email?: string
  pl_support_phone?: string
  pl_logo_url?: string
  ap_primary_color?: string
  ap_accent_color?: string
  ap_theme_mode?: 'system' | 'light' | 'dark'
  ap_font?: string
  nt_email?: boolean
  nt_push?: boolean
  nt_sms?: boolean
  pm_role_admin_master?: boolean
  pm_role_professor?: boolean
  pm_role_vendedor?: boolean
  pm_role_estudante?: boolean
  sg_two_factor?: boolean
  sg_session_timeout_min?: string
  sg_login_max_attempts?: string
  it_api_key_portal?: string
  it_webhook_url?: string
  ct_tips_enabled?: boolean
  ct_faq_enabled?: boolean
  nv_drawer_tabs?: string
  nv_top_menu?: string
  px_pwa_enabled?: boolean
  px_app_name?: string
  li_meta_repass?: string
  li_observacoes?: string
}

/** Carrega o estado salvo de uma seção (null se nunca foi salvo). */
export async function loadPortaisSection(
  section: PortaisSectionId,
): Promise<PortaisSectionState | null> {
  return getAdminSection(portaisSettingsKey(section) as AdminSettingsKey)
}

/** Salva o estado de uma seção; o hook grava a auditoria de→para por campo. */
export async function savePortaisSection(
  section: PortaisSectionId,
  value: PortaisSectionState,
): Promise<boolean> {
  return saveAdminSection(portaisSettingsKey(section) as AdminSettingsKey, value)
}

export interface PortaisAuditItem {
  section: string
  field: string
  de: string
  para: string
  user?: string
  at?: string
}

/** Histórico de alterações (de → para) gravado pelo hook admin_settings.js. */
export async function loadPortaisAudit(): Promise<PortaisAuditItem[]> {
  const state = await getAdminSection('portais_auditoria' as AdminSettingsKey)
  const raw = (state as { items?: PortaisAuditItem[] } | null)?.items
  return Array.isArray(raw) ? raw : []
}

/* ------------------------------------------------------------------ */
/* Dados reais das seções                                              */
/* ------------------------------------------------------------------ */

export interface RegistrationRow {
  id: string
  tipo: string
  nome_contato: string
  email: string
  telefone: string
  status: string
  created: string
}

export async function listCompanyRegistrations(limit = 30): Promise<RegistrationRow[]> {
  try {
    const res = await pb.collection('company_registrations').getList<RegistrationRow>(1, limit, {
      sort: '-created',
    })
    return res.items
  } catch {
    return []
  }
}

export interface CategoryRow {
  category: string
  total: number
}

/** Categorias reais a partir de distinct de courses.category (buscado client-side). */
export async function listCourseCategories(limit = 200): Promise<CategoryRow[]> {
  try {
    const res = await pb.collection('courses').getList<{ category?: string }>(1, limit, {
      fields: 'category',
      sort: 'category',
    })
    const counts = new Map<string, number>()
    for (const item of res.items) {
      const key = (item.category ?? '').trim()
      if (!key) continue
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total)
  } catch {
    return []
  }
}

export interface PlanRow {
  id: string
  title: string
  price: number
  original_price: number
  installments_text: string
}

/** Planos reais: cursos com preço (price / original_price / installments_text). */
export async function listCoursePlans(limit = 20): Promise<PlanRow[]> {
  try {
    const res = await pb.collection('courses').getList<PlanRow>(1, limit, {
      sort: '-created',
      filter: 'price > 0',
    })
    return res.items
  } catch {
    return []
  }
}

export interface IntegrationState {
  whatsapp_enabled?: boolean
  asaas_enabled?: boolean
  checkout_enabled?: boolean
  raw?: Record<string, unknown>
}

/** Estado real das integrações (whatsapp_config + asaas_config + checkout_settings). */
export async function loadIntegrationsState(): Promise<IntegrationState> {
  const state: IntegrationState = { raw: {} }
  try {
    const wa = await pb.collection('whatsapp_config').getList(1, 1)
    state.whatsapp_enabled = wa.totalItems > 0
    state.raw = { ...state.raw, whatsapp: wa.items[0] ?? null }
  } catch {
    state.whatsapp_enabled = false
  }
  try {
    const asaas = await pb.collection('asaas_config').getList(1, 1)
    state.asaas_enabled = asaas.totalItems > 0
    state.raw = { ...state.raw, asaas: asaas.items[0] ?? null }
  } catch {
    state.asaas_enabled = false
  }
  try {
    const checkout = await pb.collection('checkout_settings').getList(1, 1)
    state.checkout_enabled = checkout.totalItems > 0
    state.raw = { ...state.raw, checkout: checkout.items[0] ?? null }
  } catch {
    state.checkout_enabled = false
  }
  return state
}

export interface GamificationState {
  missions_total: number
  rewards_total: number
  badges_total: number
  sample_missions: Array<{ id: string; title: string; target: number; xp_reward: number }>
  sample_rewards: Array<{ id: string; name: string; xp_cost: number }>
}

/** Dados reais de gamificação (missions + rewards + badges). */
export async function loadGamificationState(): Promise<GamificationState> {
  const state: GamificationState = {
    missions_total: 0,
    rewards_total: 0,
    badges_total: 0,
    sample_missions: [],
    sample_rewards: [],
  }
  try {
    const missions = await pb.collection('missions').getList(1, 5)
    state.missions_total = missions.totalItems
    state.sample_missions = missions.items.map((m) => ({
      id: m.id,
      title: String((m as unknown as Record<string, unknown>).title ?? ''),
      target: Number((m as unknown as Record<string, unknown>).target ?? 0),
      xp_reward: Number((m as unknown as Record<string, unknown>).xp_reward ?? 0),
    }))
  } catch {
    /* sem acesso */
  }
  try {
    const rewards = await pb.collection('rewards').getList(1, 5)
    state.rewards_total = rewards.totalItems
    state.sample_rewards = rewards.items.map((r) => ({
      id: r.id,
      name: String((r as unknown as Record<string, unknown>).name ?? ''),
      xp_cost: Number((r as unknown as Record<string, unknown>).xp_cost ?? 0),
    }))
  } catch {
    /* sem acesso */
  }
  try {
    const badges = await pb.collection('badges').getList(1, 1)
    state.badges_total = badges.totalItems
  } catch {
    state.badges_total = 0
  }
  return state
}

export interface AnalyticsState {
  crm_leads_total: number
  course_payments_total: number
  central_post_events_total: number
}

/** Métricas reais para Analytics Premium (crm_leads + course_payments + central_post_events). */
export async function loadAnalyticsState(): Promise<AnalyticsState> {
  const state: AnalyticsState = {
    crm_leads_total: 0,
    course_payments_total: 0,
    central_post_events_total: 0,
  }
  const count = async (collection: string): Promise<number> => {
    try {
      const res = await pb.collection(collection).getList(1, 1)
      return res.totalItems
    } catch {
      return 0
    }
  }
  state.crm_leads_total = await count('crm_leads')
  state.course_payments_total = await count('course_payments')
  state.central_post_events_total = await count('central_post_events')
  return state
}

export interface NotificationsState {
  email_campaigns_total: number
  notifications_total: number
  recent_campaigns: Array<{ id: string; campaign_key: string; status: string; sent_at: string }>
}

/** Dados reais de notificações (email_campaigns + notifications). */
export async function loadNotificationsState(): Promise<NotificationsState> {
  const state: NotificationsState = {
    email_campaigns_total: 0,
    notifications_total: 0,
    recent_campaigns: [],
  }
  try {
    const campaigns = await pb.collection('email_campaigns').getList(1, 5, { sort: '-sent_at' })
    state.email_campaigns_total = campaigns.totalItems
    state.recent_campaigns = campaigns.items.map((c) => ({
      id: c.id,
      campaign_key: String((c as unknown as Record<string, unknown>).campaign_key ?? ''),
      status: String((c as unknown as Record<string, unknown>).status ?? ''),
      sent_at: String((c as unknown as Record<string, unknown>).sent_at ?? ''),
    }))
  } catch {
    /* sem acesso */
  }
  try {
    const notifications = await pb.collection('notifications').getList(1, 1)
    state.notifications_total = notifications.totalItems
  } catch {
    state.notifications_total = 0
  }
  return state
}
