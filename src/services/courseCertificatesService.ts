import pb from '@/lib/pocketbase/client'
import type { CourseCertificateRecord, CourseRecord } from '@/types/community'
import { ClientResponseError } from 'pocketbase'

export interface IssueCertificateParams {
  userId: string
  courseId: string
  studentName?: string
  courseTitle?: string
  instructorName?: string
  track?: string
  durationHours?: number
  score?: number
  certificateType?: 'curso' | 'aula'
  lessonId?: string
  lessonTitle?: string
  metadata?: Record<string, any>
}

/**
 * Gera um código de verificação amigável e único:
 * Exemplo: MUDAR-A1B2-C3D4
 */
export function generateCertificateVerificationCode(courseSlugOrPrefix?: string): string {
  const prefix =
    (courseSlugOrPrefix || 'MUDAR')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5) || 'MUDAR'
  const part1 = Math.random().toString(36).substring(2, 6).toUpperCase()
  const part2 = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `${prefix}-${part1}-${part2}`
}

/**
 * Busca certificado de um aluno para determinado curso.
 */
export async function getStudentCourseCertificate(
  courseId: string,
  userId?: string,
): Promise<CourseCertificateRecord | null> {
  const targetUserId = userId || pb.authStore?.record?.id
  if (!targetUserId || !courseId) return null

  try {
    const record = await pb
      .collection<CourseCertificateRecord>('course_certificates')
      .getFirstListItem(
        `user = "${targetUserId}" && course = "${courseId}" && (certificate_type = "curso" || certificate_type = "" || certificate_type = null)`,
        { requestKey: null },
      )
    return record
  } catch (err) {
    if (err instanceof ClientResponseError && err.status === 404) return null
    return null
  }
}

/**
 * Busca certificado de um aluno para uma aula específica.
 */
export async function getStudentLessonCertificate(
  lessonId: string,
  userId?: string,
): Promise<CourseCertificateRecord | null> {
  const targetUserId = userId || pb.authStore?.record?.id
  if (!targetUserId || !lessonId) return null

  try {
    const record = await pb
      .collection<CourseCertificateRecord>('course_certificates')
      .getFirstListItem(`user = "${targetUserId}" && lesson = "${lessonId}"`, {
        requestKey: null,
      })
    return record
  } catch (err) {
    if (err instanceof ClientResponseError && err.status === 404) return null
    return null
  }
}

/**
 * Emite certificado de conclusão para um aluno se ainda não tiver,
 * ou retorna o certificado já existente de forma idempotente.
 * Dispara notificação no sino do usuário destinatário.
 */
export async function issueCourseCertificate(
  params: IssueCertificateParams,
): Promise<{ certificate: CourseCertificateRecord; isNew: boolean }> {
  const { userId, courseId } = params
  if (!userId || !courseId) {
    throw new Error('Usuário e Curso são obrigatórios para emitir certificado.')
  }

  // 1. Verifica se já existe
  const certType = params.certificateType || 'curso'
  if (certType === 'aula' && params.lessonId) {
    const existingLessonCert = await getStudentLessonCertificate(params.lessonId, userId)
    if (existingLessonCert) {
      return { certificate: existingLessonCert, isNew: false }
    }
  } else {
    const existing = await getStudentCourseCertificate(courseId, userId)
    if (existing) {
      return { certificate: existing, isNew: false }
    }
  }

  // 2. Se não passou dados do curso, busca dados adicionais
  let courseTitle = params.courseTitle
  let instructorName = params.instructorName
  let durationHours = params.durationHours
  let track = params.track

  if (!courseTitle || !durationHours) {
    try {
      const courseRec = await pb.collection<CourseRecord>('courses').getOne(courseId, {
        requestKey: null,
      })
      if (courseRec) {
        courseTitle = courseTitle || courseRec.title
        instructorName =
          instructorName || (courseRec as any).instructor_name || 'Prof. Ronaldo Barreto'
        durationHours =
          durationHours ||
          (courseRec as any).course_duration_hours ||
          (courseRec as any).duration_hours ||
          10
        track = track || (courseRec as any).category || (courseRec as any).track || 'Geral'
      }
    } catch {
      /* fallback */
    }
  }

  let studentName = params.studentName
  if (!studentName) {
    try {
      const userRec = await pb.collection('users').getOne(userId, {
        fields: 'name,email',
        requestKey: null,
      })
      studentName = userRec.name || userRec.email?.split('@')[0] || 'Aluno MudarCurso'
    } catch {
      studentName = 'Aluno MudarCurso'
    }
  }

  const code = generateCertificateVerificationCode(track || 'MUDAR')
  const issuedAt = new Date().toISOString()

  // 3. Grava na coleção course_certificates
  const newCert = await pb.collection<CourseCertificateRecord>('course_certificates').create(
    {
      user: userId,
      course: courseId,
      code,
      issued_at: issuedAt,
      score: params.score ?? 100,
      student_name: studentName,
      course_title: courseTitle || 'Curso MudarCurso',
      instructor_name: instructorName || 'Comunidade MudarCurso',
      track: track || 'Informática',
      duration_hours: durationHours || (certType === 'aula' ? 1 : 10),
      certificate_type: certType,
      lesson: params.lessonId || '',
      lesson_title: params.lessonTitle || '',
      metadata: params.metadata || {},
    },
    { requestKey: null },
  )

  // 4. Também sincroniza/cria na coleção legada 'certificates' para manter compatibilidade com telas legadas se necessário
  try {
    await pb.collection('certificates').create(
      {
        user: userId,
        track: courseTitle || track || 'Curso MudarCurso',
        user_name: studentName,
        duration_hours: durationHours || 10,
        issued_at: issuedAt,
        code,
        lessons_count: (params.metadata as any)?.lessonsCount || 10,
      },
      { requestKey: null },
    )
  } catch (err) {
    // Ignora se der erro na coleção legada (ex: índice duplicado ou regra)
    console.warn('[issueCourseCertificate] Aviso ao sincronizar coleção legada certificates:', err)
  }

  // 5. Dispara notificação in-app no sino
  try {
    const { createInAppNotification } = await import('@/services/feedNotificationService')
    const notifTitle =
      certType === 'aula'
        ? `📜 Certificado da aula "${params.lessonTitle || 'Aula'}" emitido!`
        : `🎓 Seu certificado de ${courseTitle || 'conclusão'} está pronto!`
    const notifBody =
      certType === 'aula'
        ? `Parabéns! Você concluiu a aula "${params.lessonTitle || ''}" de ${courseTitle || 'curso'}. Seu certificado com código ${code} está disponível em Meus Certificados. [origem:/comunidade/certificados]`
        : `Parabéns pela conquista! Seu certificado oficial do curso ${courseTitle || ''} com código ${code} já pode ser visualizado e baixado em PDF. [origem:/comunidade/certificados]`

    await createInAppNotification({
      userId,
      title: notifTitle,
      body: notifBody,
    })
  } catch (notifErr) {
    console.warn('[issueCourseCertificate] Falha ao enviar notificação in-app:', notifErr)
  }

  // 3. Disparo idempotente de evento no CRM via /backend/v1/crm/dispatch
  try {
    const { crmIntegrationService } = await import('@/services/crmIntegrationService')
    let userEmail = ''
    try {
      const u = await pb.collection('users').getOne(userId, { requestKey: null })
      if (u) userEmail = (u as any).email || ''
    } catch {
      /* ignore */
    }

    await crmIntegrationService.dispatchEvent('certificado_emitido', {
      id: userId,
      nome: studentName || 'Aluno Concluinte',
      email: userEmail,
      evento: 'certificado_emitido',
      valor: 0,
      data: new Date().toISOString(),
      curso_interesse: courseTitle || 'Curso MudarCurso',
      certificate_code: code,
      origem: 'issueCourseCertificate',
    })
  } catch (crmErr) {
    console.warn(
      '[issueCourseCertificate] Falha não bloqueante ao despachar evento ao CRM:',
      crmErr,
    )
  }

  return { certificate: newCert, isNew: true }
}

/**
 * Lista todos os certificados do usuário (unificando course_certificates e certificates).
 */
export async function listUserCourseCertificates(
  userId?: string,
): Promise<CourseCertificateRecord[]> {
  const targetUserId = userId || pb.authStore?.record?.id
  if (!targetUserId) return []

  try {
    const list = await pb.collection<CourseCertificateRecord>('course_certificates').getFullList({
      filter: `user = "${targetUserId}"`,
      sort: '-issued_at,-created',
      requestKey: null,
    })
    return list
  } catch (err) {
    console.warn('[listUserCourseCertificates] Falha ao listar course_certificates:', err)
    return []
  }
}

export interface CertificateVerificationResult {
  found: boolean
  code: string
  student_name?: string
  course_title?: string
  issued_at?: string
  instructor_name?: string
  track?: string
  duration_hours?: number
  message?: string
}

/**
 * Verifica a autenticidade de um certificado pelo código público.
 * Usa a rota PÚBLICA /backend/v1/certificates/verify (sem autenticação),
 * que retorna apenas campos públicos — nunca e-mail ou id de usuário.
 * Coleção course_certificates com fallback na legada certificates.
 */
export async function verifyCertificateByCode(
  code: string,
): Promise<CertificateVerificationResult | null> {
  const sanitized = code.trim().replace(/[^A-Za-z0-9-]/g, '')
  if (!sanitized) return null

  try {
    return await pb.send<CertificateVerificationResult>(
      `/backend/v1/certificates/verify?codigo=${encodeURIComponent(sanitized)}`,
      { method: 'GET', requestKey: null },
    )
  } catch (err) {
    console.warn('[verifyCertificateByCode] Falha na rota pública de verificação:', err)
    return null
  }
}

/**
 * Conta total de certificados emitidos para um curso específico.
 */
/**
 * Emite certificado específico de aula para o aluno.
 */
export async function issueLessonCertificate(params: {
  userId: string
  courseId: string
  lessonId: string
  lessonTitle: string
  studentName?: string
  courseTitle?: string
  instructorName?: string
  track?: string
  score?: number
  metadata?: Record<string, any>
}): Promise<{ certificate: CourseCertificateRecord; isNew: boolean }> {
  return issueCourseCertificate({
    ...params,
    certificateType: 'aula',
    durationHours: 1,
  })
}

/**
 * Busca certificado de aula de um aluno.
 */
export async function getLessonCertificate(
  lessonId: string,
  userId?: string,
): Promise<CourseCertificateRecord | null> {
  return getStudentLessonCertificate(lessonId, userId)
}

export async function countCourseCertificates(courseId: string): Promise<number> {
  if (!courseId) return 0
  try {
    const result = await pb.collection('course_certificates').getList(1, 1, {
      filter: `course = "${courseId}"`,
      fields: 'id',
      requestKey: null,
    })
    return result.totalItems
  } catch {
    return 0
  }
}

/**
 * Lista todos os certificados emitidos para um curso específico (para admin ver alunos certificados).
 */
export async function listCourseCertificatesForCourse(
  courseId: string,
): Promise<CourseCertificateRecord[]> {
  if (!courseId) return []
  try {
    return await pb.collection<CourseCertificateRecord>('course_certificates').getFullList({
      filter: `course = "${courseId}"`,
      sort: '-issued_at,-created',
      expand: 'user',
      requestKey: null,
    })
  } catch {
    return []
  }
}
