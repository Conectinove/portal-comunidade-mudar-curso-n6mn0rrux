import pb from '@/lib/pocketbase/client'

/** Registro de uma execução de geração IA no Laboratório de Modelos (coleção ai_model_runs) */
export type AiModelRunRecord = {
  id: string
  user: string
  course: string
  courseId: string
  lessonTitle: string
  lessonId: string
  params: Record<string, any>
  metrics: Record<string, any>
  sections?: Record<string, string> | null
  score: number
  created: string
  updated: string
}

export type AiModelRunInput = {
  courseId: string
  courseTitle: string
  lessonId: string
  lessonTitle: string
  moduleTitle: string
  params: Record<string, any>
  metrics: Record<string, any>
  sections?: Record<string, string> | null
  score: number
}

const COLLECTION = 'ai_model_runs'

function toRecord(anyRec: Record<string, any>): AiModelRunRecord {
  let params: Record<string, any> = {}
  let metrics: Record<string, any> = {}
  let sections: Record<string, string> | null = null
  try {
    params = typeof anyRec.params === 'string' ? JSON.parse(anyRec.params) : anyRec.params || {}
  } catch {
    params = {}
  }
  try {
    metrics = typeof anyRec.metrics === 'string' ? JSON.parse(anyRec.metrics) : anyRec.metrics || {}
  } catch {
    metrics = {}
  }
  try {
    sections =
      typeof anyRec.sections === 'string' && anyRec.sections
        ? JSON.parse(anyRec.sections)
        : anyRec.sections || null
  } catch {
    sections = null
  }
  return {
    id: anyRec.id,
    user: anyRec.user,
    course: anyRec.course || '',
    courseId: anyRec.course_id || '',
    lessonTitle: anyRec.lesson || '',
    lessonId: anyRec.lesson_id || '',
    params,
    metrics,
    sections,
    score: typeof anyRec.score === 'number' ? anyRec.score : 0,
    created: anyRec.created,
    updated: anyRec.updated,
  }
}

/** Salva (cria) uma execução. Retorna null em falha — o painel degrada com estado honesto. */
export async function saveAiModelRun(input: AiModelRunInput): Promise<AiModelRunRecord | null> {
  try {
    const rec = await pb.collection(COLLECTION).create({
      // `user` é obrigatório pela regra createRule da coleção (@request.body.user = @request.auth.id)
      requestKey: null,
      user: pb.authStore.model?.id || '',
      course: input.courseTitle,
      course_id: input.courseId,
      lesson: input.lessonTitle,
      lesson_id: input.lessonId,
      params: JSON.stringify({
        ...input.params,
        module_title: input.moduleTitle,
      }),
      metrics: JSON.stringify(input.metrics),
      score: input.score,
      sections: input.sections ? JSON.stringify(input.sections) : '',
    })
    return toRecord(rec as unknown as Record<string, any>)
  } catch (err) {
    console.error('[aiModelRuns] Falha ao salvar execução:', err)
    return null
  }
}

/** Lista as execuções do usuário logado (mais recentes primeiro), opcionalmente filtradas por curso */
export async function listAiModelRuns(courseId?: string, limit = 100): Promise<AiModelRunRecord[]> {
  try {
    const filter = courseId ? pb.filter('course_id = {:courseId}', { courseId }) : ''
    const recs = await pb.collection(COLLECTION).getList(1, limit, {
      requestKey: null,
      filter,
      sort: '-created',
    })
    return (recs.items as unknown as Record<string, any>[]).map(toRecord)
  } catch (err) {
    console.error('[aiModelRuns] Falha ao listar execuções:', err)
    return []
  }
}
