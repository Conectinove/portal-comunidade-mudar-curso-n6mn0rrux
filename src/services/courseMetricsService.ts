/**
 * Agregação de métricas por curso para a aba "Métricas" da /gestao.
 * Fontes reais (nenhuma coleção nova, nenhuma migração):
 *  - enrollments  → alunos matriculados (payment_status !== 'cancelada')
 *  - course_payments → receita acumulada (status 'confirmed'), cobre checkout
 *    da landing (pix/cartão/boleto), assinatura e cupons (method 'credito')
 *  - course_reviews → nota média e nº de avaliações (coleção é pública p/ leitura)
 *  - lesson_progress → progresso/conclusão por aluno (regra dono-only: só dá
 *    para agregar o progresso do usuário logado — por isso é opcional e honesto)
 */
import pb from '@/lib/pocketbase/client'
import { listAllCoursePayments, type CoursePaymentRecord } from '@/services/coursePayments'

export interface CourseMetricsRow {
  courseId: string
  title: string
  /** Matrículas ativas (payment_status !== 'cancelada') */
  students: number
  /** Receita acumulada de pagamentos confirmados (R$) */
  revenue: number
  /** Nº de pagamentos confirmados (vendas) */
  salesCount: number
  /** Nota média das avaliações (0 quando não há avaliações) */
  ratingAverage: number
  /** Total de avaliações recebidas */
  reviewsCount: number
  /** Alunos com pelo menos 1 aula concluída (só o do usuário logado — ver nota da lesson_progress) */
  progressingCount: number | null
  /** Matrículas canceladas (contexto extra) */
  cancelledCount: number
}

export interface CourseMetricsSummary {
  totalCourses: number
  totalStudents: number
  totalRevenue: number
  totalSales: number
  ratingAverage: number
  totalReviews: number
}

export interface CourseMetricsResult {
  rows: CourseMetricsRow[]
  summary: CourseMetricsSummary
}

interface CourseLite {
  id: string
  title: string
  rating?: number | null
}

function courseIdOfPayment(p: CoursePaymentRecord): string {
  return p.expand?.course?.id || p.course || ''
}

/**
 * Carrega e agrega todas as métricas por curso em uma ida ao banco por coleção.
 * Usa o MESMO serviço do Histórico de Vendas (listAllCoursePayments), sem
 * duplicar queries.
 */
export async function fetchCourseMetrics(): Promise<CourseMetricsResult> {
  const [payments, reviews, enrollments, coursesRes] = await Promise.all([
    listAllCoursePayments(),
    pb
      .collection('course_reviews')
      .getFullList<{ id: string; course: string; rating: number }>({
        fields: 'id,course,rating',
        requestKey: null,
      })
      .catch(() => [] as { id: string; course: string; rating: number }[]),
    pb
      .collection('enrollments')
      .getFullList<{ id: string; course?: string; student: string; payment_status: string }>({
        fields: 'id,course,student,payment_status',
        requestKey: null,
      })
      .catch(
        () => [] as { id: string; course?: string; student: string; payment_status: string }[],
      ),
    pb
      .collection('courses')
      .getFullList<CourseLite>({
        fields: 'id,title,rating',
        requestKey: null,
      })
      .catch(() => [] as CourseLite[]),
  ])

  // Índice de cursos: coleção courses é a fonte dos nomes (cobrem cursos sem venda)
  const coursesById = new Map<string, CourseLite>()
  for (const c of coursesRes) {
    if (c?.id) coursesById.set(c.id, c)
  }
  // Cursos referenciados por pagamentos/matrículas mas ausentes na listagem
  // (ex.: removidos) entram com título genérico — a linha existe, com dados reais.
  const ensureCourse = (id: string): CourseLite => {
    let c = coursesById.get(id)
    if (!c) {
      c = { id, title: 'Curso removido' }
      coursesById.set(id, c)
    }
    return c
  }

  for (const p of payments) {
    const id = courseIdOfPayment(p)
    if (id) ensureCourse(id)
  }
  for (const e of enrollments) {
    if (e?.course) ensureCourse(e.course)
  }

  // Receita e vendas (somente confirmados — mesmo critério do Histórico de Vendas)
  const revenueByCourse = new Map<string, { revenue: number; salesCount: number }>()
  for (const p of payments) {
    if (p.status !== 'confirmed') continue
    const id = courseIdOfPayment(p)
    if (!id) continue
    ensureCourse(id)
    const cur = revenueByCourse.get(id) || { revenue: 0, salesCount: 0 }
    cur.revenue += Number(p.amount) || 0
    cur.salesCount += 1
    revenueByCourse.set(id, cur)
  }

  // Matrículas ativas e canceladas por curso (1 matrícula = 1 aluno)
  const studentsByCourse = new Map<string, { students: number; cancelled: number }>()
  for (const e of enrollments) {
    const id = e?.course
    if (!id) continue
    const cur = studentsByCourse.get(id) || { students: 0, cancelled: 0 }
    if (e.payment_status === 'cancelada') {
      cur.cancelled += 1
    } else {
      cur.students += 1
    }
    studentsByCourse.set(id, cur)
  }

  // Avaliações por curso
  const reviewsByCourse = new Map<string, { sum: number; count: number }>()
  for (const r of reviews) {
    if (!r?.course) continue
    const cur = reviewsByCourse.get(r.course) || { sum: 0, count: 0 }
    cur.sum += Number(r.rating) || 0
    cur.count += 1
    reviewsByCourse.set(r.course, cur)
  }

  // Progresso/conclusão: lesson_progress tem regra dono-only (user = auth.id),
  // então o máximo que o painel consegue ler de verdade é o progresso do
  // usuário logado. Mostramos isso como "em andamento (você)" — honesto.
  const meId = pb.authStore.record?.id
  let progressingCountForMe: string | null = null
  if (meId) {
    const myProgress = await pb
      .collection('lesson_progress')
      .getFullList<{ id: string; user: string; lesson: string; status: string }>({
        filter: `user = "${meId}" && status = "concluida"`,
        fields: 'id,user,lesson',
        requestKey: null,
      })
      .catch(() => [] as { id: string; user: string; lesson: string; status: string }[])
    if (myProgress.length > 0) {
      const lessonIds = Array.from(new Set(myProgress.map((p) => p.lesson).filter(Boolean)))
      // Relaciona aulas concluídas a cursos via course_id (texto) de classroom_lessons
      const lessonsRes = await pb
        .collection('classroom_lessons')
        .getFullList<{ id: string; course_id?: string }>({
          filter: lessonIds.map((l) => `id = "${l}"`).join(' || '),
          fields: 'id,course_id',
          requestKey: null,
        })
        .catch(() => [] as { id: string; course_id?: string }[])
      const coursesWithMyProgress = new Set<string>()
      for (const l of lessonsRes) {
        if (l?.course_id) coursesWithMyProgress.add(l.course_id)
      }
      if (coursesWithMyProgress.size > 0) {
        progressingCountForMe = Array.from(coursesWithMyProgress).join(',')
      }
    }
  }

  const rows: CourseMetricsRow[] = Array.from(coursesById.values()).map((c) => {
    const rev = revenueByCourse.get(c.id)
    const stu = studentsByCourse.get(c.id)
    const revw = reviewsByCourse.get(c.id)
    return {
      courseId: c.id,
      title: c.title || 'Curso',
      students: stu?.students ?? 0,
      cancelledCount: stu?.cancelled ?? 0,
      revenue: rev?.revenue ?? 0,
      salesCount: rev?.salesCount ?? 0,
      ratingAverage: revw && revw.count > 0 ? Math.round((revw.sum / revw.count) * 10) / 10 : 0,
      reviewsCount: revw?.count ?? 0,
      progressingCount: progressingCountForMe?.split(',').includes(c.id) ? 1 : null,
    }
  })

  // Resumo geral (média geral ponderada pelo nº de avaliações de cada curso)
  const totalReviews = rows.reduce((s, r) => s + r.reviewsCount, 0)
  const ratingSum = rows.reduce((s, r) => s + r.ratingAverage * r.reviewsCount, 0)
  const summary: CourseMetricsSummary = {
    totalCourses: rows.length,
    totalStudents: rows.reduce((s, r) => s + r.students, 0),
    totalRevenue: rows.reduce((s, r) => s + r.revenue, 0),
    totalSales: rows.reduce((s, r) => s + r.salesCount, 0),
    ratingAverage: totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 0,
    totalReviews,
  }

  return { rows, summary }
}
