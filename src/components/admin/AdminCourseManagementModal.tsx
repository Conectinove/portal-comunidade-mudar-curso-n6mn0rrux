import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Users,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  Star,
  Award,
  Plus,
  UserPlus,
  Upload,
  FileCode,
  Download,
  ExternalLink,
  Store,
  Sparkles,
  Flame,
  Save,
  Loader2,
  FileText,
  Copy,
  Check,
  BookOpen,
  DollarSign as PriceIcon,
  Settings,
  Sliders,
  Trash2,
  MessageSquare,
} from 'lucide-react'
import {
  getCourseReviewsSummary,
  deleteCourseReview,
  type CourseReviewsSummary,
} from '@/services/courseReviewsService'
import {
  countCourseCertificates,
  listCourseCertificatesForCourse,
} from '@/services/courseCertificatesService'
import type { CourseCertificateRecord } from '@/types/community'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'
import type { CourseRecord } from '@/types/community'
import pb from '@/lib/pocketbase/client'

interface AdminCourseManagementModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: CourseRecord | null
  onCourseUpdated?: (updated: CourseRecord) => void
}

const PAID_STATUSES = ['paga', 'pago', 'paid', 'confirmada', 'recebida', 'completed', 'confirmed']

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'curso'

const EMPTY_REVIEW_SUMMARY: CourseReviewsSummary = {
  average: 0,
  total: 0,
  distribution: [5, 4, 3, 2, 1].map((s) => ({ stars: s, count: 0, percent: 0 })),
  reviews: [],
}

export const AdminCourseManagementModal: React.FC<AdminCourseManagementModalProps> = ({
  open,
  onOpenChange,
  course,
  onCourseUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<
    'visao_geral' | 'precos' | 'conteudo' | 'alunos' | 'config'
  >('visao_geral')
  const [saving, setSaving] = useState(false)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // KPIs Reais calculados (sem valores inventados)
  const [kpis, setKpis] = useState({
    matriculados: 0,
    pagos: 0,
    progressoMedio: 0,
    progressoDisponivel: false,
    receitaTotal: 0,
    receitaDisponivel: false,
    avaliacao: 0,
    certificados: 0,
  })

  // Certificados reais emitidos para este curso
  const [courseCertificatesList, setCourseCertificatesList] = useState<CourseCertificateRecord[]>(
    [],
  )
  const [loadingCertificates, setLoadingCertificates] = useState(false)

  // Avaliações reais do curso para moderação
  const [reviewsSummary, setReviewsSummary] = useState<CourseReviewsSummary>(EMPTY_REVIEW_SUMMARY)
  const [loadingReviews, setLoadingReviews] = useState(false)

  // Formulário — apenas campos que EXISTEM na coleção courses
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    slug: '',
    price: 0,
    original_price: 0,
    is_published: true,
    is_destaque_home: false,
    is_promocao_semana: false,
    // Templates (campos reais)
    script_whatsapp: '',
    proposal_template: '',
    bio_profissional: '',
    // Extras guardados em turbo_metadata (sem sobrescrever o resto do JSON)
    checklist_entrega: '',
    copys_anuncios: '',
    contrato_prestacao_servico: '',
    suporte_ia: 'Professor IA Treinado',
  })

  const [savingAction, setSavingAction] = useState<string | null>(null)
  const csvInputRef = useRef<HTMLInputElement>(null)
  const jsonInputRef = useRef<HTMLInputElement>(null)

  // Modal de matrícula manual
  const [addStudentOpen, setAddStudentOpen] = useState(false)
  const [studentName, setStudentName] = useState('')
  const [studentEmail, setStudentEmail] = useState('')
  const [addingStudent, setAddingStudent] = useState(false)

  const refreshKpis = useCallback(async (courseId: string) => {
    try {
      setLoadingCertificates(true)
      setLoadingReviews(true)

      const [enrollments, payments, realCourseCertCount, realCourseCerts, revSummary] =
        await Promise.all([
          pb
            .collection('enrollments')
            .getFullList({ filter: `course = "${courseId}"`, requestKey: null })
            .catch(() => [] as any[]),
          pb
            .collection('course_payments')
            .getFullList({ filter: `course = "${courseId}"`, requestKey: null })
            .catch(() => [] as any[]),
          countCourseCertificates(courseId).catch(() => 0),
          listCourseCertificatesForCourse(courseId).catch(() => [] as CourseCertificateRecord[]),
          getCourseReviewsSummary(courseId).catch(() => null),
        ])

      const totalEnrolled = enrollments.length
      const totalPaid = enrollments.filter((e: any) =>
        PAID_STATUSES.includes(String(e.payment_status || e.status || '').toLowerCase()),
      ).length

      // Receita real: soma dos pagamentos confirmados na coleção course_payments
      let totalRevenue = 0
      payments.forEach((p: any) => {
        const status = String(p.status || p.payment_status || '').toLowerCase()
        const value = Number(p.amount ?? p.value ?? 0)
        if (PAID_STATUSES.includes(status)) totalRevenue += value
      })

      // Progresso médio real a partir de lesson_progress (0 e "sem dados" quando não há linhas)
      let progressoMedio = 0
      let progressoDisponivel = false
      try {
        const progressRows = await pb
          .collection('lesson_progress')
          .getFullList({ filter: `course = "${courseId}"`, requestKey: null })
        if (progressRows.length > 0) {
          const values = progressRows.map((row: any) =>
            typeof row.progress === 'number' ? row.progress : row.completed ? 100 : 0,
          )
          progressoMedio = Math.round(
            values.reduce((acc: number, v: number) => acc + v, 0) / values.length,
          )
          progressoDisponivel = true
        }
      } catch {
        progressoMedio = 0
        progressoDisponivel = false
      }

      // Fallback para a coleção legada de certificados
      let totalCertificates = realCourseCertCount
      setCourseCertificatesList(realCourseCerts)
      if (realCourseCertCount === 0) {
        try {
          const legacyCerts = await pb.collection('certificates').getList(1, 1, {
            filter: `course = "${courseId}"`,
            requestKey: null,
          })
          totalCertificates = legacyCerts.totalItems || 0
        } catch {
          totalCertificates = 0
        }
      }

      const summary = revSummary || EMPTY_REVIEW_SUMMARY
      setReviewsSummary(summary)

      setKpis({
        matriculados: totalEnrolled,
        pagos: totalPaid,
        progressoMedio,
        progressoDisponivel,
        receitaTotal: totalRevenue,
        receitaDisponivel: payments.length > 0,
        avaliacao: summary.total > 0 ? summary.average : 0,
        certificados: totalCertificates,
      })
    } catch (err) {
      console.warn('Erro ao carregar KPIs do curso:', err)
    } finally {
      setLoadingCertificates(false)
      setLoadingReviews(false)
    }
  }, [])

  useEffect(() => {
    if (!course || !open) return
    const meta =
      (course as any).turbo_metadata && typeof (course as any).turbo_metadata === 'object'
        ? (course as any).turbo_metadata
        : {}
    setFormData({
      title: course.title || '',
      description: course.description || '',
      slug: course.slug || '',
      price: typeof course.price === 'number' ? course.price : 0,
      original_price: typeof course.original_price === 'number' ? course.original_price : 0,
      is_published: (course as any).is_published !== false,
      is_destaque_home: course.is_destaque_home === true,
      is_promocao_semana: course.is_promocao_semana === true,
      script_whatsapp: (course as any).script_whatsapp || '',
      proposal_template: (course as any).proposal_template || '',
      bio_profissional: (course as any).bio_profissional || '',
      checklist_entrega: typeof meta.checklist_entrega === 'string' ? meta.checklist_entrega : '',
      copys_anuncios: typeof meta.copys_anuncios === 'string' ? meta.copys_anuncios : '',
      contrato_prestacao_servico:
        typeof meta.contrato_prestacao_servico === 'string' ? meta.contrato_prestacao_servico : '',
      suporte_ia: typeof meta.suporte_ia === 'string' ? meta.suporte_ia : 'Professor IA Treinado',
    })

    void refreshKpis(course.id)
  }, [course, open, refreshKpis])

  const handleDeleteReviewByAdmin = async (reviewId: string) => {
    if (!course) return
    if (!confirm('Deseja excluir esta avaliação do curso (ação de moderação)?')) return

    try {
      await deleteCourseReview(reviewId, course.id)
      toast({
        title: 'Avaliação excluída',
        description: 'A avaliação foi removida com sucesso.',
      })
      // Recarrega o resumo
      const updatedSummary = await getCourseReviewsSummary(course.id)
      setReviewsSummary(updatedSummary)
      setKpis((prev) => ({
        ...prev,
        avaliacao: updatedSummary.total > 0 ? updatedSummary.average : 0,
      }))
    } catch {
      toast({
        variant: 'destructive',
        title: 'Erro ao excluir',
        description: 'Não foi possível moderar esta avaliação.',
      })
    }
  }

  if (!course) return null

  const handleSave = async () => {
    setSaving(true)
    try {
      const prevMeta =
        (course as any).turbo_metadata && typeof (course as any).turbo_metadata === 'object'
          ? { ...(course as any).turbo_metadata }
          : {}
      const payload: Record<string, any> = {
        title: formData.title,
        description: formData.description,
        slug: formData.slug.trim() || course.slug,
        price: Number(formData.price) || 0,
        original_price: Number(formData.original_price) || 0,
        is_published: formData.is_published,
        is_destaque_home: formData.is_destaque_home,
        is_promocao_semana: formData.is_promocao_semana,
        script_whatsapp: formData.script_whatsapp,
        proposal_template: formData.proposal_template,
        bio_profissional: formData.bio_profissional,
        turbo_metadata: {
          ...prevMeta,
          checklist_entrega: formData.checklist_entrega,
          copys_anuncios: formData.copys_anuncios,
          contrato_prestacao_servico: formData.contrato_prestacao_servico,
          suporte_ia: formData.suporte_ia,
        },
      }

      const updated = await pb
        .collection('courses')
        .update<CourseRecord>(course.id, payload, { requestKey: null })

      toast({
        title: 'Curso atualizado com sucesso! 🎉',
        description: 'Preços, visibilidade na loja, templates e slug foram salvos no banco.',
      })

      if (onCourseUpdated) {
        onCourseUpdated(updated)
      }
    } catch (err: any) {
      const fieldErrors = err?.response?.data
        ? Object.entries(err.response.data)
            .map(([field, detail]: [string, any]) => `${field}: ${detail?.message || 'inválido'}`)
            .join(' · ')
        : ''
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar curso',
        description: fieldErrors || err?.message || 'Verifique sua conexão e permissões.',
      })
    } finally {
      setSaving(false)
    }
  }

  // ============ AÇÕES RÁPIDAS (REAIS) ============

  const handleCreateModule = async () => {
    if (!course || savingAction) return
    setSavingAction('modulo')
    try {
      const last = await pb
        .collection('modules')
        .getList(1, 1, { filter: `course = "${course.id}"`, sort: '-order', requestKey: null })
        .catch(() => ({ items: [] as any[], totalItems: 0 }))
      const nextOrder = (last.items?.[0]?.order ?? last.totalItems ?? 0) + 1
      await pb
        .collection('modules')
        .create({ course: course.id, title: 'Novo Módulo', order: nextOrder }, { requestKey: null })
      toast({
        title: 'Módulo criado ✅',
        description: '"Novo Módulo" foi criado na grade. Abra Pedagógico > Módulos para editar.',
      })
      void refreshKpis(course.id)
      if (onCourseUpdated) onCourseUpdated(course)
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao criar módulo',
        description: err?.message || 'Tente novamente.',
      })
    } finally {
      setSavingAction(null)
    }
  }

  const findOrCreateUser = async (name: string, email: string) => {
    const found = await pb.collection('users').getList(1, 1, {
      filter: `email = "${email}"`,
      requestKey: null,
    })
    const existing = found.items?.[0]
    if (existing) return existing.id
    const tempPass = `Mudar${Math.random().toString(36).slice(2, 10)}!`
    const created = await pb
      .collection('users')
      .create({ name, email, password: tempPass, passwordConfirm: tempPass }, { requestKey: null })
    return created.id
  }

  const createEnrollment = async (courseId: string, userId: string, name: string) => {
    await pb
      .collection('enrollments')
      .create(
        {
          course: courseId,
          user: userId,
          student_name: name,
          status: 'ativo',
          payment_status: 'pendente',
        },
        { requestKey: null },
      )
  }

  const handleAddStudent = async () => {
    if (!course) return
    const name = studentName.trim()
    const email = studentEmail.trim().toLowerCase()
    if (!name || !email) {
      toast({
        variant: 'destructive',
        title: 'Preencha nome e e-mail',
        description: 'Ambos os campos são obrigatórios para matricular.',
      })
      return
    }
    setAddingStudent(true)
    try {
      const userId = await findOrCreateUser(name, email)
      await createEnrollment(course.id, userId, name)
      toast({
        title: 'Aluno matriculado! 🎉',
        description: `${name} agora consta como matriculado neste curso.`,
      })
      setAddStudentOpen(false)
      setStudentName('')
      setStudentEmail('')
      void refreshKpis(course.id)
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao matricular aluno',
        description: err?.message || 'Verifique os dados e tente novamente.',
      })
    } finally {
      setAddingStudent(false)
    }
  }

  const handleImportCsv = async (file: File) => {
    if (!course) return
    setSavingAction('csv')
    try {
      const text = await file.text()
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      let criados = 0
      let falhas = 0
      for (const line of lines) {
        const [name, email] = line.split(/[,;]/).map((s) => s.trim())
        if (!email) {
          falhas++
          continue
        }
        try {
          const userId = await findOrCreateUser(name || email, email.toLowerCase())
          await createEnrollment(course.id, userId, name || email)
          criados++
        } catch {
          falhas++
        }
      }
      toast({
        title: 'Importação em lote concluída',
        description:
          criados === 0 && falhas === 0
            ? 'O arquivo está vazio ou sem linhas válidas.'
            : `${criados} aluno(s) matriculado(s), ${falhas} linha(s) com problema.`,
      })
      void refreshKpis(course.id)
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao ler o arquivo',
        description: err?.message || 'Confirme que é um CSV com colunas nome e e-mail.',
      })
    } finally {
      setSavingAction(null)
    }
  }

  const handleImportJson = async (file: File) => {
    if (!course) return
    setSavingAction('json')
    try {
      const parsed = JSON.parse(await file.text())
      const data = parsed?.course || parsed
      if (!data?.title) {
        throw new Error('O JSON precisa ter o campo "title" do curso.')
      }
      const uniqueSlug = `${slugify(data.slug || data.title)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`
      const newCourse = await pb.collection('courses').create(
        {
          title: data.title,
          slug: uniqueSlug,
          description: data.description || '',
          price: Number(data.price) || 0,
          original_price: Number(data.original_price) || 0,
          category: data.category || '',
          is_published: data.is_published !== false,
        },
        { requestKey: null },
      )
      const modules = Array.isArray(data.modules) ? data.modules : []
      let lessonCount = 0
      for (let m = 0; m < modules.length; m++) {
        const mod = modules[m]
        const newMod = await pb
          .collection('modules')
          .create(
            { course: newCourse.id, title: mod?.title || `Módulo ${m + 1}`, order: m + 1 },
            { requestKey: null },
          )
          .catch(() => null)
        if (!newMod) continue
        const lessons = Array.isArray(mod?.lessons) ? mod.lessons : []
        for (let l = 0; l < lessons.length; l++) {
          await pb
            .collection('lessons')
            .create(
              {
                course: newCourse.id,
                module: newMod.id,
                title: lessons[l]?.title || `Aula ${l + 1}`,
                order: l + 1,
              },
              { requestKey: null },
            )
            .catch(() => null)
          lessonCount++
        }
      }
      toast({
        title: 'Curso importado! 🎉',
        description: `"${newCourse.title}" criado com ${modules.length} módulo(s) e ${lessonCount} aula(s).`,
      })
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao importar JSON',
        description: err?.message || 'Verifique a estrutura do arquivo.',
      })
    } finally {
      setSavingAction(null)
    }
  }

  const handleExportCourse = async () => {
    if (!course) return
    setSavingAction('export')
    try {
      const [mods, lessons] = await Promise.all([
        pb
          .collection('modules')
          .getFullList({ filter: `course = "${course.id}"`, sort: 'order', requestKey: null })
          .catch(() => [] as any[]),
        pb
          .collection('lessons')
          .getFullList({ filter: `course = "${course.id}"`, sort: 'order', requestKey: null })
          .catch(() => [] as any[]),
      ])
      const payload = {
        course: {
          title: course.title,
          slug: course.slug,
          description: course.description,
          price: course.price,
          original_price: course.original_price,
          category: (course as any).category || '',
        },
        modules: mods.map((m: any) => ({
          title: m.title,
          order: m.order,
          lessons: lessons
            .filter((l: any) => l.module === m.id)
            .map((l: any) => ({ title: l.title, order: l.order })),
        })),
      }
      const json = JSON.stringify(payload, null, 2)
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `curso_${course.slug || course.id}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast({
        title: 'Exportar Curso',
        description: `${mods.length} módulo(s) e ${lessons.length} aula(s) exportados em JSON.`,
      })
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao exportar curso',
        description: err?.message || 'Tente novamente.',
      })
    } finally {
      setSavingAction(null)
    }
  }

  const copyTemplateContent = async (key: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
      setCopiedKey(key)
      toast({ title: 'Copiado para área de transferência!' })
      setTimeout(() => setCopiedKey(null), 2000)
    } catch {
      toast({ variant: 'destructive', title: 'Erro ao copiar' })
    }
  }

  const renderActionButton = (
    key: string,
    icon: React.ReactNode,
    label: string,
    onClick: () => void,
  ) => (
    <Button
      variant="outline"
      size="sm"
      disabled={savingAction !== null}
      className="h-11 min-h-[44px] text-xs font-bold gap-1.5 rounded-xl border-border justify-center"
      onClick={onClick}
    >
      {savingAction === key ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : icon}
      <span>{label}</span>
    </Button>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden border-border bg-background">
        <DialogHeader className="p-6 border-b border-border bg-card/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs font-bold border-primary text-primary">
                  Gestão do Curso
                </Badge>
                {formData.is_destaque_home && (
                  <Badge className="bg-amber-500 text-white text-[10px] font-bold">
                    Destaque na Home
                  </Badge>
                )}
                {formData.is_promocao_semana && (
                  <Badge className="bg-pink-600 text-white text-[10px] font-bold">
                    Promoção da Semana
                  </Badge>
                )}
              </div>
              <DialogTitle className="text-xl font-black mt-1">
                {formData.title || course.title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Painel administrativo com KPIs reais, visibilidade na loja, precificação e
                templates.
              </DialogDescription>
            </div>

            <Button
              onClick={handleSave}
              disabled={saving}
              className="gradient-button rounded-xl font-bold text-xs gap-2 shrink-0 shadow-sm"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
            </Button>
          </div>

          {/* Pílulas de Navegação */}
          <div className="pt-4">
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as any)}
              className="w-full"
            >
              <TabsList className="grid grid-cols-5 w-full h-10 p-1 bg-muted/80 rounded-xl">
                <TabsTrigger value="visao_geral" className="rounded-lg text-xs font-bold">
                  Visão Geral
                </TabsTrigger>
                <TabsTrigger value="precos" className="rounded-lg text-xs font-bold">
                  Preços
                </TabsTrigger>
                <TabsTrigger value="conteudo" className="rounded-lg text-xs font-bold">
                  Conteúdo
                </TabsTrigger>
                <TabsTrigger value="alunos" className="rounded-lg text-xs font-bold">
                  Alunos
                </TabsTrigger>
                <TabsTrigger value="config" className="rounded-lg text-xs font-bold">
                  Config
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </DialogHeader>

        {/* Conteúdo scrollável */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'visao_geral' && (
            <TabsContent value="visao_geral" forceMount className="mt-0 space-y-6">
              {/* 6 KPIs Reais */}
              <div>
                <h4 className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider mb-3">
                  Indicadores de Desempenho do Curso
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="p-3.5 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold">Matriculados</span>
                      <Users className="w-4 h-4 text-primary" />
                    </div>
                    <div className="text-xl font-black mt-2 text-foreground">
                      {kpis.matriculados}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      Inscrições em enrollments
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold">Pagos</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-xl font-black mt-2 text-emerald-500">{kpis.pagos}</div>
                    <span className="text-[10px] text-muted-foreground">Acesso confirmado</span>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold">Progresso Médio</span>
                      <TrendingUp className="w-4 h-4 text-violet-500" />
                    </div>
                    <div className="text-xl font-black mt-2 text-violet-500">
                      {kpis.progressoMedio}%
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {kpis.progressoDisponivel
                        ? 'Conclusão das aulas'
                        : 'Sem dados de progresso ainda'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold">Receita</span>
                      <DollarSign className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-xl font-black mt-2 text-foreground">
                      R$ {kpis.receitaTotal.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {kpis.receitaDisponivel
                        ? 'Pagamentos confirmados (course_payments)'
                        : 'Nenhum pagamento registrado ainda'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold">Avaliação</span>
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                    </div>
                    <div className="text-xl font-black mt-2 text-amber-500">
                      {kpis.avaliacao > 0 ? kpis.avaliacao.toFixed(1) : '0.0'} ★
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {reviewsSummary.total}{' '}
                      {reviewsSummary.total === 1 ? 'avaliação' : 'avaliações'}
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-border bg-card shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold">Certificados</span>
                      <Award className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="text-xl font-black mt-2 text-foreground">
                      {loadingCertificates ? '...' : kpis.certificados}
                    </div>
                    <span className="text-[10px] text-muted-foreground">Emitidos no portal</span>
                  </div>
                </div>
              </div>

              {/* Ações Rápidas */}
              <div className="p-4 rounded-2xl border border-border bg-card space-y-3">
                <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-primary" />
                  <span>Ações Rápidas</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {renderActionButton(
                    'modulo',
                    <Plus className="w-3.5 h-3.5 text-primary" />,
                    'Novo Módulo',
                    () => void handleCreateModule(),
                  )}

                  {renderActionButton(
                    'aluno',
                    <UserPlus className="w-3.5 h-3.5 text-emerald-500" />,
                    'Adicionar Aluno',
                    () => setAddStudentOpen(true),
                  )}

                  {renderActionButton(
                    'csv',
                    <Upload className="w-3.5 h-3.5 text-violet-500" />,
                    'Importar em Lote',
                    () => csvInputRef.current?.click(),
                  )}

                  {renderActionButton(
                    'json',
                    <FileCode className="w-3.5 h-3.5 text-amber-500" />,
                    'Importar JSON',
                    () => jsonInputRef.current?.click(),
                  )}

                  {renderActionButton(
                    'export',
                    <Download className="w-3.5 h-3.5 text-blue-500" />,
                    'Exportar Curso',
                    () => void handleExportCourse(),
                  )}

                  <a
                    href={`/cursos/${course.slug || course.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 h-11 min-h-[44px] px-3 text-xs font-bold rounded-xl border border-border bg-background hover:bg-muted transition text-foreground"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-pink-500" />
                    <span>Ver na Loja</span>
                  </a>
                </div>
              </div>

              {/* Informações do Curso e Visibilidade na Loja de Cursos */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-border bg-card space-y-4">
                  <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-primary" />
                    <span>Informações do Curso</span>
                  </h4>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Título do Curso</Label>
                      <Input
                        value={formData.title}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, title: e.target.value }))
                        }
                        className="rounded-xl h-11 min-h-[44px] text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-bold">Descrição Curta</Label>
                      <Textarea
                        rows={3}
                        value={formData.description}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, description: e.target.value }))
                        }
                        className="rounded-xl text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl border border-border bg-card space-y-4">
                  <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                    <Store className="w-4 h-4 text-primary" />
                    <span>Visibilidade na Loja de Cursos</span>
                  </h4>

                  <div className="space-y-3 divide-y divide-border/60">
                    <div className="flex items-center justify-between pt-2">
                      <div className="space-y-0.5">
                        <Label className="text-xs font-bold flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 text-primary" />
                          <span>Publicado na Loja</span>
                        </Label>
                        <p className="text-[11px] text-muted-foreground">
                          Campo is_published da coleção courses (catálogo público).
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_published}
                        onCheckedChange={(val) =>
                          setFormData((prev) => ({ ...prev, is_published: val }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="space-y-0.5">
                        <Label className="text-xs font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                          <span>Destaque na Home</span>
                        </Label>
                        <p className="text-[11px] text-muted-foreground">
                          Ganha badge e prioridade na vitrine da comunidade.
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_destaque_home}
                        onCheckedChange={(val) =>
                          setFormData((prev) => ({ ...prev, is_destaque_home: val }))
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="space-y-0.5">
                        <Label className="text-xs font-bold flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5 text-pink-600" />
                          <span>Promoção da Semana</span>
                        </Label>
                        <p className="text-[11px] text-muted-foreground">
                          Aparece com badge vermelho de desconto especial.
                        </p>
                      </div>
                      <Switch
                        checked={formData.is_promocao_semana}
                        onCheckedChange={(val) =>
                          setFormData((prev) => ({ ...prev, is_promocao_semana: val }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
          )}

          {/* TAB 2: PREÇOS & COMISSÕES */}
          {activeTab === 'precos' && (
            <TabsContent value="precos" forceMount className="mt-0 space-y-6">
              <div className="p-4 rounded-2xl border border-border bg-card space-y-4">
                <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                  <PriceIcon className="w-4 h-4 text-emerald-500" />
                  <span>Precificação & Desconto</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold">Preço Atual de Venda (price em R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))
                      }
                      className="rounded-xl h-11 min-h-[44px] text-xs font-bold text-emerald-500"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Valor cobrado no checkout do Asaas (padrão R$ 497).
                    </p>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold">
                      Preço Original Riscado (original_price em R$)
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.original_price}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          original_price: parseFloat(e.target.value) || 0,
                        }))
                      }
                      className="rounded-xl h-11 min-h-[44px] text-xs font-semibold text-muted-foreground"
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Preço "De R$ 997" para cálculo automático do % OFF no catálogo e landing.
                    </p>
                  </div>
                </div>

                {formData.original_price > formData.price && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                    <span>
                      Desconto configurado: de R$ {formData.original_price.toFixed(2)} por R${' '}
                      {formData.price.toFixed(2)}
                    </span>
                    <Badge className="bg-emerald-500 text-white font-black text-xs">
                      {Math.round(
                        ((formData.original_price - formData.price) / formData.original_price) *
                          100,
                      )}
                      % OFF
                    </Badge>
                  </div>
                )}
              </div>

              {/* Edição dos 5 Templates e Bônus */}
              <div className="p-4 rounded-2xl border border-border bg-card space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                    <FileText className="w-4 h-4 text-violet-500" />
                    <span>Edição dos 5 Templates de Scripts & Bônus</span>
                  </h4>
                  <span className="text-[11px] text-muted-foreground">
                    Salvos nos campos reais do curso
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">1. Script de Venda (WhatsApp)</Label>
                      {formData.script_whatsapp && (
                        <button
                          type="button"
                          onClick={() =>
                            copyTemplateContent('script_whatsapp', formData.script_whatsapp)
                          }
                          className="text-[11px] text-primary flex items-center gap-1 font-semibold"
                        >
                          {copiedKey === 'script_whatsapp' ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copiar</span>
                        </button>
                      )}
                    </div>
                    <Textarea
                      rows={2}
                      value={formData.script_whatsapp}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, script_whatsapp: e.target.value }))
                      }
                      placeholder="Script de abordagem persuasiva..."
                      className="rounded-xl text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Campo script_whatsapp da coleção courses.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">2. Modelo de Proposta Comercial</Label>
                      {formData.proposal_template && (
                        <button
                          type="button"
                          onClick={() =>
                            copyTemplateContent('proposal_template', formData.proposal_template)
                          }
                          className="text-[11px] text-primary flex items-center gap-1 font-semibold"
                        >
                          {copiedKey === 'proposal_template' ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copiar</span>
                        </button>
                      )}
                    </div>
                    <Textarea
                      rows={2}
                      value={formData.proposal_template}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, proposal_template: e.target.value }))
                      }
                      placeholder="Estrutura de escopo e honorários..."
                      className="rounded-xl text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Campo proposal_template da coleção courses.
                    </p>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">
                        3. Checklist de Entrega Profissional
                      </Label>
                      {formData.checklist_entrega && (
                        <button
                          type="button"
                          onClick={() =>
                            copyTemplateContent('checklist_entrega', formData.checklist_entrega)
                          }
                          className="text-[11px] text-primary flex items-center gap-1 font-semibold"
                        >
                          {copiedKey === 'checklist_entrega' ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copiar</span>
                        </button>
                      )}
                    </div>
                    <Textarea
                      rows={2}
                      value={formData.checklist_entrega}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, checklist_entrega: e.target.value }))
                      }
                      placeholder="Checklist de revisão antes de entregar..."
                      className="rounded-xl text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">4. Copys de Anúncios e Divulgação</Label>
                      {formData.copys_anuncios && (
                        <button
                          type="button"
                          onClick={() =>
                            copyTemplateContent('copys_anuncios', formData.copys_anuncios)
                          }
                          className="text-[11px] text-primary flex items-center gap-1 font-semibold"
                        >
                          {copiedKey === 'copys_anuncios' ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copiar</span>
                        </button>
                      )}
                    </div>
                    <Textarea
                      rows={2}
                      value={formData.copys_anuncios}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, copys_anuncios: e.target.value }))
                      }
                      placeholder="Textos para redes sociais e status..."
                      className="rounded-xl text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold">
                        5. Contrato de Prestação de Serviços
                      </Label>
                      {formData.contrato_prestacao_servico && (
                        <button
                          type="button"
                          onClick={() =>
                            copyTemplateContent(
                              'contrato_prestacao_servico',
                              formData.contrato_prestacao_servico,
                            )
                          }
                          className="text-[11px] text-primary flex items-center gap-1 font-semibold"
                        >
                          {copiedKey === 'contrato_prestacao_servico' ? (
                            <Check className="w-3 h-3 text-emerald-500" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>Copiar</span>
                        </button>
                      )}
                    </div>
                    <Textarea
                      rows={2}
                      value={formData.contrato_prestacao_servico}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          contrato_prestacao_servico: e.target.value,
                        }))
                      }
                      placeholder="Cláusulas essenciais de proteção..."
                      className="rounded-xl text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Itens 3 a 5 ficam salvos em turbo_metadata do curso.
                    </p>
                  </div>
                </div>
              </div>
            </TabsContent>
          )}

          {/* TAB 3: CONTEÚDO */}
          {activeTab === 'conteudo' && (
            <TabsContent value="conteudo" forceMount className="mt-0 space-y-4">
              <div className="p-4 rounded-2xl border border-border bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <span>Grade Curricular e Aulas</span>
                  </h4>
                  <Badge variant="outline" className="text-xs">
                    {course.total_lessons || 40} aulas
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Gerencie módulos, aulas, arquivos anexos e prompts do Professor IA pelo editor
                  pedagógico avançado da Comunidade.
                </p>
                <div className="pt-2 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="gradient-button rounded-xl font-bold text-xs gap-1.5 min-h-[44px]"
                    onClick={() => {
                      toast({
                        title: 'Editor Pedagógico',
                        description: 'Acesse o menu Pedagógico > Módulos para edição completa.',
                      })
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Abrir Editor Completo de Aulas</span>
                  </Button>
                </div>
              </div>
            </TabsContent>
          )}

          {/* TAB 4: ALUNOS & AVALIAÇÕES */}
          {activeTab === 'alunos' && (
            <TabsContent value="alunos" forceMount className="mt-0 space-y-6">
              <div className="p-4 rounded-2xl border border-border bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" />
                    <span>Alunos Matriculados neste Curso</span>
                  </h4>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {kpis.matriculados} inscritos
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="text-xs bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <Award className="w-3 h-3 mr-1" />
                      {kpis.certificados} certificados
                    </Badge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Consulte a lista de alunos com status de pagamento no Asaas, progresso no
                  laboratório e certificados emitidos.
                </p>
              </div>

              {/* Seção de Certificados Emitidos para este Curso */}
              <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-violet-600" />
                    <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">
                      Certificados de Conclusão Emitidos ({kpis.certificados})
                    </h4>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[11px] font-mono font-bold text-violet-600"
                  >
                    {kpis.certificados} Concluintes
                  </Badge>
                </div>

                {loadingCertificates ? (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    Carregando certificados emitidos...
                  </p>
                ) : courseCertificatesList.length > 0 ? (
                  <div className="space-y-2">
                    {courseCertificatesList.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-3 rounded-xl border border-border bg-background/80 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-bold text-foreground">
                            {cert.student_name ||
                              cert.expand?.user?.name ||
                              cert.expand?.user?.email ||
                              'Aluno Concluinte'}
                          </p>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <span>
                              Código:{' '}
                              <strong className="font-mono text-violet-600 dark:text-violet-400">
                                {cert.code}
                              </strong>
                            </span>
                            <span>•</span>
                            <span>Nota: {cert.score || 100}%</span>
                            <span>•</span>
                            <span>
                              {cert.issued_at
                                ? new Date(cert.issued_at).toLocaleDateString('pt-BR')
                                : ''}
                            </span>
                          </div>
                        </div>
                        <a
                          href={`/verificar-certificado/${cert.code}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 hover:underline dark:text-violet-400"
                        >
                          <span>Validar</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-4 space-y-1">
                    <p className="text-xs font-bold text-muted-foreground">
                      Nenhum certificado emitido para este curso ainda.
                    </p>
                    <p className="text-[11px] text-muted-foreground/70">
                      Quando os alunos concluírem o curso e emitirem o certificado, eles aparecerão
                      aqui com código de validação público.
                    </p>
                  </div>
                )}
              </div>

              {/* Seção de Moderação de Avaliações */}
              <div className="p-5 rounded-2xl border border-border bg-card space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-amber-500" />
                    <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">
                      Avaliações & Satisfação dos Alunos ({reviewsSummary.total})
                    </h4>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-500">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <span>
                      Média {reviewsSummary.total > 0 ? reviewsSummary.average.toFixed(1) : '0.0'} /
                      5.0
                    </span>
                  </div>
                </div>

                {/* Distribuição por estrelas */}
                <div className="grid grid-cols-5 gap-2 p-3 rounded-xl bg-muted/40 text-center">
                  {reviewsSummary.distribution.map((dist) => (
                    <div key={dist.stars} className="space-y-1">
                      <div className="text-[11px] font-bold text-muted-foreground flex items-center justify-center gap-1">
                        <span>{dist.stars}</span>
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                      </div>
                      <div className="text-xs font-extrabold text-foreground">{dist.count}</div>
                      <div className="text-[10px] text-muted-foreground">{dist.percent}%</div>
                    </div>
                  ))}
                </div>

                {/* Lista de Avaliações para Moderação */}
                {loadingReviews ? (
                  <p className="text-xs text-muted-foreground text-center py-4">
                    Carregando avaliações...
                  </p>
                ) : reviewsSummary.reviews.length > 0 ? (
                  <div className="space-y-2.5 pt-2">
                    {reviewsSummary.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-3.5 rounded-xl border border-border bg-background/80 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">
                              {rev.user_name || 'Aluno MudarCurso'}
                            </span>
                            <div className="flex items-center gap-0.5 text-amber-400">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= rev.rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-muted-foreground/30'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[10px] text-muted-foreground">
                              {rev.created ? new Date(rev.created).toLocaleDateString('pt-BR') : ''}
                            </span>
                          </div>

                          {rev.comment ? (
                            <p className="text-xs text-muted-foreground italic">"{rev.comment}"</p>
                          ) : (
                            <p className="text-[11px] text-muted-foreground/60 italic">
                              Sem comentário em texto
                            </p>
                          )}
                        </div>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteReviewByAdmin(rev.id)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-7 px-2 text-xs rounded-lg"
                          title="Excluir avaliação (Moderar spam/ofensivo)"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                          <span>Excluir</span>
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 space-y-1">
                    <p className="text-xs font-bold text-muted-foreground">
                      Nenhuma avaliação cadastrada ainda.
                    </p>
                    <p className="text-[11px] text-muted-foreground/70">
                      Assim que alunos matriculados avaliarem o curso, os depoimentos aparecerão
                      aqui.
                    </p>
                  </div>
                )}
              </div>
            </TabsContent>
          )}

          {/* TAB 5: CONFIGURAÇÕES */}
          {activeTab === 'config' && (
            <TabsContent value="config" forceMount className="mt-0 space-y-4">
              <div className="p-4 rounded-2xl border border-border bg-card space-y-4">
                <h4 className="text-xs font-extrabold text-foreground flex items-center gap-2">
                  <Settings className="w-4 h-4 text-primary" />
                  <span>Configurações Técnicas & Integrações</span>
                </h4>
                <div className="space-y-4 text-xs text-muted-foreground">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-foreground">
                      Slug do curso (URL na loja)
                    </Label>
                    <Input
                      value={formData.slug}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, slug: slugify(e.target.value) }))
                      }
                      className="rounded-xl h-11 min-h-[44px] text-xs font-mono font-bold"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Salvo no campo slug da coleção courses (único). Ex.: /cursos/{' '}
                      {formData.slug || course.slug}
                    </p>
                  </div>

                  <p>
                    • ID no PocketBase:{' '}
                    <span className="font-mono text-foreground">{course.id}</span>
                  </p>

                  <p>
                    • Gateway de pagamento:{' '}
                    <span className="text-emerald-500 font-bold">Asaas PIX / Cartão / Boleto</span>
                    <span className="block text-[10px] mt-0.5">
                      Checkout real via hook asaas_central_product_checkout (não configurável por
                      curso).
                    </span>
                  </p>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-foreground">Suporte IA Dedicado</Label>
                    <Input
                      value={formData.suporte_ia}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, suporte_ia: e.target.value }))
                      }
                      className="rounded-xl h-11 min-h-[44px] text-xs font-bold"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Salvo em turbo_metadata.suporte_ia (junto com os templates extras).
                    </p>
                  </div>
                </div>
              </div>
            </TabsContent>
          )}
        </div>

        {/* Inputs ocultos para importações */}
        <input
          ref={csvInputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleImportCsv(f)
            e.target.value = ''
          }}
        />
        <input
          ref={jsonInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleImportJson(f)
            e.target.value = ''
          }}
        />

        {/* Modal de Matrícula Manual */}
        <Dialog open={addStudentOpen} onOpenChange={setAddStudentOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle className="text-base font-black">Matricular Aluno</DialogTitle>
              <DialogDescription className="text-xs">
                Cria (ou reutiliza) o usuário pelo e-mail e gera a matrícula neste curso.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Nome do aluno</Label>
                <Input
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  autoComplete="off"
                  className="h-11 min-h-[44px] rounded-xl text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">E-mail</Label>
                <Input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  autoComplete="off"
                  className="h-11 min-h-[44px] rounded-xl text-xs"
                />
              </div>
              <Button
                className="w-full min-h-[44px] rounded-xl font-bold text-xs"
                disabled={addingStudent}
                onClick={() => void handleAddStudent()}
              >
                {addingStudent ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserPlus className="w-3.5 h-3.5" />
                )}
                <span>{addingStudent ? 'Matriculando...' : 'Confirmar matrícula'}</span>
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}
