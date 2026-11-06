import pb from '@/lib/pocketbase/client'
import { multiPlatformAdsService } from './multiPlatformAdsService'

export interface CrmCustomHeader {
  name: string
  value: string
}

export type CrmPayloadFormat = 'flat_json' | 'nested_crm' | 'form_urlencoded'

export interface CrmIntegration {
  id: string
  name: string
  provider?: string
  endpoint_url: string
  http_method?: 'POST' | 'PUT'
  custom_headers?: CrmCustomHeader[]
  payload_format?: CrmPayloadFormat
  field_mapping?: Record<string, string>
  api_key_hint?: string
  auth_header_name?: string
  auth_header_prefix?: string
  active: boolean
  events_enabled: string[]
  mask_phone: boolean
  last_sync_at?: string
  last_sync_status?: 'success' | 'error'
  last_sync_message?: string
  success_count: number
  error_count: number
  last_payload_sample?: any
  created?: string
  updated?: string
}

export interface CrmLogRecord {
  id: string
  integration_id?: string
  integration_name?: string
  event_type: string
  endpoint_url: string
  http_method?: string
  status: 'success' | 'error'
  status_code?: number
  response_time_ms?: number
  payload_sent?: any
  response_body?: string
  error_message?: string
  is_test?: boolean
  is_resend?: boolean
  created: string
  updated: string
}

export const CRM_DEFAULT_EVENTS = [
  { key: 'lead_novo', label: 'Novo Lead', desc: 'Disparado ao captar qualquer lead no portal' },
  {
    key: 'lead_qualificado',
    label: 'Lead Qualificado (Score ≥ 70)',
    desc: 'Leads quentes ou muito quentes no funil',
  },
  {
    key: 'compra_aprovada',
    label: 'Compra Aprovada / Pagamento Confirmado',
    desc: 'Pagamento confirmado via Asaas/Gateway de qualquer curso ou produto',
  },
  {
    key: 'venda',
    label: 'Venda Iniciada / Checkout',
    desc: 'Ao abrir checkout ou registrar intenção de compra',
  },
  {
    key: 'matricula',
    label: 'Matrícula Paga',
    desc: 'Ao confirmar pagamento da matrícula do curso',
  },
  {
    key: 'conta_criada',
    label: 'Conta Criada (Novo Aluno/Membro)',
    desc: 'Novo cadastro de aluno ou membro no portal',
  },
  {
    key: 'perfil_atualizado',
    label: 'Perfil do Aluno Atualizado',
    desc: 'Ao editar dados pessoais, bio, telefone ou foto de perfil',
  },
  {
    key: 'post_publicado',
    label: 'Post Publicado no Feed',
    desc: 'Quando aluno ou professor publica um novo conteúdo na Comunidade',
  },
  {
    key: 'aula_concluida',
    label: 'Aula Concluída',
    desc: 'Ao concluir aula na plataforma (progresso do aluno)',
  },
  {
    key: 'curso_concluido',
    label: 'Curso Concluído (100%)',
    desc: 'Quando o aluno atinge 100% de conclusão de todos os módulos do curso',
  },
  {
    key: 'quiz_concluido',
    label: 'Quiz / Simulado Concluído',
    desc: 'Ao submeter e pontuar em qualquer simulado ou quiz de conhecimento',
  },
  {
    key: 'quiz_vocacional_concluido',
    label: 'Quiz Vocacional Concluído',
    desc: 'Ao concluir teste de aptidão profissional',
  },
  {
    key: 'certificado_emitido',
    label: 'Certificado Emitido',
    desc: 'Ao emitir certificado oficial de conclusão de curso',
  },
  {
    key: 'aluno_em_risco',
    label: 'Aluno em Risco (14+ dias sem acesso)',
    desc: 'Disparado para retenção preventiva aos 14 dias de inatividade',
  },
  {
    key: 'aluno_inativo_30d',
    label: 'Aluno Inativo (30 dias sem acesso)',
    desc: 'Disparado para régua de reativação profunda aos 30 dias de inatividade',
  },
  {
    key: 'feedback_curso_recebido',
    label: 'Feedback / Avaliação Recebida',
    desc: 'Nota de aula ou avaliação de curso enviada pelo aluno',
  },
  {
    key: 'post_compartilhado',
    label: 'Post Compartilhado',
    desc: 'Ao compartilhar publicação nos canais sociais',
  },
  {
    key: 'post_viral',
    label: 'Post Viralizado no Feed (Engajamento Alto)',
    desc: 'Disparado quando uma publicação ultrapassa o limiar de curtidas/comentários',
  },
  {
    key: 'comentario_cta',
    label: 'Comentário em Post de CTA / Conversão',
    desc: 'Quando um membro comenta em post categorizado com chamada para ação comercial',
  },
  {
    key: 'marco_membro',
    label: 'Membro Atinge Marco (10º post, 100 curtidas)',
    desc: 'Conquistas de engajamento atingidas pelo aluno no feed da comunidade',
  },
  {
    key: 'perfil_visitado',
    label: 'Perfil de Membro/Autor Visitado',
    desc: 'Visualização de perfil público de membro no ecossistema do feed',
  },
  {
    key: 'convite_compartilhado',
    label: 'Convite / Indicação Compartilhada',
    desc: 'Compartilhamento de link de indicação ou convite gerado pelo feed',
  },
  {
    key: 'inatividade_detectada',
    label: 'Inatividade Detectada / Reativação Feed',
    desc: 'Membro inativo há vários dias que retorna interagindo ou precisa de estímulo',
  },
  {
    key: 'segmento_publico_atualizado',
    label: 'Segmentação de Público / Audiência',
    desc: 'Disparado ao classificar ou atualizar o segmento de público do aluno/lead',
  },
]

export interface CrmContactStatusRecord {
  id: string
  user?: string
  contact_name: string
  contact_email?: string
  contact_phone?: string
  contact_type?: 'aluno' | 'lead' | 'venda'
  sync_status: 'sincronizado' | 'erro' | 'pendente'
  last_sync_at?: string
  last_error?: string
  integration_id?: string
  metadata?: Record<string, any>
  created: string
  updated?: string
}

export async function listCrmContactStatuses(params?: {
  page?: number
  perPage?: number
  status?: string
  search?: string
}): Promise<{ items: CrmContactStatusRecord[]; totalItems: number }> {
  const page = params?.page || 1
  const perPage = params?.perPage || 30
  const filterParts: string[] = []

  if (params?.status && params.status !== 'todos') {
    filterParts.push(`sync_status = "${params.status}"`)
  }
  if (params?.search && params.search.trim()) {
    const s = params.search.trim().replace(/"/g, '\\"')
    filterParts.push(`(contact_name ~ "${s}" || contact_email ~ "${s}" || contact_phone ~ "${s}")`)
  }

  const filter = filterParts.join(' && ')

  try {
    const result = await pb
      .collection('crm_contact_status')
      .getList<CrmContactStatusRecord>(page, perPage, {
        filter: filter || undefined,
        sort: '-updated,-created',
        requestKey: null,
      })
    return {
      items: result.items,
      totalItems: result.totalItems,
    }
  } catch (err) {
    console.warn('[crmIntegrationService] Erro ao listar crm_contact_status:', err)
    return { items: [], totalItems: 0 }
  }
}

export async function syncBatchContactsToCrm(
  integrationId: string,
  onProgress?: (processed: number, total: number, successes: number, errors: number) => void,
): Promise<{ total: number; successes: number; errors: number }> {
  // 1. Busca alunos (users) e leads (crm_leads) para sincronização em lote
  let students: any[] = []
  let leads: any[] = []

  try {
    students = await pb.collection('users').getFullList({
      filter: 'disabled = false',
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[syncBatchContactsToCrm] Erro ao buscar alunos:', err)
  }

  try {
    leads = await pb.collection('crm_leads').getFullList({
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[syncBatchContactsToCrm] Erro ao buscar leads:', err)
  }

  // Prepara lista combinada
  interface ContactItem {
    id: string
    userId?: string
    name: string
    email: string
    phone: string
    type: 'aluno' | 'lead'
  }

  const contactsToSync: ContactItem[] = []

  students.forEach((s) => {
    contactsToSync.push({
      id: s.id,
      userId: s.id,
      name: s.name || 'Aluno MudarCurso',
      email: s.email || '',
      phone: s.phone || s.whatsapp || '',
      type: 'aluno',
    })
  })

  leads.forEach((l) => {
    contactsToSync.push({
      id: l.id,
      name: l.nome || 'Lead MudarCurso',
      email: l.email || '',
      phone: l.telefone || '',
      type: 'lead',
    })
  })

  const total = contactsToSync.length
  let successes = 0
  let errors = 0
  const BATCH_SIZE = 25

  for (let i = 0; i < total; i += BATCH_SIZE) {
    const chunk = contactsToSync.slice(i, i + BATCH_SIZE)

    for (const c of chunk) {
      try {
        // Envia contato real para o CRM (telefones e emails reais no payload, máscara apenas nos logs)
        const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
        const resp = await fetch(`${baseUrl}/backend/v1/crm/dispatch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            integration_id: integrationId,
            event_type: c.type === 'aluno' ? 'conta_criada' : 'lead_novo',
            payload: {
              id: c.id,
              nome: c.name,
              email: c.email,
              whatsapp: c.phone,
              telefone: c.phone,
              tipo_contato: c.type,
              origem: 'sincronizacao_lote_painel',
              sincronizado_em: new Date().toISOString(),
            },
          }),
        })

        const isOk = resp.ok
        let errorMsg = ''
        if (!isOk) {
          errorMsg = `HTTP ${resp.status}`
        }

        if (isOk) successes++
        else errors++

        // Grava / atualiza em crm_contact_status
        try {
          const filterStr = c.email
            ? `contact_email = "${c.email.replace(/"/g, '\\"')}"`
            : `contact_name = "${c.name.replace(/"/g, '\\"')}"`

          const existingList = await pb.collection('crm_contact_status').getList(1, 1, {
            filter: filterStr,
            requestKey: null,
          })

          const statusPayload = {
            user: c.userId || undefined,
            contact_name: c.name,
            contact_email: c.email || undefined,
            contact_phone: c.phone || undefined,
            contact_type: c.type,
            sync_status: isOk ? 'sincronizado' : 'erro',
            last_sync_at: new Date().toISOString(),
            last_error: errorMsg || undefined,
            integration_id: integrationId,
          }

          if (existingList.items.length > 0) {
            await pb
              .collection('crm_contact_status')
              .update(existingList.items[0].id, statusPayload, {
                requestKey: null,
              })
          } else {
            await pb.collection('crm_contact_status').create(statusPayload, { requestKey: null })
          }
        } catch (dbErr) {
          console.warn('[crm_contact_status] Falha ao persistir status do contato:', dbErr)
        }
      } catch (err: any) {
        errors++
      }

      onProgress?.(successes + errors, total, successes, errors)
    }

    // Rate limit respeitoso entre lotes (150ms)
    await new Promise((r) => setTimeout(r, 150))
  }

  return { total, successes, errors }
}

export async function listCrmIntegrations(): Promise<CrmIntegration[]> {
  try {
    const list = await pb.collection('crm_integrations').getFullList<CrmIntegration>({
      sort: '-created',
    })
    return list.map((item) => {
      let events: string[] = []
      if (Array.isArray(item.events_enabled)) {
        events = item.events_enabled
      } else if (typeof item.events_enabled === 'string' && item.events_enabled) {
        try {
          events = JSON.parse(item.events_enabled)
        } catch {
          events = []
        }
      }

      let headers: CrmCustomHeader[] = []
      if (Array.isArray(item.custom_headers)) {
        headers = item.custom_headers
      } else if (typeof item.custom_headers === 'string' && item.custom_headers) {
        try {
          headers = JSON.parse(item.custom_headers)
        } catch {
          headers = []
        }
      }

      let mapping: Record<string, string> = {}
      if (item.field_mapping && typeof item.field_mapping === 'object') {
        mapping = item.field_mapping
      } else if (typeof item.field_mapping === 'string' && item.field_mapping) {
        try {
          mapping = JSON.parse(item.field_mapping)
        } catch {
          mapping = {}
        }
      }

      return {
        ...item,
        events_enabled: events,
        custom_headers: headers,
        field_mapping: mapping,
        http_method: item.http_method || 'POST',
        payload_format: item.payload_format || 'flat_json',
      }
    })
  } catch (err) {
    console.warn('[crmIntegrationService] Erro ao listar integrações:', err)
    return []
  }
}

export async function saveCrmIntegration(
  data: Partial<CrmIntegration> & { id?: string },
): Promise<CrmIntegration> {
  const payload: any = {
    name: data.name,
    provider: data.provider || 'webhook',
    endpoint_url: data.endpoint_url,
    http_method: data.http_method || 'POST',
    custom_headers: data.custom_headers || [],
    payload_format: data.payload_format || 'flat_json',
    field_mapping: data.field_mapping || {},
    api_key_hint: data.api_key_hint || '',
    auth_header_name: data.auth_header_name || 'Authorization',
    auth_header_prefix: data.auth_header_prefix || 'Bearer',
    active: Boolean(data.active),
    events_enabled:
      data.events_enabled && data.events_enabled.length > 0
        ? data.events_enabled
        : [
            'lead_novo',
            'lead_qualificado',
            'compra_aprovada',
            'matricula',
            'post_publicado',
            'curso_concluido',
            'quiz_concluido',
            'certificado_emitido',
          ],
    mask_phone: Boolean(data.mask_phone),
  }

  if (data.id) {
    return await pb.collection('crm_integrations').update<CrmIntegration>(data.id, payload)
  }
  return await pb.collection('crm_integrations').create<CrmIntegration>(payload)
}

export async function deleteCrmIntegration(id: string): Promise<boolean> {
  try {
    await pb.collection('crm_integrations').delete(id)
    return true
  } catch {
    return false
  }
}

export interface CrmDispatchResult {
  success: boolean
  dispatched: number
  results: Array<{
    integration_id: string
    integration_name: string
    endpoint: string
    http_method?: string
    status_code: number
    response_time_ms?: number
    success: boolean
    error?: string | null
  }>
}

export async function sendTestLeadToCrm(
  integrationId: string,
  apiKeyOverride?: string,
  eventType: string = 'compra_aprovada',
): Promise<CrmDispatchResult> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const response = await fetch(`${baseUrl}/backend/v1/crm/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      integration_id: integrationId,
      is_test: true,
      event_type: eventType,
      api_key: apiKeyOverride || undefined,
      payload: {
        id: 'teste_crm_' + Date.now(),
        nome: 'Aluno Demonstração MudarCurso',
        email: 'aluno.demo@mudarcurso.com.br',
        whatsapp: '69992680811',
        telefone: '69992680811',
        score: 95,
        score_tier: 'Muito Quente',
        curso_interesse: 'Informática Essencial & Carreiras Digitais',
        curso_nome: 'Formação Completa em Tecnologia',
        origem: 'teste_painel_admin',
        utm_source: 'portal_admin',
        utm_medium: 'crm_webhook_test',
        utm_campaign: 'validacao_webhook_2026',
        valor: 497,
        status_pagamento: 'CONFIRMED',
        quiz_titulo: 'Simulado de Conhecimentos Gerais & Raciocínio Lógico',
        quiz_resultado: 'Designer Digital & Multimídia (90% de acertos)',
        avaliacao_nota: 10,
        post_titulo: 'Como iniciar no mercado criativo em 2026',
        dias_inativo: eventType === 'aluno_inativo_30d' ? 30 : 14,
      },
    }),
  })

  if (!response.ok) {
    throw new Error(`Falha no envio do teste (HTTP ${response.status})`)
  }
  return await response.json()
}

export interface CrmPingResult {
  success: boolean
  status_code: number
  response_time_ms: number
  friendly_message: string
  response_sample?: string
}

export async function pingCrmWebhook(params: {
  endpoint_url: string
  http_method?: 'POST' | 'PUT'
  auth_header_name?: string
  auth_header_prefix?: string
  api_key?: string
  custom_headers?: CrmCustomHeader[]
}): Promise<CrmPingResult> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const response = await fetch(`${baseUrl}/backend/v1/crm/ping`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  if (!response.ok) {
    throw new Error(`Falha ao testar conectividade (HTTP ${response.status})`)
  }
  return await response.json()
}

export async function listCrmLogs(limit = 100): Promise<CrmLogRecord[]> {
  try {
    const records = await pb.collection('crm_logs').getList<CrmLogRecord>(1, limit, {
      sort: '-created',
      requestKey: null,
    })
    return records.items
  } catch (err) {
    console.warn('[crmIntegrationService] Erro ao listar logs:', err)
    return []
  }
}

export async function resendCrmLog(logId: string): Promise<{ success: boolean; message: string }> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const response = await fetch(`${baseUrl}/backend/v1/crm/resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ log_id: logId }),
  })
  if (!response.ok) {
    throw new Error(`Falha ao reenviar evento (HTTP ${response.status})`)
  }
  return await response.json()
}

/**
 * Despacha um evento genérico para o webhook do CRM via /backend/v1/crm/dispatch
 */
export async function dispatchCrmEvent(
  eventType: string,
  payload: Record<string, any>,
): Promise<CrmDispatchResult> {
  // Sincroniza eventos de conversão de CRM com os pixels de marketing configurados
  try {
    if (
      eventType === 'matricula' ||
      eventType === 'matricula_paga' ||
      eventType === 'matricula_curso'
    ) {
      void multiPlatformAdsService.trackCourseEnrollment({
        courseId: String(payload.curso_id || payload.courseId || ''),
        courseTitle: String(payload.curso_nome || payload.courseTitle || 'Matrícula MudarCurso'),
        price: Number(payload.valor || payload.price || payload.amount || 0),
      })
    } else if (
      eventType === 'compra_aprovada' ||
      eventType === 'venda' ||
      eventType === 'pedido_pago'
    ) {
      void multiPlatformAdsService.trackPurchase({
        transactionId: String(
          payload.transacao_id || payload.order_id || payload.id || `tx_${Date.now()}`,
        ),
        value: Number(payload.valor || payload.value || payload.amount || 0),
        currency: 'BRL',
        productTitle: String(
          payload.produto_nome || payload.productTitle || payload.curso_nome || 'Curso / Produto',
        ),
        paymentMethod: payload.forma_pagamento || payload.paymentMethod,
      })
    } else if (
      eventType === 'lead_novo' ||
      eventType === 'lead_qualificado' ||
      eventType === 'lead'
    ) {
      void multiPlatformAdsService.trackLead({
        source: String(payload.origem || payload.channel || 'crm_lead'),
        title: String(payload.nome || payload.name || 'Novo Lead'),
        value: Number(payload.valor || payload.score || 0),
      })
    } else if (eventType === 'certificado_emitido' || eventType === 'certificado') {
      void multiPlatformAdsService.trackCertificateIssued({
        courseTitle: String(payload.curso_nome || payload.courseTitle || 'Curso'),
        certificateCode: String(payload.codigo_certificado || payload.certificateCode || 'CERT'),
        studentName: String(payload.aluno_nome || payload.studentName || ''),
      })
    } else if (eventType === 'curso_concluido') {
      void multiPlatformAdsService.trackCourseCompleted({
        courseId: String(payload.curso_id || payload.courseId || ''),
        courseTitle: String(payload.curso_nome || payload.courseTitle || ''),
      })
    }
  } catch (pixelErr) {
    console.warn('[CRM Marketing Sync] Erro não-bloqueante ao sincronizar pixels de ads:', pixelErr)
  }

  // Dispara também para o webhook direto configurado na Central de Integrações (crm_webhook_url)
  try {
    const { dispatchCrmWebhookEvent } = await import('@/services/centralIntegracoesService')
    void dispatchCrmWebhookEvent(eventType, payload)
  } catch (directErr) {
    console.debug('[CRM] Erro ao despachar webhook direto:', directErr)
  }

  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const response = await fetch(`${baseUrl}/backend/v1/crm/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      event_type: eventType,
      payload,
    }),
  })
  if (!response.ok) {
    throw new Error(`Falha ao disparar evento CRM (HTTP ${response.status})`)
  }
  return await response.json()
}

export const crmIntegrationService = {
  listCrmIntegrations,
  saveCrmIntegration,
  deleteCrmIntegration,
  sendTestLeadToCrm,
  pingCrmWebhook,
  listCrmLogs,
  resendCrmLog,
  dispatchEvent: dispatchCrmEvent,
  dispatchCrmEvent,
  listCrmContactStatuses,
  syncBatchContactsToCrm,
}
