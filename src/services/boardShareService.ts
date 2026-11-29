// src/services/boardShareService.ts
// Compartilhamento de quadros (InfiniteBoard) entre usuários — coleção board_shares.
// Campos (migration 1775000003): board_owner, shared_with (relation users),
// board_id (text) e permission (select view|edit).
import pb from '@/lib/pocketbase/client'

/** Identificador estável do quadro principal do Editor Avançado. */
export const ADVANCED_BOARD_ID = 'editor-avancado-quadro-1'

export interface BoardShareRecord {
  id: string
  board_id: string
  permission: 'view' | 'edit'
  can_edit?: boolean
  board_owner: string
  shared_with: string
  expand?: {
    shared_with?: { id: string; name: string; email: string }
    board_owner?: { id: string; name: string; email: string }
  }
}

export interface ShareableUser {
  id: string
  name: string
  email: string
}

const COLLECTION = 'board_shares'

/** Busca usuários para compartilhar (filtro name ~ q || email ~ q). */
export async function searchUsersToShare(q: string): Promise<ShareableUser[]> {
  const term = q.trim().replace(/"/g, '')
  const filter = term ? `(name ~ "${term}" || email ~ "${term}")` : ''
  const list = await pb.collection('users').getList(1, 8, {
    filter,
    sort: '-created',
  })
  return list.items.map((u) => ({
    id: u.id,
    name: (u.name as string) || (u.email as string) || 'Usuário',
    email: (u.email as string) || '',
  }))
}

/** Compartilhamentos que EU recebi para um quadro (selo "Compartilhado com você"). */
export async function listMyBoardShares(boardId: string): Promise<BoardShareRecord[]> {
  const me = pb.authStore.model?.id
  if (!me || !boardId) return []
  const list = await pb.collection(COLLECTION).getList(1, 20, {
    filter: `board_id = "${boardId}" && shared_with = "${me}"`,
    expand: 'board_owner,shared_with',
  })
  return list.items as unknown as BoardShareRecord[]
}

/** Compartilhamentos que EU criei para um quadro (gerenciar no modal). */
export async function listBoardSharesByOwner(boardId: string): Promise<BoardShareRecord[]> {
  const me = pb.authStore.model?.id
  if (!me || !boardId) return []
  const list = await pb.collection(COLLECTION).getList(1, 50, {
    filter: `board_id = "${boardId}" && board_owner = "${me}"`,
    expand: 'shared_with',
  })
  return list.items as unknown as BoardShareRecord[]
}

export async function createBoardShare(
  boardId: string,
  sharedWithId: string,
  permission: 'view' | 'edit',
): Promise<void> {
  // Idempotência: se o compartilhamento já existe para este quadro + usuário,
  // não cria de novo (evita share E notificação duplicados no sino).
  const existing = await pb.collection(COLLECTION).getList(1, 1, {
    filter: `board_id = "${boardId}" && shared_with = "${sharedWithId}"`,
    requestKey: null,
  })
  if (existing.items.length > 0) return

  await pb.collection(COLLECTION).create({
    board_id: boardId,
    board_owner: pb.authStore.model?.id,
    shared_with: sharedWithId,
    permission,
    can_edit: permission === 'edit',
  })

  // Notificação no sino do destinatário (coleção notifications — campo de
  // destinatário confirmado no banco REAL: `user`). Falha no aviso não
  // desfaz o compartilhamento.
  const me = pb.authStore.model as { name?: string; username?: string } | null
  const ownerName = me?.name || me?.username || 'Alguém'
  try {
    const body =
      permission === 'edit'
        ? `${ownerName} compartilhou um quadro com você — você PODE EDITAR em tempo real.`
        : `${ownerName} compartilhou um quadro com você (somente visualização).`
    // Idempotência da notificação: chave = destinatário + tipo + corpo exato
    // (corpo codifica dono + permissão). Evita sino duplicado em re-share ou
    // duplo clique, sem bloquear avisos de OUTROS quadros/donos.
    const dup = await pb.collection('notifications').getList(1, 1, {
      filter: `user = "${sharedWithId}" && type = "board_share" && body = "${body.replace(/"/g, '\\"')}"`,
      requestKey: null,
    })
    if (dup.items.length > 0) return
    await pb.collection('notifications').create({
      user: sharedWithId,
      title: '🧩 Quadro compartilhado com você',
      body,
      link: '/typing-lab/editor-avancado',
      type: 'board_share',
      read: false,
    })
  } catch (err) {
    console.warn('[boardShareService] Falha ao criar notificação de compartilhamento:', err)
  }
}

/** Alterna "Pode editar" / "Só ver" de um convite existente (dono do quadro). */
export async function updateBoardShareCanEdit(shareId: string, canEdit: boolean): Promise<void> {
  await pb.collection(COLLECTION).update(shareId, {
    can_edit: canEdit,
    permission: canEdit ? 'edit' : 'view',
  })
}

export async function deleteBoardShare(shareId: string): Promise<void> {
  await pb.collection(COLLECTION).delete(shareId)
}
