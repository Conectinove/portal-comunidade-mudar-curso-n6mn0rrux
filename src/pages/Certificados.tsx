import { useEffect, useState } from 'react'
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  Printer,
  RotateCcw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState, LoadingState, PageHeader, Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/contexts/AuthContext'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { createPost, listCertificates } from '@/services/community'
import { listUserCourseCertificates } from '@/services/courseCertificatesService'
import { CourseCertificateModal } from '@/components/courses/CourseCertificateModal'
import type { CertificateRecord, CourseCertificateRecord } from '@/types/community'

export default function Certificados() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [certificates, setCertificates] = useState<CertificateRecord[]>([])
  const [courseCertificates, setCourseCertificates] = useState<CourseCertificateRecord[]>([])
  const [selectedCourseCert, setSelectedCourseCert] = useState<CourseCertificateRecord | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sharingId, setSharingId] = useState<string | null>(null)

  useEffect(() => {
    Promise.allSettled([listCertificates(), listUserCourseCertificates(user?.id)])
      .then(([labRes, courseRes]) => {
        if (labRes.status === 'fulfilled') {
          setCertificates(labRes.value || [])
        }
        if (courseRes.status === 'fulfilled') {
          setCourseCertificates(courseRes.value || [])
        }
      })
      .catch(() => toast.error('Não foi possível carregar os certificados.'))
      .finally(() => setLoading(false))
  }, [user?.id])

  const courseCertsOnly = courseCertificates.filter((c) => c.certificate_type !== 'aula')
  const lessonCertsOnly = courseCertificates.filter((c) => c.certificate_type === 'aula')

  const filteredCourseCerts = courseCertsOnly.filter(
    (c) =>
      (c.course_title || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.track || '').toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      (c.student_name || '').toLowerCase().includes(search.toLowerCase()),
  )

  const filteredLessonCerts = lessonCertsOnly.filter(
    (c) =>
      (c.lesson_title || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.course_title || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.track || '').toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      (c.student_name || '').toLowerCase().includes(search.toLowerCase()),
  )

  const filtered = certificates.filter(
    (c) =>
      c.track.toLowerCase().includes(search.toLowerCase()) ||
      c.code.toLowerCase().includes(search.toLowerCase()) ||
      (c.user_name || '').toLowerCase().includes(search.toLowerCase()),
  )

  const totalCertificates = certificates.length + courseCertificates.length
  const totalFiltered = filtered.length + filteredCourseCerts.length + filteredLessonCerts.length

  const handleOpenCourseCert = (cert: CourseCertificateRecord) => {
    setSelectedCourseCert(cert)
    setIsModalOpen(true)
  }

  const handleDownload = (cert: CertificateRecord) => {
    try {
      const issueDate = cert.issued_at
        ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
        : new Date().toLocaleDateString('pt-BR')

      downloadCertificatePdf({
        userName: cert.user_name || user?.name || 'Estudante MudarCurso',
        track: cert.track,
        hours: cert.duration_hours || 10,
        lessonsCount: cert.lessons_count || 5,
        issueDate,
        verificationCode: cert.code,
      })
      toast.success('Certificado baixado com sucesso em PDF! 🎓')
    } catch {
      toast.error('Erro ao gerar arquivo PDF do certificado.')
    }
  }

  const handleCopyLink = (code: string) => {
    const url = `${window.location.origin}/verificar-certificado/${code}`
    void navigator.clipboard.writeText(url)
    toast.success('Link público de validação copiado!', {
      description: 'Qualquer pessoa ou instituição pode validar a autenticidade por esse link.',
    })
  }

  const handlePrintCertificate = (cert: CertificateRecord) => {
    // Abrir janela com diploma oficial formatado para impressão
    const issueDate = cert.issued_at
      ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
      : new Date().toLocaleDateString('pt-BR')
    const student = cert.student_name || cert.user_name || user?.name || 'Estudante'
    const course = cert.course_title || cert.track || 'Curso Oficial'
    const hours = cert.duration_hours || 15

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
  <title>Certificado - ${student}</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 20px; background: #fff; color: #1e1b4b; }
    .cert-frame {
      border: 8px double #6B03ED;
      padding: 32px 48px;
      position: relative;
      background: linear-gradient(145deg, #ffffff 0%, #faf8ff 100%);
      border-radius: 12px;
      min-height: 520px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
    }
    .cert-corner { position: absolute; width: 36px; height: 36px; border: 3px solid #6B03ED; }
    .tl { top: 10px; left: 10px; border-right: none; border-bottom: none; }
    .tr { top: 10px; right: 10px; border-left: none; border-bottom: none; }
    .bl { bottom: 10px; left: 10px; border-right: none; border-top: none; }
    .br { bottom: 10px; right: 10px; border-left: none; border-top: none; }
    .header-logo { font-size: 24px; font-weight: 900; letter-spacing: 2px; color: #6B03ED; margin-bottom: 8px; text-transform: uppercase; }
    .cert-title { font-size: 32px; font-weight: 900; letter-spacing: 4px; text-transform: uppercase; color: #6B03ED; margin: 4px 0; }
    .cert-subtitle { font-size: 13px; letter-spacing: 2px; text-transform: uppercase; color: #64748b; margin-bottom: 24px; }
    .cert-body { font-size: 15px; line-height: 1.8; color: #334155; max-width: 760px; margin: 0 auto 20px; }
    .student-name { font-size: 28px; font-weight: 900; color: #0f172a; display: block; margin: 10px 0; border-bottom: 2px solid #6B03ED; padding-bottom: 4px; }
    .code-box { display: inline-block; padding: 6px 14px; background: #f3e8ff; border-radius: 8px; font-family: monospace; font-size: 13px; font-weight: 900; color: #6B03ED; margin-top: 10px; }
    .signatures { display: flex; justify-content: space-around; margin-top: 30px; }
    .sign-box { width: 220px; text-align: center; }
    .sign-line { border-top: 1.5px solid #64748b; margin-bottom: 6px; }
    .sign-role { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: 700; }
  </style>
</head>
<body>
  <div class="cert-frame">
    <div class="cert-corner tl"></div><div class="cert-corner tr"></div>
    <div class="cert-corner bl"></div><div class="cert-corner br"></div>
    <div>
      <div class="header-logo">PORTAL COMUNIDADE MUDARCURSO · CONECTINOVE</div>
      <div class="cert-title">Certificado de Conclusão</div>
      <div class="cert-subtitle">Reconhecimento Acadêmico & Formação Profissional</div>
      <div class="cert-body">
        Certificamos com distinção que
        <span class="student-name">${student}</span>
        concluiu com êxito todas as etapas teórico-práticas do programa de capacitação
        <strong style="color: #6B03ED; font-size: 18px;">${course}</strong>,
        com carga horária oficial estimada de <strong>${hours} horas</strong> de imersão técnica,
        cumprindo integralmente os requisitos pedagógicos exigidos.
      </div>
      <div class="code-box">Código de Autenticidade: ${cert.code}</div>
    </div>
    <div>
      <p style="font-size: 12px; color: #64748b; margin-bottom: 16px;">
        Emitido em ${issueDate}. Válido em todo território nacional via /verificar-certificado/${cert.code}.
      </p>
      <div class="signatures">
        <div class="sign-box">
          <div class="sign-line"></div>
          <strong style="font-size: 12px;">Prof. Ronaldo Barreto</strong>
          <div class="sign-role">Coordenação Pedagógica</div>
        </div>
        <div class="sign-box">
          <div class="sign-line"></div>
          <strong style="font-size: 12px;">Direção Geral</strong>
          <div class="sign-role">Comunidade MudarCurso</div>
        </div>
      </div>
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 400);
    };
  </script>
</body>
</html>
    `)
    printWin.document.close()
  }

  const handleShareOnFeed = async (cert: CertificateRecord) => {
    if (!user) {
      toast.error('Faça login para compartilhar no feed.')
      return
    }
    setSharingId(cert.id)
    try {
      const message = `🏆 Concluí a trilha ${cert.track} e recebi meu certificado oficial! Muito feliz em dar mais esse passo no Planner 360 e compartilhar com a Comunidade MudarCurso. 🎓✨`
      await createPost(message, undefined, false, {
        post_type: 'certificate',
        certificate: cert.id,
        certificate_code: cert.code,
        certificate_track: cert.track,
      })
      toast.success('Certificado compartilhado no Feed com sucesso! 🎉', {
        action: {
          label: 'Ver no Feed',
          onClick: () => navigate('/comunidade/feed'),
        },
      })
    } catch {
      toast.error('Não foi possível compartilhar no feed agora.')
    } finally {
      setSharingId(null)
    }
  }

  if (loading) return <LoadingState label="Carregando seus certificados emitidos..." />

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="RECONHECIMENTO & CONQUISTAS"
        title="Meus Certificados"
        description="Acompanhe todas as trilhas dominadas na Sala de Aula da Comunidade MudarCurso, baixe seus comprovantes em PDF e compartilhe seu código público de validação."
        action={
          <div className="flex items-center gap-2">
            <Link to="/comunidade/sala-de-aula">
              <Button
                variant="outline"
                className="rounded-full text-xs font-bold border-violet-200"
              >
                <GraduationCap className="mr-1.5 h-4 w-4 text-violet-600" />
                Ir para Sala de Aula
              </Button>
            </Link>
            <span className="soft-badge">
              <ShieldCheck className="mr-1 h-3.5 w-3.5 text-emerald-600" />
              Validação Digital Pública
            </span>
          </div>
        }
      />

      {/* Banner de resumo */}
      <Surface className="overflow-hidden p-5 sm:p-6 bg-gradient-to-br from-violet-500/10 via-pink-500/5 to-transparent border-violet-100 dark:border-violet-900/50">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <Award className="h-6 w-6" />
            </div>
            <div>
              <p className="overline">HISTÓRICO ACADÊMICO</p>
              <h2 className="text-xl font-black">
                {totalCertificates}{' '}
                {totalCertificates === 1 ? 'Certificado emitido' : 'Certificados emitidos'}
              </h2>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <span className="text-xs font-bold text-muted-foreground block">
              Emitidos para:{' '}
              <strong className="text-foreground">{user?.name || 'Estudante'}</strong>
            </span>
            <span className="text-[11px] text-violet-600 font-extrabold dark:text-violet-400">
              Autenticidade verificável em tempo real 24/7
            </span>
          </div>
        </div>
      </Surface>

      {/* Barra de busca */}
      {totalCertificates > 0 && (
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por curso, trilha, código de validação..."
            className="pl-10 h-10 rounded-full border-violet-200 bg-background text-sm"
          />
        </div>
      )}

      {/* Lista de Certificados */}
      {totalCertificates === 0 ? (
        <EmptyState
          icon={<GraduationCap />}
          title="Você ainda não emitiu nenhum certificado"
          description="Conclua 100% das aulas de um curso ou de uma trilha na Sala de Aula para liberar e emitir seu certificado oficial de conclusão."
          action={
            <Link to="/comunidade/sala-de-aula">
              <Button className="gradient-button rounded-full px-6">
                <Sparkles className="mr-1.5 h-4 w-4" />
                Explorar Cursos na Sala de Aula
              </Button>
            </Link>
          }
        />
      ) : totalFiltered === 0 ? (
        <Surface className="p-8 text-center space-y-2">
          <h3 className="font-bold">Nenhum certificado encontrado para "{search}"</h3>
          <p className="text-xs text-muted-foreground">Tente buscar por outro termo.</p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSearch('')}
            className="rounded-full text-xs"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Limpar busca
          </Button>
        </Surface>
      ) : (
        <div className="space-y-6">
          {/* Seção 1: Certificados de Cursos Oficiais */}
          {filteredCourseCerts.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
                  Certificados de Conclusão de Curso ({filteredCourseCerts.length})
                </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {filteredCourseCerts.map((cert) => {
                  const dateStr =
                    cert.issued_at || cert.created
                      ? new Date(cert.issued_at || cert.created).toLocaleDateString('pt-BR')
                      : 'Data não informada'

                  return (
                    <Surface
                      key={cert.id}
                      className="overflow-hidden p-5 flex flex-col justify-between border-violet-200 transition hover:border-violet-400 dark:border-white/10 dark:hover:border-violet-600 shadow-sm bg-gradient-to-br from-violet-50/40 via-background to-background"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 border-b border-violet-100 pb-3 dark:border-violet-900/40">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
                              <GraduationCap className="h-4 w-4" />
                            </span>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 block">
                                CURSO CONCLUÍDO
                              </span>
                              <h3 className="text-base font-black text-foreground">
                                {cert.course_title || 'Curso MudarCurso'}
                              </h3>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Válido
                          </span>
                        </div>

                        <div className="mt-3.5 space-y-1.5 text-xs text-muted-foreground">
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-violet-500" />
                            <span>
                              Emitido em: <strong className="text-foreground">{dateStr}</strong>
                            </span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 text-violet-500" />
                            <span>
                              Carga horária:{' '}
                              <strong className="text-foreground">
                                {cert.duration_hours || 15} horas
                              </strong>
                              {cert.instructor_name && (
                                <span className="ml-1 text-muted-foreground">
                                  · Instrutor: {cert.instructor_name}
                                </span>
                              )}
                            </span>
                          </p>
                          <div className="mt-3 rounded-xl bg-violet-50/80 p-2.5 dark:bg-white/5 border border-violet-100 dark:border-white/5">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Código de Verificação Oficial
                            </span>
                            <code className="text-xs font-mono font-black text-violet-700 dark:text-violet-300 select-all">
                              {cert.code}
                            </code>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-violet-100 dark:border-violet-900/40 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleOpenCourseCert(cert)}
                            className="gradient-button rounded-full px-3 text-xs font-bold"
                          >
                            <Award className="mr-1.5 h-3.5 w-3.5" />
                            Visualizar / Baixar
                          </Button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopyLink(cert.code)}
                            className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                          >
                            <Copy className="mr-1 h-3.5 w-3.5" />
                            Copiar Link
                          </Button>
                          <Link to={`/verificar-certificado/${cert.code}`} target="_blank">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="rounded-full text-xs font-bold text-violet-600 hover:bg-violet-50 dark:text-violet-400"
                              title="Verificar autenticidade no Portal de Validação"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </Surface>
                  )
                })}
              </div>
            </div>
          )}

          {/* Seção Nova: Certificados de Aulas */}
          {filteredLessonCerts.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
                  Certificados de Aulas Concluídas ({filteredLessonCerts.length})
                </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {filteredLessonCerts.map((cert) => {
                  const dateStr =
                    cert.issued_at || cert.created
                      ? new Date(cert.issued_at || cert.created).toLocaleDateString('pt-BR')
                      : 'Data não informada'

                  return (
                    <Surface
                      key={cert.id}
                      className="overflow-hidden p-5 flex flex-col justify-between border-amber-200 transition hover:border-amber-400 dark:border-white/10 dark:hover:border-amber-600 shadow-sm bg-gradient-to-br from-amber-50/40 via-background to-background"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 border-b border-amber-100 pb-3 dark:border-amber-900/40">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
                              <Award className="h-4 w-4" />
                            </span>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
                                AULA DOMINADA
                              </span>
                              <h3 className="text-base font-black text-foreground">
                                {cert.lesson_title || 'Aula Concluída'}
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                {cert.course_title || 'Curso MudarCurso'}
                              </p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Válido
                          </span>
                        </div>

                        <div className="mt-3.5 space-y-1.5 text-xs text-muted-foreground">
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-amber-500" />
                            <span>
                              Emitido em: <strong className="text-foreground">{dateStr}</strong>
                            </span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 text-amber-500" />
                            <span>
                              Carga estimada:{' '}
                              <strong className="text-foreground">
                                {cert.duration_hours || 1} hora
                              </strong>
                              {cert.track && (
                                <span className="ml-1 text-muted-foreground">
                                  · Trilha: {cert.track}
                                </span>
                              )}
                            </span>
                          </p>
                          <div className="mt-3 rounded-xl bg-amber-50/80 p-2.5 dark:bg-white/5 border border-amber-100 dark:border-white/5">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Código de Verificação da Aula
                            </span>
                            <code className="text-xs font-mono font-black text-amber-700 dark:text-amber-300 select-all">
                              {cert.code}
                            </code>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-amber-100 dark:border-amber-900/40 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleOpenCourseCert(cert)}
                            className="bg-amber-600 hover:bg-amber-700 text-white rounded-full px-3 text-xs font-bold"
                          >
                            <Award className="mr-1.5 h-3.5 w-3.5" />
                            Visualizar / Baixar
                          </Button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopyLink(cert.code)}
                            className="rounded-full text-xs font-bold border-amber-200 hover:bg-amber-50 dark:border-amber-800"
                          >
                            <Copy className="mr-1 h-3.5 w-3.5" />
                            Copiar Link
                          </Button>
                          <Link to={`/verificar-certificado/${cert.code}`} target="_blank">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="rounded-full text-xs font-bold text-amber-600 hover:bg-amber-50 dark:text-amber-400"
                              title="Verificar autenticidade no Portal de Validação"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </Surface>
                  )
                })}
              </div>
            </div>
          )}

          {/* Seção 2: Certificados de Trilhas do Laboratório */}
          {filtered.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-pink-600" />
                <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
                  Certificados de Trilhas do Laboratório ({filtered.length})
                </h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {filtered.map((cert) => {
                  const dateStr = cert.issued_at
                    ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
                    : 'Data não informada'

                  return (
                    <Surface
                      key={cert.id}
                      className="overflow-hidden p-5 flex flex-col justify-between border-violet-100/80 transition hover:border-violet-300 dark:border-white/5 dark:hover:border-violet-700 shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 border-b border-violet-100 pb-3 dark:border-violet-900/40">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300">
                              <Award className="h-4 w-4" />
                            </span>
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-pink-600 dark:text-pink-400 block">
                                CERTIFICAÇÃO OFICIAL
                              </span>
                              <h3 className="text-base font-black text-foreground">
                                {cert.course_title || cert.track}
                              </h3>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Válido
                          </span>
                        </div>

                        <div className="mt-3.5 space-y-1.5 text-xs text-muted-foreground">
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 text-violet-500" />
                            <span>
                              Emitido em: <strong className="text-foreground">{dateStr}</strong>
                            </span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 text-violet-500" />
                            <span>
                              Carga horária:{' '}
                              <strong className="text-foreground">
                                {cert.duration_hours || 10} horas
                              </strong>{' '}
                              ({cert.lessons_count || 5} aulas dominadas)
                            </span>
                          </p>
                          <div className="mt-3 rounded-xl bg-violet-50/70 p-2.5 dark:bg-white/5 border border-violet-100 dark:border-white/5">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Código Único de Validação
                            </span>
                            <code className="text-xs font-mono font-black text-violet-700 dark:text-violet-300 select-all">
                              {cert.code}
                            </code>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pt-3 border-t border-violet-100 dark:border-violet-900/40 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleDownload(cert)}
                            className="gradient-button rounded-full px-3 text-xs font-bold"
                          >
                            <Download className="mr-1.5 h-3.5 w-3.5" />
                            Baixar PDF
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePrintCertificate(cert)}
                            className="rounded-full px-3 text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                          >
                            <Printer className="mr-1.5 h-3.5 w-3.5" />
                            Imprimir
                          </Button>

                          <Button
                            size="sm"
                            variant="outline"
                            disabled={sharingId === cert.id}
                            onClick={() => handleShareOnFeed(cert)}
                            className="rounded-full text-xs font-bold border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-900 dark:text-pink-300"
                            title="Criar post no Feed com card comemorativo"
                          >
                            <Share2 className="mr-1.5 h-3.5 w-3.5 text-pink-500" />
                            {sharingId === cert.id ? 'Compartilhando...' : 'Compartilhar no Feed'}
                          </Button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCopyLink(cert.code)}
                            className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                          >
                            <Copy className="mr-1 h-3.5 w-3.5" />
                            Copiar Link
                          </Button>
                          <Link to={`/verificar-certificado/${cert.code}`} target="_blank">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="rounded-full text-xs font-bold text-violet-600 hover:bg-violet-50 dark:text-violet-400"
                              title="Verificar autenticidade no Portal de Validação"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </Surface>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de Certificado de Curso */}
      <CourseCertificateModal
        open={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedCourseCert(null)
        }}
        certificate={selectedCourseCert}
      />
    </div>
  )
}
