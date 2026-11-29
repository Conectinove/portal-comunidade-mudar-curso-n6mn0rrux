// src/services/portalCommentsService.ts
// Comentários nos registros (cards) dos portais — coleção portal_comments
// (migration 1775000005: portal_item_id text, author relation users, content).
import pb from '@/lib/pocketbase/client'

export interface PortalCommentRecord {
  id: string
  portal_item_id: string
  author: string
  content: string
  created: string
  updated?: string
  expand?: {
    author?: { id: string; name?: string; username?: string; email?: string }
  }
}

const COLLECTION = 'portal_comments'

function authorDisplayName(expanded?: PortalCommentRecord['expand']['author']): string {
  if (!expanded) return 'Usuário'
  return expanded.name || expanded.username || expanded.email || 'Usuário'
}

/** Lista comentários de um registro de portal, do mais antigo para o mais novo. */
export async function listPortalComments(portalItemId: string): Promise<PortalCommentRecord[]> {
  if (!portalItemId) return []
  const list = await pb.collection(COLLECTION).getList<PortalCommentRecord>(1, 100, {
    filter: `portal_item_id = "${portalItemId.replace(/"/g, '')}"`,
    sort: 'created',
    expand: 'author',
    requestKey: null,
  })
  return list.items
}

/**
 * Contagem de comentários agrupada por registro em UMA chamada
 * (uma listagem de até 500 comentários, agrupada no cliente — sem N+1 por card).
 */
export async function countPortalCommentsByItem(
  portalItemIds: string[],
): Promise<Record<string, number>> {
  const counts: Record<string, number> = {}
  const ids = (portalItemIds || []).filter(Boolean)
  if (ids.length === 0) return counts

  try {
    const filter = ids.map((id) => `portal_item_id = "${id.replace(/"/g, '')}"`).join(' || ')
    const list = await pb.collection(COLLECTION).getList<PortalCommentRecord>(1, 500, {
      filter,
      sort: '-created',
      requestKey: null,
    })
    for (const item of list.items) {
      counts[item.portal_item_id] = (counts[item.portal_item_id] || 0) + 1
    }
  } catch (err) {
    console.warn('[portalCommentsService] Falha ao carregar contagens de comentários:', err)
  }
  return counts
}

/** Contagem de comentários de um registro (para o selo no card). */
export async function countPortalComments(portalItemId: string): Promise<number> {
  if (!portalItemId) return 0
  try {
    const list = await pb.collection(COLLECTION).getList(1, 1, {
      filter: `portal_item_id = "${portalItemId.replace(/"/g, '')}"`,
      requestKey: null,
    })
    return list.totalItems
  } catch (err) {
    console.warn('[portalCommentsService] Falha ao contar comentários:', err)
    return 0
  }
}

/** Cria um comentário no registro de portal (author = usuário autenticado). */
export async function createPortalComment(
  portalItemId: string,
  content: string,
): Promise<PortalCommentRecord> {
  const me = pb.authStore.record?.id
  if (!me) throw new Error('Você precisa estar autenticado para comentar.')
  return pb.collection(COLLECTION).create<PortalCommentRecord>({
    portal_item_id: portalItemId,
    author: me,
    content: content.trim().slice(0, 2000),
  })
}

export { authorDisplayName }
