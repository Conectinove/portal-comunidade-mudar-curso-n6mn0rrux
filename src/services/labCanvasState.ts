// src/services/labCanvasState.ts
// Persistência do estado do Canvas do CtLabs Studio (Typing Lab) por usuário + curso
// na coleção lab_canvas_states, com fallback local quando o backend falha.

import pb from '@/lib/pocketbase/client'

export interface CanvasElement {
  id: string
  type: 'text' | 'image' | 'rect'
  x: number
  y: number
  w: number
  h: number
  text?: string
  src?: string
  fill?: string
  fontSize?: number
  groupId?: string | null
}

export interface CanvasState {
  elements: CanvasElement[]
  background: string
}

export interface LabCanvasStateRecord {
  id: string
  user: string
  course_id: string
  name: string
  state_json: CanvasState | string | null
  created: string
  updated: string
  _sync_status?: 'saved' | 'unsynced'
}

export const LAB_CANVAS_COURSE_ID = 'typing-lab-ctlabs-studio'
const LOCAL_KEY = 'mudarcurso_lab_canvas_states'

export const EMPTY_CANVAS_STATE: CanvasState = { elements: [], background: '#ffffff' }

function parseState(raw: CanvasState | string | null | undefined): CanvasState {
  if (!raw) return { ...EMPTY_CANVAS_STATE }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw) as CanvasState
      return { ...EMPTY_CANVAS_STATE, ...parsed }
    } catch {
      return { ...EMPTY_CANVAS_STATE }
    }
  }
  return { ...EMPTY_CANVAS_STATE, ...raw }
}

function readLocal(courseId: string): LabCanvasStateRecord | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return null
    const list = JSON.parse(raw) as LabCanvasStateRecord[]
    return list.find((r) => r.course_id === courseId) || null
  } catch {
    return null
  }
}

function writeLocal(courseId: string, record: LabCanvasStateRecord) {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    const list = raw ? (JSON.parse(raw) as LabCanvasStateRecord[]) : []
    const next = [...list.filter((r) => r.course_id !== courseId), record].slice(-20)
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}

/** Carrega o estado salvo do canvas do usuário (backend, com fallback local). */
export async function getCanvasState(
  courseId: string = LAB_CANVAS_COURSE_ID,
): Promise<{ state: CanvasState; synced: boolean }> {
  const uid = pb.authStore.record?.id
  if (uid) {
    try {
      const res = await pb.collection('lab_canvas_states').getList<LabCanvasStateRecord>(1, 1, {
        filter: `user = "${uid}" && course_id = "${courseId}"`,
        sort: '-updated',
        requestKey: null,
      })
      if (res.items && res.items.length > 0) {
        return { state: parseState(res.items[0].state_json), synced: true }
      }
    } catch (err) {
      console.warn('[lab_canvas_states] Falha ao consultar backend, usando cache local:', err)
    }
  }
  const local = readLocal(courseId)
  if (local) return { state: parseState(local.state_json), synced: false }
  return { state: { ...EMPTY_CANVAS_STATE, elements: [] }, synced: false }
}

export interface SaveCanvasResult {
  savedToBackend: boolean
  error?: string
}

/** Salva (cria ou atualiza) o estado do canvas do usuário para o curso. */
export async function saveCanvasState(
  state: CanvasState,
  courseId: string = LAB_CANVAS_COURSE_ID,
): Promise<SaveCanvasResult> {
  const uid = pb.authStore.record?.id || ''
  const payload = {
    user: uid,
    course_id: courseId,
    name: 'Canvas CtLabs Studio',
    state_json: state,
  }

  if (uid) {
    try {
      const existing = await pb
        .collection('lab_canvas_states')
        .getList<LabCanvasStateRecord>(1, 1, {
          filter: `user = "${uid}" && course_id = "${courseId}"`,
          requestKey: null,
        })
      if (existing.items && existing.items.length > 0) {
        await pb.collection('lab_canvas_states').update(existing.items[0].id, payload)
      } else {
        await pb.collection('lab_canvas_states').create(payload)
      }
      return { savedToBackend: true }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      console.warn('[lab_canvas_states] Falha ao gravar no backend:', message)
      writeLocal(courseId, {
        id: 'local_' + Date.now(),
        ...payload,
        created: new Date().toISOString(),
        updated: new Date().toISOString(),
        _sync_status: 'unsynced',
      })
      return { savedToBackend: false, error: message }
    }
  }

  writeLocal(courseId, {
    id: 'local_' + Date.now(),
    ...payload,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    _sync_status: 'unsynced',
  })
  return {
    savedToBackend: false,
    error: 'Usuário não autenticado — canvas mantido apenas neste dispositivo.',
  }
}
