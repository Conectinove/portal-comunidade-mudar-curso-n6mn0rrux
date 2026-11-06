import { useEffect, useMemo, useState } from 'react'
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Filter,
  GraduationCap,
  LoaderCircle,
  MessageSquare,
  Sparkles,
  Trophy,
  Briefcase,
  CreditCard,
  UserCheck,
  Trash2,
  Calendar,
  Layers,
  SlidersHorizontal,
  ExternalLink,
  ShieldAlert,
  ChevronRight,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  NOTIFICATION_CATEGORIES,
  buildDefaultPreferences,
  getUserNotificationPreferences,
  saveUserNotificationPreferences,
  type NotificationCategoryDef,
} from '@/services/notificationPreferences'
import { markAllNotificationsAsRead } from '@/services/feedNotificationService'
import { markNotificationRead, deleteNotification } from '@/services/community'
import type { NotificationRecord } from '@/types/community'
import { cn } from '@/lib/utils'

export type NotificationFilterType =
  | 'todos'
  | 'feed'
  | 'cursos'
  | 'metas'
  | 'desafios'
  | 'sistema'
  | 'pagamentos'

// Determinar o tipo da notificação com base no título e corpo
export function detectNotificationType(
  n: NotificationRecord,
): 'feed' | 'cursos' | 'metas' | 'desafios' | 'sistema' | 'pagamentos' {
  const text = `${n.title || ''} ${n.body || ''}`.toLowerCase()
  if (
    text.includes('meta') ||
    text.includes('objetivo') ||
    text.includes('prazo da meta') ||
    text.includes('meta alcançada') ||
    text.includes('meta atingida')
  ) {
    return 'metas'
  }
  if (
    text.includes('pagamento') ||
    text.includes('matrícula') ||
    text.includes('matricula') ||
    text.includes('asaas') ||
    text.includes('fatura') ||
    text.includes('boleto') ||
    text.includes('pix') ||
    text.includes('plano') ||
    text.includes('assinatura')
  ) {
    return 'pagamentos'
  }
  if (
    text.includes('desafio') ||
    text.includes('simulado') ||
    text.includes('xp') ||
    text.includes('ranking') ||
    text.includes('conquista') ||
    text.includes('medalha') ||
    text.includes('troféu') ||
    text.includes('duelo')
  ) {
    return 'desafios'
  }
  if (
    text.includes('aula') ||
    text.includes('curso') ||
    text.includes('módulo') ||
    text.includes('certificado') ||
    text.includes('lab') ||
    text.includes('avaliação de curso') ||
    text.includes('avaliacao de curso') ||
    text.includes('turma')
  ) {
    return 'cursos'
  }
  if (
    text.includes('feed') ||
    text.includes('post') ||
    text.includes('publicação') ||
    text.includes('comentário') ||
    text.includes('comentou') ||
    text.includes('curtiu') ||
    text.includes('curtida') ||
    text.includes('mencionou')
  ) {
    return 'feed'
  }
  return 'sistema'
}

// Agrupamento temporal: Hoje, Ontem, Mais antigas
export function groupNotificationsByDate(items: NotificationRecord[]) {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000

  const groups: {
    hoje: NotificationRecord[]
    ontem: NotificationRecord[]
    antigas: NotificationRecord[]
  } = {
    hoje: [],
    ontem: [],
    antigas: [],
  }

  items.forEach((item) => {
    const createdTime = new Date(item.created || 0).getTime()
    if (createdTime >= startOfToday) {
      groups.hoje.push(item)
    } else if (createdTime >= startOfYesterday) {
      groups.ontem.push(item)
    } else {
      groups.antigas.push(item)
    }
  })

  return groups
}

export default function Notificacoes() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<'central' | 'preferencias'>('central')
  const [filterType, setFilterType] = useState<NotificationFilterType | 'nao_lidas'>('todos')
  const [notifications, setNotifications] = useState<NotificationRecord[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(true)

  // Preferências
  const [preferences, setPreferences] = useState<Record<string, boolean>>(() =>
    buildDefaultPreferences(),
  )
  const [loadingPrefs, setLoadingPrefs] = useState(true)
  const [savingPrefs, setSavingPrefs] = useState(false)

  // Carregar lista de notificações do usuário
  const loadNotifications = async () => {
    if (!user?.id) {
      setNotifications([])
      setLoadingNotifications(false)
      return
    }
    setLoadingNotifications(true)
    try {
      const records = await pb.collection<NotificationRecord>('notifications').getFullList({
        sort: '-created',
        filter: `user = "${user.id}"`,
        requestKey: null,
      })
      setNotifications(records)
    } catch (err) {
      console.warn('Erro ao carregar notificações:', err)
      toast.error('Não foi possível carregar as notificações.')
    } finally {
      setLoadingNotifications(false)
    }
  }

  useEffect(() => {
    void loadNotifications()
  }, [user?.id])

  // Carregar preferências persistidas no PocketBase
  useEffect(() => {
    getUserNotificationPreferences()
      .then((loaded) => {
        setPreferences(loaded)
      })
      .catch((err) => {
        console.error('Erro ao carregar preferências:', err)
        toast.error('Não foi possível carregar suas preferências de notificações.')
      })
      .finally(() => setLoadingPrefs(false))
  }, [])

  // Atualização otimista com persistência imediata
  const updatePreference = (itemId: string, value: boolean) => {
    const next = { ...preferences, [itemId]: value }
    setPreferences(next)
    void persistChanges(next)
  }

  // Ativar / Desativar todas de uma categoria
  const toggleAllCategory = (category: NotificationCategoryDef) => {
    const activeCount = category.items.filter((item) => preferences[item.id]).length
    const shouldActivateAll = activeCount === 0

    const next = { ...preferences }
    for (const item of category.items) {
      next[item.id] = shouldActivateAll
    }
    setPreferences(next)
    void persistChanges(next)

    if (shouldActivateAll) {
      toast.success(`Todas as notificações de "${category.title}" foram ativadas!`)
    } else {
      toast.info(`Todas as notificações de "${category.title}" foram desativadas.`)
    }
  }

  const persistChanges = async (nextState = preferences) => {
    setSavingPrefs(true)
    try {
      await saveUserNotificationPreferences(nextState)
    } catch (err) {
      console.error('Erro ao salvar notification_preferences:', err)
      toast.error('Erro ao salvar preferências no servidor.')
    } finally {
      setSavingPrefs(false)
    }
  }

  // Ações sobre notificações
  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationRead(id)
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
      toast.success('Notificação marcada como lida.')
    } catch {
      toast.error('Erro ao atualizar notificação.')
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user?.id) return
    try {
      await markAllNotificationsAsRead(user.id)
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      toast.success('Todas as notificações foram marcadas como lidas!')
    } catch {
      toast.error('Erro ao marcar todas como lidas.')
    }
  }

  const handleDeleteNotification = async (id: string) => {
    try {
      await deleteNotification(id)
      setNotifications((prev) => prev.filter((n) => n.id !== id))
      toast.success('Notificação removida.')
    } catch {
      toast.error('Erro ao excluir notificação.')
    }
  }

  // Filtragem
  const filteredNotifications = useMemo(() => {
    if (filterType === 'todos') return notifications
    if (filterType === 'nao_lidas') return notifications.filter((n) => !n.read)
    return notifications.filter((n) => detectNotificationType(n) === filterType)
  }, [notifications, filterType])

  // Contagens por tipo
  const countsByType = useMemo(() => {
    const counts: Record<string, number> = {
      todos: notifications.length,
      nao_lidas: notifications.filter((n) => !n.read).length,
      feed: 0,
      cursos: 0,
      metas: 0,
      desafios: 0,
      sistema: 0,
      pagamentos: 0,
    }
    notifications.forEach((n) => {
      const type = detectNotificationType(n)
      counts[type] = (counts[type] || 0) + 1
    })
    return counts
  }, [notifications])

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length
  }, [notifications])

  // Agrupamento temporal
  const groupedNotifications = useMemo(() => {
    return groupNotificationsByDate(filteredNotifications)
  }, [filteredNotifications])

  // Ícones por categoria de preferências
  const getCategoryIcon = (id: string) => {
    switch (id) {
      case 'aprendizado':
        return <GraduationCap className="h-5 w-5 text-violet-600 dark:text-violet-400" />
      case 'comunidade_forum':
        return <MessageSquare className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
      case 'conquistas_gamificacao':
        return <Trophy className="h-5 w-5 text-amber-500" />
      case 'carreira_mentoria':
        return <Briefcase className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
      case 'conta_assinatura':
        return <CreditCard className="h-5 w-5 text-pink-600 dark:text-pink-400" />
      case 'para_instrutores':
        return <UserCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
      default:
        return <Bell className="h-5 w-5 text-violet-500" />
    }
  }

  // Ícone por tipo de notificação
  const getNotificationTypeIcon = (
    type: 'feed' | 'cursos' | 'metas' | 'desafios' | 'sistema' | 'pagamentos',
  ) => {
    switch (type) {
      case 'feed':
        return <MessageSquare className="h-4 w-4 text-sky-500" />
      case 'cursos':
        return <GraduationCap className="h-4 w-4 text-violet-500" />
      case 'metas':
        return <CheckCircle2 className="h-4 w-4 text-emerald-500" />
      case 'desafios':
        return <Trophy className="h-4 w-4 text-amber-500" />
      case 'pagamentos':
        return <CreditCard className="h-4 w-4 text-emerald-500" />
      default:
        return <Bell className="h-4 w-4 text-violet-400" />
    }
  }

  const renderNotificationCard = (item: NotificationRecord) => {
    const type = detectNotificationType(item)
    const isUnread = !item.read

    return (
      <div
        key={item.id}
        className={cn(
          'p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group',
          isUnread
            ? 'bg-violet-500/[0.04] border-violet-200/80 dark:border-violet-900/60 shadow-2xs'
            : 'bg-card border-border/70 hover:bg-muted/30',
        )}
      >
        <div className="flex items-start gap-3.5 flex-1 min-w-0">
          <div
            className={cn(
              'h-9 w-9 rounded-xl grid place-items-center shrink-0 mt-0.5',
              isUnread
                ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 ring-2 ring-violet-400/30'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {getNotificationTypeIcon(type)}
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong
                className={cn(
                  'text-sm font-black truncate',
                  isUnread ? 'text-foreground' : 'text-foreground/80 font-bold',
                )}
              >
                {item.title}
              </strong>
              {isUnread && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-600 text-white">
                  Nova
                </span>
              )}
              <span className="text-[11px] text-muted-foreground capitalize">• {type}</span>
            </div>
            {item.body && (
              <p className="text-xs text-muted-foreground leading-relaxed break-words">
                {item.body}
              </p>
            )}
            <span className="block text-[10px] text-muted-foreground/70 font-semibold pt-0.5">
              {new Date(item.created).toLocaleString('pt-BR', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>

        {/* Ações da notificação */}
        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0 pt-2 sm:pt-0">
          {(() => {
            const directLink = (item as unknown as { link?: string }).link
            const originMatch = item.body?.match(/\[origem:([^\]]+)\]/)
            const target = directLink || (originMatch ? originMatch[1] : null)
            if (!target) return null
            return (
              <Link
                to={target}
                onClick={() => {
                  if (isUnread) void handleMarkAsRead(item.id)
                }}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-xl text-xs font-bold bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 transition"
              >
                <span>Acessar</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            )
          })()}
          {isUnread && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleMarkAsRead(item.id)}
              className="h-8 px-2.5 text-xs font-bold text-violet-700 hover:bg-violet-100/70 dark:text-violet-300 dark:hover:bg-violet-950/60 rounded-xl"
              title="Marcar como lida"
            >
              <Check className="h-3.5 w-3.5 mr-1" />
              Lida
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteNotification(item.id)}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors"
            title="Excluir notificação"
            aria-label="Excluir notificação"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20">
      <PageHeader
        eyebrow="COMUNIDADE MUDARCURSO"
        title="📬 Central de Notificações"
        description="Acompanhe novidades, alertas e personalize exatamente o que deseja receber"
      />

      {/* Tabs principais: Central de Notificações vs Preferências de Envio */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as 'central' | 'preferencias')}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
          <TabsList className="bg-muted/60 p-1 rounded-2xl h-11">
            <TabsTrigger
              value="central"
              className="rounded-xl px-4 py-2 font-black text-xs data-[state=active]:bg-card data-[state=active]:shadow-xs flex items-center gap-2"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Notificações Recebidas</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-violet-600 text-white text-[10px] font-black px-1.5 py-0.2">
                  {unreadCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="preferencias"
              className="rounded-xl px-4 py-2 font-black text-xs data-[state=active]:bg-card data-[state=active]:shadow-xs flex items-center gap-2"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Preferências de Notificação</span>
            </TabsTrigger>
          </TabsList>

          {activeTab === 'central' && unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="rounded-xl text-xs font-black border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 self-start sm:self-auto h-9"
            >
              <CheckCheck className="h-4 w-4 mr-1.5" />
              Marcar todas como lidas ({unreadCount})
            </Button>
          )}
        </div>

        {/* CONTEÚDO 1: CENTRAL DE NOTIFICAÇÕES (RECEBIDAS) */}
        <TabsContent value="central" className="mt-5 space-y-5">
          {/* Filtros por tipo de notificação */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-muted/40 rounded-2xl border border-border/50">
            {(
              [
                { id: 'todos', label: 'Todas' },
                { id: 'nao_lidas', label: 'Não lidas' },
                { id: 'cursos', label: 'Cursos & Aulas' },
                { id: 'metas', label: 'Metas do Aluno' },
                { id: 'desafios', label: 'Desafios & XP' },
                { id: 'feed', label: 'Feed & Comunidade' },
                { id: 'pagamentos', label: 'Pagamentos' },
                { id: 'sistema', label: 'Sistema' },
              ] as const
            ).map((cat) => {
              const active = filterType === cat.id
              const count = countsByType[cat.id] || 0
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilterType(cat.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5',
                    active
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/80',
                  )}
                >
                  <span>{cat.label}</span>
                  <span
                    className={cn(
                      'text-[10px] px-1.5 py-0.2 rounded-full font-black',
                      active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {loadingNotifications ? (
            <div className="grid min-h-52 place-items-center">
              <LoaderCircle className="h-7 w-7 animate-spin text-violet-500" />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <Surface className="p-10 text-center rounded-3xl border border-dashed border-border/80 space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 grid place-items-center mx-auto">
                <Bell className="h-6 w-6" />
              </div>
              <h3 className="text-base font-black text-foreground">
                Nenhuma notificação encontrada
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                {filterType === 'todos'
                  ? 'Você está em dia com tudo! Quando novos comentários, aulas ou conquistas surgirem, elas aparecerão aqui.'
                  : `Nenhuma notificação na categoria "${filterType}". Experimente selecionar "Todas".`}
              </p>
              {filterType !== 'todos' && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setFilterType('todos')}
                  className="rounded-xl text-xs font-black"
                >
                  Ver todas as notificações
                </Button>
              )}
            </Surface>
          ) : (
            <div className="space-y-6">
              {/* Grupo: Hoje */}
              {groupedNotifications.hoje.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black text-violet-700 dark:text-violet-400 uppercase tracking-wider px-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Hoje ({groupedNotifications.hoje.length})</span>
                  </div>
                  <div className="space-y-2">
                    {groupedNotifications.hoje.map(renderNotificationCard)}
                  </div>
                </div>
              )}

              {/* Grupo: Ontem */}
              {groupedNotifications.ontem.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black text-foreground/80 uppercase tracking-wider px-1">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Ontem ({groupedNotifications.ontem.length})</span>
                  </div>
                  <div className="space-y-2">
                    {groupedNotifications.ontem.map(renderNotificationCard)}
                  </div>
                </div>
              )}

              {/* Grupo: Mais antigas */}
              {groupedNotifications.antigas.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-black text-muted-foreground uppercase tracking-wider px-1">
                    <Layers className="h-3.5 w-3.5" />
                    <span>Mais antigas ({groupedNotifications.antigas.length})</span>
                  </div>
                  <div className="space-y-2">
                    {groupedNotifications.antigas.map(renderNotificationCard)}
                  </div>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* CONTEÚDO 2: PREFERÊNCIAS DE NOTIFICAÇÃO (PERSISTIDAS POR USUÁRIO) */}
        <TabsContent value="preferencias" className="mt-5 space-y-6">
          {/* Banner explicativo com status de sincronização */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50/70 via-purple-50/40 to-pink-50/60 dark:border-violet-900/40 dark:bg-card/60">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-violet-600 text-white grid place-items-center shadow-xs shrink-0">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <strong className="block text-xs font-black text-foreground">
                  Preferências Sincronizadas na Nuvem
                </strong>
                <span className="text-[11px] text-muted-foreground">
                  Suas preferências ficam salvas na coleção oficial notification_preferences e
                  persistem ao recarregar a página.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {savingPrefs ? (
                <span className="flex items-center gap-1.5 text-xs font-bold text-violet-600 dark:text-violet-400">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  Sincronizando…
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100/70 dark:bg-emerald-950/60 px-2.5 py-1 rounded-full">
                  <CheckCircle2 className="h-3 w-3" /> Atualizado
                </span>
              )}
            </div>
          </div>

          {loadingPrefs ? (
            <div className="grid min-h-60 place-items-center">
              <LoaderCircle className="h-7 w-7 animate-spin text-violet-500" />
            </div>
          ) : (
            <div className="space-y-6">
              {NOTIFICATION_CATEGORIES.map((category) => {
                const total = category.items.length
                const activeCount = category.items.filter((item) => preferences[item.id]).length
                const noneActive = activeCount === 0

                return (
                  <Surface
                    key={category.id}
                    className="overflow-hidden rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-6 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4"
                  >
                    {/* Cabeçalho da Categoria com contador N/M e botão Ativar/Desativar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-violet-900/40">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950/60 grid place-items-center shrink-0">
                          {getCategoryIcon(category.id)}
                        </div>
                        <div>
                          <h2 className="text-base font-black text-foreground">{category.title}</h2>
                          <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                            {activeCount}/{total} ativas
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-auto">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => toggleAllCategory(category)}
                          className={cn(
                            'rounded-xl text-xs font-bold transition h-8 px-3.5',
                            noneActive
                              ? 'border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300'
                              : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                          )}
                        >
                          {noneActive ? 'Ativar todas' : 'Desativar todas'}
                        </Button>
                      </div>
                    </div>

                    {/* Lista de Itens da Categoria */}
                    <div className="divide-y divide-violet-100/70 dark:divide-violet-900/30">
                      {category.items.map((item) => {
                        const isChecked = Boolean(preferences[item.id])
                        return (
                          <div
                            key={item.id}
                            className="py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl px-2 transition hover:bg-violet-50/40 dark:hover:bg-violet-950/20"
                          >
                            <div className="space-y-1 pr-2">
                              <div className="flex items-center gap-2">
                                <strong className="text-xs sm:text-sm font-black text-foreground">
                                  {item.name}
                                </strong>
                                {item.badge && (
                                  <span className="rounded-full bg-violet-100 dark:bg-violet-950/80 px-2 py-0.2 text-[10px] font-black text-violet-700 dark:text-violet-300">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {item.description}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                              <span className="text-[11px] font-bold text-muted-foreground hidden sm:inline">
                                {isChecked ? 'Ativa' : 'Inativa'}
                              </span>
                              <Switch
                                id={item.id}
                                checked={isChecked}
                                onCheckedChange={(val) => updatePreference(item.id, val)}
                                aria-label={`Notificação de ${item.name}`}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
