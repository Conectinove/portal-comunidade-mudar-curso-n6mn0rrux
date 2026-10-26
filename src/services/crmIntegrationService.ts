import pb from '@/lib/pocketbase/client'

export interface CrmIntegration {
  id: string
  name: string
  provider?: string
  endpoint_url: string
  api_key_hint?: string
  auth_header_name?: string
  auth_header_prefix?: string
  active: boolean
  events_enabled: string[] // ["lead_novo", "lead_qualificado", "venda", "matricula"]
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
      return { ...item, events_enabled: events }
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
    api_key_hint: data.api_key_hint || '',
    auth_header_name: data.auth_header_name || 'Authorization',
    auth_header_prefix: data.auth_header_prefix || 'Bearer',
    active: Boolean(data.active),
    events_enabled: data.events_enabled || ['lead_novo', 'lead_qualificado', 'venda', 'matricula'],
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
    status_code: number
    success: boolean
    error?: string | null
  }>
}

export async function sendTestLeadToCrm(
  integrationId: string,
  apiKeyOverride?: string,
): Promise<CrmDispatchResult> {
  const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
  const response = await fetch(`${baseUrl}/backend/v1/crm/dispatch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      integration_id: integrationId,
      is_test: true,
      event_type: 'lead_qualificado',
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
      },
    }),
  })

  if (!response.ok) {
    throw new Error(`Falha no envio do teste (HTTP ${response.status})`)
  }
  return await response.json()
}
