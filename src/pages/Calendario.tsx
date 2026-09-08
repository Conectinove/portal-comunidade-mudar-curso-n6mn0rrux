import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Flame,
  GraduationCap,
  Share2,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { EmptyState, LoadingState, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { buildGoogleCalendarUrl, downloadIcsFile, generateIcsContent } from '@/lib/calendarExport'
import { cn } from '@/lib/utils'
import { listUnifiedCalendarItems, toggleAttendance } from '@/services/community'
import type { CalendarUnifiedItem } from '@/types/community'

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
]

const WEEKDAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export default function Calendario() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [items, setItems] = useState<CalendarUnifiedItem[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState(() => new Date())
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => {
    const today = new Date()
    return today.toISOString().slice(0, 10)
  })
  const [countdownText, setCountdownText] = useState('')
  const [busyActionId, setBusyActionId] = useState<string | null>(null)

  const loadItems = async () => {
    try {
      const data = await listUnifiedCalendarItems()
      setItems(data)
    } catch {
      toast.error('Não foi possível carregar os compromissos do calendário.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadItems()
  }, [])

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1))
  }

  const handleToday = () => {
    const now = new Date()
    setCurrentDate(now)
    setSelectedDayKey(now.toISOString().slice(0, 10))
  }

  // Mapeamento de itens por chave de data (YYYY-MM-DD)
  const itemsByDay = useMemo(() => {
    const map = new Map<string, CalendarUnifiedItem[]>()
    for (const item of items) {
      const dayKey = item.date.slice(0, 10)
      const list = map.get(dayKey) || []
      list.push(item)
      map.set(dayKey, list)
    }
    return map
  }, [items])

  // Próximos 7 dias a partir de agora
  const next7DaysItems = useMemo(() => {
    const now = new Date()
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
    return items
      .filter((item) => {
        const itemDate = new Date(item.date)
        return itemDate >= now && itemDate <= in7Days
      })
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }, [items])

  // Próximo compromisso mais próximo
  const closestUpcomingItem = useMemo(() => {
    const now = new Date().getTime()
    const upcoming = items
      .filter((item) => new Date(item.date).getTime() >= now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    return upcoming[0] || null
  }, [items])

  // Contagem regressiva para o item mais próximo
  useEffect(() => {
    if (!closestUpcomingItem) {
      setCountdownText('')
      return
    }

    const updateTimer = () => {
      const targetTime = new Date(closestUpcomingItem.date).getTime()
      const now = Date.now()
      const diff = targetTime - now
      if (diff <= 0) {
        setCountdownText('Acontecendo agora ou encerrado!')
        return
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24)
      const minutes = Math.floor((diff / (1000 * 60)) % 60)
      const seconds = Math.floor((diff / 1000) % 60)

      if (days > 0) {
        setCountdownText(`${days}d ${hours}h ${minutes}m ${seconds}s`)
      } else {
        setCountdownText(`${hours}h ${minutes}m ${seconds}s`)
      }
    }

    updateTimer()
    const timer = setInterval(updateTimer, 1000)
    return () => clearInterval(timer)
  }, [closestUpcomingItem])

  // Matriz de dias do mês para renderização
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay()
    const totalDaysInMonth = new Date(year, month + 1, 0).getDate()
    const totalDaysPrevMonth = new Date(year, month, 0).getDate()

    const days: {
      dayNumber: number
      isCurrentMonth: boolean
      dateKey: string
      items: CalendarUnifiedItem[]
      isToday: boolean
      isSelected: boolean
    }[] = []

    const todayKey = new Date().toISOString().slice(0, 10)

    // Dias do mês anterior
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const dayNum = totalDaysPrevMonth - i
      const prevMonth = month === 0 ? 11 : month - 1
      const prevYear = month === 0 ? year - 1 : year
      const dateKey = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
      days.push({
        dayNumber: dayNum,
        isCurrentMonth: false,
        dateKey,
        items: itemsByDay.get(dateKey) || [],
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDayKey,
      })
    }

    // Dias do mês atual
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      days.push({
        dayNumber: d,
        isCurrentMonth: true,
        dateKey,
        items: itemsByDay.get(dateKey) || [],
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDayKey,
      })
    }

    // Dias do próximo mês para completar semanas
    const remaining = (7 - (days.length % 7)) % 7
    for (let next = 1; next <= remaining; next++) {
      const nextMonth = month === 11 ? 0 : month + 1
      const nextYear = month === 11 ? year + 1 : year
      const dateKey = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(next).padStart(2, '0')}`
      days.push({
        dayNumber: next,
        isCurrentMonth: false,
        dateKey,
        items: itemsByDay.get(dateKey) || [],
        isToday: dateKey === todayKey,
        isSelected: dateKey === selectedDayKey,
      })
    }

    return days
  }, [year, month, itemsByDay, selectedDayKey])

  // Itens do mês visível para exportação (.ics)
  const visibleMonthItems = useMemo(() => {
    return items.filter((item) => {
      const itemDate = new Date(item.date)
      if (isNaN(itemDate.getTime())) return false
      return itemDate.getFullYear() === year && itemDate.getMonth() === month
    })
  }, [items, year, month])

  const handleExportMonthIcs = () => {
    if (visibleMonthItems.length === 0) {
      toast.info(`Nenhum evento agendado para ${MONTH_NAMES[month]} de ${year} para exportar.`)
      return
    }

    const monthSlug = MONTH_NAMES[month].toLowerCase()
    const filename = `mudarcurso-agenda-${monthSlug}-${year}.ics`
    const icsContent = generateIcsContent(
      visibleMonthItems,
      `Agenda Comunidade MudarCurso - ${MONTH_NAMES[month]} ${year}`,
    )

    downloadIcsFile(filename, icsContent)
    toast.success(
      `Arquivo .ics gerado com sucesso! (${visibleMonthItems.length} eventos de ${MONTH_NAMES[month]})`,
    )
  }

  const handleExportSingleItemIcs = (item: CalendarUnifiedItem) => {
    const slug = item.title
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .slice(0, 25)
    const filename = `evento-${slug}.ics`
    const icsContent = generateIcsContent([item], item.title)
    downloadIcsFile(filename, icsContent)
    toast.success('Evento exportado em .ics!')
  }

  const selectedDayItems = useMemo(() => {
    return itemsByDay.get(selectedDayKey) || []
  }, [itemsByDay, selectedDayKey])

  const selectedDayFormatted = useMemo(() => {
    if (!selectedDayKey) return ''
    const [y, m, d] = selectedDayKey.split('-')
    const dateObj = new Date(Number(y), Number(m) - 1, Number(d))
    return dateObj.toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }, [selectedDayKey])

  const handleAction = async (item: CalendarUnifiedItem) => {
    if (item.type === 'event') {
      const eventId = item.id.replace('event-', '')
      setBusyActionId(item.id)
      try {
        const res = await toggleAttendance(eventId)
        setItems((prev) =>
          prev.map((i) => {
            if (i.id === item.id) {
              return {
                ...i,
                isConfirmed: res.attending,
                highlight: res.attending,
                actionLabel: res.attending ? 'Presença Confirmada' : 'Confirmar Presença',
              }
            }
            return i
          }),
        )
        toast.success(
          res.attending
            ? 'Presença confirmada! Notificação ativada.'
            : 'Participação cancelada no evento.',
        )
      } catch {
        toast.error('Erro ao atualizar presença.')
      } finally {
        setBusyActionId(null)
      }
    } else {
      navigate(item.targetUrl)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        eyebrow="PLANNER 360 · AGENDA UNIFICADA"
        title="Calendário de Eventos, Desafios & Prazos"
        description="Sua visão 360° com encontros ao vivo, janelas de Desafio Semanal de XP e metas mensais sincronizadas em uma só linha do tempo."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportMonthIcs}
              className="rounded-full text-xs font-black border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5"
              title="Baixar arquivo .ics com todos os eventos do mês visível"
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Exportar .ics ({MONTH_NAMES[month]})
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleToday}
              className="rounded-full text-xs font-black"
            >
              Ir para Hoje
            </Button>
            <span className="soft-badge">
              <CalendarCheck className="mr-1 h-3.5 w-3.5 text-violet-600" />
              {items.length} marcos
            </span>
          </div>
        }
      />

      {/* Card Destaque: Próximo Evento / Contagem Regressiva */}
      {closestUpcomingItem && (
        <Surface className="overflow-hidden p-5 sm:p-6 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white shadow-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider">
                  ⏱ Próximo Marco no Planner 360
                </span>
                <span className="rounded-full bg-pink-500 px-2.5 py-0.5 text-[10px] font-black">
                  {closestUpcomingItem.badgeText}
                </span>
              </div>
              <h3 className="text-xl font-black">{closestUpcomingItem.title}</h3>
              <p className="text-xs text-white/90 max-w-xl leading-relaxed">
                {closestUpcomingItem.description ||
                  'Fique atento ao prazo e garanta seus pontos e presença na comunidade.'}
              </p>
            </div>

            <div className="flex flex-col items-start md:items-end gap-2.5 shrink-0">
              <div className="rounded-2xl bg-black/20 p-3 backdrop-blur-xs text-center border border-white/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/80 block">
                  Contagem Regressiva
                </span>
                <strong className="text-lg sm:text-xl font-black tracking-tight text-white font-mono">
                  {countdownText || 'Carregando…'}
                </strong>
              </div>

              <Button
                size="sm"
                onClick={() => handleAction(closestUpcomingItem)}
                className="rounded-full bg-white text-xs font-black text-violet-700 hover:bg-white/90 shadow-sm"
              >
                {closestUpcomingItem.actionLabel}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </Surface>
      )}

      {/* Grid Principal: Calendário do Mês + Detalhes do Dia */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Coluna 1 & 2: Calendário Visual */}
        <Surface className="lg:col-span-2 p-5 sm:p-6 space-y-4">
          {/* Navegação de Mês */}
          <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-sm">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-black text-foreground">
                  {MONTH_NAMES[month]} {year}
                </h3>
                <p className="text-xs text-muted-foreground font-semibold">
                  Clique em qualquer data para abrir os compromissos
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={handlePrevMonth}
                className="h-8 w-8 rounded-full"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={handleNextMonth}
                className="h-8 w-8 rounded-full"
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Legenda rápida de cores */}
          <div className="flex items-center gap-3 text-[11px] font-bold text-muted-foreground flex-wrap pt-1">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
              Evento ao vivo (Você confirmado)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Desafio Semanal (XP Extra)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
              Prazos de Metas Planner 360
            </span>
          </div>

          {/* Cabeçalho dos dias da semana */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-black text-muted-foreground">
            {WEEKDAY_NAMES.map((name) => (
              <div key={name} className="py-1">
                {name}
              </div>
            ))}
          </div>

          {/* Grid de Dias */}
          {loading ? (
            <div className="py-20 text-center text-xs text-muted-foreground">
              Carregando calendário unificado…
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarDays.map((d, index) => {
                const hasEvents = d.items.some((i) => i.type === 'event')
                const hasChallenges = d.items.some((i) => i.type === 'challenge')
                const hasGoals = d.items.some((i) => i.type === 'goal')
                const confirmedEvent = d.items.some((i) => i.type === 'event' && i.isConfirmed)

                return (
                  <button
                    key={`${d.dateKey}-${index}`}
                    onClick={() => setSelectedDayKey(d.dateKey)}
                    className={cn(
                      'relative flex min-h-[64px] sm:min-h-[76px] flex-col justify-between rounded-2xl p-1.5 sm:p-2 text-left transition border',
                      d.isSelected
                        ? 'border-violet-600 bg-violet-100/70 dark:bg-violet-950/60 shadow-xs'
                        : d.isToday
                          ? 'border-pink-300 bg-pink-50/50 dark:border-pink-900/40 dark:bg-pink-950/20'
                          : d.isCurrentMonth
                            ? 'border-violet-100 bg-white hover:bg-violet-50/50 dark:border-white/5 dark:bg-card dark:hover:bg-white/5'
                            : 'border-transparent bg-muted/20 text-muted-foreground/40 opacity-50',
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={cn(
                          'text-xs font-black',
                          d.isToday &&
                            'grid h-5 w-5 place-items-center rounded-full bg-pink-500 text-white',
                          d.isSelected && !d.isToday && 'text-violet-700 dark:text-violet-300',
                        )}
                      >
                        {d.dayNumber}
                      </span>
                      {confirmedEvent && (
                        <span className="text-[10px]" title="Presença confirmada!">
                          ⭐
                        </span>
                      )}
                    </div>

                    {/* Marcadores / badges coloridos */}
                    <div className="flex flex-col gap-1 w-full mt-1">
                      {d.items.slice(0, 2).map((item) => {
                        let dotColor = 'bg-violet-500 text-white'
                        if (item.type === 'challenge') dotColor = 'bg-amber-500 text-white'
                        if (item.type === 'goal')
                          dotColor = item.isCompleted
                            ? 'bg-emerald-500 text-white'
                            : 'bg-sky-500 text-white'

                        return (
                          <span
                            key={item.id}
                            className={cn(
                              'truncate rounded-md px-1 py-0.2 text-[9px] font-black',
                              dotColor,
                            )}
                            title={item.title}
                          >
                            {item.title}
                          </span>
                        )
                      })}
                      {d.items.length > 2 && (
                        <span className="text-[9px] font-black text-violet-600 dark:text-violet-400 pl-0.5">
                          +{d.items.length - 2} mais
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </Surface>

        {/* Coluna 3: Detalhes do Dia Selecionado */}
        <div className="space-y-4">
          <Surface className="p-5 space-y-4">
            <div className="border-b border-violet-100 pb-3 dark:border-white/10">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Dia Selecionado
              </span>
              <h3 className="text-base font-black text-foreground capitalize mt-0.5">
                {selectedDayFormatted}
              </h3>
            </div>

            {selectedDayItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                <CalendarCheck className="mx-auto h-8 w-8 text-muted-foreground/50" />
                <p className="font-bold">Nenhum compromisso agendado para esta data.</p>
                <p className="text-[11px]">
                  Aproveite para adiantar videoaulas na Sala de Aula ou resolver questões do
                  Simulado.
                </p>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="rounded-full text-xs font-bold mt-2"
                >
                  <Link to="/comunidade/sala-de-aula">Ir para Sala de Aula</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayItems.map((item) => (
                  <div
                    key={item.id}
                    className={cn(
                      'rounded-2xl border p-3.5 space-y-2 transition',
                      item.highlight
                        ? 'border-violet-300 bg-violet-50/50 dark:border-violet-800 dark:bg-violet-950/20'
                        : 'border-violet-100 bg-white dark:border-white/10 dark:bg-card',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-[10px] font-black uppercase',
                          item.type === 'event' &&
                            'bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-200',
                          item.type === 'challenge' &&
                            'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
                          item.type === 'goal' &&
                            'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200',
                        )}
                      >
                        {item.badgeText}
                      </span>
                      {item.isConfirmed && (
                        <span className="flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmado
                        </span>
                      )}
                    </div>

                    <h4 className="text-xs font-black text-foreground">{item.title}</h4>

                    {item.description && (
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    <div className="pt-2 border-t border-violet-100/60 dark:border-white/10 flex flex-wrap items-center justify-between gap-1.5">
                      {/* Ações de sincronização de calendário */}
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          asChild
                          className="h-7 px-2 rounded-xl text-[11px] font-bold text-violet-700 hover:bg-violet-100/60 dark:text-violet-300 dark:hover:bg-white/5"
                          title="Adicionar evento diretamente no seu Google Calendar"
                        >
                          <a href={buildGoogleCalendarUrl(item)} target="_blank" rel="noreferrer">
                            <ExternalLink className="mr-1 h-3 w-3" />
                            Google Calendar
                          </a>
                        </Button>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleExportSingleItemIcs(item)}
                          className="h-7 px-2 rounded-xl text-[11px] font-bold text-muted-foreground hover:text-foreground"
                          title="Baixar arquivo .ics individual"
                        >
                          <Download className="mr-1 h-3 w-3" />
                          .ics
                        </Button>
                      </div>

                      <Button
                        size="sm"
                        disabled={busyActionId === item.id}
                        onClick={() => handleAction(item)}
                        className={cn(
                          'rounded-full text-xs font-black h-8 shadow-2xs',
                          item.isConfirmed
                            ? 'bg-secondary text-secondary-foreground'
                            : 'gradient-button',
                        )}
                      >
                        {item.actionLabel}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Surface>

          {/* Seção Próximos 7 Dias */}
          <Surface className="p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-violet-100 pb-2.5 dark:border-white/10">
              <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-pink-500" />
                Próximos 7 Dias ({next7DaysItems.length})
              </h4>
              <span className="text-[11px] font-bold text-muted-foreground">Em breve</span>
            </div>

            {next7DaysItems.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Nenhum evento ou meta vencendo nos próximos 7 dias.
              </p>
            ) : (
              <div className="space-y-2">
                {next7DaysItems.map((item) => {
                  const parts = new Date(item.date)
                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedDayKey(item.date.slice(0, 10))}
                      className="flex items-center justify-between gap-2 rounded-xl p-2 hover:bg-violet-50 transition cursor-pointer dark:hover:bg-white/5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 font-black text-violet-700 text-xs dark:bg-white/10 dark:text-violet-300">
                          {parts.getDate()}
                        </span>
                        <div className="min-w-0">
                          <strong className="block text-xs font-black text-foreground truncate">
                            {item.title}
                          </strong>
                          <span className="text-[10px] text-muted-foreground font-bold">
                            {item.badgeText}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </div>
                  )
                })}
              </div>
            )}
          </Surface>
        </div>
      </div>
    </div>
  )
}
