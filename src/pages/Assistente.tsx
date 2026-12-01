import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, LoaderCircle, Send, Sparkles, Square, UserRound, WandSparkles } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { streamAgentChat } from '@/lib/skipAi'
import { backendUrl, listChatMessages, saveAssistantMessage } from '@/services/community'
import type { ChatMessageRecord } from '@/types/community'

const suggestions = [
  'O que você gostaria de aprender ou aprimorar hoje? 🎯',
  'Qual é sua área de interesse ou setor em que busca se destacar? 💡',
  'Você está procurando uma mudança completa de carreira ou quer melhorar suas habilidades atuais? 🚀',
  'Quais são as trilhas de aprendizado disponíveis da Conectinove?',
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
          className="rounded bg-violet-100 px-1 py-0.5 text-violet-700 dark:bg-violet-900/40 dark:text-violet-200"
        >
          {part.slice(1, -1)}
        </code>
      )
    return part
  })
}

export default function Assistente() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<ChatMessageRecord[]>([])
  const [message, setMessage] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(() =>
    sessionStorage.getItem('assistente-conversa'),
  )
  const controller = useRef<AbortController | null>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listChatMessages()
      .then(setMessages)
      .catch(() => toast.error('Não foi possível carregar o histórico.'))
  }, [])
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])
  useEffect(() => () => controller.current?.abort(), [])

  const send = async (text = message) => {
    const clean = text.trim()
    if (!clean || streaming) return
    const userMessage = {
      id: `local-user-${Date.now()}`,
      user: user!.id,
      role: 'user' as const,
      content: clean,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      collectionId: '',
      collectionName: 'chat_messages',
      expand: {},
    }
    const assistantId = `local-assistant-${Date.now()}`
    const assistantMessage = {
      ...userMessage,
      id: assistantId,
      role: 'assistant' as const,
      content: '',
    }
    setMessages((items) => [...items, userMessage, assistantMessage] as ChatMessageRecord[])
    setMessage('')
    setStreaming(true)
    const abortController = new AbortController()
    controller.current = abortController

    try {
      const response = await fetch(backendUrl('/backend/v1/assistant/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: pb.authStore.token },
        body: JSON.stringify({ message: clean, conversation_id: conversationId }),
        signal: abortController.signal,
      })
      const result = await streamAgentChat(response, {
        signal: abortController.signal,
        onChunk: (_delta, full) =>
          setMessages((items) =>
            items.map((item) => (item.id === assistantId ? { ...item, content: full } : item)),
          ),
      })
      const nextConversation = response.headers.get('X-Conversation-Id') || result.conversation_id
      if (nextConversation) {
        setConversationId(nextConversation)
        sessionStorage.setItem('assistente-conversa', nextConversation)
      }
      const saved = await saveAssistantMessage(result.content)
      setMessages((items) => items.map((item) => (item.id === assistantId ? saved : item)))
    } catch (error) {
      if ((error as Error).name !== 'AbortError') {
        setMessages((items) =>
          items.map((item) =>
            item.id === assistantId
              ? {
                  ...item,
                  content: 'Não consegui responder agora. Tente novamente em alguns instantes. 💜',
                }
              : item,
          ),
        )
        toast.error(
          error instanceof Error
            ? error.message
            : 'O Assistente está temporariamente indisponível.',
        )
      }
    } finally {
      setStreaming(false)
      controller.current = null
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void send()
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader
        eyebrow="ORIENTAÇÃO PROFISSIONAL & EDUCACIONAL"
        title="Donna Simpática 🌟"
        description="Sua orientadora de carreira e aprendizado. Descubra a trilha ideal para você!"
        action={
          <span className="soft-badge dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-200">
            <span className="mr-1 h-2 w-2 rounded-full bg-emerald-500" />
            Orientadora Online
          </span>
        }
      />
      <Surface className="chat-shell border-violet-100 bg-white/90 shadow-[0_10px_30px_rgba(139,92,246,0.08)] transition-colors duration-200 dark:border-violet-500/20 dark:bg-slate-900/80 dark:shadow-[0_10px_30px_rgba(0,0,0,0.35)] motion-reduce:transition-none">
        <div className="chat-heading rounded-t-2xl border-b border-violet-100 bg-gradient-to-r from-violet-50 via-pink-50 to-white transition-colors duration-200 dark:border-violet-500/20 dark:from-violet-950/50 dark:via-pink-950/30 dark:to-slate-900/60 motion-reduce:transition-none">
          <span className="assistant-icon !h-11 !w-11 !rounded-2xl !bg-gradient-to-br !from-violet-600 !to-pink-500 !text-white !shadow-[0_4px_14px_rgba(168,85,247,0.3)]">
            <Sparkles className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-slate-900 dark:text-violet-50">Donna Simpática 🌟</h2>
            <p className="text-slate-600 dark:text-slate-300">
              Sua orientadora de carreira e aprendizado. Descubra a trilha ideal para você!
            </p>
          </div>
        </div>
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <span className="!h-16 !w-16 !rounded-3xl !bg-gradient-to-br !from-violet-600 !to-pink-500 !text-white !shadow-[0_8px_24px_rgba(168,85,247,0.35)]">
                <WandSparkles className="h-7 w-7" />
              </span>
              <h3>Olá! Eu sou a Donna Simpática 🌟</h3>
              <p>
                Sua assistente de orientação profissional e educacional. Como posso ajudar você a
                descobrir a trilha ideal hoje?
              </p>
              <div>
                {suggestions.map((suggestion) => (
                  <button onClick={() => void send(suggestion)} key={suggestion}>
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((item) => (
              <div
                key={item.id}
                className={cn(
                  'chat-message',
                  item.role,
                  item.role === 'user' && 'text-slate-900 dark:text-slate-50',
                  item.role === 'assistant' && 'text-slate-800 dark:text-slate-100',
                )}
              >
                <div
                  className={cn(
                    'chat-avatar',
                    item.role === 'assistant' &&
                      '!bg-gradient-to-br !from-violet-500 !to-pink-500 !text-white !shadow-sm',
                  )}
                >
                  {item.role === 'user' ? (
                    <MemberAvatar user={user} size="sm" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </div>
                <div className="chat-bubble">
                  {item.content ? (
                    renderMarkdown(item.content)
                  ) : (
                    <span className="typing-dots">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={bottom} />
        </div>
        <form onSubmit={submit} className="chat-composer">
          <Textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void send()
              }
            }}
            placeholder="Converse com a Donna Simpática 🌟 sobre sua carreira e aprendizado…"
            maxLength={4000}
            disabled={streaming}
          />
          <Button
            type={streaming ? 'button' : 'submit'}
            onClick={streaming ? () => controller.current?.abort() : undefined}
            className="gradient-button h-11 w-11 shrink-0 p-0"
            aria-label={streaming ? 'Parar resposta' : 'Enviar mensagem'}
          >
            {streaming ? <Square className="h-4 w-4 fill-current" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
        <p className="pb-4 text-center text-[10px] text-muted-foreground">
          Donna Simpática 🌟 apoia sua jornada educacional e profissional.
        </p>
      </Surface>
    </div>
  )
}
