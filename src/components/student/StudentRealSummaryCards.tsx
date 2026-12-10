import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  CheckCircle2,
  Heart,
  Loader2,
  RefreshCw,
  Star,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { getStudentCourseProgress, type CourseProgressItem } from '@/services/courseProgressService'
import { EmptyState } from '@/components/design/PortalPrimitives'

/**
 * Resumo REAL do topo da Sala do Aluno (/aluno): tudo vem das coleções do
 * banco (enrollments + lesson_progress via getStudentCourseProgress,
 * course_certificates, course_wishlist e course_reviews do próprio usuário).
 * Nenhum número de exemplo: contadores nascem em 0/loading e só exibem o que
 * o banco devolve. Sem matrículas → EmptyState com CTA para /planos-e-cursos.
 */
interface StudentRealSummary {
  courses: CourseProgressItem[]
  certificatesCount: number
  wishlistCount: number
  reviewsCount: number
}

async function countOf(collection: string, filter: string): Promise<number | null> {
  try {
    const res = await pb.collection(collection).getList(1, 1, { filter, requestKey: null })
    return res.totalItems
  } catch {
    return null
  }
}

async function loadSummary(userId: string): Promise<StudentRealSummary> {
  // Matrículas + progresso real (enrollments + lesson_progress)
  const report = await getStudentCourseProgress(userId)

  const [courseCerts, legacyCerts, wishlist, reviewsByUser, reviewsByAuthor] = await Promise.all([
    countOf('course_certificates', `user="${userId}"`),
    countOf('certificates', `user="${userId}"`),
    countOf('course_wishlist', `user="${userId}"`),
    countOf('course_reviews', `user="${userId}"`),
    countOf('course_reviews', `author="${userId}"`),
  ])

  const certificatesCount = courseCerts ?? legacyCerts ?? 0
  const reviewsCount = Math.max(reviewsByUser ?? 0, reviewsByAuthor ?? 0)

  return {
    courses: report.courses,
    certificatesCount,
    wishlistCount: wishlist ?? 0,
    reviewsCount,
  }
}

function SummaryCard({
  icon,
  label,
  value,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: number | null
  accent: string
}) {
  return (
    <div className="rounded-2xl border border-violet-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex items-center gap-2">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${accent}15`, color: accent }}
        >
          {icon}
        </span>
        <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-black tracking-tight text-zinc-900 dark:text-white">
        {value === null ? <Loader2 className="h-5 w-5 animate-spin text-violet-500" /> : value}
      </p>
    </div>
  )
}

export function StudentRealSummaryCards() {
  const { user } = useAuth()
  const userId = user?.id
  const [data, setData] = useState<StudentRealSummary | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  // Regra do projeto: useEffect antes de qualquer early-return.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setIsLoading(true)
    setHasError(false)
    loadSummary(userId)
      .then((summary) => {
        if (!cancelled) {
          setData(summary)
          setHasError(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(null)
          setHasError(true)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId, reloadToken])

  if (!user) return null

  const emAndamento = data?.courses.filter((c) => c.status === 'em_andamento').length ?? null
  const concluidos = data?.courses.filter((c) => c.status === 'concluido').length ?? null

  return (
    <section aria-labelledby="meu-resumo-real-title" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="space-y-1">
          <h2
            id="meu-resumo-real-title"
            className="flex items-center gap-2 text-lg font-black tracking-tight text-foreground"
          >
            <TrendingUp className="h-5 w-5 text-violet-500" aria-hidden="true" />
            Meu resumo
          </h2>
          <p className="text-xs text-muted-foreground">
            Números reais das suas matrículas, certificados e atividades.
          </p>
        </div>
      </div>

      {hasError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-center dark:border-red-900/60 dark:bg-red-950/40">
          <p className="text-sm font-bold text-red-800 dark:text-red-200">
            Não foi possível carregar seu resumo agora.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setReloadToken((t) => t + 1)}
            className="mt-3 rounded-full font-bold"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" /> Tentar novamente
          </Button>
        </div>
      ) : isLoading && !data ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <SummaryCard
            icon={<BookOpen className="h-4 w-4" aria-hidden="true" />}
            label="Cursos em andamento"
            value={emAndamento}
            accent="#7c3aed"
          />
          <SummaryCard
            icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            label="Cursos concluídos"
            value={concluidos}
            accent="#10b981"
          />
          <SummaryCard
            icon={<Award className="h-4 w-4" aria-hidden="true" />}
            label="Certificados"
            value={data?.certificatesCount ?? null}
            accent="#f59e0b"
          />
          <SummaryCard
            icon={<Heart className="h-4 w-4" aria-hidden="true" />}
            label="Lista de desejos"
            value={data?.wishlistCount ?? null}
            accent="#ef4444"
          />
          <SummaryCard
            icon={<Star className="h-4 w-4" aria-hidden="true" />}
            label="Minhas avaliações"
            value={data?.reviewsCount ?? null}
            accent="#0ea5e9"
          />
        </div>
      )}

      {!hasError && !isLoading && data && data.courses.length === 0 && (
        <EmptyState
          icon={<BookOpen className="h-5 w-5 text-violet-600" />}
          title="Você ainda não tem matrículas"
          description="Explore os cursos disponíveis e comece sua jornada de estudos hoje mesmo."
          action={
            <Button asChild size="sm" className="rounded-full bg-violet-600 text-white font-bold">
              <Link to="/planos-e-cursos">Ver cursos</Link>
            </Button>
          }
        />
      )}
    </section>
  )
}
