// src/services/portaisStatsService.ts
// Estatísticas REAIS do hub de portais — lidas das coleções do banco:
// - central_post_events: eventos de posts da Central agregados por event_type
// - crm_leads: leads agregados por status
// - registros do hub: cards nativos + embeds do portais_hub_config (app_settings)
import pb from '@/lib/pocketbase/client'
import type { PortaisHubConfig } from '@/services/portaisHubService'

export interface PortalEventTypeInfo {
  type: string
  label: string
  count: number
}

export interface PortalLeadStatusInfo {
  status: string
  label: string
  count: number
}
export interface PortaisStats {
  totalRegistros: number
  totalEmbeds: number
  totalEventos: number
  totalLeads: number
  eventosPorTipo: PortalEventTypeInfo[]
  leadsPorStatus: PortalLeadStatusInfo[]
}

const EVENT_LABELS: Record<string, string> = {
  view: 'Visualizações',
  read_complete: 'Leituras completas',
  click: 'Cliques',
  share: 'Compartilhamentos',
  scroll_50: 'Rolagem 50%',
  scroll_75: 'Rolagem 75%',
}

const LEAD_LABELS: Record<string, string> = {
  novo: 'Novo',
  novo_lead: 'Novo lead',
  em_contato: 'Em contato',
  contacted: 'Contatado',
  qualificado: 'Qualificado',
  qualified: 'Qualificado',
  proposta: 'Proposta enviada',
  negociacao: 'Em negociação',
  ganho: 'Ganho',
  won: 'Ganho',
  perdido: 'Perdido',
  lost: 'Perdido',
}

function labelFor(map: Record<string, string>, key: string): string {
  if (map[key]) return map[key]
  return key.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}

function aggregateByField(
  items: Array<Record<string, unknown>>,
  field: string,
  labelMap: Record<string, string>,
): PortalEventTypeInfo[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    const raw = item?.[field]
    const key = typeof raw === 'string' && raw.trim() ? raw.trim() : '(sem valor)'
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([type, count]) => ({ type, label: labelFor(labelMap, type), count }))
    .sort((a, b) => b.count - a.count)
}

/** Lê TODOS os eventos de posts da Central (paginado) e agrega por event_type. */
export async function fetchPortaisStats(hubConfig: PortaisHubConfig): Promise<PortaisStats> {
  const [eventos, leads] = await Promise.all([
    fetchAllAggregated('central_post_events', 'event_type', EVENT_LABELS),
    fetchAllAggregated('crm_leads', 'status', LEAD_LABELS),
  ])

  const totalEmbeds = (hubConfig.embedCards || []).filter((c) => c.active !== false).length
  const totalEventos = eventos.reduce((acc, e) => acc + e.count, 0)
  const totalLeads = leads.reduce((acc, l) => acc + l.count, 0)

  // eventosPorTipo usa { type, label, count }; leadsPorStatus usa { status, label, count }:
  // o reshape abaixo alinha com o consumo no PortaisStatsDashboard.
  return {
    totalRegistros: NATIVE_COUNT + totalEmbeds,
    totalEmbeds,
    totalEventos,
    totalLeads,
    eventosPorTipo: eventos.map((e) => ({ type: e.type, label: e.label, count: e.count })),
    leadsPorStatus: leads.map((l) => ({ status: l.type, label: l.label, count: l.count })),
  }
}

// Quantidade de cards nativos fixos definidos na /portais (NATIVE_PORTAIS).
const NATIVE_COUNT = 6

async function fetchAllAggregated(
  collection: string,
  field: string,
  labelMap: Record<string, string>,
): Promise<PortalEventTypeInfo[]> {
  const aggregated = new Map<string, number>()
  const perPage = 200
  try {
    for (let page = 1; page <= 25; page++) {
      const res = await pb.collection(collection).getList<Record<string, unknown>>(page, perPage, {
        sort: '-created',
        requestKey: null,
      })
      for (const item of res.items) {
        const raw = item?.[field]
        const key = typeof raw === 'string' && raw.trim() ? raw.trim() : '(sem valor)'
        aggregated.set(key, (aggregated.get(key) || 0) + 1)
      }
      if (res.items.length < perPage) break
    }
  } catch (err) {
    console.warn(`[portaisStatsService] Falha ao agregar ${collection}.${field}:`, err)
    return aggregateByField([], field, labelMap)
  }
  return Array.from(aggregated.entries())
    .map(([type, count]) => ({ type, label: labelFor(labelMap, type), count }))
    .sort((a, b) => b.count - a.count)
}
