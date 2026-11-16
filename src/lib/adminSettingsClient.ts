import pb from '@/lib/pocketbase/client'

/**
 * Cliente da Central de Configurações admin.
 * Persistência por seção em app_settings (value_text) via hooks server-side
 * (/backend/v1/admin-settings/{key}) — sem coleções novas.
 */

export type AdminSettingsKey =
  | 'whatsapp_admin'
  | 'whatsapp_students'
  | 'whatsapp_withdrawals'
  | 'personal_notifications'
  | 'seo'
  | 'conversion_tools'
  | 'aparencia'
  | 'boletim'
  | 'modulos'
  | 'pedagogico'
  | 'carreiras'
  | 'compliance'
  | 'avancado'
  | 'github'

export interface AdminSectionState {
  savedAt?: string
  // Painel WhatsApp (admin)
  wa_contrato_ativado?: boolean
  wa_pagamento_confirmado?: boolean
  wa_saque_solicitado_admin?: boolean
  wa_saque_pago_afiliado?: boolean
  // Painel Alunos
  st_matricula_liberada?: boolean
  st_contrato_formalizado?: boolean
  st_pagamento_confirmado?: boolean
  st_aula_nova_publicada?: boolean
  st_certificado_emitido?: boolean
  // Painel Saques (afiliados)
  wd_saque_solicitado?: boolean
  wd_saque_aprovado?: boolean
  wd_saque_pago?: boolean
  wd_saque_falhou?: boolean
  // Preferências pessoais
  pref_canal_email?: boolean
  pref_canal_push?: boolean
  pref_canal_whatsapp?: boolean
  pref_cat_noticias_cursos?: boolean
  pref_cat_resumo_semanal?: boolean
  pref_cat_ofertas?: boolean
  pref_cat_novas_matriculas?: boolean
  pref_cat_pagamentos?: boolean
  pref_cat_atualizacoes_plataforma?: boolean
  pref_cat_eventos_criticos?: boolean
  pref_eventos_criticos_imediato?: boolean
  pref_digest_semanal?: boolean
  pref_periodo_manha?: boolean
  pref_modo_silencioso?: boolean
  // SEO
  portal_name?: string
  custom_domain?: string
  seo_title?: string
  seo_description?: string
  google_site_verification?: string
  ga4_measurement_id?: string
  // Ferramentas de conversão
  conv_social_proof?: boolean
  conv_timer_urgencia?: boolean
  conv_exit_intent?: boolean
  conv_chat_ao_vivo?: boolean
  // SEO de landing pages: { [landingId]: { title, description } }
  landing_seo?: Record<string, { title?: string; description?: string }>
  // Aparência
  ap_theme?: 'system' | 'light' | 'dark'
  ap_gradient_id?: string
  ap_logo_url?: string
  ap_portal_name?: string
  ap_compact_mode?: boolean
  // Boletim Automático
  bo_turma_enabled?: boolean
  bo_turma_alvo?: string
  bo_turma_periodo?: string
  bo_turma_hora?: string
  bo_turma_whatsapp?: boolean
  bo_individual_enabled?: boolean
  bo_individual_email?: string
  bo_individual_periodo?: string
  bo_individual_dia?: string
  bo_alertar_falhas?: boolean
  // Módulos
  md_sala_de_aula?: boolean
  md_comunidade?: boolean
  md_boletim?: boolean
  md_carreiras?: boolean
  md_gamificacao?: boolean
  md_certificados?: boolean
}

export async function getAdminSection(key: AdminSettingsKey): Promise<AdminSectionState | null> {
  try {
    const res = await pb.send<{ key: string; value: AdminSectionState | null }>(
      `/backend/v1/admin-settings/${key}`,
      { method: 'GET' },
    )
    return res?.value ?? null
  } catch {
    return null
  }
}

export async function saveAdminSection(
  key: AdminSettingsKey,
  value: AdminSectionState,
): Promise<boolean> {
  try {
    await pb.send(`/backend/v1/admin-settings/${key}`, {
      method: 'POST',
      body: JSON.stringify({ value: { ...value, savedAt: new Date().toISOString() } }),
    })
    return true
  } catch {
    return false
  }
}

export interface SeoAiResult {
  success: boolean
  text?: string
  error?: string
}

export async function refineSeoWithAi(params: {
  mode: 'refine' | 'instruct'
  field: 'title' | 'description'
  text: string
  instruction?: string
}): Promise<SeoAiResult> {
  try {
    return await pb.send<SeoAiResult>('/backend/v1/admin-settings/seo-ai', {
      method: 'POST',
      body: JSON.stringify(params),
    })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Falha ao chamar a IA.'
    return { success: false, error: message }
  }
}
