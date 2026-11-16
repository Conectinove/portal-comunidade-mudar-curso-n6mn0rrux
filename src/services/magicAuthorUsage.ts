import pb from '@/lib/pocketbase/client'

/**
 * Serviço de telemetria de uso REAL do MagicAuthor (sala de aula).
 * Registra eventos como: módulo gerado (turbo-ai), aula completada com IA
 * (aprovação no painel IA Avançada CtLabs), quiz gerado, PDF exportado e
 * importações (URL/RSS/HTML/arquivo/Google Drive).
 * Fire-and-forget: nunca quebra a ação do usuário. Coleção: magic_author_usage_logs.
 */

export type MagicAuthorUsageEvent =
  | 'modulo_gerado_turbo'
  | 'aula_completada_ia'
  | 'quiz_gerado'
  | 'pdf_exportado'
  | 'importacao_url'
  | 'importacao_rss'
  | 'importacao_html'
  | 'importacao_arquivo'
  | 'importacao_drive'

export interface MagicAuthorUsageLog {
  id: string
  user: string
  event: string
  detail: string
  created: string
}

const COLLECTION = 'magic_author_usage_logs'

export const magicAuthorEventLabel = (event: string): string =>
  ({
    modulo_gerado_turbo: 'Módulo gerado (Turbo IA)',
    aula_completada_ia: 'Aula completada com IA',
    quiz_gerado: 'Quiz gerado',
    pdf_exportado: 'PDF exportado',
    importacao_url: 'Importação de URL',
    importacao_rss: 'Importação de RSS',
    importacao_html: 'Importação de HTML/colagem',
    importacao_arquivo: 'Importação de arquivo',
    importacao_drive: 'Importação do Google Drive',
  })[event] ||
  event ||
  '—'

/** Registra um evento de uso do MagicAuthor. Nunca lança. */
export async function logMagicAuthorUsage(
  event: MagicAuthorUsageEvent,
  detail?: string,
): Promise<void> {
  try {
    if (!pb.authStore.isValid) return
    await pb.collection(COLLECTION).create({
      user: pb.authStore.model?.id,
      event,
      detail: (detail || '').slice(0, 300),
    })
  } catch {
    // fire-and-forget: telemetria nunca bloqueia a ação do usuário
  }
}

export interface MagicAuthorUsageStats {
  total: number
  last7: number
  last30: number
  byEvent: { event: string; count: number }[]
  last7ByEvent: Map<string, number>
  topDetails: { detail: string; count: number }[]
  byUser: { userId: string; userName: string; count: number }[]
  recent: MagicAuthorUsageLog[]
}

/** Consolida os logs de uso do MagicAuthor. Lê até 500 registros mais recentes. */
export async function fetchMagicAuthorUsageStats(): Promise<MagicAuthorUsageStats> {
  const now = new Date()
  const d7 = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString().replace('T', ' ')
  const d30 = new Date(now.getTime() - 30 * 24 * 3600 * 1000).toISOString().replace('T', ' ')

  const res = await pb.collection(COLLECTION).getList(1, 500, { sort: '-created' })
  const items = (res.items || []) as unknown as MagicAuthorUsageLog[]

  const eventCount = new Map<string, number>()
  const event7Count = new Map<string, number>()
  const detailCount = new Map<string, number>()
  const byUserMap = new Map<string, { userId: string; userName: string; count: number }>()

  for (const item of items) {
    const ev = (item.event || '').trim()
    if (ev) eventCount.set(ev, (eventCount.get(ev) || 0) + 1)
    if (ev && item.created >= d7) event7Count.set(ev, (event7Count.get(ev) || 0) + 1)
    const det = (item.detail || '').trim().toLowerCase()
    if (det) detailCount.set(det, (detailCount.get(det) || 0) + 1)
    if (item.user) {
      const entry = byUserMap.get(item.user) || { userId: item.user, userName: 'Usuário', count: 0 }
      entry.count += 1
      byUserMap.set(item.user, entry)
    }
  }

  const eventList = [...eventCount.entries()]
    .map(([event, count]) => ({ event, count }))
    .sort((a, b) => b.count - a.count)
  const detailList = [...detailCount.entries()]
    .map(([detail, count]) => ({ detail, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  return {
    total: items.length,
    last7: items.filter((i) => i.created >= d7).length,
    last30: items.filter((i) => i.created >= d30).length,
    byEvent: eventList,
    last7ByEvent: event7Count,
    topDetails: detailList,
    byUser: [...byUserMap.values()].sort((a, b) => b.count - a.count),
    recent: items.slice(0, 20),
  }
}
