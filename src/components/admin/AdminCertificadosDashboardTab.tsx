import { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Link } from 'react-router-dom'
import {
  Award,
  Calendar,
  Users,
  Search,
  RefreshCw,
  Copy,
  ExternalLink,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Clock,
  Printer,
  FileText,
  ShieldCheck,
  CheckCircle2,
  BarChart3,
  SlidersHorizontal,
  Mail,
  MailCheck,
  AlertCircle,
  MessageCircle,
  Settings,
  FlaskConical,
  BookOpen,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { CourseCertificateModal } from '@/components/courses/CourseCertificateModal'
import { CertificadosPdfExportButton } from '@/components/admin/CertificadosPdfExportButton'
import type { CourseCertificateRecord } from '@/types/community'

export interface AdminCertificadosDashboardTabProps {
  onNavigateToMarketing?: () => void
}

type EmailSendResult = {
  success: boolean
  email_sent?: boolean
  email_error?: string
  code?: string
  new_certificate?: boolean
}

type SimulateCompletionResult = {
  success: boolean
  simulation_only?: boolean
  will_trigger: boolean
  delivery_mode: string
  already_issued: boolean
  total_lessons: number
  completed_lessons: number
  message: string
}

type WhatsAppSendResult = {
  success: boolean
  error?:
    | 'not_configured'
    | 'student_phone_missing'
    | 'connector_error'
    | 'connector_exception'
    | string
  message?: string
  code?: string
  to?: string
}

interface TopCourseStat {
  courseTitle: string
  count: number
  track?: string
}

export function AdminCertificadosDashboardTab({
  onNavigateToMarketing,
}: AdminCertificadosDashboardTabProps) {
  const [certificates, setCertificates] = useState<CourseCertificateRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [trackFilter, setTrackFilter] = useState('all')
  const [courseFilter, setCourseFilter] = useState('all')
  const [selectedCertificate, setSelectedCertificate] = useState<CourseCertificateRecord | null>(
    null,
  )
  const [previewModalOpen, setPreviewModalOpen] = useState(false)

  const loadCertificates = async () => {
    setLoading(true)
    try {
      // Busca até 500 certificados recentes
      const records = await pb.collection('course_certificates').getList(1, 500, {
        sort: '-issued_at,-created',
        requestKey: null,
      })
      setCertificates(records.items as unknown as CourseCertificateRecord[])
    } catch (err) {
      console.error('[AdminCertificadosDashboardTab] Erro ao carregar certificados:', err)
      toast.error('Erro ao carregar dados de emissão de certificados.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCertificates()
  }, [])

  // Métricas calculadas em tempo real com base nos registros reais
  const stats = useMemo(() => {
    const totalIssued = certificates.length
    const now = new Date().getTime()
    const ms7Days = 7 * 24 * 60 * 60 * 1000
    const ms30Days = 30 * 24 * 60 * 60 * 1000

    let last7Days = 0
    let last30Days = 0
    const distinctStudents = new Set<string>()
    const courseCountMap: Record<string, { count: number; track?: string }> = {}

    for (const cert of certificates) {
      const issuedTime = cert.issued_at
        ? new Date(cert.issued_at).getTime()
        : new Date(cert.created).getTime()
      const diff = now - issuedTime

      if (diff <= ms7Days) last7Days++
      if (diff <= ms30Days) last30Days++

      if (cert.user) {
        distinctStudents.add(cert.user)
      } else if (cert.student_name) {
        distinctStudents.add(cert.student_name.toLowerCase().trim())
      }

      const cTitle = cert.course_title || 'Sem título'
      if (!courseCountMap[cTitle]) {
        courseCountMap[cTitle] = { count: 0, track: cert.track }
      }
      courseCountMap[cTitle].count++
    }

    const topCourses: TopCourseStat[] = Object.entries(courseCountMap)
      .map(([courseTitle, data]) => ({
        courseTitle,
        count: data.count,
        track: data.track,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    return {
      totalIssued,
      last7Days,
      last30Days,
      distinctStudentsCount: distinctStudents.size,
      topCourses,
    }
  }, [certificates])

  // Lista de trilhas únicas para filtro
  const availableTracks = useMemo(() => {
    const set = new Set<string>()
    certificates.forEach((c) => {
      if (c.track) set.add(c.track)
    })
    return Array.from(set)
  }, [certificates])

  // Lista de cursos únicos (por id) para o filtro por curso
  const availableCourses = useMemo(() => {
    const map = new Map<string, string>()
    certificates.forEach((c) => {
      const id = c.course || ''
      if (!id) return
      if (!map.has(id)) map.set(id, c.course_title || 'Curso sem título')
    })
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }))
  }, [certificates])

  // Certificados filtrados por busca, trilha e curso
  const filteredCertificates = useMemo(() => {
    const term = searchTerm.toLowerCase().trim()
    return certificates.filter((c) => {
      const matchesSearch =
        !term ||
        (c.student_name || '').toLowerCase().includes(term) ||
        (c.course_title || '').toLowerCase().includes(term) ||
        (c.code || '').toLowerCase().includes(term)
      const matchesTrack =
        trackFilter === 'all' || (c.track || '').toLowerCase() === trackFilter.toLowerCase()
      const matchesCourse = courseFilter === 'all' || c.course === courseFilter
      return matchesSearch && matchesTrack && matchesCourse
    })
  }, [certificates, searchTerm, trackFilter, courseFilter])

  const handleCopyCode = (code: string) => {
    void navigator.clipboard.writeText(code)
    toast.success(`Código ${code} copiado!`)
  }

  const handleOpenCertificate = (cert: CourseCertificateRecord) => {
    setSelectedCertificate(cert)
    setPreviewModalOpen(true)
  }

  // Envio manual de e-mail ao aluno (rota admin /backend/v1/certificates/send).
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null)
  const handleSendEmail = async (cert: CourseCertificateRecord) => {
    if (sendingEmailId) return
    if (!cert.user || !cert.course) {
      toast.error('Certificado sem aluno ou curso vinculado — não é possível enviar o e-mail.')
      return
    }
    setSendingEmailId(cert.id)
    try {
      const res = await pb.send<EmailSendResult>('/backend/v1/certificates/send', {
        method: 'POST',
        body: { user_id: cert.user, course_id: cert.course },
      })
      if (res.email_sent) {
        toast.success(
          cert.emailed_at
            ? `E-mail do certificado ${res.code || cert.code} reenviado ao aluno!`
            : `E-mail com o certificado ${res.code || cert.code} enviado ao aluno!`,
        )
        await loadCertificates()
      } else {
        toast.error(res.email_error || 'Falha ao enviar o e-mail ao aluno.')
      }
    } catch (err: any) {
      console.error('[AdminCertificadosDashboardTab] Erro no envio manual:', err)
      toast.error(err?.message || 'Erro ao enviar o e-mail do certificado.')
    } finally {
      setSendingEmailId(null)
    }
  }

  // Envio do link do certificado por WhatsApp (rota admin /backend/v1/certificates/whatsapp).
  // Nunca finge sucesso: em success:false mostra a message do hook — e quando o
  // problema é configuração (whatsapp_config) ou telefone do aluno, aponta o caminho.
  const [sendingWhatsId, setSendingWhatsId] = useState<string | null>(null)
  const handleSendWhatsApp = async (cert: CourseCertificateRecord) => {
    if (sendingWhatsId) return
    setSendingWhatsId(cert.id)
    try {
      const res = await pb.send<WhatsAppSendResult>('/backend/v1/certificates/whatsapp', {
        method: 'POST',
        body: { certificate_id: cert.id },
      })
      if (res.success) {
        toast.success(
          res.message || `Link do certificado ${res.code || cert.code} enviado por WhatsApp!`,
        )
      } else {
        const errMsg = res.message || 'O WhatsApp não confirmou o envio do certificado.'
        if (res.error === 'not_configured' || res.error === 'student_phone_missing') {
          toast.error(errMsg, {
            duration: 10000,
            description:
              res.error === 'not_configured'
                ? 'Configure o WhatsApp em /configuracoes → Integrações e tente novamente.'
                : 'O aluno precisa cadastrar o telefone no Perfil (campo WhatsApp) antes do envio.',
            action: {
              label: 'Ir para /configuracoes',
              onClick: () => {
                window.location.href = '/configuracoes'
              },
            },
          })
        } else {
          toast.error(errMsg, { duration: 10000 })
        }
      }
    } catch (err: any) {
      console.error('[AdminCertificadosDashboardTab] Erro no envio por WhatsApp:', err)
      toast.error(err?.message || 'Erro ao enviar o certificado por WhatsApp.')
    } finally {
      setSendingWhatsId(null)
    }
  }

  // ------------------------------------------------------------------
  // Teste da emissão automática (dry-run seguro do hook certificates_delivery.js).
  // Chama POST /backend/v1/certificates/simulate-completion — o endpoint NÃO emite
  // nada, apenas responde SE a emissão dispararia (modo, certificado existente,
  // progresso). O resultado é mostrado como vem, sem fingir emissão.
  // ------------------------------------------------------------------
  const [simulateOpen, setSimulateOpen] = useState(false)
  const [simulating, setSimulating] = useState(false)
  const [simulateResult, setSimulateResult] = useState<SimulateCompletionResult | null>(null)
  const [simulateError, setSimulateError] = useState('')

  const [studentOptions, setStudentOptions] = useState<{ id: string; name: string }[]>([])
  const [loadingStudents, setLoadingStudents] = useState(false)
  const [studentsLoaded, setStudentsLoaded] = useState(false)
  const [simulateUserId, setSimulateUserId] = useState('')
  const [simulateCourseId, setSimulateCourseId] = useState('')

  // Alunos (para o select do teste) — carregados sob demanda, na primeira abertura.
  const loadStudentOptions = async () => {
    if (studentsLoaded) return
    setLoadingStudents(true)
    try {
      const res = await pb.collection('users').getList(1, 200, {
        sort: '-created',
        fields: 'id,name',
        requestKey: null,
      })
      setStudentOptions(res.items.map((u: any) => ({ id: u.id, name: u.name || u.email || u.id })))
      setStudentsLoaded(true)
    } catch (err) {
      console.error('[AdminCertificadosDashboardTab] Erro ao carregar alunos:', err)
      toast.error('Erro ao carregar a lista de alunos para o teste.')
    } finally {
      setLoadingStudents(false)
    }
  }

  const openSimulateModal = () => {
    setSimulateResult(null)
    setSimulateError('')
    setSimulateOpen(true)
    void loadStudentOptions()
    // Pré-seleciona o curso do primeiro certificado do histórico, como atalho.
    if (simulateCourseId === '' && availableCourses.length > 0) {
      setSimulateCourseId(availableCourses[0].id)
    }
  }

  const handleRunSimulation = async () => {
    if (simulating) return
    if (!simulateUserId || !simulateCourseId) {
      toast.error('Selecione um aluno e um curso para o teste.')
      return
    }
    setSimulating(true)
    setSimulateResult(null)
    setSimulateError('')
    try {
      const res = await pb.send<SimulateCompletionResult>(
        '/backend/v1/certificates/simulate-completion',
        {
          method: 'POST',
          body: { user_id: simulateUserId, course_id: simulateCourseId },
        },
      )
      setSimulateResult(res)
    } catch (err: any) {
      console.error('[AdminCertificadosDashboardTab] Erro na simulação:', err)
      setSimulateError(err?.message || 'Erro ao executar o teste de emissão automática.')
    } finally {
      setSimulating(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho do Dashboard */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-violet-600/10 via-purple-600/10 to-pink-600/10 border border-violet-200/50 dark:border-violet-900/50 shadow-xs">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-600/10 dark:bg-violet-400/10 text-violet-700 dark:text-violet-300 text-xs font-black uppercase tracking-wider">
            <Award className="w-3.5 h-3.5 text-violet-600" />
            Gestão & Autenticidade de Certificados
          </div>
          <h2 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-2">
            Dashboard de Emissão de Certificados
          </h2>
          <p className="text-xs text-muted-foreground max-w-2xl">
            Acompanhamento em tempo real de certificados emitidos da coleção{' '}
            <code className="font-mono text-violet-600 font-bold">course_certificates</code>, com
            validação por código MUDAR-XXXX-XXXX, ranking de cursos e rastreamento de conversão.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={loadCertificates}
            disabled={loading}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={openSimulateModal}
            className="rounded-xl text-xs font-bold gap-1.5"
            aria-label="Testar emissão automática de certificado (simulação segura)"
          >
            <FlaskConical className={`w-3.5 h-3.5 ${simulating ? 'animate-pulse' : ''}`} />
            Testar emissão automática
          </Button>

          {onNavigateToMarketing && (
            <Button
              size="sm"
              onClick={onNavigateToMarketing}
              className="gradient-button rounded-xl text-xs font-bold gap-1.5 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Configurar Google Ads
            </Button>
          )}
        </div>
      </div>

      {/* Grid de 4 KPIs Reais */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-xs shadow-xs hover:border-violet-500/40 transition-colors">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Total Emitidos
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-3xl font-black tracking-tight text-foreground">
              {stats.totalIssued}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Certificados autenticados no banco
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-xs shadow-xs hover:border-emerald-500/40 transition-colors">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Últimos 7 Dias
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-3xl font-black tracking-tight text-emerald-600">
              {stats.last7Days}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
              Emissões na última semana
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-xs shadow-xs hover:border-indigo-500/40 transition-colors">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Últimos 30 Dias
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-3xl font-black tracking-tight text-indigo-600">
              {stats.last30Days}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
              Ritmo de conclusão mensal
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border bg-card/60 backdrop-blur-xs shadow-xs hover:border-pink-500/40 transition-colors">
          <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Alunos Certificados
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-pink-500/10 text-pink-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-3xl font-black tracking-tight text-pink-600">
              {stats.distinctStudentsCount}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-pink-500" />
              Alunos distintos com diploma
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Seção Central: Ranking Top 5 Cursos + Banner de Integração com Google Ads */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top 5 Cursos com mais Emissões */}
        <Card className="lg:col-span-2 rounded-2xl border-border bg-card/60 shadow-xs">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-sm font-black flex items-center justify-between">
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-violet-600" />
                Cursos com Mais Emissões (Ranking Top 5)
              </span>
              <Badge variant="outline" className="text-[11px] font-bold">
                {stats.topCourses.length} cursos listados
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Cursos onde os alunos mais concluíram e geraram certificação oficial
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            {stats.topCourses.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground rounded-xl border border-dashed">
                Nenhum certificado emitido até o momento para gerar o ranking.
              </div>
            ) : (
              <div className="space-y-3">
                {stats.topCourses.map((c, idx) => {
                  const maxCount = stats.topCourses[0]?.count || 1
                  const pct = Math.round((c.count / maxCount) * 100)
                  return (
                    <div
                      key={c.courseTitle}
                      className="p-3 rounded-xl bg-muted/30 border border-border/60 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[11px] shrink-0 ${
                              idx === 0
                                ? 'bg-amber-500 text-white'
                                : idx === 1
                                  ? 'bg-slate-300 text-slate-800'
                                  : idx === 2
                                    ? 'bg-amber-700/60 text-white'
                                    : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span className="font-bold text-foreground truncate">
                            {c.courseTitle}
                          </span>
                          {c.track && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
                              {c.track}
                            </Badge>
                          )}
                        </div>
                        <span className="font-black text-violet-600 shrink-0">
                          {c.count} {c.count === 1 ? 'certificado' : 'certificados'}
                        </span>
                      </div>

                      {/* Barra de progresso visual */}
                      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-600 to-pink-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(pct, 8)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card Informativo: Rastreamento de Conversões Google Ads & Meta Pixel */}
        <Card className="rounded-2xl border-border bg-gradient-to-b from-card to-violet-50/20 dark:to-violet-950/20 shadow-xs flex flex-col justify-between">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-sm font-black flex items-center gap-2 text-violet-700 dark:text-violet-300">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Rastreamento de Conversões
            </CardTitle>
            <CardDescription className="text-xs">
              Otimização de campanhas pagas com eventos de conclusão
            </CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0 space-y-3 text-xs text-muted-foreground">
            <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-900 dark:text-violet-200 space-y-1.5">
              <p className="font-bold flex items-center gap-1.5 text-xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                Google Ads gtag &amp; Meta Pixel ativos
              </p>
              <p className="text-[11px] leading-relaxed">
                Cada emissão ou visualização dispara o evento{' '}
                <code className="font-mono text-violet-600 font-bold">certificate_issued</code> para
                alimentar seus públicos de remarketing e maximizar conversões de alunos formados.
              </p>
            </div>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span>Impressão em A4 Landscape</span>
                <span className="font-bold text-emerald-600">Disponível</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span>Download em PDF (jsPDF)</span>
                <span className="font-bold text-emerald-600">Disponível</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-border/60">
                <span>Validação Pública Externa</span>
                <span className="font-bold text-violet-600">/verificar-certificado</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/verificar-certificado"
                target="_blank"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-muted hover:bg-muted/80 text-foreground font-bold text-xs transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir Validador Público
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Emissões Recentes com Filtros */}
      <Card className="rounded-2xl border-border bg-card/60 shadow-xs">
        <CardHeader className="p-5 pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-black flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-600" />
                Histórico de Emissões Recentes
              </CardTitle>
              <CardDescription className="text-xs">
                {filteredCertificates.length} de {certificates.length} certificados encontrados
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar aluno, curso ou código..."
                  className="pl-8 text-xs h-8 rounded-xl"
                />
              </div>

              <Select value={courseFilter} onValueChange={setCourseFilter}>
                <SelectTrigger
                  className="w-44 sm:w-56 text-xs h-8 rounded-xl"
                  aria-label="Filtrar por curso"
                >
                  <GraduationCap className="w-3 h-3 mr-1 text-muted-foreground shrink-0" />
                  <SelectValue placeholder="Curso" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Cursos</SelectItem>
                  {availableCourses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {availableTracks.length > 0 && (
                <Select value={trackFilter} onValueChange={setTrackFilter}>
                  <SelectTrigger className="w-36 text-xs h-8 rounded-xl">
                    <SlidersHorizontal className="w-3 h-3 mr-1 text-muted-foreground" />
                    <SelectValue placeholder="Trilha" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Trilhas</SelectItem>
                    {availableTracks.map((tr) => (
                      <SelectItem key={tr} value={tr}>
                        {tr}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <CertificadosPdfExportButton
                items={filteredCertificates}
                filterDescription={
                  [
                    courseFilter !== 'all'
                      ? `curso: ${availableCourses.find((c) => c.id === courseFilter)?.title || courseFilter}`
                      : '',
                    trackFilter !== 'all' ? `trilha: ${trackFilter}` : '',
                    searchTerm ? `busca: "${searchTerm}"` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'todos os certificados'
                }
              />
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-violet-600" />
              Carregando certificados...
            </div>
          ) : filteredCertificates.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
              <Award className="w-8 h-8 text-muted-foreground/40 mx-auto" />
              <p className="font-bold">Nenhum certificado encontrado.</p>
              <p className="text-[11px]">
                {searchTerm || trackFilter !== 'all' || courseFilter !== 'all'
                  ? 'Tente ajustar os filtros de busca acima.'
                  : 'Os certificados emitidos pelos alunos aparecerão aqui automaticamente.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 text-muted-foreground uppercase text-[10px] font-bold border-y border-border">
                  <tr>
                    <th className="px-4 py-3">Aluno</th>
                    <th className="px-4 py-3">Curso / Trilha</th>
                    <th className="px-4 py-3">Código de Autenticidade</th>
                    <th className="px-4 py-3">E-mail ao Aluno</th>
                    <th className="px-4 py-3">WhatsApp</th>
                    <th className="px-4 py-3">Data de Emissão</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredCertificates.map((cert) => {
                    const formattedDate = cert.issued_at
                      ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
                      : new Date(cert.created).toLocaleDateString('pt-BR')
                    return (
                      <tr key={cert.id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-4 py-3 font-bold text-foreground">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-full bg-violet-600/10 text-violet-600 flex items-center justify-center font-black text-[11px] shrink-0">
                              {(cert.student_name || 'A')[0].toUpperCase()}
                            </div>
                            <span className="truncate max-w-[160px] sm:max-w-xs">
                              {cert.student_name || 'Aluno'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-muted-foreground">
                          <div className="space-y-0.5">
                            <span className="font-bold text-foreground block truncate max-w-[200px] sm:max-w-sm">
                              {cert.course_title || 'Curso Profissional'}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {cert.track || 'Geral'} · {cert.duration_hours || 10}h
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-mono">
                            <code className="text-violet-600 dark:text-violet-400 font-bold bg-violet-500/10 px-2 py-0.5 rounded-md text-[11px]">
                              {cert.code}
                            </code>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-6 w-6 rounded-lg text-muted-foreground hover:text-foreground"
                              onClick={() => handleCopyCode(cert.code)}
                              title="Copiar código"
                            >
                              <Copy className="w-3 h-3" />
                            </Button>
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {cert.emailed_at ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-600">
                                <MailCheck className="h-3.5 w-3.5" />
                                Enviado
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-600">
                                <AlertCircle className="h-3.5 w-3.5" />
                                Pendente
                              </span>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] font-bold rounded-lg gap-1 px-2"
                              onClick={() => void handleSendEmail(cert)}
                              disabled={sendingEmailId === cert.id}
                              aria-label={
                                cert.emailed_at
                                  ? `Reenviar e-mail do certificado ${cert.code} ao aluno`
                                  : `Enviar e-mail do certificado ${cert.code} ao aluno`
                              }
                            >
                              <Mail
                                className={`h-3 w-3 ${sendingEmailId === cert.id ? 'animate-pulse' : ''}`}
                              />
                              {sendingEmailId === cert.id
                                ? 'Enviando…'
                                : cert.emailed_at
                                  ? 'Reenviar'
                                  : 'Enviar'}
                            </Button>
                          </div>
                        </td>

                        <td className="px-4 py-3 whitespace-nowrap">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-[11px] font-bold rounded-lg gap-1 px-2"
                            onClick={() => void handleSendWhatsApp(cert)}
                            disabled={sendingWhatsId === cert.id}
                            aria-label={`Enviar link do certificado ${cert.code} por WhatsApp`}
                          >
                            <MessageCircle
                              className={`h-3 w-3 ${sendingWhatsId === cert.id ? 'animate-pulse' : ''}`}
                            />
                            {sendingWhatsId === cert.id ? 'Enviando…' : 'Enviar'}
                          </Button>
                        </td>

                        <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                          {formattedDate}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-[11px] font-bold rounded-lg gap-1 px-2"
                              onClick={() => handleOpenCertificate(cert)}
                            >
                              <Printer className="w-3 h-3" />
                              Ver / Imprimir
                            </Button>

                            <Link
                              to={`/verificar-certificado/${cert.code}`}
                              target="_blank"
                              className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                              title="Abrir no validador público"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Impressão e Download */}
      <CourseCertificateModal
        open={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        certificate={selectedCertificate}
      />

      {/* Modal: Teste da emissão automática (dry-run seguro, NÃO emite) */}
      <Dialog open={simulateOpen} onOpenChange={setSimulateOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-black">
              <FlaskConical className="w-4 h-4 text-violet-600" />
              Testar emissão automática de certificado
            </DialogTitle>
            <DialogDescription className="text-xs">
              Simulação segura: <strong>nada é emitido ou marcado</strong>. A rota responde se a
              emissão automática dispararia para este aluno neste curso, com o modo de entrega e o
              progresso atual.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="space-y-1.5">
              <Label htmlFor="simulate-student" className="text-xs font-bold">
                Aluno
              </Label>
              <Select
                value={simulateUserId}
                onValueChange={setSimulateUserId}
                disabled={loadingStudents || simulating}
              >
                <SelectTrigger id="simulate-student" className="w-full text-xs h-9 rounded-xl">
                  <SelectValue
                    placeholder={
                      loadingStudents ? 'Carregando alunos…' : 'Selecione o aluno para o teste'
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {studentOptions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="simulate-course" className="text-xs font-bold">
                Curso
              </Label>
              <Select
                value={simulateCourseId}
                onValueChange={setSimulateCourseId}
                disabled={simulating}
              >
                <SelectTrigger id="simulate-course" className="w-full text-xs h-9 rounded-xl">
                  <BookOpen className="w-3 h-3 mr-1 text-muted-foreground shrink-0" />
                  <SelectValue placeholder="Selecione o curso para o teste" />
                </SelectTrigger>
                <SelectContent className="max-h-64">
                  {availableCourses.length === 0 && (
                    <div className="px-3 py-2 text-[11px] text-muted-foreground">
                      Nenhum curso no histórico de certificados — emita um certificado manual
                      primeiro ou aguarde emissões.
                    </div>
                  )}
                  {availableCourses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {availableCourses.length === 0 && (
                <p className="text-[11px] text-amber-600">
                  A lista de cursos vem do histórico de certificados emitidos. Sem histórico, não há
                  cursos para testar aqui.
                </p>
              )}
            </div>

            <Button
              className="w-full rounded-xl text-xs font-bold gap-1.5"
              onClick={() => void handleRunSimulation()}
              disabled={simulating || !simulateUserId || !simulateCourseId}
            >
              <FlaskConical className={`w-3.5 h-3.5 ${simulating ? 'animate-pulse' : ''}`} />
              {simulating ? 'Executando teste…' : 'Executar teste'}
            </Button>

            {simulateError && (
              <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-xs text-destructive space-y-1">
                <p className="font-bold">Erro ao executar o teste</p>
                <p>{simulateError}</p>
              </div>
            )}

            {simulateResult && (
              <div className="p-4 rounded-xl border border-border bg-muted/30 space-y-3">
                <div className="flex items-center gap-2">
                  {simulateResult.will_trigger ? (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-600">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Emissão dispararia
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-600">
                      <AlertCircle className="w-3.5 h-3.5" />
                      Emissão NÃO dispararia
                    </span>
                  )}
                  <Badge variant="outline" className="text-[10px] font-bold px-1.5 py-0">
                    modo: {simulateResult.delivery_mode === 'manual' ? 'manual' : 'automático'}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-background border border-border/60">
                    <span className="block text-muted-foreground">Aulas do curso</span>
                    <span className="font-black text-foreground">
                      {simulateResult.total_lessons}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-background border border-border/60">
                    <span className="block text-muted-foreground">Aulas concluídas</span>
                    <span className="font-black text-foreground">
                      {simulateResult.completed_lessons}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-background border border-border/60">
                    <span className="block text-muted-foreground">Certificado já emitido?</span>
                    <span className="font-black text-foreground">
                      {simulateResult.already_issued ? 'Sim' : 'Não'}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-background border border-border/60">
                    <span className="block text-muted-foreground">Progresso</span>
                    <span className="font-black text-foreground">
                      {simulateResult.total_lessons > 0
                        ? Math.round(
                            (simulateResult.completed_lessons / simulateResult.total_lessons) * 100,
                          )
                        : 0}
                      %
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {simulateResult.message}
                </p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminCertificadosDashboardTab
