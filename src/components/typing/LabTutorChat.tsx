// Chat do Tutor IA do Typing Lab — agente nativo Skip Cloud (slug: tutor-lab)
// via hook /backend/v1/tutor-lab/chat (SSE) consumido com streamAgentChat.
// Histórico persistido por usuário nas conversas do agente.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Send, Square, GraduationCap, Loader2 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { PortalCard, SectionHeading } from '@/components/design/PortalPrimitives'
import { streamAgentChat } from '@/lib/skipAi'
import { backendUrl } from '@/services/community'
import { cn } from '@/lib/utils'
import type { LabAdminSessionRow } from './LabAdminDashboard'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  time: string
}

const QUICK_PROMPTS = [
  'Como melhorar minha postura e ergonomia ao digitar?',
  'Monte um exercício de 5 minutos para hoje',
  'Qual técnica usar para parar de olhar o teclado?',
  'Como aumentar meu WPM sem perder precisão?',
]

function nowTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

// Resumo leve do desempenho do aluno (sessões confiáveis) enviado ao agente.
function buildPerformanceContext(
  sessions: LabAdminSessionRow[] | null | undefined,
  userId?: string,
): string | null {
  if (!sessions || !userId) return null
  const mine = sessions.filter(
    (s) => s.user === userId && s.duration_seconds >= 5 && s.correct_chars > 0,
  )
  if (mine.length === 0) return null
  const n = mine.length
  const avgWpm = Math.round((mine.reduce((a, s) => a + s.wpm, 0) / n) * 10) / 10
  const avgAcc = Math.round(mine.reduce((a, s) => a + s.accuracy, 0) / n)
  const bestWpm = Math.max(...mine.map((s) => s.wpm))
  const worst = [...mine].sort((a, b) => b.errors - a.errors)[0]
  return (
    `Sessões válidas: ${n}; WPM médio: ${avgWpm}; melhor WPM: ${bestWpm}; precisão média: ${avgAcc}%. ` +
    (worst && worst.errors > 0
      ? `Lição com mais erros: "${worst.licao || '—'}" (${worst.errors} erros).`
      : 'Nenhum padrão de erro relevante.')
  )
}

function renderMarkdown(content: string) {
  return content.split(/(\*\*[^*]+\*\*|`[^`]+`|\n)/g).map((part, i) => {
    if (part === '\n') return <br key={i} />
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4)
      return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2)
      return (
        <code
          key={i}
          className="rounded bg-violet-100 px-1 py-0.5 text-xs text-violet-700 dark:bg-violet-900/40 dark:text-violet-200"
        >
          {part.slice(1, -1)}
        </code>
      )
    return part
  })
}

interface LabTutorChatProps {
  sessions?: LabAdminSessionRow[] | null
}

export function LabTutorChat({ sessions }: LabTutorChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [restoring, setRestoring] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const controllerRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const authRecord = (pb.authStore as unknown as { record?: { id?: string } }).record
  const userId = authRecord?.id
  const perfContext = useMemo(() => buildPerformanceContext(sessions, userId), [sessions, userId])

  useEffect(() => {
    const saved =
      typeof window !== 'undefined' ? window.localStorage.getItem('tutor-lab-conv') : null
    if (!saved) {
      setRestoring(false)
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(
          backendUrl(`/backend/v1/tutor-lab/messages?conversation_id=${encodeURIComponent(saved)}`),
          { headers: { Authorization: pb.authStore.token } },
        )
        if (res.ok) {
          const data = (await res.json()) as {
            messages?: { id: string; role: string; content: string; created: string }[]
          }
          const restored: ChatMessage[] = (data.messages || [])
            .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content)
            .map((m) => ({
              id: m.id,
              role: m.role as 'user' | 'assistant',
              content: m.content,
              time: new Date(m.created).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            }))
          if (!cancelled && restored.length > 0) {
            setMessages(restored)
            setConversationId(saved)
          }
        }
      } catch {
        // sem histórico recuperável — conversa nova
      } finally {
        if (!cancelled) setRestoring(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streaming])

  useEffect(() => () => controllerRef.current?.abort(), [])

  const send = async (raw?: string) => {
    const text = (raw ?? draft).trim()
    if (!text || streaming) return
    setError(null)
    setDraft('')

    const userItem: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      time: nowTime(),
    }
    const assistantItem: ChatMessage = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: '',
      time: nowTime(),
    }
    setMessages((prev) => [...prev, userItem, assistantItem])
    setStreaming(true)

    const controller = new AbortController()
    controllerRef.current = controller
    try {
      const res = await fetch(backendUrl('/backend/v1/tutor-lab/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: pb.authStore.token },
        body: JSON.stringify({
          message: text,
          conversation_id: conversationId,
          performance_context: perfContext,
        }),
        signal: controller.signal,
      })
      const result = await streamAgentChat(res, {
        signal: controller.signal,
        onChunk: (_delta, full) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantItem.id ? { ...m, content: full } : m)),
          )
        },
      })
      const nextConv = res.headers.get('X-Conversation-Id') || result.conversation_id
      if (nextConv) {
        setConversationId(nextConv)
        try {
          window.localStorage.setItem('tutor-lab-conv', nextConv)
        } catch {
          /* storage indisponível */
        }
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setError(err instanceof Error ? err.message : 'Falha ao consultar o Tutor IA.')
      }
    } finally {
      setStreaming(false)
      controllerRef.current = null
    }
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    void send()
  }

  return (
    <div className="space-y-4">
      <SectionHeading
        title="Tutor IA do Laboratório"
        description="Dicas de técnica, postura e exercícios personalizados com base no seu desempenho real."
      />

      <PortalCard className="flex flex-col p-0 overflow-hidden">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <GraduationCap className="w-5 h-5 text-violet-600" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm font-black text-foreground truncate">Tutor IA ⌨️</p>
            <p className="text-[11px] text-muted-foreground">
              Professor de digitação do CtLabs · lembra da nossa conversa
            </p>
          </div>
        </div>

        <div
          className="flex-1 min-h-[280px] max-h-[52vh] overflow-y-auto px-4 py-3 space-y-3"
          role="log"
          aria-live="polite"
          aria-label="Conversa com o Tutor IA"
        >
          {restoring ? (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando conversa anterior...
            </div>
          ) : messages.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">
              <p className="font-bold text-foreground">Olá! Sou seu tutor de digitação.</p>
              <p className="mt-1 text-xs">
                Pergunte sobre técnica, postura ou peça um exercício — uso suas sessões reais para
                personalizar as sugestões.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={cn('flex w-full', m.role === 'user' ? 'justify-end' : 'justify-start')}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap',
                    m.role === 'user'
                      ? 'bg-violet-600 text-white rounded-br-md'
                      : 'bg-muted text-foreground rounded-bl-md',
                  )}
                >
                  {m.role === 'assistant' ? renderMarkdown(m.content) : m.content}
                  <span
                    className={cn(
                      'mt-1 block text-[10px]',
                      m.role === 'user' ? 'text-violet-200' : 'text-muted-foreground',
                    )}
                  >
                    {m.time}
                  </span>
                </div>
              </div>
            ))
          )}
          {streaming && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-md bg-muted px-3.5 py-2.5 text-xs text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Digitando...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {!streaming && messages.length === 0 && !restoring && (
          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {QUICK_PROMPTS.map((q) => (
              <Button
                key={q}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void send(q)}
                className="min-h-[44px] sm:min-h-[36px] rounded-full px-3 text-xs font-bold"
              >
                {q}
              </Button>
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="px-4 pb-2 text-xs font-bold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <form
          onSubmit={onSubmit}
          className="flex items-end gap-2 border-t px-3 py-3"
          aria-label="Enviar mensagem ao Tutor IA"
        >
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void send()
              }
            }}
            rows={1}
            placeholder="Pergunte algo ao tutor... (Enter envia, Shift+Enter quebra linha)"
            aria-label="Sua mensagem para o Tutor IA"
            className="min-h-[44px] flex-1 resize-none rounded-xl text-sm"
            disabled={streaming}
          />
          {streaming ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => controllerRef.current?.abort()}
              aria-label="Parar resposta"
              className="min-h-[44px] min-w-[44px] rounded-xl p-0"
            >
              <Square className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Enviar mensagem"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-violet-600 p-0 hover:bg-violet-700 text-white"
            >
              <Send className="w-4 h-4" />
            </Button>
          )}
        </form>
      </PortalCard>
    </div>
  )
}

export default LabTutorChat
