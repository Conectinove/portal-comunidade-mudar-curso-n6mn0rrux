/**
 * Aba "Agentes" do Portal do Desenvolvedor — estado dos agentes de IA do portal
 * e CHAT FUNCIONAL com o agente nativo Skip Cloud "Assistente MudarCurso"
 * (definido em migração via $ai.agents.define, invocado pelo hook
 * assistente_ia_chat.pb.js na rota POST /backend/v1/assistente-ia/chat).
 */
import { useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { sendAssistenteMessage } from '@/services/assistenteIa'
import { Bot, CheckCircle2, Cpu, SendHorizontal, Sparkles } from 'lucide-react'
import type { DevPortalState } from './DeveloperPortalSection'

const AGENT_FACTS = [
  {
    name: 'Assistente IA (agente nativo $ai.agents)',
    status: 'ativo' as const,
    detail:
      'Agente persistente "assistente-mudarcurso" com memória própria de conversa, ferramentas sobre courses/course_modules/study_materials/community_events e chat nesta aba.',
  },
  {
    name: 'Refino de SEO (admin-settings/seo-ai)',
    status: 'ativo' as const,
    detail: 'Hook server-side Skip AI Gateway: reescreve títulos e meta descriptions dos painéis.',
  },
  {
    name: 'Assistente Donna (frontend)',
    status: 'ativo' as const,
    detail: 'Widgets DonnaExplica / AssistenteMudarCurso no portal do aluno — não é agente nativo.',
  },
]

interface ChatMsg {
  role: 'user' | 'assistant'
  text: string
}

function ChatBubble({ msg }: { msg: ChatMsg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={cn('flex w-full', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
          isUser
            ? 'rounded-br-md bg-violet-600 text-white'
            : 'rounded-bl-md border border-border bg-muted/60 text-foreground',
        )}
      >
        {msg.text}
      </div>
    </div>
  )
}

export function DeveloperAgentesTab({ state }: { state: DevPortalState }) {
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  async function handleSend() {
    const text = input.trim()
    if (!text || sending) return
    setInput('')
    const next: ChatMsg[] = [...messages, { role: 'user', text }]
    setMessages(next)
    setSending(true)
    try {
      const res = await sendAssistenteMessage(text)
      setMessages([...next, { role: 'assistant', text: res.reply }])
    } catch (err) {
      const e = err as { message?: string }
      setMessages([
        ...next,
        {
          role: 'assistant',
          text:
            'Não consegui falar com o Assistente IA agora (' +
            (e?.message || 'erro de rede') +
            '). Tente novamente em instantes.',
        },
      ])
    } finally {
      setSending(false)
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
      })
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-violet-600 text-[10px] font-bold text-white">
          <Cpu className="mr-1 h-3 w-3" aria-hidden="true" />
          {state.agent_model || 'fast'}
        </Badge>
        <Badge variant="outline" className="text-[10px] font-bold">
          máx. {state.agent_max_steps || '12'} passos
        </Badge>
      </div>

      {/* Chat com o agente nativo */}
      <div className="rounded-2xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-foreground">Assistente IA</p>
            <p className="text-[11px] text-muted-foreground">
              Agente nativo Skip Cloud · lembra do contexto desta conversa
            </p>
          </div>
        </div>

        <div ref={scrollRef} className="max-h-80 space-y-2.5 overflow-y-auto px-4 py-4">
          {messages.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              Pergunte algo ao Assistente IA — por exemplo: “quais cursos existem no portal?” ou
              “resuma o que falamos até agora”.
            </p>
          ) : (
            messages.map((m, i) => <ChatBubble key={i} msg={m} />)
          )}
          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-border bg-muted/60 px-4 py-3">
                <Skeleton className="h-2 w-2 rounded-full" />
                <Skeleton className="h-2 w-2 rounded-full" />
                <Skeleton className="h-2 w-2 rounded-full" />
                <span className="sr-only" role="status">
                  Assistente IA está digitando
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-border px-4 py-3">
          <label htmlFor="dev-agentes-chat" className="sr-only">
            Mensagem para o Assistente IA
          </label>
          <Input
            id="dev-agentes-chat"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Escreva sua mensagem…"
            maxLength={4000}
            disabled={sending}
            className="flex-1"
          />
          <Button
            size="sm"
            onClick={handleSend}
            disabled={sending || !input.trim()}
            className={cn('gap-1.5', FOCUS_RING)}
          >
            <SendHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only sm:not-sr-only">Enviar</span>
          </Button>
        </div>
      </div>

      {AGENT_FACTS.map((a) => (
        <div key={a.name} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                  a.status === 'ativo'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {a.status === 'ativo' ? (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bot className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <p className="text-sm font-bold text-foreground">{a.name}</p>
            </div>
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] font-bold',
                a.status === 'ativo'
                  ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300'
                  : 'text-muted-foreground',
              )}
            >
              {a.status === 'ativo' ? 'Ativo' : 'Não definido'}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{a.detail}</p>
        </div>
      ))}

      <div className="flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
        <CheckCircle2
          className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400"
          aria-hidden="true"
        />
        <p className="text-[11px] text-muted-foreground">
          O agente "assistente-mudarcurso" é nativo ($ai.agents.define em migração 0231) e é
          invocado pelo hook <code className="font-mono">assistente_ia_chat.pb.js</code> — a memória
          da conversa fica no agente, por thread de usuário.
        </p>
      </div>
    </div>
  )
}

export default DeveloperAgentesTab
