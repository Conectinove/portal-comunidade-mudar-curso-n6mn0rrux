/**
 * Serviço de Gerenciamento de Notificações de E-mail para o Painel de Gestão.
 * Persiste preferências em app_settings (sem necessidade de novas migrações)
 * e consome logs reais de notification_logs (canal email).
 */
import pb from '@/lib/pocketbase/client'
import { getNotificationsOverview } from './notificationDispatcherService'

export interface EmailNotificationEventsConfig {
  goal_created: boolean // Disparo ao registrar nova meta
  goal_near_deadline: boolean // Lembrete automático de prazo
  goal_achieved: boolean // Parabéns por meta concluída
  portal_general: boolean // Eventos gerais e comunicados do portal
  lesson_completed?: boolean // Conclusão de aula
  submission_feedback?: boolean // Avaliação de entrega de atividade/redação
  community_event?: boolean // Divulgação de evento da comunidade
  achievement_unlocked?: boolean // Conquistas e crachás desbloqueados
  updated_at?: string
}

export interface EmailServiceStatus {
  operating: boolean
  providerName: string
  details: string
  lastChecked: string
}

export type NotificationChannel = 'email' | 'whatsapp' | 'push' | 'portal' | 'crm'

export interface EmailAttemptLog {
  id: string
  created: string
  recipient: string
  eventType: string
  eventLabel: string
  status: 'success' | 'error' | 'skipped'
  statusCode?: number
  title?: string
  errorMessage?: string
  opened_at?: string | null
  channel?: NotificationChannel
}

const SETTING_KEY = 'email_notifications_config'
const LOCAL_STORAGE_KEY = 'mc_email_notifications_config'

export const DEFAULT_EMAIL_EVENTS_CONFIG: EmailNotificationEventsConfig = {
  goal_created: true,
  goal_near_deadline: true,
  goal_achieved: true,
  portal_general: true,
  lesson_completed: true,
  submission_feedback: true,
  community_event: true,
  achievement_unlocked: true,
}

let cachedSettings: EmailNotificationEventsConfig | null = null

/**
 * Carrega as preferências dos toggles de notificação de e-mail.
 * Busca em app_settings com fallback em localStorage e padrões.
 */
export async function getEmailNotificationEventsConfig(): Promise<EmailNotificationEventsConfig> {
  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(LOCAL_STORAGE_KEY)
      if (local) {
        cachedSettings = { ...DEFAULT_EMAIL_EVENTS_CONFIG, ...JSON.parse(local) }
      }
    } catch {
      /* ignore JSON parse error */
    }
  }

  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as Partial<EmailNotificationEventsConfig>
      cachedSettings = {
        ...DEFAULT_EMAIL_EVENTS_CONFIG,
        ...parsed,
      }

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cachedSettings))
        } catch {
          /* ignore */
        }
      }

      return cachedSettings
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[adminEmailNotificationSettingsService] Falha ao consultar app_settings:', err)
    }
  }

  if (!cachedSettings) {
    cachedSettings = { ...DEFAULT_EMAIL_EVENTS_CONFIG }
  }
  return cachedSettings
}

/**
 * Salva as preferências de notificação de e-mail na coleção app_settings.
 */
export async function saveEmailNotificationEventsConfig(
  config: Partial<EmailNotificationEventsConfig>,
): Promise<{ success: boolean; persistedInCloud: boolean; data: EmailNotificationEventsConfig }> {
  const current = await getEmailNotificationEventsConfig()
  const updated: EmailNotificationEventsConfig = {
    ...current,
    ...config,
    updated_at: new Date().toISOString(),
  }

  cachedSettings = updated

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated))
      window.dispatchEvent(new CustomEvent('emailNotificationConfigUpdated', { detail: updated }))
    } catch {
      /* ignore */
    }
  }

  const payload = {
    key: SETTING_KEY,
    value_text: JSON.stringify(updated),
    value_bool: Boolean(
      updated.goal_created ||
      updated.goal_near_deadline ||
      updated.goal_achieved ||
      updated.portal_general,
    ),
    description: 'Toggles globais de disparo de e-mails transacionais (metas e eventos do portal)',
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    await pb.collection('app_settings').update(existing.id, payload, { requestKey: null })
    return { success: true, persistedInCloud: true, data: updated }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(payload, { requestKey: null })
        return { success: true, persistedInCloud: true, data: updated }
      } catch (createErr) {
        console.warn('Erro ao criar registro em app_settings:', createErr)
        return { success: true, persistedInCloud: false, data: updated }
      }
    }
    console.warn('Erro ao atualizar app_settings:', err)
    return { success: true, persistedInCloud: false, data: updated }
  }
}

/**
 * Avalia o status operacional do serviço de e-mail no backend.
 */
export async function checkEmailServiceStatus(): Promise<EmailServiceStatus> {
  const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  try {
    // 1. Verificar se o gate central está ativo em app_settings
    let centralEmailActive = true
    try {
      const centralRec = await pb
        .collection('app_settings')
        .getFirstListItem(`key = "central_email_enabled"`, { requestKey: null })
      if (centralRec) {
        centralEmailActive = centralRec.value_bool !== false && centralRec.value_text !== 'false'
      }
    } catch {
      // Se não existir, o padrão do Skip Cloud Mailer é ativo
      centralEmailActive = true
    }

    // 2. Consultar overview do dispatcher
    const overview = await getNotificationsOverview().catch(() => null)

    const isEmailConfigured = centralEmailActive

    if (!centralEmailActive) {
      return {
        operating: false,
        providerName: 'Skip Cloud Mailer / SMTP',
        details: 'Envio desativado administrativamente na chave central_email_enabled.',
        lastChecked: now,
      }
    }

    if (overview?.channels?.email?.active) {
      return {
        operating: true,
        providerName: overview.channels.email.name || 'Serviço Transacional Skip Cloud',
        details: 'Serviço operacional e pronto para processar novos envios.',
        lastChecked: now,
      }
    }

    return {
      operating: isEmailConfigured,
      providerName: 'Serviço Transacional Skip Cloud (Mailer)',
      details: isEmailConfigured
        ? 'Pronto para envios transacionais aos alunos.'
        : 'Aguardando configuração de credenciais de e-mail.',
      lastChecked: now,
    }
  } catch (err: any) {
    return {
      operating: false,
      providerName: 'Serviço Transacional',
      details: err?.message || 'Não foi possível verificar a conectividade do serviço de e-mail.',
      lastChecked: now,
    }
  }
}

/**
 * Mapeia eventType técnico para rótulo amigável em PT-BR.
 */
export function formatEmailEventLabel(eventType: string): string {
  switch (eventType) {
    case 'student_goal_created':
    case 'goal_created':
      return 'Criação de Meta'
    case 'student_goal_near_deadline':
    case 'goal_near_deadline':
      return 'Lembrete de Prazo'
    case 'student_goal_achieved':
    case 'goal_achieved':
      return 'Conclusão de Meta'
    case 'notify_enrollment_welcome':
    case 'enrollment_welcome':
      return 'Boas-vindas (Matrícula)'
    case 'notify_lesson_completed':
    case 'lesson_completed':
      return 'Conclusão de Aula'
    case 'submission_feedback':
    case 'lesson_submission_evaluated':
      return 'Feedback de Submissão'
    case 'community_event':
    case 'new_event_created':
      return 'Evento da Comunidade'
    case 'achievement_unlocked':
    case 'badge_unlocked':
      return 'Conquista Desbloqueada'
    case 'notify_certificate_issued':
    case 'certificate_issued':
      return 'Certificado Emitido'
    case 'notify_abandoned_cart':
    case 'abandoned_cart':
      return 'Recuperação de Carrinho'
    case 'lead_captado':
      return 'Novo Lead Captado'
    case 'test_email':
    case 'test_notification':
      return 'Disparo de Teste'
    default:
      return eventType ? eventType.replace(/_/g, ' ') : 'Geral'
  }
}

/**
 * Traduz mensagens técnicas de erro para português amigável.
 */
export function translateEmailErrorMessage(rawMessage?: string): string {
  if (!rawMessage) return 'Nenhum erro relatado'

  const lower = rawMessage.toLowerCase()
  if (lower.includes('sem_email') || lower.includes('sem e-mail')) {
    return 'Destinatário sem endereço de e-mail cadastrado'
  }
  if (lower.includes('desativado nas preferências')) {
    return 'Envio ignorado: canal ou evento desativado nas preferências'
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return 'Tempo limite de conexão esgotado ao contatar o servidor SMTP'
  }
  if (lower.includes('invalid address') || lower.includes('malformed')) {
    return 'Endereço de e-mail em formato inválido'
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Limite temporário de envios atingido. Tente novamente em instantes'
  }
  if (lower.includes('connection refused') || lower.includes('failed to connect')) {
    return 'Falha ao estabelecer conexão com o servidor de e-mail'
  }
  if (lower.includes('stringtoescape') || lower.includes('webhook customizado')) {
    return 'Suri AI: Webhook Customizado não configurado ou parâmetro pendente no portal Suri'
  }
  if (lower.includes('sms_nao_disponivel') || lower.includes('sem conector de sms')) {
    return 'Canal SMS indisponível no plano: substituição recomendada via WhatsApp Suri AI'
  }

  return rawMessage
}

/**
 * Busca os logs reais das últimas tentativas de envio da coleção notification_logs.
 * Suporta filtro opcional por canal (padrão: todos ou especificado) para permitir visão unificada.
 */
export async function listRecentNotificationAttempts(
  limit = 50,
  channel?: string,
): Promise<EmailAttemptLog[]> {
  try {
    const filter = channel && channel !== 'todos' ? `channel = "${channel}"` : undefined
    const records = await pb.collection('notification_logs').getList(1, limit, {
      filter,
      sort: '-created',
      requestKey: null,
    })

    return records.items.map((r: any) => ({
      id: r.id,
      created: r.created,
      recipient: r.recipient_masked || (r.channel === 'push' ? 'Navegador Aluno' : 'Não informado'),
      eventType: r.event_type || 'geral',
      eventLabel: formatEmailEventLabel(r.event_type),
      status: r.status === 'success' ? 'success' : r.status === 'skipped' ? 'skipped' : 'error',
      statusCode: r.status_code,
      title: r.title,
      errorMessage: r.error_message ? translateEmailErrorMessage(r.error_message) : undefined,
      opened_at: r.opened_at || null,
      channel: (r.channel as NotificationChannel) || 'email',
    }))
  } catch (err: any) {
    console.warn(
      '[adminEmailNotificationSettingsService] Erro ao buscar logs de notificações:',
      err,
    )
    return []
  }
}

/**
 * @deprecated Manter retrocompatibilidade com código existente
 */
export const listRecentEmailAttempts = (limit = 50) =>
  listRecentNotificationAttempts(limit, undefined)
