/**
 * Cliente do agente nativo "Assistente Pedagógico MagicAuthor" (Skip Cloud $ai.agents).
 * Streaming SSE: POST /backend/v1/magic-author/agent/chat
 * Histórico persistido: GET /backend/v1/magic-author/agent/messages
 */
import pb from '@/lib/pocketbase/client'

export interface MagicAuthorAgentMessage {
  id?: string
  role: 'user' | 'assistant'
  content: string
  created?: string
}

function apiUrl(path: string): string {
  const base = (import.meta.env?.VITE_BACKEND_URL as string | undefined) || pb.baseUrl || ''
  return `${base.replace(/\/+$/, '')}${path}`
}

function authHeaders(): Record<string, string> {
  const token = pb.authStore.token
  return token ? { Authorization: token } : {}
}

/** Chave de persistência local do id de conversa (por usuário). */
function conversationStorageKey(): string {
  const userId = pb.authStore.model?.id || 'anon'
  return `magicAuthorAgentConversationId:${userId}`
}

/** Id da conversa persistida (memória do agente entre reaberturas do painel). */
export function loadPersistedConversationId(): string {
  try {
    return localStorage.getItem(conversationStorageKey()) || ''
  } catch {
    return ''
  }
}

function persistConversationId(id: string) {
  try {
    localStorage.setItem(conversationStorageKey(), id)
  } catch {
    /* storage indisponível — memória só dura a sessão */
  }
}

/** Restaura o histórico da conversa com o agente (persistido no Segundo Cérebro). */
export async function listMagicAuthorAgentMessages(
  conversationId?: string,
): Promise<MagicAuthorAgentMessage[]> {
  const convId = conversationId || loadPersistedConversationId()
  const url = new URL(apiUrl('/backend/v1/magic-author/agent/messages'))
  if (convId) url.searchParams.set('conversation_id', convId)
  const res = await fetch(url.toString(), {
    method: 'GET',
    headers: { ...authHeaders() },
  })
  if (!res.ok) {
    throw new Error(`Falha ao carregar histórico do agente (${res.status})`)
  }
  const data: unknown = await res.json().catch(() => null)
  if (Array.isArray(data)) return data as MagicAuthorAgentMessage[]
  if (data && typeof data === 'object' && Array.isArray((data as any).messages)) {
    return (data as any).messages as MagicAuthorAgentMessage[]
  }
  return []
}

export interface MagicAuthorAgentChatOptions {
  message: string
  /** Id da conversa a continuar (memória do agente); cai para o id persistido. */
  conversationId?: string
  /** Contexto pedagógico adicional (sistema pedagógico, materiais anexados, curso/trilha). */
  context?: string
  modelIntensity?: string
  pedagogicalSystem?: string
  courseTitle?: string
  courseSlug?: string
  onDelta?: (fullText: string, chunk: string) => void
  /** Id da conversa retornado pelo backend (header X-Conversation-Id) — persiste a memória */
  onConversationId?: (conversationId: string) => void
  signal?: AbortSignal
}

function extractDeltaText(payload: any): string {
  if (payload == null) return ''
  if (typeof payload === 'string') return payload
  return payload.delta ?? payload.text ?? payload.content ?? payload.chunk ?? ''
}

/**
 * Envia a mensagem ao agente nativo e consome o stream SSE.
 * Retorna o texto completo da resposta do agente.
 */
export async function streamMagicAuthorAgentChat(
  opts: MagicAuthorAgentChatOptions,
): Promise<string> {
  const res = await fetch(apiUrl('/backend/v1/magic-author/agent/chat'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify({
      message: opts.message,
      // Continua a mesma conversa do agente (memória entre reaberturas do painel)
      conversation_id: opts.conversationId || loadPersistedConversationId() || undefined,
      context: opts.context || '',
      model_intensity: opts.modelIntensity || 'Ultra',
      pedagogical_system: opts.pedagogicalSystem || 'Padrão MudarCurso (Método dos 5 Passos)',
      course_title: opts.courseTitle || '',
      course_slug: opts.courseSlug || '',
    }),
    signal: opts.signal,
  })

  if (!res.ok) {
    let detail = ''
    try {
      const j = await res.json().catch(() => null)
      detail = j?.message || j?.error || ''
    } catch {
      /* sem corpo */
    }
    throw new Error(detail || `Falha na conversa com o agente (${res.status})`)
  }

  const conversationId = res.headers.get('X-Conversation-Id') || ''
  if (conversationId) {
    persistConversationId(conversationId)
    opts.onConversationId?.(conversationId)
  }

  const reader = res.body?.getReader()
  if (!reader) throw new Error('Streaming não suportado neste navegador.')

  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let full = ''

  const handlePayload = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed || trimmed === '[DONE]') return
    let parsed: any = null
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      parsed = null
    }
    if (parsed?.error) {
      throw new Error(String(parsed.error))
    }
    const chunk = extractDeltaText(parsed)
    if (chunk) {
      full += chunk
      opts.onDelta?.(full, chunk)
    }
  }

  // Loop SSE: eventos separados por linha em branco; linhas "data: ..." carregam o payload.
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let sepIndex = buffer.indexOf('\n\n')
    while (sepIndex !== -1) {
      const event = buffer.slice(0, sepIndex)
      buffer = buffer.slice(sepIndex + 2)
      const dataLines = event
        .split('\n')
        .filter((l) => l.startsWith('data:'))
        .map((l) => l.slice(5).replace(/^ /, ''))
      if (dataLines.length > 0) {
        handlePayload(dataLines.join('\n'))
      }
      sepIndex = buffer.indexOf('\n\n')
    }
  }
  // Resto do buffer sem separador final
  const tail = buffer
    .split('\n')
    .filter((l) => l.startsWith('data:'))
    .map((l) => l.slice(5).replace(/^ /, ''))
    .join('\n')
    .trim()
  if (tail) handlePayload(tail)

  return full
}
