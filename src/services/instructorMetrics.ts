import pb from '@/lib/pocketbase/client'

export interface InstructorStudentRow {
  name: string
  email?: string
  status: string
  created: string
}

export interface InstructorCourseMetrics {
  course_id: string
  title: string
  slug: string
  students: number
  revenue: number
  reviews_count: number
  reviews_avg: number
  lessons: number
  students_list: InstructorStudentRow[]
}

export interface InstructorMetricsResponse {
  success: boolean
  instructor_name?: string
  totals?: {
    courses: number
    students: number
    revenue: number
    reviews_count: number
    reviews_avg: number
    lessons: number
  }
  courses?: InstructorCourseMetrics[]
  message?: string
}

/**
 * Busca as métricas dos cursos do instrutor autenticado (alunos, receita,
 * avaliações, aulas e lista de alunos) via rota backend
 * /backend/v1/instructor-metrics (pocketbase/hooks/instructor_metrics.js).
 * Usa pb.send() — fetch com path relativo não funciona neste projeto.
 */
export async function fetchInstructorMetrics(): Promise<InstructorMetricsResponse> {
  return pb.send<InstructorMetricsResponse>('/backend/v1/instructor-metrics', {
    method: 'POST',
    body: {},
  })
}

/** Gera e baixa um CSV (separador ';' + BOM UTF-8, abre no Excel brasileiro). */
export function exportStudentsCsv(rows: InstructorStudentRow[], filenameBase: string): void {
  const esc = (v: string) => '"' + String(v || '').replace(/"/g, '""') + '"'
  const header = 'nome;e-mail;status;data de matrícula'
  const lines = rows.map((r) =>
    [esc(r.name), esc(r.email || ''), esc(r.status || ''), esc(formatDateCsv(r.created))].join(';'),
  )
  const csv = '\uFEFF' + header + '\n' + lines.join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filenameBase + '-' + new Date().toISOString().slice(0, 10) + '.csv'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function formatDateCsv(iso: string): string {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('pt-BR')
  } catch {
    return iso
  }
}
