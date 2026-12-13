import { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Sparkles,
  Award,
  Layers,
  PlusCircle,
  Compass,
  Share2,
  Upload,
  GraduationCap,
  Star,
  Copy,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Confetti } from '@/components/community/CommunityUI'
import { EmptyState, SkeletonBlock, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { useAuth } from '@/contexts/AuthContext'
import { recordJourneyEvent } from '@/services/studentJourneyService'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/utils'
import {
  createCertificate,
  listCertificates,
  listClassroomLessons,
  listUserLessonProgress,
  updateLessonProgress,
  evaluateAndAwardBadges,
} from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import { dispatchSalaDeAulaShareToCrm } from '@/services/salaDeAulaCrmDispatch'
import { duplicateCourse } from '@/services/courseDuplication'
import type { ClassroomLessonRecord, LessonProgressRecord } from '@/types/community'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Suspense } from 'react'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { LessonEditorModal } from '@/components/classroom/LessonEditorModal'
import { updateClassroomLessonFull, createClassroomLessonForModule } from '@/services/community'
import { LessonPlayerModal } from '@/components/classroom/LessonPlayerModal'
import { ExcelCourseLessonListView } from '@/components/classroom/ExcelCourseLessonListView'
import { ModernCourseExperience } from '@/components/classroom/ModernCourseExperience'
import { ImportLessonModal } from '@/components/student/ImportLessonModal'

// Lazy loading de modais grandes de autoria da Sala de Aula
const MagicAuthorModal = lazyWithRetry(() =>
  import('@/components/classroom/MagicAuthorModal').then((m) => ({ default: m.MagicAuthorModal })),
)
const LessonAdvancedEditorModal = lazyWithRetry(() =>
  import('@/components/classroom/LessonAdvancedEditorModal').then((m) => ({
    default: m.LessonAdvancedEditorModal,
  })),
)
const CourseTurboGeneratorModal = lazyWithRetry(() =>
  import('@/components/classroom/CourseTurboGeneratorModal').then((m) => ({
    default: m.CourseTurboGeneratorModal,
  })),
)
const CourseMindMapModal = lazyWithRetry(() =>
  import('@/components/classroom/CourseMindMapModal').then((m) => ({
    default: m.CourseMindMapModal,
  })),
)
const LabPracticalConfigModal = lazyWithRetry(() =>
  import('@/components/classroom/LabPracticalConfigModal').then((m) => ({
    default: m.LabPracticalConfigModal,
  })),
)
const MagicCastModal = lazyWithRetry(() =>
  import('@/components/classroom/MagicCastModal').then((m) => ({ default: m.MagicCastModal })),
)
const CourseSettingsModal = lazyWithRetry(() =>
  import('@/components/classroom/CourseSettingsModal').then((m) => ({
    default: m.CourseSettingsModal,
  })),
)
const StandardizeCatalogModal = lazyWithRetry(() =>
  import('@/components/classroom/StandardizeCatalogModal').then((m) => ({
    default: m.StandardizeCatalogModal,
  })),
)
const CourseProgressModal = lazyWithRetry(() =>
  import('@/components/classroom/CourseProgressModal').then((m) => ({
    default: m.CourseProgressModal,
  })),
)
const CourseSetupWizardModal = lazyWithRetry(() =>
  import('@/components/classroom/CourseSetupWizardModal').then((m) => ({
    default: m.CourseSetupWizardModal,
  })),
)
import { listCourses } from '@/services/community'
import { CourseRecord } from '@/types/community'
import { LearningTracksView } from '@/components/classroom/LearningTracksView'
import { CoursesCatalogView } from '@/components/classroom/CoursesCatalogView'
import { CourseStudentsModal } from '@/components/classroom/CourseStudentsModal'
import { deleteClassroomLesson } from '@/services/community'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { RoleBadge } from '@/components/common/RoleBadge'
import { AccessDenied } from '@/components/common/AccessDenied'
import { getUserPermissions } from '@/lib/roles'
import {
  listCourseModules,
  updateCourseModule,
  getCourseHeaderSettings,
  saveCourseHeaderSettings,
} from '@/services/community'
import type { CourseModuleRecord, CourseHeaderSettings } from '@/types/community'
import { DonnaExplicaWidget } from '@/components/classroom/DonnaExplicaWidget'
import { CourseFeedbackModal } from '@/components/classroom/CourseFeedbackModal'
import { SalaDeAulaCreationModal } from '@/components/classroom/SalaDeAulaCreationModal'
import { CourseCompletionCertificateModal } from '@/components/classroom/CourseCompletionCertificateModal'
import { CourseShareModal } from '@/components/classroom/CourseShareModal'
import {
  getClassroomPanelConfig,
  saveClassroomPanelConfig,
  type ClassroomPanelConfig,
  DEFAULT_CLASSROOM_PANEL_CONFIG,
} from '@/services/classroomPanelService'
import { EdicaoAvancadaSalaDeAulaModal } from '@/components/classroom/EdicaoAvancadaSalaDeAulaModal'
import {
  SlidersHorizontal,
  ExternalLink,
  BookMarked,
  FileQuestion,
  FolderDown,
  Keyboard,
  UserCheck,
  Check,
  Edit2,
  Flame,
  ChevronDown,
} from 'lucide-react'

export default function SalaDeAula() {
  const { user, refreshUser } = useAuth()
  const perms = getUserPermissions(user)
  // Permissão de edição do catálogo/aulas: admin_master e professor
  // GATE CANÔNICO: configurar CURSOS é exclusivo do Admin Master.
  // Professor (canCreateContent) e aluno não veem nenhum controle de configuração.
  const isAdminMaster = perms.isAdminMaster
  const canManageCourse = isAdminMaster
  const isAdmin = isAdminMaster
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  usePageMeta({
    title: 'Comunidade MudarCurso — Sala de Aula & Trilhas de Aprendizagem',
    description:
      'Acesse suas aulas, módulos interativos, materiais de estudo e acompanhe seu progresso de aprendizagem na Sala de Aula MudarCurso.',
    canonicalUrl: '/comunidade/sala-de-aula',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Comunidade', path: '/comunidade' },
      { name: 'Sala de Aula', path: '/comunidade/sala-de-aula' },
    ],
  })

  // Controle de Visualização: 'tracks' (Trilhas de Aprendizagem com IA), 'modern' (Módulos), 'excel' ou 'all'
  const [viewMode, setViewMode] = useState<'tracks' | 'modern' | 'excel' | 'all'>('modern')
  const [advancedEditorOpen, setAdvancedEditorOpen] = useState(false)
  const [advancedEditorLesson, setAdvancedEditorLesson] = useState<ClassroomLessonRecord | null>(
    null,
  )
  const [advancedEditorInitialTab, setAdvancedEditorInitialTab] = useState<
    | 'basico'
    | 'ia_import'
    | 'lab'
    | 'quiz'
    | 'scorm'
    | 'links'
    | 'incorporar'
    | 'tags'
    | 'notas'
    | 'premium'
  >('incorporar')

  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [courseModules, setCourseModules] = useState<CourseModuleRecord[]>([])
  const [headerSettings, setHeaderSettings] = useState<CourseHeaderSettings>({
    title: 'Informática Essencial',
    tagline: 'Portfólio + rotinas digitais. Domine o computador do zero!',
    highlightQuote: 'Domine o computador do zero! 💻',
    badgeProgram: '🎓 Programa Completo',
    badgeTrack: '⭐ Freelancer Digital',
    turboBadge: 'IA OFICIAL',
    totalHours: '6h',
    modulesCount: 11,
    lessonsCount: 24,
    bonusInfo: 'Acesso vitalício aos modelos em PDF e tutoriais de apoio',
    customMessage: 'Certificação inclusa reconhecida pelo mercado de trabalho',
    colorPreset: 'roxo-rosa',
    welcomeMessage:
      'Boas-vindas à Sala de Aula! Siga os módulos com constância para conquistar seu certificado.',
    requireSequentialProgress: true,
    sequentialPassingScore: 80,
  })
  const [progressList, setProgressList] = useState<LessonProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [confetti, setConfetti] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState<string>('')
  const [creationModalOpen, setCreationModalOpen] = useState(false)
  const [completionCertModalOpen, setCompletionCertModalOpen] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const [importLessonModalOpen, setImportLessonModalOpen] = useState(false)
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false)
  // Assistente de configuração em modo edição (aberto preenchido com o curso ativo)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [isDuplicating, setIsDuplicating] = useState(false)
  // Busca e filtros da listagem de cursos (select + catálogo)
  const [courseSearch, setCourseSearch] = useState('')
  const [courseCategoryFilter, setCourseCategoryFilter] = useState('todas')
  const [courseStatusFilter, setCourseStatusFilter] = useState<'todos' | 'publicado' | 'rascunho'>(
    'todos',
  )

  // Modais de edição e player
  const [courseSettingsModalOpen, setCourseSettingsModalOpen] = useState(false)
  const [standardizeCatalogOpen, setStandardizeCatalogOpen] = useState(false)
  const [courseProgressReportOpen, setCourseProgressReportOpen] = useState(false)
  const [allCourses, setAllCourses] = useState<CourseRecord[]>([])
  const [labPracticalConfigOpen, setLabPracticalConfigOpen] = useState(false)
  const [magicAuthorOpen, setMagicAuthorOpen] = useState(false)
  const [turboModalOpen, setTurboModalOpen] = useState(false)
  const [mindMapOpen, setMindMapOpen] = useState(false)
  const [magicCastOpen, setMagicCastOpen] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)

  // Modo de Edição Avançado do Admin Master na Sala de Aula (igual ao da 0.0.314 no dashboard)
  const [panelConfig, setPanelConfig] = useState<ClassroomPanelConfig>(
    DEFAULT_CLASSROOM_PANEL_CONFIG,
  )
  const [adminMasterEditOpen, setAdminMasterEditOpen] = useState(false)
  const [inlineEditingKey, setInlineEditingKey] = useState<string | null>(null)
  const [inlineEditingValue, setInlineEditingValue] = useState<string>('')
  const [lessonToEdit, setLessonToEdit] = useState<ClassroomLessonRecord | null>(null)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [lessonToPlay, setLessonToPlay] = useState<ClassroomLessonRecord | null>(null)
  const [certificates, setCertificates] = useState<any[]>([])
  const [issuingTrack, setIssuingTrack] = useState<string | null>(null)

  // Modal de Estudantes do Curso/Trilha
  const [studentsModalOpen, setStudentsModalOpen] = useState(false)
  const [studentsModalCourseId, setStudentsModalCourseId] = useState('')
  const [studentsModalCourseTitle, setStudentsModalCourseTitle] = useState('')

  const loadData = async () => {
    try {
      const [
        fetchedLessons,
        fetchedProgress,
        fetchedCerts,
        fetchedModules,
        fetchedHeader,
        fetchedAllCourses,
        fetchedPanelConfig,
      ] = await Promise.all([
        listClassroomLessons(isAdmin),
        listUserLessonProgress(),
        listCertificates(),
        listCourseModules(),
        getCourseHeaderSettings(),
        listCourses().catch(() => []),
        getClassroomPanelConfig(),
      ])
      setLessons(fetchedLessons)
      if (fetchedPanelConfig) {
        setPanelConfig(fetchedPanelConfig)
      }
      setProgressList(fetchedProgress)
      setCertificates(fetchedCerts)

      // Alunos comuns só veem cursos publicados (Admin Master/Professor veem todos)
      const visibleCourses = canManageCourse
        ? fetchedAllCourses
        : fetchedAllCourses.filter((c) => c.is_published !== false)
      setAllCourses(visibleCourses)

      // Determinar curso ativo inicial: query param `?curso=...`, ou Windows 11 (bitwkxar7t45g38), ou primeiro curso
      const paramCourse = searchParams.get('curso')
      const windowsCourse = visibleCourses.find(
        (c) => c.slug === 'windows-11' || c.id === 'bitwkxar7t45g38',
      )
      const initialCourse =
        visibleCourses.find((c) => c.id === paramCourse || c.slug === paramCourse) ||
        windowsCourse ||
        visibleCourses[0]

      const activeCourseId = initialCourse?.id || 'bitwkxar7t45g38'
      setSelectedCourseId(activeCourseId)

      // Filtrar módulos do curso ativo (com fallback se vazio)
      const currentCourseModules = fetchedModules
        .filter((m) => m.course === activeCourseId || (m as any).course_id === activeCourseId)
        .sort((a, b) => (a.order || 0) - (b.order || 0))

      // Alunos só veem módulos publicados (status !== 'rascunho'); gestão vê todos
      const visibleModules = canManageCourse
        ? currentCourseModules
        : currentCourseModules.filter((m) => m.status !== 'rascunho')
      setCourseModules(
        visibleModules.length > 0
          ? visibleModules
          : fetchedModules
              .filter((m) => !m.course || m.course === 'rquat03qlyrt9pz')
              .filter((m) => canManageCourse || m.status !== 'rascunho'),
      )

      if (fetchedHeader) {
        setHeaderSettings({
          ...fetchedHeader,
          title: initialCourse?.title || fetchedHeader.title,
          accent_color: initialCourse?.accent_color || fetchedHeader.accent_color,
          font_family: initialCourse?.font_family || fetchedHeader.font_family,
          totalHours: initialCourse?.duration_hours
            ? `${initialCourse.duration_hours}h`
            : fetchedHeader.totalHours,
          requireSequentialProgress:
            initialCourse?.navigation_settings?.progression_mode === 'free' ? false : true,
        })
      }

      // Auto-abrir player se houver parâmetro `?aula=` na rota
      const targetAulaId = searchParams.get('aula')
      if (targetAulaId) {
        const foundLesson = fetchedLessons.find((l) => l.id === targetAulaId)
        if (foundLesson) {
          setLessonToPlay(foundLesson)
          setPlayerOpen(true)
        }
      }
    } catch {
      toast.error('Não foi possível carregar as aulas da Sala de Aula.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveHeaderSettings = async (newSettings: CourseHeaderSettings) => {
    const saved = await saveCourseHeaderSettings(newSettings)
    setHeaderSettings(saved || newSettings)
  }

  // Salvar alteração inline rápida (Admin Master)
  const handleCommitInlineEdit = async (fieldKey: string, newValue: string) => {
    const trimmed = newValue.trim()
    if (!trimmed) {
      setInlineEditingKey(null)
      return
    }

    let updated = { ...panelConfig }
    if (fieldKey === 'headerTitle') {
      updated.headerTitle = trimmed
    } else if (fieldKey === 'headerSubtitle') {
      updated.headerSubtitle = trimmed
    } else if (fieldKey === 'quickTipTitle') {
      updated.quickTipTitle = trimmed
    } else if (fieldKey.startsWith('program-title-')) {
      const progId = fieldKey.replace('program-title-', '')
      updated.programs = updated.programs.map((p) =>
        p.id === progId ? { ...p, title: trimmed } : p,
      )
    } else if (fieldKey.startsWith('link-label-')) {
      const linkId = fieldKey.replace('link-label-', '')
      updated.quickLinks = updated.quickLinks.map((l) =>
        l.id === linkId ? { ...l, label: trimmed } : l,
      )
    } else if (fieldKey.startsWith('tab-label-')) {
      const tabId = fieldKey.replace('tab-label-', '')
      updated.tabs = updated.tabs.map((t) => (t.id === tabId ? { ...t, label: trimmed } : t))
    }

    setPanelConfig(updated)
    setInlineEditingKey(null)

    try {
      await saveClassroomPanelConfig(updated)
      toast.success('Alteração salva para todos os usuários!')
    } catch {
      toast.error('Não foi possível salvar a alteração no servidor.')
    }
  }

  const handleSaveModuleConectinove = async (
    moduleId: string,
    data: Partial<CourseModuleRecord>,
  ) => {
    const updated = await updateCourseModule(moduleId, data)
    setCourseModules((prev) => prev.map((m) => (m.id === moduleId ? updated : m)))
  }

  // Duplicar o curso ativo (curso + módulos + aulas) com slug único
  const handleDuplicateCourse = async () => {
    if (!activeCourse) return
    setIsDuplicating(true)
    try {
      const result = await duplicateCourse(activeCourse.id)
      toast.success(`Curso duplicado: "${result.course.title}"`, {
        description: `${result.modulesCopied} módulo(s) e ${result.lessonsCopied} aula(s) copiados${
          result.lessonsFailed > 0 ? ` · ${result.lessonsFailed} aula(s) falharam` : ''
        }. Slug único: ${result.course.slug}.`,
      })
      await loadData()
      setSelectedCourseId(result.course.id)
    } catch {
      toast.error('Não foi possível duplicar o curso. Tente novamente.')
    } finally {
      setIsDuplicating(false)
    }
  }

  // Categorias disponíveis na listagem de cursos (campo category, com fallback track)
  const courseCategories = useMemo(() => {
    const list = allCourses
      .map((c) => String((c as any).category || (c as any).track || '').trim())
      .filter(Boolean)
    return Array.from(new Set(list))
  }, [allCourses])

  // Cursos após busca + filtros (mantém o curso selecionado sempre visível)
  const filteredCourseOptions = useMemo(() => {
    const q = courseSearch.trim().toLowerCase()
    const list = allCourses.filter((c) => {
      if (q && !`${c.title} ${c.slug}`.toLowerCase().includes(q)) return false
      const cat = String((c as any).category || (c as any).track || '').trim()
      if (courseCategoryFilter !== 'todas' && cat !== courseCategoryFilter) return false
      if (courseStatusFilter === 'publicado' && c.is_published === false) return false
      if (courseStatusFilter === 'rascunho' && c.is_published !== false) return false
      return true
    })
    if (selectedCourseId && !list.some((c) => c.id === selectedCourseId)) {
      const sel = allCourses.find((c) => c.id === selectedCourseId)
      if (sel) list.unshift(sel)
    }
    return list
  }, [allCourses, courseSearch, courseCategoryFilter, courseStatusFilter, selectedCourseId])

  useEffect(() => {
    void loadData()
  }, [isAdmin])

  const progressMap = useMemo(() => {
    const map = new Map<string, LessonProgressRecord>()
    for (const p of progressList) {
      map.set(p.lesson, p)
    }
    return map
  }, [progressList])

  const handleStatusChange = async (
    lessonId: string,
    status: 'nao_iniciada' | 'em_andamento' | 'concluida',
  ) => {
    setUpdatingId(lessonId)
    try {
      const res = await updateLessonProgress(lessonId, status)
      setProgressList((prev) => {
        const filtered = prev.filter((item) => item.lesson !== lessonId)
        return [
          ...filtered,
          {
            id: res.progress_id,
            lesson: lessonId,
            user: user?.id || '',
            status: res.status,
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
            collectionId: '',
            collectionName: 'lesson_progress',
          },
        ]
      })

      if (res.completed && res.xp_added > 0) {
        setConfetti(true)
        toast.success(`Parabéns! Aula concluída +${res.xp_added} XP 🎓`, {
          description: 'Seu nível e ranking foram atualizados!',
        })

        if (res.certificate_issued) {
          toast.success('🏆 Certificado desbloqueado!', {
            description: `Você atingiu 100% de conclusão em "${res.certificate_issued.course_title}". Código: ${res.certificate_issued.code}`,
            action: {
              label: 'Ver Certificado',
              onClick: () => navigate('/comunidade/certificados'),
            },
          })
        }

        if (user?.id) {
          void recordJourneyEvent({
            person_id: user.id,
            course_id: selectedCourseId,
            event_type: 'lesson_completed',
            channel: 'site',
            status: 'completed',
            metadata: { lesson_id: lessonId, xp_earned: res.xp_added },
          })
        }

        await refreshUser()
      } else if (status === 'em_andamento') {
        if (user?.id) {
          void recordJourneyEvent({
            person_id: user.id,
            course_id: selectedCourseId,
            event_type: 'lesson_started',
            channel: 'site',
            metadata: { lesson_id: lessonId },
          })
        }
        toast.info('Aula iniciada! Bons estudos e mantenha o foco 🎯')
      } else {
        toast.info('Status da aula atualizado.')
      }
    } catch (error) {
      toast.error('Não foi possível atualizar o progresso da aula.')
    } finally {
      setUpdatingId(null)
    }
  }

  // Objeto do curso ativo atual (incondicional antes de qualquer return)
  const activeCourse = useMemo(() => {
    return allCourses.find((c) => c.id === selectedCourseId) || allCourses[0] || null
  }, [allCourses, selectedCourseId])

  // Aulas do curso selecionado. NUNCA vaza aulas de outro curso: se o filtro não
  // encontra nada (aulas legadas sem course_id), devolve vazio e a UI mostra estado
  // vazio tratado, em vez de mostrar o acervo completo misturado.
  const activeCourseLessons = useMemo(() => {
    if (!selectedCourseId) return []
    return lessons.filter(
      (l) => l.course_id === selectedCourseId || (l as any).course === selectedCourseId,
    )
  }, [lessons, selectedCourseId])

  // Troca de curso selecionado na interface
  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId)
    const target = allCourses.find((c) => c.id === courseId)
    if (target) {
      setHeaderSettings((prev) => ({
        ...prev,
        title: target.title,
        accent_color: target.accent_color || prev.accent_color,
        font_family: target.font_family || prev.font_family,
        totalHours: (target as any).duration_hours
          ? `${(target as any).duration_hours}h`
          : prev.totalHours,
        requireSequentialProgress:
          target.navigation_settings?.progression_mode === 'free' ? false : true,
      }))
    }
  }

  const openCreateModal = () => {
    setLessonToEdit(null)
    setEditorOpen(true)
  }

  // Compartilhar a Sala de Aula (ou módulo ativo) com alunos: copia o link público
  const handleShareWithStudents = async () => {
    const identifier = activeCourse?.slug || activeCourse?.id || selectedCourseId
    if (!identifier) {
      toast.error('Selecione um curso antes de compartilhar.')
      return
    }
    const url = `${window.location.origin}/comunidade/sala-de-aula?curso=${encodeURIComponent(identifier)}`
    // CRM: evento 'compartilhamento' no log unificado (fire-and-forget, nunca falha o share)
    void dispatchSalaDeAulaShareToCrm({
      courseId: activeCourse?.id || selectedCourseId,
      courseTitle: activeCourse?.title || headerSettings.title,
      link: url,
      autor: user?.name || 'Professor MudarCurso',
    })
    try {
      await navigator.clipboard.writeText(url)
      toast.success(
        `Link da sala "${activeCourse?.title || headerSettings.title}" copiado! Envie aos alunos. 🔗`,
        {
          description: url,
          duration: 5000,
        },
      )
    } catch {
      toast.error('Não foi possível copiar o link automaticamente.', {
        description: url,
        duration: 8000,
      })
    }
  }

  const openEditModal = (lesson: ClassroomLessonRecord) => {
    setLessonToEdit(lesson)
    setEditorOpen(true)
  }

  const openAdvancedEditor = (
    lesson: ClassroomLessonRecord,
    tab:
      | 'basico'
      | 'ia_import'
      | 'lab'
      | 'quiz'
      | 'scorm'
      | 'links'
      | 'incorporar'
      | 'tags'
      | 'notas'
      | 'premium' = 'incorporar',
  ) => {
    setAdvancedEditorLesson(lesson)
    setAdvancedEditorInitialTab(tab)
    setAdvancedEditorOpen(true)
  }

  const openPlayer = (lesson: ClassroomLessonRecord) => {
    setLessonToPlay(lesson)
    setPlayerOpen(true)
  }

  // Aplica o resultado do MagicAuthor na aula-alvo (aula indicada no payload ou aula aberta no player)
  const handleMagicAuthorSave = async (payload?: {
    lessonId?: string
    contentHtml?: string
    title?: string
    description?: string
    labConfig?: any
    quizConfig?: any
  }) => {
    const targetId = payload?.lessonId || lessonToPlay?.id
    if (targetId && payload?.contentHtml) {
      try {
        const existing = lessons.find((l) => l.id === targetId)
        const existingTags = Array.isArray(existing?.tags) ? [...existing.tags] : []
        if (!existingTags.includes('MagicAuthor')) {
          existingTags.push('MagicAuthor')
        }
        await updateClassroomLessonFull(targetId, {
          content: payload.contentHtml,
          tags: existingTags,
        })
        toast.success('Conteúdo do MagicAuthor aplicado na aula com sucesso!')
      } catch {
        toast.error('Não foi possível salvar o conteúdo na aula-alvo.')
      }
    } else if (payload?.contentHtml && payload?.title) {
      // Modo Segundo Cérebro sem aula-alvo: cria a aula nova no curso ativo
      try {
        const created = await createClassroomLessonForModule({
          title: payload.title,
          description: payload.description || 'Conteúdo criado no MagicAuthor — Segundo Cérebro.',
          duration_minutes: 10,
          track: activeCourse?.title || 'Informática',
          course_id: activeCourse?.id || '',
          module_id: courseModules?.[0]?.id || '',
          content: payload.contentHtml,
        })
        if (created?.id) {
          await updateClassroomLessonFull(created.id, { tags: ['MagicAuthor'] }).catch(() => {})
        }
        toast.success('Aula do Segundo Cérebro salva no curso com sucesso!', {
          description: 'Ela já aparece no catálogo deste curso.',
        })
      } catch {
        toast.error('Não foi possível salvar a aula do Segundo Cérebro no curso.')
      }
    }
    await loadData()
  }

  // Carregamento no padrão do portal: skeletons de cards (PortalPrimitives)
  if (loading)
    return (
      <div className="mx-auto max-w-6xl space-y-6" aria-busy="true">
        <SkeletonBlock className="h-[76px] w-full rounded-2xl" />
        <SkeletonBlock className="h-20 w-full rounded-2xl" />
        <SkeletonBlock className="h-24 w-full rounded-2xl" />
        <SkeletonCardRows rows={4} />
      </div>
    )

  // Emissão de Certificado
  const handleIssueCertificate = async (
    trackName: string,
    trackLessons: ClassroomLessonRecord[],
  ) => {
    if (!user) return
    setIssuingTrack(trackName)
    try {
      // Calcular minutos totais
      const totalMinutes = trackLessons.reduce((sum, l) => sum + (l.duration_minutes || 0), 0)
      const hours = Math.max(1, Math.round(totalMinutes / 60))
      const rand1 = Math.random().toString(36).substring(2, 6).toUpperCase()
      const rand2 = Math.random().toString(36).substring(2, 6).toUpperCase()
      const code = `MUDAR-${rand1}-${rand2}`
      const dateStr = new Date().toLocaleDateString('pt-BR')

      // 1. Salvar no backend PocketBase se ainda não existir
      let existingCert = certificates.find((c) => c.track === trackName)
      if (!existingCert) {
        existingCert = await createCertificate({
          track: trackName,
          user_name: user.name || 'Estudante MudarCurso',
          duration_hours: hours,
          issued_at: new Date().toISOString(),
          code,
          lessons_count: trackLessons.length,
        })
        setCertificates((prev) => [...prev, existingCert])
      }

      // 2. Gerar e baixar PDF
      downloadCertificatePdf({
        userName: user.name || 'Estudante MudarCurso',
        track: trackName,
        hours: existingCert.duration_hours || hours,
        lessonsCount: trackLessons.length,
        issueDate: dateStr,
        verificationCode: existingCert.code || code,
      })

      setConfetti(true)
      toast.success(`Certificado de ${trackName} emitido com sucesso! 🎓`, {
        description: 'O arquivo PDF foi baixado para o seu dispositivo.',
      })
    } catch (err) {
      toast.error('Não foi possível emitir o certificado no momento.')
    } finally {
      setIssuingTrack(null)
    }
  }

  return (
    <>
      <Confetti active={confetti} onDone={() => setConfetti(false)} />
      {courseSettingsModalOpen && (
        <Suspense fallback={null}>
          <CourseSettingsModal
            open={courseSettingsModalOpen}
            onClose={() => setCourseSettingsModalOpen(false)}
            settings={headerSettings}
            courseSlug={activeCourse?.slug || 'domine-informatica'}
            onSave={async (updated) => {
              const merged = { ...headerSettings, ...updated }
              const saved = await saveCourseHeaderSettings(merged)
              setHeaderSettings(saved || merged)
              await loadData()
            }}
          />
        </Suspense>
      )}
      {standardizeCatalogOpen && (
        <Suspense fallback={null}>
          <StandardizeCatalogModal
            open={standardizeCatalogOpen}
            onClose={() => setStandardizeCatalogOpen(false)}
            courses={allCourses}
            onCourseUpdated={() => {
              void loadData()
            }}
          />
        </Suspense>
      )}
      {magicAuthorOpen && (
        <Suspense fallback={null}>
          <MagicAuthorModal
            open={magicAuthorOpen}
            onClose={() => setMagicAuthorOpen(false)}
            modules={courseModules}
            lessons={activeCourseLessons}
            courseSlug={activeCourse?.slug || undefined}
            courseTitle={activeCourse?.title || headerSettings.title}
            onSave={handleMagicAuthorSave}
            targetLesson={lessonToPlay}
            onNavigateToCourseHome={() => {
              setViewMode('modern')
              void loadData()
            }}
            onSaveCourseHome={(settings) => {
              if (settings) {
                setHeaderSettings((prev) => ({ ...prev, ...settings }))
              }
              setViewMode('modern')
              void loadData()
            }}
          />
        </Suspense>
      )}
      {turboModalOpen && (
        <Suspense fallback={null}>
          <CourseTurboGeneratorModal
            open={turboModalOpen}
            onClose={() => setTurboModalOpen(false)}
            onCourseCreated={() => void loadData()}
            onOpenMagicAuthor={(_firstModuleId) => {
              setViewMode('modern')
              setMagicAuthorOpen(true)
            }}
            onOpenMindMap={(courseTitle) => {
              if (courseTitle) {
                setHeaderSettings((prev) => ({ ...prev, title: courseTitle }))
              }
              setMindMapOpen(true)
            }}
            onNavigateToCourseHome={() => {
              setViewMode('modern')
              void loadData()
            }}
          />
        </Suspense>
      )}
      {mindMapOpen && (
        <Suspense fallback={null}>
          <CourseMindMapModal
            isOpen={mindMapOpen}
            onClose={() => setMindMapOpen(false)}
            courseSlug={activeCourse?.slug || 'domine-informatica'}
            courseTitle={activeCourse?.title || headerSettings.title || 'Informática Essencial'}
          />
        </Suspense>
      )}
      {magicCastOpen && (
        <Suspense fallback={null}>
          <MagicCastModal
            isOpen={magicCastOpen}
            onClose={() => setMagicCastOpen(false)}
            courseSlug={activeCourse?.slug || 'domine-informatica'}
            courseTitle={activeCourse?.title || headerSettings.title || 'Informática Essencial'}
          />
        </Suspense>
      )}
      <LessonEditorModal
        open={editorOpen}
        lessonToEdit={lessonToEdit}
        onClose={() => setEditorOpen(false)}
        onSaved={() => void loadData()}
        onOpenAdvancedEditor={(lesson) => {
          setEditorOpen(false)
          openAdvancedEditor(lesson, 'basico')
        }}
      />{' '}
      {advancedEditorOpen && (
        <Suspense fallback={null}>
          <LessonAdvancedEditorModal
            open={advancedEditorOpen}
            lesson={advancedEditorLesson}
            allLessons={lessons}
            initialTab={advancedEditorInitialTab}
            onClose={() => setAdvancedEditorOpen(false)}
            onSaved={() => {
              void loadData()
              toast.success('Aula atualizada com sucesso!')
            }}
          />
        </Suspense>
      )}
      <LessonPlayerModal
        open={playerOpen}
        lesson={lessonToPlay}
        courseTitle={activeCourse?.title || headerSettings?.title || 'Illustrator Profissional'}
        courseModules={courseModules}
        allLessons={activeCourseLessons}
        onClose={() => setPlayerOpen(false)}
        onSelectLesson={(lesson) => openPlayer(lesson)}
        onProgressUpdated={() => void loadData()}
        onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'basico')}
      />
      {labPracticalConfigOpen && (
        <Suspense fallback={null}>
          <LabPracticalConfigModal
            open={labPracticalConfigOpen}
            onClose={() => setLabPracticalConfigOpen(false)}
            onSaved={() => {
              void loadData()
              toast.success('Configurações do Laboratório CtOnline atualizadas!')
            }}
          />
        </Suspense>
      )}
      {/* Modal Unificado de Criação de Trilhas, Cursos, Módulos e Aulas */}
      <SalaDeAulaCreationModal
        open={creationModalOpen}
        onClose={() => setCreationModalOpen(false)}
        availableCourses={allCourses}
        availableModules={courseModules}
        defaultCourseId={selectedCourseId}
        onSuccess={async (type, newId) => {
          await loadData()
          if (type === 'curso' && newId) {
            setSelectedCourseId(newId)
          }
        }}
      />
      {/* Modal de Relatório de Progresso do Curso (Aluno e Admin) */}
      {courseProgressReportOpen && (
        <Suspense fallback={null}>
          <CourseProgressModal
            open={courseProgressReportOpen}
            onClose={() => setCourseProgressReportOpen(false)}
            courseId={selectedCourseId}
            courseTitle={activeCourse?.title || headerSettings.title}
            courseSlug={activeCourse?.slug || 'windows-11'}
            modules={courseModules}
            lessons={activeCourseLessons}
            progressMap={progressMap}
            isAdmin={perms.isAdminMaster}
          />
        </Suspense>
      )}
      {/* Modal de Conclusão e Certificado Oficial com 100% */}
      <CourseCompletionCertificateModal
        open={completionCertModalOpen}
        onClose={() => setCompletionCertModalOpen(false)}
        course={activeCourse}
        lessons={activeCourseLessons}
        progressMap={progressMap}
        userName={user?.name || 'Estudante MudarCurso'}
        onCertificateIssued={(cert) => {
          setCertificates((prev) => [...prev, cert])
          setConfetti(true)
        }}
      />
      {/* Modal de Compartilhamento Avançado do Curso Ativo (Admin Master) */}
      <CourseShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        courseId={activeCourse?.id || selectedCourseId}
        courseTitle={activeCourse?.title || headerSettings.title}
        courseSlug={activeCourse?.slug || ''}
        isPublished={Boolean(activeCourse?.is_published ?? true)}
        onTogglePublished={(newValue) => {
          const targetId = activeCourse?.id || selectedCourseId
          setAllCourses((prev) =>
            prev.map((c) =>
              c.id === targetId
                ? {
                    ...c,
                    is_published: newValue,
                    published_at: newValue ? new Date().toISOString() : c.published_at,
                  }
                : c,
            ),
          )
        }}
      />{' '}
      {/* Modal de Edição Avançada da Sala de Aula (Admin Master) */}
      {perms.isAdminMaster && (
        <EdicaoAvancadaSalaDeAulaModal
          open={adminMasterEditOpen}
          onOpenChange={setAdminMasterEditOpen}
          config={panelConfig}
          onConfigSaved={(updated) => setPanelConfig(updated)}
        />
      )}
      <div
        className="mx-auto max-w-6xl space-y-6"
        style={{
          backgroundColor: headerSettings.page_bg_color || undefined,
          color: headerSettings.page_text_color || undefined,
        }}
      >
        {/* Barra Superior de Identificação & Modo Edição Admin Master */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-violet-600/10 via-pink-600/10 to-indigo-600/10 border border-violet-200 dark:border-violet-900 shadow-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white font-black text-xs">
                360
              </span>
              {perms.isAdminMaster && inlineEditingKey === 'headerTitle' ? (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={inlineEditingValue}
                    onChange={(e) => setInlineEditingValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter')
                        void handleCommitInlineEdit('headerTitle', inlineEditingValue)
                      if (e.key === 'Escape') setInlineEditingKey(null)
                    }}
                    autoFocus
                    className="h-8 px-2.5 text-base sm:text-lg font-black rounded-lg border-2 border-violet-500 bg-background text-foreground shadow-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleCommitInlineEdit('headerTitle', inlineEditingValue)}
                    className="h-8 px-2.5 rounded-lg bg-violet-600 text-white text-xs font-bold hover:bg-violet-700"
                  >
                    Salvar
                  </button>
                  <button
                    type="button"
                    onClick={() => setInlineEditingKey(null)}
                    className="h-8 px-2 rounded-lg border text-xs text-muted-foreground hover:bg-muted"
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 group">
                  <h1 className="text-base sm:text-lg font-black text-foreground">
                    {panelConfig.headerTitle || 'Sala de Aula Virtual'}
                  </h1>
                  {perms.isAdminMaster && (
                    <button
                      type="button"
                      onClick={() => {
                        setInlineEditingKey('headerTitle')
                        setInlineEditingValue(panelConfig.headerTitle || 'Sala de Aula Virtual')
                      }}
                      className="opacity-60 hover:opacity-100 transition p-1 rounded-md text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                      title="Editar título inline (Admin Master)"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {perms.isAdminMaster && inlineEditingKey === 'headerSubtitle' ? (
              <div className="flex items-center gap-1.5 pt-1">
                <input
                  type="text"
                  value={inlineEditingValue}
                  onChange={(e) => setInlineEditingValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter')
                      void handleCommitInlineEdit('headerSubtitle', inlineEditingValue)
                    if (e.key === 'Escape') setInlineEditingKey(null)
                  }}
                  autoFocus
                  className="h-7 px-2 text-xs font-medium rounded-lg border-2 border-violet-500 bg-background text-foreground w-full max-w-md focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleCommitInlineEdit('headerSubtitle', inlineEditingValue)}
                  className="h-7 px-2 rounded-lg bg-violet-600 text-white text-xs font-bold"
                >
                  OK
                </button>
              </div>
            ) : (
              <p
                onClick={() => {
                  if (perms.isAdminMaster) {
                    setInlineEditingKey('headerSubtitle')
                    setInlineEditingValue(panelConfig.headerSubtitle || '')
                  }
                }}
                className={`text-xs text-muted-foreground ${
                  perms.isAdminMaster ? 'cursor-pointer hover:text-foreground transition' : ''
                }`}
                title={perms.isAdminMaster ? 'Clique para editar subtítulo inline' : undefined}
              >
                {panelConfig.headerSubtitle ||
                  'Acesse suas aulas interativas, simulados e certificados.'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            {perms.isAdminMaster && (
              <Button
                type="button"
                onClick={() => setAdminMasterEditOpen(true)}
                className="h-9 px-3.5 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
                title="Modo Edição Admin Master: customize programas, links e abas para todos os alunos"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Edição Admin Master</span>
              </Button>
            )}
          </div>
        </div>

        {/* Card Dica Pedagógica Fixa (se visível) */}
        {panelConfig.quickTipVisible && (
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-start gap-3">
              <span className="text-xl shrink-0 mt-0.5">💡</span>
              <div className="space-y-0.5">
                <strong className="text-xs font-black text-amber-900 dark:text-amber-200 block">
                  {panelConfig.quickTipTitle || 'Dica do Professor'}
                </strong>
                <p className="text-xs text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                  {panelConfig.quickTipContent}
                </p>
              </div>
            </div>
            {perms.isAdminMaster && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAdminMasterEditOpen(true)}
                className="text-[11px] font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 shrink-0 self-end sm:self-center"
              >
                <Edit2 className="h-3 w-3 mr-1" /> Editar Dica
              </Button>
            )}
          </div>
        )}

        {/* Grade de Programas / Cursos em Destaque Editáveis (Admin Master + Todos) */}
        {panelConfig.programs &&
          panelConfig.programs.some((p) => p.visible || perms.isAdminMaster) && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  Programas & Trilhas em Destaque
                </h2>
                {perms.isAdminMaster && (
                  <button
                    type="button"
                    onClick={() => setAdminMasterEditOpen(true)}
                    className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
                  >
                    <SlidersHorizontal className="h-3 w-3" /> Gerenciar Programas
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {panelConfig.programs
                  .filter((p) => p.visible || perms.isAdminMaster)
                  .map((prog) => {
                    const isInlineEditing = inlineEditingKey === `program-title-${prog.id}`
                    return (
                      <div
                        key={prog.id}
                        className={`relative p-4 rounded-2xl border transition-all flex flex-col justify-between group ${
                          prog.visible
                            ? 'bg-card border-border hover:border-violet-300 dark:hover:border-violet-700 shadow-2xs hover:shadow-xs'
                            : 'bg-muted/40 border-dashed border-amber-400/50 opacity-70'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full text-white"
                              style={{ backgroundColor: prog.color || '#6366f1' }}
                            >
                              {prog.tag || 'Trilha'}
                            </span>
                            {!prog.visible && perms.isAdminMaster && (
                              <span className="text-[9px] font-bold text-amber-600 bg-amber-100 dark:bg-amber-950 px-1.5 py-0.5 rounded">
                                Oculto
                              </span>
                            )}
                          </div>

                          {perms.isAdminMaster && isInlineEditing ? (
                            <div className="flex items-center gap-1 pt-1">
                              <input
                                type="text"
                                value={inlineEditingValue}
                                onChange={(e) => setInlineEditingValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter')
                                    void handleCommitInlineEdit(
                                      `program-title-${prog.id}`,
                                      inlineEditingValue,
                                    )
                                  if (e.key === 'Escape') setInlineEditingKey(null)
                                }}
                                autoFocus
                                className="h-7 px-1.5 text-xs font-black rounded border border-violet-500 bg-background text-foreground w-full"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCommitInlineEdit(
                                    `program-title-${prog.id}`,
                                    inlineEditingValue,
                                  )
                                }
                                className="h-7 px-2 rounded bg-violet-600 text-white text-[10px] font-bold"
                              >
                                ✓
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-1 group/title">
                              <h3 className="text-sm font-black text-foreground group-hover:text-violet-600 transition-colors">
                                {prog.title}
                              </h3>
                              {perms.isAdminMaster && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInlineEditingKey(`program-title-${prog.id}`)
                                    setInlineEditingValue(prog.title)
                                  }}
                                  className="opacity-0 group-hover/title:opacity-100 transition p-1 text-muted-foreground hover:text-violet-600"
                                  title="Editar título inline"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}

                          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                            {prog.subtitle}
                          </p>
                        </div>

                        <div className="pt-3 mt-2 border-t border-border/50">
                          {prog.href.startsWith('http') ? (
                            <a
                              href={prog.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-between w-full text-xs font-black text-violet-600 hover:text-violet-700 transition"
                            >
                              <span>{prog.actionLabel || 'Acessar'}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (prog.href === '/comunidade/sala-de-aula') {
                                  setViewMode('modern')
                                } else {
                                  navigate(prog.href)
                                }
                              }}
                              className="inline-flex items-center justify-between w-full text-xs font-black text-violet-600 hover:text-violet-700 transition"
                            >
                              <span>{prog.actionLabel || 'Acessar'}</span>
                              <ChevronDown className="h-3.5 w-3.5 -rotate-90" />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
              </div>
            </div>
          )}

        {/* Atalhos Rápidos de Apoio (Simulado, Materiais, Certificados, Playbook, Typing Lab) */}
        {panelConfig.quickLinks &&
          panelConfig.quickLinks.some((l) => l.visible || perms.isAdminMaster) && (
            <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/60 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookMarked className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  Atalhos Rápidos de Estudo & Ferramentas
                </h2>
                {perms.isAdminMaster && (
                  <button
                    type="button"
                    onClick={() => setAdminMasterEditOpen(true)}
                    className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
                  >
                    <SlidersHorizontal className="h-3 w-3" /> Configurar Atalhos
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-2.5">
                {panelConfig.quickLinks
                  .filter((link) => link.visible || perms.isAdminMaster)
                  .map((link) => {
                    return (
                      <button
                        key={link.id}
                        type="button"
                        onClick={() => {
                          if (link.href.startsWith('http')) {
                            window.open(link.href, '_blank', 'noopener,noreferrer')
                          } else {
                            navigate(link.href)
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition-all hover:-translate-y-0.5 flex flex-col justify-between gap-2 group ${
                          link.visible
                            ? 'bg-violet-50/40 dark:bg-violet-950/20 border-violet-100 dark:border-violet-900/40 hover:bg-violet-100/60 dark:hover:bg-violet-900/40 shadow-2xs'
                            : 'bg-muted/40 border-dashed border-muted-foreground/30 opacity-70'
                        }`}
                        title={link.description || link.label}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white dark:bg-card shadow-2xs text-violet-600 dark:text-violet-400">
                            {link.icon === 'FileQuestion' && (
                              <FileQuestion className="h-3.5 w-3.5" />
                            )}
                            {link.icon === 'FolderDown' && <FolderDown className="h-3.5 w-3.5" />}
                            {link.icon === 'Award' && <Award className="h-3.5 w-3.5" />}
                            {link.icon === 'BookMarked' && <BookMarked className="h-3.5 w-3.5" />}
                            {link.icon === 'Keyboard' && <Keyboard className="h-3.5 w-3.5" />}
                            {link.icon === 'UserCheck' && <UserCheck className="h-3.5 w-3.5" />}
                            {![
                              'FileQuestion',
                              'FolderDown',
                              'Award',
                              'BookMarked',
                              'Keyboard',
                              'UserCheck',
                            ].includes(link.icon) && <ExternalLink className="h-3.5 w-3.5" />}
                          </span>
                          {link.badge && (
                            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-violet-600/10 text-violet-700 dark:text-violet-300">
                              {link.badge}
                            </span>
                          )}
                        </div>
                        <div>
                          <strong className="text-xs font-black text-foreground block group-hover:text-violet-600 transition-colors truncate">
                            {link.label}
                          </strong>
                          <span className="text-[10px] text-muted-foreground line-clamp-1">
                            {link.description || 'Acessar'}
                          </span>
                        </div>
                      </button>
                    )
                  })}
              </div>
            </div>
          )}

        {/* Cabeçalho do Perfil do Aluno */}
        <StudentProfileHeader />

        {/* Busca e filtros da listagem de cursos */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-violet-500 pointer-events-none" />
            <input
              type="text"
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              placeholder="Buscar curso por nome…"
              aria-label="Buscar curso por nome"
              className="h-10 w-full rounded-full border border-violet-200 dark:border-violet-800 bg-background pl-9 pr-3 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-400"
            />
          </div>
          <select
            value={courseCategoryFilter}
            onChange={(e) => setCourseCategoryFilter(e.target.value)}
            aria-label="Filtrar cursos por categoria"
            className="h-10 rounded-full border border-violet-200 dark:border-violet-800 bg-background px-3 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-400"
          >
            <option value="todas">Todas as categorias</option>
            {courseCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {canManageCourse && (
            <select
              value={courseStatusFilter}
              onChange={(e) =>
                setCourseStatusFilter(e.target.value as 'todos' | 'publicado' | 'rascunho')
              }
              aria-label="Filtrar cursos por status de publicação"
              className="h-10 rounded-full border border-violet-200 dark:border-violet-800 bg-background px-3 text-xs font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-violet-400"
            >
              <option value="todos">Todos os status</option>
              <option value="publicado">Publicados</option>
              <option value="rascunho">Rascunhos</option>
            </select>
          )}
        </div>

        {/* Barra de Seleção de Curso & Ações de Criação para Admin */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl sm:rounded-3xl bg-card border border-violet-100 dark:border-violet-900/60 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl sm:text-3xl shrink-0">💻</span>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Curso em Andamento (Sequência Oficial)
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedCourseId}
                  onChange={(e) => handleSelectCourse(e.target.value)}
                  className="font-black text-sm sm:text-base text-foreground bg-transparent border-0 border-b-2 border-violet-400 dark:border-violet-600 focus:outline-none focus:ring-0 py-0.5 cursor-pointer"
                >
                  {filteredCourseOptions.map((c) => (
                    <option key={c.id} value={c.id} className="bg-background text-foreground">
                      {c.title} {c.slug === 'windows-11' ? '⭐ (Windows 11)' : ''}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-muted-foreground font-semibold">
                  · {activeCourseLessons.length} aulas · {activeCourse?.duration_hours || 15}h
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto md:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setImportLessonModalOpen(true)}
              className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
              title="Importar registros de aulas concluídas em CSV ou JSON"
            >
              <Upload className="h-4 w-4 shrink-0 text-violet-600" />
              <span className="whitespace-nowrap">Importar Aulas</span>
            </Button>

            {activeCourse && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setFeedbackModalOpen(true)}
                className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-amber-300/80 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-200 hover:bg-amber-100/60 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
                title="Avaliar este curso com estrelas e comentário"
              >
                <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
                <span className="whitespace-nowrap">Avaliar Curso</span>
              </Button>
            )}

            {activeCourse && (
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/comunidade/curso/${activeCourse.id}`)}
                className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
                title="Abrir o Portal Dedicado deste curso"
              >
                <GraduationCap className="h-4 w-4 shrink-0 text-violet-600" />
                <span className="whitespace-nowrap">Portal do Curso</span>
              </Button>
            )}

            {activeCourse && (
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/typing-lab?curso=${activeCourse.id}`)}
                className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-cyan-300 dark:border-cyan-700 bg-cyan-50/50 dark:bg-cyan-950/30 text-cyan-800 dark:text-cyan-200 hover:bg-cyan-100/60 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
                title="Praticar digitação no Laboratório com os materiais deste curso"
              >
                <Keyboard className="h-4 w-4 shrink-0 text-cyan-600" />
                <span className="whitespace-nowrap">Praticar no Lab</span>
              </Button>
            )}

            {canManageCourse && activeCourse && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setWizardOpen(true)}
                className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
                title="Abrir o assistente de configuração preenchido com os dados deste curso"
              >
                <Edit2 className="h-4 w-4 shrink-0 text-violet-600" />
                <span className="whitespace-nowrap">Editar Curso</span>
              </Button>
            )}

            {canManageCourse && activeCourse && (
              <Button
                type="button"
                variant="outline"
                disabled={isDuplicating}
                onClick={() => void handleDuplicateCourse()}
                className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-fuchsia-300 dark:border-fuchsia-700 bg-fuchsia-50/50 dark:bg-fuchsia-950/30 text-fuchsia-800 dark:text-fuchsia-200 hover:bg-fuchsia-100/60 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
                title="Criar uma cópia deste curso com módulos e aulas (slug único)"
              >
                <Copy className="h-4 w-4 shrink-0 text-fuchsia-600" />
                <span className="whitespace-nowrap">
                  {isDuplicating ? 'Duplicando…' : 'Duplicar'}
                </span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => void handleShareWithStudents()}
              className="h-11 px-3.5 rounded-full border-emerald-300/80 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100/60 text-xs font-black gap-1.5 shadow-2xs"
              title="Copiar o link público da Sala de Aula para enviar aos alunos (WhatsApp, e-mail…)"
            >
              <Share2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="whitespace-nowrap">Compartilhar com Alunos</span>
            </Button>

            {activeCourse && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShareModalOpen(true)}
                className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
                title="Compartilhar o curso ativo: link público, WhatsApp, QR Code e status Publicado/Privado"
              >
                <Share2 className="h-4 w-4 shrink-0 text-violet-600" />
                <span className="whitespace-nowrap">Compartilhar</span>
              </Button>
            )}

            {canManageCourse && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                <Button
                  type="button"
                  onClick={() => setCreationModalOpen(true)}
                  className="h-11 min-h-[44px] shrink-0 px-4 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 text-white text-xs font-black gap-1.5 shadow-sm whitespace-nowrap"
                >
                  <PlusCircle className="h-4 w-4 shrink-0" />
                  <span className="whitespace-nowrap">+ Criar Trilha / Curso / Aula</span>
                </Button>
                <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300 bg-violet-100/70 dark:bg-violet-950/60 px-2 py-0.5 rounded-full border border-violet-200/60 dark:border-violet-800/60 self-start sm:self-center hidden sm:inline-flex items-center gap-1">
                  ✨ 5 passos guiados
                </span>
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => setCourseProgressReportOpen(true)}
              className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
              title="Abrir Relatório de Progresso do Curso com % de conclusão, módulos e exportação CSV/PDF"
            >
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="whitespace-nowrap">Relatório de Progresso</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setCompletionCertModalOpen(true)}
              className="h-11 min-h-[44px] shrink-0 px-3.5 rounded-full border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 text-xs font-black gap-1.5 shadow-2xs whitespace-nowrap"
            >
              <Award className="h-4 w-4 shrink-0 text-amber-600" />
              <span className="whitespace-nowrap">Certificado (100%)</span>
            </Button>
          </div>
        </div>

        {/* Assistente de Configuração do Curso (modo edição, preenchido com o curso ativo) */}
        {wizardOpen && (
          <Suspense fallback={null}>
            <CourseSetupWizardModal
              open={wizardOpen}
              courseId={activeCourse?.id}
              initialCourse={activeCourse ?? null}
              onClose={() => setWizardOpen(false)}
              onSaved={() => {
                setWizardOpen(false)
                toast.success('Alterações do curso salvas com sucesso!')
                void loadData()
              }}
              canUseAi={perms.canCreateContent}
            />
          </Suspense>
        )}

        {/* Toggle superior com as visões da Sala de Aula e Trilhas com IA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none sm:flex-wrap">
            <button
              onClick={() => {
                if (activeCourse?.id) {
                  navigate(`/comunidade/curso/${activeCourse.id}`)
                } else {
                  navigate('/planos-e-cursos')
                }
              }}
              className="shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-xs hover:shadow-md min-h-[44px] touch-target border bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-600"
              title="Abrir o Portal Dedicado deste curso com edição completa inline, módulos, capas e blocos MagicAuthor"
            >
              <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
              <span>Curso Editável (Portal)</span>
            </button>

            {panelConfig.tabs && panelConfig.tabs.length > 0 ? (
              panelConfig.tabs
                .filter((t) => t.visible || perms.isAdminMaster)
                .map((tabItem) => {
                  const isActive = viewMode === tabItem.viewMode
                  const isEditingTab = inlineEditingKey === `tab-label-${tabItem.id}`
                  return (
                    <div key={tabItem.id} className="relative flex items-center">
                      {perms.isAdminMaster && isEditingTab ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={inlineEditingValue}
                            onChange={(e) => setInlineEditingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter')
                                void handleCommitInlineEdit(
                                  `tab-label-${tabItem.id}`,
                                  inlineEditingValue,
                                )
                              if (e.key === 'Escape') setInlineEditingKey(null)
                            }}
                            autoFocus
                            className="h-9 px-2 text-xs font-black rounded-full border border-violet-500 bg-background text-foreground"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              void handleCommitInlineEdit(
                                `tab-label-${tabItem.id}`,
                                inlineEditingValue,
                              )
                            }
                            className="h-8 px-2 rounded-full bg-violet-600 text-white text-[10px] font-bold"
                          >
                            ✓
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setViewMode(tabItem.viewMode)}
                          onDoubleClick={() => {
                            if (perms.isAdminMaster) {
                              setInlineEditingKey(`tab-label-${tabItem.id}`)
                              setInlineEditingValue(tabItem.label)
                            }
                          }}
                          className={cn(
                            'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[44px] touch-target border',
                            isActive
                              ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                              : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
                            !tabItem.visible && perms.isAdminMaster && 'opacity-60 border-dashed',
                          )}
                          title={
                            perms.isAdminMaster
                              ? 'Clique para navegar. Duplo-clique para editar nome da aba.'
                              : undefined
                          }
                        >
                          {tabItem.viewMode === 'tracks' && <span>🧠</span>}
                          {tabItem.viewMode === 'modern' && <span>💻</span>}
                          {tabItem.viewMode === 'excel' && <span>📖</span>}
                          {tabItem.viewMode === 'all' && <span>📚</span>}
                          <span>{tabItem.label}</span>
                          {!tabItem.visible && perms.isAdminMaster && (
                            <span className="text-[9px] bg-amber-500 text-white px-1 rounded">
                              oculto
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  )
                })
            ) : (
              <>
                <button
                  onClick={() => setViewMode('tracks')}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[44px] touch-target border',
                    viewMode === 'tracks'
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
                  )}
                >
                  <span>🧠</span>
                  <span>Trilhas com IA</span>
                </button>
                <button
                  onClick={() => setViewMode('modern')}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[44px] touch-target border',
                    viewMode === 'modern'
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
                  )}
                >
                  <span>💻</span>
                  <span>Módulos</span>
                </button>
                <button
                  onClick={() => setViewMode('excel')}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[44px] touch-target border',
                    viewMode === 'excel'
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
                  )}
                >
                  <span>📖</span>
                  <span>Excel (Grade)</span>
                </button>
                <button
                  onClick={() => setViewMode('all')}
                  className={cn(
                    'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[44px] touch-target border',
                    viewMode === 'all'
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
                  )}
                >
                  <span>📚</span>
                  <span>Catálogo ({lessons.length})</span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:justify-end md:flex-1 pb-1 sm:pb-0">
            {/* MagicAuthor Segundo Cérebro: Admin Master E professor (canCreateContent) */}
            {(canManageCourse || perms.canCreateContent) && (
              <Button
                onClick={() => setMagicAuthorOpen(true)}
                size="sm"
                className="h-11 min-h-[44px] rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-black shadow-sm whitespace-nowrap"
                title="Abrir MagicAuthor — Segundo Cérebro (Genspark)"
              >
                <Sparkles className="mr-1.5 h-3.5 w-3.5 text-yellow-300" />
                MagicAuthor Segundo Cérebro
              </Button>
            )}
            {canManageCourse && (
              <>
                <Button
                  onClick={() => setLabPracticalConfigOpen(true)}
                  size="sm"
                  className="h-11 min-h-[44px] rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs border border-violet-500/30 whitespace-nowrap"
                  title="Configuração do Laboratório de Digitação CtOnline (Labs Prático)"
                >
                  <span className="mr-1.5">⚙️</span>
                  Configuração do Laboratório
                </Button>
                <Button
                  onClick={() => setWizardOpen(true)}
                  size="sm"
                  className="h-11 min-h-[44px] rounded-full bg-gradient-to-r from-violet-600 to-purple-600 hover:opacity-95 text-white text-xs font-black shadow-xs whitespace-nowrap"
                  title="Abrir Wizard de Configuração do Curso (Sequência Completa: Nome → Certificado/Carteirinha/Onboarding → Landing Page)"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-yellow-300" />
                  Wizard do Curso
                </Button>
                <Button
                  onClick={() => setCourseSettingsModalOpen(true)}
                  size="sm"
                  variant="outline"
                  className="h-11 min-h-[44px] rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 whitespace-nowrap"
                  title="Configurações gerais do curso (cabeçalho, cores, mensagens)"
                >
                  <span className="mr-1.5">⚙️</span>
                  Configurações do Curso
                </Button>
                <Button
                  onClick={() => setStandardizeCatalogOpen(true)}
                  size="sm"
                  className="h-11 min-h-[44px] rounded-full bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-black shadow-xs whitespace-nowrap"
                  title="Padronizar Catálogo de Cursos"
                >
                  <span className="mr-1.5">🎨</span>
                  Padronizar Catálogo
                </Button>
                <Button
                  onClick={() => setTurboModalOpen(true)}
                  size="sm"
                  variant="outline"
                  className="h-11 min-h-[44px] rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 whitespace-nowrap"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                  Gerador Turbo IA
                </Button>
                <Button
                  onClick={openCreateModal}
                  size="sm"
                  variant="outline"
                  className="h-11 min-h-[44px] rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 whitespace-nowrap"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Nova Aula
                </Button>
              </>
            )}
            <Button
              onClick={() => setMindMapOpen(true)}
              size="sm"
              variant="outline"
              className="rounded-full text-xs font-bold border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 gap-1"
              title="Abrir Mapa Mental do Curso"
            >
              <span>🧠</span>
              Mapa Mental
            </Button>
            <Button
              onClick={() => setMagicCastOpen(true)}
              size="sm"
              variant="outline"
              className="rounded-full text-xs font-bold border-indigo-200 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 gap-1"
              title="Abrir MagicCast Podcast Educativo"
            >
              <span>🎙️</span>
              MagicCast
            </Button>
            <Button
              onClick={() => {
                const lessonId =
                  lessonToPlay?.id || activeCourseLessons?.[0]?.id || lessons?.[0]?.id || ''
                navigate(lessonId ? `/typing-lab?lesson=${lessonId}` : '/typing-lab')
              }}
              size="sm"
              variant="outline"
              className="rounded-full text-xs font-bold border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 gap-1 min-h-[44px]"
              title="Abrir o Typing Lab vinculado à aula atual"
            >
              <Keyboard className="mr-1 h-3.5 w-3.5 text-emerald-600" />
              Praticar Digitação
            </Button>
            <span className="soft-badge text-xs">
              <Sparkles className="mr-1 h-3.5 w-3.5 text-violet-600" />
              +20 XP por aula
            </span>
          </div>
        </div>

        {/* =========================================================
            VISÕES DA SALA DE AULA:
            1. 'tracks' (Trilhas Completas de Aprendizagem com IA - 3 Abas)
            2. 'modern' (Módulos, Método Conectinove e Prova)
            3. 'excel' (Captura 3 fiel - Cabeçalho do Curso + Lista de Aulas)
            4. 'all' (Catálogo com filtros e todas as disciplinas)
            ========================================================= */}
        {allCourses.length === 0 ? (
          <EmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="Nenhuma trilha ou aula disponível ainda"
            description={
              canManageCourse
                ? 'Crie sua primeira trilha, curso ou aula para começar a montar a Sala de Aula dos seus alunos.'
                : 'Assim que novos cursos e aulas forem publicados, eles aparecem aqui. Enquanto isso, explore o feed da comunidade!'
            }
            action={
              canManageCourse ? (
                <Button
                  type="button"
                  onClick={() => setCreationModalOpen(true)}
                  className="h-11 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-4 text-xs font-black text-white gap-1.5 shadow-sm"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>Criar Trilha / Curso / Aula</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate('/comunidade')}
                  className="h-11 rounded-full border-violet-200 px-4 text-xs font-black text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                >
                  Explorar a Comunidade
                </Button>
              )
            }
          />
        ) : viewMode === 'tracks' ? (
          <LearningTracksView />
        ) : viewMode === 'excel' ? (
          <ExcelCourseLessonListView
            lessons={lessons}
            headerSettings={headerSettings}
            isAdmin={canManageCourse}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onOpenBasicEditor={(lesson) => openEditModal(lesson)}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onReload={() => void loadData()}
          />
        ) : viewMode === 'modern' ? (
          <ModernCourseExperience
            courseModules={courseModules}
            lessons={activeCourseLessons}
            progressMap={progressMap}
            headerSettings={headerSettings}
            courseSlug={activeCourse?.slug || 'windows-11'}
            currentCourseRecord={activeCourse}
            isAdmin={canManageCourse}
            onToggleLessonComplete={async (lessonId, currentStatus) => {
              const nextStatus = currentStatus === 'concluida' ? 'nao_iniciada' : 'concluida'
              await handleStatusChange(lessonId, nextStatus)
            }}
            onSaveHeaderSettings={handleSaveHeaderSettings}
            onSaveModuleConectinove={handleSaveModuleConectinove}
            onReloadLessons={() => void loadData()}
            onOpenCertificate={() => setCompletionCertModalOpen(true)}
            onOpenCarteirinha={() => {
              // Se tiver id do curso ativo, abre a carteirinha digital para visualização e download
              const courseId = activeCourse?.id
              if (courseId) {
                navigate(`/comunidade/curso/${courseId}#artefatos`)
              } else {
                navigate('/comunidade/certificados')
              }
            }}
            onOpenLab={() => navigate('/comunidade/simulado')}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onOpenMagicAuthor={() => setMagicAuthorOpen(true)}
            canCreateContent={perms.canCreateContent}
            onOpenCourseSettings={() => setCourseSettingsModalOpen(true)}
            onOpenLabPractical={() => setLabPracticalConfigOpen(true)}
            onOpenCreationModal={() => setCreationModalOpen(true)}
          />
        ) : (
          <CoursesCatalogView
            lessons={lessons}
            progressMap={progressMap}
            isAdmin={canManageCourse}
            externalSearch={courseSearch}
            externalCategory={courseCategoryFilter}
            externalStatus={courseStatusFilter}
            updatingId={updatingId}
            issuingTrack={issuingTrack}
            certificates={certificates}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onOpenEditModal={(lesson) => openEditModal(lesson)}
            onStatusChange={handleStatusChange}
            onIssueCertificate={handleIssueCertificate}
            onDeleteLesson={async (lesson) => {
              await deleteClassroomLesson(lesson.id)
              await loadData()
            }}
            onOpenStudentsModal={(courseId, courseTitle) => {
              setStudentsModalCourseId(courseId)
              setStudentsModalCourseTitle(courseTitle)
              setStudentsModalOpen(true)
            }}
          />
        )}

        {/* Agente IA Nativo: Donna Explica — Tutora Pedagógica da Sala de Aula */}
        <DonnaExplicaWidget
          context={{
            courseTitle: headerSettings?.title || 'Informática Essencial',
            moduleTitle: courseModules?.[0]?.title || undefined,
            lessonTitle: lessonToPlay?.title || lessons?.[0]?.title || undefined,
            lessonContent: lessonToPlay?.content || lessons?.[0]?.content || undefined,
          }}
        />

        {/* Modal de Importação Externa de Aulas */}
        <ImportLessonModal
          open={importLessonModalOpen}
          onClose={() => setImportLessonModalOpen(false)}
          onImportComplete={() => {
            void loadData()
          }}
        />

        {/* Modal de Avaliação do Aluno para o Curso Ativo */}
        {activeCourse && (
          <CourseFeedbackModal
            open={feedbackModalOpen}
            onOpenChange={setFeedbackModalOpen}
            courseId={activeCourse.id}
            courseTitle={activeCourse.title || headerSettings.title}
            userId={user?.id || ''}
          />
        )}

        {/* Modal de Estudantes Matriculados no Curso / Trilha */}
        <CourseStudentsModal
          open={studentsModalOpen}
          onOpenChange={setStudentsModalOpen}
          courseId={studentsModalCourseId || selectedCourseId}
          courseTitle={studentsModalCourseTitle || headerSettings.title || 'Curso'}
        />
      </div>
    </>
  )
}
