import React, { useState, useMemo, useEffect } from 'react'
import {
  Lock,
  CheckCircle2,
  PlayCircle,
  Clock,
  Sparkles,
  Award,
  CreditCard,
  Settings,
  ChevronRight,
  ArrowLeft,
  BookOpen,
  Briefcase,
  Video,
  FileText,
  UserCheck,
  Trash2,
  AlertTriangle,
} from 'lucide-react'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import type {
  ClassroomLessonRecord,
  LessonProgressRecord,
  CourseModuleRecord,
  CourseHeaderSettings,
} from '@/types/community'
import { CourseHeaderEditModal } from './CourseHeaderEditModal'
import { ConectinoveEditModal } from './ConectinoveEditModal'
import { ModuleExamModal, type QuizQuestionItem } from './ModuleExamModal'
import { LessonEditorModal } from './LessonEditorModal'
import { CourseTurboGeneratorModal } from './CourseTurboGeneratorModal'
import { CourseCustomizerModal } from './CourseCustomizerModal'
import { CourseSettingsModal } from './CourseSettingsModal'
import { CourseBonusModal } from './CourseBonusModal'
import { CourseCertificateEditorModal } from './CourseCertificateEditorModal'
import { CourseMindMapModal } from './CourseMindMapModal'
import { MagicCastModal } from './MagicCastModal'
import { MagicVideoModal } from './MagicVideoModal'
import { downloadBonusHtml } from '@/lib/bonusExport'
import {
  Dialog as BonusViewDialog,
  DialogContent as BonusViewDialogContent,
  DialogHeader as BonusViewDialogHeader,
  DialogTitle as BonusViewDialogTitle,
} from '@/components/ui/dialog'
import { CourseIdCardEditorModal } from './CourseIdCardEditorModal'
import { ModuleAdvancedEditorModal } from './ModuleAdvancedEditorModal'
import { OnboardingExperienceCard } from './OnboardingExperienceCard'
import { ClassroomLessonPropertiesModal } from './ClassroomLessonPropertiesModal'
import {
  getCourseBonuses,
  createCourseModule,
  deleteCourseModule,
  deleteClassroomLesson,
  duplicateClassroomLesson,
  updateClassroomLessonFull,
  createClassroomLessonForModule,
  updateCourseModule,
} from '@/services/community'
import { TemplateGalleryModal } from './TemplateGalleryModal'
import { LessonPlayerModal } from './LessonPlayerModal'
import { useAuth } from '@/contexts/AuthContext'
import type { LessonTemplateRecord } from '@/services/templatesService'
import {
  CheckSquare,
  Square,
  Copy,
  Layers,
  FlaskConical,
  HelpCircle,
  Timer,
  FolderInput,
} from 'lucide-react'
import {
  Dialog as ModalDialog,
  DialogContent as ModalDialogContent,
  DialogHeader as ModalDialogHeader,
  DialogTitle as ModalDialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Plus } from 'lucide-react'
import { CourseBonusItem } from '@/types/community'
import {
  Gift,
  ExternalLink,
  FileSpreadsheet,
  LayoutTemplate,
  Users,
  Download,
  SlidersHorizontal,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/**
 * Detecta se a descrição da aula é um padrão genérico/repetitivo como:
 * "<título>: conceitos e prática aplicada em <título do módulo>."
 */
function isGenericLessonDescription(description?: string, moduleTitle?: string): boolean {
  if (!description) return false
  const cleanDesc = description.trim().toLowerCase()
  if (cleanDesc.includes('conceitos e prática aplicada')) {
    return true
  }
  if (cleanDesc.includes('conceitos e pratica aplicada')) {
    return true
  }
  if (moduleTitle) {
    const cleanMod = moduleTitle
      .replace(/^M\d+:\s*/, '')
      .trim()
      .toLowerCase()
    if (
      cleanMod &&
      cleanDesc.includes(cleanMod) &&
      (cleanDesc.includes('conceitos') ||
        cleanDesc.includes('prática') ||
        cleanDesc.includes('pratica'))
    ) {
      return true
    }
  }
  return false
}

interface ModernCourseExperienceProps {
  courseModules: CourseModuleRecord[]
  lessons: ClassroomLessonRecord[]
  progressMap: Map<string, LessonProgressRecord>
  headerSettings: CourseHeaderSettings
  isAdmin: boolean
  onToggleLessonComplete: (lessonId: string, currentStatus: string) => Promise<void>
  onSaveHeaderSettings: (newSettings: CourseHeaderSettings) => Promise<void>
  onSaveModuleConectinove: (moduleId: string, data: Partial<CourseModuleRecord>) => Promise<void>
  onReloadLessons: () => void
  onOpenCertificate: () => void
  onOpenCarteirinha: () => void
  onOpenLab: () => void
  onOpenAdvancedEditor?: (lesson: ClassroomLessonRecord) => void
  onPlayLesson?: (lesson: ClassroomLessonRecord) => void
  onOpenMagicAuthor?: () => void
  onOpenCourseSettings?: () => void
  /** Exclusivo Admin Master / Sala de Aula: abre o Labs Prático diretamente */
  onOpenLabPractical?: () => void
}

export function ModernCourseExperience({
  courseModules,
  lessons,
  progressMap,
  headerSettings,
  isAdmin,
  onToggleLessonComplete,
  onSaveHeaderSettings,
  onSaveModuleConectinove,
  onReloadLessons,
  onOpenCertificate,
  onOpenCarteirinha,
  onOpenLab,
  onOpenAdvancedEditor,
  onPlayLesson,
  onOpenMagicAuthor,
  onOpenCourseSettings,
  onOpenLabPractical,
}: ModernCourseExperienceProps) {
  // Módulo selecionado/expandido (por padrão Módulo 1)
  const [activeModuleId, setActiveModuleId] = useState<string>('')
  const [examModalOpen, setExamModalOpen] = useState(false)
  const [examModule, setExamModule] = useState<CourseModuleRecord | null>(null)
  const [headerEditOpen, setHeaderEditOpen] = useState(false)
  const [conectinoveEditOpen, setConectinoveEditOpen] = useState(false)
  const [moduleToEditConectinove, setModuleToEditConectinove] = useState<CourseModuleRecord | null>(
    null,
  )

  // Modal Gerador Turbo com IA (Print 1)
  const [turboGeneratorOpen, setTurboGeneratorOpen] = useState(false)

  // Modais de Mapa Mental, MagicCast e MagicVideo
  const [mindMapOpen, setMindMapOpen] = useState(false)
  const [magicCastOpen, setMagicCastOpen] = useState(false)
  const [magicVideoOpen, setMagicVideoOpen] = useState(false)

  const handleOpenCourseSettings = () => {
    if (onOpenCourseSettings) {
      onOpenCourseSettings()
    } else {
      setCourseSettingsModalOpen(true)
    }
  }

  // Modal de Configurações Avançadas do Curso (4 Abas: Visual, Navegação, Layout, Add-ons)
  const [courseSettingsModalOpen, setCourseSettingsModalOpen] = useState(false)
  const [customizerModalOpen, setCustomizerModalOpen] = useState(false)
  const [bonusModalOpen, setBonusModalOpen] = useState(false)
  const [certificateEditorOpen, setCertificateEditorOpen] = useState(false)
  const [carteirinhaEditorOpen, setCarteirinhaEditorOpen] = useState(false)
  const [viewingBonus, setViewingBonus] = useState<CourseBonusItem | null>(null)

  // Bônus do curso carregados
  const [courseBonuses, setCourseBonuses] = useState<CourseBonusItem[]>([])

  useEffect(() => {
    void loadBonuses()
  }, [])

  const loadBonuses = async () => {
    try {
      const b = await getCourseBonuses('domine-informatica')
      setCourseBonuses(b)
    } catch {
      /* ok */
    }
  }

  // Editor de Aula Admin
  const [lessonToEdit, setLessonToEdit] = useState<ClassroomLessonRecord | null>(null)
  const [lessonEditorOpen, setLessonEditorOpen] = useState(false)

  // Modais de Criação e Exclusão de Módulo
  const [addModuleModalOpen, setAddModuleModalOpen] = useState(false)
  const [moduleFormTitle, setModuleFormTitle] = useState('')
  const [moduleFormIcon, setModuleFormIcon] = useState('📚')
  const [moduleFormBadge, setModuleFormBadge] = useState('')
  const [moduleFormDescription, setModuleFormDescription] = useState('')
  const [savingModule, setSavingModule] = useState(false)

  // Estado para confirmação de exclusão de módulo
  const [moduleToDelete, setModuleToDelete] = useState<CourseModuleRecord | null>(null)
  const [deletingModule, setDeletingModule] = useState(false)

  // Modais de Edição Avançada (Módulo e Aula)
  const [moduleAdvancedModalOpen, setModuleAdvancedModalOpen] = useState(false)
  const [moduleToEditAdvanced, setModuleToEditAdvanced] = useState<CourseModuleRecord | null>(null)
  const [lessonPropertiesModalOpen, setLessonPropertiesModalOpen] = useState(false)
  const [lessonToEditProperties, setLessonToEditProperties] =
    useState<ClassroomLessonRecord | null>(null)

  const { user } = useAuth()
  const isAdminMaster = user?.role === 'admin_master'

  const [addLessonModalOpen, setAddLessonModalOpen] = useState(false)
  const [lessonTemplateGalleryOpen, setLessonTemplateGalleryOpen] = useState(false)
  const [lessonFormTitle, setLessonFormTitle] = useState('')
  const [lessonFormDuration, setLessonFormDuration] = useState(15)
  const [lessonFormDescription, setLessonFormDescription] = useState('')
  const [lessonFormVideoUrl, setLessonFormVideoUrl] = useState('')
  const [savingLesson, setSavingLesson] = useState(false)
  const [duplicatingLessonId, setDuplicatingLessonId] = useState<string | null>(null)

  // Seleção múltipla e Ações em Lote (restrito a admin_master)
  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>([])
  const [batchTargetModuleId, setBatchTargetModuleId] = useState<string>('')
  const [batchActionLoading, setBatchActionLoading] = useState(false)

  // Organizar módulos por ordem
  const sortedModules = useMemo(() => {
    return [...courseModules].sort((a, b) => (a.order || 0) - (b.order || 0))
  }, [courseModules])

  // Se activeModuleId não estiver definido, seleciona o primeiro por padrão
  const currentActiveModule = useMemo(() => {
    if (activeModuleId === '__none__') {
      return null
    }
    if (activeModuleId) {
      const found = sortedModules.find((m) => m.id === activeModuleId)
      if (found) return found
    }
    return sortedModules[0] || null
  }, [activeModuleId, sortedModules])

  const handleBackToCourse = () => {
    setActiveModuleId('__none__')
    const gridEl = document.getElementById('modulos-do-programa')
    if (gridEl) {
      gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // Agrupamento de aulas por módulo: prioriza vinculação real por module_id;
  // para módulos legados sem module_id, usa mapeamento posicional sobre as aulas legadas
  // É 100% resiliente a duplicatas de ID ou título
  const moduleLessonsMap = useMemo(() => {
    const map = new Map<number, ClassroomLessonRecord[]>()

    // Função auxiliar para desduplicar lista de aulas por ID e por Título canônico
    const deduplicateLessons = (list: ClassroomLessonRecord[]) => {
      const seenIds = new Set<string>()
      const seenTitles = new Set<string>()
      const result: ClassroomLessonRecord[] = []

      for (const item of list) {
        if (!item || !item.id) continue
        const normTitle = (item.title || '').trim().toLowerCase()
        if (seenIds.has(item.id)) continue
        if (normTitle && seenTitles.has(normTitle)) continue

        seenIds.add(item.id)
        if (normTitle) seenTitles.add(normTitle)
        result.push(item)
      }
      return result
    }

    const infLessons = deduplicateLessons(
      lessons
        .filter((l) => l.track === 'Informática')
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    )

    sortedModules.forEach((m) => {
      // 1. Aulas explicitamente vinculadas pelo ID do módulo
      const directLessons = deduplicateLessons(
        infLessons.filter((l) => (l as any).module_id === m.id),
      )

      if (directLessons.length > 0) {
        map.set(m.order, directLessons)
        return
      }

      // 2. Módulos legados (M1 a M11) sem module_id atribuído ainda:
      // Módulo 1 ao 10 têm 2 aulas cada (10 * 2 = 20 aulas)
      // Módulo 11 (projeto final) tem 4 aulas (20 + 4 = 24 aulas)
      let modLessons: ClassroomLessonRecord[] = []
      if (m.order <= 10) {
        const sliceStart = (m.order - 1) * 2
        modLessons = infLessons.slice(sliceStart, sliceStart + 2)
      } else if (m.order === 11) {
        modLessons = infLessons.slice(20, 24)
      } else {
        // Módulos novos criados (M12, M13, etc.): se não tiverem aula com module_id direto,
        // procuram por qualquer aula com título/ordem além do bloco legado
        const sliceStart = 24 + (m.order - 12) * 2
        modLessons = infLessons.slice(sliceStart, sliceStart + 2)
      }

      map.set(m.order, deduplicateLessons(modLessons))
    })
    return map
  }, [sortedModules, lessons])

  // Cálculo de progresso por módulo e verificação da regra REAL de 80%
  // Módulo X só desbloqueia se Módulo (X-1) tiver pelo menos 80% de aulas concluídas
  const moduleStatusMap = useMemo(() => {
    const statusMap = new Map<
      number,
      {
        total: number
        completed: number
        percentage: number
        isUnlocked: boolean
        remainingToUnlockNext: number
      }
    >()

    let previousModuleUnlockedNext = true // Módulo 1 sempre desbloqueado

    sortedModules.forEach((m) => {
      const modLessons = moduleLessonsMap.get(m.order) || []
      const total = modLessons.length
      const completed = modLessons.filter(
        (l) => progressMap.get(l.id)?.status === 'concluida',
      ).length
      const percentage = total > 0 ? Math.round((completed / total) * 100) : 0

      // Verifica se a trava sequencial está ligada
      const requireSeq = headerSettings.requireSequentialProgress ?? true
      const passPct = headerSettings.sequentialPassingScore ?? 80

      const isUnlocked = requireSeq ? previousModuleUnlockedNext : true
      const neededForUnlock = Math.ceil((total * passPct) / 100)
      const remainingToUnlockNext = Math.max(0, neededForUnlock - completed)

      statusMap.set(m.order, {
        total,
        completed,
        percentage,
        isUnlocked,
        remainingToUnlockNext,
      })

      // Regra de pontuação para liberar o próximo módulo
      previousModuleUnlockedNext = isUnlocked && percentage >= passPct
    })

    return statusMap
  }, [sortedModules, moduleLessonsMap, progressMap])

  // Progresso Geral do Curso e Contagens Reais
  const infLessons = useMemo(() => {
    return lessons.filter((l) => l.track === 'Informática')
  }, [lessons])

  // Contagem real de aulas do curso (soma das aulas dos módulos ou total de infLessons)
  const realLessonsCount = useMemo(() => {
    let sum = 0
    sortedModules.forEach((m) => {
      const list = moduleLessonsMap.get(m.order) || []
      sum += list.length
    })
    return Math.max(sum, infLessons.length, 24)
  }, [sortedModules, moduleLessonsMap, infLessons])

  const totalCourseLessons = realLessonsCount

  // Quando existirem módulos persistidos, contagem real prevalece sobre valores fixos legados do headerSettings
  const effectiveModulesCount =
    sortedModules.length > 0 ? sortedModules.length : headerSettings.modulesCount || 11
  const effectiveLessonsCount =
    sortedModules.length > 0
      ? realLessonsCount
      : headerSettings.lessonsCount || totalCourseLessons || 24
  const completedCourseLessons = useMemo(() => {
    return infLessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
  }, [infLessons, progressMap])
  const overallCoursePct =
    totalCourseLessons > 0 ? Math.round((completedCourseLessons / totalCourseLessons) * 100) : 0

  // Padrão clean do feed: superfície clara com borda suave (o preset mantém o tom da borda/badge)
  const headerGradientClass = useMemo(() => {
    switch (headerSettings.colorPreset) {
      case 'violeta-deep':
        return 'border-violet-200 dark:border-violet-900/60'
      case 'rosa-pink':
        return 'border-pink-200 dark:border-pink-900/60'
      case 'indigo-azul':
        return 'border-indigo-200 dark:border-indigo-900/60'
      default:
        return 'border-violet-100 dark:border-white/10'
    }
  }, [headerSettings.colorPreset])

  // Ao clicar em um card de módulo
  const handleSelectModule = (mod: CourseModuleRecord) => {
    const st = moduleStatusMap.get(mod.order)
    if (!st?.isUnlocked && !isAdmin) {
      toast.error('Complete pelo menos 80% do módulo anterior para desbloquear este módulo.')
      return
    }
    setActiveModuleId(mod.id)
  }

  // Aulas do módulo atualmente expandido
  const activeLessons = currentActiveModule
    ? moduleLessonsMap.get(currentActiveModule.order) || []
    : []

  const activeModuleStatus = currentActiveModule
    ? moduleStatusMap.get(currentActiveModule.order)
    : null

  // Sistema de Sequência de Aulas:
  // Se unlock_all_lessons estiver true para o módulo, todas as aulas ficam liberadas;
  // Caso contrário, aula i só é liberada se i == 0 ou se aula (i - 1) estiver concluída.
  const isModuleAllUnlocked = Boolean(currentActiveModule?.unlock_all_lessons)

  // Status de bloqueio de cada aula na sequência (por índice)
  const isLessonUnlocked = (lessonIndex: number): boolean => {
    if (isAdmin || isModuleAllUnlocked || lessonIndex === 0) return true
    const previousLesson = activeLessons[lessonIndex - 1]
    if (!previousLesson) return true
    return progressMap.get(previousLesson.id)?.status === 'concluida'
  }

  // A Prova do Módulo só é liberada se todas as aulas da sequência estiverem concluídas (ou se admin)
  const allActiveLessonsCompleted =
    activeLessons.length > 0 &&
    activeLessons.every((l) => progressMap.get(l.id)?.status === 'concluida')

  const isExamUnlocked = isAdmin || allActiveLessonsCompleted

  const openExam = (mod: CourseModuleRecord) => {
    if (!isExamUnlocked) {
      toast.warning('Complete todas as aulas do módulo para liberar a Prova!')
      return
    }
    setExamModule(mod)
    setExamModalOpen(true)
  }

  // Alterna flag de liberação geral de sequência diretamente no módulo ativo
  const handleToggleModuleUnlockAll = async () => {
    if (!currentActiveModule) return
    const nextVal = !isModuleAllUnlocked
    try {
      await updateCourseModule(currentActiveModule.id, {
        unlock_all_lessons: nextVal,
      })
      toast.success(
        nextVal
          ? 'Todas as aulas deste módulo foram liberadas para os alunos!'
          : 'Sequência numérica estrita (com cadeado) ativada para este módulo.',
      )
      onReloadLessons()
    } catch (err: any) {
      toast.error('Erro ao atualizar trava de sequência do módulo.')
    }
  }

  const handlePassedExam = () => {
    toast.success('Módulo aprovado com honras! Progresso registrado.')
  }

  const handleCreateModuleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!moduleFormTitle.trim()) {
      toast.error('Informe o título do módulo')
      return
    }
    setSavingModule(true)
    try {
      const newMod = await createCourseModule({
        course: 'rquat03qlyrt9pz',
        title: moduleFormTitle.trim(),
        icon: moduleFormIcon.trim() || '📚',
        badge_label: moduleFormBadge.trim() || undefined,
        description: moduleFormDescription.trim() || undefined,
      })
      toast.success('Módulo adicionado com sucesso!')
      setModuleFormTitle('')
      setModuleFormBadge('')
      setModuleFormDescription('')
      setModuleFormIcon('📚')
      setAddModuleModalOpen(false)
      setActiveModuleId(newMod.id)
      onReloadLessons()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar módulo no banco de dados.')
    } finally {
      setSavingModule(false)
    }
  }

  const handleConfirmDeleteModule = async () => {
    if (!moduleToDelete) return
    setDeletingModule(true)
    try {
      await deleteCourseModule(moduleToDelete.id)
      toast.success(`Módulo "${moduleToDelete.title}" excluído com sucesso!`)
      if (activeModuleId === moduleToDelete.id) {
        setActiveModuleId('')
      }
      setModuleToDelete(null)
      onReloadLessons()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao excluir o módulo. Verifique suas permissões.')
    } finally {
      setDeletingModule(false)
    }
  }

  const handleCreateLessonSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lessonFormTitle.trim()) {
      toast.error('Informe o título da aula')
      return
    }
    setSavingLesson(true)
    try {
      const activeMod = currentActiveModule
      const targetCourseId =
        (activeMod as any)?.course || (activeMod as any)?.course_id || 'rquat03qlyrt9pz'

      await createClassroomLessonForModule({
        title: lessonFormTitle.trim(),
        description: lessonFormDescription.trim() || undefined,
        duration_minutes: Number(lessonFormDuration) || 15,
        track: 'Informática',
        course_id: targetCourseId,
        module_id: activeMod?.id || undefined,
        video_url: lessonFormVideoUrl.trim() || undefined,
      })
      toast.success('Aula adicionada com sucesso ao curso!')
      setLessonFormTitle('')
      setLessonFormDescription('')
      setLessonFormVideoUrl('')
      setLessonFormDuration(15)
      setAddLessonModalOpen(false)
      onReloadLessons()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao adicionar aula.')
    } finally {
      setSavingLesson(false)
    }
  }

  // Criar nova aula diretamente a partir de um Modelo selecionado da Galeria
  const handleCreateLessonFromTemplate = async (template: LessonTemplateRecord) => {
    try {
      const activeMod = currentActiveModule
      const targetCourseId =
        (activeMod as any)?.course || (activeMod as any)?.course_id || 'rquat03qlyrt9pz'

      await createClassroomLessonForModule({
        title: template.name,
        description: template.description || undefined,
        duration_minutes: template.duration_minutes || 15,
        track: 'Informática',
        course_id: targetCourseId,
        module_id: activeMod?.id || undefined,
        content: template.content || '',
        lab_config: template.lab_config,
        quiz_config: template.quiz_config,
        embeds: template.embeds || [],
        materials: template.materials || [],
        tags: Array.isArray(template.tags) ? template.tags : ['Modelo'],
      })

      toast.success(`Aula criada com sucesso a partir do modelo "${template.name}"!`)
      setLessonTemplateGalleryOpen(false)
      onReloadLessons()
    } catch (err: any) {
      console.error('Erro ao criar aula a partir de modelo:', err)
      toast.error('Falha ao instanciar aula a partir do modelo.')
    }
  }

  // Duplicação rápida de aula no cronograma (sem abrir modal)
  const handleQuickDuplicateLesson = async (
    lesson: ClassroomLessonRecord,
    e?: React.MouseEvent,
  ) => {
    if (e) e.stopPropagation()
    setDuplicatingLessonId(lesson.id)
    try {
      const cloned = await duplicateClassroomLesson(lesson.id)
      toast.success(
        `Aula "${cloned.title}" duplicada com sucesso para a posição #${cloned.order || 0}!`,
      )
      onReloadLessons()
    } catch (err: any) {
      console.error('Erro ao duplicar aula rapidamente:', err)
      toast.error('Falha ao duplicar a aula.')
    } finally {
      setDuplicatingLessonId(null)
    }
  }

  // Ações em Lote para Aulas Selecionadas (Admin Master)
  const handleToggleSelectAllLessons = () => {
    if (selectedLessonIds.length === activeLessons.length) {
      setSelectedLessonIds([])
    } else {
      setSelectedLessonIds(activeLessons.map((l) => l.id))
    }
  }

  const handleToggleSelectLesson = (lessonId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    setSelectedLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId],
    )
  }

  const handleBatchDuplicate = async () => {
    if (selectedLessonIds.length === 0) return
    setBatchActionLoading(true)
    try {
      for (const id of selectedLessonIds) {
        await duplicateClassroomLesson(id)
      }
      toast.success(`${selectedLessonIds.length} aulas duplicadas com sucesso!`)
      setSelectedLessonIds([])
      onReloadLessons()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao duplicar aulas em lote.')
    } finally {
      setBatchActionLoading(false)
    }
  }

  const handleBatchDelete = async () => {
    if (selectedLessonIds.length === 0) return
    if (
      !confirm(`Tem certeza que deseja excluir ${selectedLessonIds.length} aulas selecionadas?`)
    ) {
      return
    }
    setBatchActionLoading(true)
    try {
      for (const id of selectedLessonIds) {
        await deleteClassroomLesson(id)
      }
      toast.success(`${selectedLessonIds.length} aulas excluídas com sucesso!`)
      setSelectedLessonIds([])
      onReloadLessons()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao excluir aulas em lote.')
    } finally {
      setBatchActionLoading(false)
    }
  }

  const handleBatchMoveModule = async () => {
    if (selectedLessonIds.length === 0 || !batchTargetModuleId) {
      toast.error('Selecione o módulo de destino.')
      return
    }
    setBatchActionLoading(true)
    try {
      for (const id of selectedLessonIds) {
        await updateClassroomLessonFull(id, {
          module_id: batchTargetModuleId,
        })
      }
      toast.success(`${selectedLessonIds.length} aulas movidas para o módulo selecionado!`)
      setSelectedLessonIds([])
      setBatchTargetModuleId('')
      onReloadLessons()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao mover aulas de módulo.')
    } finally {
      setBatchActionLoading(false)
    }
  }

  // Estilo dinâmico de fonte e cores aplicadas
  const fontStyle = useMemo(() => {
    const f = headerSettings.font_family || 'Quicksand'
    switch (f) {
      case 'Inter':
        return "'Inter', sans-serif"
      case 'Poppins':
        return "'Poppins', sans-serif"
      case 'Montserrat':
        return "'Montserrat', sans-serif"
      case 'Lato':
        return "'Lato', sans-serif"
      default:
        return "'Quicksand', sans-serif"
    }
  }, [headerSettings.font_family])

  const accentColor = headerSettings.accent_color || '#ec4899'
  const pageBgColor = headerSettings.page_bg_color || 'transparent'
  const pageBgImage = headerSettings.page_bg_image || ''
  const pageTextColor = headerSettings.page_text_color || undefined
  const moduleTitleStyle = headerSettings.module_title_style || 'banner'
  const moduleBannerImage =
    headerSettings.module_banner_image ||
    'https://img.usecurling.com/p/1200/400?q=abstract%20gradient%20mesh'

  const courseCover =
    headerSettings.course_cover ||
    'https://img.usecurling.com/p/1280/720?q=computer%20keyboard%20workspace'

  // Configurações de Add-ons
  const addons = headerSettings.addons_settings || {
    enable_mindmap: true,
    enable_magiccast: true,
    enable_magicvideo: true,
    enable_polls: true,
    enable_quiz: true,
    enable_certificate: true,
  }

  // Configurações de Layout normalizadas
  const layoutConf = {
    density: headerSettings.layout_settings?.density || 'comfortable',
    sections_order: (headerSettings.layout_settings?.sections_order &&
      headerSettings.layout_settings.sections_order.length > 0)
      ? headerSettings.layout_settings.sections_order
      : (['continue', 'modules', 'bonus', 'included'] as Array<'continue' | 'modules' | 'bonus' | 'included'>),
    show_stats: headerSettings.layout_settings?.show_stats ?? true,
  }
  const isCompact = layoutConf.density === 'compact'
  const showStats = layoutConf.show_stats !== false

  // Fallback e mapeamento para seções com chaves alternativas ('bonuses' vs 'bonus')
  const normalizedSectionsOrder = useMemo(() => {
    const rawOrder = layoutConf.sections_order || []
    const mapped = rawOrder.map((s) => (s === ('bonuses' as any) ? 'bonus' : s))
    const validKeys: Array<'continue' | 'modules' | 'bonus' | 'included'> = [
      'continue',
      'modules',
      'bonus',
      'included',
    ]
    const seen = new Set<string>()
    const result: Array<'continue' | 'modules' | 'bonus' | 'included'> = []
    for (const key of mapped) {
      if (validKeys.includes(key as any) && !seen.has(key)) {
        seen.add(key)
        result.push(key as any)
      }
    }
    // Se sections_order veio vazio/incompleto, completa com a ordem padrão atual como fallback
    for (const fallback of validKeys) {
      if (!seen.has(fallback)) {
        result.push(fallback)
      }
    }
    return result
  }, [layoutConf.sections_order])

  const renderSection = (sectionKey: 'continue' | 'modules' | 'bonus' | 'included') => {
    switch (sectionKey) {
      case 'continue':
        if (!nextLessonToResume) return null
        return (
          <div
            key="continue"
            className={cn(
              'flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-violet-50/80 via-purple-50/60 to-pink-50/80 dark:from-violet-950/40 dark:via-purple-950/30 dark:to-pink-950/40 border border-violet-200/80 dark:border-violet-800/60 shadow-xs hover:shadow-md transition-all duration-200',
              isCompact ? 'p-3 sm:p-3.5' : 'p-4 sm:p-5',
            )}
          >
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'rounded-2xl flex items-center justify-center text-white shrink-0 shadow-sm font-bold',
                  isCompact ? 'w-9 h-9 text-base' : 'w-11 h-11 text-lg',
                )}
                style={{ backgroundColor: accentColor }}
              >
                ▶️
              </div>
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-700 dark:text-purple-300">
                  Continuar de onde parou
                </span>
                <h3
                  className={cn(
                    'font-bold text-slate-900 dark:text-slate-100 line-clamp-1',
                    isCompact ? 'text-xs sm:text-sm' : 'text-sm',
                  )}
                >
                  {nextLessonToResume.title}
                </h3>
                <p className={cn('text-slate-500', isCompact ? 'text-[11px]' : 'text-xs')}>
                  {nextLessonToResume.duration_minutes || 15} min • Próxima etapa da sua jornada
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isAdmin && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    if (onOpenAdvancedEditor) {
                      onOpenAdvancedEditor(nextLessonToResume)
                    } else {
                      setLessonToEdit(nextLessonToResume)
                      setLessonEditorOpen(true)
                    }
                  }}
                  className="h-8 px-3 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-bold shadow-xs gap-1.5 transition-all duration-200"
                  title="Edição Avançada da Aula"
                >
                  <Sparkles className="h-3 w-3 text-amber-200 shrink-0" />
                  <span>Edição Avançada</span>
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (onPlayLesson && nextLessonToResume) onPlayLesson(nextLessonToResume)
                }}
                className="h-9 px-5 rounded-full text-xs font-black shadow-md hover:shadow-lg hover:opacity-95 transition-all duration-200"
                style={{ backgroundColor: accentColor, color: '#ffffff' }}
              >
                Iniciar Curso
              </Button>
            </div>
          </div>
        )

      case 'modules':
        return (
          <React.Fragment key="modules">
            {/* SEÇÃO 1: MÓDULOS DO PROGRAMA (GRID DE 3 COLUNAS) */}
            <div id="modulos-do-programa" className="space-y-3 scroll-mt-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">🎓</span>
                  <h2 className="text-base font-black tracking-tight text-foreground">
                    Módulos do Programa
                  </h2>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAddModuleModalOpen(true)}
                  className="rounded-full text-white text-xs font-black shadow-xs gap-1.5 px-3.5 h-8 hover:opacity-95"
                  style={{ backgroundColor: accentColor }}
                >
                  <Plus className="h-3.5 w-3.5 stroke-[3]" />
                  Adicionar Módulo{' '}
                </Button>
              </div>

              <div
                className={cn(
                  'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
                  isCompact ? 'gap-2.5' : 'gap-3.5',
                )}
              >
                {sortedModules.map((mod, index) => {
                  const modLessons = moduleLessonsMap.get(mod.order) || []
                  const st = moduleStatusMap.get(mod.order) || {
                    total: 4,
                    completed: 0,
                    percentage: 0,
                    isUnlocked: mod.order === 1,
                    remainingToUnlockNext: 4,
                  }
                  const isSelected = currentActiveModule?.id === mod.id
                  const isUnlocked = st.isUnlocked || isAdmin
                  const moduleNumber = mod.order || index + 1
                  const cleanTitle = mod.title?.replace(/^M\d+:\s*/, '') || `Módulo ${moduleNumber}`

                  if (isUnlocked) {
                    // Card do Módulo Desbloqueado / Ativo com número em destaque na identidade da trilha
                    return (
                      <div
                        key={mod.id}
                        onClick={() => handleSelectModule(mod)}
                        className={cn(
                          'rounded-2xl border transition-all duration-200 cursor-pointer relative flex flex-col justify-between shadow-xs hover:shadow-md hover:-translate-y-0.5',
                          isCompact ? 'p-2.5 gap-2' : 'p-4 sm:p-5 gap-3.5',
                          isSelected
                            ? 'ring-2 shadow-md'
                            : 'border-violet-200/80 dark:border-violet-900/60',
                          pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                            ? ''
                            : 'bg-card',
                        )}
                        style={{
                          fontFamily: 'var(--course-font-family)',
                          borderColor: isSelected ? accentColor : undefined,
                          boxShadow: isSelected
                            ? `0 0 0 2px ${accentColor}33, 0 4px 12px -2px rgba(0,0,0,0.08)`
                            : undefined,
                        }}
                      >
                        <div className={cn('space-y-3', isCompact && 'space-y-2')}>
                          {/* Header do Card com Número em Destaque + Ícone + Título */}
                          {moduleTitleStyle === 'banner' ? (
                            <div
                              className="relative rounded-xl overflow-hidden p-3 -mx-1 -mt-1 shadow-inner border border-violet-200/50 dark:border-violet-800/40"
                              style={{
                                backgroundImage: `url(${moduleBannerImage})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                              }}
                            >
                              <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30" />
                              <div className="relative z-10 flex items-start justify-between gap-2.5 text-white">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  {/* Número do módulo em destaque */}
                                  <span
                                    className="h-8 w-8 rounded-xl font-black text-sm flex items-center justify-center shrink-0 shadow-sm border border-white/20"
                                    style={{ backgroundColor: accentColor, color: '#ffffff' }}
                                  >
                                    {moduleNumber}
                                  </span>
                                  <div className="min-w-0">
                                    <h3
                                      className={cn(
                                        'font-black text-white tracking-tight truncate',
                                        isCompact ? 'text-xs' : 'text-xs sm:text-sm',
                                      )}
                                    >
                                      {cleanTitle}
                                    </h3>
                                    <span className="text-[10px] font-bold text-white/80 block truncate">
                                      {modLessons.length || st.total || 4} aulas · 15min c/u
                                    </span>
                                  </div>
                                </div>
                                <ChevronRight className="h-4 w-4 text-white/90 shrink-0 mt-1" />
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                {/* Número em destaque na cor da trilha */}
                                <div
                                  className={cn(
                                    'rounded-xl flex items-center justify-center font-black shrink-0 shadow-xs',
                                    isCompact ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm',
                                  )}
                                  style={{
                                    backgroundColor: `${accentColor}18`,
                                    color: accentColor,
                                    border: `1.5px solid ${accentColor}50`,
                                  }}
                                >
                                  {moduleNumber}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    {mod.icon && <span className="text-xs shrink-0">{mod.icon}</span>}
                                    <h3
                                      className={cn(
                                        'font-black text-foreground tracking-tight truncate',
                                        isCompact ? 'text-xs' : 'text-xs sm:text-sm',
                                      )}
                                    >
                                      {cleanTitle}
                                    </h3>
                                  </div>
                                  <span className="text-[10px] font-bold text-muted-foreground block truncate mt-0.5">
                                    {modLessons.length || st.total || 4} aulas · 15min c/u
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                                {isAdmin && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setModuleToEditAdvanced(mod)
                                        setModuleAdvancedModalOpen(true)
                                      }}
                                      className="h-7 w-7 rounded-lg text-muted-foreground/70 hover:opacity-90 flex items-center justify-center transition-colors"
                                      style={{ color: accentColor }}
                                      title={`Edição Avançada do ${mod.title}`}
                                    >
                                      <Settings className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        setModuleToDelete(mod)
                                      }}
                                      className="h-7 w-7 rounded-lg text-muted-foreground/60 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center transition-colors"
                                      title={`Excluir ${mod.title}`}
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                                <ChevronRight className="h-4 w-4" style={{ color: accentColor }} />
                              </div>
                            </div>
                          )}

                          {/* Micro-lista de aulas com checkboxes compactos e clique direto para abrir aula */}
                          {modLessons.length > 0 && (
                            <div
                              className={cn(
                                'pt-2 border-t border-violet-100 dark:border-violet-900/40',
                                isCompact ? 'space-y-1' : 'space-y-1.5',
                              )}
                            >
                              {modLessons.map((l) => {
                                const isDone = progressMap.get(l.id)?.status === 'concluida'
                                return (
                                  <div
                                    key={l.id}
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      if (onPlayLesson) {
                                        onPlayLesson(l)
                                      } else {
                                        handleSelectModule(mod)
                                      }
                                    }}
                                    className={cn(
                                      'group/lesson flex items-center gap-2 font-medium min-w-0 rounded-lg hover:bg-violet-50/70 dark:hover:bg-violet-950/30 transition-colors',
                                      isCompact
                                        ? 'text-[10px] py-1 px-1.5'
                                        : 'text-[11px] text-foreground/90 p-1',
                                    )}
                                    title={`Clique para assistir: ${l.title}`}
                                  >
                                    <span
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        void onToggleLessonComplete(
                                          l.id,
                                          isDone ? 'concluida' : 'nao_iniciada',
                                        )
                                      }}
                                      className={cn(
                                        'rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0',
                                        isCompact ? 'h-3 w-3' : 'h-3.5 w-3.5',
                                        !isDone && 'border-muted-foreground/50',
                                      )}
                                      style={{
                                        borderColor: isDone ? accentColor : undefined,
                                        backgroundColor: isDone ? accentColor : undefined,
                                        color: isDone ? '#ffffff' : undefined,
                                      }}
                                    >
                                      {isDone && <CheckCircle2 className="h-2.5 w-2.5 stroke-[3]" />}
                                    </span>
                                    <span
                                      className={cn(
                                        'truncate transition-colors',
                                        isDone ? 'line-through text-muted-foreground' : '',
                                      )}
                                    >
                                      {l.title}
                                    </span>
                                  </div>
                                )
                              })}
                            </div>
                          )}
                        </div>

                        {/* Linha compacta de status + mini barra de progresso no rodapé (3px fina com accentColor) */}
                        <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40 space-y-1">
                          <div className="w-full h-[3px] bg-violet-100 dark:bg-violet-950 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${st.percentage}%`,
                                backgroundColor: accentColor,
                              }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                            <span>
                              {st.completed}/{st.total} concluídas
                            </span>
                            <span style={{ color: accentColor }}>{st.percentage}%</span>
                          </div>
                        </div>
                      </div>
                    )
                  }

                  // Card do Módulo Bloqueado Reformulado: container compacto com número discreto
                  return (
                    <div
                      key={mod.id}
                      onClick={() => handleSelectModule(mod)}
                      className={cn(
                        'rounded-2xl border border-violet-200/60 dark:border-violet-900/40 flex flex-col justify-between opacity-75 hover:opacity-100 hover:border-violet-300 transition-all duration-200 cursor-pointer shadow-xs',
                        isCompact ? 'p-2.5 gap-2' : 'p-4 sm:p-5 gap-3.5',
                        pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                          ? 'bg-black/10'
                          : 'bg-card/50',
                      )}
                      style={{ fontFamily: 'var(--course-font-family)' }}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              'rounded-xl bg-muted/80 text-muted-foreground flex items-center justify-center font-black shrink-0 border border-muted',
                              isCompact ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm',
                            )}
                          >
                            {moduleNumber}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <Lock className="h-3 w-3 text-muted-foreground shrink-0" />
                              <h3
                                className={cn(
                                  'font-black text-foreground truncate',
                                  isCompact ? 'text-xs' : 'text-xs sm:text-sm',
                                )}
                              >
                                {cleanTitle}
                              </h3>
                            </div>
                            <p className="text-[10px] font-medium text-muted-foreground truncate mt-0.5">
                              Bloqueado — faltam {st.remainingToUnlockNext || 4} aulas no módulo anterior
                            </p>
                          </div>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation()
                                setModuleToDelete(mod)
                              }}
                              className="h-7 w-7 rounded-lg text-muted-foreground/60 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center transition-colors shrink-0"
                              title={`Excluir ${mod.title}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1 pt-2 border-t border-violet-100/60 dark:border-violet-900/40">
                        <div className="w-full h-[3px] bg-muted/60 rounded-full overflow-hidden">
                          <div className="h-full w-0" />
                        </div>
                        <div className="flex items-center justify-between text-[9px] font-bold text-muted-foreground uppercase tracking-wider">
                          <span>Módulo Bloqueado</span>
                          <span>0%</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* SEÇÃO 2: DETALHE DO MÓDULO EXPANDIDO (COMPACTO E DINÂMICO) */}
            {currentActiveModule && (
              <Surface
                className={cn(
                  'rounded-2xl sm:rounded-3xl border border-violet-200/80 dark:border-violet-900/50 shadow-xs hover:shadow-md transition-all duration-200',
                  isCompact ? 'p-2.5 sm:p-3 gap-2 space-y-2.5' : 'p-4 sm:p-5 gap-3.5 space-y-4',
                )}
              >
                {/* Onboarding específico do módulo caso configurado pelo admin */}
                <OnboardingExperienceCard
                  scopeType="module"
                  scopeId={currentActiveModule.id}
                  scopeTitle={currentActiveModule.title}
                  fallbackTitle={`Primeiros Passos: ${currentActiveModule.title}`}
                />
                {/* Topo Compacto do Módulo Expandido — Faixa Única */}
                <div className="space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                    {/* Lado Esquerdo: "← Voltar ao Curso", chip "Módulo N", título, "N aulas · X concluídas" */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={handleBackToCourse}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-100 transition-colors py-1 px-2 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/50 shrink-0"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Voltar ao Curso</span>
                      </button>

                      <span className="text-lg shrink-0">{currentActiveModule.icon || '💻'}</span>

                      <span className="inline-flex items-center rounded-full border border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/80 px-2.5 py-0.5 text-[10px] font-black text-violet-800 dark:text-violet-200 shrink-0">
                        {currentActiveModule.badge_label || `Módulo ${currentActiveModule.order}`}
                      </span>

                      <h2
                        className={cn(
                          'font-black tracking-tight text-foreground truncate',
                          isCompact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base',
                        )}
                      >
                        {currentActiveModule.title?.replace(/^M\d+:\s*/, '')}
                      </h2>

                      <span className="text-xs font-medium text-muted-foreground shrink-0">
                        · {activeLessons.length} aulas · {activeModuleStatus?.completed || 0} concluídas
                      </span>

                      {isAdmin && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setModuleToEditAdvanced(currentActiveModule)
                              setModuleAdvancedModalOpen(true)
                            }}
                            className="h-7 px-2.5 rounded-lg border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/50 text-[11px] font-bold gap-1 shadow-2xs"
                            title="Edição Avançada do Módulo (admin master)"
                          >
                            <Settings className="h-3 w-3 text-pink-500" />
                            <span>Editar Módulo</span>
                          </Button>

                          <button
                            type="button"
                            onClick={() => setModuleToDelete(currentActiveModule)}
                            className="h-7 w-7 rounded-lg text-muted-foreground/60 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 flex items-center justify-center transition-colors shrink-0"
                            title={`Excluir este módulo (${currentActiveModule.title})`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    {/* Lado Direito: "N% PROGRESSO" e botão compacto "＋ Adicionar Aula" */}
                    <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                      {/* Switch / Ação Rápida Admin: Liberar Todas as Aulas deste Módulo */}
                      {isAdmin && (
                        <Button
                          type="button"
                          size="sm"
                          variant={isModuleAllUnlocked ? 'default' : 'outline'}
                          onClick={handleToggleModuleUnlockAll}
                          className={cn(
                            'h-7 px-2.5 text-[11px] font-bold rounded-lg gap-1.5 shrink-0 shadow-2xs',
                            isModuleAllUnlocked
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                              : 'border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40',
                          )}
                          title={
                            isModuleAllUnlocked
                              ? 'Sequência liberada livremente para os alunos. Clique para ativar cadeado.'
                              : 'Aulas trancadas em sequência. Clique para destravar todas as aulas.'
                          }
                        >
                          <Sparkles className="h-3 w-3" />
                          {isModuleAllUnlocked ? 'Todas Liberadas' : 'Liberar Sequência'}
                        </Button>
                      )}

                      <div className="flex items-baseline gap-1">
                        <span
                          className="text-base sm:text-lg font-black"
                          style={{ color: accentColor }}
                        >
                          {activeModuleStatus?.percentage || 0}%
                        </span>
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          PROGRESSO
                        </span>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-1.5">
                          {/* Botão Nova Aula a partir de Modelo */}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setLessonTemplateGalleryOpen(true)}
                            className="h-7 px-2.5 text-xs font-bold rounded-lg border-fuchsia-300 dark:border-fuchsia-800 text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/50 gap-1 shrink-0 shadow-2xs"
                            title="Criar nova aula utilizando um modelo didático pronto"
                          >
                            <Sparkles className="h-3 w-3 text-fuchsia-600" />
                            <span>+ Modelo</span>
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setAddLessonModalOpen(true)}
                            className="h-7 px-3 text-xs font-bold rounded-lg border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/50 gap-1 shrink-0"
                          >
                            <Plus className="h-3 w-3 stroke-[3]" />
                            Adicionar Aula
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Barra de progresso fina de 3px logo abaixo da faixa */}
                  <div className="pt-0.5">
                    <Progress
                      value={activeModuleStatus?.percentage || 0}
                      className="h-[3px] rounded-full bg-violet-100 dark:bg-violet-950 [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:to-fuchsia-600"
                    />
                  </div>
                </div>

                {/* Barra de Ações em Lote para Admin Master */}
                {isAdminMaster && activeLessons.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleToggleSelectAllLessons}
                        className="h-7 px-2 text-xs font-bold text-violet-800 dark:text-violet-200 gap-1.5"
                      >
                        {selectedLessonIds.length === activeLessons.length ? (
                          <CheckSquare className="w-3.5 h-3.5" style={{ color: accentColor }} />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-violet-400" />
                        )}
                        <span>
                          {selectedLessonIds.length === activeLessons.length
                            ? 'Desmarcar todas'
                            : 'Selecionar todas'}
                        </span>
                      </Button>
                      {selectedLessonIds.length > 0 && (
                        <span className="font-bold text-violet-700 dark:text-violet-300 bg-violet-200/60 dark:bg-violet-900/60 px-2 py-0.5 rounded-full text-[11px]">
                          {selectedLessonIds.length} selecionada(s)
                        </span>
                      )}
                    </div>

                    {selectedLessonIds.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Mover para outro módulo */}
                        <div className="flex items-center gap-1">
                          <select
                            value={batchTargetModuleId}
                            onChange={(e) => setBatchTargetModuleId(e.target.value)}
                            className="h-7 px-2 text-[11px] rounded-lg border border-violet-200 bg-white dark:bg-slate-900 text-foreground font-semibold"
                          >
                            <option value="">Mover para módulo...</option>
                            {sortedModules
                              .filter((m) => m.id !== currentActiveModule?.id)
                              .map((m) => (
                                <option key={m.id} value={m.id}>
                                  {m.badge_label || `M${m.order}`}: {m.title}
                                </option>
                              ))}
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={!batchTargetModuleId || batchActionLoading}
                            onClick={handleBatchMoveModule}
                            className="h-7 px-2 text-xs font-bold rounded-lg border-violet-300 text-violet-700 hover:bg-violet-100 gap-1"
                          >
                            <FolderInput className="w-3 h-3" />
                            Mover
                          </Button>
                        </div>

                        {/* Duplicar em lote */}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={batchActionLoading}
                          onClick={handleBatchDuplicate}
                          className="h-7 px-2.5 text-xs font-bold rounded-lg border-violet-300 text-violet-700 hover:bg-violet-100 gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Duplicar ({selectedLessonIds.length})
                        </Button>

                        {/* Excluir em lote */}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={batchActionLoading}
                          onClick={handleBatchDelete}
                          className="h-7 px-2.5 text-xs font-bold rounded-lg border-red-300 text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40 gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Excluir ({selectedLessonIds.length})
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {/* Lista de Aulas: respeita densidade compacta vs confortável */}
                <div className={cn(isCompact ? 'space-y-1 pt-0.5' : 'space-y-1.5 pt-1')}>
                  {activeLessons.map((lesson, idx) => {
                    const isDone = progressMap.get(lesson.id)?.status === 'concluida'
                    const unlocked = isLessonUnlocked(idx)
                    const durMinutes =
                      lesson.duration_minutes || (idx === 0 ? 15 : idx === 1 ? 12 : idx === 2 ? 18 : 10)
                    const isGenericDesc = isGenericLessonDescription(
                      lesson.description,
                      currentActiveModule.title,
                    )
                    const sanitizedDesc = (lesson.description || '').replace(/^#+\s*/g, '').trim()
                    const hasCustomDesc = !!sanitizedDesc && !isGenericDesc

                    const lessonRow = (
                      <div
                        key={lesson.id}
                        onClick={() => {
                          if (!unlocked) {
                            toast.warning(
                              `Aula bloqueada! Conclua a aula #${idx} para liberar esta sequência.`,
                            )
                            return
                          }
                          if (onPlayLesson) {
                            onPlayLesson(lesson)
                          }
                        }}
                        className={cn(
                          'group relative flex items-center justify-between gap-2.5 rounded-xl border transition-all select-none',
                          isCompact ? 'py-1.5 px-3 min-h-[44px]' : 'py-3 px-4 min-h-[58px]',
                          !unlocked
                            ? 'opacity-65 bg-muted/30 border-dashed border-border/80 cursor-not-allowed'
                            : isDone
                              ? 'border-emerald-200/80 bg-emerald-50/20 dark:border-emerald-900/40 dark:bg-emerald-950/15 hover:border-emerald-400 cursor-pointer'
                              : cn(
                                  'border-border/60 hover:bg-violet-50/60 dark:hover:bg-violet-950/30 hover:border-violet-300 dark:hover:border-violet-700/70 cursor-pointer',
                                  pageBgColor &&
                                    pageBgColor !== 'transparent' &&
                                    pageBgColor !== '#ffffff'
                                    ? ''
                                    : 'bg-card',
                                ),
                        )}
                      >
                        {/* Lado Esquerdo */}
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          {isAdminMaster && (
                            <button
                              type="button"
                              onClick={(e) => handleToggleSelectLesson(lesson.id, e)}
                              className="p-1 hover:bg-violet-100 dark:hover:bg-violet-950/50 rounded-lg transition"
                              style={{ color: accentColor }}
                              title={
                                selectedLessonIds.includes(lesson.id)
                                  ? 'Desmarcar esta aula'
                                  : 'Selecionar para ações em lote'
                              }
                            >
                              {selectedLessonIds.includes(lesson.id) ? (
                                <CheckSquare className="w-4 h-4" style={{ color: accentColor }} />
                              ) : (
                                <Square className="w-4 h-4 text-violet-300 dark:text-violet-700" />
                              )}
                            </button>
                          )}

                          {/* Círculo com número, check ou cadeado */}
                          <span
                            onClick={(e) => {
                              e.stopPropagation()
                              if (!unlocked) return
                              void onToggleLessonComplete(
                                lesson.id,
                                isDone ? 'concluida' : 'nao_iniciada',
                              )
                            }}
                            className={cn(
                              'rounded-full flex items-center justify-center font-black shrink-0 transition-transform',
                              isCompact ? 'h-[22px] w-[22px] text-[10px]' : 'h-[26px] w-[26px] text-[11px]',
                              !unlocked
                                ? 'bg-muted text-muted-foreground border border-border cursor-not-allowed'
                                : isDone
                                  ? 'bg-emerald-600 text-white shadow-2xs hover:scale-105 cursor-pointer'
                                  : 'bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/60 hover:bg-violet-200 hover:scale-105 cursor-pointer',
                            )}
                            title={
                              !unlocked
                                ? 'Aula bloqueada na sequência'
                                : isDone
                                  ? 'Marcar como não concluída'
                                  : 'Marcar como concluída'
                            }
                          >
                            {!unlocked ? (
                              <Lock className="h-3 w-3" />
                            ) : isDone ? (
                              <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                            ) : (
                              idx + 1
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                              <span
                                className={cn(
                                  'font-bold truncate tracking-tight',
                                  isCompact ? 'text-[11px]' : 'text-xs sm:text-sm',
                                  !unlocked
                                    ? 'text-muted-foreground'
                                    : isDone
                                      ? 'line-through text-muted-foreground'
                                      : 'text-foreground',
                                )}
                                title={lesson.title}
                              >
                                {lesson.title}
                              </span>

                              {!unlocked && (
                                <span className="rounded bg-muted border border-border px-1.5 py-0.2 text-[8px] font-bold text-muted-foreground shrink-0 flex items-center gap-1">
                                  <Lock className="h-2 w-2" /> Bloqueada
                                </span>
                              )}

                              {Boolean(lesson.lab_config?.enabled) && (
                                <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300/60 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.2 text-[8.5px] font-bold shrink-0 flex items-center gap-0.5">
                                  <FlaskConical className="w-2.5 h-2.5 text-emerald-600" />
                                  Lab
                                </span>
                              )}

                              {Boolean(lesson.quiz_config?.enabled) && (
                                <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-800 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 text-[8.5px] font-bold shrink-0 flex items-center gap-0.5">
                                  <HelpCircle className="w-2.5 h-2.5 text-amber-600" />
                                  Quiz
                                </span>
                              )}

                              {Array.isArray(lesson.materials) && lesson.materials.length > 0 && (
                                <span className="rounded-full bg-sky-100 dark:bg-sky-950/60 border border-sky-300/60 dark:border-sky-800 text-sky-800 dark:text-sky-300 px-1.5 py-0.2 text-[8.5px] font-bold shrink-0 flex items-center gap-0.5">
                                  <FileText className="w-2.5 h-2.5 text-sky-600" />
                                  Material
                                </span>
                              )}

                              {(lesson.tags?.includes('cronometrada') ||
                                lesson.tags?.includes('prova_final') ||
                                lesson.title.toLowerCase().includes('cronometrada')) && (
                                <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 border border-rose-300/60 dark:border-rose-800 text-rose-800 dark:text-rose-300 px-1.5 py-0.2 text-[8.5px] font-black shrink-0 flex items-center gap-0.5">
                                  <Timer className="w-2.5 h-2.5 text-rose-600" />
                                  Cronometrada
                                </span>
                              )}

                              {Array.isArray(lesson.tags) && lesson.tags.includes('MagicAuthor') && (
                                <span className="rounded bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 border border-violet-400/40 px-1.5 py-0.5 text-[8.5px] font-black text-violet-700 dark:text-violet-300 shrink-0 flex items-center gap-1">
                                  <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                                  MagicAuthor
                                </span>
                              )}

                              {idx === 0 &&
                                (!Array.isArray(lesson.tags) || !lesson.tags.includes('MagicAuthor')) && (
                                  <span className="rounded bg-violet-100 dark:bg-violet-900/60 border border-violet-200 dark:border-violet-800 px-1 py-0.1 text-[8px] font-black text-violet-700 dark:text-violet-300 shrink-0">
                                    Mídia
                                  </span>
                                )}
                            </div>

                            {hasCustomDesc && (
                              <p
                                className={cn(
                                  'text-muted-foreground truncate leading-tight mt-0.5',
                                  isCompact ? 'text-[9.5px]' : 'text-[10px]',
                                )}
                              >
                                {sanitizedDesc}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Lado Direito */}
                        <div className="flex items-center gap-2 shrink-0">
                          {navConf.show_durations && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                              <Clock className="h-3 w-3 text-muted-foreground/80" />
                              {durMinutes} min
                            </span>
                          )}

                          {unlocked ? (
                            <span
                              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                              style={{ color: accentColor }}
                            >
                              <PlayCircle className="h-3.5 w-3.5" />
                              Assistir
                            </span>
                          ) : (
                            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
                              <Lock className="h-3 w-3" />
                              Bloqueada
                            </span>
                          )}

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={(e) => handleQuickDuplicateLesson(lesson, e)}
                              disabled={duplicatingLessonId === lesson.id}
                              className="h-7 w-7 rounded-full border border-violet-200 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:text-violet-300 flex items-center justify-center transition shadow-2xs group/clone"
                              title="Duplicação rápida: clona esta aula para a posição seguinte sem abrir modal"
                            >
                              <Copy
                                className={cn(
                                  'w-3.5 h-3.5',
                                  duplicatingLessonId === lesson.id && 'animate-spin',
                                )}
                              />
                            </button>
                          )}

                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  if (onOpenAdvancedEditor) {
                                    onOpenAdvancedEditor(lesson)
                                  } else {
                                    setLessonToEditProperties(lesson)
                                    setLessonPropertiesModalOpen(true)
                                  }
                                }}
                                className="h-7 px-2.5 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-[11px] font-bold shadow-xs gap-1.5 shrink-0 border-0"
                                title="Edição Avançada da Aula"
                              >
                                <Sparkles className="h-3 w-3 text-amber-200 shrink-0" />
                                <span>Edição Avançada</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    )

                    if (isGenericDesc && lesson.description) {
                      return (
                        <Tooltip key={lesson.id}>
                          <TooltipTrigger asChild>{lessonRow}</TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs text-xs">
                            {sanitizedDesc || lesson.description}
                          </TooltipContent>
                        </Tooltip>
                      )
                    }

                    return lessonRow
                  })}
                </div>

                {/* PROVA DO MÓDULO */}
                {addons.enable_quiz && (
                  <div
                    className={cn(
                      'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors',
                      isExamUnlocked
                        ? 'border-violet-200/80 dark:border-violet-900/60 bg-purple-50/40 dark:bg-violet-950/25'
                        : 'border-border/60 bg-muted/20 opacity-80',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'h-7 w-7 rounded-lg flex items-center justify-center shrink-0',
                          isExamUnlocked
                            ? 'bg-purple-100 dark:bg-violet-900/60 text-purple-600'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {isExamUnlocked ? '💬' : <Lock className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-foreground block truncate">
                            Prova do Módulo · 4 questões
                          </span>
                          {!isExamUnlocked && (
                            <span className="rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border border-amber-300/60 dark:border-amber-800 text-[9px] font-bold px-1.5 py-0.2">
                              Trava Sequencial
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-muted-foreground block truncate">
                          {isExamUnlocked
                            ? 'Responda para validar e liberar os pontos do módulo'
                            : 'Conclua todas as aulas da sequência para destravar a Prova'}
                        </span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      onClick={() => openExam(currentActiveModule)}
                      disabled={!isExamUnlocked}
                      className={cn(
                        'h-8 px-3.5 rounded-lg text-xs font-black shadow-xs shrink-0',
                        isExamUnlocked
                          ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white'
                          : 'bg-muted text-muted-foreground cursor-not-allowed',
                      )}
                    >
                      {isExamUnlocked ? 'Iniciar Prova' : 'Prova Trancada'}
                    </Button>
                  </div>
                )}

                {/* CARD: MÉTODO CONECTINOVE */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base">⭐</span>
                      <h3 className="text-sm font-black text-foreground">Método Conectinove</h3>
                    </div>

                    {isAdmin && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModuleToEditConectinove(currentActiveModule)
                          setConectinoveEditOpen(true)
                        }}
                        className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-8 text-xs font-black gap-1.5 shadow-2xs"
                      >
                        <Settings className="h-3 w-3" />
                        Editar Conectinove
                      </Button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      {
                        key: 'tecnica',
                        icon: '🥪',
                        title: 'TÉCNICA',
                        color: 'text-violet-700 dark:text-violet-300',
                        text: currentActiveModule.tecnica_text || 'Prints protocolos + checklist diário.',
                      },
                      {
                        key: 'mercado',
                        icon: '💼',
                        title: 'MERCADO',
                        color: 'text-fuchsia-700 dark:text-fuchsia-300',
                        text:
                          currentActiveModule.mercado_text ||
                          'PDF-isca "10 Cuidados Essenciais" (3 grupos FB).',
                      },
                      {
                        key: 'portfolio',
                        icon: '📋',
                        title: 'PORTFÓLIO',
                        color: 'text-pink-700 dark:text-pink-300',
                        text:
                          currentActiveModule.portfolio_text ||
                          'Apresentação "Confiança no Cuidado" (PDF + mockup).',
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className={cn(
                          'rounded-2xl border border-violet-100 dark:border-violet-900/40 p-3.5 space-y-1.5 shadow-2xs',
                          pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                            ? ''
                            : 'bg-card',
                        )}
                      >
                        <div
                          className={cn(
                            'text-[10px] font-black uppercase tracking-wider truncate flex items-center gap-1.5',
                            item.color,
                          )}
                        >
                          <span className="shrink-0">{item.icon}</span>
                          <span className="truncate">{item.title}</span>
                        </div>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-xs text-foreground/80 leading-relaxed font-medium line-clamp-2 cursor-default">
                              {item.text}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs text-xs">
                            {item.text}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    ))}
                  </div>
                </div>
              </Surface>
            )}
          </React.Fragment>
        )

      case 'bonus':
        if (courseBonuses.length === 0) return null
        return (
          <div
            key="bonus"
            className={cn(
              'rounded-2xl border border-pink-200/80 dark:border-pink-900/50 bg-gradient-to-r from-pink-50/40 via-purple-50/30 to-violet-50/40 dark:from-pink-950/20 dark:to-violet-950/20 shadow-xs hover:shadow-md transition-all duration-200',
              isCompact ? 'p-2.5 sm:p-3 space-y-1.5' : 'p-3 sm:p-3.5 space-y-2',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-base shrink-0">🎁</span>
                <h3 className="text-xs sm:text-sm font-black tracking-tight text-foreground truncate">
                  Bônus Exclusivos do Curso ({courseBonuses.length})
                </h3>
                <span className="hidden sm:inline-block text-[11px] text-muted-foreground truncate">
                  · Materiais complementares inclusos para download
                </span>
              </div>
              {isAdmin && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setBonusModalOpen(true)}
                  className="text-[11px] font-bold h-6 px-2 hover:bg-violet-100/60 dark:hover:bg-violet-900/40 rounded-lg shrink-0"
                  style={{ color: accentColor }}
                >
                  Gerenciar Bônus
                </Button>
              )}
            </div>

            <div className={cn(isCompact ? 'space-y-1 pt-0.5' : 'space-y-1.5 pt-0.5')}>
              {courseBonuses.map((bonus) => {
                const bonusEmoji =
                  bonus.type === 'PDF'
                    ? '📄'
                    : bonus.type === 'Vídeo'
                      ? '🎬'
                      : bonus.type === 'Documento'
                        ? '📝'
                        : bonus.type === 'Template'
                          ? '📋'
                          : bonus.type === 'Checklist'
                            ? '✅'
                            : bonus.type === 'Embed'
                              ? '🔗'
                              : bonus.type === 'Link Externo'
                                ? '🌐'
                                : bonus.type === 'Planilha'
                                  ? '📊'
                                  : '🎁'

                return (
                  <div
                    key={bonus.id}
                    className={cn(
                      'group relative flex items-center justify-between gap-2.5 rounded-xl border border-violet-100/90 dark:border-violet-900/50 hover:border-pink-300 dark:hover:border-pink-800 transition-all shadow-2xs select-none',
                      isCompact ? 'min-h-[38px] px-2.5 py-1' : 'min-h-[44px] px-3 py-1.5',
                      pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                        ? 'hover:bg-white/10'
                        : 'bg-card hover:bg-pink-50/30 dark:hover:bg-pink-950/20',
                    )}
                  >
                    {/* Lado Esquerdo */}
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="h-7 w-7 rounded-lg bg-pink-100/80 dark:bg-pink-950/70 text-foreground flex items-center justify-center text-sm shrink-0 border border-pink-200/50 dark:border-pink-900/50">
                        {bonusEmoji}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <strong
                            className={cn(
                              'font-bold text-foreground truncate tracking-tight',
                              isCompact ? 'text-[11px]' : 'text-xs',
                            )}
                            title={bonus.title}
                          >
                            {bonus.title}
                          </strong>
                          <span className="rounded bg-pink-100/80 dark:bg-pink-950 text-pink-700 dark:text-pink-300 border border-pink-200/60 dark:border-pink-800 px-1.5 py-0.1 text-[8.5px] font-black shrink-0">
                            {bonus.badge || bonus.type}
                          </span>
                        </div>

                        {bonus.description && (
                          <p
                            className={cn(
                              'text-muted-foreground truncate leading-tight mt-0.5',
                              isCompact ? 'text-[9.5px]' : 'text-[10px]',
                            )}
                          >
                            {bonus.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Lado Direito */}
                    <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {(bonus.content || bonus.embed_code) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setViewingBonus(bonus)}
                          className="h-7 px-2 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/40 text-[11px] font-bold gap-1"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span className="hidden sm:inline">Ver</span>
                        </Button>
                      )}

                      {bonus.link && !bonus.content && (
                        <a
                          href={bonus.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 h-7 px-2 rounded-lg text-violet-700 dark:text-violet-300 hover:bg-violet-100/70 dark:hover:bg-violet-900/40 text-[11px] font-bold transition-all"
                          title="Acessar link externo"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span className="hidden sm:inline">Acessar</span>
                        </a>
                      )}

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => downloadBonusHtml(bonus)}
                        className="h-7 px-2.5 rounded-lg text-white text-[11px] font-bold gap-1 shadow-2xs hover:opacity-95"
                        style={{ backgroundColor: accentColor }}
                        title="Baixar material"
                      >
                        <Download className="h-3 w-3" />
                        <span>Baixar</span>
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )

      case 'included':
        return (
          <div key="included" className="space-y-3 pt-2">
            <div className="flex items-center gap-2">
              <span className="text-base">🎯</span>
              <h2 className="text-base font-black tracking-tight text-foreground">
                O que está incluso
              </h2>
            </div>

            <div
              className={cn(
                'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
                isCompact ? 'gap-2' : 'gap-3',
              )}
            >
              {/* Card 1 */}
              <div
                className={cn(
                  'rounded-2xl border border-violet-100 dark:border-violet-900/40 flex items-start gap-3',
                  isCompact ? 'p-2.5' : 'p-4',
                  pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                    ? ''
                    : 'bg-card',
                )}
              >
                <div
                  className="h-8 w-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${accentColor}18`,
                    color: accentColor,
                  }}
                >
                  <Video className="h-4 w-4" />
                </div>
                <div>
                  <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                    24 aulas em vídeo
                  </h4>
                  <span className="text-[11px] text-muted-foreground block mt-0.5">15min cada</span>
                </div>
              </div>

              {/* Card 2 */}
              <div
                className={cn(
                  'rounded-2xl border border-violet-100 dark:border-violet-900/40 flex items-start gap-3',
                  isCompact ? 'p-2.5' : 'p-4',
                  pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                    ? ''
                    : 'bg-card',
                )}
              >
                <div className="h-8 w-8 rounded-xl bg-pink-100 dark:bg-pink-900/60 text-pink-600 flex items-center justify-center shrink-0">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div>
                  <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                    Mentoria semanal
                  </h4>
                  <span className="text-[11px] text-muted-foreground block mt-0.5">Ao vivo</span>
                </div>
              </div>

              {/* Card 3 */}
              <div
                className={cn(
                  'rounded-2xl border border-violet-100 dark:border-violet-900/40 flex items-start gap-3',
                  isCompact ? 'p-2.5' : 'p-4',
                  pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                    ? ''
                    : 'bg-card',
                )}
              >
                <div className="h-8 w-8 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-600 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                    Kit PDF por módulo
                  </h4>
                  <span className="text-[11px] text-muted-foreground block mt-0.5">Templates</span>
                </div>
              </div>

              {/* Card 4 */}
              <div
                className={cn(
                  'rounded-2xl border border-violet-100 dark:border-violet-900/40 flex items-start gap-3',
                  isCompact ? 'p-2.5' : 'p-4',
                  pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                    ? ''
                    : 'bg-card',
                )}
              >
                <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Briefcase className="h-4 w-4" />
                </div>
                <div>
                  <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                    Portfólio empregável
                  </h4>
                  <span className="text-[11px] text-muted-foreground block mt-0.5">
                    Estratégias reais
                  </span>
                </div>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  // Configurações de Navegação
  const navConf = headerSettings.navigation_settings || {
    progression_mode: 'sequential',
    show_durations: true,
    show_progress_bar: true,
    show_next_module_button: true,
  }

  // Aula de onde parou (primeira não concluída)
  const nextLessonToResume = useMemo(() => {
    for (const l of infLessons) {
      if (progressMap.get(l.id)?.status !== 'concluida') {
        return l
      }
    }
    return infLessons[0] || null
  }, [infLessons, progressMap])

  const courseFontFamily = headerSettings.font_family || 'Quicksand'

  return (
    <div
      className="space-y-6 transition-all rounded-3xl p-1 sm:p-2"
      style={{
        ['--course-font-family' as any]: fontStyle,
        ['--course-accent-color' as any]: accentColor,
        fontFamily: 'var(--course-font-family)',
        backgroundColor:
          pageBgColor !== 'transparent' && pageBgColor !== '#ffffff' ? pageBgColor : undefined,
        backgroundImage: pageBgImage ? `url(${pageBgImage})` : undefined,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
        color: pageTextColor,
      }}
    >
      {/* Modal Completo: Configurações do Curso (fallback caso não venha onOpenCourseSettings do pai) */}
      <CourseSettingsModal
        open={!onOpenCourseSettings && courseSettingsModalOpen}
        onClose={() => setCourseSettingsModalOpen(false)}
        settings={headerSettings}
        courseSlug="domine-informatica"
        onSave={async (updated) => {
          await onSaveHeaderSettings({ ...headerSettings, ...updated })
          setCourseSettingsModalOpen(false)
          onReloadLessons()
        }}
      />
      {/* Modais Administrativos e de Prova */}
      <CourseTurboGeneratorModal
        open={turboGeneratorOpen}
        onClose={() => setTurboGeneratorOpen(false)}
        onCourseCreated={onReloadLessons}
        onOpenMagicAuthor={(_firstModuleId) => {
          if (onOpenMagicAuthor) {
            onOpenMagicAuthor()
          }
        }}
        onOpenMindMap={(courseTitle) => {
          if (courseTitle) {
            void onSaveHeaderSettings({ ...headerSettings, title: courseTitle })
          }
          setMindMapOpen(true)
        }}
        onNavigateToCourseHome={() => {
          onReloadLessons()
        }}
      />
      <CourseMindMapModal
        isOpen={mindMapOpen}
        onClose={() => setMindMapOpen(false)}
        courseSlug="domine-informatica"
        courseTitle={headerSettings.title || 'Informática Essencial'}
        onSelectModule={(modId) => {
          setActiveModuleId(modId)
        }}
      />
      <MagicCastModal
        isOpen={magicCastOpen}
        onClose={() => setMagicCastOpen(false)}
        courseSlug="domine-informatica"
        courseTitle={headerSettings.title || 'Informática Essencial'}
        moduleTitle={currentActiveModule?.title}
      />
      <MagicVideoModal
        open={magicVideoOpen}
        onClose={() => setMagicVideoOpen(false)}
        courseSlug="domine-informatica"
        moduleTitle={currentActiveModule?.title || headerSettings.title || 'Informática Essencial'}
        moduleDescription={currentActiveModule?.description || ''}
        moduleId={currentActiveModule?.id || 'mod-1'}
      />
      <CourseHeaderEditModal
        open={headerEditOpen}
        onClose={() => setHeaderEditOpen(false)}
        settings={headerSettings}
        onSave={onSaveHeaderSettings}
      />
      <ConectinoveEditModal
        open={conectinoveEditOpen}
        onClose={() => setConectinoveEditOpen(false)}
        module={moduleToEditConectinove}
        onSave={onSaveModuleConectinove}
      />
      <ModuleExamModal
        open={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        moduleTitle={examModule?.title || 'Fundamentos'}
        questions={[]}
        onPassedExam={handlePassedExam}
      />
      <LessonEditorModal
        open={lessonEditorOpen}
        lessonToEdit={lessonToEdit}
        onClose={() => setLessonEditorOpen(false)}
        onSaved={onReloadLessons}
        onOpenAdvancedEditor={(lesson) => {
          setLessonEditorOpen(false)
          if (onOpenAdvancedEditor) {
            onOpenAdvancedEditor(lesson)
          }
        }}
      />
      {/* Modais Novos de Personalização e Bônus */}
      <CourseCustomizerModal
        open={customizerModalOpen}
        onClose={() => setCustomizerModalOpen(false)}
        currentSettings={headerSettings}
        modules={courseModules}
        onSaved={(updated) => {
          onSaveHeaderSettings(updated)
        }}
        onModulesReordered={onReloadLessons}
      />
      <CourseBonusModal
        open={bonusModalOpen}
        onClose={() => setBonusModalOpen(false)}
        courseSlug="domine-informatica"
        onBonusesUpdated={(updated) => setCourseBonuses(updated)}
      />
      <CourseCertificateEditorModal
        open={certificateEditorOpen}
        onClose={() => setCertificateEditorOpen(false)}
        courseSlug="domine-informatica"
        onTemplateSaved={() => {
          toast.success('Template de certificado atualizado!')
        }}
      />
      <CourseIdCardEditorModal
        open={carteirinhaEditorOpen}
        onClose={() => setCarteirinhaEditorOpen(false)}
        courseSlug="domine-informatica"
        onTemplateSaved={() => {
          toast.success('Template da carteirinha atualizado!')
        }}
      />
      {/* MODAL NOVO: EDIÇÃO AVANÇADA DE MÓDULO (ADMIN MASTER) */}
      <ModuleAdvancedEditorModal
        open={moduleAdvancedModalOpen}
        onClose={() => {
          setModuleAdvancedModalOpen(false)
          setModuleToEditAdvanced(null)
        }}
        module={moduleToEditAdvanced}
        allModules={courseModules}
        onSaved={(_updated) => {
          onReloadLessons()
        }}
        onDuplicated={(newMod) => {
          setActiveModuleId(newMod.id)
          onReloadLessons()
        }}
        onReordered={onReloadLessons}
        onDeleteRequested={(mod) => {
          setModuleToDelete(mod)
        }}
      />
      {/* MODAL NOVO: EDIÇÃO AVANÇADA DE PROPRIEDADES DA AULA (ADMIN MASTER) */}
      <ClassroomLessonPropertiesModal
        open={lessonPropertiesModalOpen}
        onClose={() => {
          setLessonPropertiesModalOpen(false)
          setLessonToEditProperties(null)
        }}
        lesson={lessonToEditProperties}
        module={currentActiveModule}
        allModuleLessons={activeLessons}
        onSaved={(_updated) => {
          onReloadLessons()
        }}
        onDuplicated={(_cloned) => {
          onReloadLessons()
        }}
        onReordered={onReloadLessons}
        onDeleted={(_deletedId) => {
          onReloadLessons()
        }}
        onOpenMagicAuthor={(lesson) => {
          if (onOpenAdvancedEditor) {
            onOpenAdvancedEditor(lesson)
          } else {
            setLessonToEdit(lesson)
            setLessonEditorOpen(true)
          }
        }}
      />
      {/* MODAL DE CONFIRMAÇÃO PARA EXCLUIR MÓDULO */}
      <ModalDialog open={!!moduleToDelete} onOpenChange={(v) => !v && setModuleToDelete(null)}>
        <ModalDialogContent className="max-w-md rounded-3xl border border-red-200 bg-card p-6 shadow-2xl dark:border-red-900/60">
          <ModalDialogHeader>
            <ModalDialogTitle className="text-base font-black text-red-600 dark:text-red-400 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Excluir Módulo
            </ModalDialogTitle>
          </ModalDialogHeader>

          {moduleToDelete && (
            <div className="space-y-3 pt-2">
              <p className="text-xs text-foreground/90 leading-relaxed font-medium">
                Tem certeza de que deseja remover permanentemente o módulo{' '}
                <strong className="text-foreground font-black">"{moduleToDelete.title}"</strong>?
              </p>

              {(() => {
                const count = (moduleLessonsMap.get(moduleToDelete.order) || []).length
                return count > 0 ? (
                  <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-200 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <span>⚠️</span> Atenção: Este módulo possui {count}{' '}
                      {count === 1 ? 'aula' : 'aulas'}.
                    </p>
                    <p className="text-[11px] opacity-90">
                      Ao confirmar, as aulas associadas serão removidas da estrutura do curso. Esta
                      ação não pode ser desfeita.
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Este módulo não possui aulas cadastradas no momento.
                  </p>
                )
              })()}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModuleToDelete(null)}
                  disabled={deletingModule}
                  className="rounded-xl text-xs font-bold"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmDeleteModule}
                  disabled={deletingModule}
                  className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-xs gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {deletingModule ? 'Excluindo...' : 'Sim, Excluir Módulo'}
                </Button>
              </div>
            </div>
          )}
        </ModalDialogContent>
      </ModalDialog>
      {/* MODAL PARA ADICIONAR MÓDULO */}
      <ModalDialog open={addModuleModalOpen} onOpenChange={setAddModuleModalOpen}>
        <ModalDialogContent className="max-w-md rounded-3xl border border-violet-200 bg-card p-6 shadow-2xl dark:border-violet-800">
          <ModalDialogHeader>
            <ModalDialogTitle className="text-base font-black text-foreground flex items-center gap-2">
              <span>📚</span> Novo Módulo do Curso
            </ModalDialogTitle>
          </ModalDialogHeader>
          <form onSubmit={handleCreateModuleSubmit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-bold text-foreground">Título do Módulo *</Label>
              <Input
                required
                placeholder="Ex: M12: Automação e Ferramentas Modernas"
                value={moduleFormTitle}
                onChange={(e) => setModuleFormTitle(e.target.value)}
                className="mt-1 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1">
                <Label className="text-xs font-bold text-foreground">Ícone / Emoji</Label>
                <Input
                  placeholder="📚"
                  value={moduleFormIcon}
                  onChange={(e) => setModuleFormIcon(e.target.value)}
                  className="mt-1 rounded-xl text-center text-lg"
                />
              </div>
              <div className="col-span-2">
                <Label className="text-xs font-bold text-foreground">Badge / Rótulo</Label>
                <Input
                  placeholder="Ex: Módulo 12"
                  value={moduleFormBadge}
                  onChange={(e) => setModuleFormBadge(e.target.value)}
                  className="mt-1 rounded-xl"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold text-foreground">Descrição / Objetivo</Label>
              <Textarea
                rows={3}
                placeholder="Descreva o que o aluno vai aprender neste módulo..."
                value={moduleFormDescription}
                onChange={(e) => setModuleFormDescription(e.target.value)}
                className="mt-1 rounded-xl text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddModuleModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingModule}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs"
              >
                {savingModule ? 'Salvando...' : 'Salvar Módulo'}
              </Button>
            </div>
          </form>
        </ModalDialogContent>
      </ModalDialog>
      {/* MODAL PARA ADICIONAR AULA */}
      <ModalDialog open={addLessonModalOpen} onOpenChange={setAddLessonModalOpen}>
        <ModalDialogContent className="max-w-md rounded-3xl border border-violet-200 bg-card p-6 shadow-2xl dark:border-violet-800">
          <ModalDialogHeader>
            <ModalDialogTitle className="text-base font-black text-foreground flex items-center gap-2">
              <span>🎬</span> Nova Aula no Módulo
            </ModalDialogTitle>
          </ModalDialogHeader>
          <form onSubmit={handleCreateLessonSubmit} className="space-y-4 pt-2">
            <div>
              <Label className="text-xs font-bold text-foreground">Título da Aula *</Label>
              <Input
                required
                placeholder="Ex: Introdução Prática aos Conceitos"
                value={lessonFormTitle}
                onChange={(e) => setLessonFormTitle(e.target.value)}
                className="mt-1 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-bold text-foreground">Duração (minutos)</Label>
                <Input
                  type="number"
                  min={1}
                  max={180}
                  value={lessonFormDuration}
                  onChange={(e) => setLessonFormDuration(Number(e.target.value))}
                  className="mt-1 rounded-xl"
                />
              </div>
              <div>
                <Label className="text-xs font-bold text-foreground">
                  Link do Vídeo (opcional)
                </Label>
                <Input
                  placeholder="https://youtube.com/..."
                  value={lessonFormVideoUrl}
                  onChange={(e) => setLessonFormVideoUrl(e.target.value)}
                  className="mt-1 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-bold text-foreground">Resumo / Descrição</Label>
              <Textarea
                rows={3}
                placeholder="O que será abordado nesta aula..."
                value={lessonFormDescription}
                onChange={(e) => setLessonFormDescription(e.target.value)}
                className="mt-1 rounded-xl text-xs resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddLessonModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingLesson}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs"
              >
                {savingLesson ? 'Adicionando...' : 'Adicionar Aula'}
              </Button>
            </div>
          </form>
        </ModalDialogContent>
      </ModalDialog>
      {/* MODAL DE VISUALIZAÇÃO DE BÔNUS (VÍDEO / EMBED / TEXTO / PDF) */}{' '}
      <BonusViewDialog open={!!viewingBonus} onOpenChange={(v) => !v && setViewingBonus(null)}>
        <BonusViewDialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200 bg-card p-6 shadow-2xl dark:border-violet-800">
          <BonusViewDialogHeader>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 px-2.5 py-0.5 rounded-full">
                {viewingBonus?.badge || viewingBonus?.type}
              </span>
              <Button
                type="button"
                size="sm"
                onClick={() => viewingBonus && downloadBonusHtml(viewingBonus)}
                className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5 shadow-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Baixar .HTML / PDF
              </Button>
            </div>
            <BonusViewDialogTitle className="text-base font-black text-foreground pt-1">
              {viewingBonus?.title}
            </BonusViewDialogTitle>
          </BonusViewDialogHeader>

          {viewingBonus?.embed_code ? (
            <div className="space-y-2 pt-2">
              <div
                className="overflow-hidden rounded-2xl border border-violet-200 dark:border-violet-800"
                dangerouslySetInnerHTML={{ __html: viewingBonus.embed_code }}
              />
              <p className="text-[11px] text-muted-foreground">{viewingBonus.description}</p>
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              <div
                className={cn(
                  'p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 text-xs whitespace-pre-wrap leading-relaxed',
                  pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                    ? ''
                    : 'bg-muted/40',
                  pageTextColor ? '' : 'text-foreground',
                )}
              >
                {viewingBonus?.content || viewingBonus?.description}
              </div>
              {viewingBonus?.link && (
                <div className="pt-1">
                  <a
                    href={viewingBonus.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-violet-600 dark:text-violet-400 font-bold hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir link externo original
                  </a>
                </div>
              )}
            </div>
          )}
        </BonusViewDialogContent>
      </BonusViewDialog>
      {/* ========================================================
          CABEÇALHO CLEAN (padrão do feed): superfície clara + borda suave
          ======================================================== */}
      <div
        className={cn(
          'relative overflow-hidden rounded-3xl bg-card p-6 sm:p-8 shadow-xs',
          headerGradientClass,
        )}
      >
        {/* Linha Superior: Badges e Botões de Ação Admin + Percentual de Progresso */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Badges do Programa */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-black border border-violet-100 text-violet-700 dark:bg-white/5 dark:border-white/10 dark:text-violet-300">
              {headerSettings.badgeProgram || '🎓 Programa Completo'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-black border border-violet-100 text-violet-700 dark:bg-white/5 dark:border-white/10 dark:text-violet-300">
              {headerSettings.badgeTrack || '⭐ Freelancer Digital'}
            </span>

            {/* Botões de Ação Admin / Demo idênticos ao Print 3 */}
            {isAdmin && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (onOpenMagicAuthor) onOpenMagicAuthor()
                    else setTurboGeneratorOpen(true)
                  }}
                  className="h-8 rounded-full bg-fuchsia-600 hover:bg-fuchsia-700 text-white border border-fuchsia-500/40 text-xs font-black gap-1.5 px-3 shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  MagicAuthor
                  <span className="text-[10px] bg-white text-fuchsia-800 rounded px-1 py-0.2 font-black">
                    {headerSettings.turboBadge || 'NOVO'}
                  </span>
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleOpenCourseSettings}
                  className="h-8 rounded-full border border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5 text-xs font-black gap-1.5 px-3.5 shadow-xs"
                  title="Abrir tela completa de Configurações do Curso"
                >
                  <Settings className="h-3.5 w-3.5 text-pink-500" />
                  <span>⚙️ Configurações do Curso</span>
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setHeaderEditOpen(true)}
                  className="h-8 rounded-full border border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5 text-xs font-bold gap-1 px-3 shadow-xs"
                >
                  <Settings className="h-3 w-3" />
                  Editar Cabeçalho
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setBonusModalOpen(true)}
                  className="h-8 rounded-full border border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5 text-xs font-bold px-3 shadow-xs"
                >
                  🎁 Definir Bônus
                </Button>
              </>
            )}
          </div>

          {/* Percentual grande à direita */}
          <div className="text-right shrink-0">
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-violet-600 dark:text-violet-400">
              {overallCoursePct}%
            </span>
            <span className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              progresso
            </span>
          </div>
        </div>

        {/* Hero do Curso com Capa 16:9 + Título + Metadados */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-2.5">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight flex items-center gap-3 text-foreground">
              <span>💻</span>
              <span>{headerSettings.title || 'Informática Essencial'}</span>
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl font-medium leading-relaxed">
              {headerSettings.tagline ||
                'Portfólio + rotinas digitais. Domine o computador do zero!'}
            </p>

            {/* Metadados: módulos reais · aulas reais · 6h (Contagens reais prevalecem quando houver módulos persistidos) */}
            {layoutConf.show_stats && (
              <div className="flex items-center gap-3 text-xs text-muted-foreground font-bold pt-1">
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" />
                  {effectiveModulesCount} módulos
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <PlayCircle className="h-3.5 w-3.5" />
                  {effectiveLessonsCount} aulas
                </span>
                <span>·</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {headerSettings.totalHours || '6h'}
                </span>
              </div>
            )}

            {/* Mensagem de Boas-vindas Personalizada do Curso */}
            {headerSettings.welcomeMessage && (
              <div className="pt-1 text-xs text-foreground bg-violet-50 rounded-2xl p-2.5 border border-violet-100 dark:bg-violet-950/30 dark:border-violet-900/50">
                ✨ {headerSettings.welcomeMessage}
              </div>
            )}
          </div>

          {/* Capa do Curso configurada nas Configurações do Curso */}
          <div className="md:col-span-4 flex justify-center md:justify-end">
            <div className="relative aspect-video w-full max-w-[280px] rounded-2xl overflow-hidden shadow-md border border-violet-100 dark:border-white/10 group">
              <img
                src={courseCover}
                alt={headerSettings.title}
                className="w-full h-full object-cover transition duration-300 group-hover:scale-105"
                onError={(e) => {
                  ;(e.target as HTMLImageElement).src =
                    'https://img.usecurling.com/p/1280/720?q=computer%20keyboard%20workspace'
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-2.5">
                <span
                  className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full text-white shadow-xs"
                  style={{ backgroundColor: accentColor }}
                >
                  Capa Oficial
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Progresso Fina 3px do Curso (Respeita toggle de navegação) */}
        {navConf.show_progress_bar && (
          <div className="mt-5 space-y-1.5">
            <div className="w-full h-[3px] bg-violet-100 dark:bg-violet-950/60 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500 rounded-full"
                style={{
                  width: `${overallCoursePct}%`,
                  backgroundColor: accentColor,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>
                {completedCourseLessons} de {totalCourseLessons} aulas concluídas
              </span>
              <span>{overallCoursePct}% concluído</span>
            </div>
          </div>
        )}
      </div>
      {/* ========================================================
          LINHA DE DESTAQUE + BOTÕES: CERTIFICADO, CARTEIRINHA, GERADOR LAB
          ======================================================== */}
      <div
        className={cn(
          'flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl sm:rounded-3xl border border-violet-100 dark:border-violet-900/40 shadow-xs hover:shadow-md transition-all duration-200',
          pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
            ? ''
            : 'bg-card',
        )}
      >
        <div className="flex items-center gap-2">
          <span className={cn('text-sm font-black', pageTextColor ? '' : 'text-foreground')}>
            {headerSettings.highlightQuote || 'Domine o computador do zero! 💻'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Chips pill oficiais com rótulos exatos: PodCaste, MapaMente, MagicVideo */}
          <Button
            type="button"
            variant="outline"
            onClick={() => setMagicCastOpen(true)}
            className="h-8 rounded-full px-3.5 text-xs font-black gap-1.5 shadow-2xs transition-all duration-200 hover:opacity-90"
            style={{
              borderColor: `${accentColor}55`,
              color: accentColor,
              backgroundColor: `${accentColor}10`,
            }}
            title="Abrir PodCaste Educativo"
          >
            <span>🎙️</span>
            PodCaste
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setMindMapOpen(true)}
            className="h-8 rounded-full px-3.5 text-xs font-black gap-1.5 shadow-2xs transition-all duration-200 hover:opacity-90"
            style={{
              borderColor: `${accentColor}55`,
              color: accentColor,
              backgroundColor: `${accentColor}10`,
            }}
            title="Abrir MapaMente do Curso"
          >
            <span>🧠</span>
            MapaMente
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => setMagicVideoOpen(true)}
            className="h-8 rounded-full px-3.5 text-xs font-black gap-1.5 shadow-2xs transition-all duration-200 hover:opacity-90"
            style={{
              borderColor: `${accentColor}55`,
              color: accentColor,
              backgroundColor: `${accentColor}10`,
            }}
            title="Abrir MagicVideo com Avatar IA"
          >
            <span>🎬</span>
            MagicVideo
          </Button>

          {addons.enable_certificate && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (isAdmin) {
                  setCertificateEditorOpen(true)
                } else {
                  onOpenCertificate()
                }
              }}
              className="h-8 rounded-full px-3.5 text-xs font-bold gap-1.5 shadow-2xs transition-all duration-200 hover:opacity-90"
              style={{
                borderColor: `${accentColor}55`,
                color: accentColor,
                backgroundColor: `${accentColor}10`,
              }}
            >
              <Award className="h-3.5 w-3.5" style={{ color: accentColor }} />
              Certificado
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (isAdmin) {
                setCarteirinhaEditorOpen(true)
              } else {
                onOpenCarteirinha()
              }
            }}
            className="h-8 rounded-full px-3.5 text-xs font-bold gap-1.5 shadow-2xs transition-all duration-200 hover:opacity-90"
            style={{
              borderColor: `${accentColor}55`,
              color: accentColor,
              backgroundColor: `${accentColor}10`,
            }}
          >
            <CreditCard className="h-3.5 w-3.5" style={{ color: accentColor }} />
            Carteirinha
          </Button>

          {addons.enable_magicvideo && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (isAdmin) {
                  setTurboGeneratorOpen(true)
                } else {
                  onOpenLab()
                }
              }}
              className="h-8 rounded-full px-3.5 text-xs font-bold gap-1.5 shadow-2xs transition-all duration-200 hover:opacity-90"
              style={{
                borderColor: `${accentColor}55`,
                color: accentColor,
                backgroundColor: `${accentColor}10`,
              }}
            >
              <Sparkles className="h-3.5 w-3.5" style={{ color: accentColor }} />
              Gerador Turbo IA
            </Button>
          )}

          {isAdmin && (
            <>
              {onOpenLabPractical && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onOpenLabPractical}
                  className="h-9 rounded-2xl text-xs font-black gap-1.5 shadow-2xs transition-all hover:opacity-90"
                  style={{
                    borderColor: `${accentColor}55`,
                    color: accentColor,
                    backgroundColor: `${accentColor}10`,
                  }}
                  title="Configuração do Laboratório Prático de Digitação (Admin Master)"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: accentColor }} />
                  <span>Labs Prático</span>
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={handleOpenCourseSettings}
                className="h-9 rounded-2xl text-xs font-black gap-1.5 shadow-2xs transition-all hover:opacity-90"
                style={{
                  borderColor: `${accentColor}55`,
                  color: accentColor,
                  backgroundColor: `${accentColor}10`,
                }}
                title="Configurações do Curso"
              >
                <Settings className="h-3.5 w-3.5" style={{ color: accentColor }} />
                ⚙️ Configurações
              </Button>
            </>
          )}
        </div>
      </div>
      {/* ========================================================
          BANNER DE REGRA: PROGRESSÃO POR MÓDULO (80%)
          ======================================================== */}
      <div className="flex items-center justify-between gap-2.5 p-3.5 sm:p-4 rounded-2xl border border-violet-200/80 bg-violet-50/50 dark:border-violet-900/60 dark:bg-violet-950/30 text-xs text-foreground font-semibold shadow-xs hover:shadow-md transition-all duration-200">
        <div className="flex items-center gap-2.5">
          <Lock className="h-4 w-4 text-violet-600 shrink-0" />
          <span>
            <strong className="text-violet-700 dark:text-violet-300">Progressão por módulo:</strong>{' '}
            Complete pelo menos{' '}
            <strong className="text-violet-700 dark:text-violet-300">
              {headerSettings.sequentialPassingScore ?? 80}%
            </strong>{' '}
            de cada módulo para desbloquear o próximo.
          </span>
        </div>
        {isAdmin && (
          <span className="text-[10px] font-black uppercase text-violet-600 dark:text-violet-400 bg-violet-100 dark:bg-violet-950 px-2 py-0.5 rounded-full shrink-0">
            Acesso Livre (Admin)
          </span>
        )}
      </div>
      {/* ========================================================
          ONBOARDING DO CURSO (CARD DE BOAS-VINDAS / CHECKLIST INTERATIVO)
          ======================================================== */}
      <OnboardingExperienceCard
        scopeType="course"
        scopeId="domine-informatica"
        scopeTitle={headerSettings.title || 'Domine a Informática do Zero ao Avançado'}
        fallbackTitle="Guia de Primeiros Passos no Curso"
      />

      {/* ========================================================
          SEÇÕES DINÂMICAS REORDENÁVEIS VIA LAYOUT_SETTINGS (DESPACHANTE)
          ======================================================== */}
      {normalizedSectionsOrder.map((sectionKey) => renderSection(sectionKey))}

      {/* MODAL: Galeria de Modelos de Aula para "+ Modelo" */}
      <TemplateGalleryModal
        open={lessonTemplateGalleryOpen}
        mode="lesson"
        onClose={() => setLessonTemplateGalleryOpen(false)}
        onSelectLessonTemplate={(tpl) => {
          void handleCreateLessonFromTemplate(tpl)
        }}
        onCreateBlank={() => {
          setAddLessonModalOpen(true)
        }}
      />
    </div>
  )
}            {activeLessons.map((lesson, idx) => {
              const isDone = progressMap.get(lesson.id)?.status === 'concluida'
              const unlocked = isLessonUnlocked(idx)
              const durMinutes =
                lesson.duration_minutes || (idx === 0 ? 15 : idx === 1 ? 12 : idx === 2 ? 18 : 10)
              const isGenericDesc = isGenericLessonDescription(
                lesson.description,
                currentActiveModule.title,
              )
              // Sanitiza exibição: limpa marcações soltas de markdown '##' caso existam
              const sanitizedDesc = (lesson.description || '').replace(/^#+\s*/g, '').trim()
              const hasCustomDesc = !!sanitizedDesc && !isGenericDesc

              const lessonRow = (
                <div
                  key={lesson.id}
                  onClick={() => {
                    if (!unlocked) {
                      toast.warning(
                        `Aula bloqueada! Conclua a aula #${idx} para liberar esta sequência.`,
                      )
                      return
                    }
                    if (onPlayLesson) {
                      onPlayLesson(lesson)
                    }
                  }}
                  className={cn(
                    'group relative flex items-center justify-between gap-2.5 min-h-[46px] px-3 py-1.5 rounded-xl border transition-all select-none',
                    !unlocked
                      ? 'opacity-65 bg-muted/30 border-dashed border-border/80 cursor-not-allowed'
                      : isDone
                        ? 'border-emerald-200/80 bg-emerald-50/20 dark:border-emerald-900/40 dark:bg-emerald-950/15 hover:border-emerald-400 cursor-pointer'
                        : cn(
                            'border-border/60 hover:bg-violet-50/60 dark:hover:bg-violet-950/30 hover:border-violet-300 dark:hover:border-violet-700/70 cursor-pointer',
                            pageBgColor &&
                              pageBgColor !== 'transparent' &&
                              pageBgColor !== '#ffffff'
                              ? ''
                              : 'bg-card',
                          ),
                  )}
                >
                  {/* Lado Esquerdo: Checkbox Lote (Admin Master) + Círculo 26px + Título truncado + Badges estendidos */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    {isAdminMaster && (
                      <button
                        type="button"
                        onClick={(e) => handleToggleSelectLesson(lesson.id, e)}
                        className="p-1 text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-950/50 rounded-lg transition"
                        title={
                          selectedLessonIds.includes(lesson.id)
                            ? 'Desmarcar esta aula'
                            : 'Selecionar para ações em lote'
                        }
                      >
                        {selectedLessonIds.includes(lesson.id) ? (
                          <CheckSquare className="w-4 h-4 text-violet-600" />
                        ) : (
                          <Square className="w-4 h-4 text-violet-300 dark:text-violet-700" />
                        )}
                      </button>
                    )}

                    {/* Círculo pequeno (26px) com número, check ou cadeado */}
                    <span
                      onClick={(e) => {
                        e.stopPropagation()
                        if (!unlocked) return
                        void onToggleLessonComplete(
                          lesson.id,
                          isDone ? 'concluida' : 'nao_iniciada',
                        )
                      }}
                      className={cn(
                        'h-[26px] w-[26px] rounded-full flex items-center justify-center text-[11px] font-black shrink-0 transition-transform',
                        !unlocked
                          ? 'bg-muted text-muted-foreground border border-border cursor-not-allowed'
                          : isDone
                            ? 'bg-emerald-600 text-white shadow-2xs hover:scale-105 cursor-pointer'
                            : 'bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/60 hover:bg-violet-200 hover:scale-105 cursor-pointer',
                      )}
                      title={
                        !unlocked
                          ? 'Aula bloqueada na sequência'
                          : isDone
                            ? 'Marcar como não concluída'
                            : 'Marcar como concluída'
                      }
                    >
                      {!unlocked ? (
                        <Lock className="h-3 w-3" />
                      ) : isDone ? (
                        <CheckCircle2 className="h-3.5 w-3.5 stroke-[2.5]" />
                      ) : (
                        idx + 1
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className={cn(
                            'text-xs font-bold truncate tracking-tight',
                            !unlocked
                              ? 'text-muted-foreground'
                              : isDone
                                ? 'line-through text-muted-foreground'
                                : 'text-foreground',
                          )}
                          title={lesson.title}
                        >
                          {lesson.title}
                        </span>

                        {!unlocked && (
                          <span className="rounded bg-muted border border-border px-1.5 py-0.2 text-[8px] font-bold text-muted-foreground shrink-0 flex items-center gap-1">
                            <Lock className="h-2 w-2" /> Bloqueada
                          </span>
                        )}

                        {/* BADGES ESTENDIDOS (tem quiz, tem lab, tem material, prova cronometrada, magicAuthor) */}
                        {Boolean(lesson.lab_config?.enabled) && (
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300/60 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.2 text-[8.5px] font-bold shrink-0 flex items-center gap-0.5">
                            <FlaskConical className="w-2.5 h-2.5 text-emerald-600" />
                            Lab
                          </span>
                        )}

                        {Boolean(lesson.quiz_config?.enabled) && (
                          <span className="rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-300/60 dark:border-amber-800 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 text-[8.5px] font-bold shrink-0 flex items-center gap-0.5">
                            <HelpCircle className="w-2.5 h-2.5 text-amber-600" />
                            Quiz
                          </span>
                        )}

                        {Array.isArray(lesson.materials) && lesson.materials.length > 0 && (
                          <span className="rounded-full bg-sky-100 dark:bg-sky-950/60 border border-sky-300/60 dark:border-sky-800 text-sky-800 dark:text-sky-300 px-1.5 py-0.2 text-[8.5px] font-bold shrink-0 flex items-center gap-0.5">
                            <FileText className="w-2.5 h-2.5 text-sky-600" />
                            Material
                          </span>
                        )}

                        {(lesson.tags?.includes('cronometrada') ||
                          lesson.tags?.includes('prova_final') ||
                          lesson.title.toLowerCase().includes('cronometrada')) && (
                          <span className="rounded-full bg-rose-100 dark:bg-rose-950/60 border border-rose-300/60 dark:border-rose-800 text-rose-800 dark:text-rose-300 px-1.5 py-0.2 text-[8.5px] font-black shrink-0 flex items-center gap-0.5">
                            <Timer className="w-2.5 h-2.5 text-rose-600" />
                            Cronometrada
                          </span>
                        )}

                        {Array.isArray(lesson.tags) && lesson.tags.includes('MagicAuthor') && (
                          <span className="rounded bg-gradient-to-r from-violet-600/20 to-fuchsia-600/20 border border-violet-400/40 px-1.5 py-0.5 text-[8.5px] font-black text-violet-700 dark:text-violet-300 shrink-0 flex items-center gap-1">
                            <Sparkles className="h-2.5 w-2.5 text-amber-500" />
                            MagicAuthor
                          </span>
                        )}

                        {idx === 0 &&
                          (!Array.isArray(lesson.tags) || !lesson.tags.includes('MagicAuthor')) && (
                            <span className="rounded bg-violet-100 dark:bg-violet-900/60 border border-violet-200 dark:border-violet-800 px-1 py-0.1 text-[8px] font-black text-violet-700 dark:text-violet-300 shrink-0">
                              Mídia
                            </span>
                          )}
                      </div>

                      {hasCustomDesc && (
                        <p className="text-[10px] text-muted-foreground truncate leading-tight mt-0.5">
                          {sanitizedDesc}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Lado Direito: Duração com Clock discreto + Duplicação rápida + Ações */}
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Duração como texto discreto com ícone Clock (respeita navConf) */}
                    {navConf.show_durations && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                        <Clock className="h-3 w-3 text-muted-foreground/80" />
                        {durMinutes} min
                      </span>
                    )}

                    {/* Botão de Assistir compacto */}
                    {unlocked ? (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 dark:text-violet-400 opacity-0 group-hover:opacity-100 transition-opacity">
                        <PlayCircle className="h-3.5 w-3.5" />
                        Assistir
                      </span>
                    ) : (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground">
                        <Lock className="h-3 w-3" />
                        Bloqueada
                      </span>
                    )}

                    {/* Botão de DUPLICAÇÃO RÁPIDA (clone sem abrir modal) */}
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={(e) => handleQuickDuplicateLesson(lesson, e)}
                        disabled={duplicatingLessonId === lesson.id}
                        className="h-7 w-7 rounded-full border border-violet-200 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:text-violet-300 flex items-center justify-center transition shadow-2xs group/clone"
                        title="Duplicação rápida: clona esta aula para a posição seguinte sem abrir modal"
                      >
                        <Copy
                          className={cn(
                            'w-3.5 h-3.5',
                            duplicatingLessonId === lesson.id && 'animate-spin',
                          )}
                        />
                      </button>
                    )}

                    {/* Botão "Edição Avançada": SEMPRE VISÍVEL para admin_master / admin - abre diretamente o Editor Avançado unificado */}
                    {isAdmin && (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            if (onOpenAdvancedEditor) {
                              onOpenAdvancedEditor(lesson)
                            } else {
                              setLessonToEditProperties(lesson)
                              setLessonPropertiesModalOpen(true)
                            }
                          }}
                          className="h-7 px-2.5 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-[11px] font-bold shadow-xs gap-1.5 shrink-0 border-0"
                          title="Edição Avançada da Aula"
                        >
                          <Sparkles className="h-3 w-3 text-amber-200 shrink-0" />
                          <span>Edição Avançada</span>
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )

              // Se a descrição for genérica, exibe tooltip na linha
              if (isGenericDesc && lesson.description) {
                return (
                  <Tooltip key={lesson.id}>
                    <TooltipTrigger asChild>{lessonRow}</TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs text-xs">
                      {sanitizedDesc || lesson.description}
                    </TooltipContent>
                  </Tooltip>
                )
              }

              return lessonRow
            })}
          </div>

          {/* ========================================================
              PROVA DO MÓDULO (FAIXA HORIZONTAL ESTREITA NO RODAPÉ COM SISTEMA DE SEQUÊNCIA)
              ======================================================== */}
          {addons.enable_quiz && (
            <div
              className={cn(
                'flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors',
                isExamUnlocked
                  ? 'border-violet-200/80 dark:border-violet-900/60 bg-purple-50/40 dark:bg-violet-950/25'
                  : 'border-border/60 bg-muted/20 opacity-80',
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={cn(
                    'h-7 w-7 rounded-lg flex items-center justify-center shrink-0',
                    isExamUnlocked
                      ? 'bg-purple-100 dark:bg-violet-900/60 text-purple-600'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {isExamUnlocked ? '💬' : <Lock className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-foreground block truncate">
                      Prova do Módulo · 4 questões
                    </span>
                    {!isExamUnlocked && (
                      <span className="rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border border-amber-300/60 dark:border-amber-800 text-[9px] font-bold px-1.5 py-0.2">
                        Trava Sequencial
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground block truncate">
                    {isExamUnlocked
                      ? 'Responda para validar e liberar os pontos do módulo'
                      : 'Conclua todas as aulas da sequência para destravar a Prova'}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                onClick={() => openExam(currentActiveModule)}
                disabled={!isExamUnlocked}
                className={cn(
                  'h-8 px-3.5 rounded-lg text-xs font-black shadow-xs shrink-0',
                  isExamUnlocked
                    ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white'
                    : 'bg-muted text-muted-foreground cursor-not-allowed',
                )}
              >
                {isExamUnlocked ? 'Iniciar Prova' : 'Prova Trancada'}
              </Button>
            </div>
          )}

          {/* ========================================================
              CARD: MÉTODO CONECTINOVE COM 3 SUB-CARDS (PRINT 2)
              ======================================================== */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base">⭐</span>
                <h3 className="text-sm font-black text-foreground">Método Conectinove</h3>
              </div>

              {isAdmin && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setModuleToEditConectinove(currentActiveModule)
                    setConectinoveEditOpen(true)
                  }}
                  className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-8 text-xs font-black gap-1.5 shadow-2xs"
                >
                  <Settings className="h-3 w-3" />
                  Editar Conectinove
                </Button>
              )}
            </div>

            {/* 3 Sub-Cards: TÉCNICA, MERCADO, PORTFÓLIO — título em 1 linha, descrição line-clamp-2 com Tooltip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  key: 'tecnica',
                  icon: '🥪',
                  title: 'TÉCNICA',
                  color: 'text-violet-700 dark:text-violet-300',
                  text: currentActiveModule.tecnica_text || 'Prints protocolos + checklist diário.',
                },
                {
                  key: 'mercado',
                  icon: '💼',
                  title: 'MERCADO',
                  color: 'text-fuchsia-700 dark:text-fuchsia-300',
                  text:
                    currentActiveModule.mercado_text ||
                    'PDF-isca "10 Cuidados Essenciais" (3 grupos FB).',
                },
                {
                  key: 'portfolio',
                  icon: '📋',
                  title: 'PORTFÓLIO',
                  color: 'text-pink-700 dark:text-pink-300',
                  text:
                    currentActiveModule.portfolio_text ||
                    'Apresentação "Confiança no Cuidado" (PDF + mockup).',
                },
              ].map((item) => (
                <div
                  key={item.key}
                  className={cn(
                    'rounded-2xl border border-violet-100 dark:border-violet-900/40 p-3.5 space-y-1.5 shadow-2xs',
                    pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                      ? ''
                      : 'bg-card',
                  )}
                >
                  <div
                    className={cn(
                      'text-[10px] font-black uppercase tracking-wider truncate flex items-center gap-1.5',
                      item.color,
                    )}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.title}</span>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <p className="text-xs text-foreground/80 leading-relaxed font-medium line-clamp-2 cursor-default">
                        {item.text}
                      </p>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs text-xs">
                      {item.text}
                    </TooltipContent>
                  </Tooltip>
                </div>
              ))}
            </div>
          </div>
        </Surface>
      )}
      {/* ========================================================
          SEÇÃO 3: O QUE ESTÁ INCLUSO (4 CARDS - PRINT 3)
          ======================================================== */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <span className="text-base">🎯</span>
          <h2 className="text-base font-black tracking-tight text-foreground">
            O que está incluso
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1 */}
          <div
            className={cn(
              'rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 flex items-start gap-3',
              pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                ? ''
                : 'bg-card',
            )}
          >
            <div className="h-8 w-8 rounded-xl bg-violet-100 dark:bg-violet-900/60 text-violet-600 flex items-center justify-center shrink-0">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                24 aulas em vídeo
              </h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">15min cada</span>
            </div>
          </div>

          {/* Card 2 */}
          <div
            className={cn(
              'rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 flex items-start gap-3',
              pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                ? ''
                : 'bg-card',
            )}
          >
            <div className="h-8 w-8 rounded-xl bg-pink-100 dark:bg-pink-900/60 text-pink-600 flex items-center justify-center shrink-0">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                Mentoria semanal
              </h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">Ao vivo</span>
            </div>
          </div>

          {/* Card 3 */}
          <div
            className={cn(
              'rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 flex items-start gap-3',
              pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                ? ''
                : 'bg-card',
            )}
          >
            <div className="h-8 w-8 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-600 flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                Kit PDF por módulo
              </h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">Templates</span>
            </div>
          </div>

          {/* Card 4 */}
          <div
            className={cn(
              'rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 flex items-start gap-3',
              pageBgColor && pageBgColor !== 'transparent' && pageBgColor !== '#ffffff'
                ? ''
                : 'bg-card',
            )}
          >
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h4 className={cn('text-xs font-black', pageTextColor ? '' : 'text-foreground')}>
                Portfólio empregável
              </h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                Estratégias reais
              </span>
            </div>
          </div>
        </div>
      </div>
      {/* MODAL: Galeria de Modelos de Aula para "+ Modelo" */}
      <TemplateGalleryModal
        open={lessonTemplateGalleryOpen}
        mode="lesson"
        onClose={() => setLessonTemplateGalleryOpen(false)}
        onSelectLessonTemplate={(tpl) => {
          void handleCreateLessonFromTemplate(tpl)
        }}
        onCreateBlank={() => {
          setAddLessonModalOpen(true)
        }}
      />
    </div>
  )
}
