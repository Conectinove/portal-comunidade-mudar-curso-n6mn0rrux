import React, { useState, useRef, useEffect } from 'react'
import {
  Sparkles,
  Briefcase,
  Send,
  LoaderCircle,
  Compass,
  ArrowRight,
  TrendingUp,
  GraduationCap,
  DollarSign,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Link } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export function CareerAiAdvisor() {
  const { user } = useAuth()
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content:
        'Olá! Sou o **Consultor IA de Carreiras, Trabalho e Empregos** da MudarCurso. Posso analisar suas habilidades, sugerir as profissões digitais mais valorizadas no mercado atual e traçar um roteiro prático com nossos cursos oficiais (Informática Essencial, Redação 1000, SERPRÓ e mais). Como posso te orientar hoje?',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [conversationId, setConversationId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const quickPrompts = [
    'Quero começar a trabalhar com design e marketing digital do zero',
    'Tenho facilidade para escrever, quais áreas pagam melhor?',
    'Como conseguir meu primeiro emprego na área de tecnologia e informática?',
    'Qual carreira criativa permite trabalhar home office recebendo por projeto?',
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const handleSend = async (customText?: string) => {
    const textToSend = customText || input
    if (!textToSend.trim() || loading) return

    const userMsg: Message = { role: 'user', content: textToSend }
    setMessages((prev) => [...prev, userMsg])
    if (!customText) setInput('')
    setLoading(true)

    // Mensagem inicial do assistente para streaming
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }])

    const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
    try {
      const response = await fetch(`${baseUrl}/backend/v1/assistente-mudarcurso/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: textToSend,
          conversation_id: conversationId,
          canal: 'carreiras_ia',
        }),
      })

      if (!response.ok) {
        throw new Error(`Erro ao consultar consultor IA (HTTP ${response.status})`)
      }

      const convIdHeader = response.headers.get('X-Conversation-Id')
      if (convIdHeader && !conversationId) {
        setConversationId(convIdHeader)
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('Streaming não suportado pelo navegador')

      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        // O streaming da Skip Cloud manda blocos de SSE
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6)
            if (dataStr === '[DONE]') break
            try {
              const parsed = JSON.parse(dataStr)
              if (parsed.delta) {
                accumulated += parsed.delta
              } else if (typeof parsed === 'string') {
                accumulated += parsed
              }
            } catch {
              accumulated += dataStr
            }
          } else if (line && !line.startsWith('event:') && !line.startsWith(':')) {
            accumulated += line
          }
        }

        setMessages((prev) => {
          const next = [...prev]
          const lastIdx = next.length - 1
          if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
            next[lastIdx] = { ...next[lastIdx], content: accumulated }
          }
          return next
        })
      }

      // Se por algum motivo veio vazio, fallback seguro
      if (!accumulated.trim()) {
        setMessages((prev) => {
          const next = [...prev]
          const lastIdx = next.length - 1
          if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
            next[lastIdx] = {
              ...next[lastIdx],
              content:
                'Com base no mercado e no catálogo MudarCurso, recomendo iniciar pela formação **Informática Essencial & Carreiras Digitais**, combinada ao nosso **Quiz Vocacional** para mapear seu perfil detalhado.',
            }
          }
          return next
        })
      }
    } catch (err: any) {
      setMessages((prev) => {
        const next = [...prev]
        const lastIdx = next.length - 1
        if (lastIdx >= 0 && next[lastIdx].role === 'assistant') {
          next[lastIdx] = {
            ...next[lastIdx],
            content: `Desculpe, houve uma oscilação na resposta do consultor IA: ${err.message || 'Tente novamente em instantes.'}`,
          }
        }
        return next
      })
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setConversationId(null)
    setMessages([
      {
        role: 'assistant',
        content:
          'Conversa reiniciada! Como posso te ajudar na sua transição de carreira ou busca de emprego hoje?',
      },
    ])
  }

  return (
    <Card className="rounded-3xl border-2 border-violet-200 dark:border-violet-900/60 shadow-lg bg-gradient-to-b from-white via-violet-50/20 to-white dark:from-zinc-950 dark:via-zinc-900/40 dark:to-zinc-950 overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg sm:text-xl font-black flex items-center gap-2">
                Consultor de Carreiras, Trabalho & Empregos IA
                <Badge className="bg-white text-violet-800 text-[10px] font-black uppercase shadow-xs">
                  Ao Vivo
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs text-violet-100 font-medium">
                Orientação vocacional sob medida, análise salarial de projetos e caminhos de
                formação oficiais.
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              className="h-8 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border-white/30 rounded-xl gap-1"
            >
              <RefreshCw className="h-3 w-3" />
              Nova Consulta
            </Button>
            <Link to="/quiz-carreira">
              <Button
                size="sm"
                className="h-8 text-xs font-black bg-white text-violet-700 hover:bg-violet-50 rounded-xl gap-1 shadow-md"
              >
                <Compass className="h-3.5 w-3.5" />
                Fazer Quiz Vocacional
              </Button>
            </Link>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-4">
        {/* Prompts Rápidos Sugeridos */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
            Perguntas Frequentes & Sugestões:
          </span>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSend(p)}
                disabled={loading}
                className="text-left text-[11px] px-3 py-1.5 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-zinc-900 hover:border-violet-500 hover:bg-violet-50/50 dark:hover:bg-violet-950/40 text-foreground transition font-medium"
              >
                💡 {p}
              </button>
            ))}
          </div>
        </div>

        {/* Área de Mensagens */}
        <div className="min-h-[280px] max-h-[460px] overflow-y-auto space-y-3.5 p-3 rounded-2xl bg-zinc-50/80 dark:bg-zinc-900/60 border border-violet-100 dark:border-zinc-800">
          {messages.map((m, idx) => {
            const isUser = m.role === 'user'
            return (
              <div key={idx} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                {!isUser && (
                  <div className="h-8 w-8 rounded-xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Sparkles className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                    isUser
                      ? 'bg-violet-600 text-white rounded-br-xs shadow-xs font-medium'
                      : 'bg-white dark:bg-zinc-950 border border-violet-100 dark:border-zinc-800 text-foreground rounded-bl-xs shadow-2xs'
                  }`}
                >
                  {m.content ? (
                    <div className="whitespace-pre-wrap space-y-2">{m.content}</div>
                  ) : (
                    <div className="flex items-center gap-2 text-violet-600 font-bold">
                      <LoaderCircle className="h-4 w-4 animate-spin" />
                      <span>Consultando dados de carreiras e mercado...</span>
                    </div>
                  )}
                </div>
                {isUser && (
                  <div className="h-8 w-8 rounded-xl bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-200 flex items-center justify-center shrink-0 font-bold text-xs">
                    {user?.name ? user.name[0].toUpperCase() : 'EU'}
                  </div>
                )}
              </div>
            )
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input e Envio */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            handleSend()
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Descreva seu momento atual, interesses ou dúvida sobre carreiras e salários..."
            disabled={loading}
            className="h-11 rounded-2xl text-xs sm:text-sm bg-white dark:bg-zinc-900 border-violet-200 dark:border-violet-800 focus-visible:ring-violet-500"
          />
          <Button
            type="submit"
            disabled={loading || !input.trim()}
            className="h-11 px-5 rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs gap-1.5 shadow-md shrink-0"
          >
            {loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Enviar</span>
          </Button>
        </form>
      </CardContent>

      <CardFooter className="bg-zinc-50 dark:bg-zinc-900/40 border-t p-3 sm:px-6 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-300">
            <GraduationCap className="h-3.5 w-3.5" />
            Catálogo Oficial Vinculado
          </span>
          <span>•</span>
          <span className="flex items-center gap-1">
            <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
            Média salarial de projetos reais
          </span>
        </div>

        <Link
          to="/cursos/informatica-essencial"
          className="text-violet-600 hover:underline font-bold inline-flex items-center gap-1"
        >
          Conhecer Formações Disponíveis <ArrowRight className="h-3 w-3" />
        </Link>
      </CardFooter>
    </Card>
  )
}

export default CareerAiAdvisor
