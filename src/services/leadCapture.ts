import pb from '@/lib/pocketbase/client'
import type {
  LeadCaptureSettingsRecord,
  NewsletterLeadRecord,
  CreateLeadPayload,
} from '@/types/leadCapture'

export const DEFAULT_LEAD_CAPTURE_SETTINGS: LeadCaptureSettingsRecord = {
  id: '',
  band_enabled: true,
  band_routes: [
    '/catalogo',
    '/comunidade',
    '/comunidade/feed',
    '/cursos/:slug',
    '/lp/:slug',
    '/curso/serpro',
  ],
  band_title: 'Receba os melhores conteúdos sobre Carreiras e Tecnologia.',
  band_subtitle:
    'Inscreva-se e receba com exclusividade toda semana a MudarCurso News no seu e-mail.',
  band_button_text: 'INSCREVA–SE',

  popup_enabled: true,
  popup_routes: [
    '/catalogo',
    '/comunidade',
    '/comunidade/feed',
    '/cursos/:slug',
    '/lp/:slug',
    '/curso/serpro',
  ],
  popup_trigger: 'exit_intent',
  popup_delay_seconds: 15,
  popup_scroll_percent: 50,
  popup_frequency: 'once_per_visitor',
  popup_badge: '🎁 📚 Conteúdo Exclusive',
  popup_title: 'Não vá embora ainda!',
  popup_subtitle:
    'Cadastre-se e receba conteúdos exclusivos sobre carreira e desenvolvimento profissional',
  popup_card_label: 'MATERIAL EXCLUSIVE',
  popup_card_title: 'Guia de Carreiras Criativas + Newsletter Semanal',
  popup_button_text: 'Quero Receber →',
}

/**
 * Lê os parâmetros UTM e Referrer atuais do navegador
 */
export function extractCurrentUtmParams(): {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
  utm_term?: string
  utm_content?: string
  referrer?: string
} {
  if (typeof window === 'undefined') return {}
  const params = new URLSearchParams(window.location.search)
  return {
    utm_source: params.get('utm_source') || undefined,
    utm_medium: params.get('utm_medium') || undefined,
    utm_campaign: params.get('utm_campaign') || undefined,
    utm_term: params.get('utm_term') || undefined,
    utm_content: params.get('utm_content') || undefined,
    referrer: document.referrer || undefined,
  }
}

/**
 * Obter as configurações globais de captura de leads (singleton)
 */
export async function getLeadCaptureSettings(): Promise<LeadCaptureSettingsRecord> {
  try {
    const list = await pb
      .collection('lead_capture_settings')
      .getList<LeadCaptureSettingsRecord>(1, 1, {
        sort: '-created',
        requestKey: null,
      })
    if (list.items.length > 0) {
      const item = list.items[0]
      return {
        ...DEFAULT_LEAD_CAPTURE_SETTINGS,
        ...item,
        band_routes: Array.isArray(item.band_routes)
          ? item.band_routes
          : DEFAULT_LEAD_CAPTURE_SETTINGS.band_routes,
        popup_routes: Array.isArray(item.popup_routes)
          ? item.popup_routes
          : DEFAULT_LEAD_CAPTURE_SETTINGS.popup_routes,
      }
    }
    return DEFAULT_LEAD_CAPTURE_SETTINGS
  } catch (err) {
    console.warn('Falha ao carregar lead_capture_settings, usando padrões:', err)
    return DEFAULT_LEAD_CAPTURE_SETTINGS
  }
}

/**
 * Salvar as configurações globais (Admin Master)
 */
export async function saveLeadCaptureSettings(
  settings: Partial<LeadCaptureSettingsRecord>,
): Promise<LeadCaptureSettingsRecord> {
  const current = await getLeadCaptureSettings()
  const payload = {
    band_enabled: settings.band_enabled ?? current.band_enabled,
    band_routes: settings.band_routes ?? current.band_routes,
    band_title: settings.band_title ?? current.band_title,
    band_subtitle: settings.band_subtitle ?? current.band_subtitle,
    band_button_text: settings.band_button_text ?? current.band_button_text,

    popup_enabled: settings.popup_enabled ?? current.popup_enabled,
    popup_routes: settings.popup_routes ?? current.popup_routes,
    popup_trigger: settings.popup_trigger ?? current.popup_trigger,
    popup_delay_seconds: settings.popup_delay_seconds ?? current.popup_delay_seconds,
    popup_scroll_percent: settings.popup_scroll_percent ?? current.popup_scroll_percent,
    popup_frequency: settings.popup_frequency ?? current.popup_frequency,
    popup_badge: settings.popup_badge ?? current.popup_badge,
    popup_title: settings.popup_title ?? current.popup_title,
    popup_subtitle: settings.popup_subtitle ?? current.popup_subtitle,
    popup_card_label: settings.popup_card_label ?? current.popup_card_label,
    popup_card_title: settings.popup_card_title ?? current.popup_card_title,
    popup_button_text: settings.popup_button_text ?? current.popup_button_text,
  }

  if (current.id) {
    const updated = await pb
      .collection('lead_capture_settings')
      .update<LeadCaptureSettingsRecord>(current.id, payload)
    return updated
  } else {
    const created = await pb
      .collection('lead_capture_settings')
      .create<LeadCaptureSettingsRecord>(payload)
    return created
  }
}

/**
 * Salvar um novo lead capturado (inscrição pública)
 */
export async function captureNewsletterLead(
  payload: CreateLeadPayload,
): Promise<NewsletterLeadRecord> {
  const utms = extractCurrentUtmParams()
  const cleanEmail = payload.email.trim().toLowerCase()
  const currentPage =
    payload.page || (typeof window !== 'undefined' ? window.location.pathname : '')

  const recordData = {
    name: payload.name ? payload.name.trim() : '',
    email: cleanEmail,
    whatsapp: payload.whatsapp ? payload.whatsapp.trim() : '',
    channel: payload.channel || 'email',
    area_interesse: payload.area_interesse || '',
    source: payload.source || 'popup',
    page: currentPage,
    referrer: utms.referrer || '',
    utm_source: utms.utm_source || '',
    utm_medium: utms.utm_medium || '',
    utm_campaign: utms.utm_campaign || '',
    utm_term: utms.utm_term || '',
    utm_content: utms.utm_content || '',
  }

  // Tenta criar normalmente com a regra de criação pública (createRule: '')
  try {
    const created = await pb
      .collection('newsletter_leads')
      .create<NewsletterLeadRecord>(recordData, { requestKey: null })

    // Disparar conversão Google Ads (Lead)
    import('@/services/googleAdsService')
      .then((m) => m.googleAdsService.trackCreativeLeadConversion(created.id, payload.name))
      .catch(() => {})

    // Disparar conversão Facebook Ads (Lead)
    import('@/services/facebookAdsService')
      .then((m) =>
        m.facebookAdsService.trackLead({
          leadId: created.id,
          email: payload.email?.toLowerCase(),
          phone: payload.whatsapp || undefined,
          track: payload.area_interesse || 'Lead Landing Page',
        }),
      )
      .catch(() => {})

    return created
  } catch (err: any) {
    console.warn('Tentando registrar lead:', err?.message)
    throw err
  }
}

/**
 * Listar leads capturados com filtros e paginação (Admin Master)
 */
export async function listNewsletterLeads(options?: {
  page?: number
  perPage?: number
  source?: string
  search?: string
}): Promise<{ items: NewsletterLeadRecord[]; totalItems: number; totalPages: number }> {
  const page = options?.page || 1
  const perPage = options?.perPage || 100
  const filters: string[] = []

  if (options?.source && options.source !== 'todos') {
    filters.push(`source = '${options.source}'`)
  }
  if (options?.search && options.search.trim()) {
    const q = options.search.trim().replace(/'/g, "\\'")
    filters.push(
      `(name ~ '${q}' || email ~ '${q}' || whatsapp ~ '${q}' || area_interesse ~ '${q}')`,
    )
  }

  const result = await pb
    .collection('newsletter_leads')
    .getList<NewsletterLeadRecord>(page, perPage, {
      filter: filters.length > 0 ? filters.join(' && ') : undefined,
      sort: '-created',
      requestKey: null,
    })

  return {
    items: result.items,
    totalItems: result.totalItems,
    totalPages: result.totalPages,
  }
}

/**
 * Buscar TODOS os leads capturados sem limite de paginação para exportação CSV completa,
 * respeitando os filtros de busca e origem passados.
 */
export async function getAllNewsletterLeadsForExport(options?: {
  source?: string
  search?: string
}): Promise<NewsletterLeadRecord[]> {
  const filters: string[] = []

  if (options?.source && options.source !== 'todos') {
    filters.push(`source = '${options.source}'`)
  }
  if (options?.search && options.search.trim()) {
    const q = options.search.trim().replace(/'/g, "\\'")
    filters.push(
      `(name ~ '${q}' || email ~ '${q}' || whatsapp ~ '${q}' || area_interesse ~ '${q}')`,
    )
  }

  const result = await pb.collection('newsletter_leads').getFullList<NewsletterLeadRecord>({
    filter: filters.length > 0 ? filters.join(' && ') : undefined,
    sort: '-created',
    requestKey: null,
  })

  return result
}

/**
 * Deletar lead (Admin)
 */
export async function deleteNewsletterLead(id: string): Promise<boolean> {
  await pb.collection('newsletter_leads').delete(id)
  return true
}

/**
 * Puxar as áreas de interesse reais (Categorias de cursos e profissões do portal)
 */
export async function listInterestAreas(): Promise<string[]> {
  try {
    // Buscar categorias de cursos ativos do portal
    const courses = await pb
      .collection('courses')
      .getFullList<{ description?: string; title?: string }>({
        fields: 'description,title',
        requestKey: null,
      })

    const categoriesSet = new Set<string>()
    for (const c of courses) {
      if (c.description && c.description.includes('Categoria:')) {
        const match = c.description.match(/Categoria:\s*([^|]+)/i)
        if (match && match[1]) {
          categoriesSet.add(match[1].trim())
        }
      }
    }

    // Categorias padrão consolidadas do MudarCurso caso banco tenha poucas
    const defaultCategories = [
      'Informática & Tecnologia',
      'Marketing & Vendas',
      'Redação & Comunicação',
      'Concursos Públicos & Carreiras',
      'Web Design & UI/UX',
      'Administração & Finanças',
      'Digital & E-commerce',
      'Metodologia & Rotina',
    ]

    for (const d of defaultCategories) {
      categoriesSet.add(d)
    }

    return Array.from(categoriesSet)
  } catch {
    return [
      'Informática & Tecnologia',
      'Marketing & Vendas',
      'Redação & Comunicação',
      'Concursos Públicos & Carreiras',
      'Web Design & UI/UX',
      'Administração & Finanças',
      'Digital & E-commerce',
      'Metodologia & Rotina',
    ]
  }
}

/**
 * Verifica se a rota atual do navegador casa com uma lista de rotas configuradas
 * Suporta correspondência exata ou coringas /:slug / /:id / *
 */
export function isRouteMatching(currentPath: string, routesList: string[]): boolean {
  if (!routesList || routesList.length === 0) return false
  const cleanCurrent = currentPath.split('?')[0].replace(/\/+$/, '') || '/'

  for (const pattern of routesList) {
    const cleanPattern = pattern.split('?')[0].replace(/\/+$/, '') || '/'
    if (cleanPattern === cleanCurrent) return true

    // Verifica padrões com parâmetros como /cursos/:slug, /lp/:slug, /p/:slug
    if (cleanPattern.includes(':') || cleanPattern.includes('*')) {
      const regexPattern = cleanPattern.replace(/:[a-zA-Z0-9_]+/g, '[^/]+').replace(/\*/g, '.*')
      const regex = new RegExp(`^${regexPattern}$`)
      if (regex.test(cleanCurrent)) return true
    }
  }

  return false
}
