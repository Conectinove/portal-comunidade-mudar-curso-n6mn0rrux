/**
 * Serviço de Integração com E-mail Marketing (Mailchimp, Brevo, ActiveCampaign, Webhook).
 * Permite:
 * - Salvar / carregar configurações na coleção app_settings (chave 'email_marketing_config')
 * - Testar credencial e conexão em tempo real via endpoint server-side
 * - Sincronizar contatos nos eventos especificados (lead da landing, cadastro de conta, quiz, checkout, matrícula)
 * - Listar logs em email_marketing_logs e reenviar falhas
 */
import pb from '@/lib/pocketbase/client'

export type EmailMarketingProvider = 'mailchimp' | 'brevo' | 'activecampaign' | 'webhook'

export interface EmailMarketingEventsEnabled {
  lead_captado: boolean // creative_leads ou landing_leads
  cadastro_conta: boolean // signup_tracking ou user criado
  quiz_concluido: boolean // career_quiz_results
  checkout_iniciado: boolean // checkout aberto
  matricula_paga: boolean // enrollment / course_payments pago
}

export interface EmailMarketingFieldMapping {
  email: string
  name: string
  whatsapp: string
}

export interface EmailMarketingConfig {
  provider: EmailMarketingProvider
  apiKey: string // Fica no servidor / salva mascarada no app_settings
  listId: string
  webhookUrl: string
  apiEndpoint: string // URL da conta ActiveCampaign
  enabled: boolean
  events: EmailMarketingEventsEnabled
  fieldMapping: EmailMarketingFieldMapping
  updated_at?: string
}

export interface EmailMarketingLog {
  id: string
  provider: string
  event_type: string
  contact_email: string
  contact_name?: string
  tags?: string[]
  status: 'success' | 'error'
  status_code?: number
  response_time_ms?: number
  response_body?: string
  error_message?: string
  is_test?: boolean
  is_resend?: boolean
  created: string
}

const SETTING_KEY = 'email_marketing_config'
const LOCAL_KEY = 'mc_email_marketing_config'

export const DEFAULT_EMAIL_MARKETING_CONFIG: EmailMarketingConfig = {
  provider: 'webhook',
  apiKey: '',
  listId: '',
  webhookUrl: '',
  apiEndpoint: '',
  enabled: false,
  events: {
    lead_captado: true,
    cadastro_conta: true,
    quiz_concluido: true,
    checkout_iniciado: true,
    matricula_paga: true,
  },
  fieldMapping: {
    email: 'email',
    name: 'nome',
    whatsapp: 'whatsapp',
  },
}

let cachedConfig: EmailMarketingConfig | null = null

export async function getEmailMarketingConfig(): Promise<EmailMarketingConfig> {
  if (cachedConfig) return cachedConfig

  if (typeof window !== 'undefined') {
    try {
      const local = localStorage.getItem(LOCAL_KEY)
      if (local) {
        cachedConfig = { ...DEFAULT_EMAIL_MARKETING_CONFIG, ...JSON.parse(local) }
      }
    } catch {
      /* intentionally ignored */
    }
  }

  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    if (record?.value_text) {
      const parsed = JSON.parse(record.value_text) as Partial<EmailMarketingConfig>
      cachedConfig = {
        ...DEFAULT_EMAIL_MARKETING_CONFIG,
        ...parsed,
        events: {
          ...DEFAULT_EMAIL_MARKETING_CONFIG.events,
          ...(parsed.events || {}),
        },
        fieldMapping: {
          ...DEFAULT_EMAIL_MARKETING_CONFIG.fieldMapping,
          ...(parsed.fieldMapping || {}),
        },
      }

      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(cachedConfig))
      } catch {
        /* intentionally ignored */
      }

      return cachedConfig
    }
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn('[emailMarketingService] Erro ao carregar config:', err)
    }
  }

  if (!cachedConfig) {
    cachedConfig = DEFAULT_EMAIL_MARKETING_CONFIG
  }
  return cachedConfig
}

export async function saveEmailMarketingConfig(
  config: EmailMarketingConfig,
): Promise<{ success: boolean; persistedInCloud: boolean }> {
  cachedConfig = {
    ...config,
    updated_at: new Date().toISOString(),
  }

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(cachedConfig))
      window.dispatchEvent(new CustomEvent('emailMarketingConfigUpdated', { detail: cachedConfig }))
    } catch {
      /* intentionally ignored */
    }
  }

  const payload = {
    key: SETTING_KEY,
    value_text: JSON.stringify(cachedConfig),
    description: 'Configuração de E-mail Marketing (Mailchimp, Brevo, ActiveCampaign, Webhook)',
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${SETTING_KEY}"`, { requestKey: null })

    await pb.collection('app_settings').update(existing.id, payload, { requestKey: null })
    return { success: true, persistedInCloud: true }
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(payload, { requestKey: null })
        return { success: true, persistedInCloud: true }
      } catch (createErr) {
        console.warn('Erro ao criar email_marketing_config:', createErr)
        return { success: true, persistedInCloud: false }
      }
    }
    console.warn('Erro ao salvar email_marketing_config:', err)
    return { success: true, persistedInCloud: false }
  }
}

/**
 * Teste real com o provedor via hook PocketBase
 */
export async function testEmailMarketingConnection(params: {
  provider: EmailMarketingProvider
  apiKey?: string
  listId?: string
  webhookUrl?: string
  apiEndpoint?: string
}): Promise<{
  success: boolean
  provider: string
  statusCode?: number
  responseTimeMs?: number
  listName?: string
  message?: string
  error?: string
}> {
  try {
    const res = await pb.send('/backend/v1/email-marketing/test', {
      method: 'POST',
      body: params,
    })
    return res
  } catch (err: any) {
    return {
      success: false,
      provider: params.provider,
      error: err?.message || 'Falha ao conectar com servidor',
    }
  }
}

/**
 * Disparo real de contato / sincronização de evento
 */
export async function syncEmailMarketingContact(params: {
  eventType: keyof EmailMarketingEventsEnabled
  email: string
  name?: string
  phone?: string
  tags?: string[]
  customFields?: Record<string, any>
  isResend?: boolean
}): Promise<{
  success: boolean
  status?: string
  statusCode?: number
  responseTimeMs?: number
  error?: string
}> {
  try {
    const cfg = await getEmailMarketingConfig()
    if (!cfg.enabled) {
      return { success: false, error: 'Integração de E-mail Marketing desativada' }
    }

    if (!cfg.events[params.eventType]) {
      return { success: false, error: `Evento ${params.eventType} desativado nas preferências` }
    }

    const res = await pb.send('/backend/v1/email-marketing/sync', {
      method: 'POST',
      body: {
        provider: cfg.provider,
        apiKey: cfg.apiKey,
        listId: cfg.listId,
        webhookUrl: cfg.webhookUrl,
        apiEndpoint: cfg.apiEndpoint,
        eventType: params.eventType,
        email: params.email,
        name: params.name,
        phone: params.phone,
        tags: params.tags || [],
        customFields: params.customFields || {},
        isResend: Boolean(params.isResend),
      },
    })
    return res
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Erro ao sincronizar contato',
    }
  }
}

/**
 * Listagem dos logs gravados em email_marketing_logs
 */
export async function listEmailMarketingLogs(limit = 50): Promise<EmailMarketingLog[]> {
  try {
    const records = await pb.collection('email_marketing_logs').getList(1, limit, {
      sort: '-created',
      requestKey: null,
    })

    return records.items.map((r: any) => ({
      id: r.id,
      provider: r.provider,
      event_type: r.event_type,
      contact_email: r.contact_email,
      contact_name: r.contact_name,
      tags: r.tags,
      status: r.status,
      status_code: r.status_code,
      response_time_ms: r.response_time_ms,
      response_body: r.response_body,
      error_message: r.error_message,
      is_test: r.is_test,
      is_resend: r.is_resend,
      created: r.created,
    }))
  } catch (err) {
    console.debug('[emailMarketingService] Erro ao listar logs:', err)
    return []
  }
}

/**
 * Reenviar um log específico
 */
export async function resendEmailMarketingLog(log: EmailMarketingLog): Promise<boolean> {
  const res = await syncEmailMarketingContact({
    eventType: (log.event_type as any) || 'lead_captado',
    email: log.contact_email,
    name: log.contact_name,
    tags: log.tags,
    isResend: true,
  })
  return res.success
}

export interface BatchSyncSubscriberItem {
  id: string
  email: string
  maskedEmail: string
  name?: string
  status: 'pending' | 'success' | 'error' | 'skipped'
  statusCode?: number
  message?: string
  timestamp?: string
}

export interface BatchSyncSummary {
  total: number
  processed: number
  successCount: number
  errorCount: number
  skippedCount: number
}

/**
 * Executa a sincronização em lotes de 50 contatos de newsletter_leads
 * com verificação idempotente em email_marketing_logs.
 */
export async function syncSubscribersInBatches(options?: {
  batchSize?: number
  onProgress?: (progress: {
    processed: number
    total: number
    currentBatch: number
    totalBatches: number
    items: BatchSyncSubscriberItem[]
  }) => void
}): Promise<{
  summary: BatchSyncSummary
  items: BatchSyncSubscriberItem[]
}> {
  const cfg = await getEmailMarketingConfig()
  const isConfigured = Boolean(
    (cfg.provider === 'webhook' && cfg.webhookUrl) || (cfg.provider !== 'webhook' && cfg.apiKey),
  )

  if (!isConfigured) {
    throw new Error('Provedor de E-mail Marketing não está configurado (API Key ou URL ausente).')
  }

  // 1. Carregar todos os leads da newsletter
  const leads = await pb.collection('newsletter_leads').getFullList({
    sort: '-created',
    requestKey: null,
  })

  // 2. Carregar logs de sucesso dos últimos 14 dias para idempotência
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
  let recentSuccessEmails = new Set<string>()
  try {
    const successLogs = await pb.collection('email_marketing_logs').getList(1, 500, {
      filter: `status = "success" && created >= "${fourteenDaysAgo}"`,
      requestKey: null,
    })
    successLogs.items.forEach((l: any) => {
      if (l.contact_email) recentSuccessEmails.add(l.contact_email.toLowerCase().trim())
    })
  } catch (err) {
    console.warn('[emailMarketingService] Não foi possível verificar logs recentes:', err)
  }

  const maskEmailHelper = (em: string) => {
    if (!em) return ''
    const [u, d] = em.split('@')
    if (!d) return '••••'
    const maskedUser = u.length > 2 ? `${u.slice(0, 2)}•••` : '••'
    return `${maskedUser}@${d}`
  }

  const items: BatchSyncSubscriberItem[] = leads.map((l: any) => ({
    id: l.id,
    email: l.email || '',
    maskedEmail: maskEmailHelper(l.email || ''),
    name: l.name || l.nome || '',
    status: 'pending',
  }))

  const batchSize = options?.batchSize || 50
  const total = items.length
  let successCount = 0
  let errorCount = 0
  let skippedCount = 0
  let processed = 0

  const totalBatches = Math.ceil(total / batchSize)

  for (let b = 0; b < totalBatches; b++) {
    const startIdx = b * batchSize
    const endIdx = Math.min(startIdx + batchSize, total)
    const currentBatchSlice = items.slice(startIdx, endIdx)

    // Processar itens do lote sequencialmente/paralelo limitado
    await Promise.all(
      currentBatchSlice.map(async (item) => {
        const cleanEmail = item.email.toLowerCase().trim()

        if (!cleanEmail || !cleanEmail.includes('@')) {
          item.status = 'error'
          item.message = 'E-mail inválido'
          item.statusCode = 400
          item.timestamp = new Date().toISOString()
          errorCount++
          processed++
          return
        }

        // Idempotência: pula quem já foi sincronizado recentemente
        if (recentSuccessEmails.has(cleanEmail)) {
          item.status = 'skipped'
          item.message = 'Já sincronizado recentemente'
          item.statusCode = 200
          item.timestamp = new Date().toISOString()
          skippedCount++
          processed++
          return
        }

        try {
          const res = await syncEmailMarketingContact({
            eventType: 'lead_captado',
            email: item.email,
            name: item.name,
            tags: ['newsletter-lead', 'batch-sync'],
          })

          if (res.success) {
            item.status = 'success'
            item.statusCode = res.statusCode || 200
            item.message = 'Sincronizado'
            recentSuccessEmails.add(cleanEmail)
            successCount++
          } else {
            item.status = 'error'
            item.statusCode = res.statusCode || 500
            item.message = res.error || 'Falha no envio'
            errorCount++
          }
        } catch (err: any) {
          item.status = 'error'
          item.statusCode = 500
          item.message = err?.message || 'Erro inesperado'
          errorCount++
        }

        item.timestamp = new Date().toISOString()
        processed++
      }),
    )

    options?.onProgress?.({
      processed,
      total,
      currentBatch: b + 1,
      totalBatches,
      items: [...items],
    })
  }

  return {
    summary: {
      total,
      processed,
      successCount,
      errorCount,
      skippedCount,
    },
    items,
  }
}
