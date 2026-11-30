// Ponte entre módulos do Typing Lab e o resto do portal: leva o conteúdo de um
// modelo/texto (galeria de textos-exercicios, Editor Avançado, importação de
// arquivos) para o laboratório de digitação via sessionStorage — sem duplicar
// conteúdo e sem recarregar a página.
const PRACTICE_KEY = 'ctlabs_typing_practice_payload'
const EDITOR_OPEN_KEY = 'ctlabs_editor_open_payload'

export interface TypingPracticePayload {
  title: string
  text: string
  source: string
}

export interface EditorOpenPayload {
  id: string
  tipo: string
  title: string
  text: string
}

/** Guarda um texto para ser consumido pelo /typing-lab na próxima montagem. */
export function sendTextToTypingLab(payload: TypingPracticePayload): void {
  try {
    sessionStorage.setItem(PRACTICE_KEY, JSON.stringify({ ...payload, ts: Date.now() }))
  } catch (err) {
    console.warn('[typingLabBridge] Erro ao guardar payload de prática:', err)
  }
}

/** Lê (e consome) o payload de prática enviado por outro módulo. */
export function consumeTypingPracticePayload(): TypingPracticePayload | null {
  try {
    const raw = sessionStorage.getItem(PRACTICE_KEY)
    if (!raw) return null
    sessionStorage.removeItem(PRACTICE_KEY)
    const parsed = JSON.parse(raw) as TypingPracticePayload & { ts?: number }
    if (!parsed?.text) return null
    // Ignora payloads muito antigos (mais de 10 minutos)
    if (parsed.ts && Date.now() - parsed.ts > 10 * 60 * 1000) return null
    return {
      title: parsed.title || 'Texto de treino',
      text: parsed.text,
      source: parsed.source || 'portal',
    }
  } catch {
    return null
  }
}

/** Guarda um modelo para o Editor Avançado abrir já carregado e editável. */
export function openModelInAdvancedEditor(payload: EditorOpenPayload): void {
  try {
    sessionStorage.setItem(EDITOR_OPEN_KEY, JSON.stringify({ ...payload, ts: Date.now() }))
  } catch (err) {
    console.warn('[typingLabBridge] Erro ao guardar payload do editor:', err)
  }
}

/** Lê (e consome) o payload de abertura do Editor Avançado. */
export function consumeEditorOpenPayload(): EditorOpenPayload | null {
  try {
    const raw = sessionStorage.getItem(EDITOR_OPEN_KEY)
    if (!raw) return null
    sessionStorage.removeItem(EDITOR_OPEN_KEY)
    const parsed = JSON.parse(raw) as EditorOpenPayload & { ts?: number }
    if (!parsed?.id) return null
    if (parsed.ts && Date.now() - parsed.ts > 10 * 60 * 1000) return null
    return parsed
  } catch {
    return null
  }
}
