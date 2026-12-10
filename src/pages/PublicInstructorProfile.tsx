import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BookOpen, GraduationCap, ArrowRight, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
  getPublicInstructorProfile,
  type PublicInstructorData,
} from '@/services/publicInstructorProfile'
import { usePublicCourseReviews } from '@/services/publicCourseReviews'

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
 * Página pública /comunidade/instrutor/:slug — abre sem login.
 * Mostra os cursos e as avaliações que os alunos deixaram nos cursos desse instrutor.
 * Sem dados inventados: quando não há avaliações, os estados vazios deixam isso claro.
 */
export default function PublicInstructorProfile() {
  const { slug = '' } = useParams()
  const [state, setState] = useState<{
    loading: boolean
    error: string | null
    data: PublicInstructorData | null
  }>({ loading: true, error: null, data: null })

  useEffect(() => {
    let active = true
    setState((s) => ({ ...s, loading: true, error: null }))
    getPublicInstructorProfile(slug)
      .then((data) => {
        if (active) setState({ loading: false, error: null, data })
      })
      .catch(() => {
        if (active)
          setState({
            loading: false,
            error: 'Falha ao carregar o perfil do instrutor. Verifique sua conexão.',
            data: null,
          })
      })
    return () => {
      active = false
    }
  }, [slug])

  const { loading, error, data } = state

  if (loading) {
    return (
      <PageShell className="max-w-3xl">
        <PageHeader title="Instrutor" description="Perfil público do instrutor." />
        <SkeletonCardRows rows={3} />
      </PageShell>
    )
  }

  if (error || !data) {
    return (
      <PageShell className="max-w-3xl">
        <PageHeader title="Instrutor" description="Perfil público do instrutor." />
        <ErrorState
          title="Não foi possível carregar o perfil"
          description="Verifique sua conexão e tente novamente."
          onRetry={() => {
            setState({ loading: true, error: null, data: null })
            getPublicInstructorProfile(slug)
              .then((d) => setState({ loading: false, error: null, data: d }))
              .catch(() =>
                setState((s) => ({
                  ...s,
                  loading: false,
                  error: 'Falha ao recarregar.',
                  data: null,
                })),
              )
          }}
        />
      </PageShell>
    )
  }

  return (
    <PageShell className="max-w-3xl">
      <PageHeader
        title={data.name}
        description={
          data.courseCount > 0
            ? `${data.courseCount} ${data.courseCount === 1 ? 'curso publicado' : 'cursos publicados'} na Comunidade Mudar Curso.`
            : 'Perfil público do instrutor.'
        }
      />

      {/* Cabeçalho: avatar + nome + bio (só quando existem de verdade) */}
      <PortalCard className="mb-4 p-5">
        <div className="flex items-start gap-4">
          {data.avatarUrl ? (
            <img
              src={data.avatarUrl}
              alt={'Avatar de ' + data.name}
              className="h-16 w-16 shrink-0 rounded-full object-cover"
              width={64}
              height={64}
            />
          ) : (
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-primary/10 text-xl font-black text-primary">
              <GraduationCap className="h-7 w-7" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-lg font-black">{data.name}</p>
            {data.bio ? (
              <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{data.bio}</p>
            ) : null}
            {data.courseCount > 0 && (
              <Badge variant="outline" className="mt-2 text-[10px]">
                {data.courseCount} {data.courseCount === 1 ? 'curso' : 'cursos'}
              </Badge>
            )}
          </div>
        </div>
      </PortalCard>

      {/* Cursos do instrutor */}
      <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-muted-foreground">
        Cursos
      </h2>
      {data.courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Nenhum curso publicado"
          description="Este instrutor ainda não tem cursos publicados no portal."
          action={
            <Button asChild variant="outline" size="sm">
              <Link to="/planos-e-cursos">Ver todos os cursos</Link>
            </Button>
          }
        />
      ) : (
        <div className="mb-6 space-y-3">
          {data.courses.map((c) => (
            <PortalCard key={c.id} className="p-4">
              <div className="flex items-center gap-3">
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
                    <Stars value={c.average} />
                    <span className="text-xs font-semibold">
                      {c.average > 0 ? c.average.toFixed(1).replace('.', ',') : '—'}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {c.total} {c.total === 1 ? 'avaliação' : 'avaliações'}
                    </Badge>
                  </div>
                </div>
                <Link
                  to={`/curso/${c.id}`}
                  className="shrink-0 text-xs font-bold text-primary hover:underline"
                >
                  Ver curso
                  <ArrowRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
                </Link>
              </div>
            </PortalCard>
          ))}
        </div>
      )}

      {/* Avaliações recebidas nos cursos do instrutor */}
      <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-muted-foreground">
        Avaliações recebidas
      </h2>
      {data.reviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title="Sem avaliações ainda"
          description="Assim que os alunos avaliarem os cursos deste instrutor, as avaliações aparecem aqui."
        />
      ) : (
        <div className="space-y-2">
          {data.reviews.map((r) => {
            const name = r.user_name || 'Aluno'
            const initials = name
              .split(' ')
              .slice(0, 2)
              .map((p) => p[0])
              .join('')
              .toUpperCase()
            return (
              <PortalCard key={r.id} className="p-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      em{' '}
                      <Link
                        to={`/curso/${r.courseId}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {r.courseTitle}
                      </Link>
                    </p>
                  </div>
                  <Stars value={r.rating} size="h-3 w-3" />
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
              </PortalCard>
            )
          })}
        </div>
      )}
    </PageShell>
  )
}
