// src/components/typing/editor/board/boardRealtime.ts
// Colaboração em tempo real no quadro profissional (Editor Avançado v2).
// Fonte da verdade: lab_canvas_states (a MESMA coleção que o autosave do
// documento já usa — editorDocumentState.ts), filtrada por course_id =
// ADVANCED_BOARD_ID. Cada participante subscreve o registro do quadro e aplica
// as mudanças dos OUTROS usuários (ignorando o eco das próprias gravações).

import pb from '@/lib/pocketbase/client'

export interface BoardRealtimeOptions {
  /** course_id que identifica o quadro compartilhado (ADVANCED_BOARD_ID). */
  courseId: string
  /** Chamado quando OUTRO usuário gravou um novo state_json para o quadro. */
  onRemoteState: (stateJson: Record<string, unknown>, updatedBy: string) => void
  /** Chamado quando um OUTRO editor grava o quadro (presença p/ indicador). */
  onPeerActivity?: () => void
}

interface CanvasStateRecord {
  id: string
  user: string
  course_id: string
  state_json: Record<string, unknown> | null
  updated: string
}

export interface BoardRealtimeHandle {
  unsubscribe: () => void
}

/**
 * Busca o state_json mais recente gravado para o quadro (course_id) por
 * QUALQUER usuário — usado ao abrir o quadro para sincronizar com o peer.
 */
export async function fetchLatestBoardState(
  courseId: string,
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
 * Subscreve a coleção lab_canvas_states e dispara onRemoteState quando o
 * registro do quadro (course_id) muda por outro usuário. Debounce leve é
 * feito pelo chamador; aqui apenas filtramos o eco próprio.
 *
 * Se ainda NÃO existe registro para o quadro, cai para subscribe na coleção
 * inteira (filtro client-side) e troca para o registro assim que ele nascer.
 */
export async function subscribeToBoardState(
  options: BoardRealtimeOptions,
): Promise<BoardRealtimeHandle | null> {
  const me = pb.authStore.record?.id
  if (!me) return null

  try {
    // Descobre o registro atual do quadro para subscrever por ID (mais barato
    // que subscribe em coleção inteira).
    const res = await pb.collection('lab_canvas_states').getList<CanvasStateRecord>(1, 1, {
      filter: `course_id = "${options.courseId}"`,
      sort: '-updated',
      requestKey: null,
    })
    const record = res.items[0]
    if (!record) {
      // Quadro ainda sem registro: observa a coleção inteira até o primeiro
      // gravar (frequência baixa de coleções lab_*; fallback aceitável).
      const fallbackUnsub = await pb
        .collection('lab_canvas_states')
        .subscribe<CanvasStateRecord>('*', (e) => {
          if (e.action !== 'update' && e.action !== 'create') return
          const rec = e.record as unknown as CanvasStateRecord
          if (rec.course_id !== options.courseId) return
          if (rec.user === me) return
          options.onPeerActivity?.()
          const json = rec.state_json
          if (json && typeof json === 'object') {
            options.onRemoteState(json, rec.user)
          }
        })
      return { unsubscribe: fallbackUnsub }
    }

    const unsubscribe = await pb
      .collection('lab_canvas_states')
      .subscribe<CanvasStateRecord>(record.id, (e) => {
        if (e.action !== 'update') return
        // Ignora eco da própria gravação (o autosave já atualizou o estado local).
        if (e.record.user === me) return
        options.onPeerActivity?.()
        const json = e.record.state_json
        if (json && typeof json === 'object') {
          options.onRemoteState(json, e.record.user)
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
 * Dono (nenhum share necessário) → edit; convidado só-vê → view;
 * convidado com can_edit → edit.
 */
export async function resolveBoardPermission(boardId: string): Promise<{
  isOwner: boolean
  canEdit: boolean
  sharedWithMe: boolean
}> {
  const me = pb.authStore.record?.id
  if (!me || !boardId) return { isOwner: true, canEdit: true, sharedWithMe: false }
  try {
    const res = await pb.collection('lab_canvas_states').getList(1, 1, {
      filter: `course_id = "${boardId}" && user = "${me}"`,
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
