import { useEffect, useMemo, useState } from 'react'
import {
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  LoaderCircle,
  MapPin,
  Users,
  Search,
  Filter,
  Plus,
  Clock,
  Sparkles,
  ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { cn } from '@/lib/utils'
import {
  listCommunityEvents,
  createCommunityEvent,
  toggleEventAttendance,
  CommunityEventRecord,
  CommunityEventStatus,
} from '@/services/communityEventsService'
import { getCommunityPermissions } from '@/services/communityPermissionsService'

const STATUS_MAP: Record<CommunityEventStatus, { label: string; className: string }> = {
  upcoming: {
    label: 'Próximo',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  },
  ongoing: {
    label: 'Em andamento',
    className:
      'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 animate-pulse',
  },
  done: {
    label: 'Concluído',
    className: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
  },
}

export default function Eventos() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const canManageEvents = perms.isAdminMaster || perms.isProfessor

  const [events, setEvents] = useState<CommunityEventRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState<string | null>(null)
  const [guestAction, setGuestAction] = useState<string | null>(null)

  // Permissão de visibilidade da seção Eventos
  const [hasSectionAccess, setHasSectionAccess] = useState(true)

  // Filtros e busca
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | CommunityEventStatus>('all')

  // Modal de criação
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [newEventDate, setNewEventDate] = useState('')
  const [newLocation, setNewLocation] = useState('')
  const [newCoverUrl, setNewCoverUrl] = useState('')
  const [newMaxAttendees, setNewMaxAttendees] = useState<string>('')

  // Carregar dados e permissão
  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        // Verificar permissão da seção Eventos
        const permConfig = await getCommunityPermissions()
        const userRole = perms.isAdminMaster
          ? 'admin_master'
          : perms.isProfessor
            ? 'professor'
            : 'estudante'
        const allowed = permConfig.sections.eventos[userRole] ?? true
        setHasSectionAccess(allowed)

        if (allowed) {
          const list = await listCommunityEvents()
          setEvents(list)
        }
      } catch (err) {
        console.warn('Erro ao carregar eventos:', err)
        toast.error('Erro ao buscar eventos da comunidade.')
      } finally {
        setLoading(false)
      }
    }
    void loadData()
  }, [user, perms.isAdminMaster, perms.isProfessor])

  // Filtragem
  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      if (statusFilter !== 'all' && ev.status !== statusFilter) return false
      if (search.trim()) {
        const term = search.toLowerCase()
        const matchTitle = ev.title.toLowerCase().includes(term)
        const matchLoc = ev.location?.toLowerCase().includes(term)
        const matchDesc = ev.description?.toLowerCase().includes(term)
        if (!matchTitle && !matchLoc && !matchDesc) return false
      }
      return true
    })
  }, [events, statusFilter, search])

  // Separar em próximos e concluídos
  const { upcomingList, pastList } = useMemo(() => {
    const upcomingList: CommunityEventRecord[] = []
    const pastList: CommunityEventRecord[] = []

    for (const ev of filteredEvents) {
      if (ev.status === 'done' || ev.status === 'cancelled') {
        pastList.push(ev)
      } else {
        upcomingList.push(ev)
      }
    }
    return { upcomingList, pastList }
  }, [filteredEvents])

  // Ação de participar / toggle
  const handleToggleAttendance = async (event: CommunityEventRecord) => {
    if (!user) {
      setGuestAction('confirmar presença neste evento')
      return
    }

    setBusy(event.id)
    try {
      const res = await toggleEventAttendance(event.id, user.id)
      setEvents((current) =>
        current.map((item) =>
          item.id === event.id ? { ...item, attendee_ids: res.attendee_ids } : item,
        ),
      )
      toast.success(
        res.attending ? 'Presença confirmada com sucesso!' : 'Presença cancelada com sucesso.',
      )
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao atualizar presença.')
    } finally {
      setBusy(null)
    }
  }

  // Ação de criar evento
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) {
      toast.error('Informe o título do evento.')
      return
    }

    setCreating(true)
    try {
      const created = await createCommunityEvent({
        title: newTitle.trim(),
        description: newDescription.trim() || undefined,
        event_date: newEventDate ? new Date(newEventDate).toISOString() : undefined,
        location: newLocation.trim() || undefined,
        cover_url: newCoverUrl.trim() || undefined,
        max_attendees: newMaxAttendees ? parseInt(newMaxAttendees, 10) : undefined,
        status: 'upcoming',
      })

      setEvents((prev) => [created, ...prev])
      toast.success('🎉 Evento criado e membros notificados!')
      setCreateModalOpen(false)
      // Limpar formulário
      setNewTitle('')
      setNewDescription('')
      setNewEventDate('')
      setNewLocation('')
      setNewCoverUrl('')
      setNewMaxAttendees('')
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao criar evento.')
    } finally {
      setCreating(false)
    }
  }

  if (!hasSectionAccess) {
    return (
      <div className="space-y-5">
        <StudentProfileHeader redirectPath="/comunidade/eventos" />
        <Surface className="p-12 text-center max-w-lg mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-950 dark:text-amber-400 mb-3">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-black text-foreground">Acesso Restrito</h2>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
            A seção de Eventos foi desativada para o seu perfil pela administração da comunidade.
          </p>
        </Surface>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <StudentProfileHeader redirectPath="/comunidade/eventos" />

      <GuestAuthDialog
        open={Boolean(guestAction)}
        onOpenChange={(open) => !open && setGuestAction(null)}
        feature="evento"
        actionLabel={guestAction ? 'Gostaria de participar?' : undefined}
        customDescription={
          guestAction
            ? `Para ${guestAction}, acumular pontos e receber lembretes ao vivo, você precisa de uma conta gratuita na MudarCurso.`
            : undefined
        }
        redirectPath="/comunidade/eventos"
      />

      <PageHeader
        eyebrow="ENCONTROS E APRENDIZADO"
        title="Eventos da Comunidade"
        description="Participe de lives, workshops, aulões e encontros exclusivos criados para acelerar sua jornada."
        action={
          <div className="flex items-center gap-2">
            <span className="soft-badge">
              <CalendarCheck className="mr-1 h-4 w-4" />
              {upcomingList.length} próximos
            </span>
            {canManageEvents && (
              <Button
                size="sm"
                onClick={() => setCreateModalOpen(true)}
                className="gradient-button rounded-xl text-xs font-black gap-1.5 shadow-md"
              >
                <Plus className="h-4 w-4" />
                Criar Evento
              </Button>
            )}
          </div>
        }
      />

      {/* Barra de Filtro e Busca */}
      <Surface className="p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar evento por título, local ou descrição..."
              className="pl-9 h-10 rounded-xl text-xs"
            />
          </div>

          <div className="flex items-center gap-2">
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="w-[180px] h-10 rounded-xl text-xs font-bold">
                <Filter className="h-3.5 w-3.5 mr-1.5 text-violet-600" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os status</SelectItem>
                <SelectItem value="upcoming">Próximos</SelectItem>
                <SelectItem value="ongoing">Em andamento</SelectItem>
                <SelectItem value="done">Concluídos</SelectItem>
                <SelectItem value="cancelled">Cancelados</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Surface>

      {/* Conteúdo Principal */}
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500 h-8 w-8" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Grid de Cards de Eventos Próximos */}
          {upcomingList.length === 0 && pastList.length === 0 ? (
            <Surface className="p-12 text-center">
              <CalendarDays className="mx-auto h-10 w-10 text-muted-foreground/50 mb-3" />
              <h3 className="text-base font-black">Nenhum evento encontrado</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Não há eventos agendados com os filtros atuais. Fique atento às novidades da
                comunidade!
              </p>
            </Surface>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {upcomingList.map((ev) => {
                const attendees = Array.isArray(ev.attendee_ids) ? ev.attendee_ids : []
                const isAttending = Boolean(user?.id && attendees.includes(user.id))
                const eventDate = ev.event_date ? new Date(ev.event_date) : null
                const statusMeta = STATUS_MAP[ev.status || 'upcoming']

                return (
                  <Surface
                    key={ev.id}
                    className="flex flex-col justify-between overflow-hidden p-0 border border-violet-100 hover:shadow-lg transition-all dark:border-white/10 group"
                  >
                    {/* Capa do Evento */}
                    <div className="relative h-44 w-full bg-gradient-to-tr from-violet-600 to-indigo-600 overflow-hidden">
                      {ev.cover_url ? (
                        <img
                          src={ev.cover_url}
                          alt={ev.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-white/40">
                          <Sparkles className="h-12 w-12" />
                        </div>
                      )}

                      {/* Data Destacada no Canto Superior Esquerdo */}
                      {eventDate && (
                        <div className="absolute top-3 left-3 bg-white/95 dark:bg-card/95 backdrop-blur-md rounded-2xl p-2.5 shadow-md flex flex-col items-center min-w-[54px] text-center">
                          <span className="text-xs font-black uppercase text-violet-600 dark:text-violet-400 leading-none">
                            {eventDate
                              .toLocaleDateString('pt-BR', { month: 'short' })
                              .replace('.', '')}
                          </span>
                          <span className="text-xl font-black text-foreground leading-none mt-1">
                            {String(eventDate.getDate()).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] font-bold text-muted-foreground leading-none mt-1">
                            {eventDate.toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      )}

                      {/* Badge de Status no Canto Superior Direito */}
                      <div className="absolute top-3 right-3">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-black shadow-sm',
                            statusMeta.className,
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                    </div>

                    {/* Conteúdo do Card */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-black text-sm text-foreground line-clamp-2 group-hover:text-violet-600 transition">
                          {ev.title}
                        </h3>

                        {ev.location && (
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground mt-1.5">
                            <MapPin className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                            <span className="truncate">{ev.location}</span>
                          </div>
                        )}

                        {ev.description && (
                          <p className="mt-2 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </div>

                      {/* Rodapé com Participantes e Botão */}
                      <div className="pt-3 border-t border-violet-100/70 dark:border-white/5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                          <Users className="h-3.5 w-3.5 text-violet-500" />
                          <span>
                            {attendees.length}
                            {ev.max_attendees ? ` / ${ev.max_attendees}` : ''} inscritos
                          </span>
                        </div>

                        <Button
                          size="sm"
                          disabled={
                            busy === ev.id || ev.status === 'cancelled' || ev.status === 'done'
                          }
                          onClick={() => void handleToggleAttendance(ev)}
                          className={cn(
                            'rounded-xl text-xs font-black shadow-xs transition',
                            isAttending
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'gradient-button',
                          )}
                        >
                          {busy === ev.id && <LoaderCircle className="mr-1 h-3 w-3 animate-spin" />}
                          {isAttending ? 'Presença Confirmada ✓' : 'Confirmar Presença'}
                        </Button>
                      </div>
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}

          {/* Seção de Eventos Passados / Concluídos */}
          {pastList.length > 0 && (
            <div className="pt-4 space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Eventos Anteriores ({pastList.length})
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 opacity-80">
                {pastList.map((ev) => {
                  const attendees = Array.isArray(ev.attendee_ids) ? ev.attendee_ids : []
                  const statusMeta = STATUS_MAP[ev.status || 'done']

                  return (
                    <Surface key={ev.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {ev.event_date
                            ? new Date(ev.event_date).toLocaleDateString('pt-BR')
                            : 'Data não informada'}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.2 text-[9px] font-black',
                            statusMeta.className,
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-xs text-foreground truncate">
                        {ev.title}
                      </h4>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-violet-100/60 dark:border-white/5">
                        <span className="flex items-center gap-1">
                          <Users className="h-3 w-3" /> {attendees.length} participaram
                        </span>
                        {ev.location && (
                          <span className="truncate max-w-[120px]">{ev.location}</span>
                        )}
                      </div>
                    </Surface>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de Criação de Evento (Professor / Admin Master) */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="dialog-mobile-sheet max-w-lg rounded-3xl">
          <form onSubmit={handleCreateEvent}>
            <DialogHeader>
              <DialogTitle className="font-black text-lg">
                Criar Novo Evento da Comunidade
              </DialogTitle>
              <DialogDescription className="text-xs">
                Preencha os dados do evento. Todos os membros da comunidade receberão uma
                notificação automática no feed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-4">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Título do Evento *</Label>
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ex: Workshop Prático de Redação Nota 1000"
                  className="rounded-xl text-xs h-9"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Data e Hora *</Label>
                  <Input
                    type="datetime-local"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="rounded-xl text-xs h-9"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-bold">Limite de Participantes</Label>
                  <Input
                    type="number"
                    value={newMaxAttendees}
                    onChange={(e) => setNewMaxAttendees(e.target.value)}
                    placeholder="Ilimitado"
                    className="rounded-xl text-xs h-9"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Local / Link da Transmissão</Label>
                <Input
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Ex: Auditório MudarCurso / Google Meet"
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">URL da Imagem de Capa</Label>
                <Input
                  value={newCoverUrl}
                  onChange={(e) => setNewCoverUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Descrição do Evento</Label>
                <Textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Detalhes, cronograma ou tópicos que serão abordados..."
                  className="rounded-xl text-xs resize-none"
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={creating}
                className="gradient-button rounded-xl text-xs font-black shadow-md"
              >
                {creating ? 'Publicando…' : 'Publicar Evento'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
