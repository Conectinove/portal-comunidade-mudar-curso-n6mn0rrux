// src/services/labCanvasState.ts
// Persistência do estado do Canvas do CtLabs Studio (Typing Lab) por usuário + curso
// na coleção lab_canvas_states, com fallback local quando o backend falha.

import pb from '@/lib/pocketbase/client'

export type CanvasElementType =
  | 'text'
  | 'image'
  | 'rect'
  | 'circle'
  | 'triangle'
  | 'star'
  | 'polygon'
  | 'line'
  | 'frame'

export interface CanvasElement {
  id: string
  type: CanvasElementType
  name?: string
  x: number
  y: number
  w: number
  h: number
  text?: string
  src?: string
  fill?: string
  stroke?: string
  strokeWidth?: number
  radius?: number
  opacity?: number
  rotation?: number
  fontSize?: number
  fontWeight?: number
  fontFamily?: string
  align?: 'left' | 'center' | 'right'
  fit?: 'cover' | 'contain'
  points?: number
  visible?: boolean
}

export interface CanvasState {
  elements: CanvasElement[]
  background: string
  background_image?: string
  width: number
  height: number
  name: string
  snap_to_grid?: boolean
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

export const EMPTY_CANVAS_STATE: CanvasState = {
  elements: [],
  background: '#F8FAFC',
  width: 800,
  height: 500,
  name: 'Novo design',
  snap_to_grid: false,
}

function parseState(raw: CanvasState | string | null | undefined): CanvasState {
  if (!raw) return { ...EMPTY_CANVAS_STATE }
  let parsed: Partial<CanvasState> = {}
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw) as Partial<CanvasState>
    } catch {
      return { ...EMPTY_CANVAS_STATE }
    }
  } else {
    parsed = raw
  }
  return {
    ...EMPTY_CANVAS_STATE,
    ...parsed,
    elements: Array.isArray(parsed.elements) ? parsed.elements : [],
    width: Number(parsed.width) || EMPTY_CANVAS_STATE.width,
    height: Number(parsed.height) || EMPTY_CANVAS_STATE.height,
  }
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
    name: state.name || 'Canvas CtLabs Studio',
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

export interface CanvasAiRequest {
  mode: 'full' | 'update'
  prompt: string
  width: number
  height: number
  element?: CanvasElement | null
}

export interface CanvasAiResult {
  mode: 'full' | 'update'
  background?: string | null
  elements: CanvasElement[]
}

/** Chama o agente de IA do canvas (hook lab_canvas_ai.js no backend). */
export async function generateCanvasAi(req: CanvasAiRequest): Promise<CanvasAiResult> {
  // pb.send resolve para o corpo JSON já parseado (padrão do SDK) — aceitamos
  // também o formato embrulhado { data: … } por robustez.
  const res = (await pb.send('/backend/v1/typing-lab/canvas/generate', {
    method: 'POST',
    body: JSON.stringify({
      mode: req.mode,
      prompt: req.prompt,
      width: req.width,
      height: req.height,
      element: req.element || null,
    }),
  })) as CanvasAiResult & { data?: CanvasAiResult }
  const data = res && Array.isArray(res.elements) ? res : res?.data
  if (!data || !Array.isArray(data.elements)) {
    throw new Error('Resposta inesperada da IA do canvas.')
  }
  return {
    mode: data.mode || req.mode,
    background: data.background ?? null,
    elements: data.elements,
  }
}
