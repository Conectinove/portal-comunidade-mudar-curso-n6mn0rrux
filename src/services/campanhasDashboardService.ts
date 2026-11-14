import pb from '@/lib/pocketbase/client'

export interface CampanhaMetricRow {
  campanha: string
  plataforma: string
  visitas: number
  leads: number
  cliquesWhatsapp: number
}

export interface CampanhasDashboardData {
  periodoDias: number
  totalVisitas: number
  totalLeads: number
  totalCliquesWhatsapp: number
  taxaConversao: number
  porCampanha: CampanhaMetricRow[]
  porPlataforma: CampanhaMetricRow[]
}

// Mapa de UTMs -> nome legível da plataforma (frente 4).
// As APIs das contas de anúncios NÃO estão conectadas: a identificação da
// plataforma vem do rastreamento UTM real do portal (utm_source).
const PLATFORM_RULES: Array<{ test: RegExp; name: string }> = [
  { test: /^(fb|facebook|instagram|ig|meta)/, name: 'Meta Ads' },
  { test: /^(tiktok|tt)/, name: 'TikTok Ads' },
  { test: /^(li|linkedin)/, name: 'LinkedIn Ads' },
  { test: /^(pin|pinterest)/, name: 'Pinterest Ads' },
  {
    test: /^(google|googleads|google-ads|google_ads|adwords|gad)/,
    name: 'Google Ads',
  },
  { test: /^(taboola|tbl)/, name: 'Taboola' },
  { test: /^(clarity|msclarity|microsoftclarity)/, name: 'Microsoft Clarity' },
]

export function mapUtmSourceToPlatform(source?: string | null): string {
  const s = (source || '').trim().toLowerCase()
  if (!s) return 'Direto / Orgânico'
  for (const rule of PLATFORM_RULES) {
    if (rule.test.test(s)) return rule.name
  }
  return 'Outros'
}

function extractUtmSource(rec: any): string {
  return (
    rec?.utm_source || rec?.payload_raw?.utm_source || rec?.payload_raw?.source || rec?.source || ''
  )
}

function extractCampanha(rec: any): string {
  return (
    rec?.utm_campaign ||
    rec?.campanha ||
    rec?.payload_raw?.utm_campaign ||
    rec?.payload_raw?.campaign ||
    ''
  )
}

async function fetchRecent(collection: string, sinceIso: string | null): Promise<any[]> {
  try {
    const options: any = { sort: '-created', requestKey: null }
    if (sinceIso) options.filter = `created >= "${sinceIso}"`
    const res = await pb.collection(collection).getList(1, 500, options)
    return res.items || []
  } catch (err: any) {
    if (err?.status !== 404) {
      console.warn(`[campanhasDashboard] Coleção ${collection} indisponível:`, err?.message || err)
    }
    return []
  }
}

function addToMap(
  map: Map<string, CampanhaMetricRow>,
  key: string,
  patch: {
    campanha: string
    plataforma: string
    visitas?: number
    leads?: number
    cliquesWhatsapp?: number
  },
) {
  const existing = map.get(key)
  if (existing) {
    existing.visitas += patch.visitas || 0
    existing.leads += patch.leads || 0
    existing.cliquesWhatsapp += patch.cliquesWhatsapp || 0
  } else {
    map.set(key, {
      campanha: patch.campanha,
      plataforma: patch.plataforma,
      visitas: patch.visitas || 0,
      leads: patch.leads || 0,
      cliquesWhatsapp: patch.cliquesWhatsapp || 0,
    })
  }
}

function sortRows(map: Map<string, CampanhaMetricRow>): CampanhaMetricRow[] {
  return Array.from(map.values()).sort((a, b) => b.visitas + b.leads - (a.visitas + a.leads))
}

/**
 * Carrega o dashboard consolidado de campanhas a partir do rastreamento UTM
 * real do portal: campaign_visits, crm_webhook_leads e wa_link_clicks.
 * days = 0 significa "todo o período".
 */
export async function loadCampanhasDashboard(days = 30): Promise<CampanhasDashboardData> {
  const sinceIso =
    days > 0
      ? new Date(Date.now() - days * 86400000).toISOString().slice(0, 19).replace('T', ' ')
      : null

  const [visits, leads, clicks] = await Promise.all([
    fetchRecent('campaign_visits', sinceIso),
    fetchRecent('crm_webhook_leads', sinceIso),
    fetchRecent('wa_link_clicks', sinceIso),
  ])

  const porCampanha = new Map<string, CampanhaMetricRow>()
  const porPlataforma = new Map<string, CampanhaMetricRow>()

  for (const v of visits) {
    const source = extractUtmSource(v)
    const plataforma = mapUtmSourceToPlatform(source)
    const campanha = extractCampanha(v) || 'Sem campanha'
    addToMap(porCampanha, `${campanha}||${plataforma}`, { campanha, plataforma, visitas: 1 })
    addToMap(porPlataforma, `__p__${plataforma}`, {
      campanha: plataforma,
      plataforma,
      visitas: 1,
    })
  }

  for (const l of leads) {
    const source = extractUtmSource(l)
    const plataforma = mapUtmSourceToPlatform(source)
    const campanha = extractCampanha(l) || 'Sem campanha'
    addToMap(porCampanha, `${campanha}||${plataforma}`, { campanha, plataforma, leads: 1 })
    addToMap(porPlataforma, `__p__${plataforma}`, {
      campanha: plataforma,
      plataforma,
      leads: 1,
    })
  }

  for (const c of clicks) {
    const source = extractUtmSource(c)
    const plataforma = mapUtmSourceToPlatform(source)
    const campanha = extractCampanha(c) || 'Sem campanha'
    addToMap(porCampanha, `${campanha}||${plataforma}`, {
      campanha,
      plataforma,
      cliquesWhatsapp: 1,
    })
    addToMap(porPlataforma, `__p__${plataforma}`, {
      campanha: plataforma,
      plataforma,
      cliquesWhatsapp: 1,
    })
  }

  const totalVisitas = visits.length
  const totalLeads = leads.length
  const totalCliquesWhatsapp = clicks.length

  return {
    periodoDias: days,
    totalVisitas,
    totalLeads,
    totalCliquesWhatsapp,
    taxaConversao: totalVisitas > 0 ? (totalLeads / totalVisitas) * 100 : 0,
    porCampanha: sortRows(porCampanha),
    porPlataforma: sortRows(porPlataforma).map((r) => ({ ...r, campanha: r.plataforma })),
  }
}

/** Gera e baixa um CSV (BOM, separador ';') com as linhas do dashboard. */
export function exportCampanhasCsv(rows: CampanhaMetricRow[], filename: string) {
  const header = [
    'Campanha',
    'Plataforma',
    'Visitas',
    'Leads',
    'Cliques WhatsApp',
    'Taxa Conversao (%)',
  ]
  const lines = rows.map((r) => {
    const taxa = r.visitas > 0 ? ((r.leads / r.visitas) * 100).toFixed(2).replace('.', ',') : '0'
    return [
      r.campanha,
      r.plataforma,
      String(r.visitas),
      String(r.leads),
      String(r.cliquesWhatsapp),
      taxa,
    ].join(';')
  })
  const csv = '\uFEFF' + [header.join(';'), ...lines].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
