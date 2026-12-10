import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  getStudentCourseCertificate,
  issueCourseCertificate,
} from '@/services/courseCertificatesService'
import { getStudentCourseProgress, type CourseProgressItem } from '@/services/courseProgressService'
import { CertificateShareButtons } from '@/components/common/CertificateShareButtons'

/**
 * Bloco de certificado no card de curso concluído da /aluno:
 * se o aluno concluiu 100% das aulas, permite emitir/ver o certificado
 * (a emissão reusa issueCourseCertificate, que já notifica e é idempotente).
 */
export function StudentCertificateAction({ course }: { course: CourseProgressItem }) {
  const [isIssuing, setIsIssuing] = useState(false)
  const [certId, setCertId] = useState<string | null>(null)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (course.status !== 'concluido' || !course.courseId) {
      setChecked(true)
      return
    }
    getStudentCourseCertificate(course.courseId)
      .then((cert) => {
        if (!cancelled) setCertId(cert?.id ?? null)
      })
      .catch(() => {
        /* sem certificado ainda */
      })
      .finally(() => {
        if (!cancelled) setChecked(true)
      })
    return () => {
      cancelled = true
    }
  }, [course.courseId, course.status])

  if (course.status !== 'concluido') return null

  const emitirEIr = async () => {
    setIsIssuing(true)
    try {
      const { certificate } = await issueCourseCertificate({
        userId: undefined as unknown as string,
        courseId: course.courseId,
        courseTitle: course.courseTitle,
        certificateType: 'curso',
      } as never)
      setCertId(certificate.id)
      window.location.href = `/certificado/${course.courseId}`
    } catch {
      // fallback: a página do certificado emite por conta própria
      window.location.href = `/certificado/${course.courseId}`
    } finally {
      setIsIssuing(false)
    }
  }

  if (!checked) return null

  if (certId) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <CertificateShareButtons
          courseTitle={course.courseTitle}
          courseId={course.courseId}
          compact
        />
        <Button
          asChild
          size="sm"
          className="rounded-full bg-amber-500 font-bold text-white hover:bg-amber-600"
        >
          <Link to={`/certificado/${course.courseId}`}>
            <Award className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Ver certificado
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <Button
      type="button"
      size="sm"
      className="rounded-full bg-amber-500 font-bold text-white hover:bg-amber-600"
      onClick={emitirEIr}
      disabled={isIssuing}
    >
      {isIssuing ? (
        <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <Award className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
      )}
      Emitir certificado
    </Button>
  )
}
