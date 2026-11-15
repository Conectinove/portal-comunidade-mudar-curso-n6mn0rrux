import pb from '@/lib/pocketbase/client'

/**
 * Serviço de uso real da busca do Segundo Cérebro (MagicAuthor).
 * Registra cada execução de busca (com debounce concluído e termo não vazio)
 * na coleção brain_usage_logs. Fire-and-forget: nunca quebra a busca.
 */

export interface BrainUsageLog {
  id: string
  user: string
  term: string
  sources: string
  period: string
  sort: string
  results_count: number
  created: string
}

const COLLECTION = 'brain_usage_logs'

/** Registra uma execução de busca. Nunca lança. */
export async function logBrainSearchUsage(input: {
  term: string
  sources: string[]
  period: string
  sort: string
  resultsCount: number
}): Promise<void> {
  try {
    if (!pb.authStore.isValid) return
    const term = input.term.trim()
    if (!term) return
    await pb.collection(COLLECTION).create({
      user: pb.authStore.model?.id,
      term,
      sources: (input.sources || []).join(','),
      period: input.period || '',
      sort: input.sort || '',
      results_count: input.resultsCount || 0,
    })
  } catch {
    // fire-and-forget: falha de telemetria não pode quebrar a busca
  }
}

export interface BrainUsageStats {
  total: number
  last7: number
  last30: number
  topTerms: { term: string; count: number }[]
  topSources: { source: string; count: number }[]
  recent: BrainUsageLog[]
}

const SOURCE_LABELS: Record<string, string> = {
  drive: 'Drive',
  notas: 'Notas particulares',
  projeto: 'Projeto Genspark',
  gmail: 'Gmail',
  docs: 'Documentos (Docs)',
  sheets: 'Planilhas',
  notion: 'Notion',
  slides: 'Slides',
  'onedrive-excel': 'Excel (OneDrive)',
  outros: 'Outros',
}

export const brainSourceLabel = (key: string): string => SOURCE_LABELS[key] || key || '—'

/** Consolida os logs de uso da busca. Lê até 500 registros mais recentes. */
export async function fetchBrainUsageStats(): Promise<BrainUsageStats> {
  const now = new Date()
  const d7 = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString().replace('T', ' ')
  const d30 = new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString().replace('T', ' ')

  const res = await pb.collection(COLLECTION).getList(1, 500, {
    sort: '-created',
  })
  const items = (res.items || []) as unknown as BrainUsageLog[]

  const total = items.length
  const last7 = items.filter((i) => i.created >= d7).length
  const last30 = items.filter((i) => i.created >= d30).length

  const termCount = new Map<string, number>()
  const sourceCount = new Map<string, number>()
  for (const item of items) {
    const t = (item.term || '').trim().toLowerCase()
    if (t) termCount.set(t, (termCount.get(t) || 0) + 1)
    for (const s of (item.sources || '').split(',')) {
      const key = s.trim()
      if (key) sourceCount.set(key, (sourceCount.get(key) || 0) + 1)
    }
  }

  const topTerms = [...termCount.entries()]
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  const topSources = [...sourceCount.entries()]
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count)

  return { total, last7, last30, topTerms, topSources, recent: items.slice(0, 20) }
}

export interface BrainSavedSearchStats {
  total: number
  byUser: { userId: string; userName: string; count: number }[]
}

/** Consolida as buscas salvas (coleção brain_saved_searches). */
export async function fetchBrainSavedSearchStats(): Promise<BrainSavedSearchStats> {
  const res = await pb.collection('brain_saved_searches').getList(1, 500, {
    sort: '-created',
    expand: 'user',
  })
  const items = (res.items || []) as unknown as {
    id: string
    user?: string | { id: string; name?: string }
    expand?: { user?: { id: string; name?: string } }
  }[]

  const byUserMap = new Map<string, { userId: string; userName: string; count: number }>()
  for (const item of items) {
    const u = item.expand?.user
    const userId = typeof item.user === 'string' ? item.user : item.user?.id || '?'
    const userName = u?.name || u?.id || 'Usuário'
    const entry = byUserMap.get(userId) || { userId, userName, count: 0 }
    entry.count += 1
    byUserMap.set(userId, entry)
  }

  return {
    total: items.length,
    byUser: [...byUserMap.values()].sort((a, b) => b.count - a.count),
  }
}
