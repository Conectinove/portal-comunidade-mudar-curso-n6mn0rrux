import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import {
  MessageSquare,
  Sparkles,
  Send,
  X,
  RotateCcw,
  Maximize2,
  Minimize2,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  GraduationCap,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { streamAgentChat } from '@/lib/skipAi'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

const STORAGE_KEY_MESSAGES = 'mudarcurso_assistente_messages_v1'
const STORAGE_KEY_CONV = 'mudarcurso_assistente_conv_id_v1'

const SUGGESTIONS = [
  'Quais cursos e trilhas vocês oferecem?',
  'Quanto custa cada curso e como posso pagar?',
  'Como funciona o Planner 360 e a rotina de estudos?',
  'Como funcionam as carreiras criativas e os certificados?',
]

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

export function AssistenteMudarCursoWidget() {
  const { user } = useAuth()
  const location = useLocation()

  const [isOpen, setIsOpen] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [message, setMessage] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_CONV) || null
    } catch {
      return null
    }
  })
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MESSAGES)
      if (saved) return JSON.parse(saved)
    } catch {
      /* intentionally ignored */
    }
    return []
  })

  const controllerRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  // Salvar histórico no localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages))
    } catch {
      /* intentionally ignored */
    }
  }, [messages])

  useEffect(() => {
    if (conversationId) {
      try {
        localStorage.setItem(STORAGE_KEY_CONV, conversationId)
      } catch {
        /* intentionally ignored */
      }
    }
  }, [conversationId])

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, streaming, isOpen])

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
    }
  }, [])

  // Visibilidade:
  // "visível no /comunidade e nas páginas públicas de carreiras"
  // Exibimos em /comunidade*, /carreiras*, /explorar-carreiras*, /industrias-criativas*, /profissoes-criativas*
  const pathname = location.pathname.toLowerCase()
  const shouldShow =
    pathname.startsWith('/comunidade') ||
    pathname.startsWith('/carreiras') ||
    pathname.startsWith('/explorar-carreiras') ||
    pathname.startsWith('/quiz-carreira') ||
    pathname === '/'

  if (!shouldShow) {
    return null
  }

  const handleSend = async (textToSend?: string) => {
    const clean = (textToSend ?? message).trim()
    if (!clean || streaming) return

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
      const baseUrl = pb.baseUrl || window.location.origin
      const response = await fetch(`${baseUrl}/backend/v1/assistente-mudarcurso/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(pb.authStore.token ? { Authorization: pb.authStore.token } : {}),
        },
        body: JSON.stringify({
          message: clean,
          conversation_id: conversationId,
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
            : 'Não foi possível consultar o Assistente MudarCurso no momento.'
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId
              ? {
                  ...msg,
                  content:
                    'Desculpe, tive uma instabilidade momentânea ao processar sua dúvida. Pode tentar me perguntar de novo em instantes? 💜',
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
    try {
      localStorage.removeItem(STORAGE_KEY_MESSAGES)
      localStorage.removeItem(STORAGE_KEY_CONV)
    } catch {
      /* intentionally ignored */
    }
    toast.info('Nova conversa iniciada com o Assistente MudarCurso.')
  }

  return (
    <>
      {/* Botão Flutuante quando fechado */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={cn(
            'fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full p-2 pr-4 shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 group touch-target cursor-pointer',
            'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white shadow-violet-500/30 hover:shadow-violet-500/40 border border-white/20',
          )}
          title="Abrir Assistente MudarCurso — Tire dúvidas sobre cursos, carreiras e Planner 360"
          aria-label="Abrir Assistente MudarCurso"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 backdrop-blur-xs text-white">
            <Sparkles className="h-5 w-5 animate-pulse" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-pink-300 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-pink-400" />
            </span>
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5 leading-tight">
              <span className="text-xs font-black tracking-tight">Assistente MudarCurso</span>
              <span className="rounded-full bg-white/25 px-1.5 py-0.2 text-[9px] font-black uppercase">
                IA
              </span>
            </div>
            <p className="text-[10px] text-violet-100 font-medium leading-tight truncate max-w-[150px]">
              Tire dúvidas do portal 💜
            </p>
          </div>
        </button>
      )}

      {/* Janela de Chat Aberta */}
      {isOpen && (
        <div
          className={cn(
            'z-50 flex flex-col bg-card/95 backdrop-blur-xl border border-violet-500/30 shadow-2xl transition-all duration-300 rounded-3xl overflow-hidden',
            isExpanded
              ? 'fixed inset-4 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[560px] sm:h-[680px]'
              : 'fixed bottom-4 right-4 sm:bottom-5 sm:right-5 w-[calc(100vw-2rem)] sm:w-[410px] h-[550px] max-h-[88vh]',
          )}
        >
          {/* Cabeçalho Violeta com Identidade MudarCurso */}
          <div className="relative flex items-center justify-between px-4 py-3 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs shadow-sm">
                <GraduationCap className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-violet-600" />
              </div>
              <div className="min-w-0 truncate">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black tracking-tight text-white truncate">
                    Assistente MudarCurso
                  </h3>
                  <span className="rounded-full bg-white/25 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
                    IA Oficial
                  </span>
                </div>
                <p className="text-[11px] text-violet-100 font-medium truncate">
                  Cursos • Carreiras • Planner 360 • R$ 497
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
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-7 w-7 text-white/80 hover:text-white hover:bg-white/20 rounded-lg"
                title="Minimizar Assistente"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Subtítulo informativo */}
          <div className="px-3.5 py-1.5 bg-violet-50/70 dark:bg-violet-950/20 border-b border-violet-100 dark:border-violet-900/30 flex items-center justify-between text-[11px] text-violet-700 dark:text-violet-300">
            <span className="font-semibold truncate">
              {user ? `Olá, ${user.name || 'Estudante'}!` : 'Atendimento do Portal'}
            </span>
            <span className="text-[10px] text-violet-600/80 dark:text-violet-400/80 font-bold shrink-0 ml-2">
              Online 24h
            </span>
          </div>

          {/* Área de Mensagens com Rolagem */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {messages.length === 0 ? (
              <div className="py-6 px-2 text-center space-y-3.5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600/20 via-purple-600/20 to-pink-500/20 border border-violet-500/30 text-violet-600 dark:text-violet-400 shadow-inner">
                  <Sparkles className="h-7 w-7 text-violet-600" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-foreground">
                    Olá! Bem-vindo ao MudarCurso 💜
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto leading-relaxed">
                    Sou o assistente inteligente oficial. Posso te ajudar a escolher cursos,
                    entender o Planner 360, orientar sobre carreiras e tirar dúvidas do portal!
                  </p>
                </div>

                {/* Sugestões rápidas */}
                <div className="pt-2 space-y-1.5 text-left">
                  <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                    <HelpCircle className="h-3 w-3 text-violet-600" />
                    Perguntas frequentes:
                  </p>
                  {SUGGESTIONS.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void handleSend(q)}
                      className="w-full text-left p-2.5 rounded-xl border border-violet-100 hover:border-violet-300 bg-violet-50/50 hover:bg-violet-100/50 dark:border-violet-900/40 dark:bg-slate-900/50 dark:hover:bg-violet-950/30 text-xs text-foreground font-medium transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <span className="line-clamp-2">{q}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-violet-500 shrink-0 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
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
                      <span className="font-bold text-violet-600 dark:text-violet-400 flex items-center gap-1">
                        <GraduationCap className="h-3 w-3" />
                        Assistente MudarCurso
                      </span>
                    )}
                    <span>· {item.timestamp}</span>
                  </div>

                  <div
                    className={cn(
                      'rounded-2xl px-3.5 py-2.5 max-w-[88%] text-xs leading-relaxed shadow-2xs break-words',
                      item.role === 'user'
                        ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-tr-xs'
                        : 'bg-muted/70 text-foreground border border-border/60 rounded-tl-xs',
                    )}
                  >
                    {item.content ? (
                      renderMarkdown(item.content)
                    ) : (
                      <div className="flex items-center gap-1 py-1">
                        <span className="h-2 w-2 rounded-full bg-violet-500 animate-bounce" />
                        <span className="h-2 w-2 rounded-full bg-violet-500 animate-bounce [animation-delay:0.2s]" />
                        <span className="h-2 w-2 rounded-full bg-violet-500 animate-bounce [animation-delay:0.4s]" />
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
            <div ref={bottomRef} />
          </div>

          {/* Campo de Entrada e Envio */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 border-t border-border/70 bg-card/60 backdrop-blur-xs flex items-end gap-2"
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
              placeholder="Pergunte sobre cursos, carreiras, preços ou Planner 360…"
              maxLength={4000}
              disabled={streaming}
              rows={1}
              className="min-h-[40px] max-h-[110px] resize-none text-xs rounded-2xl border-violet-200 dark:border-violet-900 focus-visible:ring-violet-500"
            />
            <Button
              type="submit"
              disabled={streaming || !message.trim()}
              size="icon"
              className="h-10 w-10 shrink-0 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-md hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      )}
    </>
  )
}

export default AssistenteMudarCursoWidget
