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
  Plus,
  Power,
  HelpCircle,
  Briefcase,
  Trophy,
  Radio,
  FolderPlus,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { listCourses } from '@/services/community'
import type { ChatMessageRecord, ChatRoomRecord, CourseRecord } from '@/types/community'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

interface ChatRoom {
  id: string
  name: string
  description: string
  icon: 'general' | 'track' | 'course' | 'custom' | 'help-circle' | 'briefcase' | 'trophy' | 'radio'
  color?: string
  active?: boolean
  order?: number
  isCustom?: boolean
}

const DEFAULT_ROOMS: ChatRoom[] = [
  {
    id: 'geral',
    name: 'Geral',
    description: 'Papo livre, boas-vindas e networking da comunidade',
    icon: 'general',
    color: 'from-violet-500 to-indigo-600',
    active: true,
  },
  {
    id: 'trilha-marketing',
    name: 'Marketing & Tráfego',
    description: 'Anúncios, campanhas, SEO, copywriting e vendas',
    icon: 'track',
    color: 'from-pink-500 to-rose-600',
    active: true,
  },
  {
    id: 'trilha-informatica',
    name: 'Informática & Ferramentas',
    description: 'Digitação, Excel, sistemas e produtividade',
    icon: 'track',
    color: 'from-indigo-500 to-blue-600',
    active: true,
  },
  {
    id: 'trilha-redacao',
    name: 'Redação & Comunicação',
    description: 'Estrutura, argumentos, redação nota 1000 e gramática',
    icon: 'track',
    color: 'from-amber-500 to-orange-600',
    active: true,
  },
  {
    id: 'trilha-concursos',
    name: 'Concursos Públicos',
    description: 'Editais, rotina de estudos, questões e posse',
    icon: 'track',
    color: 'from-sky-500 to-cyan-600',
    active: true,
  },
]

export default function CommunityChat() {
  const { user } = useAuth()
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [dbRooms, setDbRooms] = useState<ChatRoomRecord[]>([])
  const [activeRoomId, setActiveRoomId] = useState<string>('geral')
  const [messages, setMessages] = useState<ChatMessageRecord[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [sending, setSending] = useState<boolean>(false)
  const [inputText, setInputText] = useState<string>('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Estado do Modal de Criação de Sala (admin_master)
  const [isCreateRoomOpen, setIsCreateRoomOpen] = useState(false)
  const [newRoomName, setNewRoomName] = useState('')
  const [newRoomDescription, setNewRoomDescription] = useState('')
  const [newRoomIcon, setNewRoomIcon] = useState('custom')
  const [savingRoom, setSavingRoom] = useState(false)
  const [roomActionLoadingId, setRoomActionLoadingId] = useState<string | null>(null)

  // Estado do Modal de Sugestão de Sala (Aluno Comum)
  const [isSuggestRoomOpen, setIsSuggestRoomOpen] = useState(false)
  const [suggestName, setSuggestName] = useState('')
  const [suggestDescription, setSuggestDescription] = useState('')
  const [suggestingRoom, setSuggestingRoom] = useState(false)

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

  // Carrega salas da coleção chat_rooms do PocketBase
  const fetchDbRooms = async () => {
    try {
      const records = await pb.collection<ChatRoomRecord>('chat_rooms').getFullList({
        sort: 'order',
        requestKey: null,
      })
      setDbRooms(records)
    } catch (err) {
      console.warn('Não foi possível listar chat_rooms do PocketBase:', err)
    }
  }

  useEffect(() => {
    void fetchDbRooms()
  }, [])

  // Gera lista consolidada de salas
  const allRooms: ChatRoom[] = useMemo(() => {
    // 1. Salas vindas do banco de dados (chat_rooms)
    const formattedDbRooms: ChatRoom[] = dbRooms.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description || '',
      icon: (r.icon as any) || 'custom',
      active: r.active ?? true,
      order: r.order,
      isCustom: true,
    }))

    // Se o usuário NÃO for admin_master, filtra apenas salas ativas
    const visibleDbRooms = isAdminMaster
      ? formattedDbRooms
      : formattedDbRooms.filter((r) => r.active !== false)

    // 2. Salas de Cursos reais
    const courseRooms: ChatRoom[] = courses
      .filter((c) => c.title && c.title.trim().length > 0)
      .slice(0, 10)
      .map((c) => {
        const desc = (c as any).subtitle || c.description || `Sala dedicada ao curso ${c.title}`
        return {
          id: `curso-${c.id}`,
          name: c.title,
          description: desc,
          icon: 'course' as const,
          color: 'from-purple-500 to-pink-600',
          active: true,
        }
      })

    return [...DEFAULT_ROOMS, ...visibleDbRooms, ...courseRooms]
  }, [courses, dbRooms, isAdminMaster])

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
              expandedRecord = { ...rec, expand: { user: u as any } }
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
        void subPromise
          .then((fn) => {
            if (typeof fn === 'function') {
              ;(fn as () => void)()
            }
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

  // Ações de Salas Personalizadas (apenas admin_master)
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAdminMaster) return
    const name = newRoomName.trim()
    if (!name) {
      toast.error('Informe o nome da sala.')
      return
    }

    setSavingRoom(true)
    try {
      const highestOrder = dbRooms.reduce((max, r) => Math.max(max, r.order || 0), 4)
      const newRecord = await pb.collection<ChatRoomRecord>('chat_rooms').create({
        name,
        description: newRoomDescription.trim(),
        icon: newRoomIcon || 'custom',
        active: true,
        order: highestOrder + 1,
      })

      setDbRooms((prev) => [...prev, newRecord])
      setActiveRoomId(newRecord.id)
      setIsCreateRoomOpen(false)
      setNewRoomName('')
      setNewRoomDescription('')
      setNewRoomIcon('custom')
      toast.success('Nova sala criada com sucesso!')
    } catch (err) {
      console.error('Erro ao criar sala:', err)
      toast.error('Não foi possível criar a sala.')
    } finally {
      setSavingRoom(false)
    }
  }

  const handleToggleRoomActive = async (roomId: string, currentActive: boolean) => {
    if (!isAdminMaster) return
    setRoomActionLoadingId(roomId)
    try {
      const updated = await pb.collection<ChatRoomRecord>('chat_rooms').update(roomId, {
        active: !currentActive,
      })
      setDbRooms((prev) => prev.map((r) => (r.id === roomId ? updated : r)))
      toast.success(!currentActive ? 'Sala ativada com sucesso.' : 'Sala desativada para alunos.')
    } catch (err) {
      console.error('Erro ao alternar status da sala:', err)
      toast.error('Falha ao atualizar status da sala.')
    } finally {
      setRoomActionLoadingId(null)
    }
  }

  const handleDeleteRoom = async (roomId: string, roomName: string) => {
    if (!isAdminMaster) return
    if (!confirm(`Deseja realmente excluir a sala "${roomName}"?`)) return

    setRoomActionLoadingId(roomId)
    try {
      await pb.collection('chat_rooms').delete(roomId)
      setDbRooms((prev) => prev.filter((r) => r.id !== roomId))
      if (activeRoomId === roomId) {
        setActiveRoomId('geral')
      }
      toast.success('Sala excluída com sucesso.')
    } catch (err) {
      console.error('Erro ao excluir sala:', err)
      toast.error('Não foi possível excluir a sala.')
    } finally {
      setRoomActionLoadingId(null)
    }
  }

  // Ação de Sugestão de Sala pelo Aluno
  const handleSuggestRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) {
      toast.error('Faça login para sugerir uma sala.')
      return
    }
    const name = suggestName.trim()
    if (!name) {
      toast.error('Informe o nome da sala sugerida.')
      return
    }

    setSuggestingRoom(true)
    try {
      const highestOrder = dbRooms.reduce((max, r) => Math.max(max, r.order || 0), 10)
      const desc = suggestDescription.trim()
        ? `${suggestDescription.trim()} (Sugerida por ${user.name || user.email})`
        : `Sugerida pelo membro ${user.name || user.email}`

      const created = await pb.collection<ChatRoomRecord>('chat_rooms').create({
        name: `[Sugestão] ${name}`,
        description: desc,
        icon: 'help-circle',
        active: false, // Inativa por padrão até aprovação de admin_master
        order: highestOrder + 1,
      })

      setDbRooms((prev) => [...prev, created])
      setIsSuggestRoomOpen(false)
      setSuggestName('')
      setSuggestDescription('')
      toast.success('Sugestão enviada com sucesso! Um administrador irá avaliar para ativá-la.')
    } catch (err) {
      console.error('Erro ao sugerir sala:', err)
      toast.error('Não foi possível enviar a sugestão de sala.')
    } finally {
      setSuggestingRoom(false)
    }
  }

  const renderRoomIcon = (iconName: string) => {
    switch (iconName) {
      case 'help-circle':
        return <HelpCircle className="w-4 h-4" />
      case 'briefcase':
        return <Briefcase className="w-4 h-4" />
      case 'trophy':
        return <Trophy className="w-4 h-4" />
      case 'radio':
        return <Radio className="w-4 h-4" />
      case 'course':
        return <GraduationCap className="w-4 h-4" />
      case 'trending-up':
        return <Sparkles className="w-4 h-4" />
      case 'crown':
        return <Shield className="w-4 h-4" />
      default:
        return <Hash className="w-4 h-4" />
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
    <div className="flex flex-col h-[calc(100dvh-4rem)] max-w-7xl mx-auto w-full px-2 sm:px-4 py-2 sm:py-4">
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
              Salas ({allRooms.length})
            </span>
            <div className="flex items-center gap-1">
              {!isAdminMaster && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsSuggestRoomOpen(true)}
                  className="h-7 text-xs px-2 gap-1 rounded-lg border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                  title="Sugerir uma nova sala temática para aprovação da moderação"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Sugerir sala
                </Button>
              )}
              {isAdminMaster && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsCreateRoomOpen(true)}
                  className="h-7 text-xs px-2 gap-1 rounded-lg border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova sala
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-y-auto flex-1 p-2 space-y-1">
            {/* Seção 1: Salas Temáticas & Fixas do Banco */}
            {allRooms.filter((r) => r.isCustom).length > 0 && (
              <div className="mb-2">
                <div className="px-2 py-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
                  <span>Salas Temáticas</span>
                  {isAdminMaster && (
                    <span className="text-[10px] lowercase text-violet-600">gerenciar</span>
                  )}
                </div>
                {allRooms
                  .filter((r) => r.isCustom)
                  .map((room) => {
                    const isActive = room.id === activeRoomId
                    const isRoomActive = room.active !== false
                    return (
                      <div
                        key={room.id}
                        className={`group relative rounded-xl transition-all ${
                          isActive
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'hover:bg-muted text-foreground'
                        }`}
                      >
                        <button
                          onClick={() => setActiveRoomId(room.id)}
                          type="button"
                          className="w-full text-left p-2.5 flex items-start gap-2.5"
                        >
                          <div
                            className={`p-2 rounded-lg shrink-0 ${
                              isActive
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-muted text-muted-foreground group-hover:text-foreground'
                            }`}
                          >
                            {renderRoomIcon(room.icon)}
                          </div>
                          <div className="flex-1 min-w-0 pr-12">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-xs truncate">{room.name}</span>
                              {!isRoomActive && (
                                <Badge
                                  variant="secondary"
                                  className="text-[9px] px-1 py-0 h-4 bg-muted text-muted-foreground"
                                >
                                  Inativa
                                </Badge>
                              )}
                              {isActive && (
                                <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                              )}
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

                        {/* Controles de admin_master: toggle ativo e excluir */}
                        {isAdminMaster && (
                          <div className="absolute right-2 top-2.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                void handleToggleRoomActive(room.id, isRoomActive)
                              }}
                              disabled={roomActionLoadingId === room.id}
                              className={`p-1 rounded-md text-xs transition-colors ${
                                isRoomActive
                                  ? isActive
                                    ? 'hover:bg-white/20 text-emerald-200'
                                    : 'hover:bg-emerald-50 text-emerald-600'
                                  : isActive
                                    ? 'hover:bg-white/20 text-amber-200'
                                    : 'hover:bg-amber-50 text-amber-600'
                              }`}
                              title={
                                isRoomActive
                                  ? 'Desativar sala para alunos'
                                  : 'Ativar sala para alunos'
                              }
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                void handleDeleteRoom(room.id, room.name)
                              }}
                              disabled={roomActionLoadingId === room.id}
                              className={`p-1 rounded-md text-xs transition-colors ${
                                isActive
                                  ? 'hover:bg-white/20 text-rose-200'
                                  : 'hover:bg-rose-50 text-rose-600'
                              }`}
                              title="Excluir sala personalizada"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
              </div>
            )}

            {/* Seção 2: Canais Principais */}
            <div className="px-2 py-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Canais Principais
            </div>
            {allRooms
              .filter((r) => !r.isCustom && r.icon !== 'course')
              .map((room) => {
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

            {/* Seção 3: Salas dos Cursos */}
            {allRooms.filter((r) => r.icon === 'course').length > 0 && (
              <>
                <div className="px-2 pt-3 pb-1 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5" />
                  Salas dos Cursos
                </div>
                {allRooms
                  .filter((r) => r.icon === 'course')
                  .map((room) => {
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
                            {isActive && (
                              <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                            )}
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
                        <MemberAvatar user={authorUser || { name: authorName }} size="sm" />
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
                        <MemberAvatar user={user || { name: 'Eu' }} size="sm" />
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

      {/* Modal de Criação de Sala (admin_master) */}
      <Dialog open={isCreateRoomOpen} onOpenChange={setIsCreateRoomOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-violet-600" />
              Criar Nova Sala no Chat
            </DialogTitle>
            <DialogDescription>
              Adicione uma sala temática personalizada. As salas criadas ficam ativas imediatamente
              para todos os membros da comunidade.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateRoom} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="room-name" className="text-xs font-semibold">
                Nome da Sala *
              </Label>
              <Input
                id="room-name"
                placeholder="Ex: Dúvidas de Redação, Parcerias, Projetos..."
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                maxLength={60}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="room-desc" className="text-xs font-semibold">
                Descrição do Canal
              </Label>
              <Textarea
                id="room-desc"
                placeholder="Explique o propósito deste canal para os alunos..."
                value={newRoomDescription}
                onChange={(e) => setNewRoomDescription(e.target.value)}
                rows={3}
                maxLength={200}
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Ícone da Sala</Label>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { id: 'custom', label: 'Canal', icon: Hash },
                  { id: 'help-circle', label: 'Dúvidas', icon: HelpCircle },
                  { id: 'briefcase', label: 'Vagas', icon: Briefcase },
                  { id: 'trophy', label: 'Sucesso', icon: Trophy },
                  { id: 'radio', label: 'Ao Vivo', icon: Radio },
                ].map((item) => {
                  const IconComp = item.icon
                  const selected = newRoomIcon === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setNewRoomIcon(item.id)}
                      className={`flex flex-col items-center justify-center p-2 rounded-xl border text-xs gap-1 transition-all ${
                        selected
                          ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 font-semibold ring-2 ring-violet-500/20'
                          : 'border-border hover:bg-muted text-muted-foreground'
                      }`}
                    >
                      <IconComp className="w-4 h-4" />
                      <span className="text-[10px]">{item.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsCreateRoomOpen(false)}
                disabled={savingRoom}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingRoom || !newRoomName.trim()}
                className="bg-violet-600 hover:bg-violet-700 text-white"
              >
                {savingRoom ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Criando...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-1.5" />
                    Criar Sala
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Sugestão de Sala (Alunos) */}
      <Dialog open={isSuggestRoomOpen} onOpenChange={setIsSuggestRoomOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-violet-600" />
              Sugerir Nova Sala Temática
            </DialogTitle>
            <DialogDescription>
              Tem uma ideia de tema ou canal que ajudaria seus estudos? Envie sua sugestão para a
              moderação avaliar e ativar.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSuggestRoom} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="suggest-name" className="text-xs font-semibold">
                Nome da Sala Sugerida *
              </Label>
              <Input
                id="suggest-name"
                placeholder="Ex: Grupo de Estudos OAB, Mentoria de Carreira..."
                value={suggestName}
                onChange={(e) => setSuggestName(e.target.value)}
                maxLength={60}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="suggest-desc" className="text-xs font-semibold">
                Por que essa sala seria útil? (Opcional)
              </Label>
              <Textarea
                id="suggest-desc"
                placeholder="Conte o objetivo e o tipo de conversa que você gostaria de ter nesse canal..."
                value={suggestDescription}
                onChange={(e) => setSuggestDescription(e.target.value)}
                rows={3}
                maxLength={200}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsSuggestRoomOpen(false)}
                disabled={suggestingRoom}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={suggestingRoom || !suggestName.trim()}
                className="bg-violet-600 hover:bg-violet-700 text-white"
              >
                {suggestingRoom ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-1.5" />
                    Enviar Sugestão
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
