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
 * Subscreve a coleção lab_canvas_states e dispara onRemoteState quando o
 * registro do quadro (course_id) muda por outro usuário. Debounce leve é
 * feito pelo chamador; aqui apenas filtramos o eco próprio.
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
    if (!record) return null

    const unsubscribe = await pb
      .collection('lab_canvas_states')
      .subscribe<CanvasStateRecord>(record.id, (e) => {
        if (e.action !== 'update') return
        // Ignora eco da própria gravação (o autosave já atualizou o estado local).
        if (e.record.user === me) return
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
