import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, ChevronRight, CalendarDays, FileCheck2, ShieldCheck } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Surface } from '@/components/community/CommunityUI'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Badge } from '@/components/ui/badge'
import { listUserCourseCertificates } from '@/services/courseCertificatesService'
import type { CourseCertificateRecord } from '@/types/community'
import { cn } from '@/lib/utils'

interface StudentCertificatesSectionProps {
  userId?: string
}

function formatIssuedDate(value?: string): string {
  if (!value) return 'Data não registrada'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Data não registrada'
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export const StudentCertificatesSection: React.FC<StudentCertificatesSectionProps> = ({
  userId,
}) => {
  const [certificates, setCertificates] = useState<CourseCertificateRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const uid = userId || pb.authStore.record?.id
    if (!uid) {
      setLoading(false)
      return
    }

    let isMounted = true

    listUserCourseCertificates(uid)
      .then((list) => {
        if (isMounted) setCertificates(list)
      })
      .catch((err) => {
        console.warn('Erro ao carregar certificados do aluno:', err)
        if (isMounted) setCertificates([])
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [userId])

  return (
    <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
      <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-violet-900/40">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-amber-500 to-pink-600 text-white shadow-xs">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">Meus Certificados</h2>
            <p className="text-xs text-muted-foreground">
              Certificados emitidos pelas suas conclusões de cursos e aulas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/verificar-certificado"
            className="text-xs font-black text-amber-600 hover:text-amber-700 dark:text-amber-400 inline-flex items-center gap-1"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Verificar certificado
          </Link>
          <Link
            to="/comunidade/certificados"
            className="text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 inline-flex items-center gap-1"
          >
            Ver central de certificados
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-muted-foreground" role="status">
          Carregando seus certificados…
        </div>
      ) : certificates.length === 0 ? (
        <EmptyState
          icon={<Award className="h-5 w-5" aria-hidden="true" />}
          title="Nenhum certificado emitido ainda"
          description="Conclua um curso para receber seu certificado oficial MudarCurso automaticamente."
          className="border-dashed border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20"
          action={
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 px-4 py-2 text-xs font-black text-white shadow-xs hover:opacity-95"
            >
              Explorar cursos
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {certificates.map((cert) => {
            const courseTitle =
              cert.expand?.course?.title ||
              cert.expand?.course?.nome ||
              cert.course_title ||
              'Curso MudarCurso'
            const courseId = cert.course || cert.expand?.course?.id
            const detailHref = courseId ? `/certificado/${courseId}` : '/comunidade/certificados'

            return (
              <div
                key={cert.id}
                className="p-4 rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-gradient-to-b from-white to-amber-50/40 dark:from-card dark:to-amber-950/20 space-y-3 hover:border-amber-300 dark:hover:border-amber-700 transition group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-amber-500 shrink-0" aria-hidden="true" />
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                      {cert.certificate_type === 'aula'
                        ? 'Certificado de Aula'
                        : 'Certificado de Curso'}
                    </span>
                  </div>
                  <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[9px] font-black border border-amber-200 dark:border-amber-800">
                    Emitido
                  </Badge>
                </div>

                <div>
                  <h3 className="text-sm font-black text-foreground line-clamp-1 group-hover:text-amber-600 transition">
                    {courseTitle}
                  </h3>
                  {cert.lesson_title && (
                    <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                      Aula: {cert.lesson_title}
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                    <CalendarDays className="h-3 w-3 text-amber-500" aria-hidden="true" />
                    <span>Emitido em {formatIssuedDate(cert.issued_at)}</span>
                  </p>
                </div>

                <Link
                  to={detailHref}
                  className={cn(
                    'text-xs font-extrabold text-amber-600 hover:text-amber-800 dark:text-amber-400',
                    'inline-flex items-center gap-1 group-hover:translate-x-0.5 transition',
                  )}
                >
                  Ver certificado
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )
          })}
        </div>
      )}
    </Surface>
  )
}
