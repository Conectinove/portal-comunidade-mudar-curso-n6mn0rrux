import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  CreditCard,
  ExternalLink,
  GraduationCap,
  Inbox,
  MessageSquare,
  Trash2,
  Trophy,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { CARD_BASE, FOCUS_RING, TOUCH_TARGET, TRANSITION } from '@/lib/designTokens'
import pb from '@/lib/pocketbase/client'
import { deleteNotification, listNotifications, markNotificationRead } from '@/services/community'
import { markAllNotificationsAsRead } from '@/services/feedNotificationService'
import type { NotificationRecord } from '@/types/community'
import { cn } from '@/lib/utils'

/** Lote de paginação ("carregar mais"). */
const PAGE_SIZE = 20

type CentralFilter = 'todas' | 'nao_lidas' | 'lidas'

/** Tipo aproximado da notificação a partir do texto (para ícone/etiqueta). */
export function detectNotificationType(
  n: Pick<NotificationRecord, 'title' | 'body'>,
): 'feed' | 'cursos' | 'metas' | 'desafios' | 'sistema' | 'pagamentos' {
  const text = `${n.title || ''} ${n.body || ''}`.toLowerCase()
  if (text.includes('meta') || text.includes('objetivo') || text.includes('prazo da meta')) {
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
    text.includes('duelo')
  ) {
    return 'desafios'
  }
  if (
    text.includes('aula') ||
    text.includes('curso') ||
    text.includes('módulo') ||
    text.includes('certificado') ||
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
    text.includes('mencionou')
  ) {
    return 'feed'
  }
  return 'sistema'
}

function typeIcon(type: ReturnType<typeof detectNotificationType>) {
  switch (type) {
    case 'feed':
      return <MessageSquare className="h-4 w-4" />
    case 'cursos':
      return <GraduationCap className="h-4 w-4" />
    case 'metas':
      return <Check className="h-4 w-4" />
    case 'desafios':
      return <Trophy className="h-4 w-4" />
    case 'pagamentos':
      return <CreditCard className="h-4 w-4" />
    default:
      return <Bell className="h-4 w-4" />
  }
}

/** Tempo relativo em pt-BR: "agora", "há 5 min", "ontem", "há 3 dias"… */
function formatRelativeTime(dateString?: string): string {
  if (!dateString) return 'agora'
  const date = new Date(dateString)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000)
  if (diffSec < 45) return 'agora'
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60))
    return `há ${mins} min`
  }
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  if (date.getTime() >= startOfToday) {
    const hours = Math.floor(diffSec / 3600)
    return `há ${hours} ${hours === 1 ? 'hora' : 'horas'}`
  }
  if (date.getTime() >= startOfToday - 24 * 60 * 60 * 1000) return 'ontem'
  const days = Math.floor((startOfToday - date.getTime()) / (24 * 60 * 60 * 1000)) + 1
  if (days <= 30) return `há ${days} ${days === 1 ? 'dia' : 'dias'}`
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

/** Destino de navegação da notificação: campo link (interno/absoluto) ou [origem:…] no corpo. */
function resolveTarget(item: NotificationRecord): string | null {
  const direct = item.link?.trim()
  if (direct) return direct
  const match = item.body?.match(/\[origem:([^\]]+)\]/)
  return match?.[1] || null
}

export default function NotificationCenter() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [items, setItems] = useState<NotificationRecord[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [filter, setFilter] = useState<CentralFilter>('todas')
  const [pendingDelete, setPendingDelete] = useState<NotificationRecord | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Tique de 1 min para manter os tempos relativos atualizados sem recarregar
  const [, setTick] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setTick((v) => v + 1), 60_000)
    return () => clearInterval(timer)
  }, [])

  /** Contagens precisas (total / não lidas) direto do servidor, barato (2 consultas de 1 item). */
  const refreshCounts = useCallback(async () => {
    if (!user?.id) return
    try {
      const base = `user = "${user.id}"`
      const [allRes, unreadRes] = await Promise.all([
        pb
          .collection<NotificationRecord>('notifications')
          .getList(1, 1, { filter: base, fields: 'id', requestKey: null }),
        pb
          .collection<NotificationRecord>('notifications')
          .getList(1, 1, { filter: `${base} && read = false`, fields: 'id', requestKey: null }),
      ])
      setTotalCount(allRes.totalItems)
      setUnreadCount(unreadRes.totalItems)
    } catch {
      /* contagens ficam com o último valor válido */
    }
  }, [user?.id])

  const loadFirstPage = useCallback(async () => {
    if (!user?.id) {
      setItems([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const result = await listNotifications(1, PAGE_SIZE)
      setItems(result.items)
      setPage(1)
      setTotalPages(result.totalPages)
      setTotalCount(result.totalItems)
    } catch {
      toast.error('Não foi possível carregar as notificações.')
    } finally {
      setLoading(false)
    }
    void refreshCounts()
  }, [user?.id, refreshCounts])

  useEffect(() => {
    void loadFirstPage()
  }, [loadFirstPage])

  const loadMore = async () => {
    if (loadingMore || page >= totalPages) return
    setLoadingMore(true)
    try {
      const nextPage = page + 1
      const result = await listNotifications(nextPage, PAGE_SIZE)
      setItems((current) => {
        const known = new Set(current.map((i) => i.id))
        return [...current, ...result.items.filter((i) => !known.has(i.id))]
      })
      setPage(nextPage)
      setTotalPages(result.totalPages)
      setTotalCount(result.totalItems)
    } catch {
      toast.error('Não foi possível carregar mais notificações.')
    } finally {
      setLoadingMore(false)
    }
  }

  // Tempo real: criação/atualização/exclusão refletida na lista aberta
  useRealtime<NotificationRecord>(
    'notifications',
    (event) => {
      if (user?.id && event.record.user !== user.id) return
      if (event.action === 'delete') {
        setItems((current) => current.filter((i) => i.id !== event.record.id))
        setTotalCount((t) => Math.max(0, t - 1))
        void refreshCounts()
        return
      }
      setItems((current) => {
        const exists = current.some((i) => i.id === event.record.id)
        if (exists) return current.map((i) => (i.id === event.record.id ? event.record : i))
        if (event.action === 'create') return [event.record, ...current]
        return current
      })
      void refreshCounts()
    },
    Boolean(user?.id),
  )

  const handleOpen = async (item: NotificationRecord) => {
    if (!item.read) {
      setItems((current) => current.map((i) => (i.id === item.id ? { ...i, read: true } : i)))
      setUnreadCount((c) => Math.max(0, c - 1))
      try {
        await markNotificationRead(item.id)
      } catch {
        /* mantém otimista */
      }
    }
    const target = resolveTarget(item)
    if (!target) return
    if (/^https?:\/\//i.test(target)) window.open(target, '_blank', 'noopener')
    else navigate(target)
  }

  const handleMarkAsRead = async (item: NotificationRecord) => {
    if (item.read) return
    const previous = items
    setItems((current) => current.map((i) => (i.id === item.id ? { ...i, read: true } : i)))
    setUnreadCount((c) => Math.max(0, c - 1))
    try {
      await markNotificationRead(item.id)
      toast.success('Notificação marcada como lida.')
    } catch {
      setItems(previous)
      toast.error('Erro ao atualizar notificação.')
    }
  }

  const handleMarkAllAsRead = async () => {
    if (!user?.id) return
    try {
      await markAllNotificationsAsRead(user.id)
      setItems((current) => current.map((i) => ({ ...i, read: true })))
      setUnreadCount(0)
      toast.success('Todas as notificações foram marcadas como lidas!')
    } catch {
      toast.error('Erro ao marcar todas como lidas.')
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await deleteNotification(pendingDelete.id)
      setItems((current) => current.filter((i) => i.id !== pendingDelete.id))
      setTotalCount((t) => Math.max(0, t - 1))
      toast.success('Notificação removida.')
      setPendingDelete(null)
      void refreshCounts()
    } catch {
      toast.error('Erro ao excluir notificação.')
    } finally {
      setDeleting(false)
    }
  }

  const filtered = useMemo(() => {
    if (filter === 'nao_lidas') return items.filter((i) => !i.read)
    if (filter === 'lidas') return items.filter((i) => i.read)
    return items
  }, [items, filter])

  const readCount = Math.max(0, totalCount - unreadCount)

  const filters: { id: CentralFilter; label: string; count: number }[] = [
    { id: 'todas', label: 'Todas', count: totalCount },
    { id: 'nao_lidas', label: 'Não lidas', count: unreadCount },
    { id: 'lidas', label: 'Lidas', count: readCount },
  ]

  return (
    <div className="space-y-4">
      {/* Filtros com contagem */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border border-border/50 bg-muted/40">
        {filters.map((f) => {
          const active = filter === f.id
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={cn(
                'min-h-11 px-3.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5',
                TRANSITION,
                FOCUS_RING,
                active
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/80',
              )}
              aria-pressed={active}
            >
              <span>{f.label}</span>
              <span
                className={cn(
                  'text-[10px] px-1.5 py-0.5 rounded-full font-black',
                  active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground',
                )}
              >
                {f.count}
              </span>
            </button>
          )
        })}

        <div className="ml-auto">
          <Button
            type="button"
            size="sm"
            disabled={unreadCount === 0}
            onClick={() => void handleMarkAllAsRead()}
            className={cn(
              'rounded-xl text-xs font-black h-11 px-4 bg-gradient-to-r from-violet-600 to-pink-600 text-white hover:opacity-95',
              'disabled:opacity-40 disabled:pointer-events-none',
            )}
          >
            <CheckCheck className="h-4 w-4 mr-1.5" />
            Marcar todas como lidas
          </Button>
        </div>
      </div>

      {/* Lista */}
      {loading ? (
        <SkeletonCardRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-5 w-5" />}
          title={filter === 'todas' ? 'Nenhuma notificação por aqui' : 'Nada neste filtro'}
          description={
            filter === 'todas'
              ? 'Você está em dia! Novos comentários, aulas, metas e conquistas aparecerão aqui em tempo real.'
              : 'Experimente o filtro "Todas" para ver o histórico completo.'
          }
          action={
            filter !== 'todas' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setFilter('todas')}
                className="rounded-xl text-xs font-black"
              >
                Ver todas as notificações
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => {
            const isUnread = !item.read
            const type = detectNotificationType(item)
            const target = resolveTarget(item)

            return (
              <div
                key={item.id}
                className={cn(
                  CARD_BASE,
                  'overflow-hidden',
                  isUnread
                    ? 'border-violet-300/80 bg-violet-50/50 dark:border-violet-800/70 dark:bg-violet-950/25'
                    : 'hover:border-border',
                )}
              >
                {/* Área clicável: marca como lida e navega quando há destino */}
                <button
                  type="button"
                  onClick={() => void handleOpen(item)}
                  className={cn(
                    'flex w-full items-start gap-3 p-3.5 sm:p-4 text-left',
                    TOUCH_TARGET,
                    FOCUS_RING,
                    'cursor-pointer',
                  )}
                >
                  <span
                    className={cn(
                      'h-9 w-9 rounded-xl grid place-items-center shrink-0 mt-0.5',
                      isUnread
                        ? 'bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 ring-2 ring-violet-400/30'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    {typeIcon(type)}
                  </span>

                  <span className="flex-1 min-w-0 space-y-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className={cn(
                          'text-sm truncate max-w-full',
                          isUnread ? 'font-black text-foreground' : 'font-bold text-foreground/75',
                        )}
                      >
                        {item.title}
                      </span>
                      {isUnread && (
                        <span className="inline-flex items-center rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-black text-white">
                          Nova
                        </span>
                      )}
                    </span>
                    {item.body && (
                      <span className="block text-xs text-muted-foreground leading-relaxed break-words line-clamp-2">
                        {item.body.replace(/\s*\[origem:[^\]]+\]/, '')}
                      </span>
                    )}
                    <span className="flex items-center gap-2 text-[10px] font-semibold text-muted-foreground/80">
                      {isUnread && (
                        <span className="h-2 w-2 rounded-full bg-violet-500 shrink-0" aria-hidden />
                      )}
                      <span>{formatRelativeTime(item.created)}</span>
                      <span className="capitalize">· {type}</span>
                    </span>
                  </span>

                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60 mt-2.5" />
                </button>

                {/* Ações individuais — alvos de toque grandes */}
                <div className="flex items-center gap-1 border-t border-border/50 px-2 py-1.5">
                  {target && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleOpen(item)}
                      className="h-9 px-3 text-xs font-bold text-violet-700 hover:bg-violet-100/70 dark:text-violet-300 dark:hover:bg-violet-950/50 rounded-xl"
                    >
                      <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                      Acessar
                    </Button>
                  )}
                  {isUnread && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleMarkAsRead(item)}
                      className="h-9 px-3 text-xs font-bold text-foreground/80 hover:bg-muted rounded-xl"
                    >
                      <Check className="h-3.5 w-3.5 mr-1.5" />
                      Marcar como lida
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPendingDelete(item)}
                    className="h-9 w-9 p-0 ml-auto text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl"
                    aria-label="Excluir notificação"
                    title="Excluir notificação"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}

          {/* Carregar mais (paginação por lotes) */}
          {page < totalPages && (
            <div className="pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={loadingMore}
                onClick={() => void loadMore()}
                className="w-full h-12 rounded-2xl text-sm font-black border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/40"
              >
                {loadingMore
                  ? 'Carregando…'
                  : `Carregar mais (${totalCount - items.length} restantes)`}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Confirmação de exclusão */}
      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent className="max-w-sm rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir notificação?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `"${pendingDelete.title}" será removida permanentemente da sua lista.`
                : 'A notificação será removida permanentemente.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl" disabled={deleting}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-xl bg-rose-600 text-white hover:bg-rose-700"
              disabled={deleting}
              onClick={(e) => {
                e.preventDefault()
                void confirmDelete()
              }}
            >
              {deleting ? 'Excluindo…' : 'Excluir'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
