import pb from '@/lib/pocketbase/client'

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
  { key: 'lead_novo', label: 'Novo Lead', desc: 'Disparado ao captar qualquer lead' },
  {
    key: 'lead_qualificado',
    label: 'Lead Qualificado (Score ≥ 70)',
    desc: 'Leads quentes ou muito quentes',
  },
  {
    key: 'venda',
    label: 'Venda Confirmada / Checkout',
    desc: 'Ao abrir checkout ou registrar intenção de compra',
  },
  { key: 'matricula', label: 'Matrícula Paga', desc: 'Ao confirmar pagamento do curso (R$ 497)' },
  {
    key: 'conta_criada',
    label: 'Conta Criada',
    desc: 'Novo cadastro de aluno ou membro no portal',
  },
  {
    key: 'quiz_vocacional_concluido',
    label: 'Quiz Vocacional Concluído',
    desc: 'Ao concluir teste de aptidão profissional',
  },
  {
    key: 'feedback_curso_recebido',
    label: 'Feedback / Avaliação Recebida',
    desc: 'Nota de aula ou avaliação de curso',
  },
  {
    key: 'post_compartilhado',
    label: 'Post Compartilhado',
    desc: 'Ao compartilhar publicação nos canais sociais',
  },
]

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
        : ['lead_novo', 'lead_qualificado', 'venda', 'matricula'],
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
  eventType: string = 'lead_qualificado',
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
        id: 'teste_lead_123',
        nome: 'Lead Demonstração MudarCurso',
        email: 'aluno.demo@exemplo.com.br',
        whatsapp: '69992680811',
        score: 95,
        score_tier: 'Muito Quente',
        curso_interesse: 'Informática Essencial & Carreiras Digitais',
        origem: 'teste_painel_admin',
        utm_source: 'meta_ads',
        utm_medium: 'cpc',
        utm_campaign: 'matriculas_abertas_2026',
        valor: 497,
        quiz_resultado: 'Designer Digital & Multimídia',
        avaliacao_nota: 10,
        post_titulo: 'Como iniciar no mercado criativo em 2026',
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
