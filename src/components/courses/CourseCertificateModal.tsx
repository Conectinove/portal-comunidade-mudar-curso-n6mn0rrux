import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Award,
  Download,
  CheckCircle2,
  Calendar,
  Clock,
  ExternalLink,
  Copy,
  Printer,
  ShieldCheck,
  UserCheck,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { QRCodeRenderer } from '@/components/common/QRCodeRenderer'
import { trackCertificateConversion } from '@/services/certificateTrackingService'
import type { CourseCertificateRecord } from '@/types/community'

export interface CourseCertificateModalProps {
  open: boolean
  onClose: () => void
  certificate: CourseCertificateRecord | null
}

/**
 * Paleta de cores oficial por trilha conforme memória do projeto:
 * - Marketing: #ec4899 (Pink)
 * - Informática: #6366f1 (Indigo)
 * - Redação: #f59e0b (Amber)
 * - Concursos: #0ea5e9 (Sky)
 * - Demais: #8b5cf6 (Purple)
 */
export function getTrackColor(trackName?: string): {
  hex: string
  bgSoft: string
  borderSoft: string
  textClass: string
  label: string
} {
  const norm = (trackName || '').toLowerCase()
  if (norm.includes('marketing') || norm.includes('vendas') || norm.includes('afiliado')) {
    return {
      hex: '#ec4899',
      bgSoft: 'bg-pink-500/10',
      borderSoft: 'border-pink-500/30',
      textClass: 'text-pink-600 dark:text-pink-400',
      label: 'Marketing & Vendas',
    }
  }
  if (
    norm.includes('informática') ||
    norm.includes('informatica') ||
    norm.includes('word') ||
    norm.includes('excel') ||
    norm.includes('ti')
  ) {
    return {
      hex: '#6366f1',
      bgSoft: 'bg-indigo-500/10',
      borderSoft: 'border-indigo-500/30',
      textClass: 'text-indigo-600 dark:text-indigo-400',
      label: 'Informática Essencial',
    }
  }
  if (
    norm.includes('redação') ||
    norm.includes('redacao') ||
    norm.includes('1000') ||
    norm.includes('enem')
  ) {
    return {
      hex: '#f59e0b',
      bgSoft: 'bg-amber-500/10',
      borderSoft: 'border-amber-500/30',
      textClass: 'text-amber-600 dark:text-amber-400',
      label: 'Redação Nota 1000',
    }
  }
  if (norm.includes('concurso') || norm.includes('serpro') || norm.includes('planner')) {
    return {
      hex: '#0ea5e9',
      bgSoft: 'bg-sky-500/10',
      borderSoft: 'border-sky-500/30',
      textClass: 'text-sky-600 dark:text-sky-400',
      label: 'Concursos Públicos',
    }
  }
  return {
    hex: '#8b5cf6',
    bgSoft: 'bg-violet-500/10',
    borderSoft: 'border-violet-500/30',
    textClass: 'text-violet-600 dark:text-violet-400',
    label: trackName || 'Trilha Profissional',
  }
}

export function CourseCertificateModal({
  open,
  onClose,
  certificate,
}: CourseCertificateModalProps) {
  const [downloading, setDownloading] = useState(false)

  // Disparo de conversão quando o modal é aberto com um certificado
  useEffect(() => {
    if (open && certificate?.code) {
      trackCertificateConversion({
        certificateCode: certificate.code,
        courseId: certificate.course,
        courseTitle: certificate.course_title,
        durationHours: certificate.duration_hours,
        studentName: certificate.student_name,
      })
    }
  }, [open, certificate])

  if (!certificate) return null

  const isLessonCert = certificate.certificate_type === 'aula' || Boolean(certificate.lesson)
  const studentName = certificate.student_name || 'Aluno MudarCurso'
  const courseTitle = certificate.course_title || 'Formação Profissional'
  const lessonTitle = certificate.lesson_title || 'Aula Concluída'
  const instructor = certificate.instructor_name || 'Prof. Ronaldo Barreto'
  const duration = certificate.duration_hours || (isLessonCert ? 1 : 10)
  const trackInfo = getTrackColor(certificate.track)
  const code = certificate.code

  const issueDateFormatted = certificate.issued_at
    ? new Date(certificate.issued_at).toLocaleDateString('pt-BR')
    : new Date().toLocaleDateString('pt-BR')

  const validationUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/verificar-certificado/${code}`
      : `https://www.mudarcurso.com.br/verificar-certificado/${code}`

  const handleDownloadPdf = async () => {
    setDownloading(true)
    try {
      await downloadCertificatePdf({
        userName: studentName,
        track: isLessonCert ? `${courseTitle} - ${lessonTitle}` : courseTitle,
        hours: duration,
        lessonsCount: (certificate.metadata as any)?.lessonsCount || (isLessonCert ? 1 : 10),
        issueDate: issueDateFormatted,
        verificationCode: code,
      })
      toast.success('Certificado baixado em PDF com sucesso! 🎓')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao gerar PDF do certificado.')
    } finally {
      setDownloading(false)
    }
  }

  const handleCopyLink = () => {
    void navigator.clipboard.writeText(validationUrl)
    toast.success('Link público de validação copiado!', {
      description: 'Qualquer pessoa ou empresa pode autenticar este certificado.',
    })
  }

  const handlePrint = () => {
    // Sanitização de strings para evitar quebra no HTML da impressão
    const safeStudent = studentName.replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const safeCourse = courseTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;')
    const safeInstructor = instructor.replace(/</g, '&lt;').replace(/>/g, '&gt;')

    const printWin = window.open('', '_blank')
    if (!printWin) {
      window.print()
      return
    }

    printWin.document.write(`
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Certificado - ${safeStudent}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      padding: 16px;
      background: #ffffff;
      color: #0f172a;
    }
    .cert-frame {
      border: 8px double ${trackInfo.hex};
      padding: 32px 44px;
      position: relative;
      background: linear-gradient(145deg, #ffffff 0%, #faf8ff 100%);
      border-radius: 12px;
      min-height: 520px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
    }
    .cert-corner { position: absolute; width: 36px; height: 36px; border: 3px solid ${trackInfo.hex}; }
    .tl { top: 10px; left: 10px; border-right: none; border-bottom: none; }
    .tr { top: 10px; right: 10px; border-left: none; border-bottom: none; }
    .bl { bottom: 10px; left: 10px; border-right: none; border-top: none; }
    .br { bottom: 10px; right: 10px; border-left: none; border-top: none; }
    .header-logo { font-size: 16px; font-weight: 900; letter-spacing: 2px; color: ${trackInfo.hex}; margin-bottom: 6px; text-transform: uppercase; }
    .cert-title { font-size: 32px; font-weight: 900; letter-spacing: 3px; text-transform: uppercase; color: ${trackInfo.hex}; margin: 4px 0; }
    .cert-subtitle { font-size: 12px; letter-spacing: 2px; text-transform: uppercase; color: #64748b; margin-bottom: 20px; font-weight: 700; }
    .cert-body { font-size: 15px; line-height: 1.8; color: #334155; max-width: 820px; margin: 0 auto 16px; }
    .student-name { font-size: 28px; font-weight: 900; color: #0f172a; display: block; margin: 10px 0; border-bottom: 2px solid ${trackInfo.hex}; padding-bottom: 4px; }
    .code-box { display: inline-block; padding: 6px 14px; background: #f3e8ff; border-radius: 8px; font-family: monospace; font-size: 13px; font-weight: 900; color: ${trackInfo.hex}; margin-top: 8px; border: 1px solid ${trackInfo.hex}40; }
    .signatures { display: flex; justify-content: space-around; margin-top: 28px; }
    .sign-box { width: 220px; text-align: center; }
    .sign-line { border-top: 1.5px solid #64748b; margin-bottom: 6px; }
    .sign-role { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: 700; }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="cert-frame">
    <div class="cert-corner tl"></div><div class="cert-corner tr"></div>
    <div class="cert-corner bl"></div><div class="cert-corner br"></div>
    <div>
      <div class="header-logo">PORTAL COMUNIDADE MUDARCURSO · CONECTINOVE</div>
      <div class="cert-title">Certificado de Conclusão</div>
      <div class="cert-subtitle">Reconhecimento Acadêmico &amp; Formação Profissional</div>
      <div class="cert-body">
        Certificamos com distinção que
        <span class="student-name">${safeStudent}</span>
        concluiu com êxito todas as etapas teórico-práticas do curso
        <strong style="color: ${trackInfo.hex}; font-size: 18px;">${safeCourse}</strong>,
        com carga horária oficial estimada de <strong>${duration} horas</strong> de imersão técnica,
        cumprindo integralmente os requisitos pedagógicos exigidos.
      </div>
      <div class="code-box">Código de Autenticidade: ${code}</div>
    </div>
    <div>
      <p style="font-size: 11px; color: #64748b; margin-bottom: 12px;">
        Emitido em ${issueDateFormatted}. Autenticidade verificável publicamente em ${validationUrl}.
      </p>
      <div class="signatures">
        <div class="sign-box">
          <div class="sign-line"></div>
          <strong style="font-size: 12px;">${safeInstructor}</strong>
          <div class="sign-role">Instrutor Responsável</div>
        </div>
        <div class="sign-box">
          <div class="sign-line"></div>
          <strong style="font-size: 12px;">Direção Acadêmica</strong>
          <div class="sign-role">Comunidade MudarCurso</div>
        </div>
      </div>
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 300);
    };
  </script>
</body>
</html>
    `)
    printWin.document.close()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden bg-background border-border sm:rounded-3xl shadow-2xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Certificado de Conclusão - {courseTitle}</DialogTitle>
          <DialogDescription>
            Visualização oficial do certificado emitido para {studentName}
          </DialogDescription>
        </DialogHeader>

        {/* Topo com gradiente da trilha */}
        <div
          className="p-6 sm:p-8 text-white relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${trackInfo.hex} 0%, #1e1b4b 100%)`,
          }}
        >
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Award className="w-48 h-48" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-black uppercase tracking-wider text-white border border-white/20">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Certificado Oficial de Conclusão</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {isLessonCert ? lessonTitle : courseTitle}
              </h2>
              <p className="text-xs text-white/80">
                {isLessonCert ? `Curso: ${courseTitle} · ` : ''}
                {trackInfo.label} · Carga Horária: {duration}h · Instrutor: {instructor}
              </p>
            </div>

            <Badge className="bg-white/20 text-white border-white/30 text-xs font-bold py-1 px-3">
              <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
              100% Concluído
            </Badge>
          </div>
        </div>

        {/* Visual do Diploma estilizado */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto">
          <div
            className="p-6 sm:p-8 rounded-3xl border-2 relative bg-card text-card-foreground shadow-sm space-y-6"
            style={{ borderColor: `${trackInfo.hex}40` }}
          >
            {/* Selo MudarCurso & Cabeçalho */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500">
                <Award className="w-6 h-6" />
              </div>
              <p className="text-[11px] font-mono font-bold tracking-widest text-muted-foreground uppercase">
                PORTAL COMUNIDADE MUDARCURSO · CONECTINOVE
              </p>
              <h3
                className="text-xl sm:text-2xl font-black uppercase tracking-wide"
                style={{ color: trackInfo.hex }}
              >
                Certificado de Conclusão
              </h3>
            </div>

            {/* Texto de Outorga */}
            <div className="text-center space-y-2 max-w-xl mx-auto">
              <p className="text-xs text-muted-foreground">Certificamos para os devidos fins que</p>
              <h4
                className="text-2xl sm:text-3xl font-black text-foreground tracking-tight border-b-2 pb-2 inline-block px-4"
                style={{ borderColor: trackInfo.hex }}
              >
                {studentName}
              </h4>
              <p className="text-xs text-muted-foreground pt-2 leading-relaxed">
                {isLessonCert ? (
                  <>
                    concluiu com êxito os estudos e exercícios da aula{' '}
                    <strong className="text-foreground font-bold">{lessonTitle}</strong> do curso{' '}
                    <strong className="text-foreground font-bold">{courseTitle}</strong>, com carga
                    horária de{' '}
                    <strong className="text-foreground font-bold">
                      {duration} hora{duration > 1 ? 's' : ''}
                    </strong>
                    , atendendo aos critérios de participação e aproveitamento.
                  </>
                ) : (
                  <>
                    concluiu com êxito todas as aulas e atividades práticas do curso{' '}
                    <strong className="text-foreground font-bold">{courseTitle}</strong>, com carga
                    horária de{' '}
                    <strong className="text-foreground font-bold">{duration} horas</strong>,
                    atendendo a todos os critérios pedagógicos da Comunidade MudarCurso.
                  </>
                )}
              </p>
            </div>

            {/* Metadados e QR Code */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-muted/40 border border-border text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground block flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Data de Emissão
                </span>
                <strong className="text-foreground font-black block">{issueDateFormatted}</strong>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground block flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Carga Horária Oficial
                </span>
                <strong className="text-foreground font-black block">{duration} horas</strong>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground block flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Instrutor
                </span>
                <strong className="text-foreground font-bold block truncate">{instructor}</strong>
              </div>
            </div>

            {/* Bloco de Código e QR Code */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-50/50 to-pink-50/50 dark:from-violet-950/20 dark:to-pink-950/20 border border-border flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1 text-center sm:text-left">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-center sm:justify-start gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Código de Autenticação Digital
                </span>
                <code
                  className="text-base font-mono font-black select-all block"
                  style={{ color: trackInfo.hex }}
                >
                  {code}
                </code>
                <p className="text-[11px] text-muted-foreground">
                  Validável publicamente em mudarcurso.com.br/verificar-certificado
                </p>
              </div>

              <div className="p-2 rounded-2xl bg-white shadow-xs border border-slate-200 shrink-0">
                <QRCodeRenderer value={validationUrl} size={64} />
              </div>
            </div>
          </div>

          {/* Ações: Baixar PDF, Imprimir, Copiar Link */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-bold"
                onClick={handleCopyLink}
              >
                <Copy className="w-3.5 h-3.5 mr-1.5" />
                Copiar Link
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-bold"
                onClick={handlePrint}
              >
                <Printer className="w-3.5 h-3.5 mr-1.5" />
                Imprimir
              </Button>
              <a
                href={validationUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold px-2 py-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Ver validação
              </a>
            </div>

            <Button
              className="gradient-button rounded-xl text-xs font-black px-5 shadow-md"
              disabled={downloading}
              onClick={handleDownloadPdf}
            >
              <Download className="w-4 h-4 mr-1.5" />
              {downloading ? 'Gerando PDF...' : 'Baixar PDF Oficial'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
