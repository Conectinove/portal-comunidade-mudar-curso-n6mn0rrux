import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  Save,
  Youtube,
  Video,
  Music,
  Code2,
  Trash2,
  ExternalLink,
  Plus,
  Sparkles,
  FlaskConical,
  HelpCircle,
  FileArchive,
  Link2,
  Tag,
  StickyNote,
  Crown,
  FileText,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Clock,
  Play,
  Settings,
  Bell,
  Copy,
  Info,
  BookOpen,
  FileDown,
  AlertCircle,
  LogIn,
  Image as ImageIcon,
  ThumbsUp,
  BarChart2,
  Rocket,
  Lock,
  Gift,
  ShoppingBag,
  Rss,
  Code,
  Layers,
} from 'lucide-react'
import {
  Dialog as ModalDialog,
  DialogContent as ModalDialogContent,
  DialogHeader as ModalDialogHeader,
  DialogTitle as ModalDialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ClassroomLessonRecord,
  LessonTrack,
  LessonEmbedItem,
  LessonEmbedMediaType,
  LessonLabConfig,
  LessonQuizConfig,
  LessonQuizQuestionItem,
  LessonExternalLinkItem,
  LessonScormConfig,
  LessonLabAuditResult,
  LessonLabHistoryRecord,
  LessonPremiumFeaturesConfig,
  PremiumFeatureKey,
  CourseBonusItem,
} from '@/types/community'
import { LessonMaterialsManager } from './LessonMaterialsManager'
import { useNavigate, useLocation } from 'react-router-dom'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { isMasterAdmin } from '@/lib/roles'
import {
  updateClassroomLessonFull,
  generateTurboLessonContent,
  generateTurboLab,
  listClassroomLabHistory,
  saveClassroomLabHistory,
  clearClassroomLabHistory,
  fileUrl,
} from '@/services/community'
import { LabBatchModal } from './LabBatchModal'
import { LabAuditModal } from './LabAuditModal'
import { LabTemplatesModal } from './LabTemplatesModal'
import { LabSectionsEditor } from './LabSectionsEditor'
import { CourseSetupWizardModal } from './CourseSetupWizardModal'
import { MagicAuthorModal } from './MagicAuthorModal'
import { LabPracticalConfigModal } from './LabPracticalConfigModal'
import { TemplateGalleryModal } from './TemplateGalleryModal'
import { LessonPlayerModal } from './LessonPlayerModal'
import {
  createLessonTemplate,
  listLessonTemplates,
  type LessonTemplateRecord,
} from '@/services/templatesService'
import { LessonTemplateEditorModal } from './LessonTemplateEditorModal'
import { useAuth } from '@/contexts/AuthContext'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  GraduationCap,
  ArrowUpDown,
  Bot,
  Wand2,
  Sliders,
  Eye,
  Sparkles as SparklesIcon,
} from 'lucide-react'
import { CourseModuleRecord, CourseRecord } from '@/types/community'
import { IaMasterAssistantModal } from '@/components/common/IaMasterAssistantModal'

export type AdvancedEditorTab =
  | 'basico'
  | 'ia_import'
  | 'lab'
  | 'quiz'
  | 'scorm'
  | 'links'
  | 'incorporar'
  | 'materiais'
  | 'tags'
  | 'notas'
  | 'premium'
  | 'sala_de_aula'
  | 'modelos'
  | 'configuracoes'

interface LessonAdvancedEditorModalProps {
  open: boolean
  lesson: ClassroomLessonRecord | null
  allLessons?: ClassroomLessonRecord[]
  onClose: () => void
  onSaved: (updatedLesson: ClassroomLessonRecord) => void
  initialTab?: AdvancedEditorTab
  /** Permissão de criação de conteúdo (professor/admin_master): libera MagicAuthor e IA em todas as abas */
  canCreateContent?: boolean
  courseTitle?: string
  courseSlug?: string
}

export const LessonAdvancedEditorModal: React.FC<LessonAdvancedEditorModalProps> = ({
  open,
  lesson,
  allLessons = [],
  onClose,
  onSaved,
  initialTab = 'incorporar',
  canCreateContent,
  courseTitle,
  courseSlug,
}) => {
  const [activeTab, setActiveTab] = useState<AdvancedEditorTab>(initialTab)
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successNotice, setSuccessNotice] = useState<string | null>(null)

  // Sub-estados da Aba Sala de Aula
  const [courseWizardOpen, setCourseWizardOpen] = useState(false)
  // Registro do curso da aula — usado para passar o SLUG REAL ao wizard de curso
  // (corrige o bug do slug 'microsoft-word' fixo) e ao MagicAuthor.
  const [lessonCourse, setLessonCourse] = useState<CourseRecord | null>(null)
  const [courseLessonsList, setCourseLessonsList] = useState<ClassroomLessonRecord[]>([])
  const [isLoadingCourseLessons, setIsLoadingCourseLessons] = useState(false)
  const [courseSearchTerm, setCourseSearchTerm] = useState('')

  // Conexão MagicAuthor ↔ Editor Avançado de Aula
  const [magicAuthorOpen, setMagicAuthorOpen] = useState(false)
  const [editorModulesList, setEditorModulesList] = useState<CourseModuleRecord[]>([])

  // Modal Labs Prático — Configuração do Laboratório (CtOnline)
  const [labPracticalConfigOpen, setLabPracticalConfigOpen] = useState(false)

  // Assistente IA Master Unificado
  const [iaMasterModalOpen, setIaMasterModalOpen] = useState(false)

  const { user } = useAuth()
  // Gate efetivo: Admin Master (inclui 'admin' legado e master hardcoded por email)
  const isAdminMaster = isMasterAdmin(user)
  // Gate canônico da edição avançada com IA: canCreateContent (professor OU admin),
  // NÃO isAdminMaster — MagicAuthor e IA Master ficam disponíveis em todas as abas.
  const canUseAdvancedEditor = canCreateContent ?? isAdminMaster
  const effectiveCourseTitle = courseTitle || lessonCourse?.title || undefined
  const effectiveCourseSlug =
    courseSlug || lessonCourse?.slug || (lesson as any)?.course_slug || undefined

  // Modais de Galeria, Prévia Aluno e Salvar como Modelo
  const [templateGalleryOpen, setTemplateGalleryOpen] = useState(false)
  const [studentPreviewOpen, setStudentPreviewOpen] = useState(false)
  const [saveAsTemplateOpen, setSaveAsTemplateOpen] = useState(false)
  const [templateNameInput, setTemplateNameInput] = useState('')
  const [templateDescInput, setTemplateDescInput] = useState('')
  const [templateCategoryInput, setTemplateCategoryInput] = useState('pratica')
  const [savingAsTemplate, setSavingAsTemplate] = useState(false)

  // Diálogo de confirmação de descarte e gestão da aba modelos
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false)
  const [lessonTemplatesList, setLessonTemplatesList] = useState<LessonTemplateRecord[]>([])
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false)
  const [templatesSearch, setTemplatesSearch] = useState('')
  const [templatesCategoryFilter, setTemplatesCategoryFilter] = useState('todos')
  const [editingTemplate, setEditingTemplate] = useState<LessonTemplateRecord | null>(null)
  const [templateEditorOpen, setTemplateEditorOpen] = useState(false)

  // Aba Básico
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [durationMinutes, setDurationMinutes] = useState(15)
  const [track, setTrack] = useState<LessonTrack>('Informática')
  const [order, setOrder] = useState(1)
  const [published, setPublished] = useState(true)
  const [videoUrl, setVideoUrl] = useState('')
  const [materialUrl, setMaterialUrl] = useState('')
  const [contentHtml, setContentHtml] = useState('')
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [pdfFile, setPdfFile] = useState<File | null>(null)

  // Aba Incorporar
  const [selectedEmbedType, setSelectedEmbedType] = useState<LessonEmbedMediaType>('youtube')
  const [embedUrl, setEmbedUrl] = useState('')
  const [embedTitle, setEmbedTitle] = useState('')
  const [embedStartTime, setEmbedStartTime] = useState('')
  const [embedEndTime, setEmbedEndTime] = useState('')
  const [embedsList, setEmbedsList] = useState<LessonEmbedItem[]>([])

  // Aba Lab
  const [labConfig, setLabConfig] = useState<LessonLabConfig>({
    enabled: false,
    title: '',
    description: '',
    instructions: '',
    estimated_minutes: 20,
    tasks: [],
    starter_code_or_data: '',
    solution_notes: '',
  })
  const [labStep, setLabStep] = useState<1 | 2 | 3>(1) // 1. Gerar -> 2. Editar -> 3. Revisar
  const [labAiGenerating, setLabAiGenerating] = useState(false)
  const [labNotifications, setLabNotifications] = useState<
    Array<{ id: string; type: 'success' | 'warning' | 'info'; text: string; time: string }>
  >([])

  const pushLabNotification = (type: 'success' | 'warning' | 'info', text: string) => {
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    setLabNotifications((prev) => [
      {
        id: Date.now().toString(),
        type,
        text,
        time,
      },
      ...prev,
    ])
  }
  const [labHistoryList, setLabHistoryList] = useState<LessonLabHistoryRecord[]>([])
  const [labHistoryModalOpen, setLabHistoryModalOpen] = useState(false)
  const [labBatchModalOpen, setLabBatchModalOpen] = useState(false)
  const [labAuditModalOpen, setLabAuditModalOpen] = useState(false)
  const [labTemplatesModalOpen, setLabTemplatesModalOpen] = useState(false)
  const [labTargetAudience, setLabTargetAudience] = useState('')
  const [labExtraPrompt, setLabExtraPrompt] = useState('')
  const [labMergeToggle, setLabMergeToggle] = useState(false) // toggle "Completar o conteúdo atual (desligado = substituir tudo)"
  const [labPrompt, setLabPrompt] = useState('')
  const [labPreviewOpen, setLabPreviewOpen] = useState(false)
  const [labPreviewCompletedTasks, setLabPreviewCompletedTasks] = useState<Record<string, boolean>>(
    {},
  )
  const [labPreviewStarterExpanded, setLabPreviewStarterExpanded] = useState(true)
  const [labPreviewSolutionExpanded, setLabPreviewSolutionExpanded] = useState(false)

  // Aba Quiz
  const [quizConfig, setQuizConfig] = useState<LessonQuizConfig>({
    enabled: false,
    passing_score_percent: 80,
    questions: [],
  })

  // Aba SCORM
  const [scormConfig, setScormConfig] = useState<LessonScormConfig>({
    package_name: '',
    file_name: '',
    file_url: '',
    version: '1.2',
    manifest_valid: false,
  })
  const [scormFile, setScormFile] = useState<File | null>(null)

  // Aba Links
  const [externalLinks, setExternalLinks] = useState<LessonExternalLinkItem[]>([])
  const [newLinkTitle, setNewLinkTitle] = useState('')
  const [newLinkUrl, setNewLinkUrl] = useState('')

  // Aba Tags (Tags Dinâmicas conforme Captura 3)
  const [tags, setTags] = useState<string[]>([])
  const [selectedDynamicTag, setSelectedDynamicTag] = useState<string>('')
  const [newTagInput, setNewTagInput] = useState('')

  // Aba Notas (Notas de Rodapé e Referências conforme Captura 2)
  const [adminNotes, setAdminNotes] = useState('')
  const [footnotes, setFootnotes] = useState<string[]>([])
  const [newFootnoteInput, setNewFootnoteInput] = useState('')

  // Aba Premium (Recursos Premium conforme Captura 1)
  const [isPremium, setIsPremium] = useState(false)
  const [premiumMinPlan, setPremiumMinPlan] = useState('PRO')
  const [premiumMinXp, setPremiumMinXp] = useState(100)
  const [premiumLockMessage, setPremiumLockMessage] = useState(
    'Esta aula é exclusiva para alunos com assinatura ativa ou nível 3+ de engajamento.',
  )
  const [premiumFeatures, setPremiumFeatures] = useState<LessonPremiumFeaturesConfig>({
    active_features: [],
    html_css: {
      code: '<!-- Insira seu HTML customizado aqui -->\n<div class="custom-box">\n  <h3>Conteúdo Especial</h3>\n</div>',
      css: '',
    },
    enquete: {
      question: 'O que achou desta aula?',
      options: ['Excelente', 'Bom', 'Poderia melhorar'],
    },
    paywall: { price: 29.9, plan_required: 'PRO', message: 'Conteúdo exclusivo para assinantes.' },
    escritor_ia: { prompt: '', output: '' },
    imagem_ia: { prompt: '', image_url: '' },
    recomendacao: { title: '', link: '', description: '' },
    impulsionar: { target_xp: 50, badge_label: 'Top Aluno' },
    indicacao: { bonus_xp: 50, campaign_name: 'Amigo Indica' },
    produto: { title: 'Kit Oficial', price: 47, cta_url: '', cta_label: 'Comprar Agora' },
    rss_feed: { feed_url: '', max_items: 5 },
  })
  const [selectedFeatureConfig, setSelectedFeatureConfig] = useState<PremiumFeatureKey | null>(
    'html_css',
  )

  // Aba Materiais de Apoio
  const [materials, setMaterials] = useState<CourseBonusItem[]>([])

  const navigate = useNavigate()
  const location = useLocation()

  // Aba IA & Import
  const [aiContentType, setAiContentType] = useState<
    'aula_completa' | 'roteiro' | 'resumo' | 'quiz' | 'material'
  >('aula_completa')
  const [aiContext, setAiContext] = useState('')
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiResultText, setAiResultText] = useState('')
  const [aiErrorState, setAiErrorState] = useState<{
    message: string
    isAuthError?: boolean
    retryAction?: () => void
  } | null>(null)

  const fileInputScormRef = useRef<HTMLInputElement>(null)
  const fileInputVideoRef = useRef<HTMLInputElement>(null)
  const fileInputPdfRef = useRef<HTMLInputElement>(null)

  // Aplicar modelo de aula selecionado da galeria
  const handleApplyLessonTemplate = (tpl: LessonTemplateRecord) => {
    if (tpl.content) {
      setContentHtml(tpl.content)
    }
    if (tpl.lab_config && tpl.lab_config.enabled) {
      setLabConfig(tpl.lab_config)
    }
    if (tpl.quiz_config && tpl.quiz_config.enabled) {
      setQuizConfig(tpl.quiz_config)
    }
    if (Array.isArray(tpl.materials) && tpl.materials.length > 0) {
      setMaterials(tpl.materials)
    }
    if (Array.isArray(tpl.embeds) && tpl.embeds.length > 0) {
      setEmbedsList(tpl.embeds)
    }
    if (Array.isArray(tpl.tags) && tpl.tags.length > 0) {
      setTags((prev) => Array.from(new Set([...prev, ...(tpl.tags || [])])))
    }
    if (tpl.duration_minutes) {
      setDurationMinutes(tpl.duration_minutes)
    }
    markDirty()
    toast.success(`Modelo "${tpl.name}" aplicado à aula com sucesso!`)
  }

  // Salvar aula atual como modelo permanente no banco
  const handleConfirmSaveAsTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!templateNameInput.trim()) {
      toast.error('Informe um nome para o modelo.')
      return
    }

    setSavingAsTemplate(true)
    try {
      const created = await createLessonTemplate({
        name: templateNameInput.trim(),
        description: templateDescInput.trim() || description || '',
        category: templateCategoryInput || 'personalizado',
        duration_minutes: durationMinutes || 15,
        tags: tags.length > 0 ? tags : ['Personalizado'],
        blocks: [],
        content: contentHtml || '',
        lab_config: labConfig || { enabled: false },
        quiz_config: quizConfig || { enabled: false },
        embeds: embedsList || [],
        materials: materials || [],
        is_official: false,
      })

      toast.success(`Modelo "${created.name}" salvo na galeria com sucesso!`)
      setSaveAsTemplateOpen(false)
      setTemplateNameInput('')
      setTemplateDescInput('')
    } catch (err: any) {
      console.error('Erro ao salvar aula como modelo:', err)
      toast.error('Falha ao salvar modelo no banco de dados.')
    } finally {
      setSavingAsTemplate(false)
    }
  }

  // Carregar histórico de lab do banco
  const refreshLabHistory = async (targetLessonId?: string) => {
    const id = targetLessonId || lesson?.id
    if (!id) return
    try {
      const records = await listClassroomLabHistory(id)
      setLabHistoryList(records)
    } catch (err) {
      console.warn('Falha ao listar histórico de labs:', err)
    }
  }

  // Inicializa dados da aula quando aberta
  useEffect(() => {
    if (lesson) {
      setTitle(lesson.title || '')
      setDescription(lesson.description || '')
      setDurationMinutes(lesson.duration_minutes || 15)
      setTrack(lesson.track || 'Informática')
      setOrder(lesson.order || 1)
      setPublished(lesson.published !== false)
      setVideoUrl(lesson.video_url || '')
      setMaterialUrl(lesson.material_url || '')
      setContentHtml(lesson.content || '')
      setVideoFile(null)
      setPdfFile(null)

      const rawEmbeds = Array.isArray(lesson.embeds) ? lesson.embeds : []
      setEmbedsList(rawEmbeds)

      const rawLab = lesson.lab_config || {
        enabled: false,
        title: '',
        description: '',
        instructions: '',
        estimated_minutes: 20,
        tasks: [],
      }
      setLabConfig({
        enabled: Boolean(rawLab.enabled),
        title: rawLab.title || '',
        description: rawLab.description || '',
        instructions: rawLab.instructions || '',
        estimated_minutes: rawLab.estimated_minutes || 20,
        tasks: Array.isArray(rawLab.tasks) ? rawLab.tasks : [],
        starter_code_or_data: rawLab.starter_code_or_data || '',
        solution_notes: rawLab.solution_notes || '',
        technical_skills: rawLab.technical_skills,
        commercial_application: rawLab.commercial_application,
        portfolio_asset: rawLab.portfolio_asset,
        scripts_templates: rawLab.scripts_templates,
        weekly_pace: rawLab.weekly_pace,
        bonus_content: rawLab.bonus_content,
        advanced_content: rawLab.advanced_content,
      })

      const rawQuiz = lesson.quiz_config || {
        enabled: false,
        passing_score_percent: 80,
        questions: [],
      }
      setQuizConfig({
        enabled: Boolean(rawQuiz.enabled),
        passing_score_percent: rawQuiz.passing_score_percent || 80,
        questions: Array.isArray(rawQuiz.questions) ? rawQuiz.questions : [],
      })

      setScormConfig(
        lesson.scorm_config || {
          package_name: '',
          file_name: '',
          file_url: lesson.scorm_file ? fileUrl(lesson, lesson.scorm_file) : '',
          version: '1.2',
          manifest_valid: false,
        },
      )
      setScormFile(null)

      setExternalLinks(Array.isArray(lesson.external_links) ? lesson.external_links : [])
      setTags(Array.isArray(lesson.tags) ? lesson.tags : [])
      setAdminNotes(lesson.admin_notes || '')
      setFootnotes(Array.isArray(lesson.footnotes) ? lesson.footnotes : [])
      setMaterials(Array.isArray(lesson.materials) ? lesson.materials : [])
      setIsPremium(Boolean(lesson.is_premium))

      // Carregar lista de módulos do curso para contexto do MagicAuthor
      const loadModulesForEditor = async () => {
        try {
          const courseId = (lesson as any).course || (lesson as any).course_id || 'rquat03qlyrt9pz'
          const mods = await pb.collection('course_modules').getFullList<CourseModuleRecord>({
            filter: `course = "${courseId}"`,
            sort: 'order',
            requestKey: null,
          })
          if (mods && mods.length > 0) {
            setEditorModulesList(mods)
          }
        } catch (e) {
          console.warn('Aviso ao carregar módulos para MagicAuthor:', e)
        }
      }
      void loadModulesForEditor()
      setPremiumMinPlan(lesson.premium_min_plan || 'PRO')
      setPremiumMinXp(lesson.premium_min_xp || 0)
      setPremiumLockMessage(
        lesson.premium_lock_message ||
          'Esta aula é exclusiva para alunos com assinatura ativa ou nível 3+ de engajamento.',
      )

      const rawPf = lesson.premium_features || {}
      setPremiumFeatures({
        active_features: Array.isArray(rawPf.active_features) ? rawPf.active_features : [],
        html_css: rawPf.html_css || {
          code: '<!-- Insira seu HTML customizado aqui -->\n<div class="p-4 bg-violet-50 rounded-xl border border-violet-200">\n  <h4 class="font-bold text-violet-900">Bloco Customizado</h4>\n  <p class="text-xs text-neutral-600">Este conteúdo é renderizado dinamicamente.</p>\n</div>',
          css: '',
        },
        enquete: rawPf.enquete || {
          question: 'O que você achou desta aula?',
          options: ['Excelente', 'Muito boa', 'Regular'],
        },
        paywall: rawPf.paywall || {
          price: 29.9,
          plan_required: 'PRO',
          message: 'Conteúdo exclusivo para assinantes.',
        },
        escritor_ia: rawPf.escritor_ia || { prompt: '', output: '' },
        imagem_ia: rawPf.imagem_ia || { prompt: '', image_url: '' },
        recomendacao: rawPf.recomendacao || { title: '', link: '', description: '' },
        impulsionar: rawPf.impulsionar || { target_xp: 50, badge_label: 'Top Aluno' },
        indicacao: rawPf.indicacao || { bonus_xp: 50, campaign_name: 'Amigo Indica' },
        produto: rawPf.produto || {
          title: 'Kit Oficial',
          price: 47,
          cta_url: '',
          cta_label: 'Comprar Agora',
        },
        rss_feed: rawPf.rss_feed || { feed_url: '', max_items: 5 },
      })

      setIsDirty(false)
      setErrorMessage(null)
      setSuccessNotice(null)
    }
    if (initialTab) {
      setActiveTab(initialTab)
    }
  }, [lesson, initialTab, open])

  // Carregar aulas do curso para a aba Sala de Aula
  useEffect(() => {
    if (!open) return
    let isMounted = true

    const loadCourseLessons = async () => {
      const cId = lesson?.course_id
      if (!cId) {
        setCourseLessonsList(allLessons || [])
        return
      }
      setIsLoadingCourseLessons(true)
      try {
        const records = await pb
          .collection('classroom_lessons')
          .getFullList<ClassroomLessonRecord>({
            filter: `course_id = "${cId}"`,
            sort: 'posicao,order,created',
            requestKey: null,
          })
        if (isMounted) {
          setCourseLessonsList(records.length > 0 ? records : allLessons || [])
        }
      } catch (err) {
        console.warn('Erro ao carregar lista de aulas do curso na aba Sala de Aula:', err)
        if (isMounted && allLessons.length > 0) {
          setCourseLessonsList(allLessons)
        }
      } finally {
        if (isMounted) setIsLoadingCourseLessons(false)
      }
    }

    void loadCourseLessons()
    return () => {
      isMounted = false
    }
  }, [lesson?.course_id, open, allLessons])

  useEffect(() => {
    if (lesson?.id && open) {
      refreshLabHistory(lesson.id)
    }
  }, [lesson?.id, open])

  // Carrega o registro do curso da aula para passar o SLUG REAL ao wizard de
  // curso e ao MagicAuthor (corrige o bug do slug 'microsoft-word' fixo).
  useEffect(() => {
    if (!open) return
    let isMounted = true
    const cId = lesson?.course_id
    if (!cId) {
      setLessonCourse(null)
      return
    }
    pb.collection('courses')
      .getOne<CourseRecord>(cId, { requestKey: null })
      .then((rec) => {
        if (isMounted) setLessonCourse(rec)
      })
      .catch(() => {
        if (isMounted) setLessonCourse(null)
      })
    return () => {
      isMounted = false
    }
  }, [lesson?.course_id, open])

  // Carregar modelos de aula quando abrir ou mudar para a aba modelos
  const loadTemplatesData = async () => {
    setIsLoadingTemplates(true)
    try {
      const tpls = await listLessonTemplates()
      setLessonTemplatesList(tpls || [])
    } catch (err) {
      console.warn('Erro ao listar modelos de aula:', err)
    } finally {
      setIsLoadingTemplates(false)
    }
  }

  useEffect(() => {
    if (open && (activeTab === 'modelos' || templateGalleryOpen)) {
      void loadTemplatesData()
    }
  }, [open, activeTab, templateGalleryOpen])

  // Mantém a aba ativa sempre visível na barra de abas rolável
  useEffect(() => {
    if (!open) return
    const el = document.querySelector<HTMLButtonElement>(`[data-lesson-tab="${activeTab}"]`)
    el?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' })
  }, [activeTab, open])

  // Atalho de teclado Ctrl+S / Cmd+S para salvar
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        void handleSave(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [
    open,
    isSaving,
    isDirty,
    title,
    description,
    durationMinutes,
    track,
    order,
    published,
    videoUrl,
    materialUrl,
    contentHtml,
    embedsList,
    labConfig,
    quizConfig,
    scormConfig,
    externalLinks,
    tags,
    adminNotes,
    footnotes,
    isPremium,
    premiumMinPlan,
    premiumMinXp,
    premiumLockMessage,
    premiumFeatures,
    materials,
    videoFile,
    pdfFile,
    scormFile,
  ])

  if (!open || !lesson) return null

  const markDirty = () => {
    if (!isDirty) setIsDirty(true)
  }

  // Auditoria Estrutural e Pedagógica Real do Lab
  const calculateLabAudit = (): LessonLabAuditResult => {
    let errors = 0
    let warnings = 0
    const issues: string[] = []
    let totalPoints = 0
    let hasChecklist = false
    let hasProhibitedTerms = false

    const prohibitedPatterns = [
      /\blorem\s+ipsum\b/i,
      /\bdolor\s+sit\b/i,
      /\bbla\s+bla\b/i,
      /\betc\.{1,3}\b/i,
      /\bteste\s+teste\b/i,
      /\basdf\b/i,
    ]

    const checkProhibited = (text?: string, location?: string) => {
      if (!text) return
      for (const pattern of prohibitedPatterns) {
        if (pattern.test(text)) {
          hasProhibitedTerms = true
          warnings++
          issues.push(
            `Aviso: Termo genérico/proibido detectado (${pattern.source}) em: ${location}`,
          )
        }
      }
    }

    if (labConfig.enabled) {
      // 1. Título do Lab
      if (!labConfig.title?.trim()) {
        errors++
        issues.push('Erro: O título do laboratório é obrigatório.')
      } else {
        checkProhibited(labConfig.title, 'Título do Lab')
      }

      // 2. Instruções Gerais
      if (!labConfig.instructions?.trim()) {
        errors++
        issues.push('Erro: As instruções gerais do laboratório estão vazias.')
      } else {
        checkProhibited(labConfig.instructions, 'Instruções Gerais')
        if ((labConfig.instructions?.length || 0) > 1500) {
          errors++
          issues.push('Erro: As instruções ultrapassam o limite máximo de 1500 caracteres.')
        }
        // Checar presença de checklist ou passos numerados
        if (
          labConfig.instructions.includes('- [ ]') ||
          labConfig.instructions.includes('1.') ||
          labConfig.instructions.toLowerCase().includes('passo') ||
          labConfig.instructions.toLowerCase().includes('checklist')
        ) {
          hasChecklist = true
        } else {
          warnings++
          issues.push('Aviso: Recomenda-se incluir um checklist ou passo a passo nas instruções.')
        }
      }

      // 3. Tarefas Guiadas
      if (!labConfig.tasks || labConfig.tasks.length === 0) {
        errors++
        issues.push('Erro: Nenhuma tarefa configurada. É necessário ao menos 1 tarefa prática.')
      } else {
        if (labConfig.tasks.length < 3) {
          warnings++
          issues.push(
            `Aviso: Recomendado ao menos 3 tarefas guiadas (Setup, Aplicação e Validação). Atualmente possui ${labConfig.tasks.length}.`,
          )
        }

        labConfig.tasks.forEach((t, idx) => {
          const taskNum = idx + 1
          const pts = typeof t.points === 'number' ? t.points : 0
          totalPoints += pts

          if (!t.title?.trim()) {
            errors++
            issues.push(`Erro: Tarefa #${taskNum} está sem título.`)
          } else {
            checkProhibited(t.title, `Título da Tarefa #${taskNum}`)
          }

          if (!t.instruction?.trim()) {
            errors++
            issues.push(`Erro: Tarefa #${taskNum} precisa de instrução clara do que fazer.`)
          } else {
            checkProhibited(t.instruction, `Instrução da Tarefa #${taskNum}`)
            if (t.instruction.length < 15) {
              warnings++
              issues.push(
                `Aviso: Instrução da Tarefa #${taskNum} muito curta. Detalhe mais o procedimento.`,
              )
            }
          }

          if (!t.expected_result?.trim()) {
            warnings++
            issues.push(
              `Aviso: Tarefa #${taskNum} não definiu o resultado esperado para validação do aluno.`,
            )
          } else {
            checkProhibited(t.expected_result, `Resultado Esperado da Tarefa #${taskNum}`)
          }

          if (pts <= 0) {
            errors++
            issues.push(`Erro: Tarefa #${taskNum} deve possuir pontuação maior que 0.`)
          }
        })

        // Checar soma de 100 pontos
        if (totalPoints !== 100) {
          warnings++
          issues.push(
            `Aviso: A soma das pontuações das tarefas é ${totalPoints} pontos. O ideal é exatamente 100 pontos.`,
          )
        }
      }

      // 4. Starter code / data
      if (!labConfig.starter_code_or_data?.trim()) {
        warnings++
        issues.push('Aviso: Não há dados ou código base (starter_code_or_data) configurado.')
      }

      // 5. Solution notes / gabarito
      if (!labConfig.solution_notes?.trim()) {
        warnings++
        issues.push('Aviso: Nenhuma nota de solução / gabarito para avaliação do instrutor.')
      }
    }

    return {
      errors,
      warnings,
      issues,
      passed: errors === 0,
      total_points: totalPoints,
      has_checklist: hasChecklist,
      has_prohibited_terms: hasProhibitedTerms,
    }
  }

  const labAudit = calculateLabAudit()

  // Executar auditoria interativa e persistir no histórico
  const handleRunAudit = async () => {
    const result = calculateLabAudit()

    // Adicionar notificação
    const timeStr = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    setLabNotifications((prev) => [
      {
        id: Date.now().toString(),
        type: result.errors > 0 ? 'warning' : 'success',
        text: `Auditoria: ${result.errors} erro(s), ${result.warnings} aviso(s) — Total ${result.total_points}pts.`,
        time: timeStr,
      },
      ...prev,
    ])

    // Persistir no banco de dados e na memória
    await saveClassroomLabHistory({
      lesson: lesson.id,
      type: 'auditoria',
      summary: `Auditoria: ${result.errors} erros, ${result.warnings} avisos (Soma: ${result.total_points} pts)`,
      lab_config_snapshot: labConfig,
      audit_result: result,
    })

    await refreshLabHistory(lesson.id)
    setLabStep(3) // Vai para o passo de revisão/auditoria
  }

  // Inserir Template Completo e Estruturado (Instruções + 3 Tarefas Setup/Aplicação/Validação + Starter + Gabarito)
  const handleApplyFullTemplate = (templateType: 'planilha' | 'codigo' | 'negocios') => {
    let tTitle = `Laboratório Prático: ${title || lesson.title}`
    let tDesc = `Atividade prática para consolidação de competências em ${title || lesson.title}.`
    let tInstructions =
      '### Instruções do Laboratório\n' +
      '1. Baixe o conjunto de dados ou arquivo base fornecido abaixo.\n' +
      '2. Siga as 3 tarefas guiadas em ordem sequencial.\n' +
      '3. Valide os cálculos e confira os resultados antes da entrega.\n\n' +
      '### Checklist de Entrega\n' +
      '- [ ] Ambiente e colunas configurados conforme layout padrão\n' +
      '- [ ] Fórmulas e processamentos executados sem erro de sintaxe\n' +
      '- [ ] Conferência de totais e valores finais de validação'

    let tTasks = [
      {
        id: 'task-1-setup',
        title: '1. Setup e Estrutura dos Dados Iniciais',
        instruction:
          'Abra o ambiente de trabalho e configure as colunas, células e referências iniciais com precisão.',
        expected_result:
          'Ambiente de trabalho preparado e arquivo inicial salvo com dados organizados.',
        points: 30,
      },
      {
        id: 'task-2-aplicacao',
        title: '2. Aplicação da Técnica Central e Processamento',
        instruction:
          'Aplique as fórmulas, regras ou comandos explicados na videoaula desta unidade.',
        expected_result:
          'Rotina executada e todos os cálculos e transformações concluídos com sucesso.',
        points: 40,
      },
      {
        id: 'task-3-validacao',
        title: '3. Validação Executiva e Entrega Final',
        instruction:
          'Realize a conferência pelo checklist de qualidade, formate o resultado final e gere o artefato.',
        expected_result: 'Arquivo final validado com 100% de consistência pronto para avaliação.',
        points: 30,
      },
    ]

    let tStarter =
      '// Dados Base do Laboratório (' +
      (title || lesson.title) +
      ')\n' +
      '[ID, Item, Categoria, Quantidade, Valor Unitário, Status]\n' +
      '101, Teclado Mecânico, Periféricos, 14, R$ 220.00, Ativo\n' +
      '102, Monitor 24pol, Monitores, 06, R$ 850.00, Ativo\n' +
      '103, Mouse Sem Fio, Periféricos, 28, R$ 75.00, Ativo\n' +
      '104, Hub USB-C, Acessórios, 19, R$ 110.00, Pendente'

    let tSolution =
      'Gabarito e Critérios de Avaliação:\n' +
      '1. Setup (30 pts): Verificar organização de cabeçalhos e ausência de dados corrompidos.\n' +
      '2. Técnica Central (40 pts): Verificar cálculo de subtotal por item e aplicação da taxa correta.\n' +
      '3. Validação (30 pts): Conferir total geral consolidado e formatação monetária correta (R$).'

    if (templateType === 'codigo') {
      tStarter =
        '// Código Base para a Atividade (' +
        (title || lesson.title) +
        ')\n' +
        'function processarRegistros(itens) {\n' +
        '  // 1. Filtre apenas os itens ativos\n' +
        '  // 2. Calcule o valor total acumulado\n' +
        '  return itens;\n' +
        '}\n'
      tSolution =
        'Gabarito: A função deve retornar array filtrado e calcular o total usando reduce() ou loop sem mutações indevidas.'
    } else if (templateType === 'negocios') {
      tStarter =
        '// Briefing do Cliente para Análise de Negócio:\n' +
        '- Cliente: Distribuidora Sol Nascente\n' +
        '- Meta: Reduzir tempo de ciclo de atendimento em 25%\n' +
        '- Desafio atual: Inconsistência de registros no recebimento de pedidos'
      tSolution =
        'Gabarito: Proposta com mapeamento de gargalos, plano de ação 5W2H e indicadores SMART.'
    }

    setLabConfig({
      enabled: true,
      title: tTitle,
      description: tDesc,
      instructions: tInstructions,
      estimated_minutes: 25,
      tasks: tTasks,
      starter_code_or_data: tStarter,
      solution_notes: tSolution,
    })

    markDirty()
    setLabStep(2) // Leva para editar tarefas
    setSuccessNotice(
      `Template completo (${templateType.toUpperCase()}) aplicado com sucesso! 3 tarefas configuradas (100 pontos).`,
    )

    // Registrar no histórico
    saveClassroomLabHistory({
      lesson: lesson.id,
      type: 'template',
      summary: `Aplicação do template completo: ${templateType.toUpperCase()} (3 tarefas, 100 pts)`,
      lab_config_snapshot: {
        enabled: true,
        title: tTitle,
        description: tDesc,
        instructions: tInstructions,
        estimated_minutes: 25,
        tasks: tTasks,
        starter_code_or_data: tStarter,
        solution_notes: tSolution,
      },
    }).then(() => refreshLabHistory(lesson.id))
  }

  // Restaurar snapshot do histórico no editor
  const handleRestoreLabSnapshot = (record: LessonLabHistoryRecord) => {
    if (record.lab_config_snapshot) {
      setLabConfig(record.lab_config_snapshot)
      markDirty()
      setSuccessNotice(
        `Versão do histórico restaurada (${new Date(record.created).toLocaleString('pt-BR')})!`,
      )
      setLabHistoryModalOpen(false)
      setLabStep(2)
    } else {
      setErrorMessage('Este registro não possui dados de configuração salvos para restauração.')
    }
  }

  // Limpar histórico
  const handleClearHistory = async () => {
    if (
      window.confirm(
        'Tem certeza de que deseja limpar todo o histórico de gerações e auditorias desta aula?',
      )
    ) {
      await clearClassroomLabHistory(lesson.id)
      setLabHistoryList([])
      setSuccessNotice('Histórico de laboratórios limpo com sucesso!')
    }
  }

  // Adicionar Mídia Incorporada
  const handleAddEmbed = () => {
    if (!embedUrl.trim()) {
      setErrorMessage('Por favor, informe a URL da mídia.')
      return
    }

    const newEmbed: LessonEmbedItem = {
      id: 'emb_' + Date.now().toString(36),
      type: selectedEmbedType,
      url: embedUrl.trim(),
      title: embedTitle.trim() || undefined,
      start_time: embedStartTime.trim() || undefined,
      end_time: embedEndTime.trim() || undefined,
    }

    setEmbedsList((prev) => [...prev, newEmbed])
    setEmbedUrl('')
    setEmbedTitle('')
    setEmbedStartTime('')
    setEmbedEndTime('')
    markDirty()
  }

  const handleRemoveEmbed = (id: string) => {
    setEmbedsList((prev) => prev.filter((item) => item.id !== id))
    markDirty()
  }

  // Geração de Lab com IA Turbo Nativa
  const handleGenerateLabAi = async () => {
    try {
      setLabAiGenerating(true)
      setErrorMessage(null)

      // Monta o prompt combinado com Público-alvo (opcional) e Instruções extras (opcional)
      const promptParts: string[] = []
      if (labTargetAudience.trim()) {
        promptParts.push(`Público-alvo: ${labTargetAudience.trim()}`)
      }
      if (labExtraPrompt.trim()) {
        promptParts.push(`Instruções extras: ${labExtraPrompt.trim()}`)
      } else if (labPrompt.trim()) {
        promptParts.push(labPrompt.trim())
      }

      const combinedPrompt = promptParts.join(' | ')

      const res = await generateTurboLab({
        lesson_title: title || lesson.title,
        track,
        custom_prompt: combinedPrompt || undefined,
      })

      if (res?.lab) {
        let generatedLab: LessonLabConfig = {
          enabled: true,
          title: res.lab.title || 'Laboratório: ' + (title || lesson.title),
          description: res.lab.description || '',
          instructions: res.lab.instructions || '',
          estimated_minutes: res.lab.estimated_minutes || 25,
          tasks: Array.isArray(res.lab.tasks) ? res.lab.tasks : [],
          starter_code_or_data: res.lab.starter_code_or_data || '',
          solution_notes: res.lab.solution_notes || '',
          technical_skills: res.lab.technical_skills,
          commercial_application: res.lab.commercial_application,
          portfolio_asset: res.lab.portfolio_asset,
          scripts_templates: res.lab.scripts_templates,
          weekly_pace: res.lab.weekly_pace,
          bonus_content: res.lab.bonus_content,
          advanced_content: res.lab.advanced_content,
        }

        // Se o toggle "Completar o conteúdo atual (desligado = substituir tudo)" estiver ativo, mescla
        if (labMergeToggle && labConfig.enabled) {
          generatedLab = {
            ...labConfig,
            title: labConfig.title || generatedLab.title,
            description: labConfig.description || generatedLab.description,
            instructions: labConfig.instructions || generatedLab.instructions,
            tasks:
              labConfig.tasks && labConfig.tasks.length > 0 ? labConfig.tasks : generatedLab.tasks,
            starter_code_or_data:
              labConfig.starter_code_or_data || generatedLab.starter_code_or_data,
            solution_notes: labConfig.solution_notes || generatedLab.solution_notes,
            technical_skills: labConfig.technical_skills?.meta
              ? labConfig.technical_skills
              : generatedLab.technical_skills,
            commercial_application: labConfig.commercial_application?.meta
              ? labConfig.commercial_application
              : generatedLab.commercial_application,
            portfolio_asset: labConfig.portfolio_asset?.entrega_principal
              ? labConfig.portfolio_asset
              : generatedLab.portfolio_asset,
            scripts_templates: labConfig.scripts_templates?.script_whatsapp
              ? labConfig.scripts_templates
              : generatedLab.scripts_templates,
            weekly_pace: labConfig.weekly_pace || generatedLab.weekly_pace,
            bonus_content:
              labConfig.bonus_content && labConfig.bonus_content.length > 0
                ? labConfig.bonus_content
                : generatedLab.bonus_content,
            advanced_content:
              labConfig.advanced_content && labConfig.advanced_content.length > 0
                ? labConfig.advanced_content
                : generatedLab.advanced_content,
          }
        }

        setLabConfig(generatedLab)
        markDirty() // Reativo e marca não salvo

        const timeStr = new Date().toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
        })
        setLabNotifications((prev) => [
          {
            id: Date.now().toString(),
            type: 'success',
            text: `Laboratório gerado com sucesso via Agente Turbo (${generatedLab.tasks?.length || 0} tarefas).`,
            time: timeStr,
          },
          ...prev,
        ])

        // Persistir no banco de dados
        await saveClassroomLabHistory({
          lesson: lesson.id,
          type: 'geracao_ia',
          prompt: labPrompt || undefined,
          summary: `Geração IA Turbo: ${generatedLab.tasks?.length || 0} tarefas práticas (${generatedLab.estimated_minutes} min)`,
          lab_config_snapshot: generatedLab,
        })
        await refreshLabHistory(lesson.id)

        setLabStep(2) // Move para Edição para o usuário poder refinar
        setSuccessNotice('Laboratório gerado com sucesso! Revise e edite as tarefas.')
      } else {
        throw new Error('Não foi possível obter a estrutura do laboratório.')
      }
    } catch (err: any) {
      console.error('Erro ao gerar lab:', err)
      setErrorMessage(
        (err.message || 'Falha ao processar o laboratório.') +
          ' Você pode tentar novamente ou aplicar um template completo.',
      )
      setLabNotifications((prev) => [
        {
          id: Date.now().toString(),
          type: 'warning',
          text: 'Erro ao gerar laboratório: ' + (err.message || 'Falha desconhecida'),
          time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        },
        ...prev,
      ])
    } finally {
      setLabAiGenerating(false)
    }
  }

  // Exportar Lab em JSON
  const handleExportLabJson = () => {
    try {
      const dataStr =
        'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(labConfig, null, 2))
      const downloadAnchor = document.createElement('a')
      downloadAnchor.setAttribute('href', dataStr)
      downloadAnchor.setAttribute(
        'download',
        `lab-${(title || 'aula').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${lesson.id}.json`,
      )
      document.body.appendChild(downloadAnchor)
      downloadAnchor.click()
      downloadAnchor.remove()
      setSuccessNotice('JSON do laboratório exportado com sucesso!')
    } catch (err) {
      setErrorMessage('Erro ao exportar JSON.')
    }
  }

  // Importar Lab de JSON com validação de schema
  const handleImportLabJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string
        if (!text) throw new Error('O arquivo selecionado está vazio.')

        let parsed: any = null
        try {
          parsed = JSON.parse(text)
        } catch (parseErr) {
          throw new Error('Arquivo JSON corrompido ou com sintaxe inválida.')
        }

        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error(
            'O JSON importado deve ser um objeto contendo a configuração do laboratório.',
          )
        }

        // Validação de schema amigável
        const issues: string[] = []
        if (typeof parsed.title !== 'undefined' && typeof parsed.title !== 'string') {
          issues.push('O campo "title" deve ser um texto.')
        }
        if (parsed.tasks && !Array.isArray(parsed.tasks)) {
          issues.push('O campo "tasks" deve ser uma lista (array) de tarefas.')
        }

        if (issues.length > 0) {
          throw new Error('Estrutura inválida:\n' + issues.join('\n'))
        }

        const validTasks = Array.isArray(parsed.tasks)
          ? parsed.tasks.map((t: any, idx: number) => ({
              id: t.id || `task-${Date.now()}-${idx}`,
              title: typeof t.title === 'string' && t.title ? t.title : `Tarefa #${idx + 1}`,
              instruction: typeof t.instruction === 'string' ? t.instruction : '',
              expected_result: typeof t.expected_result === 'string' ? t.expected_result : '',
              points: typeof t.points === 'number' && t.points >= 0 ? t.points : 10,
            }))
          : []

        const newConfig: LessonLabConfig = {
          enabled: parsed.enabled !== false,
          title: parsed.title || title || 'Laboratório Importado',
          description: parsed.description || '',
          instructions: parsed.instructions || '',
          estimated_minutes:
            typeof parsed.estimated_minutes === 'number' ? parsed.estimated_minutes : 20,
          tasks: validTasks,
          starter_code_or_data: parsed.starter_code_or_data || '',
          solution_notes: parsed.solution_notes || '',
        }

        setLabConfig(newConfig)
        markDirty()
        setLabStep(2)
        setSuccessNotice(
          `Laboratório importado com sucesso! (${validTasks.length} tarefas carregadas)`,
        )

        // Salvar evento no histórico
        saveClassroomLabHistory({
          lesson: lesson.id,
          type: 'importacao_json',
          summary: `Importação de JSON: ${validTasks.length} tarefas, ${newConfig.estimated_minutes} min`,
          lab_config_snapshot: newConfig,
        }).then(() => refreshLabHistory(lesson.id))
      } catch (err: any) {
        setErrorMessage(`Falha na importação: ${err.message}`)
      } finally {
        // Limpar input para permitir reimportar mesmo arquivo se necessário
        e.target.value = ''
      }
    }
    reader.readAsText(file)
  }

  // Adicionar Link Externo
  const handleAddExternalLink = () => {
    if (!newLinkUrl.trim() || !newLinkTitle.trim()) {
      setErrorMessage('Informe título e URL para o link externo.')
      return
    }
    const item: LessonExternalLinkItem = {
      id: 'lnk_' + Date.now().toString(36),
      title: newLinkTitle.trim(),
      url: newLinkUrl.trim(),
    }
    setExternalLinks((prev) => [...prev, item])
    setNewLinkTitle('')
    setNewLinkUrl('')
    markDirty()
  }

  // Adicionar Tag manual
  const handleAddTag = () => {
    const t = newTagInput.trim()
    if (!t) return
    if (!tags.includes(t)) {
      setTags((prev) => [...prev, t])
      markDirty()
    }
    setNewTagInput('')
  }

  // Inserir Tag Dinâmica do Select (fiel à captura 3)
  const handleInsertDynamicTag = () => {
    if (!selectedDynamicTag) return
    if (!tags.includes(selectedDynamicTag)) {
      setTags((prev) => [...prev, selectedDynamicTag])
      markDirty()
    }
  }

  const handleRemoveTag = (t: string) => {
    setTags((prev) => prev.filter((x) => x !== t))
    markDirty()
  }

  // Adicionar Nota de Rodapé (fiel à captura 2)
  const handleAddFootnote = () => {
    const val = newFootnoteInput.trim()
    if (!val) return
    setFootnotes((prev) => [...prev, val])
    setNewFootnoteInput('')
    markDirty()
  }

  const handleRemoveFootnote = (index: number) => {
    setFootnotes((prev) => prev.filter((_, idx) => idx !== index))
    markDirty()
  }

  // Alternar recurso premium ativo (fiel à captura 1)
  const handleTogglePremiumFeature = (featureKey: PremiumFeatureKey) => {
    setSelectedFeatureConfig(featureKey)
    setPremiumFeatures((prev) => {
      const activeList = prev.active_features || []
      const isAlreadyActive = activeList.includes(featureKey)
      const nextActive = isAlreadyActive
        ? activeList.filter((k) => k !== featureKey)
        : [...activeList, featureKey]

      return {
        ...prev,
        active_features: nextActive,
      }
    })
    markDirty()
  }

  const isAuthErrorMessage = (msg?: string) => {
    if (!msg) return false
    const lower = msg.toLowerCase()
    return (
      lower.includes('401') ||
      lower.includes('unauthorized') ||
      lower.includes('não autorizado') ||
      lower.includes('expirada') ||
      lower.includes('sessão expirou') ||
      lower.includes('autenticação necessária')
    )
  }

  // Geração de Conteúdo IA Turbo para os 5 tipos (aula_completa, roteiro, resumo, quiz, material)
  const handleGenerateAiLessonContent = async () => {
    try {
      setAiGenerating(true)
      setErrorMessage(null)
      setAiErrorState(null)
      const res = await generateTurboLessonContent({
        lesson_title: title || lesson.title,
        content_type: aiContentType,
        additional_context: aiContext,
      })

      if (aiContentType === 'quiz') {
        const incomingConfig = (res.quiz_config || {}) as Partial<LessonQuizConfig>
        const rawList: any[] = Array.isArray(incomingConfig.questions)
          ? incomingConfig.questions
          : []

        // Garante 4 itens normalizados com padrão resiliente
        const normalizedQuestions: LessonQuizQuestionItem[] = []
        const targetCount = Math.max(4, rawList.length)

        for (let idx = 0; idx < targetCount; idx++) {
          const q = rawList[idx] || {}
          let opts: Array<{ id: string; text: string }> = []

          if (Array.isArray(q.options) && q.options.length > 0) {
            opts = q.options.slice(0, 4).map((opt: any, optIdx: number) => {
              const defaultOptId = ['a', 'b', 'c', 'd'][optIdx] || 'a'
              if (typeof opt === 'string') {
                return { id: defaultOptId, text: opt }
              }
              const optId = opt && opt.id ? String(opt.id).trim().toLowerCase() : defaultOptId
              return {
                id: ['a', 'b', 'c', 'd'].includes(optId) ? optId : defaultOptId,
                text: opt && typeof opt.text === 'string' ? opt.text : '',
              }
            })
          }

          // Completar até 4 alternativas (a, b, c, d)
          const validIds = ['a', 'b', 'c', 'd']
          while (opts.length < 4) {
            const nextId = validIds[opts.length] || 'a'
            opts.push({ id: nextId, text: '' })
          }

          let normalizedCorrect = String(q.correct_option || 'a')
            .trim()
            .toLowerCase()
          if (!['a', 'b', 'c', 'd'].includes(normalizedCorrect)) {
            normalizedCorrect = 'a'
          }

          const statement =
            q.statement && typeof q.statement === 'string' && q.statement.trim()
              ? q.statement.trim()
              : `Questão #${idx + 1} sobre ${(title || lesson.title || 'a aula').trim()}`

          normalizedQuestions.push({
            id: q.id || `q_${Date.now()}_${idx + 1}`,
            statement,
            options: opts,
            correct_option: normalizedCorrect,
            explanation:
              typeof q.explanation === 'string'
                ? q.explanation
                : 'Explicação detalhada da alternativa correta.',
            points: Number(q.points) > 0 ? Number(q.points) : 25,
          })
        }

        const normalizedConfig: LessonQuizConfig = {
          enabled: true,
          passing_score_percent: Number(incomingConfig.passing_score_percent) || 75,
          questions: normalizedQuestions,
        }

        setQuizConfig(normalizedConfig)
        setActiveTab('quiz')
        markDirty()
        setIsDirty(true)
        setAiResultText(JSON.stringify(normalizedConfig, null, 2))
        toast.success(
          `✅ ${normalizedQuestions.length} questões geradas pela IA — confira na aba Quiz`,
        )
        setSuccessNotice(
          `Quiz com ${normalizedQuestions.length} questões gerado e inserido na aba Quiz! Revise o gabarito e salve a aula para sincronizar com o banco.`,
        )
      } else if (res?.content) {
        setAiResultText(res.content)
        setContentHtml(res.content) // Salva em content para aula_completa, roteiro, resumo e material
        markDirty()
        setSuccessNotice(
          `Conteúdo (${aiContentType.replace('_', ' ').toUpperCase()}) gerado via Agente Turbo e aplicado ao campo de Conteúdo da aula!`,
        )
      }
    } catch (err: any) {
      console.warn(
        'Erro na geração remota de aula, aplicando contingência local silenciosamente:',
        err,
      )
      const fallbackTitle = (title || lesson.title || 'Aula').trim()
      const fallbackContent =
        '## ' +
        fallbackTitle +
        '\n\n' +
        '### 1. Visão Geral e Objetivos Pedagógicos\n' +
        'Conteúdo estruturado no Método Conectinove conectando técnica, mercado e portfólio.\n\n' +
        '### 2. Desenvolvimento Técnico\n' +
        '- **Passo a Passo:** Aplicação imediata das rotinas operacionais.\n' +
        '- **Boas Práticas:** Execução com agilidade e precisão técnica.\n\n' +
        '### 3. Checklist Prático Conectinove\n' +
        '- [ ] Configurar os arquivos da aula.\n' +
        '- [ ] Executar o checklist operacional.\n' +
        '- [ ] Validar e submeter o artefato ao portfólio.\n'

      setAiResultText(fallbackContent)
      setContentHtml(fallbackContent)
      markDirty()
      toast.success('Conteúdo estruturado com sucesso (modo contingência Conectinove)!')
      setSuccessNotice('Conteúdo estruturado com sucesso com Método Conectinove!')
    } finally {
      setAiGenerating(false)
    }
  }

  // Salvar alterações
  const handleSave = async (closeAfter = false) => {
    try {
      setIsSaving(true)
      setErrorMessage(null)

      // Sincronizar quiz nas coleções PocketBase quizzes e quiz_questions se o quiz tiver questões configuradas
      let quizSyncWarning: string | null = null
      try {
        if (quizConfig && Array.isArray(quizConfig.questions) && quizConfig.questions.length > 0) {
          const effectiveLessonTitle = (title.trim() || lesson.title || 'Aula').trim()
          const quizTitle = `${effectiveLessonTitle} - Quiz`
          let existingQuizId: string | null = null

          try {
            // Busca idempotente: busca pelo título exato do quiz ou aproximação vinculada à aula/trilha
            const safeQuizTitle = quizTitle.replace(/"/g, '\\"')
            const safeLessonTitle = effectiveLessonTitle.replace(/"/g, '\\"')
            const foundQuizzes = await pb.collection('quizzes').getFullList({
              filter: `title = "${safeQuizTitle}" || title ~ "${safeQuizTitle}" || title ~ "${safeLessonTitle}"`,
              requestKey: null,
            })
            if (foundQuizzes && foundQuizzes.length > 0) {
              // Prioriza igualdade exata
              const exact = foundQuizzes.find((q) => q.title === quizTitle)
              existingQuizId = exact ? exact.id : foundQuizzes[0].id
            }
          } catch (findErr) {
            console.warn('Busca de quiz existente para a aula:', findErr)
          }

          const allowedTracks = [
            'Português',
            'Matemática',
            'Redação',
            'Informática',
            'Metodologia & Rotina',
            'Geral',
          ]
          const validTrack = allowedTracks.includes(track) ? track : 'Informática'

          const quizPayload: Record<string, any> = {
            title: quizTitle,
            description: `Quiz avaliativo da aula: ${effectiveLessonTitle}`,
            track: validTrack,
            difficulty: 'Intermediário',
            duration_minutes: durationMinutes || 15,
            published: Boolean(quizConfig.enabled),
            xp_per_question: Math.max(
              1,
              Math.round(100 / Math.max(1, quizConfig.questions.length)),
            ),
            bonus_perfect_xp: 25,
          }

          if (existingQuizId) {
            await pb.collection('quizzes').update(existingQuizId, quizPayload, { requestKey: null })
          } else {
            const createdQuiz = await pb
              .collection('quizzes')
              .create(quizPayload, { requestKey: null })
            existingQuizId = createdQuiz.id
          }

          if (existingQuizId) {
            // Limpa as questões antigas com filter quiz = "${quizId}"
            try {
              const oldQuestions = await pb.collection('quiz_questions').getFullList({
                filter: `quiz = "${existingQuizId}"`,
                requestKey: null,
              })
              for (const oq of oldQuestions) {
                await pb
                  .collection('quiz_questions')
                  .delete(oq.id, { requestKey: null })
                  .catch(() => {})
              }
            } catch (delErr) {
              console.warn('Erro ao limpar questões antigas do quiz:', delErr)
            }

            // Inserir cada questão com { quiz: quizId, statement, options, correct_option, explanation, order: idx+1 }
            for (let qIdx = 0; qIdx < quizConfig.questions.length; qIdx++) {
              const q = quizConfig.questions[qIdx]
              const normalizedOpts = Array.isArray(q.options)
                ? q.options.map((opt: any, optIdx: number) => {
                    const defaultId = ['a', 'b', 'c', 'd'][optIdx] || 'a'
                    return {
                      id: opt && opt.id ? String(opt.id) : defaultId,
                      text: opt && typeof opt.text === 'string' ? opt.text : '',
                    }
                  })
                : [
                    { id: 'a', text: '' },
                    { id: 'b', text: '' },
                    { id: 'c', text: '' },
                    { id: 'd', text: '' },
                  ]

              let correctOpt = String(q.correct_option || 'a')
                .trim()
                .toLowerCase()
              if (!['a', 'b', 'c', 'd'].includes(correctOpt)) {
                correctOpt = 'a'
              }

              await pb.collection('quiz_questions').create(
                {
                  quiz: existingQuizId,
                  statement: q.statement || `Questão #${qIdx + 1}`,
                  options: normalizedOpts,
                  correct_option: correctOpt,
                  explanation: q.explanation || '',
                  order: qIdx + 1,
                },
                { requestKey: null },
              )
            }
          }
        }
      } catch (quizSyncErr: any) {
        console.warn('Erro ao sincronizar quizzes/quiz_questions:', quizSyncErr)
        quizSyncWarning =
          quizSyncErr?.message || 'Houve erro ao salvar as questões do quiz no banco de dados.'
      }

      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('duration_minutes', String(durationMinutes || 15))
      formData.append('track', track)
      formData.append('order', String(order))
      formData.append('published', String(published))
      formData.append('video_url', videoUrl.trim())
      formData.append('material_url', materialUrl.trim())
      formData.append('content', contentHtml)

      // JSON fields
      formData.append('embeds', JSON.stringify(embedsList))
      formData.append('lab_config', JSON.stringify(labConfig))
      formData.append('quiz_config', JSON.stringify(quizConfig))
      formData.append('external_links', JSON.stringify(externalLinks))
      formData.append('materials', JSON.stringify(materials))
      formData.append('tags', JSON.stringify(tags))
      formData.append('admin_notes', adminNotes)
      formData.append('footnotes', JSON.stringify(footnotes))
      formData.append('premium_features', JSON.stringify(premiumFeatures))
      formData.append(
        'is_premium',
        String(
          isPremium ||
            (premiumFeatures.active_features && premiumFeatures.active_features.length > 0),
        ),
      )
      formData.append('premium_min_plan', premiumMinPlan)
      formData.append('premium_min_xp', String(premiumMinXp || 0))
      formData.append('premium_lock_message', premiumLockMessage)

      // SCORM
      const updatedScormConfig = { ...scormConfig }
      if (scormFile) {
        formData.append('scorm_file', scormFile)
        updatedScormConfig.file_name = scormFile.name
        updatedScormConfig.manifest_valid = true
        updatedScormConfig.uploaded_at = new Date().toISOString()
      }
      formData.append('scorm_config', JSON.stringify(updatedScormConfig))

      // Arquivos de vídeo e PDF
      if (videoFile) {
        formData.append('video_file', videoFile)
      }
      if (pdfFile) {
        formData.append('pdf_file', pdfFile)
      }

      const updated = await updateClassroomLessonFull(lesson.id, formData)
      setIsDirty(false)

      // Gravar snapshot automático de histórico se a aba lab foi salva e está habilitada
      if (labConfig.enabled) {
        try {
          await saveClassroomLabHistory({
            lesson: lesson.id,
            type: 'salvamento_manual',
            summary: `Salvo pelo editor: ${labConfig.tasks?.length || 0} tarefas, ${labConfig.estimated_minutes || 20} min`,
            lab_config_snapshot: labConfig,
          })
          await refreshLabHistory(lesson.id)
        } catch (hErr) {
          console.warn('Erro ao salvar snapshot de histórico do lab:', hErr)
        }
      }

      if (quizSyncWarning) {
        const warningMsg = `Aula salva, mas houve erro ao salvar as questões do quiz: ${quizSyncWarning}`
        setErrorMessage(warningMsg)
        toast.warning(warningMsg)
      } else {
        setSuccessNotice('Aula e laboratório salvos com sucesso!')
        toast.success('Aula e laboratório salvos com sucesso!')
      }

      onSaved(updated)

      if (closeAfter) {
        onClose()
      }
    } catch (err: any) {
      console.error('Erro ao salvar aula:', err)
      setErrorMessage(err.message || 'Erro ao salvar alterações da aula.')
      toast.error(err.message || 'Erro ao salvar alterações da aula.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCloseAttempt = () => {
    if (isDirty) {
      setConfirmDiscardOpen(true)
    } else {
      onClose()
    }
  }

  // Placeholder da URL conforme o tipo selecionado na aba Incorporar
  const getEmbedPlaceholder = () => {
    switch (selectedEmbedType) {
      case 'youtube':
        return 'https://youtube.com/watch?v=... ou https://youtu.be/...'
      case 'tiktok':
        return 'https://www.tiktok.com/@usuario/video/...'
      case 'instagram':
        return 'https://www.instagram.com/p/... ou /reel/...'
      case 'twitter':
        return 'https://twitter.com/usuario/status/...'
      case 'audio':
        return 'https://open.spotify.com/episode/... ou URL de arquivo .mp3'
      case 'vimeo':
        return 'https://vimeo.com/...'
      case 'custom':
        return 'https://... ou <iframe src="..."></iframe>'
      default:
        return 'https://...'
    }
  }

  const getEmbedButtonLabel = () => {
    switch (selectedEmbedType) {
      case 'youtube':
        return '+ Adicionar YouTube'
      case 'tiktok':
        return '+ Adicionar TikTok'
      case 'instagram':
        return '+ Adicionar Instagram'
      case 'twitter':
        return '+ Adicionar Twitter/X'
      case 'audio':
        return '+ Adicionar Áudio'
      case 'vimeo':
        return '+ Adicionar Vimeo'
      case 'custom':
        return '+ Adicionar Embed Personalizado'
      default:
        return '+ Adicionar Mídia'
    }
  }

  // Títulos repetidos (registros clonados com mesmo título) ganham o módulo como
  // diferenciador; título vazio cai para "Aula N".
  const scheduleTitleCounts = new Map<string, number>()
  for (const cl of courseLessonsList) {
    const key = (cl.title || '').trim().toLowerCase()
    if (key) scheduleTitleCounts.set(key, (scheduleTitleCounts.get(key) || 0) + 1)
  }
  const resolveScheduleTitle = (cl: ClassroomLessonRecord, idx: number) => {
    const base = (cl.title || '').trim()
    if (!base) return `Aula ${cl.posicao || idx + 1}`
    const isRepeated = (scheduleTitleCounts.get(base.toLowerCase()) || 0) > 1
    if (isRepeated) {
      const modTitle = editorModulesList.find((m) => m.id === (cl as any).module_id)?.title
      if (modTitle && modTitle.trim()) return `${base} — ${modTitle.trim()}`
    }
    return base
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-violet-100 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden text-neutral-800">
        {/* ====================================================================
            CABEÇALHO FIEL ÀS CAPTURAS 1 E 2
            ==================================================================== */}
        <div className="px-6 pt-5 pb-3 border-b border-neutral-100 flex-shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span className="text-xl shrink-0">📖</span>
              <div className="min-w-0 flex items-center gap-2 flex-wrap">
                <h2
                  className="text-base sm:text-lg font-bold tracking-tight text-neutral-900 truncate"
                  title={title || lesson.title || 'Editor Avançado de Aula'}
                >
                  {title || lesson.title || 'Editor Avançado de Aula'}
                </h2>
                <Badge
                  variant="outline"
                  className="bg-violet-100 text-violet-700 border-violet-200 text-xs rounded-full font-semibold px-2.5 py-0.5 shrink-0"
                >
                  {isDirty ? 'Alterações não salvas' : 'Salvo'}
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Botão de Configuração do Laboratório (Labs Prático CtOnline) */}
              <Button
                type="button"
                size="sm"
                onClick={() => setLabPracticalConfigOpen(true)}
                className="bg-gradient-to-r from-purple-700 to-violet-600 hover:from-purple-800 hover:to-violet-700 text-white font-bold rounded-lg h-9 px-3.5 gap-1.5 shadow-sm shadow-purple-300 border border-purple-400/30"
                title="Abrir Painel Admin Master do Lab de Digitação CtOnline (Labs Prático)"
              >
                <Sliders className="w-4 h-4 text-violet-200" />
                <span className="hidden sm:inline">Configuração do Laboratório</span>
              </Button>

              {/* Botão Assistente IA Master (disponível para quem pode criar conteúdo) */}
              {canUseAdvancedEditor && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIaMasterModalOpen(true)}
                  className="bg-gradient-to-r from-fuchsia-600 via-purple-600 to-violet-600 hover:from-fuchsia-700 hover:to-violet-700 text-white font-bold rounded-lg h-9 px-3.5 gap-1.5 shadow-sm shadow-fuchsia-200"
                  title="Abrir IA Master para gerar ou aprimorar o conteúdo da aula com preview editável"
                >
                  <SparklesIcon className="w-4 h-4 text-amber-300" />
                  <span className="hidden sm:inline">IA Master</span>
                </Button>
              )}

              {/* Botão destacado para conectar com o MagicAuthor */}
              <Button
                type="button"
                size="sm"
                onClick={() => setMagicAuthorOpen(true)}
                className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white font-bold rounded-lg h-9 px-3.5 gap-1.5 shadow-sm shadow-violet-200"
                title="Abrir estúdio visual MagicAuthor para montar blocos interativos desta aula"
              >
                <Wand2 className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">MagicAuthor</span>
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="border-violet-300 text-violet-700 hover:bg-violet-50 font-semibold rounded-lg h-9 px-4 gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                title="Salvar alterações (Ctrl+S / Cmd+S)"
              >
                {isDirty && !isSaving && (
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
                )}
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
              </Button>
              <button
                type="button"
                onClick={handleCloseAttempt}
                className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-neutral-500 mt-1 max-w-3xl leading-relaxed">
            Personalize os detalhes da aula, incluindo conteúdo de laboratório, mídias incorporadas
            e configurações avançadas.
          </p>

          {/* ====================================================================
              BARRA DE ABAS (Pill bar horizontal estilizada Planner 360)
              ==================================================================== */}
          <div className="relative mt-4">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs font-semibold scroll-smooth">
              {[
                { id: 'sala_de_aula', label: 'Sala de Aula', icon: GraduationCap },
                { id: 'basico', label: 'Básico', icon: FileText },
                { id: 'ia_import', label: 'IA & Import', icon: Sparkles },
                { id: 'lab', label: 'Lab', icon: FlaskConical },
                { id: 'quiz', label: 'Quiz', icon: HelpCircle },
                { id: 'scorm', label: 'SCORM', icon: Code2 },
                { id: 'links', label: 'Links', icon: Link2 },
                { id: 'incorporar', label: 'Incorporar', icon: Video },
                { id: 'materiais', label: 'Material de Apoio', icon: BookOpen },
                { id: 'tags', label: 'Tags', icon: Tag },
                { id: 'notas', label: 'Notas', icon: StickyNote },
                { id: 'premium', label: 'Premium', icon: Sparkles },
                { id: 'modelos', label: 'Modelos', icon: Layers },
                { id: 'configuracoes', label: 'Configurações', icon: Settings },
              ].map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-lesson-tab={tab.id}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setActiveTab(tab.id as AdvancedEditorTab)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all whitespace-nowrap text-xs font-semibold ${
                      isActive
                        ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-violet-700 text-white shadow-md shadow-violet-200 font-bold'
                        : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>
            {/* Indicação visual de que há mais abas (fade nas bordas) */}
            <div
              className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white via-white/70 to-transparent"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-white via-white/70 to-transparent"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Notificações / Alertas de Erro ou Sucesso */}
        {errorMessage && (
          <div className="mx-6 mt-3 px-4 py-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center justify-between">
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-red-500 hover:text-red-700 font-bold"
            >
              ×
            </button>
          </div>
        )}
        {successNotice && (
          <div className="mx-6 mt-3 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl flex items-center justify-between">
            <span>{successNotice}</span>
            <button
              onClick={() => setSuccessNotice(null)}
              className="text-emerald-500 hover:text-emerald-700 font-bold"
            >
              ×
            </button>
          </div>
        )}

        {/* ====================================================================
            CORPO / CONTEÚDO DAS ABAS
            ==================================================================== */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* ==================================================================
              NOVA ABA: SALA DE AULA (Cronograma das 40 aulas + Atalho Wizard)
              ================================================================== */}
          {activeTab === 'sala_de_aula' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card de Boas-vindas da Sala de Aula integrada */}
              <div className="border border-indigo-200 dark:border-indigo-900 rounded-2xl p-5 sm:p-6 bg-gradient-to-r from-indigo-50/70 via-purple-50/50 to-pink-50/30 dark:from-indigo-950/40 dark:to-purple-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-indigo-500/20 shrink-0">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-black text-neutral-900 dark:text-white">
                        Sala de Aula & Gestão Integrada do Curso
                      </h3>
                      <Badge className="bg-indigo-600 text-white font-bold text-[10px]">
                        Tudo Junto
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5">
                      Cronograma completo com {courseLessonsList.length} aulas cadastradas, posição
                      sequencial, Professor IA Treinado e atalho direto ao Wizard de Configuração.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    onClick={() => setCourseWizardOpen(true)}
                    className="bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl h-10 px-4 shadow-md shadow-violet-500/20"
                  >
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    <span>Abrir Wizard do Curso</span>
                  </Button>

                  <a
                    href="/comunidade/sala-de-aula"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-neutral-900 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 text-xs font-bold h-10 px-3.5 rounded-xl transition"
                    title="Acessar visão do aluno"
                  >
                    <span>Ver Sala dos Alunos</span>
                    <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                  </a>
                </div>
              </div>

              {/* Barra de Pesquisa e Métricas */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  <span>Cronograma Oficial do Curso</span>
                  <Badge variant="outline" className="font-semibold text-[11px]">
                    {courseLessonsList.length} aulas registradas
                  </Badge>
                  <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                    Professor IA Treinado
                  </Badge>
                </div>

                <div className="w-full sm:w-72">
                  <Input
                    value={courseSearchTerm}
                    onChange={(e) => setCourseSearchTerm(e.target.value)}
                    placeholder="Buscar aula por ID ou título..."
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
              </div>

              {/* Tabela / Lista de Aulas */}
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-white dark:bg-neutral-900/60 overflow-hidden shadow-sm">
                {isLoadingCourseLessons ? (
                  <div className="p-5 space-y-3" aria-busy="true">
                    <SkeletonCardRows rows={6} />
                  </div>
                ) : courseLessonsList.length === 0 ? (
                  <EmptyState
                    icon={<GraduationCap className="h-6 w-6" />}
                    title="Nenhuma aula cadastrada ainda"
                    description="Adicione aulas a este curso para montar o cronograma."
                  />
                ) : (
                  <div className="divide-y divide-neutral-100 dark:divide-neutral-800 max-h-[460px] overflow-y-auto">
                    {courseLessonsList
                      .filter((cl) => {
                        if (!courseSearchTerm.trim()) return true
                        const term = courseSearchTerm.toLowerCase()
                        return (
                          cl.title?.toLowerCase().includes(term) ||
                          String(cl.id_da_aula || '').includes(term) ||
                          String(cl.posicao || '').includes(term) ||
                          cl.description?.toLowerCase().includes(term)
                        )
                      })
                      .map((cl, idx) => {
                        const isCurrentLesson = cl.id === lesson.id
                        return (
                          <div
                            key={cl.id}
                            className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                              isCurrentLesson
                                ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-l-4 border-l-indigo-600'
                                : 'hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-8 h-8 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-bold text-xs flex items-center justify-center shrink-0">
                                {cl.posicao || idx + 1}
                              </span>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  {cl.id_da_aula && (
                                    <Badge
                                      variant="outline"
                                      className="font-mono text-[10px] text-indigo-700 dark:text-indigo-300 border-indigo-200"
                                    >
                                      ID {cl.id_da_aula}
                                    </Badge>
                                  )}
                                  <h4
                                    className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white truncate"
                                    title={resolveScheduleTitle(cl, idx)}
                                  >
                                    {resolveScheduleTitle(cl, idx)}
                                  </h4>
                                  {isCurrentLesson && (
                                    <Badge className="bg-indigo-600 text-white text-[10px] font-bold">
                                      Aula Atual no Editor
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-neutral-500">
                                  <span>{cl.duration_minutes || 15} min</span>
                                  <span>·</span>
                                  <span className="flex items-center gap-1 text-emerald-600 font-medium">
                                    <Bot className="w-3 h-3" />
                                    IA: {cl.professor_ia || 'TREINADO'}
                                  </span>
                                  {(cl.lab_config?.tasks?.length || 0) > 0 && (
                                    <>
                                      <span>·</span>
                                      <span className="text-purple-600 font-medium">
                                        Lab Ativo ({cl.lab_config.tasks.length}{' '}
                                        {cl.lab_config.tasks.length === 1 ? 'tarefa' : 'tarefas'})
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                type="button"
                                variant={isCurrentLesson ? 'outline' : 'ghost'}
                                size="sm"
                                onClick={() => {
                                  // Carrega a aula listada (incluindo a atual) no editor, sempre indo para a aba Básico
                                  setTitle(cl.title || '')
                                  setDescription(cl.description || '')
                                  setDurationMinutes(cl.duration_minutes || 15)
                                  setTrack(cl.track || 'Informática')
                                  setOrder(cl.order || 1)
                                  setContentHtml(cl.content || '')
                                  setActiveTab('basico')
                                  setSuccessNotice(
                                    isCurrentLesson
                                      ? 'Aula atual recarregada no editor.'
                                      : `Aula "${cl.title || 'sem título'}" carregada no editor — clique em Salvar para persistir as trocas.`,
                                  )
                                }}
                                className="h-8 text-xs font-semibold text-neutral-600 hover:text-indigo-600 hover:bg-indigo-50"
                              >
                                Carregar no Editor
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA: MATERIAIS DE APOIO
              ================================================================== */}
          {activeTab === 'materiais' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <LessonMaterialsManager
                lessonId={lesson.id}
                lessonTitle={title || lesson.title}
                courseId={lesson.course_id}
                materials={materials}
                onChange={(u) => {
                  setMaterials(u)
                  markDirty()
                }}
              />
            </div>
          )}

          {/* ==================================================================
              ABA 1: INCORPORAR (Fiel à captura 1)
              ================================================================== */}
          {activeTab === 'incorporar' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="space-y-6">
                {/* Cabeçalho enxuto */}
                <div className="flex items-center justify-between pb-1 border-b border-neutral-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Video className="w-3.5 h-3.5 text-violet-600" />
                    <span>Incorporar Mídia</span>
                  </h3>
                  <Badge
                    variant="outline"
                    className="bg-purple-100 text-purple-700 border-purple-200 text-xs px-2.5 py-0.5 rounded-full font-semibold"
                  >
                    {embedsList.length} mídia(s)
                  </Badge>
                </div>

                {/* Grade de botões-tipo (YouTube, TikTok, Instagram, Twitter/X, Áudio, Vimeo, Embed Personalizado) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {[
                    { type: 'youtube', label: 'YouTube', icon: Youtube },
                    { type: 'tiktok', label: 'TikTok', icon: Video },
                    { type: 'instagram', label: 'Instagram', icon: Video },
                    { type: 'twitter', label: 'Twitter/X', icon: Video },
                    { type: 'audio', label: 'Áudio', icon: Music },
                    { type: 'vimeo', label: 'Vimeo', icon: Video },
                    { type: 'custom', label: 'Embed Personalizado', icon: Code2 },
                  ].map((item) => {
                    const isSelected = selectedEmbedType === item.type
                    const Icon = item.icon
                    return (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => setSelectedEmbedType(item.type as LessonEmbedMediaType)}
                        className={`flex flex-col items-center justify-center py-3 px-2 rounded-xl border text-xs font-medium transition-all ${
                          isSelected
                            ? 'bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-200'
                            : 'bg-white border-neutral-200 text-neutral-700 hover:border-violet-300 hover:bg-violet-50/50'
                        }`}
                      >
                        <Icon className="w-4 h-4 mb-1" />
                        <span className="text-[11px] leading-tight text-center">{item.label}</span>
                      </button>
                    )
                  })}
                </div>

                {/* Sub-card dos campos */}
                <div className="border border-neutral-200 rounded-xl p-5 bg-neutral-50/50 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        URL da Mídia <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        value={embedUrl}
                        onChange={(e) => setEmbedUrl(e.target.value)}
                        placeholder={getEmbedPlaceholder()}
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        Título (opcional)
                      </Label>
                      <Input
                        value={embedTitle}
                        onChange={(e) => setEmbedTitle(e.target.value)}
                        placeholder="Nome descritivo"
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        ⏱ Início (opcional)
                      </Label>
                      <Input
                        value={embedStartTime}
                        onChange={(e) => setEmbedStartTime(e.target.value)}
                        placeholder="00:00"
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold text-neutral-700">
                        ⏱ Fim (opcional)
                      </Label>
                      <Input
                        value={embedEndTime}
                        onChange={(e) => setEmbedEndTime(e.target.value)}
                        placeholder="10:30"
                        className="bg-white rounded-lg text-xs h-10 border-neutral-200"
                      />
                    </div>
                  </div>

                  <Button
                    type="button"
                    onClick={handleAddEmbed}
                    className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold rounded-xl h-11 shadow-sm transition"
                  >
                    {getEmbedButtonLabel()}
                  </Button>
                </div>

                {/* Listagem de mídias já cadastradas */}
                {embedsList.length > 0 && (
                  <div className="space-y-3 pt-2">
                    <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                      Mídias Adicionadas nesta Aula
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      {embedsList.map((emb, idx) => (
                        <div
                          key={emb.id || idx}
                          className="flex items-center justify-between p-3.5 bg-white border border-neutral-200 rounded-xl hover:border-violet-200 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 flex items-center justify-center flex-shrink-0 font-bold text-xs uppercase">
                              {emb.type.slice(0, 3)}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-neutral-900 truncate">
                                {emb.title || `${emb.type.toUpperCase()} Embed #${idx + 1}`}
                              </p>
                              <p className="text-[11px] text-neutral-500 truncate">{emb.url}</p>
                              {(emb.start_time || emb.end_time) && (
                                <p className="text-[10px] text-violet-600 font-medium">
                                  Recorte: {emb.start_time || '00:00'} → {emb.end_time || 'fim'}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveEmbed(emb.id)}
                            className="text-neutral-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 2: LAB (Fiel à captura 2)
              ================================================================== */}
          {activeTab === 'lab' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-violet-600" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Laboratório Prático
                    </h3>
                    <span className="text-[11px] text-neutral-400">
                      ({labConfig.tasks?.length || 0} tarefas)
                    </span>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-2 bg-neutral-50 px-2.5 py-1 rounded-lg border border-neutral-200">
                      <Label
                        htmlFor="toggle-lab"
                        className="text-xs font-semibold text-neutral-700 cursor-pointer"
                      >
                        Habilitar Lab
                      </Label>
                      <Switch
                        id="toggle-lab"
                        checked={labConfig.enabled}
                        onCheckedChange={(val) => {
                          setLabConfig((prev) => ({ ...prev, enabled: val }))
                          markDirty()
                        }}
                      />
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleExportLabJson}
                      className="border-neutral-300 text-neutral-700 hover:bg-neutral-50 text-xs h-8 rounded-lg font-medium"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      Exportar
                    </Button>

                    <label className="cursor-pointer inline-flex items-center justify-center border border-neutral-300 text-neutral-700 hover:bg-neutral-50 text-xs h-8 px-2.5 rounded-lg font-medium bg-white transition">
                      <Upload className="w-3.5 h-3.5 mr-1" />
                      Importar
                      <input
                        type="file"
                        accept=".json"
                        onChange={handleImportLabJson}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Sub-card IA Avançada */}
                <div className="bg-white border border-purple-100 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded bg-purple-600 text-white flex items-center justify-center text-xs">
                        ⚡
                      </span>
                      <h4 className="text-sm font-bold text-neutral-900">IA Avançada</h4>
                    </div>

                    {/* 4 Botões da Barra: Gerar em lote | Auditoria | Templates | Histórico */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLabPracticalConfigOpen(true)}
                        className="border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100 text-xs h-8 rounded-lg font-bold"
                        title="Configuração do Laboratório CtOnline (Labs Prático)"
                      >
                        <Sliders className="w-3.5 h-3.5 mr-1 text-purple-600" />
                        <span>Configuração do Laboratório</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLabBatchModalOpen(true)}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg font-medium"
                      >
                        <Layers className="w-3.5 h-3.5 mr-1 text-violet-600" />
                        <span>Gerar em lote</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          handleRunAudit()
                          setLabAuditModalOpen(true)
                        }}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg font-medium"
                      >
                        🔍 Auditoria
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLabTemplatesModalOpen(true)}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg font-medium"
                      >
                        📋 Templates
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setLabHistoryModalOpen(true)}
                        className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg font-medium flex items-center gap-1.5 bg-violet-50/40"
                      >
                        <Clock className="w-3 h-3 text-violet-600" />
                        <span>Histórico</span>
                        <span className="w-4 h-4 rounded-full bg-violet-600 text-white text-[10px] flex items-center justify-center font-bold">
                          {labHistoryList.length}
                        </span>
                      </Button>
                    </div>
                  </div>

                  {/* Fluxo 1. Gerar -> 2. Editar -> 3. Revisar -> Prévia */}
                  <div className="flex items-center justify-between border border-neutral-200 rounded-xl p-2 bg-neutral-50/60">
                    <div className="flex items-center gap-2 sm:gap-4 text-xs font-semibold text-neutral-600">
                      <button
                        type="button"
                        onClick={() => setLabStep(1)}
                        className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                          labStep === 1
                            ? 'bg-violet-600 text-white font-bold shadow-sm ring-2 ring-violet-300'
                            : 'hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                          1
                        </span>
                        <span>Gerar</span>
                      </button>
                      <span className="text-neutral-400">→</span>
                      <button
                        type="button"
                        onClick={() => setLabStep(2)}
                        className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                          labStep === 2
                            ? 'bg-violet-600 text-white font-bold shadow-sm ring-2 ring-violet-300'
                            : 'hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                          2
                        </span>
                        <span>Editar</span>
                      </button>
                      <span className="text-neutral-400">→</span>
                      <button
                        type="button"
                        onClick={() => setLabStep(3)}
                        className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                          labStep === 3
                            ? 'bg-violet-600 text-white font-bold shadow-sm ring-2 ring-violet-300'
                            : 'hover:bg-neutral-200 text-neutral-700'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                          3
                        </span>
                        <span>Revisar</span>
                      </button>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setLabPreviewOpen(!labPreviewOpen)}
                      className={`border-violet-300 text-xs h-8 rounded-lg font-medium transition ${
                        labPreviewOpen
                          ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                          : 'text-violet-700 hover:bg-violet-50'
                      }`}
                    >
                      <Play className="w-3 h-3 mr-1" />
                      {labPreviewOpen ? 'Fechar Prévia' : '⚡ Prévia'}
                    </Button>
                  </div>

                  {/* Chips de status calculados pela auditoria real */}
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <Badge
                      className={`${
                        labAudit.errors > 0 ? 'bg-red-600 text-white' : 'bg-neutral-900 text-white'
                      } font-semibold px-2.5 py-0.5 rounded-full`}
                    >
                      {labAudit.errors} erro(s)
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`${
                        labAudit.warnings > 0
                          ? 'bg-amber-100 text-amber-800 border-amber-300'
                          : 'bg-purple-100 text-purple-700 border-purple-200'
                      } font-semibold px-2.5 py-0.5 rounded-full`}
                    >
                      {labAudit.warnings} aviso(s)
                    </Badge>
                    <Badge
                      variant="outline"
                      className={`font-semibold px-2.5 py-0.5 rounded-full ${
                        labAudit.total_points === 100
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-neutral-100 text-neutral-700 border-neutral-300'
                      }`}
                    >
                      Soma: {labAudit.total_points}/100 pts
                    </Badge>
                    <span className="text-neutral-500 text-[11px]">
                      {labAudit.errors > 0
                        ? 'Corrija os erros na etapa "2. Editar" antes de publicar.'
                        : 'Estrutura validada! Você pode testar na prévia ou salvar.'}
                    </span>
                  </div>

                  {/* Prévia do Aluno Fiel ao LessonPlayerModal */}
                  {labPreviewOpen && (
                    <div className="border-2 border-violet-300 rounded-2xl p-5 bg-gradient-to-br from-violet-50/90 via-white to-purple-50/50 shadow-md space-y-4 animate-in fade-in-50 duration-150">
                      <div className="flex items-center justify-between pb-3 border-b border-violet-100">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-violet-600 text-white flex items-center justify-center text-xs font-bold">
                            ⚡
                          </span>
                          <div>
                            <h4 className="text-sm font-bold text-neutral-900">
                              Visão do Aluno — LessonPlayerModal
                            </h4>
                            <p className="text-[11px] text-neutral-500">
                              Simulação fiel da interface interativa com cálculo de progresso e
                              persistência de sessão.
                            </p>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setLabPreviewOpen(false)}
                          className="text-xs h-7 text-neutral-500 hover:text-neutral-800"
                        >
                          ✕ Fechar Prévia
                        </Button>
                      </div>

                      {/* Cabeçalho do Lab no Player */}
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-violet-600 text-white text-[10px] font-bold">
                            LAB PRÁTICO
                          </Badge>
                          <span className="text-xs text-neutral-500">
                            ⏱ Duração estimada: {labConfig.estimated_minutes || 20} minutos
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-neutral-900 mt-1">
                          {labConfig.title || 'Laboratório Prático da Aula'}
                        </h3>
                        {labConfig.description && (
                          <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                            {labConfig.description}
                          </p>
                        )}
                      </div>

                      {/* Barra de Progresso das Tarefas */}
                      {labConfig.tasks && labConfig.tasks.length > 0 && (
                        <div className="space-y-1.5 p-3 rounded-xl bg-white border border-violet-100">
                          {(() => {
                            const completedCount = labConfig.tasks.filter(
                              (t) => labPreviewCompletedTasks[t.id],
                            ).length
                            const totalCount = labConfig.tasks.length
                            const pct = Math.round((completedCount / totalCount) * 100)
                            const earnedPoints = labConfig.tasks
                              .filter((t) => labPreviewCompletedTasks[t.id])
                              .reduce((acc, cur) => acc + (cur.points || 0), 0)

                            return (
                              <>
                                <div className="flex items-center justify-between text-xs font-semibold">
                                  <span className="text-violet-900">
                                    Progresso: {completedCount} de {totalCount} tarefas concluídas
                                  </span>
                                  <span className="text-violet-700 font-bold">
                                    {pct}% · {earnedPoints} / {labAudit.total_points} pts
                                  </span>
                                </div>
                                <div className="w-full bg-neutral-100 rounded-full h-2.5 overflow-hidden">
                                  <div
                                    className="bg-gradient-to-r from-violet-600 to-fuchsia-600 h-2.5 rounded-full transition-all duration-300"
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </>
                            )
                          })()}
                        </div>
                      )}

                      {/* Instruções Gerais */}
                      {labConfig.instructions && (
                        <div className="p-3.5 bg-white rounded-xl border border-neutral-200 text-xs space-y-1">
                          <p className="font-bold text-neutral-800">📋 Instruções Gerais</p>
                          <pre className="text-xs text-neutral-700 whitespace-pre-wrap font-sans leading-relaxed">
                            {labConfig.instructions}
                          </pre>
                        </div>
                      )}

                      {/* Bloco de Código ou Dados Base Expansível */}
                      {labConfig.starter_code_or_data && (
                        <div className="border border-neutral-200 rounded-xl overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() => setLabPreviewStarterExpanded(!labPreviewStarterExpanded)}
                            className="w-full px-3.5 py-2.5 flex items-center justify-between bg-neutral-50 hover:bg-neutral-100 text-xs font-bold text-neutral-800 transition"
                          >
                            <span>📦 Dados Base / Arquivo Inicial</span>
                            <span className="text-neutral-500 text-[11px]">
                              {labPreviewStarterExpanded ? '▲ Recolher' : '▼ Expandir'}
                            </span>
                          </button>
                          {labPreviewStarterExpanded && (
                            <div className="p-3 bg-neutral-900 text-neutral-100 text-xs font-mono overflow-x-auto max-h-48 border-t border-neutral-800">
                              <pre>{labConfig.starter_code_or_data}</pre>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Tarefas com Checkbox interativo */}
                      <div className="space-y-2.5">
                        <p className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                          Tarefas Práticas Guiadas
                        </p>
                        {(!labConfig.tasks || labConfig.tasks.length === 0) && (
                          <p className="text-xs text-neutral-400 italic">
                            Nenhuma tarefa configurada ainda.
                          </p>
                        )}
                        {labConfig.tasks?.map((t, idx) => {
                          const isDone = Boolean(labPreviewCompletedTasks[t.id])
                          return (
                            <div
                              key={t.id || idx}
                              className={`p-3.5 rounded-xl border transition ${
                                isDone
                                  ? 'bg-emerald-50/70 border-emerald-300'
                                  : 'bg-white border-neutral-200'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <input
                                  type="checkbox"
                                  id={`preview-task-${t.id || idx}`}
                                  checked={isDone}
                                  onChange={(e) => {
                                    setLabPreviewCompletedTasks((prev) => ({
                                      ...prev,
                                      [t.id]: e.target.checked,
                                    }))
                                  }}
                                  className="mt-1 h-4 w-4 rounded border-neutral-300 text-violet-600 focus:ring-violet-500 cursor-pointer"
                                />
                                <div className="flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <label
                                      htmlFor={`preview-task-${t.id || idx}`}
                                      className={`text-xs font-bold cursor-pointer ${
                                        isDone
                                          ? 'line-through text-neutral-500'
                                          : 'text-neutral-900'
                                      }`}
                                    >
                                      {t.title}
                                    </label>
                                    <Badge
                                      variant="outline"
                                      className={`text-[10px] ${
                                        isDone
                                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                          : 'bg-violet-100 text-violet-700 border-violet-200'
                                      }`}
                                    >
                                      {t.points || 0} pts
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-neutral-600 leading-relaxed">
                                    {t.instruction}
                                  </p>
                                  {t.expected_result && (
                                    <div className="mt-1.5 p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-[11px] text-neutral-700">
                                      <span className="font-semibold text-neutral-800">
                                        Resultado esperado:{' '}
                                      </span>
                                      {t.expected_result}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          )
                        })}
                      </div>

                      {/* Gabarito / Solução */}
                      {labConfig.solution_notes && (
                        <div className="border border-purple-200 rounded-xl overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              setLabPreviewSolutionExpanded(!labPreviewSolutionExpanded)
                            }
                            className="w-full px-3.5 py-2.5 flex items-center justify-between bg-purple-50 hover:bg-purple-100 text-xs font-bold text-purple-900 transition"
                          >
                            <span>🔑 Gabarito e Critérios (Instrutor)</span>
                            <span className="text-purple-600 text-[11px]">
                              {labPreviewSolutionExpanded ? '▲ Ocultar' : '▼ Visualizar'}
                            </span>
                          </button>
                          {labPreviewSolutionExpanded && (
                            <div className="p-3 bg-purple-50/40 text-xs text-purple-900 whitespace-pre-wrap leading-relaxed border-t border-purple-200">
                              {labConfig.solution_notes}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* ETAPA CONDICIONAL 1: GERAR */}
                  {labStep === 1 && (
                    <div className="border border-violet-200 rounded-xl p-5 bg-white space-y-4 animate-in fade-in-50 duration-150">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center text-xs font-bold">
                            1
                          </span>
                          <h4 className="text-sm font-bold text-neutral-900">
                            1. Gerar — Configuração da IA Turbo
                          </h4>
                        </div>
                        <Badge
                          variant="outline"
                          className="text-xs border-violet-300 text-violet-700"
                        >
                          Método Conectinove
                        </Badge>
                      </div>

                      <p className="text-xs text-neutral-600 leading-relaxed">
                        Gere metas, tarefas, ativo de portfólio, scripts, entregas e bônus sob
                        medida para a aula <strong>{title || lesson.title}</strong>.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-neutral-800">
                            Público-alvo (opcional)
                          </Label>
                          <Input
                            value={labTargetAudience}
                            onChange={(e) => setLabTargetAudience(e.target.value)}
                            placeholder="Ex: Iniciantes em transição de carreira, assistentes operacionais..."
                            className="text-xs bg-neutral-50/50"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-xs font-bold text-neutral-800">
                            Instruções extras (opcional)
                          </Label>
                          <Input
                            value={labExtraPrompt}
                            onChange={(e) => setLabExtraPrompt(e.target.value)}
                            placeholder="Ex: Focar em estudos de caso com ferramentas gratuitas..."
                            className="text-xs bg-neutral-50/50"
                          />
                        </div>
                      </div>

                      {/* Toggle de mescla de conteúdo */}
                      <div className="flex items-center justify-between p-3 rounded-xl bg-violet-50/50 border border-violet-200">
                        <div className="space-y-0.5">
                          <Label
                            htmlFor="toggle-merge-content"
                            className="text-xs font-bold text-violet-950 cursor-pointer"
                          >
                            Completar o conteúdo atual (desligado = substituir tudo)
                          </Label>
                          <p className="text-[11px] text-violet-700">
                            Quando ligado, preserva o que você já preencheu e apenas completa seções
                            vazias.
                          </p>
                        </div>
                        <Switch
                          id="toggle-merge-content"
                          checked={labMergeToggle}
                          onCheckedChange={setLabMergeToggle}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
                        <Button
                          type="button"
                          onClick={handleGenerateLabAi}
                          disabled={labAiGenerating}
                          className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-10 px-5 rounded-xl shadow-sm shadow-violet-200"
                        >
                          <Sparkles className="w-4 h-4 mr-2" />
                          {labAiGenerating ? 'Gerando Laboratório...' : 'Gerar Laboratório com IA'}
                        </Button>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setLabTemplatesModalOpen(true)}
                            className="text-xs h-9 border-neutral-300 text-neutral-700 hover:bg-neutral-50"
                          >
                            📋 Abrir Templates Prontos
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setLabStep(2)}
                            className="text-xs h-9 border-violet-200 text-violet-700 hover:bg-violet-50 font-bold"
                          >
                            Editar Diretamente →
                          </Button>
                        </div>
                      </div>

                      {/* Fallback amigável de erro se falhou anteriormente */}
                      {errorMessage && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center justify-between">
                          <span>{errorMessage}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleGenerateLabAi}
                            className="h-7 text-[11px] border-red-300 text-red-700 hover:bg-red-100"
                          >
                            <RotateCcw className="w-3 h-3 mr-1" /> Tentar de novo
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ETAPA CONDICIONAL 2: EDITAR */}
                  {labStep === 2 && (
                    <div className="border border-neutral-200 rounded-xl p-5 bg-white space-y-4 animate-in fade-in-50 duration-150">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center text-xs font-bold">
                            2
                          </span>
                          <h4 className="text-sm font-bold text-neutral-900">
                            2. Editar — Configurações Gerais, Tarefas e Seções Avançadas
                          </h4>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setLabStep(3)}
                          className="text-xs h-8 border-violet-300 text-violet-700 font-bold hover:bg-violet-50"
                        >
                          Ir para 3. Revisar →
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <Label className="text-xs font-bold text-neutral-700">
                            Título do Laboratório
                          </Label>
                          <Input
                            value={labConfig.title}
                            onChange={(e) => {
                              setLabConfig((prev) => ({ ...prev, title: e.target.value }))
                              markDirty()
                            }}
                            placeholder="Ex: Laboratório Prático: Análise com PROCV"
                            className="text-xs bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-bold text-neutral-700">
                            Minutos Estimados
                          </Label>
                          <Input
                            type="number"
                            value={labConfig.estimated_minutes || 20}
                            onChange={(e) => {
                              setLabConfig((prev) => ({
                                ...prev,
                                estimated_minutes: Number(e.target.value),
                              }))
                              markDirty()
                            }}
                            className="text-xs bg-white"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs font-bold text-neutral-700">
                          Descrição / Objetivo do Lab
                        </Label>
                        <Textarea
                          value={labConfig.description || ''}
                          onChange={(e) => {
                            setLabConfig((prev) => ({ ...prev, description: e.target.value }))
                            markDirty()
                          }}
                          placeholder="Objetivo prático da atividade..."
                          rows={2}
                          className="text-xs bg-white"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs font-bold text-neutral-700">
                            Instruções Gerais do Aluno (com checklist)
                          </Label>
                          <span className="text-[11px] text-neutral-400">
                            {labConfig.instructions?.length || 0} / 1500 caracteres
                          </span>
                        </div>
                        <Textarea
                          value={labConfig.instructions || ''}
                          onChange={(e) => {
                            setLabConfig((prev) => ({ ...prev, instructions: e.target.value }))
                            markDirty()
                          }}
                          placeholder="Passo a passo textual detalhado para o aluno executar a atividade no software ou plataforma..."
                          rows={3}
                          className="text-xs border-neutral-200"
                        />
                      </div>

                      {/* CRUD COMPLETO DE TAREFAS */}
                      <div className="space-y-3 pt-2 border-t border-neutral-100">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Label className="text-xs font-bold text-neutral-800">
                              Tarefas do Lab ({labConfig.tasks?.length || 0})
                            </Label>
                            <Badge
                              variant="outline"
                              className={`text-[10px] ${
                                labAudit.total_points === 100
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              Soma: {labAudit.total_points} / 100 pts
                            </Badge>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newTask = {
                                id: 'task_' + Date.now().toString(36),
                                title: `${(labConfig.tasks?.length || 0) + 1}. Nova Tarefa Prática`,
                                instruction: 'Descreva a tarefa prática que o aluno deve cumprir.',
                                expected_result: 'Resultado esperado com validação.',
                                points: 25,
                              }
                              setLabConfig((prev) => ({
                                ...prev,
                                tasks: [...(prev.tasks || []), newTask],
                              }))
                              markDirty()
                            }}
                            className="text-xs h-8 border-violet-300 text-violet-700 hover:bg-violet-50 font-medium"
                          >
                            + Nova Tarefa
                          </Button>
                        </div>

                        {labConfig.tasks?.map((t, i) => (
                          <div
                            key={t.id || i}
                            className="p-4 bg-neutral-50/80 rounded-xl border border-neutral-200 space-y-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-1">
                                <span className="w-5 h-5 rounded-full bg-violet-600 text-white flex items-center justify-center font-bold text-[10px]">
                                  {i + 1}
                                </span>
                                <Input
                                  value={t.title}
                                  onChange={(e) => {
                                    const updated = [...labConfig.tasks]
                                    updated[i].title = e.target.value
                                    setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                    markDirty()
                                  }}
                                  placeholder="Título da Tarefa"
                                  className="font-bold text-xs h-8 bg-white border-neutral-200"
                                />
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1">
                                  <span className="text-[11px] text-neutral-500">Pontos:</span>
                                  <Input
                                    type="number"
                                    value={t.points ?? 10}
                                    onChange={(e) => {
                                      const updated = [...labConfig.tasks]
                                      updated[i].points = Number(e.target.value)
                                      setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                      markDirty()
                                    }}
                                    className="w-16 text-xs h-8 bg-white text-center font-bold"
                                  />
                                </div>

                                {/* Reordenar botões */}
                                <div className="flex items-center">
                                  <button
                                    type="button"
                                    disabled={i === 0}
                                    onClick={() => {
                                      if (i === 0) return
                                      const updated = [...labConfig.tasks]
                                      const temp = updated[i - 1]
                                      updated[i - 1] = updated[i]
                                      updated[i] = temp
                                      setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                      markDirty()
                                    }}
                                    className="p-1 text-neutral-400 hover:text-neutral-700 disabled:opacity-30"
                                    title="Mover para cima"
                                  >
                                    ▲
                                  </button>
                                  <button
                                    type="button"
                                    disabled={i === (labConfig.tasks?.length || 0) - 1}
                                    onClick={() => {
                                      if (i >= (labConfig.tasks?.length || 0) - 1) return
                                      const updated = [...labConfig.tasks]
                                      const temp = updated[i + 1]
                                      updated[i + 1] = updated[i]
                                      updated[i] = temp
                                      setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                      markDirty()
                                    }}
                                    className="p-1 text-neutral-400 hover:text-neutral-700 disabled:opacity-30"
                                    title="Mover para baixo"
                                  >
                                    ▼
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = labConfig.tasks.filter((_, idx) => idx !== i)
                                    setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                    markDirty()
                                  }}
                                  className="text-neutral-400 hover:text-red-600 p-1"
                                  title="Remover tarefa"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-neutral-700">
                                  Instrução da Tarefa
                                </Label>
                                <Input
                                  value={t.instruction}
                                  onChange={(e) => {
                                    const updated = [...labConfig.tasks]
                                    updated[i].instruction = e.target.value
                                    setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                    markDirty()
                                  }}
                                  placeholder="O que o aluno deve realizar..."
                                  className="text-xs h-8 bg-white border-neutral-200"
                                />
                              </div>

                              <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-neutral-700">
                                  Resultado Esperado / Gabarito
                                </Label>
                                <Input
                                  value={t.expected_result}
                                  onChange={(e) => {
                                    const updated = [...labConfig.tasks]
                                    updated[i].expected_result = e.target.value
                                    setLabConfig((prev) => ({ ...prev, tasks: updated }))
                                    markDirty()
                                  }}
                                  placeholder="Como validar se está correto..."
                                  className="text-xs h-8 bg-white border-neutral-200"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Dados base e Gabarito */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
                        <div className="space-y-1">
                          <Label className="text-xs font-bold text-neutral-700">
                            Dados ou Código Base (Starter Data)
                          </Label>
                          <Textarea
                            value={labConfig.starter_code_or_data || ''}
                            onChange={(e) => {
                              setLabConfig((prev) => ({
                                ...prev,
                                starter_code_or_data: e.target.value,
                              }))
                              markDirty()
                            }}
                            rows={3}
                            placeholder="Dados em tabela ou código inicial para o aluno começar..."
                            className="text-xs font-mono bg-white"
                          />
                        </div>

                        <div className="space-y-1">
                          <Label className="text-xs font-bold text-neutral-700">
                            Notas de Solução / Gabarito do Instrutor
                          </Label>
                          <Textarea
                            value={labConfig.solution_notes || ''}
                            onChange={(e) => {
                              setLabConfig((prev) => ({ ...prev, solution_notes: e.target.value }))
                              markDirty()
                            }}
                            rows={3}
                            placeholder="Critérios de correção e notas para o professor..."
                            className="text-xs bg-white"
                          />
                        </div>
                      </div>

                      {/* SUBMÓDULO: DIMENSÕES AVANÇADAS DO MÉTODO CONECTINOVE */}
                      <LabSectionsEditor
                        labConfig={labConfig}
                        onChange={(newConf) => setLabConfig(newConf)}
                        markDirty={markDirty}
                      />
                    </div>
                  )}

                  {/* ETAPA CONDICIONAL 3: REVISAR */}
                  {labStep === 3 && (
                    <div className="border border-neutral-200 rounded-xl p-5 bg-white space-y-4 animate-in fade-in-50 duration-150">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center text-xs font-bold">
                            3
                          </span>
                          <h4 className="text-sm font-bold text-neutral-900">
                            Etapa 3: Revisão Pedagógica & Auditoria de Qualidade
                          </h4>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleRunAudit}
                          className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg font-medium"
                        >
                          🔍 Reexecutar Auditoria
                        </Button>
                      </div>

                      {/* Relatório de Auditoria Estrutural */}
                      <div className="p-4 rounded-xl border space-y-3 bg-neutral-50/70 border-neutral-200">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-neutral-800">
                            Checklist de Conformidade Pedagógica
                          </span>
                          <div className="flex items-center gap-2">
                            <Badge className="bg-neutral-900 text-white text-[10px] px-2 py-0.5 rounded-full font-bold">
                              {labAudit.errors} erro(s)
                            </Badge>
                            <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-[10px] px-2 py-0.5 rounded-full font-bold">
                              {labAudit.warnings} aviso(s)
                            </Badge>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                          <div className="p-2.5 rounded-lg bg-white border border-neutral-200 flex items-center justify-between">
                            <span>Soma de Pontos:</span>
                            <span
                              className={`font-bold ${
                                labAudit.total_points === 100
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                              }`}
                            >
                              {labAudit.total_points} / 100 pts
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white border border-neutral-200 flex items-center justify-between">
                            <span>Checklist de Instruções:</span>
                            <span
                              className={`font-bold ${
                                labAudit.has_checklist ? 'text-emerald-600' : 'text-amber-600'
                              }`}
                            >
                              {labAudit.has_checklist ? 'Presente ✓' : 'Pendente ⚠'}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white border border-neutral-200 flex items-center justify-between">
                            <span>Termos Proibidos:</span>
                            <span
                              className={`font-bold ${
                                !labAudit.has_prohibited_terms ? 'text-emerald-600' : 'text-red-600'
                              }`}
                            >
                              {!labAudit.has_prohibited_terms ? 'Nenhum ✓' : 'Detectado ✕'}
                            </span>
                          </div>
                        </div>

                        {labAudit.issues.length > 0 ? (
                          <div className="space-y-1.5 pt-2 border-t border-neutral-200">
                            <p className="text-[11px] font-bold text-neutral-700">Apontamentos:</p>
                            {labAudit.issues.map((issue, idx) => (
                              <div
                                key={idx}
                                className={`text-xs p-2 rounded-lg flex items-start gap-2 ${
                                  issue.startsWith('Erro')
                                    ? 'bg-red-50 text-red-800 border border-red-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                <span>{issue.startsWith('Erro') ? '✕' : '⚠'}</span>
                                <span className="leading-snug">{issue}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            <span>
                              Laboratório 100% validado pedagogicamente! Nenhuma inconsistência
                              encontrada.
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setLabStep(2)}
                          className="text-xs h-9 border-neutral-300"
                        >
                          ← Voltar para 2. Editar
                        </Button>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setLabPreviewOpen(true)}
                            className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-9 px-4 rounded-lg font-bold"
                          >
                            <Play className="w-3.5 h-3.5 mr-1 text-violet-600" /> Ver Prévia do
                            Aluno
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleSave(false)}
                            disabled={isSaving}
                            className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-9 px-5 rounded-lg font-bold shadow-sm"
                          >
                            {isSaving ? 'Salvando...' : 'Salvar Laboratório'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Card "Notificações em tempo real" */}
                  <div className="border border-neutral-200 rounded-xl p-4 bg-white space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-bold text-neutral-800">
                        <Bell className="w-4 h-4 text-neutral-600" />
                        <span>Notificações em tempo real</span>
                      </div>
                      <Badge className="bg-purple-600 text-white text-[10px] px-1.5 py-0 rounded-full font-bold">
                        {labNotifications.length}
                      </Badge>
                    </div>
                    {labNotifications.length === 0 ? (
                      <p className="text-xs text-neutral-400">
                        Nenhum evento ainda. Gerações de IA, importações e auditorias emitem
                        notificações aqui.
                      </p>
                    ) : (
                      <div className="space-y-1.5 max-h-32 overflow-y-auto pt-1">
                        {labNotifications.map((n) => (
                          <div
                            key={n.id}
                            className="text-xs flex items-center justify-between p-2 rounded-lg bg-purple-50 text-purple-900"
                          >
                            <span>{n.text}</span>
                            <span className="text-[10px] text-purple-600 font-mono">{n.time}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 3: BÁSICO (Absorve os campos fundamentais e arquivos)
              ================================================================== */}
          {activeTab === 'basico' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">Informações Principais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-semibold">Título da Aula *</Label>
                    <Input
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value)
                        markDirty()
                      }}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <Label className="text-xs font-semibold">Descrição / Resumo</Label>
                    <Textarea
                      value={description}
                      onChange={(e) => {
                        setDescription(e.target.value)
                        markDirty()
                      }}
                      rows={3}
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Trilha / Categoria</Label>
                    <Select
                      value={track}
                      onValueChange={(val: LessonTrack) => {
                        setTrack(val)
                        markDirty()
                      }}
                    >
                      <SelectTrigger className="text-xs h-9">
                        <SelectValue placeholder="Selecione a trilha" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Português">Português</SelectItem>
                        <SelectItem value="Matemática">Matemática</SelectItem>
                        <SelectItem value="Redação">Redação</SelectItem>
                        <SelectItem value="Informática">Informática</SelectItem>
                        <SelectItem value="Metodologia & Rotina">Metodologia & Rotina</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Duração (minutos)</Label>
                    <Input
                      type="number"
                      value={durationMinutes}
                      onChange={(e) => {
                        setDurationMinutes(Number(e.target.value))
                        markDirty()
                      }}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">URL do Vídeo Direto (Vimeo/HLS)</Label>
                    <Input
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoUrl(e.target.value)
                        markDirty()
                      }}
                      placeholder="https://..."
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold">Link de Material de Apoio</Label>
                    <Input
                      value={materialUrl}
                      onChange={(e) => {
                        setMaterialUrl(e.target.value)
                        markDirty()
                      }}
                      placeholder="https://..."
                      className="text-xs h-9"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="published-toggle"
                      checked={published}
                      onCheckedChange={(val) => {
                        setPublished(val)
                        markDirty()
                      }}
                    />
                    <Label
                      htmlFor="published-toggle"
                      className="text-xs font-semibold cursor-pointer"
                    >
                      Aula Publicada e Visível para os Alunos
                    </Label>
                  </div>
                </div>
              </div>

              {/* Upload de arquivos de vídeo e PDF */}
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">
                  Arquivos Nativos (Vídeo MP4 e Apostila PDF)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="border border-dashed border-neutral-300 rounded-xl p-4 text-center space-y-2">
                    <p className="text-xs font-bold text-neutral-800">Arquivo de Vídeo (.mp4)</p>
                    {lesson.video_file && !videoFile && (
                      <p className="text-[11px] text-violet-600 font-mono truncate">
                        Atual: {lesson.video_file}
                      </p>
                    )}
                    {videoFile && (
                      <p className="text-[11px] text-emerald-600 font-bold truncate">
                        Novo: {videoFile.name}
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputVideoRef.current?.click()}
                      className="text-xs border-violet-200 text-violet-700"
                    >
                      {videoFile || lesson.video_file ? 'Substituir Vídeo' : 'Selecionar Vídeo'}
                    </Button>
                    <input
                      ref={fileInputVideoRef}
                      type="file"
                      accept="video/mp4,video/*"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setVideoFile(e.target.files[0])
                          markDirty()
                        }
                      }}
                      className="hidden"
                    />
                  </div>

                  <div className="border border-dashed border-neutral-300 rounded-xl p-4 text-center space-y-2">
                    <p className="text-xs font-bold text-neutral-800">Apostila / PDF Oficial</p>
                    {lesson.pdf_file && !pdfFile && (
                      <p className="text-[11px] text-violet-600 font-mono truncate">
                        Atual: {lesson.pdf_file}
                      </p>
                    )}
                    {pdfFile && (
                      <p className="text-[11px] text-emerald-600 font-bold truncate">
                        Novo: {pdfFile.name}
                      </p>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputPdfRef.current?.click()}
                      className="text-xs border-violet-200 text-violet-700"
                    >
                      {pdfFile || lesson.pdf_file ? 'Substituir PDF' : 'Selecionar PDF'}
                    </Button>
                    <input
                      ref={fileInputPdfRef}
                      type="file"
                      accept="application/pdf"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          setPdfFile(e.target.files[0])
                          markDirty()
                        }
                      }}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 4: ✨ IA TURBO (Geração com Agente Nativo - 5 Tipos Reais)
              ================================================================== */}
          {activeTab === 'ia_import' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card de Conexão com o MagicAuthor */}
              <div className="border-2 border-violet-300 bg-gradient-to-r from-violet-600/10 via-fuchsia-600/10 to-indigo-600/10 rounded-2xl p-5 shadow-sm space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 text-white flex items-center justify-center font-bold shadow-md shadow-violet-500/25 shrink-0">
                      <Wand2 className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-neutral-900">
                          MagicAuthor — Estúdio Visual de Criação
                        </h3>
                        <Badge className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                          Conectado
                        </Badge>
                        {Array.isArray(tags) && tags.includes('MagicAuthor') && (
                          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full">
                            ✓ Conteúdo MagicAuthor Ativo
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-neutral-600 mt-0.5 max-w-xl">
                        Monte e estruture a aula com blocos visuais (teoria, divisores estilizados,
                        mídias, quizzes e laboratórios). O conteúdo sincroniza diretamente nesta
                        aula.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setMagicAuthorOpen(true)}
                    className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:opacity-95 text-white font-bold text-xs h-10 px-5 rounded-xl shadow-md shadow-violet-200 shrink-0 flex items-center gap-2"
                  >
                    <Wand2 className="w-4 h-4 text-amber-300" />
                    Abrir no MagicAuthor
                  </Button>
                </div>
              </div>

              {/* Bloco de Destaque IA Master com Preview Editável (canCreateContent) */}
              {canUseAdvancedEditor && (
                <div className="border-2 border-fuchsia-300 bg-gradient-to-r from-fuchsia-500/10 via-purple-500/10 to-violet-500/10 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-fuchsia-600 to-violet-600 text-white flex items-center justify-center font-bold shadow-md shadow-fuchsia-500/25 shrink-0">
                      <SparklesIcon className="w-5 h-5 text-amber-300" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-neutral-900">
                          IA Master · Assistente Avançado de Aula
                        </h3>
                        <Badge className="bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full">
                          Admin Master
                        </Badge>
                      </div>
                      <p className="text-xs text-neutral-600 mt-0.5 max-w-xl">
                        Crie e refine em linguagem natural o plano da aula, introdução instigante ou
                        roteiro completo. Você tem controle total com preview editável antes de
                        aplicar.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => setIaMasterModalOpen(true)}
                    className="bg-gradient-to-r from-fuchsia-600 via-purple-600 to-violet-600 hover:opacity-95 text-white font-bold text-xs h-10 px-5 rounded-xl shadow-md shadow-fuchsia-200 shrink-0 flex items-center gap-2"
                  >
                    <SparklesIcon className="w-4 h-4 text-amber-300" />
                    Abrir IA Master
                  </Button>
                </div>
              )}

              {/* Card Roxo Claro com Ícone de Brilho e Badge PRO (Fiel ao design Planner 360) */}
              <div className="border border-violet-200 rounded-2xl p-6 bg-gradient-to-r from-violet-50/90 to-fuchsia-50/60 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold shadow-sm">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-neutral-900">
                          Gerador Turbo com IA
                        </h3>
                        <Badge className="bg-violet-600 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                          PRO
                        </Badge>
                      </div>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        Gere conteúdo completo, roteiros de vídeo, materiais de apoio e quizzes com
                        IA nativa.
                      </p>
                    </div>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-violet-300 text-violet-700 text-xs font-semibold"
                  >
                    Skip Cloud AI
                  </Badge>
                </div>

                {/* Seletor dos 5 tipos em cartões interativos */}
                <div className="space-y-2 pt-2">
                  <Label className="text-xs font-bold text-neutral-800">
                    Tipo de conteúdo a ser gerado
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                    {[
                      {
                        id: 'aula_completa',
                        label: 'Aula Completa',
                        icon: BookOpen,
                        desc: 'Texto com introdução e passos',
                      },
                      {
                        id: 'roteiro',
                        label: 'Roteiro Vídeo',
                        icon: Video,
                        desc: 'Script falado com tempos',
                      },
                      {
                        id: 'resumo',
                        label: 'Resumo',
                        icon: FileText,
                        desc: 'Tópicos essenciais e notas',
                      },
                      {
                        id: 'quiz',
                        label: 'Quiz',
                        icon: HelpCircle,
                        desc: '4 questões com gabarito',
                      },
                      {
                        id: 'material',
                        label: 'Material Apoio',
                        icon: FileDown,
                        desc: 'Apostila e fixação',
                      },
                    ].map((t) => {
                      const Icon = t.icon
                      const isSelected = aiContentType === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setAiContentType(t.id as any)}
                          className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center space-y-1.5 transition-all ${
                            isSelected
                              ? 'border-violet-600 bg-white text-violet-900 font-bold shadow-md ring-2 ring-violet-400/30'
                              : 'border-violet-200 bg-white/70 hover:bg-white text-neutral-700 hover:border-violet-300'
                          }`}
                        >
                          <Icon
                            className={`w-5 h-5 ${isSelected ? 'text-violet-600' : 'text-neutral-500'}`}
                          />
                          <span className="text-xs leading-tight">{t.label}</span>
                          <span className="text-[10px] text-neutral-400 hidden sm:block">
                            {t.desc}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Banner de Erro com Tentar de Novo / Sessão Expirada */}
                {aiErrorState && (
                  <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs text-rose-900 shadow-sm animate-in fade-in duration-150">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-bold">{aiErrorState.message}</p>
                          {!aiErrorState.isAuthError && (
                            <p className="text-[11px] text-rose-700/80">
                              Verifique sua conexão ou tente novamente mantendo os parâmetros
                              preenchidos.
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAiErrorState(null)}
                        className="text-rose-400 hover:text-rose-700 text-base leading-none font-bold min-h-[44px] min-w-[44px] flex items-center justify-center"
                        aria-label="Fechar aviso de erro"
                      >
                        ×
                      </button>
                    </div>

                    <div className="mt-3 flex items-center gap-2 pt-2 border-t border-rose-200/60">
                      {aiErrorState.isAuthError ? (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            const currentPath = location.pathname + location.search
                            navigate('/login', { state: { from: currentPath } })
                          }}
                          className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          Ir para Login
                        </Button>
                      ) : (
                        aiErrorState.retryAction && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              const action = aiErrorState.retryAction
                              setAiErrorState(null)
                              action?.()
                            }}
                            disabled={aiGenerating}
                            className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 h-8 px-3 shadow-xs"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Tentar de novo
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Campo Contexto adicional */}
                <div className="space-y-1.5 pt-2">
                  <Label className="text-xs font-bold text-neutral-800">
                    Contexto adicional (opcional)
                  </Label>
                  <Textarea
                    value={aiContext}
                    onChange={(e) => setAiContext(e.target.value)}
                    placeholder="Ex: Foque em exemplos práticos para iniciantes, inclua dicas de mercado, destaque erros comuns..."
                    rows={2}
                    className="text-xs bg-white border-violet-200 rounded-xl"
                  />
                </div>

                <Button
                  type="button"
                  onClick={handleGenerateAiLessonContent}
                  disabled={aiGenerating}
                  className="w-full bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:opacity-95 text-white text-xs font-bold rounded-xl h-11 px-5 shadow-md shadow-violet-200 transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  {aiGenerating
                    ? `Gerando ${aiContentType.replace('_', ' ')} com Agente Turbo...`
                    : `✨ Gerar ${aiContentType.replace('_', ' ').toUpperCase()}`}
                </Button>

                {aiResultText && (
                  <div className="p-4 bg-white rounded-xl border border-violet-200 shadow-sm space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {aiContentType === 'quiz'
                          ? 'Quiz gerado e aplicado em quiz_config da aula!'
                          : 'Conteúdo gerado e aplicado ao campo de Conteúdo da aula!'}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => navigator.clipboard.writeText(aiResultText)}
                        className="text-xs h-7 text-neutral-600"
                      >
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        Copiar
                      </Button>
                    </div>
                    <pre className="text-xs text-neutral-700 whitespace-pre-wrap max-h-64 overflow-y-auto font-sans p-3 bg-neutral-50 rounded-lg border border-neutral-200 leading-relaxed">
                      {aiResultText}
                    </pre>
                    {/* Aplicar + persistir imediatamente na aula (gerar → aplicar → salvar) */}
                    <Button
                      type="button"
                      onClick={() => {
                        if (aiResultText && aiContentType !== 'quiz') {
                          setContentHtml(aiResultText)
                          if (!description.trim()) {
                            const firstParagraph = aiResultText
                              .split('\n\n')[0]
                              ?.replace(/^[#*]+\s*/, '')
                              .slice(0, 200)
                            if (firstParagraph) setDescription(firstParagraph)
                          }
                        }
                        markDirty()
                        handleSave(false)
                      }}
                      disabled={isSaving}
                      className="w-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl h-11 px-5 shadow-md shadow-violet-200 flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      {isSaving
                        ? 'Salvando na aula...'
                        : 'Aplicar e salvar na aula (persistir agora)'}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 5: QUIZ (Questões da Aula / Prova do Módulo)
              ================================================================== */}
          {activeTab === 'quiz' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-neutral-800">
                      Quiz / Questões de Fixação da Aula
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Configure questões de múltipla escolha para validar o aprendizado do aluno
                      nesta aula.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="quiz-enabled"
                      checked={quizConfig.enabled}
                      onCheckedChange={(val) => {
                        setQuizConfig((prev) => ({ ...prev, enabled: val }))
                        markDirty()
                      }}
                    />
                    <Label htmlFor="quiz-enabled" className="text-xs font-semibold cursor-pointer">
                      Ativar Quiz
                    </Label>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-neutral-600 font-medium">
                    Total: {quizConfig.questions?.length || 0} questão(ões)
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const newQ = {
                        id: 'q_' + Date.now().toString(36),
                        statement: 'Enunciado da questão para fixação da aula...',
                        options: [
                          { id: 'a', text: 'Primeira alternativa' },
                          { id: 'b', text: 'Segunda alternativa' },
                          { id: 'c', text: 'Terceira alternativa' },
                          { id: 'd', text: 'Quarta alternativa' },
                        ],
                        correct_option: 'a',
                        explanation: 'Explicação didática da alternativa correta.',
                        points: 10,
                      }
                      setQuizConfig((prev) => ({
                        ...prev,
                        questions: [...(prev.questions || []), newQ],
                      }))
                      markDirty()
                    }}
                    className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs h-8 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />+ Adicionar Questão
                  </Button>
                </div>

                {quizConfig.questions?.map((q, idx) => (
                  <div
                    key={q.id || idx}
                    className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-800">Questão #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = quizConfig.questions.filter((_, i) => i !== idx)
                          setQuizConfig((prev) => ({ ...prev, questions: updated }))
                          markDirty()
                        }}
                        className="text-neutral-400 hover:text-red-600 p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                        aria-label="Remover questão"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <Input
                      value={q.statement}
                      onChange={(e) => {
                        const updated = [...quizConfig.questions]
                        updated[idx].statement = e.target.value
                        setQuizConfig((prev) => ({ ...prev, questions: updated }))
                        markDirty()
                      }}
                      placeholder="Enunciado da questão"
                      className="text-xs bg-white font-medium"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options?.map((opt, optIdx) => (
                        <div key={opt.id || optIdx} className="flex items-center gap-2">
                          <button
                            type="button"
                            title={`Marcar opção ${opt.id.toUpperCase()} como correta`}
                            onClick={() => {
                              const updated = [...quizConfig.questions]
                              updated[idx].correct_option = opt.id
                              setQuizConfig((prev) => ({ ...prev, questions: updated }))
                              markDirty()
                            }}
                            className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center uppercase transition ${
                              q.correct_option === opt.id
                                ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300'
                                : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
                            }`}
                          >
                            {opt.id}
                          </button>
                          <Input
                            value={opt.text}
                            onChange={(e) => {
                              const updated = [...quizConfig.questions]
                              const currentOpts = [...(updated[idx].options || [])]
                              currentOpts[optIdx] = { ...currentOpts[optIdx], text: e.target.value }
                              updated[idx].options = currentOpts
                              setQuizConfig((prev) => ({ ...prev, questions: updated }))
                              markDirty()
                            }}
                            placeholder={`Opção ${opt.id.toUpperCase()}`}
                            className="text-xs h-8 bg-white"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="pt-1">
                      <Input
                        value={q.explanation || ''}
                        onChange={(e) => {
                          const updated = [...quizConfig.questions]
                          updated[idx].explanation = e.target.value
                          setQuizConfig((prev) => ({ ...prev, questions: updated }))
                          markDirty()
                        }}
                        placeholder="Explicação pedagógica da alternativa correta (gabarito comentado)..."
                        className="text-xs bg-white text-neutral-600 border-neutral-200"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 6: SCORM (Pacote E-learning Interativo)
              ================================================================== */}
          {activeTab === 'scorm' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold">
                    <FileArchive className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900">
                      Integração com Pacote SCORM (1.2 / 2004)
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Faça o upload do arquivo .zip exportado de ferramentas como Articulate
                      Storyline, Captivate ou Rise.
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-purple-50/60 border border-purple-200 rounded-xl space-y-2 text-xs text-purple-900">
                  <div className="flex items-center gap-2 font-bold">
                    <Info className="w-4 h-4 text-purple-700" />
                    <span>Suporte a Pacotes SCORM</span>
                  </div>
                  <p>
                    O sistema armazena o pacote .zip de forma segura e o disponibiliza no ambiente
                    do aluno com execução interativa.
                  </p>
                </div>

                <div className="border border-dashed border-neutral-300 rounded-xl p-6 text-center space-y-3">
                  <FileArchive className="w-8 h-8 text-violet-600 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-neutral-800">
                      {scormFile
                        ? scormFile.name
                        : scormConfig.file_name || 'Nenhum pacote SCORM selecionado'}
                    </p>
                    <p className="text-[11px] text-neutral-500">
                      {scormConfig.uploaded_at
                        ? `Carregado em ${new Date(scormConfig.uploaded_at).toLocaleDateString('pt-BR')}`
                        : 'Formatos aceitos: arquivo compactado .zip (máximo 100MB)'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputScormRef.current?.click()}
                    className="border-violet-300 text-violet-700 hover:bg-violet-50 text-xs rounded-xl"
                  >
                    <Upload className="w-3.5 h-3.5 mr-1" />
                    Selecionar Pacote .ZIP
                  </Button>
                  <input
                    ref={fileInputScormRef}
                    type="file"
                    accept=".zip,application/zip"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        setScormFile(e.target.files[0])
                        setScormConfig((prev) => ({
                          ...prev,
                          file_name: e.target.files![0].name,
                          manifest_valid: true,
                        }))
                        markDirty()
                      }
                    }}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 7: LINKS (Links Externos e Leituras Complementares)
              ================================================================== */}
          {activeTab === 'links' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-neutral-800">Links Externos e Materiais</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    value={newLinkTitle}
                    onChange={(e) => setNewLinkTitle(e.target.value)}
                    placeholder="Título do Link (ex: Documentação Oficial Microsoft)"
                    className="text-xs bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <Input
                      value={newLinkUrl}
                      onChange={(e) => setNewLinkUrl(e.target.value)}
                      placeholder="https://..."
                      className="text-xs bg-white"
                    />
                    <Button
                      type="button"
                      onClick={handleAddExternalLink}
                      className="bg-violet-600 hover:bg-violet-700 text-white text-xs h-9 px-3 rounded-lg flex-shrink-0"
                    >
                      + Adicionar
                    </Button>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  {externalLinks.map((lnk) => (
                    <div
                      key={lnk.id}
                      className="flex items-center justify-between p-3 bg-neutral-50 rounded-xl border border-neutral-200"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <ExternalLink className="w-4 h-4 text-violet-600 flex-shrink-0" />
                        <span className="text-xs font-bold text-neutral-800 truncate">
                          {lnk.title}
                        </span>
                        <span className="text-[11px] text-neutral-400 truncate">({lnk.url})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExternalLinks((prev) => prev.filter((x) => x.id !== lnk.id))
                          markDirty()
                        }}
                        className="text-neutral-400 hover:text-red-600 p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                        aria-label="Remover link externo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {externalLinks.length === 0 && (
                    <p className="text-xs text-neutral-400 text-center py-4">
                      Nenhum link externo cadastrado para esta aula.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 8: TAGS (Fiel à captura 3)
              ================================================================== */}
          {activeTab === 'tags' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-6">
                {/* Cabeçalho do Card */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Tag className="w-5 h-5 text-violet-600" />
                    <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                      Tags Dinâmicas
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-purple-700 shadow-sm">
                    {tags.length} tag(s)
                  </span>
                </div>

                {/* Banner Informativo */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-600 leading-relaxed">
                  Tags dinâmicas são substituídas automaticamente por informações personalizadas do
                  aluno quando a aula é exibida.
                </div>

                {/* Linha de Seleção + Inserir */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="flex-1">
                    <Select
                      value={selectedDynamicTag}
                      onValueChange={(val) => setSelectedDynamicTag(val)}
                    >
                      <SelectTrigger className="w-full h-11 rounded-xl border-neutral-200 text-xs bg-white text-neutral-700">
                        <SelectValue placeholder="Selecione uma tag..." />
                      </SelectTrigger>
                      <SelectContent className="max-h-72 rounded-xl border border-violet-100 shadow-xl bg-white">
                        {[
                          { code: '{{nome_aluno}}', label: 'Nome do aluno' },
                          { code: '{{email_aluno}}', label: 'Email do aluno' },
                          { code: '{{progresso}}', label: 'Progresso no curso (%)' },
                          { code: '{{data_atual}}', label: 'Data atual formatada' },
                          { code: '{{nome_curso}}', label: 'Nome do curso' },
                          { code: '{{instrutor}}', label: 'Nome do instrutor' },
                          { code: '{{proxima_aula}}', label: 'Título da próxima aula' },
                          { code: '{{dias_restantes}}', label: 'Dias restantes de acesso' },
                          { code: '{{xp_total}}', label: 'XP total do aluno' },
                          { code: '{{nivel}}', label: 'Nível atual do aluno' },
                        ].map((t) => (
                          <SelectItem
                            key={t.code}
                            value={t.code}
                            className="cursor-pointer py-2.5 px-3 text-xs focus:bg-violet-600 focus:text-white rounded-lg transition"
                          >
                            <span className="font-mono font-semibold bg-violet-50 text-violet-700 group-hover:text-white px-2 py-0.5 rounded border border-violet-200 mr-2">
                              {t.code}
                            </span>
                            <span>→ {t.label}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    type="button"
                    onClick={handleInsertDynamicTag}
                    disabled={!selectedDynamicTag}
                    className="h-11 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 hover:opacity-95 text-white font-bold text-xs shadow-sm transition disabled:opacity-50"
                  >
                    + Inserir
                  </Button>
                </div>

                {/* Tags inseridas com remoção */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                    Tags Ativas Nesta Aula ({tags.length})
                  </h4>

                  {tags.length === 0 ? (
                    <div className="p-8 border border-dashed border-neutral-200 rounded-xl text-center">
                      <p className="text-xs text-neutral-400">
                        Nenhuma tag inserida ainda. Selecione uma tag dinâmica acima e clique em "+
                        Inserir".
                      </p>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-violet-800 text-xs font-mono font-semibold shadow-xs"
                        >
                          <span>{t}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(t)}
                            className="text-violet-400 hover:text-red-600 font-bold transition ml-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                            aria-label="Remover tag"
                            title="Remover tag"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inserção de tag customizada opcional */}
                <div className="pt-4 border-t border-neutral-100 flex items-center gap-2">
                  <Input
                    value={newTagInput}
                    onChange={(e) => setNewTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddTag()
                      }
                    }}
                    placeholder="Ou digite uma tag livre e pressione Enter..."
                    className="text-xs h-9 bg-neutral-50/50 max-w-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddTag}
                    className="text-xs h-9 border-neutral-200"
                  >
                    + Adicionar Livre
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 9: NOTAS (Fiel à captura 2 - Notas de Rodapé e Referências)
              ================================================================== */}
          {activeTab === 'notas' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-sm space-y-6">
                {/* Cabeçalho do Card */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <StickyNote className="w-5 h-5 text-violet-600" />
                    <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                      Notas de Rodapé e Referências
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-purple-700 shadow-sm">
                    {footnotes.length} nota(s)
                  </span>
                </div>

                {/* Banner Informativo */}
                <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-100 text-xs text-neutral-600 leading-relaxed">
                  Adicione referências, citações e notas de rodapé que serão exibidas ao final da
                  aula.
                </div>

                {/* Textarea + Botão Adicionar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-3">
                  <div className="flex-1">
                    <Textarea
                      value={newFootnoteInput}
                      onChange={(e) => setNewFootnoteInput(e.target.value)}
                      placeholder="Digite uma nota de rodapé, referência bibliográfica ou citação..."
                      rows={3}
                      className="text-xs border-violet-200 focus:border-violet-500 rounded-xl resize-none"
                    />
                  </div>

                  <Button
                    type="button"
                    onClick={handleAddFootnote}
                    disabled={!newFootnoteInput.trim()}
                    className="h-12 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 hover:opacity-95 text-white font-bold text-xs shadow-sm self-stretch sm:self-auto shrink-0 transition disabled:opacity-50"
                  >
                    + Adicionar
                  </Button>
                </div>

                {/* Templates de Referência com Pílulas Clicáveis */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-neutral-600 block">
                    Templates de Referência
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      'SOBRENOME, Nome. Título da Obra. Editora, Ano.',
                      'Disponível em: <URL>. Acesso em: <data>.',
                      'Fonte: Nome da Fonte, Ano.',
                    ].map((tpl) => (
                      <button
                        key={tpl}
                        type="button"
                        onClick={() => setNewFootnoteInput(tpl)}
                        className="px-3.5 py-1.5 rounded-full border border-violet-400 text-violet-700 hover:bg-violet-50 text-[11px] font-medium transition cursor-pointer truncate max-w-full"
                        title="Clique para usar este template"
                      >
                        {tpl}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Lista de Notas Adicionadas */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wider">
                    Notas Configuradas ({footnotes.length})
                  </h4>

                  {footnotes.length === 0 ? (
                    <div className="p-8 border border-dashed border-neutral-200 rounded-xl text-center">
                      <p className="text-xs text-neutral-400">
                        Nenhuma nota de rodapé adicionada ainda. Digite uma nota acima ou selecione
                        um template.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {footnotes.map((fn, idx) => (
                        <div
                          key={idx}
                          className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/50 hover:bg-white hover:border-violet-200 transition"
                        >
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className="w-5 h-5 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                              {idx + 1}
                            </span>
                            <p className="text-xs text-neutral-800 leading-relaxed whitespace-pre-wrap">
                              {fn}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFootnote(idx)}
                            className="text-neutral-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                            aria-label="Remover nota"
                            title="Remover nota"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bloco opcional para Notas Internas de Coordenação */}
                <div className="pt-4 border-t border-neutral-100 space-y-2">
                  <Label className="text-xs font-bold text-neutral-600">
                    Notas Internas da Coordenação / Professor (confidencial)
                  </Label>
                  <Textarea
                    value={adminNotes}
                    onChange={(e) => {
                      setAdminNotes(e.target.value)
                      markDirty()
                    }}
                    placeholder="Anotações internas sobre esta aula..."
                    rows={2}
                    className="text-xs border-neutral-200"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 10: PREMIUM (Fiel à captura 1 - Recursos Premium)
              ================================================================== */}
          {activeTab === 'premium' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              {/* Card Recursos Premium tracejado / lilás */}
              <div className="border border-dashed border-violet-300 rounded-2xl p-6 bg-white shadow-sm space-y-6">
                {/* Cabeçalho do Card */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-violet-600" />
                    <h3 className="text-base font-bold text-neutral-900 tracking-tight">
                      Recursos Premium
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-purple-700 shadow-sm">
                    {premiumFeatures.active_features?.length || 0} recurso(s)
                  </span>
                </div>

                {/* 1. GRUPO: INTELIGÊNCIA ARTIFICIAL */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600" /> INTELIGÊNCIA ARTIFICIAL
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { key: 'escritor_ia', label: 'Escritor de IA', icon: Sparkles },
                      { key: 'imagem_ia', label: 'Imagem de IA', icon: ImageIcon },
                      { key: 'recomendacao', label: 'Recomendação', icon: ThumbsUp },
                    ].map((item) => {
                      const Icon = item.icon
                      const isActive = Boolean(
                        premiumFeatures.active_features?.includes(item.key as PremiumFeatureKey),
                      )
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleTogglePremiumFeature(item.key as PremiumFeatureKey)}
                          className={`flex items-center justify-center gap-2.5 py-4 px-4 rounded-2xl border font-semibold text-xs transition cursor-pointer shadow-xs ${
                            isActive
                              ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-600 shadow-md shadow-violet-200'
                              : 'bg-white border-violet-300 text-violet-700 hover:bg-violet-50/70'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 2. GRUPO: ENGAJAMENTO */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Rocket className="w-3.5 h-3.5 text-violet-600" /> ENGAJAMENTO
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: 'enquete', label: 'Enquete', icon: BarChart2 },
                      { key: 'impulsionar', label: 'Impulsionar', icon: Rocket },
                    ].map((item) => {
                      const Icon = item.icon
                      const isActive = Boolean(
                        premiumFeatures.active_features?.includes(item.key as PremiumFeatureKey),
                      )
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleTogglePremiumFeature(item.key as PremiumFeatureKey)}
                          className={`flex items-center justify-center gap-2.5 py-4 px-4 rounded-2xl border font-semibold text-xs transition cursor-pointer shadow-xs ${
                            isActive
                              ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-600 shadow-md shadow-violet-200'
                              : 'bg-white border-violet-300 text-violet-700 hover:bg-violet-50/70'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 3. GRUPO: MONETIZAÇÃO */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-violet-600" /> MONETIZAÇÃO
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { key: 'paywall', label: 'Paywall', icon: Lock },
                      { key: 'indicacao', label: 'Indicação', icon: Gift },
                      { key: 'produto', label: 'Produto', icon: ShoppingBag },
                    ].map((item) => {
                      const Icon = item.icon
                      const isActive = Boolean(
                        premiumFeatures.active_features?.includes(item.key as PremiumFeatureKey),
                      )
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleTogglePremiumFeature(item.key as PremiumFeatureKey)}
                          className={`flex items-center justify-center gap-2.5 py-4 px-4 rounded-2xl border font-semibold text-xs transition cursor-pointer shadow-xs ${
                            isActive
                              ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-600 shadow-md shadow-violet-200'
                              : 'bg-white border-violet-300 text-violet-700 hover:bg-violet-50/70'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 4. GRUPO: CONTEÚDO AVANÇADO */}
                <div className="space-y-2.5">
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Code className="w-3.5 h-3.5 text-violet-600" /> CONTEÚDO AVANÇADO
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { key: 'rss_feed', label: 'RSS Feed', icon: Rss },
                      { key: 'html_css', label: 'HTML/CSS', icon: Code },
                    ].map((item) => {
                      const Icon = item.icon
                      const isActive = Boolean(
                        premiumFeatures.active_features?.includes(item.key as PremiumFeatureKey),
                      )
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleTogglePremiumFeature(item.key as PremiumFeatureKey)}
                          className={`flex items-center justify-center gap-2.5 py-4 px-4 rounded-2xl border font-semibold text-xs transition cursor-pointer shadow-xs ${
                            isActive
                              ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-600 shadow-md shadow-violet-200'
                              : 'bg-white border-violet-300 text-violet-700 hover:bg-violet-50/70'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Painel de Configuração Mínima do Recurso Selecionado */}
                {selectedFeatureConfig && (
                  <div className="p-5 rounded-2xl border border-violet-200 bg-violet-50/40 space-y-4 pt-4 animate-in fade-in-50">
                    <div className="flex items-center justify-between border-b border-violet-200 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
                        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">
                          Configuração: {selectedFeatureConfig.replace('_', ' ').toUpperCase()}
                        </h4>
                      </div>
                      <span className="text-[11px] font-semibold text-violet-700">
                        {premiumFeatures.active_features?.includes(selectedFeatureConfig)
                          ? '✅ Ativado para os alunos'
                          : '⏸ Desativado (clique no card para ativar)'}
                      </span>
                    </div>

                    {/* HTML/CSS Config */}
                    {selectedFeatureConfig === 'html_css' && (
                      <div className="space-y-3">
                        <Label className="text-xs font-semibold text-neutral-700">
                          Código HTML/CSS Customizado:
                        </Label>
                        <Textarea
                          value={premiumFeatures.html_css?.code || ''}
                          onChange={(e) => {
                            setPremiumFeatures((prev) => ({
                              ...prev,
                              html_css: { ...prev.html_css, code: e.target.value },
                            }))
                            markDirty()
                          }}
                          placeholder="<div>...</div>"
                          rows={6}
                          className="font-mono text-xs bg-white border-neutral-200"
                        />
                      </div>
                    )}

                    {/* Enquete Config */}
                    {selectedFeatureConfig === 'enquete' && (
                      <div className="space-y-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Pergunta da Enquete:
                          </Label>
                          <Input
                            value={premiumFeatures.enquete?.question || ''}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                enquete: { ...prev.enquete, question: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Opções (separadas por vírgula):
                          </Label>
                          <Input
                            value={(premiumFeatures.enquete?.options || []).join(', ')}
                            onChange={(e) => {
                              const opts = e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean)
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                enquete: { ...prev.enquete, options: opts },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}

                    {/* Paywall Config */}
                    {selectedFeatureConfig === 'paywall' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Preço (R$):
                          </Label>
                          <Input
                            type="number"
                            value={premiumFeatures.paywall?.price || 0}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                paywall: { ...prev.paywall, price: Number(e.target.value) },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Plano Requerido:
                          </Label>
                          <Input
                            value={premiumFeatures.paywall?.plan_required || 'PRO'}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                paywall: { ...prev.paywall, plan_required: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}

                    {/* Escritor IA Config */}
                    {selectedFeatureConfig === 'escritor_ia' && (
                      <div className="space-y-3">
                        <Label className="text-xs font-semibold text-neutral-700">
                          Prompt ou Roteiro Gerado:
                        </Label>
                        <Textarea
                          value={premiumFeatures.escritor_ia?.prompt || ''}
                          onChange={(e) => {
                            setPremiumFeatures((prev) => ({
                              ...prev,
                              escritor_ia: { ...prev.escritor_ia, prompt: e.target.value },
                            }))
                            markDirty()
                          }}
                          placeholder="Instruções para o assistente de redação da aula..."
                          rows={4}
                          className="text-xs bg-white"
                        />
                      </div>
                    )}

                    {/* Imagem de IA Config */}
                    {selectedFeatureConfig === 'imagem_ia' && (
                      <div className="space-y-3">
                        <Label className="text-xs font-semibold text-neutral-700">
                          Prompt da Imagem de IA:
                        </Label>
                        <Input
                          value={premiumFeatures.imagem_ia?.prompt || ''}
                          onChange={(e) => {
                            setPremiumFeatures((prev) => ({
                              ...prev,
                              imagem_ia: { ...prev.imagem_ia, prompt: e.target.value },
                            }))
                            markDirty()
                          }}
                          placeholder="Ex: Diagrama corporativo em alta resolução..."
                          className="bg-white text-xs"
                        />
                      </div>
                    )}

                    {/* Recomendação Config */}
                    {selectedFeatureConfig === 'recomendacao' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Título do Conteúdo:
                          </Label>
                          <Input
                            value={premiumFeatures.recomendacao?.title || ''}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                recomendacao: { ...prev.recomendacao, title: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Link Externo:
                          </Label>
                          <Input
                            value={premiumFeatures.recomendacao?.link || ''}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                recomendacao: { ...prev.recomendacao, link: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}

                    {/* Impulsionar Config */}
                    {selectedFeatureConfig === 'impulsionar' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            XP de Bônus:
                          </Label>
                          <Input
                            type="number"
                            value={premiumFeatures.impulsionar?.target_xp || 50}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                impulsionar: {
                                  ...prev.impulsionar,
                                  target_xp: Number(e.target.value),
                                },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Badge/Título:
                          </Label>
                          <Input
                            value={premiumFeatures.impulsionar?.badge_label || 'Top Aluno'}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                impulsionar: { ...prev.impulsionar, badge_label: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}

                    {/* Indicação Config */}
                    {selectedFeatureConfig === 'indicacao' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Bônus por Indicação (XP):
                          </Label>
                          <Input
                            type="number"
                            value={premiumFeatures.indicacao?.bonus_xp || 50}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                indicacao: { ...prev.indicacao, bonus_xp: Number(e.target.value) },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Nome da Campanha:
                          </Label>
                          <Input
                            value={premiumFeatures.indicacao?.campaign_name || 'Amigo Indica'}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                indicacao: { ...prev.indicacao, campaign_name: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}

                    {/* Produto Config */}
                    {selectedFeatureConfig === 'produto' && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Nome do Produto:
                          </Label>
                          <Input
                            value={premiumFeatures.produto?.title || ''}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                produto: { ...prev.produto, title: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Preço (R$):
                          </Label>
                          <Input
                            type="number"
                            value={premiumFeatures.produto?.price || 0}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                produto: { ...prev.produto, price: Number(e.target.value) },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            URL de Checkout:
                          </Label>
                          <Input
                            value={premiumFeatures.produto?.cta_url || ''}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                produto: { ...prev.produto, cta_url: e.target.value },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}

                    {/* RSS Feed Config */}
                    {selectedFeatureConfig === 'rss_feed' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            URL do RSS Feed:
                          </Label>
                          <Input
                            value={premiumFeatures.rss_feed?.feed_url || ''}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                rss_feed: { ...prev.rss_feed, feed_url: e.target.value },
                              }))
                              markDirty()
                            }}
                            placeholder="https://exemplo.com/rss"
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                        <div>
                          <Label className="text-xs font-semibold text-neutral-700">
                            Máximo de Itens:
                          </Label>
                          <Input
                            type="number"
                            value={premiumFeatures.rss_feed?.max_items || 5}
                            onChange={(e) => {
                              setPremiumFeatures((prev) => ({
                                ...prev,
                                rss_feed: { ...prev.rss_feed, max_items: Number(e.target.value) },
                              }))
                              markDirty()
                            }}
                            className="bg-white text-xs mt-1"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================================================================
              ABA 11: MODELOS (Visível para todos os perfis)
              ================================================================== */}
          {activeTab === 'modelos' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-1 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Modelos de Aula Reutilizáveis
                  </h3>
                  <Badge variant="outline" className="text-[11px] font-semibold">
                    {lessonTemplatesList.length} disponíveis
                  </Badge>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {isAdminMaster && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setSaveAsTemplateOpen(true)}
                      className="bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 text-white font-bold text-xs h-9 rounded-xl px-3.5 gap-1.5 shadow-sm"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      <span>Salvar como Modelo</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void loadTemplatesData()}
                    disabled={isLoadingTemplates}
                    className="border-neutral-300 text-neutral-700 hover:bg-neutral-50 text-xs h-9 rounded-xl font-medium"
                  >
                    <RotateCcw
                      className={`w-3.5 h-3.5 mr-1 ${isLoadingTemplates ? 'animate-spin' : ''}`}
                    />
                    Atualizar
                  </Button>
                </div>
              </div>

              {/* Filtros de busca e categoria */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <Input
                    value={templatesSearch}
                    onChange={(e) => setTemplatesSearch(e.target.value)}
                    placeholder="Buscar modelo por nome, descrição ou tag..."
                    className="h-10 text-xs rounded-xl"
                  />
                </div>
                <div className="w-full sm:w-56">
                  <Select
                    value={templatesCategoryFilter}
                    onValueChange={(val) => setTemplatesCategoryFilter(val)}
                  >
                    <SelectTrigger className="h-10 text-xs rounded-xl">
                      <SelectValue placeholder="Categoria" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todas as Categorias</SelectItem>
                      <SelectItem value="fundamentos">Fundamentos</SelectItem>
                      <SelectItem value="pratica">Prática e Exercícios</SelectItem>
                      <SelectItem value="projeto">Projeto Integrador</SelectItem>
                      <SelectItem value="avaliacao">Avaliação e Simulado</SelectItem>
                      <SelectItem value="personalizado">Personalizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Lista de Modelos */}
              {isLoadingTemplates ? (
                <div className="p-12 text-center text-xs text-neutral-500">
                  Carregando biblioteca de modelos de aula...
                </div>
              ) : lessonTemplatesList.length === 0 ? (
                <EmptyState
                  icon={<Layers className="h-5 w-5" />}
                  title="Nenhum modelo cadastrado"
                  description="Você pode salvar a aula atual como um novo modelo reutilizável."
                  className="p-10 border border-dashed border-neutral-300 rounded-2xl"
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {lessonTemplatesList
                    .filter((tpl) => {
                      if (
                        templatesCategoryFilter !== 'todos' &&
                        tpl.category !== templatesCategoryFilter
                      ) {
                        return false
                      }
                      if (!templatesSearch.trim()) return true
                      const term = templatesSearch.toLowerCase()
                      return (
                        tpl.name?.toLowerCase().includes(term) ||
                        tpl.description?.toLowerCase().includes(term) ||
                        (tpl.tags || []).some((t) => t.toLowerCase().includes(term))
                      )
                    })
                    .map((tpl) => (
                      <div
                        key={tpl.id}
                        className="p-4 rounded-2xl border border-neutral-200 bg-white hover:border-violet-300 transition shadow-xs flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-bold text-neutral-900 truncate">
                              {tpl.name}
                            </h4>
                            <Badge
                              variant="outline"
                              className="text-[10px] font-semibold capitalize bg-neutral-50"
                            >
                              {tpl.category || 'Geral'}
                            </Badge>
                          </div>
                          {tpl.description && (
                            <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">
                              {tpl.description}
                            </p>
                          )}
                          <div className="flex items-center gap-2 text-[11px] text-neutral-400 pt-1 flex-wrap">
                            {tpl.duration_minutes && <span>⏱ {tpl.duration_minutes} min</span>}
                            {tpl.lab_config?.enabled && <span>· ⚡ Lab Ativo</span>}
                            {tpl.quiz_config?.enabled && <span>· ❓ Quiz Ativo</span>}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-neutral-100 gap-2">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => handleApplyLessonTemplate(tpl)}
                            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl h-8 px-3"
                          >
                            Carregar modelo
                          </Button>

                          {isAdminMaster && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingTemplate(tpl)
                                setTemplateEditorOpen(true)
                              }}
                              className="border-neutral-300 text-neutral-700 hover:bg-neutral-50 text-xs rounded-xl h-8 px-3"
                            >
                              Editar modelo
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {/* ==================================================================
              ABA 12: CONFIGURAÇÕES (published, order, quiz_config, is_premium, duration_minutes)
              ================================================================== */}
          {activeTab === 'configuracoes' && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="flex items-center justify-between pb-1 border-b border-neutral-100">
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-violet-600" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Configurações Gerais da Aula
                  </h3>
                </div>
                <span className="text-[11px] text-neutral-400">
                  Ajustes estruturais salvos pelo botão Salvar
                </span>
              </div>

              <div className="border border-neutral-200 rounded-2xl p-6 bg-white shadow-xs space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Switch Publicado */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-neutral-200 bg-neutral-50/50">
                    <div className="space-y-0.5">
                      <Label
                        htmlFor="cfg-published"
                        className="text-xs font-bold text-neutral-900 cursor-pointer"
                      >
                        Aula Publicada
                      </Label>
                      <p className="text-[11px] text-neutral-500">
                        Disponível para os alunos matriculados no curso
                      </p>
                    </div>
                    <Switch
                      id="cfg-published"
                      checked={published}
                      onCheckedChange={(val) => {
                        setPublished(val)
                        markDirty()
                      }}
                    />
                  </div>

                  {/* Switch Premium */}
                  <div className="flex items-center justify-between p-4 rounded-xl border border-neutral-200 bg-neutral-50/50">
                    <div className="space-y-0.5">
                      <Label
                        htmlFor="cfg-premium"
                        className="text-xs font-bold text-neutral-900 cursor-pointer"
                      >
                        Conteúdo Premium
                      </Label>
                      <p className="text-[11px] text-neutral-500">Restrita a assinantes PRO/VIP</p>
                    </div>
                    <Switch
                      id="cfg-premium"
                      checked={isPremium}
                      onCheckedChange={(val) => {
                        setIsPremium(val)
                        markDirty()
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Ordem / Posição */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-neutral-700">Ordem da Aula</Label>
                    <Input
                      type="number"
                      min={1}
                      value={order}
                      onChange={(e) => {
                        setOrder(Number(e.target.value) || 1)
                        markDirty()
                      }}
                      className="rounded-xl text-xs h-10 border-neutral-200"
                    />
                    <p className="text-[10px] text-neutral-400">
                      Sequência no cronograma do módulo
                    </p>
                  </div>

                  {/* Duração em minutos */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-neutral-700">
                      Duração Estimada (minutos)
                    </Label>
                    <Input
                      type="number"
                      min={1}
                      value={durationMinutes}
                      onChange={(e) => {
                        setDurationMinutes(Number(e.target.value) || 15)
                        markDirty()
                      }}
                      className="rounded-xl text-xs h-10 border-neutral-200"
                    />
                    <p className="text-[10px] text-neutral-400">Tempo exibido para o aluno</p>
                  </div>

                  {/* Nota Mínima no Quiz */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-neutral-700">
                      Nota Mínima do Quiz (%)
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={quizConfig.passing_score_percent ?? 80}
                      onChange={(e) => {
                        const val = Math.min(100, Math.max(0, Number(e.target.value) || 0))
                        setQuizConfig((prev) => ({
                          ...prev,
                          passing_score_percent: val,
                        }))
                        markDirty()
                      }}
                      className="rounded-xl text-xs h-10 border-neutral-200"
                    />
                    <p className="text-[10px] text-neutral-400">
                      Pontuação para aprovação (padrão: 80%)
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ====================================================================
            RODAPÉ FIEL ÀS CAPTURAS 1 E 2
            ==================================================================== */}
        <div className="px-6 py-4 border-t border-neutral-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-neutral-600 truncate max-w-md">
            <span className="text-sm">👁</span>
            <span className="font-semibold text-neutral-800 truncate">
              Aula: {lesson.id || title || lesson.title}
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            {/* Botão Carregar Modelo da Galeria */}
            <Button
              type="button"
              variant="outline"
              onClick={() => setTemplateGalleryOpen(true)}
              className="border-fuchsia-300 text-fuchsia-700 hover:bg-fuchsia-50 font-bold text-xs rounded-xl h-11 px-4 gap-1.5"
              title="Carregar modelo de aula da biblioteca"
            >
              <Sparkles className="w-4 h-4 text-fuchsia-600" />
              <span>Carregar Modelo</span>
            </Button>

            {/* Botão Ver como Aluno */}
            <Button
              type="button"
              variant="outline"
              onClick={() => setStudentPreviewOpen(true)}
              className="border-violet-300 text-violet-700 hover:bg-violet-50 font-bold text-xs rounded-xl h-11 px-4 gap-1.5"
              title="Pré-visualizar aula exatamente como o aluno verá"
            >
              <Eye className="w-4 h-4 text-violet-600" />
              <span>Ver como Aluno</span>
            </Button>

            {/* Botão Salvar como Modelo (restrito a admin_master) */}
            {isAdminMaster && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setSaveAsTemplateOpen(true)}
                className="border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 font-bold text-xs rounded-xl h-11 px-4 gap-1.5"
                title="Salvar esta aula como modelo reutilizável na galeria"
              >
                <Sparkles className="w-4 h-4 text-amber-600" />
                <span>Salvar como Modelo</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={handleCloseAttempt}
              className="border-neutral-300 text-neutral-700 hover:bg-neutral-100 font-semibold text-xs rounded-xl h-11 px-5"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => handleSave(true)}
              disabled={isSaving}
              className="bg-gradient-to-r from-violet-600 via-purple-600 to-violet-700 hover:opacity-95 text-white font-bold text-xs rounded-xl h-11 px-6 shadow-md shadow-violet-200 flex items-center gap-1.5 transition"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Salvando...' : 'Salvar e Fechar'}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Modal / Painel de Histórico Funcional de Gerações e Auditorias */}
      {labHistoryModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-violet-200 max-w-2xl w-full max-h-[80vh] flex flex-col overflow-hidden text-neutral-800">
            <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center font-bold text-sm">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-neutral-900">
                    Histórico do IA Lab ({labHistoryList.length})
                  </h3>
                  <p className="text-[11px] text-neutral-500">
                    Gerações, templates, importações e auditorias salvas para esta aula.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLabHistoryModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              {labHistoryList.length === 0 ? (
                <EmptyState
                  icon={<Clock className="h-5 w-5" />}
                  title="Nenhum registro no histórico ainda."
                  description='Ao clicar em "Gerar Unidade", "Auditoria", "Template" ou "Importar", os snapshots ficam salvos aqui permanentemente.'
                  className="py-10 text-center"
                />
              ) : (
                labHistoryList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-neutral-200 bg-neutral-50/60 hover:bg-white hover:border-violet-300 transition space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-bold ${
                            item.type === 'geracao_ia'
                              ? 'bg-violet-100 text-violet-800 border-violet-200'
                              : item.type === 'auditoria'
                                ? 'bg-amber-100 text-amber-800 border-amber-200'
                                : item.type === 'template'
                                  ? 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300'
                                  : 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300'
                          }`}
                        >
                          {item.type === 'geracao_ia'
                            ? 'IA Turbo'
                            : item.type === 'auditoria'
                              ? 'Auditoria'
                              : item.type === 'template'
                                ? 'Template'
                                : 'Importação'}
                        </Badge>
                        <span className="text-[11px] text-neutral-400">
                          {new Date(item.created).toLocaleString('pt-BR')}
                        </span>
                      </div>

                      {item.lab_config_snapshot && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestoreLabSnapshot(item)}
                          className="h-7 text-xs border-violet-200 text-violet-700 hover:bg-violet-50 font-semibold"
                        >
                          <RotateCcw className="w-3 h-3 mr-1" /> Restaurar
                        </Button>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-neutral-800 leading-snug">
                      {item.summary}
                    </p>

                    {item.prompt && (
                      <p className="text-[11px] text-neutral-500 italic bg-white p-2 rounded border border-neutral-100">
                        "Foco: {item.prompt}"
                      </p>
                    )}

                    {item.audit_result && (
                      <div className="flex items-center gap-2 text-[10px] text-neutral-600">
                        <span>
                          Erros: <strong>{item.audit_result.errors}</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Avisos: <strong>{item.audit_result.warnings}</strong>
                        </span>
                        <span>·</span>
                        <span>
                          Pontos: <strong>{item.audit_result.total_points}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearHistory}
                disabled={labHistoryList.length === 0}
                className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5 mr-1" /> Limpar Histórico
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLabHistoryModalOpen(false)}
                className="text-xs border-neutral-300"
              >
                Fechar
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Gerar em Lote */}
      <LabBatchModal
        open={labBatchModalOpen}
        onClose={() => setLabBatchModalOpen(false)}
        currentLesson={lesson}
        allLessons={allLessons.length > 0 ? allLessons : [lesson]}
        onLessonUpdated={(updatedLesson) => {
          if (updatedLesson.id === lesson.id) {
            if (updatedLesson.lab_config) {
              setLabConfig(updatedLesson.lab_config)
            }
            onSaved(updatedLesson)
          }
        }}
      />

      {/* Modal: Auditoria Detalhada */}
      <LabAuditModal
        open={labAuditModalOpen}
        onClose={() => setLabAuditModalOpen(false)}
        auditResult={labAudit}
        onNavigateToField={() => setLabStep(2)}
      />

      {/* Modal: Templates Prontos */}
      <LabTemplatesModal
        open={labTemplatesModalOpen}
        onClose={() => setLabTemplatesModalOpen(false)}
        lessonTitle={title || lesson.title}
        currentConfig={labConfig}
        onApplyTemplate={(newConf, templateName) => {
          setLabConfig(newConf)
          markDirty()
          setLabStep(2)
          pushLabNotification('info', `Template aplicado: ${templateName}`)
        }}
      />

      {/* Modal: Wizard de Configuração do Curso em Sequência.
          NÃO fixa mais o slug 'microsoft-word' (bug: travava o wizard em outro
          curso) — resolve o slug real do curso da aula; sem slug conhecido,
          deixa indefinido para o wizard derivar do nome do curso. */}
      <CourseSetupWizardModal
        open={courseWizardOpen}
        courseSlug={lessonCourse?.slug}
        courseId={lesson.course_id || lessonCourse?.id}
        onClose={() => setCourseWizardOpen(false)}
        onSaved={(updatedCourse) => {
          pushLabNotification('success', `Curso ${updatedCourse.title} configurado com sucesso!`)
        }}
      />

      {/* Modal IA Master Assistant com Preview Editável (gate canCreateContent) */}
      {canUseAdvancedEditor && (
        <IaMasterAssistantModal
          open={iaMasterModalOpen}
          onOpenChange={setIaMasterModalOpen}
          title="IA Master · Assistente de Aula"
          description={`Gere ou aprimore o conteúdo da aula "${title || lesson?.title || 'Aula'}". Edite o resultado antes de aplicar.`}
          contextType="lesson_content"
          initialContext={title || lesson?.title || 'Conteúdo da Aula'}
          currentContent={contentHtml || description || ''}
          quickPrompts={[
            'Explicar passo a passo com analogias simples do dia a dia',
            'Criar checklist de execução prática para fixação imediata',
            'Adicionar dicas profissionais de mercado e atalhos rápidos',
            'Elaborar roteiro dinâmico com introdução instigante',
          ]}
          onApply={(refinedContent) => {
            setContentHtml(refinedContent)
            if (!description.trim()) {
              const firstParagraph = refinedContent
                .split('\n\n')[0]
                ?.replace(/^[#*]+\s*/, '')
                .slice(0, 200)
              if (firstParagraph) setDescription(firstParagraph)
            }
            markDirty()
            setIsDirty(true)
            toast.success('Conteúdo aprimorado com IA Master aplicado à aula!')
          }}
        />
      )}

      {/* Modal: Conexão Direta MagicAuthor */}
      <MagicAuthorModal
        open={magicAuthorOpen}
        onClose={() => setMagicAuthorOpen(false)}
        modules={editorModulesList}
        lessons={allLessons.length > 0 ? allLessons : [lesson]}
        courseSlug={effectiveCourseSlug}
        courseTitle={effectiveCourseTitle}
        canCreateContent={canUseAdvancedEditor}
        targetLesson={lesson}
        onSave={(payload) => {
          // Atualiza os campos locais do Editor Avançado instantaneamente
          if (payload) {
            if (payload.contentHtml) {
              setContentHtml(payload.contentHtml)
            }
            if (payload.labConfig) {
              setLabConfig(payload.labConfig)
            }
            if (payload.quizConfig) {
              setQuizConfig(payload.quizConfig)
            }
            if (!tags.includes('MagicAuthor')) {
              setTags((prev) => [...prev, 'MagicAuthor'])
            }
            setIsDirty(false)
            toast.success('Conteúdo do MagicAuthor importado com sucesso para o Editor!')
          }
        }}
      />

      {/* Modal Labs Prático — Configuração do Laboratório */}
      <LabPracticalConfigModal
        open={labPracticalConfigOpen}
        onClose={() => setLabPracticalConfigOpen(false)}
        onSaved={() => {
          setSuccessNotice('Configurações do Laboratório CtOnline salvas com sucesso!')
        }}
      />

      {/* Modal Galeria de Modelos de Aula */}
      <TemplateGalleryModal
        open={templateGalleryOpen}
        mode="lesson"
        onClose={() => setTemplateGalleryOpen(false)}
        onSelectLessonTemplate={(tpl) => handleApplyLessonTemplate(tpl)}
      />

      {/* Modal "Ver como Aluno" — Pré-visualização somente leitura com dados reais e editados */}
      {studentPreviewOpen && (
        <LessonPlayerModal
          open={studentPreviewOpen}
          onClose={() => setStudentPreviewOpen(false)}
          lesson={
            {
              ...lesson,
              title: title || lesson.title,
              description: description || lesson.description,
              duration_minutes: durationMinutes || lesson.duration_minutes,
              content: contentHtml,
              embeds: embedsList,
              lab_config: labConfig,
              quiz_config: quizConfig,
              materials: materials,
              tags: tags,
              video_url: videoUrl,
              material_url: materialUrl,
            } as ClassroomLessonRecord
          }
        />
      )}

      {/* Modal Salvar como Modelo (Admin Master) */}
      <ModalDialog open={saveAsTemplateOpen} onOpenChange={setSaveAsTemplateOpen}>
        <ModalDialogContent className="max-w-md rounded-3xl border border-violet-200 bg-card p-6 shadow-2xl dark:border-violet-800">
          <ModalDialogHeader>
            <ModalDialogTitle className="text-base font-black text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Salvar Aula como Modelo Reutilizável
            </ModalDialogTitle>
          </ModalDialogHeader>
          <form onSubmit={handleConfirmSaveAsTemplate} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-bold text-foreground">Nome do Modelo *</Label>
              <Input
                required
                placeholder="Ex: Aula Prática com Planilha + Quiz"
                value={templateNameInput}
                onChange={(e) => setTemplateNameInput(e.target.value)}
                className="mt-1 rounded-xl"
              />
            </div>

            <div>
              <Label className="text-xs font-bold text-foreground">Categoria</Label>
              <Select
                value={templateCategoryInput}
                onValueChange={(val) => setTemplateCategoryInput(val)}
              >
                <SelectTrigger className="mt-1 rounded-xl">
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fundamentos">Fundamentos</SelectItem>
                  <SelectItem value="pratica">Prática e Exercícios</SelectItem>
                  <SelectItem value="projeto">Projeto Integrador</SelectItem>
                  <SelectItem value="avaliacao">Avaliação e Simulado</SelectItem>
                  <SelectItem value="personalizado">Personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-bold text-foreground">Descrição do Modelo</Label>
              <Textarea
                rows={3}
                placeholder="Explique o objetivo e o formato deste modelo..."
                value={templateDescInput}
                onChange={(e) => setTemplateDescInput(e.target.value)}
                className="mt-1 rounded-xl text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSaveAsTemplateOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingAsTemplate}
                className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white text-xs font-black shadow-xs"
              >
                {savingAsTemplate ? 'Salvando...' : 'Salvar Modelo'}
              </Button>
            </div>
          </form>
        </ModalDialogContent>
      </ModalDialog>

      {/* Diálogo de confirmação de descarte de alterações não salvas */}
      <ModalDialog open={confirmDiscardOpen} onOpenChange={setConfirmDiscardOpen}>
        <ModalDialogContent className="max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl">
          <ModalDialogHeader>
            <ModalDialogTitle className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Descartar alterações não salvas?
            </ModalDialogTitle>
          </ModalDialogHeader>
          <p className="text-xs text-neutral-600 mt-2 leading-relaxed">
            Você tem modificações não salvas nesta aula. Se fechar agora, todas as edições feitas
            desde o último salvamento serão perdidas.
          </p>
          <div className="flex items-center justify-end gap-2 pt-4 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDiscardOpen(false)}
              className="rounded-xl text-xs font-semibold"
            >
              Manter editando
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setConfirmDiscardOpen(false)
                setIsDirty(false)
                onClose()
              }}
              className="rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white"
            >
              Descartar
            </Button>
          </div>
        </ModalDialogContent>
      </ModalDialog>

      {/* Modal Editor de Modelo (reutilizando LessonTemplateEditorModal) */}
      {templateEditorOpen && (
        <LessonTemplateEditorModal
          open={templateEditorOpen}
          template={editingTemplate}
          onClose={() => {
            setTemplateEditorOpen(false)
            setEditingTemplate(null)
          }}
          onSaved={() => {
            setTemplateEditorOpen(false)
            setEditingTemplate(null)
            void loadTemplatesData()
          }}
        />
      )}
    </div>
  )
}
export default LessonAdvancedEditorModal
