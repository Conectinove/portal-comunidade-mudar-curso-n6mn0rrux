// src/services/editorDocumentState.ts
// Persistência do documento do Editor Avançado v2.0 (Typing Lab).
// Salva em lab_canvas_states (1 registro por usuário + course_id) com fallback
// local transparente quando o usuário não está autenticado ou o backend falha.

import pb from '@/lib/pocketbase/client'

export interface EditorDocumentState {
  html: string
  title: string
  templateId: string | null
  fontFamily: string
  fontSize: string
  activeSpace?: string
  excelGrid?: Record<
    string,
    {
      value: string
      bold?: boolean
      bg?: string
      color?: string
      align?: 'left' | 'center' | 'right'
    }
  >
  codeFiles?: { html: string; css: string; js: string }
  presentationSlides?: any[]
  /** Quadro profissional do Editor Avançado (sincronizado em tempo real). */
  boardElements?: unknown[]
  boardConnectors?: unknown[]
  updatedAt: string
}

export const EDITOR_DOC_COURSE_ID = 'editor-avancado-v2'
/** course_id que identifica o registro do quadro compartilhado em lab_canvas_states. */
export const ADVANCED_BOARD_COURSE_ID = 'advanced-board-v1'

const LOCAL_KEY = 'mudarcurso_editor_v2_state'

function readLocal(): EditorDocumentState | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw) return JSON.parse(raw) as EditorDocumentState
  } catch {
    /* ignore */
  }
  return null
}

function writeLocal(state: EditorDocumentState) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

interface CanvasStateRecord {
  id: string
  user: string
  course_id: string
  name: string
  state_json: Partial<EditorDocumentState> | null
  updated: string
}

/** Carrega o último documento salvo do usuário (backend, com fallback local). */
export async function loadEditorDocumentState(
  userId?: string,
): Promise<EditorDocumentState | null> {
  const uid = userId || pb.authStore.record?.id
  if (uid) {
    try {
      const res = await pb.collection('lab_canvas_states').getList<CanvasStateRecord>(1, 1, {
        filter: `user = "${uid}" && course_id = "${EDITOR_DOC_COURSE_ID}"`,
        sort: '-updated',
        requestKey: null,
      })
      const rec = res.items[0]
      const json = rec?.state_json
      if (json && typeof json.html === 'string' && json.html.trim()) {
        return {
          html: json.html,
          title: json.title || 'Documento sem título',
          templateId: json.templateId || null,
          fontFamily: json.fontFamily || 'Arial',
          fontSize: json.fontSize || '16px',
          activeSpace: json.activeSpace || 'word',
          excelGrid: json.excelGrid || undefined,
          codeFiles: json.codeFiles || undefined,
          presentationSlides: json.presentationSlides || undefined,
          updatedAt: rec.updated || new Date().toISOString(),
        }
      }
    } catch (err) {
      console.warn('[editorDocumentState] Falha ao consultar backend:', err)
    }
  }
  return readLocal()
}

export interface SaveEditorStateResult {
  savedToBackend: boolean
  updatedAt: string
  error?: string
}

/** Salva (create/update) o documento do editor — retorna quando foi salvo e onde. */
export async function saveEditorDocumentState(
  state: Omit<EditorDocumentState, 'updatedAt'>,
  userId?: string,
): Promise<SaveEditorStateResult> {
  const updatedAt = new Date().toISOString()
  const full: EditorDocumentState = { ...state, updatedAt }

  // Backup local imediato — nunca perde o texto, mesmo sem rede.
  writeLocal(full)

  const uid = userId || pb.authStore.record?.id
  if (!uid) return { savedToBackend: false, updatedAt }

  const payload = {
    user: uid,
    course_id: EDITOR_DOC_COURSE_ID,
    name: state.title || 'Documento sem título',
    state_json: full as unknown as Record<string, unknown>,
  }

  try {
    const existing = await pb.collection('lab_canvas_states').getList<CanvasStateRecord>(1, 1, {
      filter: `user = "${uid}" && course_id = "${EDITOR_DOC_COURSE_ID}"`,
      requestKey: null,
    })
    if (existing.items.length > 0) {
      await pb.collection('lab_canvas_states').update(existing.items[0].id, payload)
    } else {
      await pb.collection('lab_canvas_states').create(payload)
    }
    return { savedToBackend: true, updatedAt }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido'
    console.warn('[editorDocumentState] Falha ao gravar no backend:', message)
    return { savedToBackend: false, updatedAt, error: message }
  }
}

/**
 * Grava o estado do QUADRO compartilhado em lab_canvas_states com
 * course_id = ADVANCED_BOARD_COURSE_ID (registro por usuário + curso fixo).
 * É esse registro que o boardRealtime (fetchLatestBoardState/subscribe)
 * lê dos peers — sem ele a colaboração em tempo real não vê nada.
 */
export async function saveBoardDocumentState(
  boardElements: unknown[],
  boardConnectors: unknown[],
  title?: string,
): Promise<SaveEditorStateResult> {
  const updatedAt = new Date().toISOString()
  const uid = pb.authStore.record?.id

  // Backup local leve (o quadro convive no state geral do documento).
  try {
    const prev = readLocal()
    writeLocal({
      ...(prev || {
        html: '',
        title: 'Documento sem título',
        templateId: null,
        fontFamily: 'Arial',
        fontSize: '16px',
      }),
      boardElements,
      boardConnectors,
      updatedAt,
    })
  } catch {
    /* ignore */
  }

  if (!uid) return { savedToBackend: false, updatedAt }

  const payload = {
    user: uid,
    course_id: ADVANCED_BOARD_COURSE_ID,
    name: title || 'Quadro compartilhado do Editor Avançado',
    state_json: { boardElements, boardConnectors, updatedAt } as unknown as Record<string, unknown>,
  }

  try {
    const existing = await pb.collection('lab_canvas_states').getList<CanvasStateRecord>(1, 1, {
      filter: `user = "${uid}" && course_id = "${ADVANCED_BOARD_COURSE_ID}"`,
      requestKey: null,
    })
    if (existing.items.length > 0) {
      await pb.collection('lab_canvas_states').update(existing.items[0].id, payload)
    } else {
      await pb.collection('lab_canvas_states').create(payload)
    }
    return { savedToBackend: true, updatedAt }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido'
    console.warn('[editorDocumentState] Falha ao gravar estado do quadro:', message)
    return { savedToBackend: false, updatedAt, error: message }
  }
}
