// Página pública /cursos — catálogo de cursos publicados (acesso sem login).
// Padrão da página /avaliacoes: pb client + PortalPrimitives + CTA /curso/:id (course.id).
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, GraduationCap, Search, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { cn, formatBRL } from '@/lib/utils'
import {
  PageShell,
  PageHeader,
  PortalCard,
  EmptyState,
  ErrorState,
  SkeletonCardRows,
} from '@/components/design/PortalPrimitives'
import pb from '@/lib/pocketbase/client'

interface PublicCourse {
  id: string
  title: string
  slug: string
  description: string
  price: number
  original_price: number
  course_cover: string
  category: string
  course_level: string
  duration_display: string
  instructor_name: string
}

function normalizeText(v: string): string {
  return (v || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

async function fetchPublishedCourses(): Promise<PublicCourse[]> {
  const out: PublicCourse[] = []
  let page = 1
  const perPage = 50
  // Pagina por sort_order até esgotar os cursos publicados
  while (page <= 10) {
    const res = await pb.collection('courses').getList(page, perPage, {
      filter: 'is_published = true',
      sort: 'sort_order,-created',
      fields:
        'id,title,slug,description,price,original_price,course_cover,category,course_level,duration_display,instructor_name',
    })
    for (const it of res.items || []) out.push(it as unknown as PublicCourse)
    if (!res.total_items || res.total_items <= page * perPage) break
    page++
  }
  return out
}

/**
 * Página pública /cursos — abre sem login.
 * Lista todos os cursos com is_published = true, com capa, preço em BRL e
 * CTA apontando para o portal do curso (/curso/:id, pelo id real do registro).
 */
export default function CursosPublicosPage() {
  const [state, setState] = useState<{
    loading: boolean
    error: string | null
    courses: PublicCourse[]
  }>({ loading: true, error: null, courses: [] })

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('all')

  const load = async () => {
    setState({ loading: true, error: null, courses: [] })
    try {
      const courses = await fetchPublishedCourses()
      setState({ loading: false, error: null, courses })
    } catch {
      setState({
        loading: false,
        error: 'Falha ao carregar os cursos. Verifique sua conexão e tente novamente.',
        courses: [],
      })
    }
  }

  useEffect(() => {
    load()
  }, [])

  const categories = useMemo(() => {
    const set = new Set<string>()
    for (const c of state.courses) {
      const cat = (c.category || '').trim()
      if (cat) set.add(cat)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [state.courses])

  const visible = useMemo(() => {
    const q = normalizeText(query.trim())
    let base =
      category !== 'all' ? state.courses.filter((c) => c.category === category) : state.courses
    return q ? base.filter((c) => normalizeText(c.title).includes(q)) : base
  }, [state.courses, query, category])

  return (
    <PageShell>
      <PageHeader
        title="Cursos Publicados"
        description="Conheça todos os cursos disponíveis no Portal Comunidade Mudar Curso e comece a estudar hoje."
        actions={
          <Badge variant="outline" className="gap-1.5">
            <BookOpen className="h-3.5 w-3.5" />
            {state.courses.length} curso(s)
          </Badge>
        }
      />

      {/* Filtros: busca + categoria */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar curso por título…"
            aria-label="Buscar curso por título"
            className="pl-9"
          />
        </div>
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategory('all')}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-bold',
                category === 'all'
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground hover:text-foreground',
              )}
            >
              Todas
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-bold',
                  category === cat
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {state.loading ? (
        <SkeletonCardRows rows={4} />
      ) : state.error ? (
        <ErrorState description={state.error} onRetry={load} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title={state.courses.length === 0 ? 'Nenhum curso publicado ainda' : 'Nada encontrado'}
          description={
            state.courses.length === 0
              ? 'Assim que os instrutores publicarem cursos, eles aparecem aqui.'
              : 'Tente outro termo de busca ou categoria.'
          }
          action={
            state.courses.length > 0 ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery('')
                  setCategory('all')
                }}
              >
                Limpar filtros
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((c) => {
            const cover = c.course_cover
              ? pb.files.getURL(
                  { collectionId: '', collectionName: 'courses', id: c.id },
                  c.course_cover,
                  { thumb: '600x340f' },
                )
              : null
            return (
              <PortalCard key={c.id} className="flex flex-col overflow-hidden p-0">
                <Link to={`/curso/${c.id}`} className="block focus-visible:outline-none">
                  <div className="relative aspect-video w-full overflow-hidden bg-muted">
                    {cover ? (
                      <img
                        src={cover}
                        alt={'Capa do curso ' + c.title}
                        loading="lazy"
                        width={600}
                        height={340}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground">
                        <BookOpen className="h-10 w-10" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                </Link>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  {c.category && (
                    <Badge variant="secondary" className="w-fit text-[10px] font-black uppercase">
                      {c.category}
                    </Badge>
                  )}
                  <Link
                    to={`/curso/${c.id}`}
                    className="text-sm font-black leading-snug hover:underline"
                  >
                    {c.title}
                  </Link>
                  {c.description && (
                    <p className="line-clamp-2 text-xs text-muted-foreground">{c.description}</p>
                  )}
                  <div className="mt-auto space-y-2 pt-2">
                    {(c.instructor_name || c.duration_display) && (
                      <p className="text-[11px] text-muted-foreground">
                        {c.instructor_name}
                        {c.instructor_name && c.duration_display ? ' · ' : ''}
                        {c.duration_display}
                      </p>
                    )}
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        {c.original_price > c.price && c.price > 0 && (
                          <span className="mr-1.5 text-xs text-muted-foreground line-through">
                            {formatBRL(c.original_price)}
                          </span>
                        )}
                        <span className="text-base font-black text-primary">
                          {c.price > 0 ? formatBRL(c.price) : 'Gratuito'}
                        </span>
                      </div>
                      <Button asChild size="sm">
                        <Link to={`/curso/${c.id}`}>
                          Ver curso
                          <ArrowRight className="ml-1 h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </PortalCard>
            )
          })}
        </div>
      )}
    </PageShell>
  )
}
