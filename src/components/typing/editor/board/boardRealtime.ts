// src/components/typing/editor/board/boardRealtime.ts
// Colaboração em tempo real no quadro profissional (Editor Avançado v2).
// Fonte da verdade: lab_canvas_states com course_id = ADVANCED_BOARD_COURSE_ID
// (a MESMA coleção do autosave do documento — editorDocumentState.ts).
// Cada participante grava o PRÓPRIO registro (user + course_id) e subscreve a
// coleção filtrando por course_id: a edição de um peer chega via onRemoteState
// (que só APLICA o estado — nunca re-salva), ignorando o eco próprio.

import pb from '@/lib/pocketbase/client'
import { ADVANCED_BOARD_COURSE_ID } from '@/services/editorDocumentState'

export interface BoardRealtimeOptions {
  /** course_id que identifica o quadro compartilhado (padrão: ADVANCED_BOARD_COURSE_ID). */
  courseId: string
  /** Chamado quando OUTRO usuário gravou um novo state_json para o quadro. */
  onRemoteState: (stateJson: Record<string, unknown>, updatedBy: string) => void
  /** Chamado quando um OUTRO editor grava o quadro (presença p/ indicador). */
  onPeerActivity?: () => void
  /**
   * Alerta de ALTERAÇÃO do quadro por peer: chamado além de onPeerActivity
   * com o nome do autor da mudança (expandido do relation `user`).
   */
  onRemoteChange?: (changedByName: string, changedById: string) => void
}

interface CanvasStateRecord {
  id: string
  user: string
  course_id: string
  state_json: Record<string, unknown> | null
  updated: string
  expand?: { user?: { id: string; name?: string; username?: string; email?: string } }
}

function peerDisplayName(record: CanvasStateRecord): string {
  const u = record.expand?.user
  if (!u) return 'outro participante'
  return u.name || u.username || u.email || 'outro participante'
}

export interface BoardRealtimeHandle {
  unsubscribe: () => void
}

/**
 * Busca o state_json mais recente gravado para o quadro (course_id) por
 * QUALQUER usuário — usado ao abrir o quadro para sincronizar com o peer.
 */
export async function fetchLatestBoardState(
  courseId: string = ADVANCED_BOARD_COURSE_ID,
): Promise<Record<string, unknown> | null> {
  try {
    const res = await pb.collection('lab_canvas_states').getList<CanvasStateRecord>(1, 1, {
      filter: `course_id = "${courseId}"`,
      sort: '-updated',
      requestKey: null,
    })
    const json = res.items[0]?.state_json
    return json && typeof json === 'object' ? json : null
  } catch (err) {
    console.warn('[boardRealtime] Falha ao buscar estado mais recente do quadro:', err)
    return null
  }
}

/**
 * Subscreve a coleção lab_canvas_states e dispara onRemoteState quando
 * QUALQUER registro do quadro (course_id) muda por outro usuário. Como cada
 * participante grava o PRÓPRIO registro (user + course_id), o subscribe é na
 * coleção inteira com filtro client-side — subscrever por id de um único
 * registro esconderia as gravações dos demais peers.
 */
export async function subscribeToBoardState(
  options: BoardRealtimeOptions,
): Promise<BoardRealtimeHandle | null> {
  const me = pb.authStore.record?.id
  if (!me) return null

  try {
    const unsubscribe = await pb
      .collection('lab_canvas_states')
      .subscribe<CanvasStateRecord>('*', (e) => {
        if (e.action !== 'update' && e.action !== 'create') return
        const rec = e.record as unknown as CanvasStateRecord
        if (rec.course_id !== options.courseId) return
        // Ignora eco da própria gravação (o autosave já atualizou o estado local).
        if (rec.user === me) return
        options.onPeerActivity?.()
        options.onRemoteChange?.(peerDisplayName(rec), rec.user)
        const json = rec.state_json
        if (json && typeof json === 'object') {
          options.onRemoteState(json, rec.user)
        }
      })

    return { unsubscribe }
  } catch (err) {
    console.warn('[boardRealtime] Falha ao subscrever lab_canvas_states:', err)
    return null
  }
}

/**
 * Gate de permissão para o usuário atual num quadro compartilhado.
 * Dono (já gravou o quadro em lab_canvas_states) → edit; convidado só-vê →
 * view; convidado com can_edit → edit.
 */
export async function resolveBoardPermission(boardId: string): Promise<{
  isOwner: boolean
  canEdit: boolean
  sharedWithMe: boolean
}> {
  const me = pb.authStore.record?.id
  if (!me || !boardId) return { isOwner: true, canEdit: true, sharedWithMe: false }
  try {
    // Dono = quem já tem registro do quadro compartilhado (course_id fixo).
    const res = await pb.collection('lab_canvas_states').getList(1, 1, {
      filter: `course_id = "${ADVANCED_BOARD_COURSE_ID}" && user = "${me}"`,
      requestKey: null,
    })
    if (res.items.length > 0) return { isOwner: true, canEdit: true, sharedWithMe: false }
    const shares = await pb.collection('board_shares').getList(1, 20, {
      filter: `board_id = "${boardId}" && shared_with = "${me}"`,
      requestKey: null,
    })
    if (shares.items.length === 0) return { isOwner: true, canEdit: true, sharedWithMe: false }
    const canEdit = shares.items.some(
      (s) => (s as unknown as { can_edit?: boolean }).can_edit === true,
    )
    return { isOwner: false, canEdit, sharedWithMe: true }
  } catch (err) {
    console.warn('[boardRealtime] Falha ao resolver permissão do quadro:', err)
    return { isOwner: true, canEdit: true, sharedWithMe: false }
  }
}
