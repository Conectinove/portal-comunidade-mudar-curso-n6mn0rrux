import React, { useState, useEffect, useRef, useMemo } from 'react'
import {
  MessageSquare,
  Send,
  Trash2,
  Users,
  Hash,
  Loader2,
  AlertCircle,
  Sparkles,
  Shield,
  GraduationCap,
  Layers,
  ChevronRight,
  Smile,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { listCourses } from '@/services/community'
import type { ChatMessageRecord, CourseRecord } from '@/types/community'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'

interface ChatRoom {
  id: string
  name: string
  description: string
  icon: 'general' | 'track' | 'course'
  color?: string
}

const DEFAULT_ROOMS: ChatRoom[] = [
  {
    id: 'geral',
    name: 'Geral',
    description: 'Papo livre, boas-vindas e networking da comunidade',
    icon: 'general',
    color: 'from-violet-500 to-indigo-600',
  },
  {
    id: 'trilha-marketing',
    name: 'Marketing & Tráfego',
    description: 'Anúncios, campanhas, SEO, copywriting e vendas',
    icon: 'track',
    color: 'from-pink-500 to-rose-600',
  },
  {
    id: 'trilha-informatica',
    name: 'Informática & Ferramentas',
    description: 'Digitação, Excel, sistemas e produtividade',
    icon: 'track',
    color: 'from-indigo-500 to-blue-600',
  },
  {
    id: 'trilha-redacao',
    name: 'Redação & Comunicação',
    description: 'Estrutura, argumentos, redação nota 1000 e gramática',
    icon: 'track',
    color: 'from-amber-500 to-orange-600',
  },
  {
    id: 'trilha-concursos',
    name: 'Concursos Públicos',
    description: 'Editais, rotina de estudos, questões e posse',
    icon: 'track',
    color: 'from-sky-500 to-cyan-600',
  },
]

export default function CommunityChat() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [activeRoomId, setActiveRoomId] = useState<string>('geral')
  const [messages, setMessages] = useState<ChatMessageRecord[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [sending, setSending] = useState<boolean>(false)
  const [inputText, setInputText] = useState<string>('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const scrollContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const isAdminMaster = user?.role === 'admin_master'

  // Carrega cursos reais para enriquecer as salas
  useEffect(() => {
    let isMounted = true
    listCourses()
      .then((data) => {
        if (isMounted) setCourses(data)
      })
      .catch((err) => {
        console.warn('Não foi possível listar cursos para salas do chat:', err)
      })
    return () => {
      isMounted = false
    }
  }, [])

  // Gera lista consolidada de salas: Padrão + Cursos ativos reais
  const allRooms: ChatRoom[] = useMemo(() => {
    const courseRooms: ChatRoom[] = courses
      .filter((c) => c.title && c.title.trim().length > 0)
      .slice(0, 10)
      .map((c) => ({
        id: `curso-${c.id}`,
        name: c.title,
        description: c.subtitle || `Sala dedicada ao curso ${c.title}`,
        icon: 'course',
        color: 'from-purple-500 to-pink-600',
      }))

    return [...DEFAULT_ROOMS, ...courseRooms]
  }, [courses])

  const activeRoom = useMemo(() => {
    return allRooms.find((r) => r.id === activeRoomId) || allRooms[0]
  }, [allRooms, activeRoomId])

  // Rola até o final das mensagens
  const scrollToBottom = (smooth = true) => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' })
    }
  }

  // Carrega mensagens da sala ativa e escuta Realtime
  useEffect(() => {
    let isMounted = true
    setLoading(true)

    const fetchMessages = async () => {
      try {
        const records = await pb.collection<ChatMessageRecord>('chat_messages').getFullList({
          filter: `room = "${activeRoomId}"`,
          sort: 'created',
          expand: 'user',
          requestKey: null,
        })
        if (isMounted) {
          setMessages(records)
          setLoading(false)
          setTimeout(() => scrollToBottom(false), 50)
        }
      } catch (err: unknown) {
        console.error('Erro ao carregar mensagens da sala:', err)
        if (isMounted) {
          setLoading(false)
          toast.error('Erro ao carregar histórico do chat.')
        }
      }
    }

    void fetchMessages()

    // Subscrição Realtime no PocketBase
    let unsub: (() => void) | null = null
    const subPromise = pb
      .collection('chat_messages')
      .subscribe('*', async (e) => {
        if (!isMounted) return
        const rec = e.record as ChatMessageRecord

        // Se a mensagem for de outra sala, ignorar
        if (rec.room && rec.room !== activeRoomId) {
          return
        }

        if (e.action === 'create') {
          // Se não veio expandido, busca o usuário ou preenche com auth se for do próprio
          let expandedRecord = rec
          if (!rec.expand?.user && rec.user) {
            try {
              const u = await pb.collection('users').getOne(rec.user, { requestKey: null })
              expandedRecord = { ...rec, expand: { user: u } }
            } catch {
              // fallback
            }
          }

          setMessages((prev) => {
            if (prev.some((m) => m.id === expandedRecord.id)) return prev
            return [...prev, expandedRecord]
          })
          setTimeout(() => scrollToBottom(true), 60)
        } else if (e.action === 'delete') {
          setMessages((prev) => prev.filter((m) => m.id !== rec.id))
        } else if (e.action === 'update') {
          setMessages((prev) => prev.map((m) => (m.id === rec.id ? { ...m, ...rec } : m)))
        }
      })
      .then((unsubscribeFn) => {
        unsub = unsubscribeFn
      })
      .catch((subErr) => {
        console.warn('Realtime chat_messages indisponível:', subErr)
      })

    // Fallback polling suave de 4 segundos caso realtime desconecte
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pb.collection<ChatMessageRecord>('chat_messages')
          .getFullList({
            filter: `room = "${activeRoomId}"`,
            sort: 'created',
            expand: 'user',
            requestKey: null,
          })
          .then((fresh) => {
            if (!isMounted) return
            setMessages((prev) => {
              if (
                fresh.length !== prev.length ||
                fresh[fresh.length - 1]?.id !== prev[prev.length - 1]?.id
              ) {
                return fresh
              }
              return prev
            })
          })
          .catch(() => {})
      }
    }, 4000)

    return () => {
      isMounted = false
      clearInterval(interval)
      if (unsub) {
        try {
          unsub()
        } catch {
          /* ignore */
        }
      } else {
        subPromise
          .then((fn) => {
            if (fn) fn()
          })
          .catch(() => {})
      }
    }
  }, [activeRoomId])

  // Envio de nova mensagem
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const text = inputText.trim()
    if (!text || sending) return
    if (!user) {
      toast.error('Você precisa estar autenticado para enviar mensagens.')
      return
    }

    if (text.length > 1000) {
      toast.error('Limite de 1000 caracteres excedido.')
      return
    }

    setSending(true)
    try {
      const payload = {
        user: user.id,
        role: 'user',
        content: text,
        message: text,
        room: activeRoomId,
      }

      const created = await pb.collection<ChatMessageRecord>('chat_messages').create(payload, {
        expand: 'user',
        requestKey: null,
      })

      // Atualiza otimista garantindo expand
      const itemWithExpand: ChatMessageRecord = {
        ...created,
        expand: { user: user as any },
      }

      setMessages((prev) => {
        if (prev.some((m) => m.id === itemWithExpand.id)) return prev
        return [...prev, itemWithExpand]
      })

      setInputText('')
      setTimeout(() => {
        scrollToBottom(true)
        inputRef.current?.focus()
      }, 50)
    } catch (err: unknown) {
      console.error('Falha ao enviar mensagem no chat:', err)
      toast.error('Não foi possível enviar a mensagem. Tente novamente.')
    } finally {
      setSending(false)
    }
  }

  // Exclusão de mensagem (Admin Master pode excluir qualquer uma; usuário a sua própria)
  const handleDeleteMessage = async (msgId: string) => {
    if (!user) return
    const msg = messages.find((m) => m.id === msgId)
    const isOwner = msg?.user === user.id

    if (!isAdminMaster && !isOwner) {
      toast.error('Apenas o autor ou administradores master podem excluir esta mensagem.')
      return
    }

    if (!confirm('Deseja realmente excluir esta mensagem do chat?')) {
      return
    }

    setDeletingId(msgId)
    try {
      await pb.collection('chat_messages').delete(msgId, { requestKey: null })
      setMessages((prev) => prev.filter((m) => m.id !== msgId))
      toast.success('Mensagem removida com sucesso.')
    } catch (err: unknown) {
      console.error('Erro ao excluir mensagem:', err)
      toast.error('Falha ao excluir mensagem.')
    } finally {
      setDeletingId(null)
    }
  }

  const charsLeft = 1000 - inputText.length

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-7xl mx-auto w-full px-2 sm:px-4 py-2 sm:py-4">
      {/* Header do Chat */}
      <div className="flex items-center justify-between pb-3 border-b mb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
              Chat da Comunidade
              <Badge
                variant="outline"
                className="text-xs bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700"
              >
                Ao Vivo
              </Badge>
            </h1>
            <p className="text-xs text-muted-foreground">
              Converse em tempo real com colegas, professores e monitores nas salas temáticas
            </p>
          </div>
        </div>

        {isAdminMaster && (
          <Badge className="bg-violet-600 hover:bg-violet-700 text-white text-xs gap-1 py-1">
            <Shield className="w-3.5 h-3.5" />
            Moderação Master Ativa
          </Badge>
        )}
      </div>

      {/* Grid Principal: 2 Colunas */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1 min-h-0 bg-card rounded-2xl border shadow-sm overflow-hidden">
        {/* Coluna da Esquerda: Lista de Salas (4 cols em desktop) */}
        <div className="md:col-span-4 lg:col-span-3 border-b md:border-b-0 md:border-r flex flex-col min-h-0 bg-muted/20">
          <div className="p-3 border-b flex items-center justify-between bg-muted/40">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              Salas Disponíveis ({allRooms.length})
            </span>
          </div>

          <div className="overflow-y-auto flex-1 p-2 space-y-1">
            <div className="px-2 py-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Canais Principais
            </div>
            {allRooms.slice(0, 5).map((room) => {
              const isActive = room.id === activeRoomId
              return (
                <button
                  key={room.id}
                  onClick={() => setActiveRoomId(room.id)}
                  type="button"
                  className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-2.5 group ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'hover:bg-muted text-foreground'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isActive
                        ? 'bg-primary-foreground/20 text-primary-foreground'
                        : 'bg-muted text-muted-foreground group-hover:text-foreground'
                    }`}
                  >
                    <Hash className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-xs truncate">{room.name}</span>
                      {isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                    </div>
                    <p
                      className={`text-[11px] truncate mt-0.5 ${
                        isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'
                      }`}
                    >
                      {room.description}
                    </p>
                  </div>
                </button>
              )
            })}

            {allRooms.length > 5 && (
              <>
                <div className="px-2 pt-3 pb-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Salas dos Cursos
                </div>
                {allRooms.slice(5).map((room) => {
                  const isActive = room.id === activeRoomId
                  return (
                    <button
                      key={room.id}
                      onClick={() => setActiveRoomId(room.id)}
                      type="button"
                      className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-2.5 group ${
                        isActive
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 ${
                          isActive
                            ? 'bg-primary-foreground/20 text-primary-foreground'
                            : 'bg-muted text-muted-foreground group-hover:text-foreground'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-semibold text-xs truncate">{room.name}</span>
                          {isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />}
                        </div>
                        <p
                          className={`text-[11px] truncate mt-0.5 ${
                            isActive ? 'text-primary-foreground/80' : 'text-muted-foreground'
                          }`}
                        >
                          {room.description}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </>
            )}
          </div>
        </div>

        {/* Coluna da Direita: Área da Conversa (8 cols em desktop) */}
        <div className="md:col-span-8 lg:col-span-9 flex flex-col min-h-0">
          {/* Topo da Sala Ativa */}
          <div className="p-3 border-b flex items-center justify-between bg-muted/10 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="p-1.5 rounded-lg bg-primary/10 text-primary shrink-0">
                <Hash className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-bold text-sm truncate">{activeRoom.name}</h2>
                <p className="text-[11px] text-muted-foreground truncate">
                  {activeRoom.description}
                </p>
              </div>
            </div>

            <div className="text-xs text-muted-foreground shrink-0 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Tempo real
              </span>
            </div>
          </div>

          {/* Área de Mensagens com Scroll */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3 min-h-0 bg-gradient-to-b from-transparent to-muted/10"
          >
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12">
                <Loader2 className="w-7 h-7 animate-spin text-primary mb-2" />
                <span className="text-xs">Sincronizando mensagens da sala...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-12 text-center max-w-sm mx-auto">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm text-foreground">
                  Nenhuma mensagem nesta sala ainda
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Seja a primeira pessoa a puxar assunto em <strong>{activeRoom.name}</strong> e
                  compartilhe uma dúvida ou aprendizado!
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.user === user?.id
                const authorUser = msg.expand?.user
                const authorName =
                  authorUser?.name || (isMe ? user?.name : 'Membro da Comunidade') || 'Membro'
                const authorRole = authorUser?.role || (isMe ? user?.role : 'user')
                const textContent = msg.message || msg.content || ''
                const createdDate = new Date(msg.created)
                const timeString = isNaN(createdDate.getTime())
                  ? ''
                  : createdDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

                const canDelete = isMe || isAdminMaster

                return (
                  <div
                    key={msg.id}
                    className={`flex items-end gap-2 group ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isMe && (
                      <div className="shrink-0 mb-1">
                        <MemberAvatar
                          avatar={authorUser?.avatar}
                          name={authorName}
                          size="sm"
                          record={authorUser}
                        />
                      </div>
                    )}

                    <div
                      className={`relative max-w-[85%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 text-sm shadow-2xs transition-all ${
                        isMe
                          ? 'bg-primary text-primary-foreground rounded-br-xs'
                          : 'bg-muted/70 text-foreground border border-border/50 rounded-bl-xs'
                      }`}
                    >
                      {/* Cabeçalho da bolha (nome do autor se não for eu) */}
                      {!isMe && (
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="font-bold text-xs truncate text-foreground/90">
                            {authorName}
                          </span>
                          {authorRole === 'admin_master' && (
                            <Badge className="bg-violet-600 text-white text-[9px] px-1.5 py-0 h-4 leading-none">
                              Admin
                            </Badge>
                          )}
                          {authorRole === 'professor' && (
                            <Badge className="bg-indigo-600 text-white text-[9px] px-1.5 py-0 h-4 leading-none">
                              Professor
                            </Badge>
                          )}
                        </div>
                      )}

                      {/* Texto da mensagem */}
                      <p className="whitespace-pre-wrap break-words leading-relaxed text-xs sm:text-sm">
                        {textContent}
                      </p>

                      {/* Rodapé da bolha: Horário e botão de exclusão */}
                      <div
                        className={`flex items-center justify-end gap-1.5 mt-1 text-[10px] ${
                          isMe ? 'text-primary-foreground/75' : 'text-muted-foreground'
                        }`}
                      >
                        {timeString && <span>{timeString}</span>}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteMessage(msg.id)}
                            disabled={deletingId === msg.id}
                            className={`p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/10 dark:hover:bg-white/10 ${
                              isMe ? 'text-primary-foreground' : 'text-red-500'
                            }`}
                            title={
                              isMe ? 'Excluir minha mensagem' : 'Excluir mensagem (Admin Master)'
                            }
                          >
                            {deletingId === msg.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {isMe && (
                      <div className="shrink-0 mb-1">
                        <MemberAvatar
                          avatar={user?.avatar}
                          name={user?.name || 'Eu'}
                          size="sm"
                          record={user as any}
                        />
                      </div>
                    )}
                  </div>
                )
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Campo de Envio Embaixo */}
          <div className="p-3 border-t bg-background shrink-0">
            <form onSubmit={handleSendMessage} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    ref={inputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value.slice(0, 1000))}
                    placeholder={`Enviar mensagem em #${activeRoom.name}...`}
                    disabled={sending || !user}
                    maxLength={1000}
                    className="pr-16 text-sm rounded-xl py-2.5 bg-muted/40 focus-visible:bg-background"
                  />
                  <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-muted-foreground pointer-events-none">
                    {charsLeft}
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={!inputText.trim() || sending || !user}
                  className="rounded-xl px-4 shrink-0 shadow-sm"
                >
                  {sending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Send className="w-4 h-4 sm:mr-1.5" />
                      <span className="hidden sm:inline">Enviar</span>
                    </>
                  )}
                </Button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1">
                <span>Pressione Enter para enviar. Mensagens moderadas automaticamente.</span>
                <span className={charsLeft < 100 ? 'text-amber-500 font-bold' : ''}>
                  {inputText.length}/1000 caracteres
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
