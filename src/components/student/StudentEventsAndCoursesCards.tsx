// src/components/student/StudentEventsAndCoursesCards.tsx
// Cards "Próximos eventos" e "Cursos oficiais em destaque" da Sala do Aluno.
// Dados 100% reais do banco via labPortalIntegration (events/community_events/courses).
// Estados: loading (skeleton), erro silencioso (fallback = estado vazio) e vazio (EmptyState).

import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, CalendarDays } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import type { PortalOfficialCourse, PortalUpcomingEvent } from '@/services/labPortalIntegration'

const CARD_CLS =
  'rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between'

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  weekday: 'short',
  day: '2-digit',
  month: 'short',
})
const timeFormatter = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const priceFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

/** Formata data do PocketBase ("2026-05-01 10:00:00.000Z") em pt-BR; '' se inválida. */
function formatEventDateBr(iso: string): { day: string; time: string } {
  const raw = String(iso || '').trim()
  if (!raw) return { day: '', time: '' }
  const d = new Date(raw.includes('T') ? raw : raw.replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return { day: '', time: '' }
  return {
    day: dateFormatter.format(d).replace('.', ''),
    time: timeFormatter.format(d),
  }
}

/* ------------------------------------------------------------------ */
/* Card: Próximos eventos                                              */
/* ------------------------------------------------------------------ */

export function StudentUpcomingEventsCard({
  events,
  onOpenAgenda,
}: {
  events: PortalUpcomingEvent[] | null
  onOpenAgenda?: () => void
}) {
  const visible = useMemo(() => (events || []).slice(0, 4), [events])

  return (
    <div className={CARD_CLS}>
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <CalendarDays className="h-4 w-4 text-violet-600" aria-hidden="true" />
            Próximos eventos
          </div>
          {events && events.length > 0 && (
            <Badge className="bg-violet-600 text-white font-bold text-xs">
              {events.length} agendado(s)
            </Badge>
          )}
        </div>

        {!events ? (
          <div className="mt-4">
            <SkeletonCardRows rows={2} />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={<CalendarDays className="h-5 w-5 text-violet-600" aria-hidden="true" />}
              title="Nenhum evento programado por aqui"
              description="Aulas ao vivo, encontros da comunidade e eventos aparecem aqui quando forem publicados."
              className="border-dashed bg-violet-50/50 px-4 py-5 dark:border-zinc-700 dark:bg-zinc-900/50"
              action={
                onOpenAgenda ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={onOpenAgenda}
                    className="h-11 sm:h-9 border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black"
                  >
                    Abrir minha agenda
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {visible.map((ev) => {
              const { day, time } = formatEventDateBr(ev.date)
              return (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-violet-100 bg-violet-50/40 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/60"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                      {ev.title}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      <span className="capitalize">{day}</span>
                      {time && (
                        <>
                          <span aria-hidden="true">•</span>
                          <span>{time}</span>
                        </>
                      )}
                      {ev.attendeeCount > 0 && (
                        <>
                          <span aria-hidden="true">•</span>
                          <span>
                            {ev.attendeeCount} confirmado(s)
                            {ev.isAttending ? ' (você vai)' : ''}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="shrink-0 border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-[10px] font-black"
                  >
                    {ev.type}
                  </Badge>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {events && events.length > 0 && onOpenAgenda && (
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenAgenda}
          className="mt-5 w-full border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 text-xs font-black h-11 sm:h-9"
        >
          Ver na minha agenda
        </Button>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Card: Cursos oficiais em destaque                                   */
/* ------------------------------------------------------------------ */

export function StudentOfficialCoursesCard({
  courses,
}: {
  courses: PortalOfficialCourse[] | null
}) {
  const visible = useMemo(() => (courses || []).slice(0, 4), [courses])

  return (
    <div className={CARD_CLS}>
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-700 dark:text-zinc-300">
            <BookOpen className="h-4 w-4 text-violet-600" aria-hidden="true" />
            Cursos oficiais em destaque
          </div>
          {courses && courses.length > 0 && (
            <Badge className="bg-violet-600 text-white font-bold text-xs">
              {courses.length} publicado(s)
            </Badge>
          )}
        </div>

        {!courses ? (
          <div className="mt-4">
            <SkeletonCardRows rows={2} />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={<BookOpen className="h-5 w-5 text-violet-600" aria-hidden="true" />}
              title="Nenhum curso publicado no momento"
              description="Assim que novos cursos oficiais forem publicados, eles aparecem aqui."
              className="border-dashed bg-violet-50/50 px-4 py-5 dark:border-zinc-700 dark:bg-zinc-900/50"
            />
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {visible.map((course) => (
              <li key={course.id}>
                <Link
                  to={course.slug ? `/cursos/${course.slug}` : '/catalogo'}
                  className="flex min-h-[44px] items-center justify-between gap-3 rounded-lg border border-violet-100 bg-violet-50/40 px-3 py-2.5 transition hover:border-violet-300 hover:bg-violet-50 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-extrabold text-zinc-800 dark:text-zinc-200">
                      {course.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {[course.category, course.level].filter(Boolean).join(' • ') ||
                        'Curso oficial do portal'}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    {course.price > 0 && (
                      <span className="text-[11px] font-black text-violet-700 dark:text-violet-300">
                        {priceFormatter.format(course.price)}
                      </span>
                    )}
                    <ArrowRight
                      className="h-3.5 w-3.5 text-violet-500 dark:text-violet-400"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {courses && courses.length > 0 && (
        <Link
          to="/catalogo"
          className="mt-5 flex min-h-[44px] w-full items-center justify-center gap-1 rounded-xl border border-violet-300 text-xs font-black text-violet-700 transition hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Ver catálogo completo
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  )
}
