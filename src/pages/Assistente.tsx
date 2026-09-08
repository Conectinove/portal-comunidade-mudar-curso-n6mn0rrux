import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Bot, LoaderCircle, Send, Sparkles, Square, UserRound, WandSparkles } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { streamAgentChat } from '@/lib/skipAi'
import { backendUrl, listChatMessages, saveAssistantMessage } from '@/services/community'
import type { ChatMessageRecord } from '@/types/community'

const suggestions = [
  'Como planejar minha semana de estudos?',
  'O que está acontecendo na comunidade?',
  'Sugira metas para este mês',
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
      setConversationId(nextConversation)
      sessionStorage.setItem('assistente-conversa', nextConversation)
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
        eyebrow="APOIO INTELIGENTE"
        title="Assistente IA"
        description="Planeje seus estudos, encontre recursos da comunidade e organize os próximos passos da sua mudança de curso."
        action={
          <span className="soft-badge">
            <span className="mr-1 h-2 w-2 rounded-full bg-emerald-500" />
            Disponível agora
          </span>
        }
      />
      <Surface className="chat-shell">
        <div className="chat-heading">
          <span className="assistant-icon !h-11 !w-11">
            <Sparkles />
          </span>
          <div>
            <h2>Assistente IA</h2>
            <p>Seu apoio para estudos e comunidade</p>
          </div>
        </div>
        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <span>
                <WandSparkles />
              </span>
              <h3>Como posso ajudar hoje?</h3>
              <p>Faça uma pergunta ou comece com uma sugestão.</p>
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
              <div key={item.id} className={`chat-message ${item.role}`}>
                <div className="chat-avatar">
                  {item.role === 'user' ? <MemberAvatar user={user} size="sm" /> : <Bot />}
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
            placeholder="Pergunte ao Assistente…"
            maxLength={4000}
            disabled={streaming}
          />
          <Button
            type={streaming ? 'button' : 'submit'}
            onClick={streaming ? () => controller.current?.abort() : undefined}
            className="gradient-button h-11 w-11 p-0"
            aria-label={streaming ? 'Parar resposta' : 'Enviar mensagem'}
          >
            {streaming ? <Square className="h-4 w-4 fill-current" /> : <Send className="h-4 w-4" />}
          </Button>
        </form>
        <p className="pb-4 text-center text-[10px] text-muted-foreground">
          O Assistente pode cometer erros. Confirme informações importantes.
        </p>
      </Surface>
    </div>
  )
}
