// Serviço do Relatório Financeiro por Curso — Frente 4 (/gestao)
// Chama a rota admin real do hook pocketbase/hooks/financeiro_course_report.js:
//   GET /backend/v1/financeiro/course-report?course_id=&period=day|week|month|custom&from=&to=
// Agregação no servidor (course_payments confirmados) — sem ler a coleção inteira.
import pb from '@/lib/pocketbase/client'

export interface CourseReportBucket {
  course_id: string
  course_title: string
  total: number
  count: number
  average_ticket: number
  pending_count?: number
  pending_amount?: number
  by_method: { pix: number; cartao: number; boleto: number; outros: number }
  count_by_method: { pix: number; cartao: number; boleto: number; outros: number }
}

export interface CourseReportData {
  success: boolean
  period: string
  period_label: string
  from: string
  to: string
  totals: {
    total_revenue: number
    payments_count: number
    average_ticket: number
    pending_count: number
    pending_amount: number
  }
  by_method: { pix: number; cartao: number; boleto: number; outros: number }
  applied_filters?: { course_id: string | null; method: string }
  courses: CourseReportBucket[]
}

export type ReportPeriod = 'day' | 'week' | 'month' | 'custom'

export type ReportMethod = 'todos' | 'pix' | 'cartao' | 'boleto'

export async function fetchCourseFinancialReport(opts: {
  courseId?: string
  period: ReportPeriod
  method?: ReportMethod
  from?: string // YYYY-MM-DD (period=custom)
  to?: string
}): Promise<CourseReportData> {
  const params = new URLSearchParams()
  params.set('period', opts.period)
  if (opts.courseId) params.set('course_id', opts.courseId)
  if (opts.method && opts.method !== 'todos') params.set('method', opts.method)
  if (opts.period === 'custom') {
    if (opts.from) params.set('from', opts.from)
    if (opts.to) params.set('to', opts.to)
  }
  const res = (await pb.send('/backend/v1/financeiro/course-report?' + params.toString(), {
    method: 'GET',
  })) as CourseReportData
  return res
}
