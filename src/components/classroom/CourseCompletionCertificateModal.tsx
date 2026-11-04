import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import {
  Award,
  Download,
  CheckCircle2,
  Lock,
  Sparkles,
  Printer,
  Calendar,
  Clock,
  BookOpen,
  AlertCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { issueCourseCertificate } from '@/services/courseCertificatesService'
import { useAuth } from '@/contexts/AuthContext'
import type { CourseRecord, ClassroomLessonRecord, LessonProgressRecord } from '@/types/community'

interface CourseCompletionCertificateModalProps {
  open: boolean
  onClose: () => void
  course: CourseRecord | null
  lessons: ClassroomLessonRecord[]
  progressMap: Map<string, LessonProgressRecord>
  userName: string
  onCertificateIssued?: (cert: any) => void
}

export function CourseCompletionCertificateModal({
  open,
  onClose,
  course,
  lessons,
  progressMap,
  userName,
  onCertificateIssued,
}: CourseCompletionCertificateModalProps) {
  const [downloading, setDownloading] = useState(false)

  const totalLessons = lessons.length
  const completedLessons = lessons.filter(
    (l) => progressMap.get(l.id)?.status === 'concluida',
  ).length

  const percent = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
  const is100Percent = totalLessons > 0 && completedLessons === totalLessons

  const { user } = useAuth()
  const courseTitle = course?.title || 'Curso Conectinove'
  const courseHours = (course as any)?.duration_hours || course?.workload_hours || 15
  const issueDateStr = new Date().toLocaleDateString('pt-BR')

  const handleDownloadPdf = async () => {
    if (!is100Percent) {
      toast.warning('O certificado oficial exige 100% das aulas concluídas na sequência.')
      return
    }

    setDownloading(true)
    try {
      let finalCode = `MUDAR-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`

      // 1. Salvar no PocketBase via issueCourseCertificate (alimenta course_certificates, certificates e notificação in-app)
      if (user?.id && course?.id) {
        try {
          const { certificate: issuedCert } = await issueCourseCertificate({
            userId: user.id,
            courseId: course.id,
            studentName: userName || user.name || 'Aluno MudarCurso',
            courseTitle,
            instructorName: (course as any).instructor_name || 'Prof. Ronaldo Barreto',
            durationHours: courseHours,
            track: (course as any).category || (course as any).track || 'Informática',
            score: 100,
            metadata: {
              lessonsCount: totalLessons,
            },
          })
          if (issuedCert) {
            finalCode = issuedCert.code
            if (onCertificateIssued) {
              onCertificateIssued(issuedCert)
            }
          }
        } catch (backendErr) {
          console.warn('Registro de certificado no backend:', backendErr)
        }
      }

      // 2. Download via jsPDF
      downloadCertificatePdf({
        userName: userName || user?.name || 'Aluno MudarCurso',
        track: courseTitle,
        hours: courseHours,
        lessonsCount: totalLessons,
        issueDate: issueDateStr,
        verificationCode: finalCode,
      })

      toast.success('Certificado baixado com sucesso! Parabéns pela conquista! 🎓')
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao gerar certificado: ' + (err.message || 'Tente novamente.'))
    } finally {
      setDownloading(false)
    }
  }

  const handlePrintCertificate = () => {
    if (!is100Percent) {
      toast.warning('Certificado bloqueado até 100% de conclusão.')
      return
    }
    window.print()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border-violet-200 dark:border-violet-900 shadow-2xl p-6 sm:p-8">
        <DialogHeader className="space-y-1 text-center pb-2">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 flex items-center justify-center text-white shadow-md mb-2">
            <Award className="h-6 w-6 stroke-[2.5]" />
          </div>
          <DialogTitle className="text-xl sm:text-2xl font-black text-foreground">
            {is100Percent ? 'Certificação Oficial Conquistada!' : 'Certificação do Curso'}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {is100Percent
              ? 'Você completou com louvor todas as etapas teóricas e práticas da grade curricular.'
              : 'O certificado digital só é liberado mediante 100% de conclusão da sequência lógica.'}
          </DialogDescription>
        </DialogHeader>

        {/* STATUS DO PROGRESSO */}
        <div className="p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-800/60 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="flex items-center gap-1.5 text-violet-800 dark:text-violet-200">
              {is100Percent ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Grade 100% Concluída — Certificado Disponível
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-amber-600" />
                  Progresso: {completedLessons} de {totalLessons} aulas concluídas ({percent}%)
                </>
              )}
            </span>
            <span className="text-violet-700 dark:text-violet-300 font-mono text-sm">
              {percent}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-violet-200/70 dark:bg-violet-900/60 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all duration-500 rounded-full"
              style={{ width: `${percent}%` }}
            />
          </div>

          {!is100Percent && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Faltam {totalLessons - completedLessons} aula(s) para liberar o seu Certificado de
              Conclusão.
            </p>
          )}
        </div>

        {/* PREVIEW DO CERTIFICADO OFICIAL */}
        <div className="relative border-2 border-dashed border-violet-200 dark:border-violet-800 rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-white via-violet-50/30 to-fuchsia-50/30 dark:from-slate-900 dark:via-violet-950/20 dark:to-slate-900 text-center space-y-4 shadow-sm">
          {!is100Percent && (
            <div className="absolute inset-0 bg-background/80 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center p-6 text-center z-10 space-y-3">
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <Lock className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-black text-sm text-foreground">Certificado Trancado</h4>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Complete todas as aulas, atividades e o simulado final do curso para emitir o seu
                  certificado oficial com código de validação.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-violet-600 dark:text-violet-400">
              PORTAL MUDARCURSO · CONECTINOVE EDUCAÇÃO
            </span>
            <h3 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight">
              Certificado de Conclusão
            </h3>
            <div className="h-0.5 w-16 bg-gradient-to-r from-violet-600 to-pink-500 mx-auto mt-2" />
          </div>

          <p className="text-xs text-muted-foreground">Certificamos para os devidos fins que</p>

          <p className="text-lg sm:text-xl font-black text-violet-700 dark:text-violet-300 underline decoration-violet-300 dark:decoration-violet-700">
            {userName || 'Aluno(a) Concluinte'}
          </p>

          <p className="text-xs sm:text-sm text-foreground/85 max-w-lg mx-auto leading-relaxed">
            concluiu com êxito todas as aulas e atividades práticas do curso{' '}
            <strong className="text-foreground">"{courseTitle}"</strong>, perfazendo uma carga
            horária estimada de <strong className="text-foreground">{courseHours} horas</strong>.
          </p>

          {/* DADOS DE RODAPÉ DO PREVIEW */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-violet-100 dark:border-violet-900/40 text-[11px] text-muted-foreground">
            <div className="flex items-center justify-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-500" />
              <span>Emissão: {issueDateStr}</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-violet-500" />
              <span>Carga: {courseHours} Horas</span>
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-violet-500" />
              <span>{totalLessons} Aulas Dominadas</span>
            </div>
          </div>
        </div>

        {/* AÇÕES */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} className="w-full sm:w-auto">
            Fechar
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={!is100Percent}
            onClick={handlePrintCertificate}
            className="w-full sm:w-auto rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 font-bold gap-2"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir</span>
          </Button>

          <Button
            type="button"
            disabled={!is100Percent || downloading}
            onClick={handleDownloadPdf}
            className="w-full sm:w-auto bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-black rounded-xl gap-2 shadow-md"
          >
            <Download className="h-4 w-4" />
            <span>{downloading ? 'Gerando Certificado...' : 'Baixar Certificado em PDF'}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
