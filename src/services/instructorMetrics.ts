import pb from '@/lib/pocketbase/client'

export interface InstructorStudentRow {
  name: string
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
