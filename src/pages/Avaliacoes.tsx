import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Star,
  Search,
  BookOpen,
  MessageSquareQuote,
  ChevronDown,
  ArrowRight,
  Clock,
  CalendarClock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import {
  PageShell,
  PageHeader,
  PortalCard,
  EmptyState,
  ErrorState,
  SkeletonCardRows,
} from '@/components/design/PortalPrimitives'
import {
  getPublicCourseReviews,
  normalizeText,
  type PublicCourseWithReviews,
} from '@/services/publicCourseReviews'
import { instructorSlug } from '@/services/publicInstructorProfile'

type SortMode = 'rating' | 'count' | 'recent' | 'oldest'
type RatingFilter = 'all' | '4.5' | '4' | '3'
const RATING_FILTERS: { id: RatingFilter; label: string; min: number }[] = [
  { id: 'all', label: 'Todas', min: 0 },
  { id: '4.5', label: '5★ / 4,5+', min: 4.5 },
  { id: '4', label: '4+', min: 4 },
  { id: '3', label: '3+', min: 3 },
]

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          className={cn(
            size,
            s <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground/40',
          )}
        />
      ))}
    </span>
  )
}

/**
 * Página pública /avaliacoes — abre sem login.
 * Lista cursos publicados com nota média em estrelas e número de avaliações
 * existentes na coleção real `course_reviews` (a moderação em vigor é exclusão —
 * toda avaliação que existe já passou pela moderação da aba /gestao).
 */
export default function AvaliacoesPage() {
  const [state, setState] = useState<{
    loading: boolean
    error: string | null
    courses: PublicCourseWithReviews[]
  }>({ loading: true, error: null, courses: [] })

  const [sort, setSort] = useState<SortMode>('recent')
  const [query, setQuery] = useState('')
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all')
  const [instructorFilter, setInstructorFilter] = useState<string>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const load = async () => {
    setState({ loading: true, error: null, courses: [] })
    try {
      const { courses } = await getPublicCourseReviews()
      // Foco da página: cursos que têm pelo menos uma avaliação;
      // se nenhum curso tiver, o EmptyState abaixo cobre.
      const withReviews = courses.filter((c) => c.total > 0)
      setState({ loading: false, error: null, courses: withReviews })
    } catch {
      setState({
        loading: false,
        error: 'Falha ao carregar avaliações. Verifique sua conexão e tente novamente.',
        courses: [],
      })
    }
  }

  useEffect(() => {
    let cancelled = false
    load().catch(() => {
      /* tratado dentro de load() */
    })
    return () => {
      cancelled = true
      void cancelled
    }
  }, [])

  const visible = useMemo(() => {
    const q = normalizeText(query.trim())
    const minRating = RATING_FILTERS.find((f) => f.id === ratingFilter)?.min ?? 0
    let base = minRating > 0 ? state.courses.filter((c) => c.average >= minRating) : state.courses
    if (instructorFilter !== 'all') {
      base = base.filter((c) => instructorSlug(c.instructor_name) === instructorFilter)
    }
    const filtered = q ? base.filter((c) => normalizeText(c.title).includes(q)) : base
    const sorted = [...filtered]
    if (sort === 'rating') {
      sorted.sort((a, b) => b.average - a.average || b.total - a.total)
    } else if (sort === 'count') {
      sorted.sort((a, b) => b.total - a.total || b.average - a.average)
    } else if (sort === 'recent' || sort === 'oldest') {
      // Frente 4 — por data: usa a avaliação mais recente/antiga de cada curso.
      const ts = (c: PublicCourseWithReviews) =>
        c.reviews.reduce((acc, r) => {
          const t = new Date(r.created || 0).getTime()
          if (!acc) return t
          return sort === 'recent' ? Math.max(acc, t) : Math.min(acc, t)
        }, 0)
      sorted.sort((a, b) =>
        sort === 'recent' ? ts(b) - ts(a) || b.total - a.total : ts(a) - ts(b) || b.total - a.total,
      )
    }
    return sorted
  }, [state.courses, query, sort, ratingFilter, instructorFilter])

  // Instrutores reais dos cursos avaliados (derivado dos dados, sem lista manual)
  const instructors = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of state.courses) {
      const name = (c.instructor_name || '').trim()
      if (!name) continue
      const slug = instructorSlug(name)
      if (slug && !map.has(slug)) map.set(slug, name)
    }
    return [...map.entries()]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [state.courses])

  const expanded = expandedId ? visible.find((c) => c.id === expandedId) || null : null
  const { loading, error } = state

  if (loading) {
    return (
      <PageShell className="max-w-3xl">
        <PageHeader
          title="Avaliações dos alunos"
          description="O que os alunos dizem sobre os cursos da Comunidade Mudar Curso."
        />
        <SkeletonCardRows rows={4} />
      </PageShell>
    )
  }

  if (error) {
    return (
      <PageShell className="max-w-3xl">
        <PageHeader
          title="Avaliações dos alunos"
          description="O que os alunos dizem sobre os cursos da Comunidade Mudar Curso."
        />
        <ErrorState
          title="Não foi possível carregar as avaliações"
          description="Verifique sua conexão e tente novamente."
          onRetry={() => void load()}
        />
      </PageShell>
    )
  }

  return (
    <PageShell className="max-w-3xl">
      <PageHeader
        title="Avaliações dos alunos"
        description="O que os alunos dizem sobre os cursos da Comunidade Mudar Curso."
      />

      {/* Busca e ordenação */}
      <PortalCard className="mb-4 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar curso pelo nome…"
              aria-label="Buscar curso pelo nome"
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Ordenar avaliações">
            <Button
              type="button"
              variant={sort === 'rating' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSort('rating')}
              aria-pressed={sort === 'rating'}
            >
              <Star className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Maior nota
            </Button>
            <Button
              type="button"
              variant={sort === 'count' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSort('count')}
              aria-pressed={sort === 'count'}
            >
              <MessageSquareQuote className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Mais avaliados
            </Button>
            {/* Frente 4 — ordenação por data de criação das avaliações */}
            <Button
              type="button"
              variant={sort === 'recent' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSort('recent')}
              aria-pressed={sort === 'recent'}
            >
              <Clock className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Mais recentes
            </Button>
            <Button
              type="button"
              variant={sort === 'oldest' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSort('oldest')}
              aria-pressed={sort === 'oldest'}
            >
              <CalendarClock className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Mais antigas
            </Button>
          </div>
        </div>
        {/* Frente 1 — filtro por nota média do curso */}
        <div
          className="mt-3 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtrar por nota"
        >
          <span className="text-xs font-semibold text-muted-foreground">Nota:</span>
          {RATING_FILTERS.map((f) => (
            <Button
              key={f.id}
              type="button"
              variant={ratingFilter === f.id ? 'default' : 'outline'}
              size="sm"
              className="h-7 rounded-full px-3 text-[11px]"
              onClick={() => setRatingFilter(f.id)}
              aria-pressed={ratingFilter === f.id}
            >
              <Star
                className={cn('mr-1 h-3 w-3', ratingFilter === f.id && 'fill-current')}
                aria-hidden="true"
              />
              {f.label}
            </Button>
          ))}
        </div>
        {/* Frente 3 — filtro por instrutor (derivado dos cursos avaliados) */}
        {instructors.length > 0 && (
          <div
            className="mt-3 flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filtrar por instrutor"
          >
            <span className="text-xs font-semibold text-muted-foreground">Instrutor:</span>
            <Button
              type="button"
              variant={instructorFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              className="h-7 rounded-full px-3 text-[11px]"
              onClick={() => setInstructorFilter('all')}
              aria-pressed={instructorFilter === 'all'}
            >
              Todos
            </Button>
            {instructors.map((i) => (
              <Button
                key={i.slug}
                type="button"
                variant={instructorFilter === i.slug ? 'default' : 'outline'}
                size="sm"
                className="h-7 rounded-full px-3 text-[11px]"
                onClick={() => setInstructorFilter(i.slug)}
                aria-pressed={instructorFilter === i.slug}
              >
                {i.name}
              </Button>
            ))}
          </div>
        )}
      </PortalCard>

      {visible.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title={
            query.trim() || ratingFilter !== 'all' || instructorFilter !== 'all'
              ? 'Nenhum curso com esse filtro'
              : 'Ainda não há avaliações aprovadas'
          }
          description={
            query.trim() || ratingFilter !== 'all' || instructorFilter !== 'all'
              ? 'Tente uma nota mínima menor, outro instrutor ou limpe a busca para ver todos os cursos avaliados.'
              : 'Assim que as primeiras avaliações forem enviadas pelos alunos, elas aparecem aqui.'
          }
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/planos-e-cursos">Ver cursos</Link>
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((c) => {
            const isOpen = expandedId === c.id
            return (
              <PortalCard key={c.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : c.id)}
                  aria-expanded={isOpen}
                  aria-controls={'avaliacoes-curso-' + c.id}
                  className="flex w-full items-center gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {c.cover ? (
                    <img
                      src={c.cover}
                      alt=""
                      className="h-14 w-20 shrink-0 rounded-lg object-cover"
                      width={80}
                      height={56}
                    />
                  ) : (
                    <div className="grid h-14 w-20 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/5">
                      <BookOpen className="h-5 w-5 text-primary/70" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{c.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {c.instructor_name && (
                        <Link
                          to={`/comunidade/instrutor/${instructorSlug(c.instructor_name)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] font-semibold text-primary hover:underline"
                        >
                          {c.instructor_name}
                        </Link>
                      )}
                      <Stars value={c.average} />
                      <span className="text-xs font-semibold">
                        {c.average > 0 ? c.average.toFixed(1).replace('.', ',') : '—'}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {c.total} {c.total === 1 ? 'avaliação' : 'avaliações'}
                      </Badge>
                    </div>
                  </div>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 shrink-0 text-muted-foreground transition-transform',
                      isOpen && 'rotate-180',
                    )}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div id={'avaliacoes-curso-' + c.id} className="border-t px-4 pb-4 pt-3">
                    {c.reviews.length === 0 ? (
                      <EmptyState
                        icon={<MessageSquareQuote className="h-5 w-5" />}
                        title="Sem avaliações"
                        description="Este curso ainda não recebeu avaliações."
                        className="py-6"
                      />
                    ) : (
                      <div className="space-y-2">
                        {c.reviews.map((r) => {
                          const name = r.user_name || 'Aluno'
                          const initials = name
                            .split(' ')
                            .slice(0, 2)
                            .map((p) => p[0])
                            .join('')
                            .toUpperCase()
                          return (
                            <div key={r.id} className="rounded-xl border bg-card/60 p-3">
                              <div className="flex items-center gap-3">
                                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                                  {initials}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm font-semibold">{name}</p>
                                  <Stars value={r.rating} size="h-3 w-3" />
                                </div>
                                <span className="shrink-0 text-[10px] text-muted-foreground">
                                  {new Date(r.created).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                              {r.comment && (
                                <p className="mt-2 whitespace-pre-line text-sm text-muted-foreground">
                                  {r.comment}
                                </p>
                              )}
                              {r.instructor_reply && (
                                <div className="mt-2 rounded-lg border-l-2 border-primary/40 bg-primary/5 px-3 py-2">
                                  <span className="text-[10px] font-black uppercase tracking-wide text-primary">
                                    Resposta do instrutor
                                  </span>
                                  <p className="mt-0.5 whitespace-pre-line text-xs text-foreground/80">
                                    {r.instructor_reply}
                                  </p>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                    <div className="mt-3 text-right">
                      <Link
                        to={`/curso/${c.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                      >
                        Ver curso
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )}
              </PortalCard>
            )
          })}
        </div>
      )}

      {/* Expandido filtrado fora da lista atual — mantém o painel acessível */}
      {expandedId && !expanded && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          O curso selecionado está fora do filtro atual — limpe a busca ou os filtros para vê-lo
          novamente.
        </p>
      )}
    </PageShell>
  )
}
