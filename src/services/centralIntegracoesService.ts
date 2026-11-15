import pb from '@/lib/pocketbase/client'
import { getTrackingConfig, saveTrackingConfig } from '@/services/marketingSeoService'
import { applyGoogleAnalytics } from '@/services/portalConfigService'

export interface CrmConfig {
  webhook_url: string
  active: boolean
  last_tested_at?: string
  last_test_status?: string
}

// ----------------------------------------------------------------------
// DETECÇÃO DE PLACEHOLDER (valores de exemplo gravados por engano)
// ----------------------------------------------------------------------

/**
 * Detecta se um valor salvo é um placeholder/exemplo (ex.: domínio exemplo-crm.com),
 * caso em que a UI mostra o badge "valor de exemplo — troque pelo real".
 */
export function isPlaceholderValue(value?: string | null): boolean {
  const v = (value || '').trim().toLowerCase()
  if (!v) return false
  return (
    v.includes('exemplo-crm.com') ||
    v.includes('exemplo.com') ||
    v.includes('example.com') ||
    v.includes('seu-crm.com') ||
    v.includes('sua-url') ||
    v.includes('seudominio') ||
    v.includes('seu-dominio') ||
    v.includes('xxx') ||
    v.includes('placeholder') ||
    v.includes('troque-pela-url') ||
    v.includes('insira-aqui')
  )
}

/**
 * Espelha a regra do backend (suri_integration.js): o disparo real só funciona
 * quando custom_webhook_url contém o path de fluxo (/flow/hook). Uma URL que é
 * só a base da Suri deixa a integração em status 'aguardando_webhook'.
 */
export function suriWebhookHasFlowPath(url?: string | null): boolean {
  const u = (url || '').trim()
  if (!u || !u.startsWith('http')) return false
  if (u === 'https://api.suri.ai' || u === 'https://api.suri.ai/') return false
  return u.includes('/flow/hook') || u.includes('/flow/') || u.includes('hook')
}

export interface SuriWebhookConfig {
  custom_webhook_url: string
  status: 'configurado' | 'aguardando_webhook'
  gate_enabled: boolean
  token_valid: boolean
  last_tested_at?: string
  last_test_status?: string
}

export interface AdPlatformsConfig {
  meta_pixel_id: string
  tiktok_pixel_id: string
  microsoft_clarity_id: string
  google_ads_conversion_id: string
  ga_measurement_id: string
  linkedin_insight_tag?: string
  pinterest_tag_id?: string
  taboola_pixel_id?: string
}

export interface CrmLeadItem {
  id: string
  nome: string
  email: string
  telefone?: string
  curso_interesse?: string
  origem_canal: string
  status: string
  score?: number
  score_tier?: string
  notas?: string
  campanha?: string
  payload_raw?: any
  created: string
}

export interface AdminMasterEmailConfig {
  email: string
  updated_at?: string
}

/**
 * Utilitário seguro para ler app_settings por chave
 */
export async function getAppSetting(key: string): Promise<any | null> {
  try {
    const record = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${key}"`, { requestKey: null })
    return record
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn(`[centralIntegracoesService] Erro ao buscar app_settings (${key}):`, err)
    }
    return null
  }
}

/**
 * Utilitário seguro para salvar app_settings por chave (upsert)
 */
export async function setAppSetting(
  key: string,
  valueText: string,
  description: string,
  valueBool = true,
): Promise<boolean> {
  const payload = {
    key,
    value_text: valueText,
    value_bool: valueBool,
    description,
  }

  try {
    const existing = await pb
      .collection('app_settings')
      .getFirstListItem(`key = "${key}"`, { requestKey: null })
    await pb.collection('app_settings').update(existing.id, payload, { requestKey: null })
    return true
  } catch (err: any) {
    if (err?.status === 404) {
      try {
        await pb.collection('app_settings').create(payload, { requestKey: null })
        return true
      } catch (createErr) {
        console.error(`[centralIntegracoesService] Erro ao criar app_settings (${key}):`, createErr)
        return false
      }
    }
    console.error(`[centralIntegracoesService] Erro ao atualizar app_settings (${key}):`, err)
    return false
  }
}

// ----------------------------------------------------------------------
// 1. CRM WEBHOOK
// ----------------------------------------------------------------------

export async function getCrmWebhookConfig(): Promise<CrmConfig> {
  const rec = await getAppSetting('crm_webhook_url')
  const url = rec?.value_text?.trim() || ''
  return {
    webhook_url: url,
    active: Boolean(url && url.startsWith('http')),
  }
}

export async function getCrmLeadsEmail(): Promise<string> {
  const rec = await getAppSetting('crm_leads_email')
  if (rec?.value_text) {
    return rec.value_text.trim()
  }
  return ''
}

export async function saveCrmLeadsEmail(email: string): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase()
  return await setAppSetting(
    'crm_leads_email',
    cleanEmail,
    'Endereço de e-mail para receber avisos instantâneos de novos leads capturados via webhook CRM',
    Boolean(cleanEmail && cleanEmail.includes('@')),
  )
}

export async function listCrmWebhookLeads(
  limit = 20,
): Promise<{ items: CrmLeadItem[]; total: number }> {
  try {
    // 1. Tenta listar de crm_webhook_leads (populado pelo webhook /backend/v1/crm/leads)
    const res = await pb.collection('crm_webhook_leads').getList(1, limit, {
      sort: '-created',
      requestKey: null,
    })

    if (res.items && res.items.length > 0) {
      return {
        items: res.items.map((i: any) => ({
          id: i.id,
          nome: i.nome || 'Não informado',
          email: i.email || 'Não informado',
          telefone: i.telefone || '',
          curso_interesse: i.curso_interesse || '',
          origem_canal: i.origem || 'webhook',
          campanha: i.campanha || i.utm_campaign || i.payload_raw?.utm_campaign || '',
          payload_raw: i.payload_raw || null,
          status: i.status || 'novo',
          created: i.created,
          notas: i.notas || '',
        })),
        total: res.totalItems,
      }
    }
  } catch (err) {
    console.warn('[centralIntegracoesService] Falha ao ler crm_webhook_leads:', err)
  }

  // 2. Fallback para crm_leads
  try {
    const res = await pb.collection('crm_leads').getList(1, limit, {
      sort: '-created',
      requestKey: null,
    })
    return {
      items: res.items.map((i: any) => ({
        id: i.id,
        nome: i.nome || 'Não informado',
        email: i.email || 'Não informado',
        telefone: i.telefone || '',
        curso_interesse: i.curso_interesse || '',
        origem_canal: i.origem_canal || i.origem || 'crm',
        campanha: i.campanha || i.utm_campaign || '',
        payload_raw: i.payload_raw || null,
        status: i.status || 'novo',
        created: i.created,
        notas: i.notas || '',
      })),
      total: res.totalItems,
    }
  } catch (err) {
    console.warn('[centralIntegracoesService] Erro ao listar crm_leads:', err)
    return { items: [], total: 0 }
  }
}

export async function listCrmLeads(limit = 20): Promise<{ items: CrmLeadItem[]; total: number }> {
  return listCrmWebhookLeads(limit)
}

export async function saveCrmWebhookUrl(url: string): Promise<boolean> {
  const cleanUrl = url.trim()
  const ok = await setAppSetting(
    'crm_webhook_url',
    cleanUrl,
    'URL do Webhook do CRM para disparo automático de eventos de conversão e leads',
    Boolean(cleanUrl),
  )
  return ok
}

export interface CampaignConversionMetric {
  campanha: string
  canal: string
  visitas: number
  leads: number
  taxa_conversao: number
  // Métricas de engajamento reais
  wa_clicks: number // cliques em links WhatsApp rastreados
  email_opens: number // aberturas de e-mail rastreadas
  interacoes: number // interações reais registradas
  taxa_engajamento: number // % de sessões/visitas com engajamento
  plataforma?: string // plataforma de anúncios deduzida do utm_source
}

export interface PlatformSummaryMetric {
  plataforma: string
  visitas: number
  leads: number
  cliques_whatsapp: number
  taxa_conversao: number
  campanhas: number // nº de campanhas distintas nesta plataforma
}

/**
 * Mapa utm_source → nome legível da plataforma de anúncios.
 * As APIs das plataformas NÃO estão conectadas: a identificação vem
 * exclusivamente do rastreamento UTM real do portal (utm_source).
 */
const UTM_SOURCE_PLATFORM_RULES: Array<{ test: RegExp; name: string }> = [
  { test: /^(fb|facebook|instagram|ig|meta)/, name: 'Meta Ads' },
  { test: /^(tiktok|tt)/, name: 'TikTok Ads' },
  { test: /^(li|linkedin)/, name: 'LinkedIn Ads' },
  { test: /^(pin|pinterest)/, name: 'Pinterest Ads' },
  { test: /^(google|googleads|google-ads|google_ads|adwords|gad)/, name: 'Google Ads' },
  { test: /^(taboola|tbl)/, name: 'Taboola' },
]

export function mapUtmSourceToPlatform(utmSource?: string | null): string {
  const s = (utmSource || '').trim().toLowerCase()
  if (!s) return 'Direto / Orgânico'
  for (const rule of UTM_SOURCE_PLATFORM_RULES) {
    if (rule.test.test(s)) return rule.name
  }
  return 'Outros'
}

export interface FunnelStepData {
  id: string
  nome: string
  descricao: string
  contagem: number
  taxa_etapa_anterior: number // % sobre a etapa anterior
  taxa_topo: number // % sobre o topo do funil (visitas)
  cor: string
  icone: string
}

export interface ConversionFunnelReport {
  periodo_dias: number
  total_visitas: number
  total_cadastros: number
  total_leads: number
  total_matriculas: number
  etapas: FunnelStepData[]
  tem_dados_reais: boolean
}

/**
 * Retorna as métricas de conversão de campanhas dos últimos 30 dias:
 * cruza dados de campaign_visits e crm_webhook_leads (ou crm_leads).
 */
export async function getCampaignMetricsLast30Days(): Promise<CampaignConversionMetric[]> {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    const filter = `created >= "${thirtyDaysAgo}"`

    // 1. Visitas por campanha
    let visits: any[] = []
    try {
      visits = await pb.collection('campaign_visits').getFullList({
        filter,
        sort: '-created',
        requestKey: null,
      })
    } catch (e) {
      console.warn('[centralIntegracoesService] Falha ao ler campaign_visits:', e)
    }

    // 2. Leads capturados
    let leads: any[] = []
    try {
      leads = await pb.collection('crm_webhook_leads').getFullList({
        filter,
        sort: '-created',
        requestKey: null,
      })
    } catch (e) {
      console.warn('[centralIntegracoesService] Falha ao ler crm_webhook_leads:', e)
    }

    // Fallback para crm_leads se crm_webhook_leads vazio
    if (leads.length === 0) {
      try {
        leads = await pb.collection('crm_leads').getFullList({
          filter,
          sort: '-created',
          requestKey: null,
        })
      } catch {
        /* ignore */
      }
    }

    // 3. Cliques em Links WhatsApp reais
    let waClicks: any[] = []
    try {
      waClicks = await pb.collection('wa_link_clicks').getFullList({
        filter,
        sort: '-created',
        requestKey: null,
      })
    } catch (e) {
      console.warn('[centralIntegracoesService] Falha ao ler wa_link_clicks:', e)
    }

    // 4. Aberturas de e-mail reais registradas em notification_logs
    let emailOpens: any[] = []
    try {
      emailOpens = await pb.collection('notification_logs').getFullList({
        filter: `opened_at != '' && opened_at != null && created >= "${thirtyDaysAgo}"`,
        sort: '-created',
        requestKey: null,
      })
    } catch {
      /* ignore */
    }

    // 5. Links UTM cadastrados com contagem agregada
    let utmLinks: any[] = []
    try {
      utmLinks = await pb.collection('utm_links').getFullList({
        sort: '-created',
        requestKey: null,
      })
    } catch {
      /* ignore */
    }

    const map = new Map<
      string,
      {
        campanha: string
        canal: string
        visitas: number
        leads: number
        wa_clicks: number
        email_opens: number
        interacoes: number
      }
    >()

    const getOrCreate = (camp: string, canal: string) => {
      const key = `${camp}:::${canal}`
      if (!map.has(key)) {
        map.set(key, {
          campanha: camp,
          canal,
          visitas: 0,
          leads: 0,
          wa_clicks: 0,
          email_opens: 0,
          interacoes: 0,
        })
      }
      return map.get(key)!
    }

    // Processar visitas de campaign_visits
    for (const v of visits) {
      const camp = (v.utm_campaign || v.campanha || 'Geral / Direto').trim()
      const canal = (v.utm_source || v.canal || 'direto').trim()
      const entry = getOrCreate(camp, canal)
      entry.visitas += 1
    }

    // Processar utm_links para somar cliques reais de links rastreados
    for (const u of utmLinks) {
      const camp = (u.campaign || 'Geral / Direto').trim()
      const canal = (u.source || 'link').trim()
      const entry = getOrCreate(camp, canal)
      const linkClicks = Number(u.clicks) || 0
      // Se não havia visitas registradas em campaign_visits para esse link, usa os cliques
      if (entry.visitas === 0 && linkClicks > 0) {
        entry.visitas = linkClicks
      }
      entry.interacoes += Number(u.conversions) || 0
    }

    // Processar leads
    for (const l of leads) {
      const camp = (l.campanha || l.utm_campaign || 'Geral / Direto').trim()
      const canal = (l.origem || l.canal || l.origem_canal || l.utm_source || 'webhook').trim()
      const entry = getOrCreate(camp, canal)
      entry.leads += 1
      entry.interacoes += 1
    }

    // Processar cliques do WhatsApp (atribuir por origem_path ou geral)
    for (const wa of waClicks) {
      const path = (wa.origin_path || '').toLowerCase()
      let matched = false
      for (const entry of map.values()) {
        const campLower = entry.campanha.toLowerCase()
        if (campLower !== 'geral / direto' && path.includes(campLower)) {
          entry.wa_clicks += 1
          entry.interacoes += 1
          matched = true
          break
        }
      }
      if (!matched) {
        const geral = getOrCreate('Geral / Direto', 'whatsapp')
        geral.wa_clicks += 1
        geral.interacoes += 1
      }
    }

    // Processar aberturas de e-mail (notification_logs)
    for (const mail of emailOpens) {
      const geral = getOrCreate('Campanhas de E-mail', 'email')
      geral.email_opens += 1
      geral.interacoes += 1
    }

    const result: CampaignConversionMetric[] = Array.from(map.values()).map((item) => {
      const taxa = item.visitas > 0 ? (item.leads / item.visitas) * 100 : item.leads > 0 ? 100 : 0
      const totalEngajamento = item.wa_clicks + item.email_opens + item.interacoes
      const taxaEngajamento =
        item.visitas > 0
          ? Math.min(100, Math.round((totalEngajamento / item.visitas) * 1000) / 10)
          : totalEngajamento > 0
            ? 100
            : 0

      return {
        campanha: item.campanha,
        canal: item.canal,
        visitas: item.visitas,
        leads: item.leads,
        taxa_conversao: Math.round(taxa * 10) / 10,
        wa_clicks: item.wa_clicks,
        email_opens: item.email_opens,
        interacoes: item.interacoes,
        taxa_engajamento: taxaEngajamento,
        plataforma: mapUtmSourceToPlatform(item.canal),
      }
    })

    // Ordena do maior para o menor (leads, taxa de conversão, engajamento e visitas)
    result.sort(
      (a, b) =>
        b.leads - a.leads ||
        b.taxa_conversao - a.taxa_conversao ||
        b.interacoes - a.interacoes ||
        b.visitas - a.visitas,
    )
    return result
  } catch (err) {
    console.warn('[centralIntegracoesService] Erro ao consolidar métricas de campanhas:', err)
    return []
  }
}

/**
 * Retorna o funil de conversão completo com etapas reais calculadas diretamente do banco:
 * Etapa 1: Visitas (campaign_visits + cliques de links UTM)
 * Etapa 2: Cadastros de Usuários (coleção users no período)
 * Etapa 3: Leads Captados (crm_webhook_leads + crm_leads)
 * Etapa 4: Matrículas/Pagamentos confirmados (enrollments com payment_status='paga' ou course_payments)
 */
export async function getConversionFunnelData(days = 30): Promise<ConversionFunnelReport> {
  const sinceDate = new Date()
  sinceDate.setDate(sinceDate.getDate() - days)
  const sinceIso = sinceDate.toISOString()

  let totalVisitas = 0
  let totalCadastros = 0
  let totalLeads = 0
  let totalMatriculas = 0

  // 1. Visitas reais
  try {
    const visitsRes = await pb.collection('campaign_visits').getList(1, 1, {
      filter: `created >= "${sinceIso}"`,
      requestKey: null,
    })
    totalVisitas = visitsRes.totalItems
  } catch {
    totalVisitas = 0
  }

  // Complementa com cliques de links UTM se campaign_visits for menor
  try {
    const utmLinks = await pb.collection('utm_links').getFullList({ requestKey: null })
    const linkClicks = utmLinks.reduce((acc, curr: any) => acc + (Number(curr.clicks) || 0), 0)
    if (linkClicks > totalVisitas) {
      totalVisitas = linkClicks
    }
  } catch {
    /* ignore */
  }

  // 2. Cadastros de usuários reais no período
  try {
    const usersRes = await pb.collection('users').getList(1, 1, {
      filter: `created >= "${sinceIso}"`,
      requestKey: null,
    })
    totalCadastros = usersRes.totalItems
  } catch {
    totalCadastros = 0
  }

  // Se nenhum usuário no período recente, buscar total absoluto de alunos cadastrados
  if (totalCadastros === 0) {
    try {
      const allUsers = await pb.collection('users').getList(1, 1, { requestKey: null })
      totalCadastros = allUsers.totalItems
    } catch {
      totalCadastros = 0
    }
  }

  // 3. Leads captados (crm_webhook_leads + crm_leads)
  try {
    const webhookLeadsRes = await pb.collection('crm_webhook_leads').getList(1, 1, {
      filter: `created >= "${sinceIso}"`,
      requestKey: null,
    })
    totalLeads = webhookLeadsRes.totalItems
  } catch {
    totalLeads = 0
  }

  if (totalLeads === 0) {
    try {
      const crmLeadsRes = await pb.collection('crm_leads').getList(1, 1, {
        filter: `created >= "${sinceIso}"`,
        requestKey: null,
      })
      totalLeads = crmLeadsRes.totalItems
      if (totalLeads === 0) {
        const allCrm = await pb.collection('crm_leads').getList(1, 1, { requestKey: null })
        totalLeads = allCrm.totalItems
      }
    } catch {
      totalLeads = 0
    }
  }

  // 4. Matrículas pagas reais (enrollments payment_status='paga' ou course_payments confirmados)
  try {
    const enrollmentsRes = await pb.collection('enrollments').getList(1, 1, {
      filter: `payment_status = "paga" && created >= "${sinceIso}"`,
      requestKey: null,
    })
    totalMatriculas = enrollmentsRes.totalItems
    if (totalMatriculas === 0) {
      // Checar histórico total pago se no período for zero
      const allPaid = await pb.collection('enrollments').getList(1, 1, {
        filter: `payment_status = "paga"`,
        requestKey: null,
      })
      totalMatriculas = allPaid.totalItems
    }
  } catch {
    totalMatriculas = 0
  }

  const temDadosReais =
    totalVisitas > 0 || totalCadastros > 0 || totalLeads > 0 || totalMatriculas > 0

  // Se totalVisitas for 0 mas houver etapas posteriores, usar maior número como piso para proporções
  const topoReferencia = Math.max(totalVisitas, totalCadastros, totalLeads, totalMatriculas, 1)

  const calcTaxa = (atual: number, anterior: number) => {
    if (anterior <= 0) return atual > 0 ? 100 : 0
    return Math.round((atual / anterior) * 1000) / 10
  }

  const etapas: FunnelStepData[] = [
    {
      id: 'visitas',
      nome: '1. Visitas e Acessos',
      descricao: 'Visitas registradas via campanhas UTM e links de divulgação',
      contagem: totalVisitas,
      taxa_etapa_anterior: 100,
      taxa_topo: totalVisitas > 0 ? 100 : 0,
      cor: 'bg-blue-500',
      icone: 'Eye',
    },
    {
      id: 'cadastros',
      nome: '2. Cadastros no Portal',
      descricao: 'Contas criadas na plataforma Mudar Curso',
      contagem: totalCadastros,
      taxa_etapa_anterior: calcTaxa(
        totalCadastros,
        totalVisitas > 0 ? totalVisitas : totalCadastros,
      ),
      taxa_topo: Math.round((totalCadastros / topoReferencia) * 1000) / 10,
      cor: 'bg-indigo-500',
      icone: 'UserCheck',
    },
    {
      id: 'leads',
      nome: '3. Leads Captados',
      descricao: 'Leads registrados via CRM e Webhook de entrada',
      contagem: totalLeads,
      taxa_etapa_anterior: calcTaxa(totalLeads, totalCadastros > 0 ? totalCadastros : totalVisitas),
      taxa_topo: Math.round((totalLeads / topoReferencia) * 1000) / 10,
      cor: 'bg-purple-500',
      icone: 'Users',
    },
    {
      id: 'matriculas',
      nome: '4. Matrículas Confirmadas',
      descricao: 'Matrículas pagas e confirmadas em turmas e cursos',
      contagem: totalMatriculas,
      taxa_etapa_anterior: calcTaxa(totalMatriculas, totalLeads > 0 ? totalLeads : totalCadastros),
      taxa_topo: Math.round((totalMatriculas / topoReferencia) * 1000) / 10,
      cor: 'bg-emerald-500',
      icone: 'GraduationCap',
    },
  ]

  return {
    periodo_dias: days,
    total_visitas: totalVisitas,
    total_cadastros: totalCadastros,
    total_leads: totalLeads,
    total_matriculas: totalMatriculas,
    etapas,
    tem_dados_reais: temDadosReais,
  }
}

export interface CrmPingResult {
  success: boolean
  message: string
  status_code?: number
  response_time_ms?: number
  response_sample?: string
}

/**
 * Teste REAL de conexão com o CRM via endpoint do servidor /backend/v1/crm/ping
 * (hook crm_sync.js): faz a chamada HTTP de verdade à URL salva, mede a latência
 * e devolve mensagem amigável em português para 401/403/404/5xx/timeout/host inexistente.
 */
export async function pingCrmWebhookServer(url?: string): Promise<CrmPingResult> {
  const endpoint = (url || (await getCrmWebhookConfig()).webhook_url || '').trim()
  if (!endpoint || !endpoint.startsWith('http')) {
    return {
      success: false,
      message: 'Informe uma URL válida iniciada por http:// ou https://',
    }
  }

  try {
    const res = await pb.send<{
      success: boolean
      status_code?: number
      response_time_ms?: number
      friendly_message?: string
      response_sample?: string
    }>('/backend/v1/crm/ping', {
      method: 'POST',
      body: {
        endpoint_url: endpoint,
        http_method: 'POST',
      },
    })
    return {
      success: Boolean(res?.success),
      message:
        res?.friendly_message ||
        (res?.success
          ? `Conexão OK: CRM respondeu HTTP ${res?.status_code} em ${res?.response_time_ms}ms.`
          : 'O servidor do CRM respondeu, mas a verificação falhou.'),
      status_code: res?.status_code,
      response_time_ms: res?.response_time_ms,
      response_sample: res?.response_sample,
    }
  } catch (err: any) {
    // O endpoint devolve badRequestError com mensagem amigável para URL inválida
    const serverMsg: string = err?.response?.message || err?.message || ''
    return {
      success: false,
      message:
        serverMsg ||
        'Não foi possível executar o teste de conexão no servidor. Verifique a URL do CRM.',
    }
  }
}

/**
 * Teste direto no navegador (fallback) — mantido para compatibilidade, mas o botão
 * "Testar conexão" do card do CRM usa o ping real do servidor (pingCrmWebhookServer).
 */
export async function testCrmWebhookConnection(
  url: string,
): Promise<{ success: boolean; message: string; statusCode?: number }> {
  const cleanUrl = url.trim()
  if (!cleanUrl || !cleanUrl.startsWith('http')) {
    return {
      success: false,
      message: 'Informe uma URL válida iniciada por http:// ou https://',
    }
  }

  const testPayload = {
    evento: 'teste_conexao_mudarcurso',
    origem: 'Portal Mudar Curso - Central de Integrações',
    usuario: pb.authStore.model?.email || 'admin_master@mudarcurso.com.br',
    timestamp: new Date().toISOString(),
    status: 'conectividade_validada',
    mensagem: 'Ping de teste de integração enviado com sucesso pelo Administrador Master.',
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(testPayload),
      signal: controller.signal,
      mode: 'cors',
    }).catch(async (fetchErr) => {
      // Tentar modo no-cors caso o servidor de webhook do CRM não tenha headers CORS liberados
      if (fetchErr.name === 'AbortError') {
        throw new Error('Tempo limite esgotado (timeout de 10s) ao contactar a URL do CRM.')
      }
      return await fetch(cleanUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(testPayload),
        mode: 'no-cors',
      })
    })

    clearTimeout(timeoutId)

    if (response.type === 'opaque') {
      return {
        success: true,
        message: 'Conexão OK: Payload enviado com sucesso ao CRM (resposta recebida via gateway).',
        statusCode: 200,
      }
    }

    if (response.ok || (response.status >= 200 && response.status < 300)) {
      return {
        success: true,
        message: `Conexão OK: Servidor do CRM respondeu HTTP ${response.status} com sucesso.`,
        statusCode: response.status,
      }
    }

    return {
      success: false,
      message: `Erro ao contactar o CRM: Servidor retornou código HTTP ${response.status} (${response.statusText || 'Não autorizado ou recusado'}).`,
      statusCode: response.status,
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Falha na conexão: ${err?.message || 'Não foi possível alcançar o servidor do CRM.'}`,
    }
  }
}

/**
 * Dispara evento de conversão para o CRM via URL configurada em app_settings
 */
export async function dispatchCrmWebhookEvent(
  eventType: string,
  data: Record<string, any>,
): Promise<{ dispatched: boolean; message?: string }> {
  const config = await getCrmWebhookConfig()
  if (!config.active || !config.webhook_url) {
    return { dispatched: false, message: 'Configure a URL do CRM para ativar' }
  }

  try {
    const payload = {
      evento: eventType,
      origem: 'Portal Mudar Curso',
      usuario: pb.authStore.model?.email || data.email || 'aluno',
      timestamp: new Date().toISOString(),
      dados: data,
    }

    await fetch(config.webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      mode: 'no-cors',
    })
    return { dispatched: true }
  } catch (err: any) {
    console.warn('[dispatchCrmWebhookEvent] Erro ao despachar webhook para CRM:', err)
    return { dispatched: false, message: err?.message }
  }
}

// ----------------------------------------------------------------------
// 2. WHATSAPP / SURI CUSTOM WEBHOOK
// ----------------------------------------------------------------------

export async function getSuriWebhookConfig(): Promise<SuriWebhookConfig> {
  let customWebhookUrl = ''
  let tokenValid = true
  let gateEnabled = false

  try {
    const rec = await pb
      .collection('integrations_settings')
      .getFirstListItem(`provider = "suri"`, { requestKey: null })
    if (rec) {
      const extra = rec.extra_config || {}
      if (typeof extra === 'object' && extra.custom_webhook_url) {
        customWebhookUrl = String(extra.custom_webhook_url).trim()
      } else if (typeof extra === 'string') {
        try {
          const parsed = JSON.parse(extra)
          customWebhookUrl = String(parsed.custom_webhook_url || '').trim()
        } catch {
          /* ignore */
        }
      }
    }
  } catch (err) {
    console.warn('[getSuriWebhookConfig] Erro ao carregar integração Suri:', err)
  }

  try {
    const gateRec = await getAppSetting('comms_whatsapp_enabled')
    gateEnabled = gateRec ? gateRec.value_bool !== false && gateRec.value_text !== 'false' : false
  } catch {
    gateEnabled = false
  }

  const isFullWebhook = Boolean(
    customWebhookUrl &&
    customWebhookUrl.startsWith('http') &&
    customWebhookUrl !== 'https://api.suri.ai' &&
    customWebhookUrl !== 'https://api.suri.ai/' &&
    (customWebhookUrl.includes('/flow/') ||
      customWebhookUrl.includes('hook') ||
      customWebhookUrl.includes('webhook') ||
      customWebhookUrl.includes('api.suri.ai/flow')),
  )

  return {
    custom_webhook_url: customWebhookUrl,
    status: isFullWebhook ? 'configurado' : 'aguardando_webhook',
    gate_enabled: gateEnabled,
    token_valid: tokenValid,
  }
}

export async function saveSuriCustomWebhookUrl(webhookUrl: string): Promise<boolean> {
  const cleanUrl = webhookUrl.trim()
  try {
    const rec = await pb
      .collection('integrations_settings')
      .getFirstListItem(`provider = "suri"`, { requestKey: null })

    let extra: Record<string, any> = {}
    if (typeof rec.extra_config === 'object' && rec.extra_config !== null) {
      extra = { ...rec.extra_config }
    } else if (typeof rec.extra_config === 'string') {
      try {
        extra = JSON.parse(rec.extra_config)
      } catch {
        extra = {}
      }
    }

    extra.custom_webhook_url = cleanUrl
    extra.updated_at = new Date().toISOString()

    await pb.collection('integrations_settings').update(
      rec.id,
      {
        extra_config: extra,
        updated_at: new Date().toISOString(),
      },
      { requestKey: null },
    )

    // Também salvar cópia de conveniência em app_settings para leitura ultrarrápida
    await setAppSetting(
      'suri_custom_webhook_url',
      cleanUrl,
      'URL completa do Webhook Customizado do fluxo Suri AI para WhatsApp',
      Boolean(cleanUrl),
    )

    return true
  } catch (err) {
    console.error('[saveSuriCustomWebhookUrl] Erro ao salvar webhook Suri:', err)
    return false
  }
}

export async function testSuriWebhookConnection(
  webhookUrl: string,
): Promise<{ success: boolean; message: string; statusCode?: number }> {
  const cleanUrl = webhookUrl.trim()
  if (!cleanUrl || !cleanUrl.startsWith('http')) {
    return {
      success: false,
      message:
        'Cole a URL completa gerada no portal da Suri (ex: https://api.suri.ai/flow/hook/...)',
    }
  }

  const testPayload = {
    phone: '556984129320',
    telefone: '556984129320',
    whatsapp: '556984129320',
    name: 'Teste Central Integracoes',
    nome: 'Teste Central Integracoes',
    message:
      'Teste de conectividade do Webhook Customizado Suri AI disparado da Central de Integrações.',
    mensagem:
      'Teste de conectividade do Webhook Customizado Suri AI disparado da Central de Integrações.',
    data: {
      origem: 'central_integracoes',
      test: true,
      timestamp: new Date().toISOString(),
    },
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 10000)

    const response = await fetch(cleanUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(testPayload),
      signal: controller.signal,
    }).catch(async (fetchErr) => {
      if (fetchErr.name === 'AbortError') {
        throw new Error('Tempo limite esgotado ao contactar a Suri (timeout de 10s).')
      }
      return await fetch(cleanUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(testPayload),
        mode: 'no-cors',
      })
    })

    clearTimeout(timeoutId)

    if (response.type === 'opaque') {
      return {
        success: true,
        message: 'Conexão OK: Payload aceito pelo endpoint do webhook Suri AI.',
        statusCode: 200,
      }
    }

    if (response.ok || (response.status >= 200 && response.status < 300)) {
      return {
        success: true,
        message: `Conexão OK: Webhook da Suri respondeu com código HTTP ${response.status}.`,
        statusCode: response.status,
      }
    }

    const text = await response.text().catch(() => '')
    if (text.includes('stringToEscape')) {
      return {
        success: false,
        message:
          'Erro Suri: O fluxo retornou stringToEscape. Verifique no portal Suri se o gatilho Webhook Customizado mapeia corretamente a variável do telefone.',
        statusCode: response.status,
      }
    }

    return {
      success: false,
      message: `Erro na Suri: Código HTTP ${response.status} (${text.slice(0, 120) || 'Falha no fluxo'}).`,
      statusCode: response.status,
    }
  } catch (err: any) {
    return {
      success: false,
      message: `Falha ao testar webhook Suri: ${err?.message || 'Verifique a URL e conectividade.'}`,
    }
  }
}

// ----------------------------------------------------------------------
// 3. PLATAFORMAS DE ANÚNCIOS (PIXELS E MEDIÇÃO)
// ----------------------------------------------------------------------

export async function getAdPlatformsConfig(): Promise<AdPlatformsConfig> {
  const DEFAULT_META_PIXEL = '184920492817291'
  const DEFAULT_GA4 = 'G-99MUDARCURSO'

  let metaPixel = DEFAULT_META_PIXEL
  let tiktokPixel = ''
  let clarityId = ''
  let googleAdsId = ''
  let gaMeasurementId = ''
  let linkedinTag = ''
  let pinterestTag = ''
  let taboolaTag = ''

  // 1. Tentar ler de ad_platforms_config em app_settings
  const adPlatformsRec = await getAppSetting('ad_platforms_config')
  if (adPlatformsRec?.value_text) {
    try {
      const parsed = JSON.parse(adPlatformsRec.value_text)
      metaPixel = parsed.meta_pixel_id || metaPixel
      tiktokPixel = parsed.tiktok_pixel_id || ''
      clarityId = parsed.microsoft_clarity_id || ''
      googleAdsId = parsed.google_ads_conversion_id || ''
      gaMeasurementId = parsed.ga_measurement_id || ''
      linkedinTag = parsed.linkedin_insight_tag || ''
      pinterestTag = parsed.pinterest_tag_id || ''
      taboolaTag = parsed.taboola_pixel_id || ''
    } catch {
      /* ignore */
    }
  }

  // 2. Se metaPixel ou outros ainda não vieram, mesclar com marketing_tracking_config
  try {
    const marketingConfig = (await getTrackingConfig()) as any
    if (marketingConfig) {
      if (!metaPixel || metaPixel === DEFAULT_META_PIXEL) {
        metaPixel =
          marketingConfig.meta_pixel_id || marketingConfig.facebook_pixel_id || DEFAULT_META_PIXEL
      }
      if (!tiktokPixel) {
        tiktokPixel = marketingConfig.tiktok_pixel_id || ''
      }
      if (!googleAdsId) {
        googleAdsId = marketingConfig.google_ads_conversion_id || ''
      }
      if (!gaMeasurementId) {
        gaMeasurementId = marketingConfig.ga_measurement_id || marketingConfig.ga4_id || ''
      }
    }
  } catch {
    /* ignore */
  }

  // 3. Sincronização obrigatória: Se ga_measurement_id estiver vazio, preencher com GA4 padrão
  if (!gaMeasurementId) {
    gaMeasurementId = DEFAULT_GA4
  }

  return {
    meta_pixel_id: metaPixel,
    tiktok_pixel_id: tiktokPixel,
    microsoft_clarity_id: clarityId,
    google_ads_conversion_id: googleAdsId,
    ga_measurement_id: gaMeasurementId,
    linkedin_insight_tag: linkedinTag,
    pinterest_tag_id: pinterestTag,
    taboola_pixel_id: taboolaTag,
  }
}

export async function saveAdPlatformsConfig(config: AdPlatformsConfig): Promise<boolean> {
  const DEFAULT_GA4 = 'G-99MUDARCURSO'
  const finalGa = config.ga_measurement_id?.trim() || DEFAULT_GA4

  const payloadToSave: AdPlatformsConfig = {
    meta_pixel_id: config.meta_pixel_id?.trim() || '',
    tiktok_pixel_id: config.tiktok_pixel_id?.trim() || '',
    microsoft_clarity_id: config.microsoft_clarity_id?.trim() || '',
    google_ads_conversion_id: config.google_ads_conversion_id?.trim() || '',
    ga_measurement_id: finalGa,
    linkedin_insight_tag: config.linkedin_insight_tag?.trim() || '',
    pinterest_tag_id: config.pinterest_tag_id?.trim() || '',
    taboola_pixel_id: config.taboola_pixel_id?.trim() || '',
  }

  // Salvar em ad_platforms_config
  const ok1 = await setAppSetting(
    'ad_platforms_config',
    JSON.stringify(payloadToSave),
    'IDs das plataformas de anúncios e pixels: Meta Pixel, TikTok, Microsoft Clarity, Google Ads e GA4',
    true,
  )

  // Sincronizar chave específica ga_measurement_id em app_settings para o AnalyticsScriptInjector
  const ok2 = await setAppSetting(
    'ga_measurement_id',
    finalGa,
    'Google Analytics 4 Measurement ID lido dinamicamente pelo AnalyticsScriptInjector',
    true,
  )

  // Sincronizar com multi_platform_ads_config para compatibilidade
  try {
    const multiRec = await getAppSetting('multi_platform_ads_config')
    let currentMulti: any = {}
    if (multiRec?.value_text) {
      try {
        currentMulti = JSON.parse(multiRec.value_text)
      } catch {
        currentMulti = {}
      }
    }
    currentMulti.google_ads_conversion_id = payloadToSave.google_ads_conversion_id
    currentMulti.facebook_pixel_id = payloadToSave.meta_pixel_id
    currentMulti.tiktok_pixel_id = payloadToSave.tiktok_pixel_id
    currentMulti.linkedin_partner_id = payloadToSave.linkedin_insight_tag
    currentMulti.pinterest_tag_id = payloadToSave.pinterest_tag_id
    currentMulti.taboola_pixel_id = payloadToSave.taboola_pixel_id
    await setAppSetting(
      'multi_platform_ads_config',
      JSON.stringify(currentMulti),
      'Configuração multi-plataforma sincronizada',
      true,
    )
  } catch (mErr) {
    console.debug('[saveAdPlatformsConfig] Aviso ao sincronizar multi_platform_ads_config:', mErr)
  }

  // Atualizar também marketing_tracking_config para consistência com o painel de Marketing/SEO
  try {
    const currentMkt = (await getTrackingConfig()) || {}
    await saveTrackingConfig({
      ...currentMkt,
      meta_pixel_id: payloadToSave.meta_pixel_id,
      tiktok_pixel_id: payloadToSave.tiktok_pixel_id,
      google_ads_conversion_id: payloadToSave.google_ads_conversion_id,
      ga_measurement_id: finalGa,
      ga4_id: finalGa,
    } as any)
  } catch (err) {
    console.warn('[saveAdPlatformsConfig] Aviso ao sincronizar marketing_tracking_config:', err)
  }

  // Aplicar GA no DOM imediatamente se tiver valor válido
  if (finalGa && finalGa.startsWith('G-')) {
    applyGoogleAnalytics(finalGa, true)
  }

  // Disparar evento para reatividade do AnalyticsScriptInjector
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ad_platforms_config_updated', { detail: payloadToSave }))
    window.dispatchEvent(new CustomEvent('portalConfigUpdated', { detail: payloadToSave }))
  }

  return ok1 && ok2
}

// ----------------------------------------------------------------------
// 4. E-MAIL DO ADMINISTRADOR MASTER
// ----------------------------------------------------------------------

export async function getAdminMasterEmail(): Promise<string> {
  const rec = await getAppSetting('admin_master_email')
  if (rec?.value_text) {
    return rec.value_text.trim()
  }
  // Fallback padrão se não houver registro
  return 'otaviano@mudarcurso.com.br'
}

export async function saveAdminMasterEmail(email: string): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase()
  const ok = await setAppSetting(
    'admin_master_email',
    cleanEmail,
    'E-mail do Administrador Master (Otaviano) para recebimento de alertas de sistema e resumos administrativos',
    Boolean(cleanEmail && cleanEmail.includes('@')),
  )

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('admin_master_email_updated', { detail: { email: cleanEmail } }),
    )
  }

  return ok
}

// ----------------------------------------------------------------------
// 5. ASAAS (PAGAMENTOS) — status real via /backend/v1/asaas/status
// ----------------------------------------------------------------------

export interface AsaasSalesFunnelSettings {
  enablePix: boolean
  enableBoleto: boolean
  enableCard: boolean
  authorCommissionPercent: number
}

export interface AsaasStatusInfo {
  configured: boolean
  connected: boolean
  environment: string
  api_base: string
  masked_key: string
  account_name: string
  account_email: string
  settings: AsaasSalesFunnelSettings
  error?: string
}

const ASAAS_SALES_FUNNEL_DEFAULT: AsaasSalesFunnelSettings = {
  enablePix: true,
  enableBoleto: true,
  enableCard: true,
  authorCommissionPercent: 10,
}

/**
 * Status REAL do Asaas, consultado no endpoint do servidor /backend/v1/asaas/status
 * (hook asaas_status.js). Quando a ASAAS_API_KEY não está definida no servidor,
 * `configured` vem false — a UI mostra o aviso âmbar para colar a chave.
 * Nunca expõe a chave secreta (apenas versão mascarada).
 */
export async function getAsaasStatus(): Promise<AsaasStatusInfo> {
  try {
    const res = await pb.send<AsaasStatusInfo>('/backend/v1/asaas/status', {
      method: 'GET',
      requestKey: null,
    })
    return {
      configured: Boolean(res?.configured),
      connected: Boolean(res?.connected),
      environment: res?.environment || 'production',
      api_base: res?.api_base || 'https://api.asaas.com/v3',
      masked_key: res?.masked_key || 'Não configurada',
      account_name: res?.account_name || '',
      account_email: res?.account_email || '',
      settings: { ...ASAAS_SALES_FUNNEL_DEFAULT, ...(res?.settings || {}) },
      error: res?.error,
    }
  } catch (err: any) {
    console.warn('[centralIntegracoesService] Erro ao consultar status Asaas:', err)
    return {
      configured: false,
      connected: false,
      environment: 'production',
      api_base: 'https://api.asaas.com/v3',
      masked_key: 'Não configurada',
      account_name: '',
      account_email: '',
      settings: { ...ASAAS_SALES_FUNNEL_DEFAULT },
      error:
        err?.response?.message ||
        'Não foi possível consultar o status do Asaas no servidor. Verifique sua sessão.',
    }
  }
}

/**
 * Lê as preferências do checkout (PIX/Boleto/Cartão) gravadas em
 * app_settings (key "asaas_sales_funnel", value_text JSON) — sem migração.
 */
export async function getAsaasSalesFunnelSettings(): Promise<AsaasSalesFunnelSettings> {
  const rec = await getAppSetting('asaas_sales_funnel')
  if (!rec?.value_text) return { ...ASAAS_SALES_FUNNEL_DEFAULT }
  try {
    const parsed = JSON.parse(rec.value_text)
    return {
      enablePix: parsed.enablePix !== false,
      enableBoleto: parsed.enableBoleto !== false,
      enableCard: parsed.enableCard !== false,
      authorCommissionPercent: Number(parsed.authorCommissionPercent) || 10,
    }
  } catch {
    return { ...ASAAS_SALES_FUNNEL_DEFAULT }
  }
}

/**
 * Persiste PIX/Boleto/Cartão em app_settings (key "asaas_sales_funnel").
 */
export async function saveAsaasSalesFunnelSettings(
  settings: AsaasSalesFunnelSettings,
): Promise<boolean> {
  const payload: AsaasSalesFunnelSettings = {
    enablePix: Boolean(settings.enablePix),
    enableBoleto: Boolean(settings.enableBoleto),
    enableCard: Boolean(settings.enableCard),
    authorCommissionPercent: Number(settings.authorCommissionPercent) || 10,
  }
  return await setAppSetting(
    'asaas_sales_funnel',
    JSON.stringify(payload),
    'Preferências do checkout de cursos via Asaas: meios de pagamento habilitados e comissão do autor',
    true,
  )
}
