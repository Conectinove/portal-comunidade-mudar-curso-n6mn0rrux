// Presets de filtros do feed — persistidos por usuário na coleção
// `feed_filter_presets` (PocketBase), com fallback para localStorage quando
// o visitante não está logado ou a coleção ainda não existe no backend.

import type { PostContentType } from '@/types/community'
import type { FeedDateFilterState } from '@/components/community/FeedDateFilter'

export interface FeedPresetFilters {
  query?: string
  authorId?: string
  authorName?: string
  tag?: string
  period?: '24h' | '7d' | '30d' | 'custom' | 'all'
  customDateStart?: string
  customDateEnd?: string
  contentTypes?: PostContentType[]
}

export interface FeedFilterPreset {
  id: string
  name: string
  filters: FeedPresetFilters
  created_at?: string
}

const COLLECTION = 'feed_filter_presets'
const LS_KEY = 'feed_filter_presets'

export function buildPresetFilters(state: {
  searchQuery: string
  authorId: string
  authorName?: string
  tag: string
  period: '24h' | '7d' | '30d' | 'custom' | 'all'
  customDateStart: string
  customDateEnd: string
  contentTypes: PostContentType[]
}): FeedPresetFilters {
  const f: FeedPresetFilters = {}
  if (state.searchQuery.trim()) f.query = state.searchQuery.trim()
  if (state.authorId) {
    f.authorId = state.authorId
    f.authorName = state.authorName || undefined
  }
  if (state.tag) f.tag = state.tag
  if (state.period !== 'all') f.period = state.period
  if (state.period === 'custom') {
    if (state.customDateStart) f.customDateStart = state.customDateStart
    if (state.customDateEnd) f.customDateEnd = state.customDateEnd
  }
  if (state.contentTypes.length > 0) f.contentTypes = state.contentTypes
  return f
}

function normalize(raw: Record<string, unknown>): FeedFilterPreset | null {
  if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string' || !raw.name.trim()) {
    return null
  }
  const f = (raw.filters ?? {}) as Record<string, unknown>
  return {
    id: raw.id,
    name: raw.name,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : undefined,
    filters: {
      query: typeof f.query === 'string' ? f.query : undefined,
      authorId: typeof f.authorId === 'string' ? f.authorId : undefined,
      authorName: typeof f.authorName === 'string' ? f.authorName : undefined,
      tag: typeof f.tag === 'string' ? f.tag : undefined,
      period: (['24h', '7d', '30d', 'custom', 'all'] as const).find((p) => p === f.period),
      customDateStart: typeof f.customDateStart === 'string' ? f.customDateStart : undefined,
      customDateEnd: typeof f.customDateEnd === 'string' ? f.customDateEnd : undefined,
      contentTypes: Array.isArray(f.contentTypes)
        ? (f.contentTypes.filter((t) => typeof t === 'string') as PostContentType[])
        : undefined,
    },
  }
}

// ---- localStorage (visitante / fallback) ----

function lsRead(): FeedFilterPreset[] {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((p) => normalize(p as Record<string, unknown>))
      .filter((p): p is FeedFilterPreset => p !== null)
  } catch {
    return []
  }
}

function lsWrite(list: FeedFilterPreset[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(list))
  } catch {
    // storage cheio/indisponível — ignora silenciosamente
  }
}

// ---- PocketBase (usuário logado) ----

async function pbList(userId: string): Promise<FeedFilterPreset[]> {
  const { pb } = await import('@/lib/pocketbase/client')
  const recs = await pb.collection(COLLECTION).getList(1, 50, {
    filter: pb.filter('user = {:uid}', { uid: userId }),
    sort: '-created',
  })
  return recs.items
    .map((r) =>
      normalize({
        id: r.id,
        name: r.get('name'),
        filters: r.get('filters'),
        created_at: r.get('created'),
      }),
    )
    .filter((p): p is FeedFilterPreset => p !== null)
}

export async function listPresets(userId?: string | null): Promise<FeedFilterPreset[]> {
  if (!userId) return lsRead()
  try {
    return await pbList(userId)
  } catch {
    return lsRead()
  }
}

export async function savePreset(
  userId: string,
  name: string,
  filters: FeedPresetFilters,
): Promise<FeedFilterPreset> {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Nome do preset é obrigatório')
  const presets = await listPresets(userId)
  const existing = presets.find((p) => p.name.toLowerCase() === trimmed.toLowerCase())
  if (existing) {
    // atualiza o preset existente com o mesmo nome
    const { pb } = await import('@/lib/pocketbase/client')
    await pb.collection(COLLECTION).update(existing.id, { name: trimmed, filters })
    return { ...existing, filters }
  }
  const { pb } = await import('@/lib/pocketbase/client')
  const rec = await pb.collection(COLLECTION).create({ user: userId, name: trimmed, filters })
  return normalize({ id: rec.id, name: rec.get('name'), filters: rec.get('filters') })!
}

export async function deletePreset(userId: string | null, presetId: string): Promise<void> {
  if (!userId) {
    lsWrite(lsRead().filter((p) => p.id !== presetId))
    return
  }
  try {
    const { pb } = await import('@/lib/pocketbase/client')
    await pb.collection(COLLECTION).delete(presetId)
  } catch {
    // se falhar no servidor, remove localmente para a UI refletir
  }
  lsWrite(lsRead().filter((p) => p.id !== presetId))
}
