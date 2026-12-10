import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Star, ArrowRight, Trophy } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  getPublicCourseReviews,
  type PublicCourseWithReviews,
} from '@/services/publicCourseReviews'
import { instructorSlug } from '@/services/publicInstructorProfile'

function Stars({ value, size = 'h-3.5 w-3.5' }: { value: number; size?: string }) {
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
 * Frente 4 — "Cursos mais bem avaliados" na home pública.
 * Top N cursos ordenados pela nota média REAL do agregado course_reviews
 * (mesma fonte de /avaliacoes e dos cards de /planos-e-cursos).
 * Sem avaliações no banco, a seção não renderiza — nenhum placeholder.
 */
export function TopRatedCoursesSection() {
  const [courses, setCourses] = useState<PublicCourseWithReviews[] | null>(null)

  useEffect(() => {
    let active = true
    getPublicCourseReviews()
      .then(({ courses: list }) => {
        if (active) setCourses(list)
      })
      .catch(() => {
        if (active) setCourses([])
      })
    return () => {
      active = false
    }
  }, [])

  if (courses === null) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <SkeletonCardRows rows={3} />
      </section>
    )
  }

  const top = courses.slice(0, 5)
  if (top.length === 0) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-labelledby="top-rated-title">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2
          id="top-rated-title"
          className="flex items-center gap-2 text-lg font-black text-violet-950"
        >
          <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
          Cursos mais bem avaliados
        </h2>
        <Link
          to="/avaliacoes"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-violet-700 hover:underline"
        >
          Ver todas as avaliações
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((c, index) => (
          <li key={c.id}>
            <Link
              to={`/curso/${c.id}`}
              className="group flex h-full items-center gap-3 rounded-2xl border border-violet-100 bg-white p-4 shadow-sm transition hover:border-violet-300 hover:shadow-md"
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-100 text-xs font-black text-violet-700"
                aria-label={`${index + 1}º lugar`}
              >
                {index + 1}
              </span>
              {c.cover ? (
                <img
                  src={c.cover}
                  alt=""
                  className="h-14 w-20 shrink-0 rounded-lg object-cover"
                  width={80}
                  height={56}
                />
              ) : (
                <div className="h-14 w-20 shrink-0 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-violet-950 group-hover:underline">
                  {c.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Stars value={c.average} />
                  <span className="text-xs font-bold text-violet-900">
                    {c.average.toFixed(1).replace('.', ',')}
                  </span>
                  <Badge variant="outline" className="text-[10px]">
                    {c.total} {c.total === 1 ? 'avaliação' : 'avaliações'}
                  </Badge>
                </div>
                {c.instructor_name && (
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">
                    Instrutor:{' '}
                    <Link
                      to={`/comunidade/instrutor/${instructorSlug(c.instructor_name)}`}
                      className="font-semibold text-violet-700 hover:underline"
                    >
                      {c.instructor_name}
                    </Link>
                  </p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
