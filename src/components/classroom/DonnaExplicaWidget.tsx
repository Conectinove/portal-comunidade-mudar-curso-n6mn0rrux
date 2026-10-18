import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Sparkles,
  Send,
  X,
  Square,
  Bot,
  RotateCcw,
  BookOpen,
  ChevronDown,
  Maximize2,
  Minimize2,
  GraduationCap,
  HelpCircle,
  Lightbulb,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { streamAgentChat } from '@/lib/skipAi'
import { backendUrl } from '@/services/community'

export interface DonnaExplicaContext {
  courseTitle?: string
  moduleTitle?: string
  lessonTitle?: string
  lessonContent?: string
}

export interface DonnaExplicaWidgetProps {
  context?: DonnaExplicaContext
  /** Permite forçar abertura ou controle externo */
  defaultOpen?: boolean
  className?: string
  floating?: boolean
}

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

function renderMarkdown(content: string) {
  const parts = content.split(/(\*\*[^*]+\*\*|`[^`]+`|\n)/g)
  return parts.map((part, index) => {
    if (part === '\n') return <br key={index} />
    if (part.startsWith('**') && part.endsWith('**'))
      return <strong key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`'))
      return (
        <code
          key={index}
          className="rounded bg-violet-100 px-1 py-0.5 text-xs text-violet-700 dark:bg-violet-900/40 dark:text-violet-200"
        >
          {part.slice(1, -1)}
        </code>
      )
    return part
  })
}

export function DonnaExplicaWidget({
  context,
  defaultOpen = false,
  className,
  floating = true,
}: DonnaExplicaWidgetProps) {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const [isExpanded, setIsExpanded] = useState(false)
  const [message, setMessage] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])

  const controllerRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const activeLesson = context?.lessonTitle?.trim() || ''
  const activeModule = context?.moduleTitle?.trim() || ''
  const activeCourse = context?.courseTitle?.trim() || 'Sala de Aula'

  const quickQuestions = [
    activeLesson
      ? `Me explica a aula "${activeLesson}" de forma simples?`
      : 'Como você pode me ajudar a estudar hoje?',
    'Qual é a aplicação prática desse conteúdo no mercado?',
    'Dá um exemplo prático passo a passo do Método Conectinove?',
    'Como posso fixar melhor o que aprendi nesta aula?',
  ]

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streaming])

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
    }
  }, [])

  const handleSend = async (textToSend?: string) => {
    const clean = (textToSend ?? message).trim()
    if (!clean || streaming) return

    if (!user) {
      toast.error('Faça login para conversar com a Donna Explica.')
      return
    }

    const userMsgId = `usr-${Date.now()}`
    const assistantMsgId = `ast-${Date.now()}`

    const userItem: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: clean,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    }

    const assistantItem: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    }

    setMessages((prev) => [...prev, userItem, assistantItem])
    setMessage('')
    setStreaming(true)

    const abortController = new AbortController()
    controllerRef.current = abortController

    try {
      const response = await fetch(backendUrl('/backend/v1/donna-explica/chat'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: pb.authStore.token,
        },
        body: JSON.stringify({
          message: clean,
          conversation_id: conversationId,
          course_title: context?.courseTitle,
          module_title: context?.moduleTitle,
          lesson_title: context?.lessonTitle,
          lesson_content: context?.lessonContent,
        }),
        signal: abortController.signal,
      })

      const result = await streamAgentChat(response, {
        signal: abortController.signal,
        onChunk: (_delta, full) => {
          setMessages((prev) =>
            prev.map((msg) => (msg.id === assistantMsgId ? { ...msg, content: full } : msg)),
          )
        },
      })

      const nextConversation = response.headers.get('X-Conversation-Id') || result.conversation_id
      if (nextConversation) {
        setConversationId(nextConversation)
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        const errorMsg =
          err instanceof Error
            ? err.message
            : 'Não foi possível consultar Donna Explica no momento.'
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  content:
                    'Desculpe, tive uma instabilidade momentânea ao processar sua dúvida. Tente perguntar novamente em instantes! 💜',
                }
              : msg,
          ),
        )
        toast.error(errorMsg)
      }
    } finally {
      setStreaming(false)
      controllerRef.current = null
    }
  }

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault()
    void handleSend()
  }

  const handleClearConversation = () => {
    controllerRef.current?.abort()
    setStreaming(false)
    setMessages([])
    setConversationId(null)
    toast.info('Nova conversa iniciada com a Donna Explica.')
  }

  return (
    <>
      {/* Botão Flutuante quando fechado */}
      {floating && !isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={cn(
            'fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full p-2 pr-4 shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 group touch-target',
            'bg-gradient-to-r from-pink-500 via-rose-500 to-violet-600 text-white shadow-pink-500/30 hover:shadow-pink-500/40 border border-white/20',
            className,
          )}
          title="Abrir Donna Explica — Tutora Pedagógica da Sala de Aula"
          aria-label="Abrir Donna Explica"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-xs text-white">
            <Bot className="h-5 w-5" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-pink-400" />
            </span>
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5 leading-tight">
              <span className="text-xs font-black tracking-tight">Donna Explica</span>
              <span className="rounded-full bg-white/25 px-1.5 py-0.2 text-[9px] font-black uppercase">
                IA
              </span>
            </div>
            <p className="text-[10px] text-pink-100 font-medium leading-tight truncate max-w-[150px]">
              {activeLesson ? `Dúvida na aula?` : 'Explica o conteúdo'}
            </p>
          </div>
        </button>
      )}

      {/* Painel do Chat Aberto */}
      {isOpen && (
        <div
          className={cn(
            'z-50 flex flex-col bg-card/95 backdrop-blur-xl border border-pink-500/30 shadow-2xl transition-all duration-300 rounded-3xl overflow-hidden',
            floating
              ? isExpanded
                ? 'fixed inset-4 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[560px] sm:h-[680px]'
                : 'fixed bottom-4 right-4 sm:bottom-5 sm:right-5 w-[calc(100vw-2rem)] sm:w-[410px] h-[550px] max-h-[88vh]'
              : 'w-full h-[520px]',
            className,
          )}
        >
          {/* Cabeçalho Rosa/Violeta */}
          <div className="relative flex items-center justify-between px-4 py-3 bg-gradient-to-r from-pink-500 via-rose-500 to-violet-600 text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs shadow-sm">
                <Bot className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-pink-500" />
              </div>
              <div className="min-w-0 truncate">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black tracking-tight text-white truncate">
                    Donna Explica
                  </h3>
                  <span className="rounded-full bg-white/25 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
                    Tutora IA
                  </span>
                </div>
                <p className="text-[11px] text-pink-100 font-medium truncate">
                  {activeLesson
                    ? `Aula: ${activeLesson}`
                    : activeCourse
                      ? activeCourse
                      : 'Assistente pedagógica da sala de aula'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClearConversation}
                className="h-7 w-7 text-white/80 hover:text-white hover:bg-white/20 rounded-lg"
                title="Reiniciar conversa"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              {floating && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  className="h-7 w-7 text-white/80 hover:text-white hover:bg-white/20 rounded-lg hidden sm:flex"
                  title={isExpanded ? 'Restaurar tamanho' : 'Maximizar'}
                >
                  {isExpanded ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </Button>
              )}
              {floating && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsOpen(false)}
                  className="h-7 w-7 text-white/80 hover:text-white hover:bg-white/20 rounded-lg"
                  title="Minimizar Donna Explica"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>

          {/* Faixa de Contexto Ativo (Aula, Módulo e Curso) */}
          {(activeLesson || activeModule || activeCourse) && (
            <div className="px-3.5 py-1.5 bg-pink-50/70 dark:bg-pink-950/20 border-b border-pink-100 dark:border-pink-900/30 flex items-center justify-between text-[11px] text-pink-700 dark:text-pink-300">
              <div className="flex items-center gap-1.5 truncate">
                <BookOpen className="h-3 w-3 shrink-0 text-pink-500" />
                <span className="truncate font-semibold">
                  {activeCourse}
                  {activeModule ? ` · ${activeModule}` : ''}
                  {activeLesson ? ` · Aula: ${activeLesson}` : ''}
                </span>
              </div>
              <span className="text-[10px] text-pink-600/80 dark:text-pink-400/80 font-bold shrink-0 ml-2">
                Contexto Ativo
              </span>
            </div>
          )}

          {/* Área de Mensagens com Rolagem */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {messages.length === 0 ? (
              <div className="py-6 px-2 text-center space-y-3.5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-pink-500/20 via-rose-500/20 to-violet-600/20 border border-pink-500/30 text-pink-600 dark:text-pink-400 shadow-inner">
                  <Sparkles className="h-7 w-7 text-pink-500" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-foreground">
                    Olá! Sou a Donna Explica 💜
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto leading-relaxed">
                    Sua tutora pedagógica inteligente. Me pergunte qualquer dúvida conceitual ou
                    prática sobre o conteúdo da sua aula.
                  </p>
                </div>

                {/* Sugestões rápidas contextualizadas */}
                <div className="pt-2 space-y-1.5 text-left">
                  <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <Lightbulb className="h-3 w-3 text-amber-500" />
                    Perguntas frequentes para esta aula:
                  </p>
                  {quickQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleSend(q)}
                      className="w-full text-left p-2.5 rounded-xl border border-violet-100 hover:border-pink-300 bg-violet-50/50 hover:bg-pink-50/50 dark:border-violet-900/40 dark:bg-slate-900/50 dark:hover:bg-pink-950/30 text-xs text-foreground font-medium transition-all flex items-center justify-between group"
                    >
                      <span className="line-clamp-2">{q}</span>
                      <Sparkles className="h-3 w-3 text-pink-500 shrink-0 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    'flex flex-col',
                    item.role === 'user' ? 'items-end' : 'items-start',
                  )}
                >
                  <div className="flex items-center gap-1.5 mb-1 px-1 text-[10px] text-muted-foreground">
                    {item.role === 'user' ? (
                      <span className="font-semibold text-foreground">Você</span>
                    ) : (
                      <span className="font-bold text-pink-600 dark:text-pink-400 flex items-center gap-1">
                        <Bot className="h-3 w-3" />
                        Donna Explica
                      </span>
                    )}
                    <span>· {item.timestamp}</span>
                  </div>

                  <div
                    className={cn(
                      'rounded-2xl px-3.5 py-2.5 max-w-[88%] text-xs leading-relaxed shadow-2xs break-words',
                      item.role === 'user'
                        ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-br-xs'
                        : 'bg-muted/80 border border-border/70 text-foreground rounded-bl-xs',
                    )}
                  >
                    {item.content ? (
                      renderMarkdown(item.content)
                    ) : (
                      <div className="flex items-center gap-1.5 py-1 text-pink-600 dark:text-pink-400">
                        <span className="inline-block h-2 w-2 rounded-full bg-pink-500 animate-pulse" />
                        <span className="text-[11px] font-semibold">Donna está explicando...</span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {/* Barra de Digitação */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 border-t border-border bg-card/60 backdrop-blur-sm flex items-end gap-2 shrink-0"
          >
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void handleSend()
                }
              }}
              placeholder={
                activeLesson
                  ? `Tire sua dúvida sobre "${activeLesson}"...`
                  : 'Pergunte à Donna Explica...'
              }
              maxLength={4000}
              disabled={streaming}
              rows={2}
              className="resize-none min-h-[50px] max-h-[100px] text-xs rounded-xl border-pink-200 focus-visible:ring-pink-500 dark:border-pink-900/40"
            />

            <Button
              type={streaming ? 'button' : 'submit'}
              onClick={streaming ? () => controllerRef.current?.abort() : undefined}
              disabled={!streaming && !message.trim()}
              size="icon"
              className={cn(
                'h-11 w-11 shrink-0 rounded-xl transition-all shadow-md',
                streaming
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-gradient-to-r from-pink-500 via-rose-500 to-violet-600 hover:opacity-95 text-white shadow-pink-500/25',
              )}
              aria-label={streaming ? 'Parar resposta' : 'Enviar dúvida para Donna Explica'}
            >
              {streaming ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      )}
    </>
  )
}

export default DonnaExplicaWidget
