import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  BookOpen,
  CheckCircle,
  FileText,
  Video,
  HelpCircle,
  Layers,
  Wand2,
  Check,
  X,
  Undo2,
  Redo2,
  Image as ImageIcon,
  Quote,
  AlignLeft,
  Heading as HeadingIcon,
  List,
  ListOrdered,
  Music,
  Maximize2,
  Minimize2,
  BarChart2,
  AlertCircle,
  ArrowRight,
  FileCheck,
  Loader2,
  RotateCcw,
  Link as LinkIcon,
  Eye,
  Tag,
  ExternalLink,
  PlayCircle,
  Share2,
  SlidersHorizontal,
  Download,
  ListChecks,
  FileDown,
  CloudUpload,
  Calendar,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type {
  CourseRecord,
  CourseModuleRecord,
  ClassroomLessonRecord,
  MagicAuthorBlock,
  QuizRecord,
  CourseHeaderSettings,
  CourseEnabledBlocksConfig,
} from '@/types/community'
import { MagicAuthorBlockItem } from '@/components/classroom/MagicAuthorBlockItem'
import { MagicAuthorPlayerBlock } from '@/components/classroom/MagicAuthorPlayerBlock'
import { MagicVideoModal } from '@/components/classroom/MagicVideoModal'
import { MagicEmbedModal } from '@/components/classroom/MagicEmbedModal'
import { MagicCarouselModal } from '@/components/classroom/MagicCarouselModal'
import { MagicAuthorPreviewModal } from '@/components/classroom/MagicAuthorPreviewModal'
import { TemplateGalleryModal } from '@/components/classroom/TemplateGalleryModal'
import { LabDocumentImportModal } from '@/components/classroom/LabDocumentImportModal'
import { LabSkeleton } from '@/components/classroom/LabSkeleton'
import {
  MagicAuthorSlashMenu,
  type SlashBlockItem,
} from '@/components/classroom/MagicAuthorSlashMenu'
import { MagicAuthorToolbar } from '@/components/classroom/MagicAuthorToolbar'
import { MagicAuthorAiStudio } from '@/components/classroom/MagicAuthorAiStudio'
import { MagicAuthorEducationalModels } from '@/components/classroom/MagicAuthorEducationalModels'
import { MagicAuthorImport } from '@/components/classroom/MagicAuthorImport'
import { MagicAuthorDriveImport } from '@/components/classroom/MagicAuthorDriveImport'
import { uploadEditorDocumentToDrive } from '@/services/editorDriveUploadService'
import { listConnectors } from '@/lib/skipConnectors'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { GoogleCalendarPanelModal } from '@/components/typing/editor/GoogleCalendarPanelModal'
import { logMagicAuthorUsage } from '@/services/magicAuthorUsage'
import type { ExtractedLessonContent } from '@/lib/documentTextExtractor'
import type { ModuleTemplateRecord } from '@/services/templatesService'
import {
  getCourseModuleBlocks,
  saveCourseModuleBlocks,
  getCourseEnabledBlocks,
  createCourseModule,
  updateClassroomLessonFull,
  createClassroomLessonForModule,
  saveCourseHeaderSettings,
  getCourseHeaderSettings,
  generateTurboLessonContent,
  listQuizzes,
  listQuizQuestions,
  createQuiz,
  createQuizQuestion,
  setCoursePublishedStatus,
} from '@/services/community'
import { generateQuestionsFromBlocks, openModulePdfWindow } from '@/services/magicAuthorQuizExport'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions, canAccessAdvancedEdition } from '@/lib/roles'
import { MagicAuthorNewCourseModal } from '@/components/classroom/MagicAuthorNewCourseModal'
import { CourseSettingsModal } from '@/components/classroom/CourseSettingsModal'
import { DonnaExplicaWidget } from '@/components/classroom/DonnaExplicaWidget'
import { CourseShareModal } from '@/components/classroom/CourseShareModal'
import { EdicaoAvancadaMagicAuthorModal } from '@/components/classroom/EdicaoAvancadaMagicAuthorModal'
import {
  type MagicAuthorAdvancedConfig,
  DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
  getMagicAuthorAdvancedConfig,
} from '@/services/magicAuthorConfigService'
import { InsertBetweenBlockDivider } from '@/components/classroom/InsertBetweenBlockDivider'
import { MagicAuthorBrainExperience } from '@/components/classroom/MagicAuthorBrainExperience'
import { CtLabsAiAdvancedPanel } from '@/components/classroom/CtLabsAiAdvancedPanel'
import type { CtLabsGeneratedSections } from '@/components/classroom/CtLabsAiAdvancedPanel'
import { updateClassroomLesson } from '@/services/community'
import {
  cleanParagraphText,
  htmlToBlockLines,
  sanitizeModuleBlocks,
} from '@/lib/magicAuthorBlockSanitize'
import { applyBlockFormat, getBlockStylesHtml } from '@/lib/magicAuthorBlockStyles'

export interface MagicAuthorProps {
  open: boolean
  onClose: () => void
  modules: CourseModuleRecord[]
  lessons: ClassroomLessonRecord[]
  initialModuleIndex?: number
  courseSlug?: string
  /** Título do curso em contexto (usado no contexto de IA e no cabeçalho) — funciona para QUALQUER curso */
  courseTitle?: string
  onSave?: (savedPayload?: {
    lessonId?: string
    contentHtml?: string
    title?: string
    description?: string
    labConfig?: any
    quizConfig?: any
  }) => void
  onOpenRealPlayer?: (lesson: ClassroomLessonRecord) => void
  enabledBlocksConfig?: CourseEnabledBlocksConfig
  /**
   * Aula de contexto quando aberto via Editor Avançado de Aula
   */
  targetLesson?: ClassroomLessonRecord | null
  /** Callback quando um novo curso for criado via MagicAuthor */
  onCourseCreated?: (course: CourseRecord) => void
  /** Redireciona a Sala de Aula para a Home do Curso recarregando os dados */
  onNavigateToCourseHome?: () => void
  /** Callback para salvar e consolidar configurações de cabeçalho da Home */
  onSaveCourseHome?: (settings?: any) => void
}

// Gera ID único estável
function generateBlockId(): string {
  return `block_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
}

/**
 * Componente do Divisor Sutil entre Blocos que expande um botão "+" no hover
 * e abre Popover com seletor completo de tipos agrupados.
 */

// Blocos padrões para um módulo novo caso ainda não existam blocos
function createDefaultBlocksForModule(
  moduleTitle: string,
  moduleDesc?: string,
): MagicAuthorBlock[] {
  return [
    {
      id: generateBlockId(),
      type: 'heading',
      level: 1,
      title: moduleTitle || 'Objetivos de Aprendizagem',
      subtitle: moduleDesc || 'Metas e competências desenvolvidas nesta etapa.',
    },
    {
      id: generateBlockId(),
      type: 'paragraph',
      content:
        'Bem-vindo a este módulo! Aqui você encontra os fundamentos práticos, técnicas e exercícios do curso. Edite ou adicione novos blocos utilizando a barra de ferramentas inferior.',
    },
    {
      id: generateBlockId(),
      type: 'spacer',
      dividerVariant: 'gradient',
    },
  ]
}

export function MagicAuthorModal({
  open,
  onClose,

  modules = [],
  lessons = [],
  initialModuleIndex = 0,
  courseSlug,
  courseTitle,
  onSave,
  onOpenRealPlayer,
  enabledBlocksConfig,
  targetLesson = null,
  onCourseCreated,
  onNavigateToCourseHome,
  onSaveCourseHome,
}: MagicAuthorProps) {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isMasterAdmin = canAccessAdvancedEdition(user)
  // Criação de cursos restrita a admin_master ou professor
  const canCreateNewCourse = isMasterAdmin || perms.isProfessor || perms.canCreateContent

  // Configuração avançada do MagicAuthor (persistência real em app_settings)
  const [advancedConfig, setAdvancedConfig] = useState<MagicAuthorAdvancedConfig>(
    DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
  )
  const [edicaoAvancadaModalOpen, setEdicaoAvancadaModalOpen] = useState(false)

  // Modo de visualização principal: 'brain' (Segundo Cérebro estilo Genspark) ou 'blocks' (Editor clássico em blocos)
  const [experienceMode, setExperienceMode] = useState<'brain' | 'blocks'>('brain')

  // Carrega configuração avançada ao abrir ou montar
  useEffect(() => {
    let isMounted = true
    const loadAdvConfig = async () => {
      try {
        const cfg = await getMagicAuthorAdvancedConfig()
        if (isMounted) setAdvancedConfig(cfg)
      } catch (err) {
        console.warn('Erro ao carregar configurações avançadas do MagicAuthor:', err)
      }
    }
    if (open) {
      void loadAdvConfig()
    }
    const handleUpdated = (e: any) => {
      if (e?.detail) setAdvancedConfig(e.detail)
    }
    window.addEventListener('magicAuthorAdvancedConfigUpdated', handleUpdated)
    return () => {
      isMounted = false
      window.removeEventListener('magicAuthorAdvancedConfigUpdated', handleUpdated)
    }
  }, [open])

  // Modais de Curso (Novo Curso, Configurar Curso e Compartilhar Curso)
  const [newCourseModalOpen, setNewCourseModalOpen] = useState(false)
  const [courseSettingsModalOpen, setCourseSettingsModalOpen] = useState(false)
  const [shareCourseModalOpen, setShareCourseModalOpen] = useState(false)
  const [courseIsPublished, setCourseIsPublished] = useState(true)
  const [currentCourseSlug, setCurrentCourseSlug] = useState<string>(
    courseSlug || 'domine-informatica',
  )
  const [currentCourseTitle, setCurrentCourseTitle] = useState<string>('')

  // Lista local de módulos permitindo adicionar novo módulo dinamicamente
  const [localModules, setLocalModules] = useState<CourseModuleRecord[]>(modules)

  // Sincroniza sempre que a prop externa de modules mudar
  useEffect(() => {
    if (modules && modules.length > 0) {
      setLocalModules(modules)
    }
  }, [modules])

  useEffect(() => {
    if (courseSlug) {
      setCurrentCourseSlug(courseSlug)
    }
  }, [courseSlug])

  // Título do curso em contexto (qualquer curso — o painel de IA Avançada CtLabs é genérico)
  useEffect(() => {
    if (courseTitle) {
      setCurrentCourseTitle(courseTitle)
    }
  }, [courseTitle])

  const [activeModuleIndex, setActiveModuleIndex] = useState(initialModuleIndex)
  const [copied, setCopied] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(true)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [courseBlocksConfig, setCourseBlocksConfig] = useState<
    CourseEnabledBlocksConfig | undefined
  >(enabledBlocksConfig)

  // Controle de importação de documentos por bloco ou módulo
  const [documentImportModalOpen, setDocumentImportModalOpen] = useState(false)
  const [importTargetBlockId, setImportTargetBlockId] = useState<string | null>(null)

  // Mapa de blocos por id de módulo
  const [moduleBlocksMap, setModuleBlocksMap] = useState<Record<string, MagicAuthorBlock[]>>({})

  // Pilha de histórico de Desfazer (undo) e Refazer (redo) para o módulo ativo
  const [undoStack, setUndoStack] = useState<MagicAuthorBlock[][]>([])
  const [redoStack, setRedoStack] = useState<MagicAuthorBlock[][]>([])

  // Bloco selecionado para indicar ponto de inserção (fallback: final)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)

  // Controle das Abas no estilo CtLabs:
  // Conteúdo, Apresentação, Importar, IA, Vídeo, Quiz, SCORM, Links, Mídia, Tags, Modelos, Lab Aulas, Notas
  type CtLabsTab =
    | 'conteudo'
    | 'apresentacao'
    | 'importar'
    | 'ia'
    | 'video'
    | 'quiz'
    | 'scorm'
    | 'links'
    | 'midia'
    | 'tags'
    | 'modelos'
    | 'lab_aulas'
    | 'notas'
    | 'ia_avancada'

  const [activeCtLabsTab, setActiveCtLabsTab] = useState<CtLabsTab>('conteudo')

  // Dispositivo de visualização (Desktop, Tablet, Celular)
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')

  // Menu "/" flutuante / popover do MagicAuthor
  const [slashMenuOpen, setSlashMenuOpen] = useState(false)
  const [slashMenuSearch, setSlashMenuSearch] = useState('')

  // Controle de abertura dos 3 modais solicitados nas capturas
  const [magicVideoModalOpen, setMagicVideoModalOpen] = useState(false)
  const [embedModalOpen, setEmbedModalOpen] = useState(false)
  const [carouselModalOpen, setCarouselModalOpen] = useState(false)
  const [moduleTemplateGalleryOpen, setModuleTemplateGalleryOpen] = useState(false)
  const [addModuleMenuOpen, setAddModuleMenuOpen] = useState(false)

  // Controle de abertura dos popovers
  const [textPopoverOpen, setTextPopoverOpen] = useState(false)
  const [dividersPopoverOpen, setDividersPopoverOpen] = useState(false)
  const [mediasPopoverOpen, setMediasPopoverOpen] = useState(false)
  const [aiPopoverOpen, setAiPopoverOpen] = useState(false)
  const [interactionsPopoverOpen, setInteractionsPopoverOpen] = useState(false)
  const [evaluationsPopoverOpen, setEvaluationsPopoverOpen] = useState(false)

  // Estados do Assistente IA (Popover "IA")
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiGeneratingMode, setAiGeneratingMode] = useState<'text' | 'topics' | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  // Estados de Avaliações / Quizzes existentes
  const [availableQuizzes, setAvailableQuizzes] = useState<QuizRecord[]>([])
  const [loadingQuizzes, setLoadingQuizzes] = useState(false)
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false)
  const [isExportingPdf, setIsExportingPdf] = useState(false)

  // Módulo ativo + blocos atuais (declarados ANTES dos handlers que os usam)
  const effectiveModules = localModules.length > 0 ? localModules : modules
  const activeModule = effectiveModules[activeModuleIndex] || {
    id: 'mock-1',
    title: 'Módulo 1: Introdução ao Ambiente Digital & Ferramentas Modernas',
    description:
      'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior.',
    icon: '💻',
    order: 1,
  }
  const activeModuleId = activeModule.id || `mod-${activeModule.order || activeModuleIndex + 1}`
  const currentBlocks: MagicAuthorBlock[] = moduleBlocksMap[activeModuleId] || []

  // GERAR QUIZ: extrai texto dos blocos do módulo, gera perguntas determinísticas
  // e persiste no quiz do módulo (coleções quizzes / quiz_questions — sem coleção nova)
  const handleGenerateQuizFromBlocks = useCallback(async () => {
    const moduleTitle = activeModule.title || 'Módulo sem título'
    const blocks = currentBlocks.filter((b) => !b.disabled)

    // Estado vazio honesto: sem texto suficiente nos blocos, não gera
    const hasText = blocks.some((b) => {
      if (b.type === 'heading') return Boolean((b.title || '').trim())
      if (b.type === 'list') return (b.listItems || []).some((i) => String(i).trim().length > 8)
      return Boolean((b.content || '').trim())
    })
    if (!hasText) {
      toast.error(
        'Este módulo ainda não tem blocos de texto suficientes para gerar um quiz. Adicione títulos, parágrafos ou listas primeiro.',
      )
      return
    }

    setIsGeneratingQuiz(true)
    try {
      const questions = generateQuestionsFromBlocks(blocks, moduleTitle)
      if (questions.length === 0) {
        toast.error(
          'Não foi possível gerar perguntas com o texto atual do módulo. Escreva frases completas (com "é/são") ou use listas e títulos com descrição.',
        )
        return
      }

      // Reaproveita o quiz do módulo quando existir; senão cria um novo
      const existingQuiz = availableQuizzes.find((q) => q.title === `Quiz · ${moduleTitle}`)
      let quizId: string
      if (existingQuiz) {
        quizId = existingQuiz.id
      } else {
        const created = await createQuiz({
          title: `Quiz · ${moduleTitle}`,
          description: `Quiz gerado automaticamente a partir dos blocos do módulo "${moduleTitle}".`,
          track: 'Geral',
          published: true,
        })
        quizId = created.id
      }

      // Persiste as perguntas no quiz (ordem sequencial)
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i]
        await createQuizQuestion({
          quiz: quizId,
          statement: q.statement,
          options: q.options,
          correct_option: q.correct_option,
          explanation: q.explanation,
          order: i + 1,
        })
      }

      // Recarrega a lista de quizzes da aba Avaliações
      const refreshed = await listQuizzes(true)
      setAvailableQuizzes(refreshed)
      // Telemetria fire-and-forget (nunca bloqueia a ação do usuário)
      void logMagicAuthorUsage('quiz_gerado', `${moduleTitle} — ${questions.length} pergunta(s)`)
      toast.success(`Quiz gerado com ${questions.length} perguntas e salvo na aba Avaliações!`)
    } catch (err) {
      console.error('Erro ao gerar quiz a partir dos blocos:', err)
      toast.error('Falha ao salvar o quiz. Tente novamente em instantes.')
    } finally {
      setIsGeneratingQuiz(false)
    }
  }, [activeModule, currentBlocks, availableQuizzes])

  // EXPORTAR PDF: abre janela de impressão estilizada com o conteúdo do módulo
  const handleExportModulePdf = useCallback(() => {
    if (currentBlocks.length === 0) {
      toast.error('Este módulo não possui blocos para exportar. Adicione conteúdo primeiro.')
      return
    }
    setIsExportingPdf(true)
    try {
      const ok = openModulePdfWindow({
        moduleTitle: activeModule.title || 'Módulo sem título',
        courseTitle: currentCourseTitle || 'Portal Comunidade Mudar Curso',
        blocks: currentBlocks,
      })
      if (ok) {
        // Telemetria fire-and-forget (nunca bloqueia a ação do usuário)
        void logMagicAuthorUsage(
          'pdf_exportado',
          `${activeModule.title || 'Módulo sem título'} — ${currentBlocks.length} bloco(s)`,
        )
        toast.success('Janela de impressão aberta — escolha "Salvar como PDF".')
      } else {
        toast.error('O navegador bloqueou a janela de impressão. Permita pop-ups para este site.')
      }
    } finally {
      setIsExportingPdf(false)
    }
  }, [activeModule, currentBlocks, currentCourseTitle])

  // Carregar configurações de blocos habilitados do curso
  useEffect(() => {
    if (!open) return
    if (enabledBlocksConfig) {
      setCourseBlocksConfig(enabledBlocksConfig)
      return
    }
    let isMounted = true
    const loadConfig = async () => {
      try {
        const config = await getCourseEnabledBlocks(currentCourseSlug || 'domine-informatica')
        if (isMounted && config) {
          setCourseBlocksConfig(config)
        }
      } catch (err) {
        console.warn('Erro ao carregar blocos habilitados do curso:', err)
      }
    }
    void loadConfig()
    return () => {
      isMounted = false
    }
  }, [open, courseSlug, enabledBlocksConfig])

  // Helper para verificar se um tipo de bloco está habilitado
  const isBlockTypeEnabled = (key: keyof CourseEnabledBlocksConfig) => {
    if (!courseBlocksConfig) return true
    return courseBlocksConfig[key] !== false
  }

  // Carregar blocos persistidos ao abrir o modal
  useEffect(() => {
    if (!open) return
    let isMounted = true

    const loadBlocks = async () => {
      setIsLoadingBlocks(true)
      try {
        const stored = await getCourseModuleBlocks(currentCourseSlug || 'domine-informatica')
        if (!isMounted) return

        const initialMap: Record<string, MagicAuthorBlock[]> = {}
        Object.entries(stored || {}).forEach(([key, blocks]) => {
          initialMap[key] = sanitizeModuleBlocks(blocks as MagicAuthorBlock[])
        })

        // Inicializar módulos que não têm blocos cadastrados
        effectiveModules.forEach((mod) => {
          const modKey = mod.id || `mod-${mod.order}`
          if (!initialMap[modKey] || initialMap[modKey].length === 0) {
            // Se houver targetLesson e pertencer a este módulo, prioriza o conteúdo da targetLesson
            const isTargetInMod =
              targetLesson &&
              ((targetLesson as any).module_id === mod.id ||
                targetLesson.id === (mod as any).lesson_id)

            const lessonForContent = isTargetInMod
              ? targetLesson
              : lessons.find((l) => l.course_id === mod.course || (l as any).module_id === mod.id)

            if (lessonForContent && lessonForContent.content) {
              initialMap[modKey] = [
                {
                  id: generateBlockId(),
                  type: 'heading',
                  level: 1,
                  title: lessonForContent.title || mod.title,
                  subtitle: lessonForContent.description || mod.description,
                },
                {
                  id: generateBlockId(),
                  type: 'paragraph',
                  content: cleanParagraphText(
                    htmlToBlockLines(lessonForContent.content).join('\n'),
                    [
                      lessonForContent.title || mod.title || '',
                      lessonForContent.description || mod.description || '',
                    ],
                  ),
                },
              ]
            } else {
              initialMap[modKey] = createDefaultBlocksForModule(
                isTargetInMod && targetLesson?.title ? targetLesson.title : mod.title,
                isTargetInMod && targetLesson?.description
                  ? targetLesson.description
                  : mod.description,
              )
            }
          }
        })

        // Se o targetLesson foi passado mas o activeModuleIndex não foi alinhado, seleciona o módulo correspondente
        if (targetLesson) {
          const matchIdx = effectiveModules.findIndex(
            (m) => m.id === (targetLesson as any).module_id,
          )
          if (matchIdx !== -1) {
            setActiveModuleIndex(matchIdx)
          }
        }

        setModuleBlocksMap(initialMap)
      } catch (err) {
        console.warn('Erro ao carregar blocos:', err)
      } finally {
        if (isMounted) {
          setIsLoadingBlocks(false)
        }
      }
    }

    void loadBlocks()

    return () => {
      isMounted = false
    }
  }, [open, modules, lessons])

  // Resetar histórico ao trocar de módulo
  useEffect(() => {
    setUndoStack([])
    setRedoStack([])
    setSelectedBlockId(null)
  }, [activeModuleIndex])

  // Tratar criação de um novo curso direto no MagicAuthor
  const handleCourseCreated = (newCourse: CourseRecord) => {
    setCurrentCourseSlug(newCourse.slug)
    setCurrentCourseTitle(newCourse.title)

    // Cria um primeiro módulo inicial em branco para o curso recém-criado
    const initialBlankModule: CourseModuleRecord = {
      id: `mod_${newCourse.id || Date.now()}_1`,
      course: newCourse.id,
      title: 'Módulo 1: Primeiros Passos & Fundamentos',
      description:
        newCourse.description || 'Grade inicial pronta para receber aulas e tarefas práticas.',
      order: 1,
      icon: '🚀',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    }

    setLocalModules([initialBlankModule])
    setActiveModuleIndex(0)
    setModuleBlocksMap({
      [initialBlankModule.id]: createDefaultBlocksForModule(
        initialBlankModule.title,
        initialBlankModule.description,
      ),
    })

    if (onCourseCreated) {
      onCourseCreated(newCourse)
    }
  }

  // Carregar lista de quizzes para vinculação rápida na aba Avaliações
  useEffect(() => {
    if (!open) return
    let isMounted = true
    const loadQuizList = async () => {
      setLoadingQuizzes(true)
      try {
        const qList = await listQuizzes(true)
        if (isMounted) {
          setAvailableQuizzes(qList)
        }
      } catch (err) {
        console.warn('Erro ao carregar quizzes existentes:', err)
      } finally {
        if (isMounted) setLoadingQuizzes(false)
      }
    }
    void loadQuizList()
    return () => {
      isMounted = false
    }
  }, [open])

  // Atualiza blocos do módulo ativo salvando snapshot no histórico
  const updateCurrentBlocks = useCallback(
    (
      newBlocks: MagicAuthorBlock[] | ((prev: MagicAuthorBlock[]) => MagicAuthorBlock[]),
      recordUndo = true,
    ) => {
      setModuleBlocksMap((prevMap) => {
        const prevBlocks = prevMap[activeModuleId] || []
        const resolved = typeof newBlocks === 'function' ? newBlocks(prevBlocks) : newBlocks

        if (recordUndo) {
          setUndoStack((u) => [...u.slice(-20), prevBlocks])
          setRedoStack([]) // Limpa redo quando nova ação é feita
        }

        return {
          ...prevMap,
          [activeModuleId]: resolved,
        }
      })
    },
    [activeModuleId],
  )

  // Desfazer (Undo)
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) {
      toast.info('Nada para desfazer')
      return
    }
    const previous = undoStack[undoStack.length - 1]
    const nextUndoStack = undoStack.slice(0, undoStack.length - 1)

    setRedoStack((r) => [...r, currentBlocks])
    setUndoStack(nextUndoStack)

    setModuleBlocksMap((prev) => ({
      ...prev,
      [activeModuleId]: previous,
    }))
    toast.info('Ação desfeita ↶')
  }, [undoStack, currentBlocks, activeModuleId])

  // Refazer (Redo)
  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) {
      toast.info('Nada para refazer')
      return
    }
    const nextState = redoStack[redoStack.length - 1]
    const nextRedoStack = redoStack.slice(0, redoStack.length - 1)

    setUndoStack((u) => [...u, currentBlocks])
    setRedoStack(nextRedoStack)

    setModuleBlocksMap((prev) => ({
      ...prev,
      [activeModuleId]: nextState,
    }))
    toast.info('Ação refeita ↷')
  }, [redoStack, currentBlocks, activeModuleId])

  // Atalhos de teclado (Ctrl+Z / Ctrl+Shift+Z / Cmd+Z e barra "/" para menu de blocos)
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey

      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault()
          handleRedo()
        } else {
          e.preventDefault()
          handleUndo()
        }
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        handleRedo()
      } else if (e.key === '/' && !slashMenuOpen) {
        // Se estiver em input ou textarea normal, não rouba se o usuário estiver digitando
        const tag = (e.target as HTMLElement)?.tagName?.toLowerCase()
        if (tag !== 'input' && tag !== 'textarea') {
          e.preventDefault()
          setSlashMenuOpen(true)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, handleUndo, handleRedo, slashMenuOpen])

  // Inserção de um bloco no ponto de inserção selecionado ou ao final
  const insertBlock = (newBlockData: Omit<MagicAuthorBlock, 'id'>) => {
    const newBlock: MagicAuthorBlock = {
      id: generateBlockId(),
      ...newBlockData,
    }

    updateCurrentBlocks((prev) => {
      if (!selectedBlockId) {
        return [...prev, newBlock]
      }
      const selIdx = prev.findIndex((b) => b.id === selectedBlockId)
      if (selIdx === -1) {
        return [...prev, newBlock]
      }
      // Insere logo após o bloco selecionado
      const copy = [...prev]
      copy.splice(selIdx + 1, 0, newBlock)
      return copy
    })

    setSelectedBlockId(newBlock.id)
  }

  // Inserção em lote (ex.: múltiplos blocos de IA, importação ou template)
  const insertMultipleBlocks = (newBlocksData: Omit<MagicAuthorBlock, 'id'>[]) => {
    if (!newBlocksData || newBlocksData.length === 0) return
    const prepared = newBlocksData.map((d) => ({
      id: generateBlockId(),
      ...d,
    }))

    updateCurrentBlocks((prev) => {
      if (!selectedBlockId) {
        return [...prev, ...prepared]
      }
      const selIdx = prev.findIndex((b) => b.id === selectedBlockId)
      if (selIdx === -1) {
        return [...prev, ...prepared]
      }
      const copy = [...prev]
      copy.splice(selIdx + 1, 0, ...prepared)
      return copy
    })
    setSelectedBlockId(prepared[prepared.length - 1].id)
    setActiveCtLabsTab('conteudo')
  }

  // Aplicar modelo educacional (substitui conteúdo do módulo atual)
  const handleApplyEducationalModel = (modelBlocks: Omit<MagicAuthorBlock, 'id'>[]) => {
    const prepared = modelBlocks.map((d) => ({
      id: generateBlockId(),
      ...d,
    }))
    updateCurrentBlocks(prepared)
    setActiveCtLabsTab('conteudo')
    toast.success('Modelo educacional aplicado ao editor!')
  }

  // Inserção de bloco em um índice arbitrário exato (para o divisor entre blocos)
  const insertBlockAt = (index: number, newBlockData: Omit<MagicAuthorBlock, 'id'>) => {
    const newBlock: MagicAuthorBlock = {
      id: generateBlockId(),
      ...newBlockData,
    }

    updateCurrentBlocks((prev) => {
      const copy = [...prev]
      const safeIndex = Math.max(0, Math.min(index, copy.length))
      copy.splice(safeIndex, 0, newBlock)
      return copy
    })

    setSelectedBlockId(newBlock.id)
  }

  // Modificar um bloco existente inline
  const handleUpdateBlock = (blockId: string, updatedFields: Partial<MagicAuthorBlock>) => {
    updateCurrentBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, ...updatedFields } : b)),
    )
  }

  // Remover bloco
  const handleDeleteBlock = (blockId: string) => {
    updateCurrentBlocks((prev) => prev.filter((b) => b.id !== blockId))
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null)
    }
    toast.info('Bloco removido')
  }

  // Mover bloco para cima
  const handleMoveBlockUp = (index: number) => {
    if (index <= 0) return
    updateCurrentBlocks((prev) => {
      const copy = [...prev]
      const temp = copy[index - 1]
      copy[index - 1] = copy[index]
      copy[index] = temp
      return copy
    })
  }

  // Mover bloco para baixo
  const handleMoveBlockDown = (index: number) => {
    updateCurrentBlocks((prev) => {
      if (index >= prev.length - 1) return prev
      const copy = [...prev]
      const temp = copy[index + 1]
      copy[index + 1] = copy[index]
      copy[index] = temp
      return copy
    })
  }

  // Alternar status desativado de um bloco (toggle disabled)
  const handleToggleBlockDisabled = (blockId: string) => {
    updateCurrentBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, disabled: !b.disabled } : b)),
    )
  }

  // Formatação real da toolbar (ênfase/alinhamento/fonte) aplicada ao bloco selecionado
  const handleApplyFormat = (format: string) => {
    if (!selectedBlockId) {
      toast.info('Selecione um bloco primeiro para aplicar a formatação')
      return
    }
    const target = currentBlocks.find((b) => b.id === selectedBlockId)
    if (!target) return
    const nextStyles = applyBlockFormat(target.blockStyles, format)
    if (!nextStyles) return
    updateCurrentBlocks((prev) =>
      prev.map((b) => (b.id === selectedBlockId ? { ...b, blockStyles: nextStyles } : b)),
    )
    toast.success('Formatação aplicada ao bloco selecionado')
  }

  // Abrir modal de importação de documento direcionado a um bloco específico ou módulo
  const handleOpenDocumentImport = (blockId?: string) => {
    setImportTargetBlockId(blockId || null)
    setDocumentImportModalOpen(true)
  }

  // Colar conteúdo da área de transferência em um bloco
  const handlePasteIntoBlock = async (blockId: string) => {
    try {
      const text = await navigator.clipboard?.readText?.()
      if (!text || !text.trim()) {
        toast.warning('A área de transferência está vazia ou sem texto legível.')
        return
      }
      const trimmed = text.trim()
      updateCurrentBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== blockId) return b
          if (b.type === 'paragraph' || b.type === 'quote') {
            return { ...b, content: b.content ? `${b.content}\n\n${trimmed}` : trimmed }
          }
          if (b.type === 'heading') {
            const lines = trimmed.split('\n').filter(Boolean)
            return {
              ...b,
              title: lines[0] || trimmed,
              subtitle: lines.slice(1).join(' ') || b.subtitle,
            }
          }
          if (b.type === 'list') {
            const newItems = trimmed
              .split('\n')
              .map((l) => l.replace(/^[•\-*0-9.]+\s*/, '').trim())
              .filter(Boolean)
            return { ...b, listItems: [...(b.listItems || []), ...newItems] }
          }
          if (b.type === 'callout') {
            return {
              ...b,
              calloutText: b.calloutText ? `${b.calloutText}\n${trimmed}` : trimmed,
            }
          }
          if (b.type === 'assignment') {
            return {
              ...b,
              assignmentInstructions: b.assignmentInstructions
                ? `${b.assignmentInstructions}\n${trimmed}`
                : trimmed,
            }
          }
          if (b.type === 'video' || b.type === 'image' || b.type === 'audio') {
            if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
              return { ...b, url: trimmed }
            }
            return { ...b, caption: trimmed }
          }
          return { ...b, content: trimmed }
        }),
      )
      toast.success('Conteúdo colado no bloco com sucesso!')
    } catch (err) {
      console.warn('Erro ao acessar área de transferência:', err)
      toast.info('Utilize Ctrl+V / Cmd+V dentro do campo para colar seu texto.')
    }
  }

  // Concluir importação de documento no bloco ou módulo
  const handleApplyExtractedDocument = (data: ExtractedLessonContent) => {
    if (importTargetBlockId) {
      // Importa para dentro do bloco selecionado
      updateCurrentBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== importTargetBlockId) return b
          const text = data.contentHtml ? data.contentHtml.replace(/<[^>]*>?/gm, '').trim() : ''
          if (b.type === 'heading') {
            return {
              ...b,
              title: data.title || b.title,
              subtitle: data.description || b.subtitle,
            }
          }
          if (b.type === 'paragraph' || b.type === 'quote') {
            return { ...b, content: text || b.content }
          }
          if (b.type === 'list') {
            const items = text
              .split('\n')
              .map((l) => l.replace(/^[•\-*0-9.]+\s*/, '').trim())
              .filter(Boolean)
            return { ...b, listItems: items.length > 0 ? items : b.listItems }
          }
          return { ...b, content: text || b.content }
        }),
      )
      toast.success(`Conteúdo de "${data.sourceFileName || 'documento'}" importado para o bloco!`)
    } else {
      // Importa para o módulo: cria título e parágrafo/blocos
      if (data.title) {
        insertBlock({
          type: 'heading',
          level: 2,
          title: data.title,
          subtitle: data.description || 'Importado de arquivo externo',
        })
      }
      if (data.contentHtml) {
        const text = data.contentHtml.replace(/<[^>]*>?/gm, '').trim()
        if (text) {
          insertBlock({
            type: 'paragraph',
            content: text,
          })
        }
      }
      toast.success(
        `Documento "${data.sourceFileName || 'externo'}" importado com sucesso para o módulo!`,
      )
    }
    setDocumentImportModalOpen(false)
    setImportTargetBlockId(null)
  }

  // Converte blocos em Markdown para exportação
  const buildBlocksMarkdown = (blocks: MagicAuthorBlock[]): string => {
    return blocks
      .filter((b) => !b.disabled)
      .map((b) => {
        if (b.type === 'heading') {
          const hashes = '#'.repeat(b.level || 2)
          return `${hashes} ${b.title || ''}\n${b.subtitle ? `*${b.subtitle}*\n` : ''}`
        }
        if (b.type === 'paragraph') return `${b.content || ''}\n`
        if (b.type === 'quote') return `> ${b.content || ''}\n> — *${b.quoteAuthor || ''}*\n`
        if (b.type === 'list') {
          return (
            (b.listItems || [])
              .map((it, idx) => (b.listType === 'ordered' ? `${idx + 1}. ${it}` : `- ${it}`))
              .join('\n') + '\n'
          )
        }
        if (b.type === 'code')
          return `\`\`\`${b.codeLanguage || ''}\n${b.codeSnippet || ''}\n\`\`\`\n`
        if (b.type === 'image' && b.url) return `![${b.caption || 'Imagem'}](${b.url})\n`
        if (b.type === 'cta') return `[${b.ctaLabel || 'Acessar'}](${b.ctaUrl || '#'})\n`
        if (b.type === 'table' && b.tableData) {
          const h = `| ${b.tableData.headers.join(' | ')} |`
          const sep = `| ${b.tableData.headers.map(() => '---').join(' | ')} |`
          const r = b.tableData.rows.map((row) => `| ${row.join(' | ')} |`).join('\n')
          return `${h}\n${sep}\n${r}\n`
        }
        return ''
      })
      .filter(Boolean)
      .join('\n\n')
  }

  // ===== Google Drive / Google Agenda (conectores de conta própria do usuário) =====
  const [driveConnected, setDriveConnected] = useState<boolean | null>(null)
  const [isSavingToDrive, setIsSavingToDrive] = useState(false)
  const [calendarPanelOpen, setCalendarPanelOpen] = useState(false)
  const [embedLinkUrl, setEmbedLinkUrl] = useState('')
  const [embedLinkLabel, setEmbedLinkLabel] = useState('')
  const [lessonTags, setLessonTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [isSavingTags, setIsSavingTags] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    listConnectors()
      .then((cs) => {
        if (cancelled) return
        const drive = cs.find((c) => c.toolkit === 'googledrive')
        setDriveConnected(!!drive && drive.status === 'connected')
      })
      .catch(() => {
        if (!cancelled) setDriveConnected(false)
      })
    return () => {
      cancelled = true
    }
  }, [open])

  useEffect(() => {
    if (activeCtLabsTab === 'tags') {
      const t = (targetLesson as any)?.tags
      setLessonTags(Array.isArray(t) ? t.filter((x: any) => typeof x === 'string') : [])
    }
  }, [activeCtLabsTab, targetLesson])

  // Salva a aula atual (blocos consolidados em HTML) no Google Drive do usuário (pasta MudarCurso)
  const handleSaveLessonToDrive = async () => {
    const blocks = moduleBlocksMap[activeModuleId] || []
    const html = buildBlocksHtml(blocks)
    setIsSavingToDrive(true)
    try {
      const res = await uploadEditorDocumentToDrive({
        title: `${currentCourseTitle || currentCourseSlug || courseSlug || 'MudarCurso'} - ${
          activeModule.title || 'Licao'
        }`,
        activeSpace: 'word',
        html,
      })
      if (res.notConnected) {
        setDriveConnected(false)
        toast.error(
          'Conta Google não conectada. Use "Conectar sua conta Google" para autorizar o Drive.',
        )
        return
      }
      if (!res.success) throw new Error(res.error || 'Falha ao salvar no Google Drive')
      toast.success(
        `Aula "${activeModule.title || 'sem título'}" salva no Google Drive (pasta MudarCurso)!`,
        { description: `Arquivo: ${res.fileName}` },
      )
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao salvar a aula no Google Drive')
    } finally {
      setIsSavingToDrive(false)
    }
  }

  // Insere bloco real de link (usado pelas abas SCORM e Links)
  const handleInsertEmbedLink = () => {
    const url = embedLinkUrl.trim()
    if (!url) return
    insertBlock({
      type: 'cta',
      ctaLabel:
        embedLinkLabel.trim() ||
        (activeCtLabsTab === 'scorm' ? 'Abrir Pacote SCORM' : 'Acessar material'),
      ctaUrl: url,
    })
    setEmbedLinkUrl('')
    setEmbedLinkLabel('')
    toast.success('Bloco de link inserido no conteúdo da aula!')
    setActiveCtLabsTab('conteudo')
  }

  // Grava as tags no registro real da aula (updateClassroomLesson)
  const handleSaveLessonTags = async () => {
    if (!targetLesson) return
    setIsSavingTags(true)
    try {
      await updateClassroomLesson(targetLesson.id, { tags: lessonTags } as any)
      toast.success('Tags salvas na aula!')
    } catch (err: any) {
      toast.error(err?.message || 'Falha ao salvar tags da aula')
    } finally {
      setIsSavingTags(false)
    }
  }

  // Exportar Aula completa (HTML e Markdown baixáveis)
  const handleExportLesson = () => {
    const blocks = moduleBlocksMap[activeModuleId] || []
    const html = buildBlocksHtml(blocks)
    const md = buildBlocksMarkdown(blocks)

    const blobHtml = new Blob([html], { type: 'text/html;charset=utf-8' })
    const linkHtml = document.createElement('a')
    linkHtml.href = URL.createObjectURL(blobHtml)
    linkHtml.download = `${activeModule.title || 'licao'}.html`
    linkHtml.click()

    const blobMd = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const linkMd = document.createElement('a')
    linkMd.href = URL.createObjectURL(blobMd)
    linkMd.download = `${activeModule.title || 'licao'}.md`
    linkMd.click()

    toast.success('Lição exportada com sucesso em HTML e Markdown!')
  }

  // Converte blocos do MagicAuthor em HTML consolidado legível
  const buildBlocksHtml = (blocks: MagicAuthorBlock[]): string => {
    return blocks
      .filter((b) => !b.disabled)
      .map((b) => {
        if (b.type === 'heading') return `<h2>${b.title || ''}</h2><p>${b.subtitle || ''}</p>`
        if (b.type === 'paragraph') {
          const styleHtml = getBlockStylesHtml(b.blockStyles)
          return `<p${styleHtml}>${b.content || ''}</p>`
        }
        if (b.type === 'quote')
          return `<blockquote>${b.content || ''} — ${b.quoteAuthor || ''}</blockquote>`
        if (b.type === 'list') {
          const items = (b.listItems || []).map((i) => `<li>${i}</li>`).join('')
          return b.listType === 'ordered' ? `<ol>${items}</ol>` : `<ul>${items}</ul>`
        }
        if (b.type === 'video' && b.url) return `<p><a href="${b.url}">Vídeo da Aula</a></p>`
        if (b.type === 'image' && b.url) return `<img src="${b.url}" alt="${b.caption || ''}" />`
        if (b.type === 'quiz' && b.quizTitle) return `<p><strong>Quiz:</strong> ${b.quizTitle}</p>`
        if (b.type === 'assignment' && b.assignmentTitle)
          return `<p><strong>Atividade Prática:</strong> ${b.assignmentTitle}</p>`
        if (b.type === 'poll' && b.pollQuestion)
          return `<p><strong>Enquete:</strong> ${b.pollQuestion}</p>`
        return ''
      })
      .filter(Boolean)
      .join('\n')
  }

  // Estima duração em minutos a partir da quantidade e tipos de blocos
  const estimateBlocksDuration = (blocks: MagicAuthorBlock[]): number => {
    if (!blocks || blocks.length === 0) return 15
    let mins = 5
    for (const b of blocks) {
      if (b.type === 'video' || b.type === 'magicvideo') mins += 10
      else if (b.type === 'quiz' || b.type === 'assignment') mins += 8
      else if (b.type === 'paragraph' || b.type === 'heading') mins += 2
      else mins += 1
    }
    return Math.min(Math.max(mins, 10), 60)
  }

  // Ação de Criar / Atualizar Home do Curso consolidada
  const [isCreatingCourseHome, setIsCreatingCourseHome] = useState(false)

  const handleCreateOrUpdateCourseHome = async () => {
    setIsCreatingCourseHome(true)
    try {
      // 1. Salva todos os blocos e aulas primeiro
      await handleSaveAll(false)

      // 2. Busca ou monta a configuração da Home
      const currentHeader = await getCourseHeaderSettings(
        'course_informatica_header',
        currentCourseSlug || 'domine-informatica',
      )

      const realModulesCount = effectiveModules.length
      const realLessonsCount = Math.max(lessons.length, realModulesCount * 2)

      const consolidatedHomePayload: CourseHeaderSettings = {
        ...currentHeader,
        title:
          currentCourseTitle ||
          currentHeader?.title ||
          activeModule?.title ||
          'Informática Essencial',
        subtitle:
          currentHeader?.subtitle ||
          'Formação completa, prática e modular com metodologia do básico ao avançado.',
        badge_text: currentHeader?.badge_text || 'Formação Completa',
        modulesCount: realModulesCount,
        lessonsCount: realLessonsCount,
        hoursCount: currentHeader?.hoursCount || Math.max(40, realModulesCount * 4),
        xpReward: currentHeader?.xpReward || realModulesCount * 50,
        layout_conf: {
          show_hero: true,
          show_stats: true,
          show_interactive_chips: true,
          hero_primary_action: 'iniciar_curso',
          hero_chips: ['podcaste', 'mapa_mente', 'magic_video'],
          modules_numbered_grid: true,
          palette_preset: 'violet_pink',
          border_radius: 'rounded-[24px]',
          ...(currentHeader?.layout_conf || {}),
        },
      }

      await saveCourseHeaderSettings(
        consolidatedHomePayload,
        'course_informatica_header',
        currentCourseSlug || 'domine-informatica',
      )

      onSaveCourseHome?.(consolidatedHomePayload)
      toast.success('Home do Curso criada e consolidada com sucesso no padrão moderno!')

      // Fecha o editor e redireciona para a Sala de Aula no modo moderno
      onClose()
      if (onNavigateToCourseHome) {
        onNavigateToCourseHome()
      }
    } catch (err) {
      console.error('Erro ao criar/atualizar Home do Curso:', err)
      toast.error('Erro ao consolidar Home do Curso. Tente novamente.')
    } finally {
      setIsCreatingCourseHome(false)
    }
  }

  // Salvar no backend (Persistência real em course_customizations + classroom_lessons vinculadas + contadores reais)
  const handleSaveAll = async (closeOnComplete = true) => {
    setIsSaving(true)
    let targetLessonSavedPayload: any = null

    try {
      // 1. Persistir o mapa de blocos dos módulos em course_customizations
      await saveCourseModuleBlocks(moduleBlocksMap, 'domine-informatica')

      // Extrair blocos do módulo ativo ou da targetLesson
      const currentActiveBlocks = moduleBlocksMap[activeModuleId] || []
      const currentActiveHtml = buildBlocksHtml(currentActiveBlocks)

      // Extrair possíveis tarefas de atividades/laboratório e questões de quiz inseridas nos blocos
      const quizBlocks = currentActiveBlocks.filter((b) => b.type === 'quiz')
      const assignmentBlocks = currentActiveBlocks.filter((b) => b.type === 'assignment')

      let extractedQuizConfig: any = null
      if (quizBlocks.length > 0) {
        const questions: any[] = []
        quizBlocks.forEach((qb) => {
          if (Array.isArray(qb.quizQuestions)) {
            qb.quizQuestions.forEach((q) => questions.push(q))
          }
        })
        if (questions.length > 0) {
          extractedQuizConfig = {
            enabled: true,
            passing_score_percent: 80,
            questions,
          }
        }
      }

      let extractedLabConfig: any = null
      if (assignmentBlocks.length > 0) {
        const tasks = assignmentBlocks.map((ab, idx) => ({
          id: `task_ma_${idx + 1}`,
          title: ab.assignmentTitle || `Tarefa ${idx + 1}`,
          instruction: ab.assignmentInstructions || (ab as any).assignmentDescription || '',
          expected_result: 'Conclusão validada pelo MagicAuthor',
          points: Math.round(100 / assignmentBlocks.length),
        }))

        extractedLabConfig = {
          enabled: true,
          title: assignmentBlocks[0].assignmentTitle || 'Laboratório Prático MagicAuthor',
          description:
            assignmentBlocks[0].assignmentInstructions ||
            (assignmentBlocks[0] as any).assignmentDescription ||
            '',
          instructions: 'Execute os passos práticos descritos no laboratório do MagicAuthor.',
          estimated_minutes: 25,
          tasks,
        }
      }

      // Se foi aberto com targetLesson específico, salva diretamente na aula alvo primeiro
      if (targetLesson && targetLesson.id) {
        try {
          const updateData: any = {
            content: currentActiveHtml || targetLesson.content || '',
          }
          if (extractedLabConfig) {
            updateData.lab_config = extractedLabConfig
          }
          if (extractedQuizConfig) {
            updateData.quiz_config = extractedQuizConfig
          }

          // Se a aula não tiver tags ou para registrar a procedência MagicAuthor
          const existingTags = Array.isArray(targetLesson.tags) ? [...targetLesson.tags] : []
          if (!existingTags.includes('MagicAuthor')) {
            existingTags.push('MagicAuthor')
            updateData.tags = existingTags
          }

          await updateClassroomLessonFull(targetLesson.id, updateData)

          targetLessonSavedPayload = {
            lessonId: targetLesson.id,
            contentHtml: updateData.content,
            labConfig: extractedLabConfig || targetLesson.lab_config,
            quizConfig: extractedQuizConfig || targetLesson.quiz_config,
            title: targetLesson.title,
            description: targetLesson.description,
          }
        } catch (targetSaveErr) {
          console.warn('Aviso ao sincronizar aula alvo no MagicAuthor:', targetSaveErr)
        }
      }

      // 2. PARA CADA módulo com blocos: garantir aula em classroom_lessons vinculada por module_id
      const defaultCourseId =
        (effectiveModules[0] as any)?.course ||
        (effectiveModules[0] as any)?.course_id ||
        'rquat03qlyrt9pz'

      for (const mod of effectiveModules) {
        const modKey = mod.id || `mod-${mod.order}`
        const modBlocks = moduleBlocksMap[modKey] || []
        if (modBlocks.length === 0) continue

        const consolidatedHtml = buildBlocksHtml(modBlocks)
        const estimatedDur = estimateBlocksDuration(modBlocks)

        // Derivar título da aula do primeiro bloco de heading ou do próprio módulo
        const firstHeading = modBlocks.find((b) => b.type === 'heading' && b.title?.trim())
        const derivedTitle =
          firstHeading?.title?.trim() ||
          mod.title?.replace(/^M\d+:\s*/, '').trim() ||
          `Aula Prática - ${mod.title}`

        const derivedDesc =
          firstHeading?.subtitle?.trim() ||
          mod.description?.trim() ||
          'Conteúdo didático estruturado no MagicAuthor.'

        // Localizar se já existe aula vinculada a este módulo
        const existingLesson =
          (targetLesson && (targetLesson as any).module_id === mod.id ? targetLesson : null) ||
          lessons.find(
            (l) =>
              (l as any).module_id === mod.id ||
              ((mod as any).order &&
                l.track === 'Informática' &&
                ((mod.order <= 10 &&
                  (l.order === (mod.order - 1) * 2 + 1 || l.order === (mod.order - 1) * 2 + 2)) ||
                  (mod.order === 11 && l.order >= 21 && l.order <= 24))),
          )

        if (existingLesson) {
          // Atualiza conteúdo consolidado, module_id garantido e duração
          try {
            const currentTags = Array.isArray(existingLesson.tags) ? [...existingLesson.tags] : []
            if (!currentTags.includes('MagicAuthor')) {
              currentTags.push('MagicAuthor')
            }
            await updateClassroomLessonFull(existingLesson.id, {
              content: consolidatedHtml || existingLesson.content || '',
              module_id: mod.id,
              duration_minutes: existingLesson.duration_minutes || estimatedDur,
              tags: currentTags,
            })
          } catch (upErr) {
            console.warn(`Aviso ao atualizar aula existente ${existingLesson.id}:`, upErr)
          }
        } else {
          // Criar nova aula correspondente em classroom_lessons vinculada ao módulo
          try {
            const newCreated = await createClassroomLessonForModule({
              title: derivedTitle,
              description: derivedDesc,
              duration_minutes: estimatedDur,
              track: 'Informática',
              course_id: (mod as any).course || defaultCourseId,
              module_id: mod.id,
              content: consolidatedHtml,
            })
            if (newCreated && newCreated.id) {
              await updateClassroomLessonFull(newCreated.id, { tags: ['MagicAuthor'] }).catch(
                () => {},
              )
            }
          } catch (crErr) {
            console.warn(`Aviso ao criar aula para o módulo ${mod.id}:`, crErr)
          }
        }
      }

      // 3. Atualizar modulesCount e lessonsCount do header (course_settings) com as contagens REAIS pós-salvamento
      try {
        const currentHeader = await getCourseHeaderSettings(
          'course_informatica_header',
          'domine-informatica',
        )
        const realModulesCount = effectiveModules.length
        // Contagem real estimada: aulas existentes + novos módulos que ganharam aulas
        const realLessonsCount = Math.max(lessons.length, realModulesCount * 2)

        await saveCourseHeaderSettings(
          {
            ...currentHeader,
            modulesCount: realModulesCount,
            lessonsCount: realLessonsCount,
          },
          'course_informatica_header',
          'domine-informatica',
        )
      } catch (headerErr) {
        console.warn('Aviso ao sincronizar contadores reais no cabeçalho:', headerErr)
      }

      // 4. Marca o curso como "Publicado" ao concluir a personalização/finalizar edição
      try {
        const primaryCourseId =
          (activeModule as any).course || (activeModule as any).course_id || defaultCourseId
        if (primaryCourseId) {
          await setCoursePublishedStatus(primaryCourseId, true)
        }
      } catch (pubErr) {
        console.warn('Aviso ao marcar curso publicado no MagicAuthor:', pubErr)
      }

      toast.success('Curso publicado e alterações salvas com sucesso! 🎉', {
        description: 'O curso agora está visível para os alunos com o botão Iniciar Curso.',
      })
      onSave?.(targetLessonSavedPayload)
      if (closeOnComplete) {
        onClose()
      }
    } catch (err) {
      console.error('Erro ao salvar blocos do MagicAuthor:', err)
      toast.error('Erro ao salvar alterações no servidor. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const hasNextModule = activeModuleIndex < effectiveModules.length - 1
  const hasPrevModule = activeModuleIndex > 0

  const handleNextModule = async () => {
    // Salva silenciosamente o módulo antes de avançar
    await handleSaveAll(false)
    if (hasNextModule) {
      setActiveModuleIndex((prev) => prev + 1)
      toast.info(`Navegando para o Módulo ${activeModuleIndex + 2}`)
    } else {
      toast.success('Você concluiu a edição de todos os módulos!')
      onClose()
    }
  }

  const handlePrevModule = async () => {
    await handleSaveAll(false)
    if (hasPrevModule) {
      setActiveModuleIndex((prev) => prev - 1)
    }
  }

  const handleCopyBlocks = () => {
    setCopied(true)
    const blocksText = currentBlocks
      .map((b, idx) => {
        if (b.type === 'heading') return `# ${b.title || ''}\n${b.subtitle || ''}`
        if (b.type === 'paragraph') return b.content || ''
        if (b.type === 'quote') return `> "${b.content || ''}" — ${b.quoteAuthor || ''}`
        if (b.type === 'list') {
          return (b.listItems || [])
            .map((li, i) => (b.listType === 'ordered' ? `${i + 1}. ${li}` : `• ${li}`))
            .join('\n')
        }
        if (b.type === 'divider') return '---'
        if (b.type === 'divider-title') return `--- ${b.dividerTitle || ''} ---`
        if (b.type === 'video') return `[Vídeo: ${b.url || ''}]`
        if (b.type === 'image') return `[Imagem: ${b.url || ''}]`
        if (b.type === 'audio') return `[Áudio: ${b.url || ''}]`
        return ''
      })
      .filter(Boolean)
      .join('\n\n')

    const payload = `${activeModule.title}\n\n${blocksText}`
    navigator.clipboard?.writeText?.(payload)
    toast.success('Copiado!', {
      description: 'Texto do módulo copiado para a área de transferência.',
    })
    setTimeout(() => setCopied(false), 2000)
  }

  // GERAÇÃO COM IA (Motor turbo_ai_generator / generateAILessonContent com parâmetros da Edição Avançada)
  const handleGenerateWithAI = async (mode: 'text' | 'topics', customPrompt?: string) => {
    if (aiGeneratingMode) return // Bloqueia cliques rápidos duplicados
    const promptText = (customPrompt || aiPrompt).trim()
    if (!promptText) {
      toast.warning('Digite uma instrução para a IA gerar o conteúdo.')
      return
    }

    setAiGeneratingMode(mode)
    setAiError(null)

    try {
      // Parâmetros avançados configurados pelo admin_master
      const toneMap: Record<string, string> = {
        didatico: 'Didático & Prático (com analogias e exemplos da rotina)',
        direto: 'Direto ao ponto, objetivo e sem rodeios',
        inspirador: 'Inspirador e motivador para aceleração profissional',
        tecnico: 'Técnico e preciso com terminologia profissional correta',
        descontraido: 'Descontraído, acessível e conversacional',
      }
      const lengthMap: Record<string, string> = {
        curto: 'curto (1 a 2 parágrafos objetivos)',
        medio: 'médio (3 a 4 seções com checklist prático)',
        detalhado: 'detalhado e aprofundado (guia completo passo a passo)',
      }

      const advPromptContext = [
        advancedConfig.aiSystemInstructions
          ? `Diretriz Oficial: ${advancedConfig.aiSystemInstructions}`
          : '',
        `Tom: ${toneMap[advancedConfig.aiTone] || advancedConfig.aiTone}`,
        `Público-Alvo: ${advancedConfig.aiAudienceLevel}`,
        `Idioma: ${advancedConfig.aiLanguage || 'pt-BR'}`,
        `Extensão desejada: ${lengthMap[advancedConfig.aiContentLength] || advancedConfig.aiContentLength}`,
        `Instrução de criação: ${promptText}`,
        `Formato: ${mode === 'topics' ? 'Tópicos didáticos com títulos e passos práticos' : 'Texto didático corrido e explicativo'}`,
      ]
        .filter(Boolean)
        .join('. ')

      const result = await generateTurboLessonContent({
        lesson_title: `${activeModule.title} - ${promptText}`,
        content_type: mode === 'topics' ? 'roteiro' : 'resumo',
        additional_context: advPromptContext,
      })

      const rawContent = result.content || ''

      // Inserir os blocos gerados no ponto de inserção
      if (mode === 'topics') {
        // Divide o texto por tópicos se houver separação por linhas numeradas ou títulos (# / número)
        const parts = rawContent
          .split(/\n(?=(?:[0-9]+\.|#{1,3}\s))/g)
          .map((p) => p.trim())
          .filter(Boolean)

        if (parts.length > 1) {
          parts.forEach((part, pIdx) => {
            const lines = part.split('\n').filter(Boolean)
            const topicTitle = (lines[0] || `Tópico ${pIdx + 1}`).replace(/^[#0-9.\-:\s]+/, '')
            const topicBody = lines.slice(1).join('\n') || part

            insertBlock({
              type: 'heading',
              level: 2,
              title: topicTitle || `Tópico ${pIdx + 1}`,
              subtitle: `Orientações práticas de ${activeModule.title}`,
            })
            insertBlock({
              type: 'paragraph',
              content: topicBody,
            })
          })
        } else {
          // Fallback estruturado
          insertBlock({
            type: 'heading',
            level: 2,
            title: `Tópico: ${promptText}`,
            subtitle: `Diretrizes essenciais do módulo ${activeModule.title}`,
          })
          insertBlock({
            type: 'paragraph',
            content: rawContent || 'Explicação prática gerada pelo motor Turbo IA.',
          })
        }
        toast.success('Tópicos gerados com IA inseridos com sucesso!')
      } else {
        // Texto explicativo corrido
        insertBlock({
          type: 'heading',
          level: 2,
          title: promptText,
          subtitle: 'Conteúdo didático gerado com inteligência artificial',
        })
        insertBlock({
          type: 'paragraph',
          content: rawContent || 'Explicação didática detalhada gerada pela IA.',
        })
        toast.success('Texto gerado por IA inserido!')
      }

      setAiPrompt('')
      setAiPopoverOpen(false)
      // Telemetria fire-and-forget (nunca bloqueia a ação do usuário)
      void logMagicAuthorUsage(
        'modulo_gerado_turbo',
        `${activeModule.title || 'Módulo'} — ${mode === 'topics' ? 'tópicos' : 'texto'}: ${promptText.slice(0, 120)}`,
      )
    } catch (err: any) {
      console.error('Falha na geração de conteúdo por IA:', err)
      const msg = err?.message || 'Falha na comunicação com o motor de IA. Verifique sua conexão.'
      setAiError(msg)
      toast.error('Erro ao gerar conteúdo por IA.')
    } finally {
      setAiGeneratingMode(null)
    }
  }

  // ===== IA Avançada CtLabs — Completar Módulos & Aulas =====
  // Gera as 4 seções didáticas (Introdução, Teoria, Prática, Exercícios) reusando o motor
  // turbo-ai do MagicAuthor (generateTurboLessonContent). Retorna null em falha => estado honesto.
  const handleCtLabsGenerateSections = useCallback(
    async (lessonTitle: string, moduleTitle: string): Promise<CtLabsGeneratedSections | null> => {
      try {
        const toneMap: Record<string, string> = {
          didatico: 'Didático & Prático (com analogias e exemplos da rotina)',
          direto: 'Direto ao ponto, objetivo e sem rodeios',
          inspirador: 'Inspirador e motivador para aceleração profissional',
          tecnico: 'Técnico e preciso com terminologia profissional correta',
          descontraido: 'Descontraído, acessível e conversacional',
        }
        const advPromptContext = [
          advancedConfig.aiSystemInstructions
            ? `Diretriz Oficial: ${advancedConfig.aiSystemInstructions}`
            : '',
          `Tom: ${toneMap[advancedConfig.aiTone] || advancedConfig.aiTone}`,
          `Público-Alvo: ${advancedConfig.aiAudienceLevel}`,
          `Idioma: ${advancedConfig.aiLanguage || 'pt-BR'}`,
          `Curso: ${currentCourseTitle || currentCourseSlug || courseSlug}`,
          `Módulo: ${moduleTitle}`,
          `Instrução: Gere conteúdo didático completo para a aula "${lessonTitle}" dividido claramente em 4 seções com os títulos "Introdução", "Teoria", "Prática" e "Exercícios" (use exatamente esses 4 títulos de seção em linhas próprias, no formato ## Introdução etc.).`,
        ]
          .filter(Boolean)
          .join('. ')

        const result = await generateTurboLessonContent({
          lesson_title: lessonTitle,
          content_type: 'aula_completa',
          additional_context: advPromptContext,
        })

        const raw = (result?.content || '').trim()
        if (!raw) return null

        // Divide o conteúdo gerado nas 4 seções esperadas (markdown ## ou ###)
        const grab = (names: string[]): string => {
          for (const name of names) {
            const re = new RegExp(
              `^#{0,4}\\s*${name}\\s*$([\\s\\S]*?)(?=^#{0,4}\\s*(?:Introdução|Teoria|Prática|Exercícios)\\s*$|$)`,
              'im',
            )
            const m = raw.match(re)
            if (m && m[1] && m[1].trim()) return m[1].trim()
          }
          return ''
        }

        const sections: CtLabsGeneratedSections = {
          introduction: grab(['Introdução']),
          theory: grab(['Teoria', 'Desenvolvimento Técnico']),
          practice: grab(['Prática', 'Checklist Prático']),
          exercise: grab(['Exercícios', 'Exercício', 'Atividade']),
        }

        // Se a IA não respeitou as seções, distribui o texto integral na Introdução
        if (
          !sections.introduction &&
          !sections.theory &&
          !sections.practice &&
          !sections.exercise
        ) {
          sections.introduction = raw
        }
        return sections
      } catch (err) {
        console.error('[CtLabs] Erro ao gerar conteúdo IA:', err)
        return null
      }
    },
    [advancedConfig, currentCourseTitle, currentCourseSlug, courseSlug],
  )

  // Grava o conteúdo aprovado (revisão humana) em UMA aula específica, sem tocar nas outras
  const handleCtLabsApproveLesson = async (lessonId: string, html: string) => {
    const lesson = lessons.find((l) => l.id === lessonId)
    if (!lesson) {
      toast.error('Aula não encontrada neste curso.')
      return
    }
    try {
      const existingTags = Array.isArray(lesson.tags) ? [...lesson.tags] : []
      if (!existingTags.includes('MagicAuthor')) existingTags.push('MagicAuthor')

      await updateClassroomLesson(lessonId, {
        content: html,
        published: true,
        tags: existingTags,
      })

      // Sincroniza os blocos do módulo correspondente para a auditoria e o editor refletirem
      const modId = (lesson as any).module_id as string | undefined
      if (modId && moduleBlocksMap[modId]) {
        setModuleBlocksMap((prev) => ({
          ...prev,
          [modId]: [
            {
              id: generateBlockId(),
              type: 'heading',
              level: 2,
              title: lesson.title || 'Aula',
              subtitle: 'Conteúdo completado via IA Avançada CtLabs',
            },
            {
              id: generateBlockId(),
              type: 'paragraph',
              content: htmlToBlockLines(html).join('\n') || 'Conteúdo gerado pela IA.',
            },
          ],
        }))
      }

      toast.success(`Aula "${lesson.title}" completada e publicada com sucesso!`)
      onSave?.({
        lessonId,
        contentHtml: html,
        title: lesson.title,
        description: lesson.description,
      })
    } catch (err) {
      console.error('[CtLabs] Erro ao salvar aula aprovada:', err)
      throw err
    }
  }

  // Adicionar Módulo a partir de Modelo ou em Branco
  const handleCreateModuleFromTemplate = async (template?: ModuleTemplateRecord) => {
    try {
      const nextOrder = effectiveModules.length + 1
      const defaultTitle = template?.name || `Novo Módulo ${nextOrder}`
      const defaultDesc =
        template?.description ||
        'Defina o objetivo pedagógico e adicione blocos didáticos nesta aula.'

      const courseId =
        (activeModule as any).course || (activeModule as any).course_id || 'rquat03qlyrt9pz'
      let newModRecord: CourseModuleRecord | null = null

      try {
        newModRecord = await createCourseModule({
          course: courseId,
          title: defaultTitle,
          description: defaultDesc,
          order: nextOrder,
          icon: template?.icon || '✨',
          badge_label: template?.badge_label || `Módulo ${nextOrder}`,
          tecnica_text: template?.tecnica_text || '',
          mercado_text: template?.mercado_text || '',
          portfolio_text: template?.portfolio_text || '',
        })
      } catch (backendErr) {
        console.warn('Fallback local ao criar módulo no backend:', backendErr)
        newModRecord = {
          id: `mod-local-${Date.now()}`,
          course: courseId,
          title: defaultTitle,
          slug: `modulo-${Date.now()}`,
          description: defaultDesc,
          icon: template?.icon || '✨',
          badge_label: template?.badge_label || `Módulo ${nextOrder}`,
          tecnica_text: template?.tecnica_text || '',
          mercado_text: template?.mercado_text || '',
          portfolio_text: template?.portfolio_text || '',
          order: nextOrder,
          created: new Date().toISOString(),
          updated: new Date().toISOString(),
        } as CourseModuleRecord
      }

      if (newModRecord) {
        const modKey = newModRecord.id || `mod-${nextOrder}`
        setLocalModules((prev) => [...prev, newModRecord!])

        // Injeta os blocos do template ou blocos padrão
        const injectedBlocks: MagicAuthorBlock[] =
          template && Array.isArray(template.blocks) && template.blocks.length > 0
            ? template.blocks.map((b) => ({
                ...b,
                id: generateBlockId(),
              }))
            : [
                {
                  id: generateBlockId(),
                  type: 'heading',
                  level: 1,
                  title: newModRecord.title,
                  subtitle: newModRecord.description,
                },
                {
                  id: generateBlockId(),
                  type: 'paragraph',
                  content:
                    'Escreva aqui o conteúdo inicial desta nova aula ou utilize os menus da barra inferior.',
                },
              ]

        setModuleBlocksMap((prev) => ({
          ...prev,
          [modKey]: injectedBlocks,
        }))

        // Seleciona o novo módulo ativo
        setActiveModuleIndex(effectiveModules.length)
        setAddModuleMenuOpen(false)
        setModuleTemplateGalleryOpen(false)
        toast.success(
          template
            ? `Módulo "${defaultTitle}" criado a partir do modelo com ${injectedBlocks.length} blocos!`
            : `Módulo "${defaultTitle}" criado com sucesso!`,
        )
      }
    } catch (err: any) {
      console.error('Erro ao adicionar módulo:', err)
      toast.error('Erro ao adicionar novo módulo.')
    }
  }

  // Fluxo em branco legado mantido
  const handleAddNewModule = () => handleCreateModuleFromTemplate()

  // Vincular Quiz existente ao módulo
  const handleLinkExistingQuiz = async (quiz: QuizRecord) => {
    try {
      const qQuestions = await listQuizQuestions(quiz.id)
      const mappedQuestions = qQuestions.map((q) => ({
        id: q.id,
        statement: q.statement,
        options: q.options || [],
        correct_option: q.correct_option,
        explanation: q.explanation || '',
      }))

      insertBlock({
        type: 'quiz',
        quizId: quiz.id,
        quizTitle: quiz.title,
        quizXpReward: quiz.xp_reward || 25,
        quizQuestions:
          mappedQuestions.length > 0
            ? mappedQuestions
            : [
                {
                  id: `q_${Date.now()}_1`,
                  statement: 'Qual o principal benefício abordado nesta aula?',
                  options: [
                    { id: 'a', text: 'Maior agilidade e precisão nos resultados' },
                    { id: 'b', text: 'Complexidade desnecessária' },
                    { id: 'c', text: 'Apenas teoria sem aplicação' },
                    { id: 'd', text: 'Nenhuma das alternativas' },
                  ],
                  correct_option: 'a',
                  explanation: 'A alternativa correta sintetiza a proposta de valor do método.',
                },
              ],
      })
      setEvaluationsPopoverOpen(false)
      toast.success(`Quiz "${quiz.title}" vinculado com sucesso!`)
    } catch (err) {
      console.error('Erro ao vincular quiz:', err)
      toast.error('Não foi possível carregar as questões do quiz.')
    }
  }

  if (!open) return null

  if (experienceMode === 'brain') {
    return (
      <MagicAuthorBrainExperience
        open={open}
        onClose={onClose}
        lessons={lessons}
        modules={effectiveModules}
        canCreateContent={perms.canCreateContent}
        courseTitle={currentCourseTitle || currentCourseSlug || courseSlug || ''}
        courseSlug={currentCourseSlug}
        targetLessonId={targetLesson?.id}
        onOpenLegacyEditor={() => setExperienceMode('blocks')}
        onSaveLessonToCourse={(title, htmlContent) => {
          if (onSave) {
            onSave({
              title,
              contentHtml: htmlContent,
            })
          }
        }}
      />
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/40 backdrop-blur-md text-foreground animate-in fade-in duration-200 overflow-hidden dark:bg-slate-950/80">
      {/* 1. BARRA SUPERIOR FIXA / STICKY NO ESTILO CTLABS: MagicAuthor + Exportar + Salvar */}
      <header className="h-16 border-b border-violet-100 bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-30 overflow-hidden dark:border-violet-900/40 dark:bg-slate-950/90">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="flex items-center justify-center h-10 w-10 rounded-xl text-white shadow-lg shrink-0"
            style={{
              backgroundColor: advancedConfig.accentColor || '#6B03ED',
            }}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-800 dark:text-white flex items-center gap-1.5 min-w-0">
                <span className="shrink-0">{advancedConfig.headerTitle || 'MagicAuthor'}</span>
                <span
                  title={
                    targetLesson
                      ? `Aula: ${targetLesson.title}`
                      : `Projeto CtLabs · ${activeModule.title}`
                  }
                  className="shrink-0 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border bg-violet-600 text-white max-w-[140px] sm:max-w-[260px] truncate whitespace-nowrap"
                >
                  {targetLesson
                    ? `Aula: ${targetLesson.title}`
                    : `Projeto CtLabs · ${activeModule.title}`}
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-muted-foreground hidden sm:block truncate max-w-[340px]">
              {advancedConfig.headerSubtitle ||
                'Editor pedagógico completo com estúdio avançado de IA e modelos educacionais'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 overflow-hidden">
          {/* Botão Exportar (HTML/Markdown) */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportLesson}
            className="text-xs font-bold border-violet-300 text-violet-800 hover:bg-violet-50 rounded-xl shadow-2xs gap-1.5 transition-all dark:bg-slate-900 dark:border-violet-700 dark:text-violet-200"
            title="Exportar aula em HTML e Markdown"
          >
            <Download className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span className="hidden sm:inline">Exportar</span>
          </Button>

          {/* Botão Compartilhar Curso */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShareCourseModalOpen(true)}
            className="text-xs font-bold bg-white/90 border-violet-200 text-violet-800 hover:bg-violet-50 rounded-xl shadow-2xs gap-1.5 transition-all dark:bg-slate-900 dark:border-violet-700 dark:text-violet-200 hidden sm:flex"
            title="Compartilhar link da lição"
          >
            <Share2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>Compartilhar</span>
          </Button>

          {/* Botão Voltar para Modo Segundo Cérebro */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setExperienceMode('brain')}
            className="text-xs font-bold border-violet-300 bg-violet-50 text-violet-900 hover:bg-violet-100 rounded-xl shadow-2xs gap-1.5 transition-all dark:bg-violet-950/70 dark:border-violet-600 dark:text-violet-200"
            title="Voltar ao modo Segundo Cérebro (Genspark)"
          >
            <Sparkles className="h-3.5 w-3.5 text-violet-700 dark:text-violet-300" />
            <span className="hidden sm:inline">Segundo Cérebro</span>
          </Button>

          {/* Botão Edição Avançada (admin_master) */}
          {isMasterAdmin && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEdicaoAvancadaModalOpen(true)}
              className="text-xs font-bold border-violet-300 bg-violet-50 text-violet-900 hover:bg-violet-100 rounded-xl shadow-2xs gap-1.5 transition-all dark:bg-violet-950/70 dark:border-violet-600 dark:text-violet-200 hidden md:flex"
              title="Abrir configurações avançadas"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-violet-700 dark:text-violet-300" />
              <span>Avançado</span>
            </Button>
          )}

          {/* Ações Google (conta própria do usuário): Salvar no Drive + Google Agenda */}
          {driveConnected === false ? (
            <ConnectorButton
              toolkit="googledrive"
              name="conta Google"
              className="shrink-0 [&>button]:max-w-[150px] [&>button]:h-8 [&>button]:px-3 [&>button]:text-xs [&>button]:font-bold [&>button]:rounded-xl [&>button]:border-violet-300 [&>button]:text-violet-800 [&>button]:hover:bg-violet-50 [&>button]:dark:bg-slate-900 [&>button]:dark:border-violet-700 [&>button]:dark:text-violet-200 [&>a]:hidden [&>p]:hidden"
            />
          ) : (
            <Button
              size="sm"
              disabled={isSavingToDrive}
              onClick={handleSaveLessonToDrive}
              className="text-xs font-bold border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-xl shadow-2xs gap-1.5 transition-all dark:bg-emerald-950/70 dark:border-emerald-700 dark:text-emerald-200 hidden sm:flex"
              title="Salvar a aula atual como documento na pasta MudarCurso do seu Google Drive"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{isSavingToDrive ? 'Enviando...' : 'Salvar no Drive'}</span>
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => setCalendarPanelOpen(true)}
            className="text-xs font-bold border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100 rounded-xl shadow-2xs gap-1.5 transition-all dark:bg-blue-950/70 dark:border-blue-700 dark:text-blue-200 hidden sm:flex"
            title="Agendar revisão da aula e ver compromissos na sua Google Agenda"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Google Agenda</span>
          </Button>

          {/* Botão Salvar Principal (Idêntico ao botão Salvar roxo da captura) */}
          <Button
            size="sm"
            disabled={isSaving}
            onClick={() => handleSaveAll(true)}
            className="bg-violet-700 hover:bg-violet-800 text-white font-black text-xs px-4 rounded-xl shadow-md gap-1.5"
            title="Salvar alterações no backend e sincronizar com o portal"
          >
            <Check className="h-3.5 w-3.5 stroke-[3]" />
            <span>{isSaving ? 'Salvando...' : 'Salvar'}</span>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-xl"
            title="Fechar"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* BARRA DE ABAS NO ESTILO CTLABS:
          Conteúdo, Apresentação, Importar, IA, Vídeo, Quiz, SCORM, Links, Mídia, Tags, Modelos, Lab Aulas, Notas
      */}
      <div className="relative w-full bg-slate-50 dark:bg-slate-900 border-b border-violet-100 dark:border-violet-900/40 px-3 py-1 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 select-none z-10">
        {[
          { id: 'conteudo', label: 'Conteúdo', icon: '📝' },
          { id: 'apresentacao', label: 'Apresentação', icon: '🎨' },
          { id: 'importar', label: 'Importar', icon: '📎' },
          { id: 'ia', label: 'IA', icon: '✨' },
          { id: 'video', label: 'Vídeo', icon: '🎬' },
          { id: 'quiz', label: 'Quiz', icon: '❓' },
          { id: 'scorm', label: 'SCORM', icon: '📦' },
          { id: 'links', label: 'Links', icon: '🔗' },
          { id: 'midia', label: 'Mídia', icon: '🖼️' },
          { id: 'tags', label: 'Tags', icon: '🏷️' },
          { id: 'modelos', label: 'Modelos', icon: '📐' },
          { id: 'lab_aulas', label: 'Lab Aulas', icon: '🎓' },
          { id: 'notas', label: 'Notas', icon: '📝' },
          { id: 'ia_avancada', label: 'IA Avançada', icon: '🧪' },
        ].map((tab) => {
          const isActive = activeCtLabsTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCtLabsTab(tab.id as any)}
              className={`h-8 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-slate-800 text-violet-700 dark:text-violet-300 shadow-2xs border border-violet-200 dark:border-violet-700'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* TOOLBAR SUPERIOR NO ESTILO CTLABS (desfazer, formatações, inserir, toggles desktop/tablet/mobile) */}
      <MagicAuthorToolbar
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onPreview={() => setPreviewOpen(true)}
        onInsertClick={() => setSlashMenuOpen(true)}
        onExport={handleExportLesson}
        deviceMode={deviceMode}
        onChangeDeviceMode={setDeviceMode}
        onQuickInsert={(type, payload) => {
          insertBlock({
            type: type as any,
            ...(payload || {}),
          })
          setActiveCtLabsTab('conteudo')
        }}
        onApplyFormat={handleApplyFormat}
      />

      {/* Painel Google Agenda: eventos reais na agenda do usuário conectado */}
      <GoogleCalendarPanelModal
        open={calendarPanelOpen}
        onOpenChange={setCalendarPanelOpen}
        currentTitle={`${activeModule.title || 'Aula'} - ${
          currentCourseTitle || currentCourseSlug || courseSlug || 'MudarCurso'
        }`}
        activeSpace="magic-author"
      />

      {/* ÁREA PRINCIPAL: Sidebar Esquerda de Módulos + Área Central com Hero Lilás e Conteúdo */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* MENU LATERAL DE MÓDULOS À ESQUERDA (com navegação funcional e botão "+ Adicionar Módulo") */}
        <aside className="w-64 sm:w-72 border-r border-violet-100 bg-white/90 backdrop-blur-sm flex flex-col shrink-0 overflow-y-auto hidden md:flex dark:border-violet-900/30 dark:bg-slate-900/80">
          <div className="p-4 border-b border-violet-100 dark:border-violet-900/30 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Módulos do Curso ({effectiveModules.length || 1})
            </span>
          </div>
          <div className="p-3 space-y-1.5 flex-1">
            {effectiveModules.map((m, idx) => {
              const isActive = idx === activeModuleIndex
              const modKey = m.id || `mod-${m.order || idx + 1}`
              const count = (moduleBlocksMap[modKey] || []).length

              return (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveModuleIndex(idx)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 select-none',
                    isActive
                      ? 'bg-violet-100/90 border border-violet-300 text-violet-900 shadow-xs dark:bg-gradient-to-r dark:from-violet-600/30 dark:to-pink-500/20 dark:border-violet-500/50 dark:text-white dark:shadow-sm dark:ring-1 dark:ring-violet-500/50'
                      : 'hover:bg-violet-50/70 text-slate-700 border border-transparent dark:hover:bg-slate-800/60 dark:text-slate-300',
                  )}
                >
                  <span className="text-lg shrink-0 mt-0.5">{m.icon || '📚'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase">
                        Módulo {idx + 1}
                      </span>
                      <span className="text-[9px] font-medium text-slate-500 bg-violet-50 border border-violet-100 px-1.5 py-0.2 rounded dark:text-slate-400 dark:bg-slate-800/80 dark:border-transparent">
                        {count} {count === 1 ? 'bloco' : 'blocos'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate leading-tight text-slate-800 dark:text-white/90 mt-0.5">
                      {m.title}
                    </p>
                  </div>
                </button>
              )
            })}

            {/* Botão "+ Adicionar Módulo" com menu de escolha: A partir de Modelo vs Criar do Zero */}
            <Popover open={addModuleMenuOpen} onOpenChange={setAddModuleMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="w-full mt-2 p-3 rounded-xl border border-dashed border-violet-300 hover:border-violet-500 hover:bg-violet-50 text-violet-700 dark:border-violet-500/50 dark:hover:border-violet-400 dark:hover:bg-violet-950/40 dark:text-violet-300 dark:hover:text-white transition-all flex items-center justify-center gap-2 text-xs font-bold shadow-xs group"
                >
                  <Plus className="h-4 w-4 text-violet-500 dark:text-violet-400 group-hover:scale-110 transition-transform" />
                  <span>+ Adicionar Módulo</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="center"
                className="w-64 p-2 rounded-2xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800 shadow-xl space-y-1 z-50"
              >
                <button
                  type="button"
                  onClick={() => {
                    setAddModuleMenuOpen(false)
                    setModuleTemplateGalleryOpen(true)
                  }}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/50 flex items-center gap-2.5 text-xs font-bold text-violet-900 dark:text-violet-200 transition"
                >
                  <span className="p-1.5 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">A partir de um Modelo</p>
                    <p className="text-[10px] text-muted-foreground font-normal">
                      Grade estruturada com blocos prontos
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAddModuleMenuOpen(false)
                    void handleCreateModuleFromTemplate()
                  }}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/50 flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 transition"
                >
                  <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">Criar do Zero</p>
                    <p className="text-[10px] text-muted-foreground font-normal">
                      Módulo em branco com introdução básica
                    </p>
                  </div>
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </aside>

        {/* ÁREA CENTRAL ROLÁVEL COM EXIBIÇÃO CONFORME ABA ATIVA CTLABS */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-50 dark:bg-slate-950 pb-28 relative">
          {/* MENU "/" POPOVER FLUTUANTE CTLABS */}
          {slashMenuOpen && (
            <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/40 backdrop-blur-xs p-4">
              <MagicAuthorSlashMenu
                searchFilter={slashMenuSearch}
                onSelect={(item: SlashBlockItem) => {
                  insertBlock({
                    type: item.blockType,
                    ...(item.defaultPayload || {}),
                  })
                  setSlashMenuOpen(false)
                  setSlashMenuSearch('')
                  toast.success(`Bloco "${item.label}" inserido!`)
                }}
                onClose={() => {
                  setSlashMenuOpen(false)
                  setSlashMenuSearch('')
                }}
              />
            </div>
          )}

          {/* ABA: IA (ESTÚDIO AVANÇADO DE IMAGENS E CONTEÚDO) */}
          {activeCtLabsTab === 'ia' && (
            <div className="flex-1 overflow-y-auto py-6">
              <MagicAuthorAiStudio
                moduleTitle={activeModule.title}
                moduleDescription={activeModule.description}
                onInsertBlocks={(blocks) => insertMultipleBlocks(blocks)}
              />
            </div>
          )}

          {/* ABA: IA AVANÇADA CTLABS — COMPLETAR MÓDULOS & AULAS (AUDITORIA + REVISÃO HUMANA) */}
          {activeCtLabsTab === 'ia_avancada' && (
            <div className="flex-1 overflow-y-auto p-4 pb-24 sm:p-6 max-w-3xl w-full mx-auto pb-28">
              <CtLabsAiAdvancedPanel
                modules={effectiveModules}
                lessons={lessons}
                courseId={(activeModule as any).course || (activeModule as any).course_id || ''}
                courseTitle={currentCourseTitle || currentCourseSlug || courseSlug || ''}
                lessonTitle={targetLesson?.title || activeModule.title || ''}
                moduleTitle={activeModule.title || ''}
                onGenerateLessonContent={handleCtLabsGenerateSections}
                onApproveLesson={handleCtLabsApproveLesson}
              />
            </div>
          )}

          {/* ABA: MODELOS EDUCACIONAIS (12 MODELOS CTLABS COM VER/APLICAR) */}
          {activeCtLabsTab === 'modelos' && (
            <div className="flex-1 overflow-y-auto py-6">
              <MagicAuthorEducationalModels
                onApplyModel={(blocks) => handleApplyEducationalModel(blocks)}
              />
            </div>
          )}

          {/* ABA: IMPORTAR ARQUIVO (12 FORMATOS CTLABS + GOOGLE DRIVE) */}
          {activeCtLabsTab === 'importar' && (
            <div className="flex-1 overflow-y-auto py-6 space-y-4">
              <MagicAuthorImport onInsertBlocks={(blocks) => insertMultipleBlocks(blocks)} />
              <div className="max-w-3xl mx-auto px-4">
                <MagicAuthorDriveImport
                  moduleTitle={activeModule.title}
                  onInsertBlocks={(blocks) => insertMultipleBlocks(blocks)}
                />
              </div>
            </div>
          )}

          {/* ABA: VÍDEO */}
          {activeCtLabsTab === 'video' && (
            <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto space-y-4">
              <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>🎬</span>
                <span>Vídeos da Aula</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <h4 className="font-bold text-sm">MagicVideo com Avatar IA</h4>
                  <p className="text-xs text-muted-foreground">
                    Apresentador virtual sincronizado com slides pedagógicos e narração TTS.
                  </p>
                  <Button
                    type="button"
                    onClick={() => setMagicVideoModalOpen(true)}
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
                  >
                    Abrir Estúdio MagicVideo
                  </Button>
                </div>
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
                  <h4 className="font-bold text-sm">Vídeo Embed (YouTube / Vimeo / Drive)</h4>
                  <p className="text-xs text-muted-foreground">
                    Insira qualquer link de vídeo externo para execução imediata no player.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      insertBlock({
                        type: 'video',
                        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                        caption: 'Vídeo da Aula Prática',
                      })
                      setActiveCtLabsTab('conteudo')
                    }}
                    className="font-bold text-xs rounded-xl border-violet-300 text-violet-700"
                  >
                    Inserir Bloco de Vídeo
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ABA: QUIZ */}
          {activeCtLabsTab === 'quiz' && (
            <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto space-y-4">
              <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>❓</span>
                <span>Quiz & Avaliações da Aula</span>
              </h3>
              <div className="p-6 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Crie avaliações formativas com feedback imediato e recompensa de XP.
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      insertBlock({
                        type: 'quiz',
                        quizTitle: `Quiz: ${activeModule.title}`,
                        quizXpReward: 50,
                        quizQuestions: [
                          {
                            id: 'q1',
                            statement: 'Qual a principal vantagem da metodologia adotada?',
                            options: [
                              { id: 'a', text: 'Prática direta orientada ao mercado.' },
                              { id: 'b', text: 'Apenas leitura teórica sem exercícios.' },
                            ],
                            correct_option: 'a',
                            explanation: 'O foco no artefato e portfólio assegura a fixação.',
                          },
                        ],
                      })
                      setActiveCtLabsTab('conteudo')
                    }}
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
                  >
                    Inserir Quiz de Avaliação
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setActiveCtLabsTab('ia')}
                    className="font-bold text-xs rounded-xl border-violet-300 text-violet-700"
                  >
                    Gerar Quiz via IA
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ABA: SCORM / LINKS — inserir bloco de link real (pacote SCORM ou link externo) */}
          {(activeCtLabsTab === 'scorm' || activeCtLabsTab === 'links') && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-4">
              <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>{activeCtLabsTab === 'scorm' ? '📦' : '🔗'}</span>
                <span>{activeCtLabsTab === 'scorm' ? 'Pacote SCORM' : 'Links Externos'}</span>
              </h3>
              <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {activeCtLabsTab === 'scorm'
                    ? 'Informe a URL do pacote/aula SCORM hospedada externamente. Um bloco de acesso será inserido na aula e aberto pelo aluno no player.'
                    : 'Insira um bloco de link/CTA com rótulo e destino. O aluno acessa pelo player da aula.'}
                </p>
                <div>
                  <label
                    htmlFor="magic-author-link-label"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Rótulo do link
                  </label>
                  <Input
                    id="magic-author-link-label"
                    value={embedLinkLabel}
                    onChange={(e) => setEmbedLinkLabel(e.target.value)}
                    placeholder={
                      activeCtLabsTab === 'scorm' ? 'Abrir Pacote SCORM' : 'Acessar material'
                    }
                    className="h-10 text-xs rounded-xl"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label
                    htmlFor="magic-author-link-url"
                    className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
                  >
                    URL de destino
                  </label>
                  <Input
                    id="magic-author-link-url"
                    type="url"
                    value={embedLinkUrl}
                    onChange={(e) => setEmbedLinkUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-10 text-xs rounded-xl"
                    autoComplete="off"
                  />
                </div>
                <Button
                  type="button"
                  disabled={!embedLinkUrl.trim()}
                  onClick={handleInsertEmbedLink}
                  className="min-h-11 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
                >
                  Inserir bloco de link
                </Button>
              </div>
            </div>
          )}

          {/* ABA: TAGS — etiquetas reais gravadas no registro da aula */}
          {activeCtLabsTab === 'tags' && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-4">
              <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>🏷️</span>
                <span>Tags da Aula</span>
              </h3>
              {targetLesson ? (
                <div className="p-5 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 space-y-3">
                  <p className="text-xs text-muted-foreground">
                    Etiquetas salvas no registro da aula{' '}
                    <strong>{targetLesson.title || 'sem título'}</strong>.
                  </p>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const v = tagInput.trim()
                      if (!v) return
                      if (!lessonTags.includes(v)) setLessonTags([...lessonTags, v])
                      setTagInput('')
                    }}
                    className="flex gap-2"
                  >
                    <Input
                      id="magic-author-tag-input"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="Nova tag (ex.: revisão, prova final)"
                      className="h-10 text-xs rounded-xl flex-1"
                      autoComplete="off"
                    />
                    <Button
                      type="submit"
                      className="min-h-11 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
                    >
                      Adicionar
                    </Button>
                  </form>
                  {lessonTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {lessonTags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold dark:bg-violet-950/40 dark:border-violet-800 dark:text-violet-300"
                        >
                          {t}
                          <button
                            type="button"
                            aria-label={`Remover tag ${t}`}
                            onClick={() => setLessonTags(lessonTags.filter((x) => x !== t))}
                            className="h-6 w-6 rounded-full flex items-center justify-center text-violet-500 hover:text-violet-800 dark:hover:text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">Nenhuma tag ainda.</p>
                  )}
                  <Button
                    type="button"
                    disabled={isSavingTags}
                    onClick={handleSaveLessonTags}
                    className="min-h-11 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
                  >
                    {isSavingTags ? 'Salvando...' : 'Salvar Tags na Aula'}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <div className="h-16 w-16 rounded-3xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center text-2xl shadow-xs">
                    🏷️
                  </div>
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Tags são gravadas por aula. Abra o MagicAuthor a partir de uma aula específica
                    (Editor Avançado de Aula) para editar as etiquetas.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveCtLabsTab('conteudo')}
                    className="min-h-11 text-xs font-bold rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50"
                  >
                    Voltar para o Editor de Conteúdo
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ABA: LAB AULAS — lista real de aulas com abertura no player */}
          {activeCtLabsTab === 'lab_aulas' && (
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 max-w-3xl w-full mx-auto space-y-3">
              <h3 className="text-lg font-black text-slate-800 dark:text-white flex items-center gap-2">
                <span>🎓</span>
                <span>Aulas do Lab ({lessons.length})</span>
              </h3>
              {lessons.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                  <p className="text-xs text-muted-foreground max-w-sm">
                    Nenhuma aula criada ainda para este curso.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveCtLabsTab('conteudo')}
                    className="min-h-11 text-xs font-bold rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50"
                  >
                    Criar conteúdo da aula
                  </Button>
                </div>
              ) : (
                lessons.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-white truncate">
                        {l.title || 'Aula sem título'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {(l as any).description || 'Sem descrição'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onOpenRealPlayer?.(l)}
                      className="min-h-11 shrink-0 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
                    >
                      Abrir
                    </Button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* OUTRAS ABAS COM ESTADO AMIGÁVEL ("Em breve") */}
          {['apresentacao', 'midia', 'notas'].includes(activeCtLabsTab) && (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3 my-auto">
              <div className="h-16 w-16 rounded-3xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center text-2xl shadow-xs">
                🚀
              </div>
              <h3 className="text-base font-black text-slate-800 dark:text-white capitalize">
                Aba {activeCtLabsTab.replace('_', ' ')}
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Este recurso está integrado na suíte CtLabs. Use as abas <strong>Conteúdo</strong>,{' '}
                <strong>IA</strong>, <strong>Modelos</strong> e <strong>Importar</strong> para
                configurar sua aula.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveCtLabsTab('conteudo')}
                className="min-h-11 text-xs font-bold rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50"
              >
                Voltar para o Editor de Conteúdo
              </Button>
            </div>
          )}

          {/* ABA: CONTEÚDO (PADRÃO) COM VISUALIZAÇÃO RESPONSIVA CONFORME DEVICE MODE */}
          {activeCtLabsTab === 'conteudo' && (
            <>
              {/*
                HERO COM COMPENSAÇÃO DE ALTURA (PADDING-TOP) E TRUNCAMENTO ELEGANTE
              */}
              <div className="relative overflow-hidden bg-gradient-to-br from-purple-700 via-violet-800 to-fuchsia-700 px-6 sm:px-10 pt-10 sm:pt-14 md:pt-16 pb-12 sm:pb-16 text-white shadow-xl shrink-0">
                {/* Ondulações decorativas suaves de fundo */}
                <div className="pointer-events-none absolute inset-0 opacity-15 overflow-hidden">
                  <svg
                    className="absolute w-full h-full"
                    viewBox="0 0 1440 320"
                    preserveAspectRatio="none"
                  >
                    <path
                      fill="#ffffff"
                      fillOpacity="1"
                      d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,165.3C960,149,1056,171,1152,181.3C1248,192,1344,192,1392,192L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                    />
                  </svg>
                </div>

                <div className="relative z-10 max-w-4xl mx-auto space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-xs">
                      Módulo {activeModuleIndex + 1} de {effectiveModules.length || 1}
                    </span>
                    <span className="text-xs font-bold text-purple-200">
                      {effectiveModules.length > 0
                        ? `${effectiveModules.length} Módulos Totais`
                        : 'Editor de Módulo'}
                    </span>
                    {activeModule.icon && (
                      <span className="text-sm px-2 py-0.5 rounded-full bg-purple-900/40 border border-purple-400/30">
                        {activeModule.icon}
                      </span>
                    )}
                  </div>

                  {/* Título sempre visível com truncamento elegante */}
                  <h2
                    className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white drop-shadow-md break-words line-clamp-2 leading-tight"
                    title={activeModule.title}
                  >
                    {activeModule.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-purple-100/90 max-w-2xl font-medium leading-relaxed line-clamp-2">
                    {activeModule.description ||
                      'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior ou o menu "/".'}
                  </p>
                </div>
              </div>

              {/* ÁREA DE CONTEÚDO DOS BLOCOS REAIS EDITÁVEIS */}
              <div
                className={`w-full mx-auto px-4 sm:px-8 py-6 space-y-6 flex-1 transition-all ${
                  deviceMode === 'mobile'
                    ? 'max-w-sm'
                    : deviceMode === 'tablet'
                      ? 'max-w-xl'
                      : 'max-w-4xl'
                }`}
              >
                <div className="bg-white rounded-2xl border border-violet-100 p-5 space-y-4 shadow-sm dark:bg-slate-900/60 dark:border-violet-900/40">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
                      <span>📝</span>
                      <span>Blocos do Módulo ({currentBlocks.length})</span>
                    </h3>
                    <div className="flex items-center gap-2">
                      {/* Ação: Gerar Quiz a partir dos blocos de texto do módulo */}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isGeneratingQuiz || isLoadingBlocks}
                        onClick={() => void handleGenerateQuizFromBlocks()}
                        className="min-h-[44px] text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/40"
                      >
                        {isGeneratingQuiz ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        ) : (
                          <ListChecks className="h-3.5 w-3.5 mr-1.5 text-violet-500" />
                        )}
                        <span>{isGeneratingQuiz ? 'Gerando...' : 'Gerar Quiz'}</span>
                      </Button>
                      {/* Ação: Exportar módulo em PDF (janela de impressão) */}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isExportingPdf || isLoadingBlocks}
                        onClick={handleExportModulePdf}
                        className="min-h-[44px] text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/40"
                      >
                        {isExportingPdf ? (
                          <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                        ) : (
                          <FileDown className="h-3.5 w-3.5 mr-1.5 text-violet-500" />
                        )}
                        <span>Exportar PDF</span>
                      </Button>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground dark:text-slate-400">
                    {selectedBlockId
                      ? 'Novo bloco entrará abaixo do selecionado'
                      : 'Novo bloco entrará ao final do conteúdo'}
                  </span>

                  {/* LISTA DE BLOCOS RENDERIZADOS OU SKELETON DO CARREGADOR */}
                  {isLoadingBlocks ? (
                    <div className="py-4 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-300">
                        <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                        <span>Carregando blocos didáticos do MagicAuthor...</span>
                      </div>
                      <LabSkeleton variant="cards" count={3} />
                    </div>
                  ) : currentBlocks.length === 0 ? (
                    <div className="p-8 rounded-xl border border-dashed border-violet-200 dark:border-violet-900/40 text-center space-y-3">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                        Nenhum bloco neste módulo ainda.
                      </p>
                      <p className="text-xs text-muted-foreground dark:text-slate-400 max-w-md mx-auto">
                        Utilize os botões &quot;Texto&quot;, &quot;Divisores&quot;,
                        &quot;Mídias&quot; na barra inferior ou importe um documento existente.
                      </p>
                      <div className="pt-2 flex items-center justify-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenDocumentImport()}
                          className="text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                        >
                          <span>📥 Importar Arquivo</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setModuleTemplateGalleryOpen(true)}
                          className="text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                        >
                          <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-500" />
                          <span>Carregar Modelo</span>
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {/* Divisor antes do primeiro bloco */}
                      <InsertBetweenBlockDivider
                        index={0}
                        onInsertBlock={(tpl) => insertBlockAt(0, tpl)}
                        enabledBlocks={courseBlocksConfig}
                      />

                      {currentBlocks.map((blk, idx) => {
                        const blkType = (blk.type || 'paragraph') as keyof CourseEnabledBlocksConfig
                        const blkDisabled = !isBlockTypeEnabled(blkType)

                        return (
                          <React.Fragment key={blk.id}>
                            <MagicAuthorBlockItem
                              block={blk}
                              index={idx}
                              total={currentBlocks.length}
                              isSelected={selectedBlockId === blk.id}
                              onSelect={() => setSelectedBlockId(blk.id)}
                              onChange={(updated) => handleUpdateBlock(blk.id, updated)}
                              onMoveUp={() => handleMoveBlockUp(idx)}
                              onMoveDown={() => handleMoveBlockDown(idx)}
                              onDelete={() => handleDeleteBlock(blk.id)}
                              moduleTitle={
                                currentCourseTitle || courseTitle
                                  ? `${currentCourseTitle || courseTitle} — ${activeModule.title}`
                                  : activeModule.title
                              }
                              courseTitle={currentCourseTitle || courseTitle || ''}
                              isDisabled={blkDisabled}
                              onToggleDisabled={() => handleToggleBlockDisabled(blk.id)}
                              onImportContent={() => handleOpenDocumentImport(blk.id)}
                              onPasteContent={() => void handlePasteIntoBlock(blk.id)}
                            />

                            {/* Divisor entre blocos e após o último */}
                            <InsertBetweenBlockDivider
                              index={idx + 1}
                              onInsertBlock={(tpl) => insertBlockAt(idx + 1, tpl)}
                              enabledBlocks={courseBlocksConfig}
                            />
                          </React.Fragment>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* ITEM 2: NAVEGAÇÃO EM PÍLULA ÚNICA NO RODAPÉ DIREITO COM STATUS DO MÓDULO À ESQUERDA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 pb-2 border-t border-violet-900/30">
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                    <span className="inline-block h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                    <span>
                      Módulo atual:{' '}
                      <strong className="text-violet-300 font-bold">{activeModuleIndex + 1}</strong>{' '}
                      de {effectiveModules.length || 1}
                      {activeModule.title ? ` · ${activeModule.title}` : ''}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    {hasPrevModule && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrevModule}
                        disabled={isSaving}
                        className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/90 hover:bg-slate-800 hover:text-white text-slate-300 text-xs font-bold gap-1.5 transition-all shadow-xs"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Módulo Anterior</span>
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      disabled={isSaving}
                      onClick={handleNextModule}
                      className={cn(
                        'h-8 px-4 rounded-xl text-xs font-black shadow-md gap-1.5 transition-all',
                        hasNextModule
                          ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white shadow-violet-600/20'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20',
                      )}
                    >
                      <span>{hasNextModule ? 'Próximo Módulo' : 'Concluir Edição'}</span>
                      {hasNextModule ? (
                        <ChevronRight className="h-3.5 w-3.5" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {/* ITEM 3: BARRA INFERIOR COM POPOVERS ATIVOS E HISTÓRICO UNDO/REDO */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] px-2 pointer-events-auto w-max max-w-[95vw] overflow-x-auto no-scrollbar mx-auto inset-x-0 sm:left-1/2 sm:-translate-x-1/2">
        <div className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 border border-violet-800/60 shadow-2xl backdrop-blur-xl text-white overflow-x-auto no-scrollbar">
          {/* Botões Desfazer e Refazer */}
          <Button
            variant="ghost"
            size="icon"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Desfazer (Ctrl+Z)"
            className="h-8 w-8 rounded-xl hover:bg-violet-800/40 text-slate-300 hover:text-white disabled:opacity-30 shrink-0"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Refazer (Ctrl+Shift+Z)"
            className="h-8 w-8 rounded-xl hover:bg-violet-800/40 text-slate-300 hover:text-white disabled:opacity-30 shrink-0"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>

          <div className="h-4 w-px bg-violet-800/60 mx-0.5 shrink-0" />

          {/* Popover AI/IA: Geração com IA real e bloqueio anti-duplicidade */}
          {advancedConfig.visibleTools?.ai !== false && (
            <Popover open={aiPopoverOpen} onOpenChange={setAiPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                    aiPopoverOpen
                      ? 'bg-violet-800/60 text-white shadow-xs'
                      : 'hover:bg-violet-800/40 text-violet-300',
                  )}
                >
                  <Wand2 className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  <span>AI/IA</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                sideOffset={14}
                align="center"
                collisionPadding={16}
                className="w-80 sm:w-96 p-4 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-700 text-white shadow-2xl z-50 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-violet-900/40">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-violet-600/20 text-violet-300">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-black text-white">Assistente de Conteúdo IA</p>
                      <p className="text-[10px] text-violet-300">
                        Tom {advancedConfig.aiTone} · Nível {advancedConfig.aiAudienceLevel} ·
                        Extensão {advancedConfig.aiContentLength}
                      </p>
                    </div>
                  </div>
                  {isMasterAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setAiPopoverOpen(false)
                        setEdicaoAvancadaModalOpen(true)
                      }}
                      className="text-[10px] text-violet-300 hover:text-white underline font-bold"
                    >
                      Editar IA
                    </button>
                  )}
                </div>

                {/* Atalhos Rápidos (Presets configurados pelo Admin Master) */}
                {Array.isArray(advancedConfig.aiPresets) && advancedConfig.aiPresets.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-violet-300 uppercase tracking-wide block">
                      Modelos Rápidos (1 clique):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {advancedConfig.aiPresets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={aiGeneratingMode !== null}
                          onClick={() => {
                            setAiPrompt(preset.prompt)
                            void handleGenerateWithAI(preset.type, preset.prompt)
                          }}
                          className="px-2 py-1 rounded-lg bg-violet-950/80 hover:bg-violet-850 border border-violet-800 text-[10px] font-bold text-violet-200 hover:text-white transition-all flex items-center gap-1 shadow-2xs"
                        >
                          <Sparkles className="h-2.5 w-2.5 text-pink-400" />
                          <span>{preset.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Banner de erro com botão "Tentar de novo" padrão do portal */}
                {aiError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-2.5 space-y-2">
                    <div className="flex items-start gap-2 text-rose-300 text-xs">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                      <p className="text-[11px] leading-tight flex-1">{aiError}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleGenerateWithAI(aiGeneratingMode || 'text')}
                      className="h-6 w-full text-[10px] font-bold border-rose-800 bg-rose-950/80 text-rose-200 hover:bg-rose-900/60 rounded-md"
                    >
                      <RotateCcw className="h-3 w-3 mr-1" /> Tentar de novo
                    </Button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-300">
                    O que você deseja que a IA escreva?
                  </label>
                  <Textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={
                      advancedConfig.aiDefaultPromptPlaceholder ||
                      'Ex: Explique este tópico com passo a passo prático e checklist...'
                    }
                    rows={3}
                    disabled={aiGeneratingMode !== null}
                    className="w-full text-xs bg-slate-950/80 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {/* 1. Gerar Texto com IA */}
                  <Button
                    type="button"
                    size="sm"
                    disabled={aiGeneratingMode !== null || !aiPrompt.trim()}
                    onClick={() => handleGenerateWithAI('text')}
                    className="h-8 text-xs font-black bg-gradient-to-r from-violet-600 to-purple-600 hover:opacity-95 text-white rounded-xl shadow-xs"
                  >
                    {aiGeneratingMode === 'text' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                        <span>Gerando...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3.5 w-3.5 mr-1" />
                        <span>Gerar Texto</span>
                      </>
                    )}
                  </Button>

                  {/* 2. Gerar Tópico(s) com IA */}
                  <Button
                    type="button"
                    size="sm"
                    disabled={aiGeneratingMode !== null || !aiPrompt.trim()}
                    onClick={() => handleGenerateWithAI('topics')}
                    className="h-8 text-xs font-black bg-gradient-to-r from-purple-600 to-pink-500 hover:opacity-95 text-white rounded-xl shadow-xs"
                  >
                    {aiGeneratingMode === 'topics' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                        <span>Gerando...</span>
                      </>
                    ) : (
                      <>
                        <List className="h-3.5 w-3.5 mr-1" />
                        <span>Gerar Tópicos</span>
                      </>
                    )}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}

          {/* 1. Popover Texto: Parágrafo, Título/Subtítulo, Citação, Lista Marcadores, Lista Numerada */}
          {advancedConfig.visibleTools?.text !== false &&
            (isBlockTypeEnabled('paragraph') ||
              isBlockTypeEnabled('heading') ||
              isBlockTypeEnabled('quote') ||
              isBlockTypeEnabled('list')) && (
              <Popover open={textPopoverOpen} onOpenChange={setTextPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      textPopoverOpen
                        ? 'bg-violet-800/60 text-white'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Texto</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-slate-800 text-slate-200">📝</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Inserir Bloco de Texto</p>
                        <p className="text-[10px] text-slate-400">Escolha o formato tipográfico</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* Parágrafo */}
                      {isBlockTypeEnabled('paragraph') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'paragraph',
                              content:
                                'Clique para editar este parágrafo com as orientações do módulo...',
                            })
                            setTextPopoverOpen(false)
                            toast.success('Parágrafo inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <AlignLeft className="h-4 w-4 text-violet-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Parágrafo</span>
                            <span className="text-[10px] text-slate-400">
                              Texto padrão com formatação livre
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Título / Subtítulo */}
                      {isBlockTypeEnabled('heading') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'heading',
                              level: 2,
                              title: 'Título da Seção',
                              subtitle: 'Subtítulo explicativo com o objetivo prático',
                            })
                            setTextPopoverOpen(false)
                            toast.success('Título inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <HeadingIcon className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Título / Subtítulo</span>
                            <span className="text-[10px] text-slate-400">
                              Destaque de cabeçalho H1, H2 ou H3
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Citação em Destaque */}
                      {isBlockTypeEnabled('quote') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'quote',
                              content:
                                'O conhecimento prático transforma rotinas e acelera carreiras.',
                              quoteAuthor: 'Metodologia Conectinove 360',
                            })
                            setTextPopoverOpen(false)
                            toast.success('Citação inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Quote className="h-4 w-4 text-amber-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Citação em Destaque</span>
                            <span className="text-[10px] text-slate-400">
                              Blockquote estilizado com autor
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Lista com Marcadores e Numerada */}
                      {isBlockTypeEnabled('list') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'list',
                                listType: 'bullet',
                                listItems: [
                                  'Compreender os conceitos principais',
                                  'Executar a prática orientada no software',
                                  'Revisar o checklist final de entrega',
                                ],
                              })
                              setTextPopoverOpen(false)
                              toast.success('Lista com marcadores inserida!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <List className="h-4 w-4 text-emerald-400 shrink-0" />
                            <div>
                              <span className="font-bold block">Lista com Marcadores</span>
                              <span className="text-[10px] text-slate-400">
                                Itens em tópicos com bullets
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'list',
                                listType: 'ordered',
                                listItems: [
                                  'Passo 1: Preparação do ambiente de trabalho',
                                  'Passo 2: Execução dos comandos principais',
                                  'Passo 3: Validação do resultado final',
                                ],
                              })
                              setTextPopoverOpen(false)
                              toast.success('Lista numerada inserida!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <ListOrdered className="h-4 w-4 text-sky-400 shrink-0" />
                            <div>
                              <span className="font-bold block">Lista Numerada</span>
                              <span className="text-[10px] text-slate-400">
                                Sequência passo a passo ordenada
                              </span>
                            </div>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* 2. Popover Divisores: Linha Simples, Linha Gradiente, Espaço em Branco, Divisor com Título */}
          {advancedConfig.visibleTools?.dividers !== false &&
            (isBlockTypeEnabled('divider') ||
              isBlockTypeEnabled('spacer') ||
              isBlockTypeEnabled('divider_title')) && (
              <Popover open={dividersPopoverOpen} onOpenChange={setDividersPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      dividersPopoverOpen
                        ? 'bg-violet-800/60 text-white'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <Layers className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Divisores</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-slate-800 text-slate-200">➗</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Divisores e Espaçamento</p>
                        <p className="text-[10px] text-slate-400">Quebras visuais entre seções</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* Linha Simples */}
                      {isBlockTypeEnabled('divider') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'divider',
                              dividerVariant: 'simple',
                            })
                            setDividersPopoverOpen(false)
                            toast.success('Linha divisória inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <div className="w-5 flex items-center justify-center">
                            <div className="w-4 border-t border-slate-400" />
                          </div>
                          <div>
                            <span className="font-bold block">Linha Simples</span>
                            <span className="text-[10px] text-slate-400">
                              Separador clássico sutil
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Linha com Gradiente Roxo -> Rosa */}
                      {isBlockTypeEnabled('spacer') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'spacer',
                                dividerVariant: 'gradient',
                              })
                              setDividersPopoverOpen(false)
                              toast.success('Linha gradiente inserida!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <div className="w-5 flex items-center justify-center">
                              <div className="h-1 w-4 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                            </div>
                            <div>
                              <span className="font-bold block text-pink-300">
                                Gradiente Roxo → Rosa
                              </span>
                              <span className="text-[10px] text-slate-400">
                                Padrão visual vibrante da Comunidade
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'spacer',
                                dividerVariant: 'spacer',
                                spacerHeight: 'md',
                              })
                              setDividersPopoverOpen(false)
                              toast.success('Espaçador em branco inserido!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <div className="w-5 flex items-center justify-center">
                              <div className="h-3 w-4 rounded border border-dashed border-slate-400" />
                            </div>
                            <div>
                              <span className="font-bold block">Espaço em Branco (Spacer)</span>
                              <span className="text-[10px] text-slate-400">
                                Respiro vertical ajustável (16px a 64px)
                              </span>
                            </div>
                          </button>
                        </>
                      )}

                      {/* Divisor com Título Centralizado */}
                      {(isBlockTypeEnabled('divider_title') || isBlockTypeEnabled('divider')) && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'divider-title',
                              dividerTitle: 'Nova Seção Prática',
                            })
                            setDividersPopoverOpen(false)
                            toast.success('Divisor com título inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <div className="w-5 flex items-center justify-center font-bold text-[10px] text-violet-400">
                            —T—
                          </div>
                          <div>
                            <span className="font-bold block">Divisor com Título</span>
                            <span className="text-[10px] text-slate-400">
                              Linha com etiqueta de seção no centro
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* 3. Popover Mídias: Imagem por URL, Vídeo Embed, Áudio Embed, Galeria Simples */}
          {advancedConfig.visibleTools?.medias !== false &&
            (isBlockTypeEnabled('image') ||
              isBlockTypeEnabled('video') ||
              isBlockTypeEnabled('audio') ||
              isBlockTypeEnabled('gallery') ||
              isBlockTypeEnabled('embed') ||
              isBlockTypeEnabled('carousel') ||
              isBlockTypeEnabled('magicvideo')) && (
              <Popover open={mediasPopoverOpen} onOpenChange={setMediasPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      mediasPopoverOpen
                        ? 'bg-violet-800/60 text-white'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <Video className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Mídias</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-pink-950/60 text-pink-300">🎬</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Inserir Mídia</p>
                        <p className="text-[10px] text-slate-400">
                          Imagens, vídeos e áudios interativos
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* Imagem por URL */}
                      {isBlockTypeEnabled('image') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'image',
                              url: 'https://img.usecurling.com/p/800/450?q=study',
                              caption: 'Infográfico ou material de apoio do módulo',
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Bloco de imagem inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <ImageIcon className="h-4 w-4 text-violet-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Imagem por URL</span>
                            <span className="text-[10px] text-slate-400">
                              Link direto com legenda editável
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Vídeo Embed */}
                      {isBlockTypeEnabled('video') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'video',
                              url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                              caption: 'Assista à explicação antes de realizar o exercício',
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Bloco de vídeo inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Video className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Vídeo Embed (YouTube/Vimeo)</span>
                            <span className="text-[10px] text-slate-400">
                              Player responsivo automático a partir do link
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Áudio Embed */}
                      {isBlockTypeEnabled('audio') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'audio',
                              url: '',
                              caption: 'Podcast ou narração complementar',
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Bloco de áudio inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Music className="h-4 w-4 text-purple-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Áudio / Podcast Embed</span>
                            <span className="text-[10px] text-slate-400">
                              Player nativo para arquivos MP3 ou streaming
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Galeria Simples */}
                      {isBlockTypeEnabled('gallery') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'gallery',
                              images: [
                                {
                                  url: 'https://img.usecurling.com/p/600/400?q=workspace&sig=1',
                                  caption: 'Tela 1: Configuração',
                                },
                                {
                                  url: 'https://img.usecurling.com/p/600/400?q=desk&sig=2',
                                  caption: 'Tela 2: Execução',
                                },
                              ],
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Galeria de fotos inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <div className="grid grid-cols-2 gap-0.5 w-4 h-4 text-pink-400 shrink-0">
                            <div className="bg-current rounded-xs" />
                            <div className="bg-current rounded-xs" />
                            <div className="bg-current rounded-xs" />
                            <div className="bg-current rounded-xs" />
                          </div>
                          <div>
                            <span className="font-bold block">Galeria Simples (Grid)</span>
                            <span className="text-[10px] text-slate-400">
                              Grade de 2+ imagens com legendas
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Captura 2: Conteúdo Embed Avançado (SlideShare, Spotify, YouTube, etc) */}
                      {isBlockTypeEnabled('embed') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMediasPopoverOpen(false)
                            setEmbedModalOpen(true)
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <span className="font-mono text-violet-400 font-bold">&lt;/&gt;</span>
                          <div>
                            <span className="font-bold block text-violet-300">
                              Inserir Conteúdo Embed
                            </span>
                            <span className="text-[10px] text-slate-400">
                              SlideShare, Spotify, H5P, iframe ou URL direta
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Captura 3: Configurar Carrossel */}
                      {isBlockTypeEnabled('carousel') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMediasPopoverOpen(false)
                            setCarouselModalOpen(true)
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Layers className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block text-pink-300">
                              Configurar Carrossel
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Upload, IA ou URL com 2 estilos e slides reordenáveis
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Captura 1: MagicVideo */}
                      {isBlockTypeEnabled('magicvideo') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMediasPopoverOpen(false)
                            setMagicVideoModalOpen(true)
                          }}
                          className="w-full text-left p-2 rounded-xl bg-gradient-to-r from-violet-950/60 to-fuchsia-950/60 hover:from-violet-900/80 hover:to-fuchsia-900/80 border border-fuchsia-800/40 flex items-center gap-2.5 text-xs text-white transition-all shadow-sm"
                        >
                          <div className="w-5 h-5 rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white shrink-0">
                            <Video className="h-3 w-3" />
                          </div>
                          <div>
                            <span className="font-black block text-fuchsia-300">
                              MagicVideo (Avatar IA)
                            </span>
                            <span className="text-[10px] text-slate-300">
                              Vídeo com apresentador virtual e narração em 4 etapas
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* Popover Interações: Enquete, Aviso/Destaque, Botão/CTA */}
          {advancedConfig.visibleTools?.interactions !== false &&
            (isBlockTypeEnabled('poll') ||
              isBlockTypeEnabled('callout') ||
              isBlockTypeEnabled('cta')) && (
              <Popover open={interactionsPopoverOpen} onOpenChange={setInteractionsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      interactionsPopoverOpen
                        ? 'bg-violet-800/60 text-white shadow-xs'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Interações</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-violet-900/50 text-violet-300">💡</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">
                          Inserir Bloco Interativo
                        </p>
                        <p className="text-[10px] text-slate-400">Engajamento ativo dos alunos</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* 1. Enquete Interativa */}
                      {isBlockTypeEnabled('poll') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'poll',
                              pollQuestion: 'Qual conceito foi mais relevante para você até aqui?',
                              pollOptions: [
                                { id: 'opt_1', text: 'Entendi o raciocínio e a lógica prática' },
                                {
                                  id: 'opt_2',
                                  text: 'Gostei dos atalhos e dicas de produtividade',
                                },
                                { id: 'opt_3', text: 'Preciso praticar mais os exercícios' },
                              ],
                            })
                            setInteractionsPopoverOpen(false)
                            toast.success('Enquete inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <BarChart2 className="h-4 w-4 text-violet-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Enquete Interativa</span>
                            <span className="text-[10px] text-slate-400">
                              Pergunta com 2 a 4 alternativas com votação real
                            </span>
                          </div>
                        </button>
                      )}

                      {/* 2. Aviso / Destaque (Callout) */}
                      {isBlockTypeEnabled('callout') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'callout',
                              calloutVariant: 'info',
                              calloutTitle: 'Dica do Professor Conectinove',
                              calloutText:
                                'Antes de prosseguir, certifique-se de salvar sua planilha ou arquivo de aula na pasta correspondente.',
                            })
                            setInteractionsPopoverOpen(false)
                            toast.success('Bloco de destaque inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <AlertCircle className="h-4 w-4 text-sky-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Aviso / Destaque (Callout)</span>
                            <span className="text-[10px] text-slate-400">
                              Caixa estilizada (informativa, atenção ou sucesso)
                            </span>
                          </div>
                        </button>
                      )}

                      {/* 3. Botão / CTA */}
                      {isBlockTypeEnabled('cta') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'cta',
                              ctaLabel: 'Baixar Arquivo da Aula',
                              ctaUrl: 'https://',
                              ctaDescription: 'Material complementar em formato digital',
                            })
                            setInteractionsPopoverOpen(false)
                            toast.success('Botão CTA inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <ArrowRight className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block text-pink-300">Botão / CTA</span>
                            <span className="text-[10px] text-slate-400">
                              Botão gradiente roxo→rosa com link externo ou material
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* Popover Avaliações: Quiz da aula e Tarefa/Entrega */}
          {advancedConfig.visibleTools?.evaluations !== false &&
            (isBlockTypeEnabled('quiz') || isBlockTypeEnabled('assignment')) && (
              <Popover open={evaluationsPopoverOpen} onOpenChange={setEvaluationsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      evaluationsPopoverOpen
                        ? 'bg-violet-800/60 text-white shadow-xs'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <CheckCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Avaliações</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-84 sm:w-96 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50 max-h-[85vh] overflow-y-auto"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-emerald-950/60 text-emerald-300">🎯</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Avaliações e Entregas</p>
                        <p className="text-[10px] text-slate-400">
                          Provas pontuadas e envio de tarefas práticas
                        </p>
                      </div>
                    </div>

                    {/* Opção 1: Criar Quiz Rápido */}
                    {isBlockTypeEnabled('quiz') && (
                      <div className="p-2.5 rounded-xl bg-violet-950/30 border border-violet-800/40 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-violet-200 flex items-center gap-1.5">
                            <HelpCircle className="h-3.5 w-3.5 text-pink-400" />
                            Criar Quiz Rápido
                          </span>
                          <span className="text-[9px] font-bold text-amber-300 bg-amber-950/60 px-1.5 py-0.5 rounded">
                            +20 XP
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Insere uma pergunta com 4 alternativas e gabarito interativo direto no
                          módulo.
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            insertBlock({
                              type: 'quiz',
                              quizTitle: `Quiz do Módulo: ${activeModule.title}`,
                              quizXpReward: 20,
                              quizQuestions: [
                                {
                                  id: `q_${Date.now()}_1`,
                                  statement:
                                    'Qual das alternativas representa a melhor prática abordada neste módulo?',
                                  options: [
                                    {
                                      id: 'a',
                                      text: 'Planejar antes de executar e conferir os resultados',
                                    },
                                    { id: 'b', text: 'Executar sem salvar cópia de segurança' },
                                    { id: 'c', text: 'Ignorar os atalhos e formatações' },
                                    { id: 'd', text: 'Pular a etapa de revisão' },
                                  ],
                                  correct_option: 'a',
                                  explanation:
                                    'A preparação orientada e o checklist de validação garantem alta precisão profissional.',
                                },
                              ],
                            })
                            setEvaluationsPopoverOpen(false)
                            toast.success('Quiz inserido no módulo!')
                          }}
                          className="w-full h-7 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-lg shadow-xs mt-1"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Inserir Quiz Rápido
                        </Button>
                      </div>
                    )}

                    {/* Opção 2: Vincular Quiz do Banco (se houver) */}
                    {isBlockTypeEnabled('quiz') && availableQuizzes.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-300">
                            Vincular Simulado Existente:
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">
                            {availableQuizzes.length} disponíveis
                          </span>
                        </div>

                        <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                          {availableQuizzes.slice(0, 5).map((qz) => (
                            <div
                              key={qz.id}
                              className="flex items-center justify-between p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800/80 border border-slate-800/60 text-xs text-slate-300 transition-colors"
                            >
                              <span className="truncate max-w-[170px] text-[11px] font-medium">
                                {qz.title}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleLinkExistingQuiz(qz)}
                                className="h-5 px-1.5 text-[9px] font-black uppercase text-pink-300 hover:text-white hover:bg-pink-900/40 rounded"
                              >
                                Vincular ✓
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Opção 3: Tarefa / Entrega de Aluno */}
                    {isBlockTypeEnabled('assignment') && (
                      <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                            <FileCheck className="h-3.5 w-3.5 text-emerald-400" />
                            Tarefa Prática / Entrega
                          </span>
                          <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                            Avaliação
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Insere campo de resposta para o aluno enviar texto e link do projeto
                          realizado.
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            insertBlock({
                              type: 'assignment',
                              assignmentTitle: `Entrega Prática: ${activeModule.title}`,
                              assignmentInstructions:
                                'Aplique as orientações deste módulo e cole no campo abaixo o resumo da sua entrega ou o link do seu arquivo.',
                              assignmentPlaceholder:
                                'Escreva aqui sua resposta ou cole o link do Google Drive/One Drive...',
                              assignmentMaxScore: 100,
                            })
                            setEvaluationsPopoverOpen(false)
                            toast.success('Bloco de Tarefa inserido no módulo!')
                          }}
                          className="w-full h-7 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg shadow-xs mt-1"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Inserir Tarefa Prática
                        </Button>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}

          <div className="h-4 w-px bg-violet-800/80 mx-1 shrink-0" />

          {/* Botão Importar Documento (PDF/Word/Excel/HTML/JSON) */}
          {advancedConfig.visibleTools?.documentImport !== false && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenDocumentImport()}
              title="Importar documento de fora para o módulo (Word, PDF, Excel, PPT, HTML, JSON)"
              className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-emerald-300 font-bold text-xs gap-1.5 shrink-0"
            >
              <span className="text-xs">📥</span>
              <span className="hidden sm:inline">Importar</span>
            </Button>
          )}

          {/* Botão Carregar Modelo */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setModuleTemplateGalleryOpen(true)}
            title="Carregar modelo de módulo pré-definido"
            className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-amber-300 font-bold text-xs gap-1.5 shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Carregar Modelo</span>
          </Button>

          {/* Botão Copiar */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyBlocks}
            className="h-8 px-2.5 sm:px-3 rounded-xl hover:bg-violet-800/40 text-pink-300 font-bold text-xs gap-1.5 shrink-0"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" />
            <span>{copied ? 'Copiado!' : 'Copiar'}</span>
          </Button>
        </div>
      </div>

      {/* MODAL 1: MAGICVIDEO (CAPTURA 1) */}
      <MagicVideoModal
        open={magicVideoModalOpen}
        onClose={() => setMagicVideoModalOpen(false)}
        moduleTitle={activeModule.title}
        moduleDescription={activeModule.description}
        courseSlug={currentCourseSlug}
        moduleId={activeModuleId}
        onSaveBlock={(data) => {
          insertBlock({
            type: 'magicvideo',
            title: data.title,
            magicVideoScript: data.magicVideoScript,
            magicVideoTitle: data.magicVideoTitle,
            magicVideoAvatar: data.magicVideoAvatar,
            magicVideoStyle: data.magicVideoStyle,
            magicVideoSlides: data.magicVideoSlides,
          })
          toast.success('MagicVideo inserido com sucesso!')
        }}
      />

      {/* MODAL 2: INSERIR CONTEÚDO EMBED (CAPTURA 2) */}
      <MagicEmbedModal
        open={embedModalOpen}
        onClose={() => setEmbedModalOpen(false)}
        onInsertEmbed={(data) => {
          insertBlock({
            type: 'embed',
            title: data.title || 'Conteúdo Integrado',
            embedCode: data.embedCode,
            embedUrl: data.embedUrl,
            embedHeight: data.embedHeight,
          })
        }}
      />

      {/* MODAL 3: CONFIGURAR CARROSSEL (CAPTURA 3) */}
      <MagicCarouselModal
        open={carouselModalOpen}
        onClose={() => setCarouselModalOpen(false)}
        moduleTitle={activeModule.title}
        onSaveCarousel={(data) => {
          insertBlock({
            type: 'carousel',
            carouselStyle: data.carouselStyle,
            carouselSlides: data.carouselSlides,
          })
        }}
      />

      {/* MODAL 4: PRÉVIA FIEL DO ALUNO ("👁️ Ver como Aluno") COM BARRA FLUTUANTE DE NAVEGAÇÃO */}
      <MagicAuthorPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        blocks={currentBlocks}
        lessonTitle={activeModule.title || 'Módulo do Curso'}
        courseTitle={courseSlug}
        enabledBlocksConfig={courseBlocksConfig as Record<string, boolean> | undefined}
        isBlockTypeEnabled={(t) => isBlockTypeEnabled(t as keyof CourseEnabledBlocksConfig)}
      />

      {/* MODAL 5: GALERIA DE MODELOS DE MÓDULO */}
      <TemplateGalleryModal
        open={moduleTemplateGalleryOpen}
        mode="module"
        onClose={() => setModuleTemplateGalleryOpen(false)}
        onSelectModuleTemplate={(tpl) => {
          void handleCreateModuleFromTemplate(tpl)
        }}
        onCreateBlank={() => {
          void handleCreateModuleFromTemplate()
        }}
      />

      {/* MODAL 6: IMPORTADOR DE DOCUMENTOS (PDF, Word, Excel, PPT, HTML, JSON) */}
      <LabDocumentImportModal
        open={documentImportModalOpen}
        onOpenChange={setDocumentImportModalOpen}
        onApply={(extracted) => handleApplyExtractedDocument(extracted)}
        lessonTitle={activeModule.title || 'Módulo do Curso'}
      />

      {/* MODAL 7: NOVO CURSO COM PRESETS VISUAIS POR TRILHA */}
      <MagicAuthorNewCourseModal
        open={newCourseModalOpen}
        onClose={() => setNewCourseModalOpen(false)}
        onCourseCreated={handleCourseCreated}
      />

      {/* MODAL 8: CONFIGURAR CURSO (CourseSettingsModal) */}
      <CourseSettingsModal
        open={courseSettingsModalOpen}
        onClose={() => setCourseSettingsModalOpen(false)}
        courseSlug={currentCourseSlug}
        onSave={async () => {
          try {
            const config = await getCourseEnabledBlocks(currentCourseSlug)
            if (config) {
              setCourseBlocksConfig(config)
            }
          } catch (e) {
            console.warn('Erro ao atualizar configurações de blocos:', e)
          }
        }}
      />

      {/* MODAL COMPARTILHAR CURSO (Fluxo inspirado no MagicAuthor Print 3) */}
      <CourseShareModal
        open={shareCourseModalOpen}
        onClose={() => setShareCourseModalOpen(false)}
        courseId={
          (activeModule as any).course || (activeModule as any).course_id || 'rquat03qlyrt9pz'
        }
        courseTitle={currentCourseTitle || activeModule.title || 'Marketing Digital Estratégico'}
        courseSlug={currentCourseSlug}
        isPublished={courseIsPublished}
        onTogglePublished={(val) => setCourseIsPublished(val)}
      />

      {/* Agente IA Nativo: Donna Explica no MagicAuthor */}
      <DonnaExplicaWidget
        context={{
          courseTitle: currentCourseTitle || currentCourseSlug,
          moduleTitle: activeModule.title,
          lessonTitle: targetLesson?.title || undefined,
          lessonContent: targetLesson?.content || undefined,
        }}
      />

      {/* MODAL 9: EDIÇÃO AVANÇADA DO MAGICAUTHOR (EXCLUSIVO ADMIN MASTER) */}
      {isMasterAdmin && (
        <EdicaoAvancadaMagicAuthorModal
          open={edicaoAvancadaModalOpen}
          onOpenChange={setEdicaoAvancadaModalOpen}
          config={advancedConfig}
          onConfigSaved={(updated) => setAdvancedConfig(updated)}
        />
      )}
    </div>
  )
}
