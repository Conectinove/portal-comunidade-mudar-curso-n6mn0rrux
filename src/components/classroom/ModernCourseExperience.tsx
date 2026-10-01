import React, { useState, useMemo, useEffect } from 'react'
import {
  Lock,
  CheckCircle2,
  PlayCircle,
  HelpCircle,
  Clock,
  Sparkles,
  Award,
  CreditCard,
  FlaskConical,
  Settings,
  ChevronRight,
  Flame,
  AlertTriangle,
  Layers,
  ArrowRight,
  BookOpen,
  Briefcase,
  Video,
  FileText,
  UserCheck,
} from 'lucide-react'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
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
import { CourseBonusModal } from './CourseBonusModal'
import { CourseCertificateEditorModal } from './CourseCertificateEditorModal'
import { downloadBonusHtml } from '@/lib/bonusExport'
import {
  Dialog as BonusViewDialog,
  DialogContent as BonusViewDialogContent,
  DialogHeader as BonusViewDialogHeader,
  DialogTitle as BonusViewDialogTitle,
} from '@/components/ui/dialog'
import { CourseIdCardEditorModal } from './CourseIdCardEditorModal'
import {
  getCourseBonuses,
  createCourseModule,
  createClassroomLessonForModule,
} from '@/services/community'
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
import { Gift, ExternalLink, FileSpreadsheet, LayoutTemplate, Users, Download } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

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

  // Modais Novos de Personalização, Bônus, Certificado e Carteirinha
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

  // Modais de Criação Rápida de Módulo e Aula
  const [addModuleModalOpen, setAddModuleModalOpen] = useState(false)
  const [moduleFormTitle, setModuleFormTitle] = useState('')
  const [moduleFormIcon, setModuleFormIcon] = useState('📚')
  const [moduleFormBadge, setModuleFormBadge] = useState('')
  const [moduleFormDescription, setModuleFormDescription] = useState('')
  const [savingModule, setSavingModule] = useState(false)

  const [addLessonModalOpen, setAddLessonModalOpen] = useState(false)
  const [lessonFormTitle, setLessonFormTitle] = useState('')
  const [lessonFormDuration, setLessonFormDuration] = useState(15)
  const [lessonFormDescription, setLessonFormDescription] = useState('')
  const [lessonFormVideoUrl, setLessonFormVideoUrl] = useState('')
  const [savingLesson, setSavingLesson] = useState(false)

  // Organizar módulos por ordem
  const sortedModules = useMemo(() => {
    return [...courseModules].sort((a, b) => (a.order || 0) - (b.order || 0))
  }, [courseModules])

  // Se activeModuleId não estiver definido, seleciona o primeiro
  const currentActiveModule = useMemo(() => {
    if (activeModuleId) {
      const found = sortedModules.find((m) => m.id === activeModuleId)
      if (found) return found
    }
    return sortedModules[0] || null
  }, [activeModuleId, sortedModules])

  // Agrupamento de aulas por módulo (4 aulas por módulo, ordenadas)
  const moduleLessonsMap = useMemo(() => {
    const map = new Map<number, ClassroomLessonRecord[]>()
    // As aulas da trilha Informática ordenadas por order
    const infLessons = lessons
      .filter((l) => l.track === 'Informática')
      .sort((a, b) => (a.order || 0) - (b.order || 0))

    sortedModules.forEach((m, idx) => {
      // Se houver 11 módulos e 24 aulas:
      // Módulo 1 ao 10 têm 2 aulas cada (10 * 2 = 20 aulas)
      // Módulo 11 (projeto final) tem 4 aulas (20 + 4 = 24 aulas)
      let modLessons: ClassroomLessonRecord[] = []
      if (sortedModules.length >= 11) {
        if (m.order === 11) {
          modLessons = infLessons.slice(20, 24)
        } else {
          const sliceStart = (m.order - 1) * 2
          modLessons = infLessons.slice(sliceStart, sliceStart + 2)
        }
      } else {
        // Fallback genérico caso haja outra contagem de módulos
        const sliceStart = idx * 4
        const sliceEnd = sliceStart + 4
        modLessons = infLessons.slice(sliceStart, sliceEnd)
      }
      map.set(m.order, modLessons)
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
      const total = modLessons.length || 4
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

  // Progresso Geral do Curso
  const infLessons = useMemo(() => {
    return lessons.filter((l) => l.track === 'Informática')
  }, [lessons])
  const totalCourseLessons = infLessons.length || 24
  const completedCourseLessons = useMemo(() => {
    return infLessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
  }, [infLessons, progressMap])
  const overallCoursePct =
    totalCourseLessons > 0 ? Math.round((completedCourseLessons / totalCourseLessons) * 100) : 0

  // Seletor de gradiente de acordo com preset do cabeçalho
  const headerGradientClass = useMemo(() => {
    switch (headerSettings.colorPreset) {
      case 'violeta-deep':
        return 'from-[#3b0764] via-[#581c87] to-[#7e22ce]'
      case 'rosa-pink':
        return 'from-[#831843] via-[#db2777] to-[#f472b6]'
      case 'indigo-azul':
        return 'from-[#1e1b4b] via-[#3730a3] to-[#6366f1]'
      default:
        return 'from-[#2c4ecf] via-[#524be3] to-[#8031dc]'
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

  const openExam = (mod: CourseModuleRecord) => {
    setExamModule(mod)
    setExamModalOpen(true)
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

  const handleCreateLessonSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lessonFormTitle.trim()) {
      toast.error('Informe o título da aula')
      return
    }
    setSavingLesson(true)
    try {
      await createClassroomLessonForModule({
        title: lessonFormTitle.trim(),
        description: lessonFormDescription.trim() || undefined,
        duration_minutes: Number(lessonFormDuration) || 15,
        track: 'Informática',
        course_id: 'rquat03qlyrt9pz',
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

  return (
    <div className="space-y-6">
      {/* Modais Administrativos e de Prova */}
      <CourseTurboGeneratorModal
        open={turboGeneratorOpen}
        onClose={() => setTurboGeneratorOpen(false)}
        onCourseCreated={onReloadLessons}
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
                className="rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-md"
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
                className="rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-md"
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
              <div className="p-4 rounded-2xl bg-muted/40 border border-violet-100 dark:border-violet-900/40 text-xs text-foreground whitespace-pre-wrap leading-relaxed font-sans">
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
          CABEÇALHO EM GRADIENTE OFICIAL PLANNER 360
          ======================================================== */}
      <div
        className={cn(
          'relative overflow-hidden rounded-3xl bg-gradient-to-r p-6 sm:p-8 text-white shadow-xl',
          headerGradientClass,
        )}
      >
        {/* Linha Superior: Badges e Botões de Ação Admin + Percentual de Progresso */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Badges do Programa */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-black backdrop-blur-md border border-white/20">
              {headerSettings.badgeProgram || '🎓 Programa Completo'}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-black backdrop-blur-md border border-white/20">
              {headerSettings.badgeTrack || '⭐ Freelancer Digital'}
            </span>

            {/* Botões de Ação Admin / Demo idênticos ao Print 3 */}
            {isAdmin && (
              <>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setTurboGeneratorOpen(true)}
                  className="h-8 rounded-full bg-fuchsia-600/80 hover:bg-fuchsia-600 text-white border border-fuchsia-400/40 text-xs font-black gap-1.5 px-3 shadow-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  Gerador Turbo com IA
                  <span className="text-[10px] bg-white text-fuchsia-800 rounded px-1 py-0.2 font-black">
                    {headerSettings.turboBadge || 'PRO'}
                  </span>
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setHeaderEditOpen(true)}
                  className="h-8 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold gap-1 px-3 shadow-xs"
                >
                  <Settings className="h-3 w-3" />
                  Editar Cabeçalho
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCustomizerModalOpen(true)}
                  className="h-8 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold px-3 shadow-xs"
                >
                  🎯 Personalizar Curso
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setBonusModalOpen(true)}
                  className="h-8 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold px-3 shadow-xs"
                >
                  🎁 Definir Bônus
                </Button>
              </>
            )}
          </div>

          {/* Percentual grande à direita */}
          <div className="text-right shrink-0">
            <span className="text-3xl sm:text-4xl font-black tracking-tight drop-shadow-sm">
              {overallCoursePct}%
            </span>
            <span className="block text-xs font-semibold text-white/80 uppercase tracking-wider">
              progresso
            </span>
          </div>
        </div>

        {/* Título do Curso com Ícone de Computador */}
        <div className="mt-6 space-y-2">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight flex items-center gap-3">
            <span>💻</span>
            <span>{headerSettings.title || 'Informática Essencial'}</span>
          </h1>
          <p className="text-xs sm:text-sm text-white/90 max-w-2xl font-medium leading-relaxed">
            {headerSettings.tagline || 'Portfólio + rotinas digitais. Domine o computador do zero!'}
          </p>

          {/* Metadados: 11 módulos · 24 aulas · 6h */}
          <div className="flex items-center gap-3 text-xs text-white/80 font-bold pt-1">
            <span className="flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              {headerSettings.modulesCount || sortedModules.length || 11} módulos
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <PlayCircle className="h-3.5 w-3.5" />
              {headerSettings.lessonsCount || totalCourseLessons || 24} aulas
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {headerSettings.totalHours || '6h'}
            </span>
          </div>

          {/* Mensagem de Boas-vindas Personalizada do Curso */}
          {headerSettings.welcomeMessage && (
            <div className="pt-2 text-xs text-white/95 bg-white/10 backdrop-blur-md rounded-2xl p-3 border border-white/15">
              ✨ {headerSettings.welcomeMessage}
            </div>
          )}
        </div>
        {/* Barra de Progresso Roxo/Azul */}
        <div className="mt-5 space-y-1.5">
          <Progress
            value={overallCoursePct}
            className="h-2 rounded-full bg-white/20 [&>div]:bg-white shadow-inner"
          />
          <span className="text-[11px] font-bold text-white/80 block">
            {completedCourseLessons} de {totalCourseLessons} aulas concluídas
          </span>
        </div>
      </div>
      {/* ========================================================
          LINHA DE DESTAQUE + BOTÕES: CERTIFICADO, CARTEIRINHA, GERADOR LAB
          ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/40 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="text-sm font-black text-foreground">
            {headerSettings.highlightQuote || 'Domine o computador do zero! 💻'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            className="h-9 rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5 shadow-2xs"
          >
            <Award className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            Certificado
          </Button>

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
            className="h-9 rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5 shadow-2xs"
          >
            <CreditCard className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            Carteirinha
          </Button>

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
            className="h-9 rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5 shadow-2xs"
          >
            <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            Gerador Turbo IA
          </Button>
        </div>
      </div>
      {/* ========================================================
          BANNER DE REGRA: PROGRESSÃO POR MÓDULO (80%)
          ======================================================== */}
      <div className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl border border-violet-200/80 bg-violet-50/50 dark:border-violet-900/60 dark:bg-violet-950/30 text-xs text-foreground font-semibold">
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
          SEÇÃO DE BÔNUS DO CURSO (DISPONÍVEL PARA O ALUNO)
          ======================================================== */}
      {courseBonuses.length > 0 && (
        <div className="space-y-3 p-5 rounded-3xl border border-pink-200/80 dark:border-pink-900/50 bg-gradient-to-r from-pink-50/40 via-purple-50/30 to-violet-50/40 dark:from-pink-950/20 dark:to-violet-950/20 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-base">🎁</span>
              <h3 className="text-xs sm:text-sm font-black tracking-tight text-foreground">
                Bônus Exclusivos do Curso ({courseBonuses.length})
              </h3>
            </div>
            {isAdmin && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setBonusModalOpen(true)}
                className="text-xs font-bold text-violet-600 dark:text-violet-400 h-7"
              >
                Gerenciar Bônus
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
            {courseBonuses.map((bonus) => (
              <div
                key={bonus.id}
                className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card hover:border-pink-300 dark:hover:border-pink-800 transition-all flex flex-col justify-between space-y-2 shadow-2xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-sm">
                      {bonus.type === 'PDF'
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
                                      : '🎁'}
                    </span>
                    <span className="text-[9px] font-black bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300 px-2 py-0.5 rounded-full">
                      {bonus.badge || bonus.type}
                    </span>
                  </div>
                  <strong className="block text-xs font-bold text-foreground line-clamp-1">
                    {bonus.title}
                  </strong>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                    {bonus.description}
                  </p>
                </div>

                <div className="space-y-1.5 pt-1">
                  {/* Se tem conteúdo textual (PDF, Documento, Template, Checklist, Vídeo) ou Embed */}
                  {bonus.content || bonus.embed_code ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setViewingBonus(bonus)}
                        className="w-full h-8 rounded-xl text-[11px] font-bold border-violet-200 dark:border-violet-800"
                      >
                        Visualizar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => downloadBonusHtml(bonus)}
                        className="w-full h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold gap-1"
                      >
                        <Download className="h-3 w-3" />
                        Baixar
                      </Button>
                    </div>
                  ) : bonus.link ? (
                    <a
                      href={bonus.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:hover:bg-violet-900/60 dark:text-violet-300 text-xs font-bold transition-all"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Acessar / Baixar</span>
                    </a>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => downloadBonusHtml(bonus)}
                      className="w-full h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold gap-1"
                    >
                      <Download className="h-3 w-3" />
                      Baixar Material
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* ========================================================
          SEÇÃO 1: MÓDULOS DO PROGRAMA (GRID DE 3 COLUNAS - PRINT 3)
          ======================================================== */}
      <div className="space-y-3">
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
            className="rounded-full bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white text-xs font-black shadow-md gap-1.5 px-3.5 h-8"
          >
            <Plus className="h-3.5 w-3.5 stroke-[3]" />
            Adicionar Módulo
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedModules.map((mod) => {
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

            if (isUnlocked) {
              // Card do Módulo Desbloqueado / Ativo (Borda roxa e listagem com radios conforme Print 3)
              return (
                <div
                  key={mod.id}
                  onClick={() => handleSelectModule(mod)}
                  className={cn(
                    'rounded-3xl border p-5 transition-all cursor-pointer relative flex flex-col justify-between space-y-4 shadow-sm',
                    isSelected
                      ? 'border-violet-500 bg-card ring-2 ring-violet-500/20 shadow-md'
                      : 'border-violet-200 dark:border-violet-900/60 bg-card hover:border-violet-400',
                  )}
                >
                  <div className="space-y-3">
                    {/* Header do Card com Ícone, Título e Seta */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="h-10 w-10 rounded-2xl bg-gradient-to-br from-pink-500/20 to-violet-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center text-lg shadow-2xs">
                          {mod.icon || '🔍'}
                        </span>
                        <div>
                          <h3 className="text-xs font-black text-foreground tracking-tight">
                            {mod.title}
                          </h3>
                          <span className="text-[11px] font-bold text-muted-foreground block mt-0.5">
                            {modLessons.length || 4} aulas · 15min c/u
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-violet-500 shrink-0 mt-1" />
                    </div>

                    {/* Lista das aulas com radios ○/● */}
                    <div className="space-y-2 pt-1 border-t border-violet-100 dark:border-violet-900/50">
                      {modLessons.map((l) => {
                        const isDone = progressMap.get(l.id)?.status === 'concluida'
                        return (
                          <div
                            key={l.id}
                            className="flex items-center gap-2 text-xs text-foreground/90 font-medium"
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
                                'h-4 w-4 rounded-full border flex items-center justify-center transition-colors cursor-pointer',
                                isDone
                                  ? 'border-violet-600 bg-violet-600 text-white'
                                  : 'border-muted-foreground/60 hover:border-violet-500',
                              )}
                            >
                              {isDone && <CheckCircle2 className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span className={isDone ? 'line-through text-muted-foreground' : ''}>
                              {l.title}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Barra e Progresso do Módulo */}
                  <div className="pt-2 border-t border-violet-100 dark:border-violet-900/50 space-y-1.5">
                    <Progress
                      value={st.percentage}
                      className="h-1.5 rounded-full bg-violet-100 dark:bg-violet-950 [&>div]:bg-violet-600"
                    />
                    <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                      <span>
                        {st.completed}/{st.total} concluídas
                      </span>
                      <span>{st.percentage}%</span>
                    </div>
                  </div>
                </div>
              )
            }

            // Card do Módulo Bloqueado (Cadeado roxo, aviso de 80%, faltam X aulas)
            return (
              <div
                key={mod.id}
                onClick={() => handleSelectModule(mod)}
                className="rounded-3xl border border-violet-200/60 dark:border-violet-900/40 bg-card/60 p-5 flex flex-col justify-between space-y-4 opacity-80 hover:opacity-100 transition-all cursor-pointer"
              >
                <div className="space-y-3 text-center flex flex-col items-center">
                  <div className="h-12 w-12 rounded-2xl bg-violet-100/70 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center shadow-xs">
                    <Lock className="h-6 w-6" />
                  </div>

                  <h3 className="text-xs font-black text-foreground">{mod.title}</h3>

                  <p className="text-[11px] text-muted-foreground leading-relaxed px-2">
                    Complete pelo menos <strong className="text-violet-600">80%</strong> do módulo
                    anterior para desbloquear
                  </p>
                </div>

                <div className="space-y-2 pt-2 border-t border-violet-100 dark:border-violet-900/50">
                  <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                    <span>0/4 aulas</span>
                    <span>0%</span>
                  </div>
                  <Progress
                    value={0}
                    className="h-1 rounded-full bg-violet-100 dark:bg-violet-950"
                  />

                  {/* Badge de Alerta: Faltam X aulas */}
                  <div className="flex justify-center pt-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950/70 px-3 py-1 text-[10px] font-extrabold text-violet-700 dark:text-violet-300">
                      <AlertTriangle className="h-3 w-3 text-amber-500" />
                      Faltam {st.remainingToUnlockNext || 4} aulas
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {/* ========================================================
          SEÇÃO 2: DETALHE DO MÓDULO EXPANDIDO (PRINT 2)
          ======================================================== */}
      {currentActiveModule && (
        <Surface className="p-6 sm:p-7 rounded-3xl border border-violet-200 dark:border-violet-900/50 space-y-6 shadow-sm">
          {/* Topo do Módulo Expandido (Exatamente como o Print 3) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 dark:border-violet-800 bg-white dark:bg-violet-950 px-3 py-0.5 text-xs font-bold text-foreground shadow-2xs">
                🔍 {currentActiveModule.badge_label || `Módulo ${currentActiveModule.order}`}
              </span>
              <div className="text-right">
                <span className="text-xl font-black text-violet-600 dark:text-violet-400">
                  {activeModuleStatus?.percentage || 0}%
                </span>
                <span className="block text-[10px] font-bold text-muted-foreground uppercase">
                  progresso
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xl">🔍</span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
                {currentActiveModule.title?.replace(/^M\d+:\s*/, '')}
              </h2>
            </div>

            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>
                {activeLessons.length} aulas · {activeModuleStatus?.completed || 0} concluídas
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setAddLessonModalOpen(true)}
                className="h-7 rounded-xl border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 text-[11px] font-bold gap-1 px-2.5"
              >
                <Plus className="h-3 w-3 stroke-[3]" />
                Adicionar Aula
              </Button>
            </div>

            {/* Barra roxa de progresso sólida */}
            <Progress
              value={activeModuleStatus?.percentage || 0}
              className="h-2 rounded-full bg-violet-100 dark:bg-violet-950 [&>div]:bg-purple-600"
            />
          </div>
          {/* Lista de 4 aulas numeradas com avatar, títulos, descrições, tags de duração e Edição Avançada */}
          <div className="space-y-3 pt-2">
            {activeLessons.map((lesson, idx) => {
              const isDone = progressMap.get(lesson.id)?.status === 'concluida'
              const durMinutes =
                lesson.duration_minutes || (idx === 0 ? 15 : idx === 1 ? 12 : idx === 2 ? 18 : 10)

              return (
                <div
                  key={lesson.id}
                  className={cn(
                    'flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border transition-all',
                    isDone
                      ? 'border-emerald-300/80 bg-emerald-500/10 dark:border-emerald-800/50 dark:bg-emerald-950/20'
                      : 'border-violet-100 dark:border-violet-900/40 hover:border-violet-400 bg-card',
                  )}
                >
                  <div className="flex items-start gap-3">
                    {/* Avatar com número */}
                    <span
                      onClick={() =>
                        void onToggleLessonComplete(
                          lesson.id,
                          isDone ? 'concluida' : 'nao_iniciada',
                        )
                      }
                      className={cn(
                        'h-9 w-9 rounded-2xl flex items-center justify-center text-xs font-black shrink-0 transition-transform cursor-pointer',
                        isDone
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200/50 dark:border-violet-800/50',
                      )}
                    >
                      {isDone ? <CheckCircle2 className="h-5 w-5 stroke-[2.5]" /> : idx + 1}
                    </span>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-black text-foreground">{lesson.title}</h4>
                        {idx === 0 && (
                          <span className="rounded-md bg-gradient-to-r from-violet-500/15 to-fuchsia-500/15 border border-violet-200/60 dark:border-violet-800/50 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300">
                            Mídia
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                        {lesson.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {/* Pill de Duração Colorida */}
                    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white px-2.5 py-0.5 text-[10px] font-black shadow-2xs">
                      <Clock className="h-2.5 w-2.5" />
                      {durMinutes}min
                    </span>

                    {/* Botão de Assistir se tiver vídeo ou player */}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (onPlayLesson) onPlayLesson(lesson)
                      }}
                      className="rounded-xl text-foreground hover:text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950/40 h-8 text-xs font-semibold gap-1 px-2.5"
                    >
                      <PlayCircle className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                      Assistir
                    </Button>

                    {/* Botão de Edição Avançada Admin */}
                    {isAdmin && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          if (onOpenAdvancedEditor) {
                            onOpenAdvancedEditor(lesson)
                          } else {
                            setLessonToEdit(lesson)
                            setLessonEditorOpen(true)
                          }
                        }}
                        className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-8 text-xs font-bold gap-1.5 shadow-2xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                        Edição Avançada
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* ========================================================
              CARD: PROVA DO MÓDULO (PRINT 3)
              ======================================================== */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-purple-50/30 dark:bg-violet-950/20">
            <div className="flex items-center gap-3">
              <span className="h-10 w-10 rounded-2xl bg-purple-100 dark:bg-violet-900/60 text-purple-600 flex items-center justify-center shrink-0">
                <HelpCircle className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-black text-foreground">Prova do Módulo</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Responda 4 questões para validar
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => openExam(currentActiveModule)}
              className="rounded-xl h-10 px-5 text-xs font-black shadow-md self-start sm:self-auto shrink-0 bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] hover:opacity-95 text-white flex items-center gap-1.5"
            >
              💬 Iniciar Prova
            </Button>
          </div>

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

            {/* 3 Sub-Cards: TÉCNICA, MERCADO, PORTFÓLIO (Print 3) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* 1. TÉCNICA */}
              <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-3.5 bg-card space-y-1.5 shadow-2xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 block flex items-center gap-1">
                  <span>🥪</span> TÉCNICA
                </span>
                <p className="text-xs text-foreground/80 leading-relaxed font-medium">
                  {currentActiveModule.tecnica_text || 'Prints protocolos + checklist diário.'}
                </p>
              </div>

              {/* 2. MERCADO */}
              <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-3.5 bg-card space-y-1.5 shadow-2xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300 block flex items-center gap-1">
                  <span>💼</span> MERCADO
                </span>
                <p className="text-xs text-foreground/80 leading-relaxed font-medium">
                  {currentActiveModule.mercado_text ||
                    'PDF-isca "10 Cuidados Essenciais" (3 grupos FB).'}
                </p>
              </div>

              {/* 3. PORTFÓLIO */}
              <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-3.5 bg-card space-y-1.5 shadow-2xs">
                <span className="text-[10px] font-black uppercase tracking-wider text-pink-700 dark:text-pink-300 block flex items-center gap-1">
                  <span>📋</span> PORTFÓLIO
                </span>
                <p className="text-xs text-foreground/80 leading-relaxed font-medium">
                  {currentActiveModule.portfolio_text ||
                    'Apresentação "Confiança no Cuidado" (PDF + mockup).'}
                </p>
              </div>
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
          <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 bg-card flex items-start gap-3">
            <div className="h-8 w-8 rounded-xl bg-violet-100 dark:bg-violet-900/60 text-violet-600 flex items-center justify-center shrink-0">
              <Video className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-foreground">24 aulas em vídeo</h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">15min cada</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 bg-card flex items-start gap-3">
            <div className="h-8 w-8 rounded-xl bg-pink-100 dark:bg-pink-900/60 text-pink-600 flex items-center justify-center shrink-0">
              <UserCheck className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-foreground">Mentoria semanal</h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">Ao vivo</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 bg-card flex items-start gap-3">
            <div className="h-8 w-8 rounded-xl bg-purple-100 dark:bg-purple-900/60 text-purple-600 flex items-center justify-center shrink-0">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-foreground">Kit PDF por módulo</h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">Templates</span>
            </div>
          </div>

          {/* Card 4 */}
          <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 bg-card flex items-start gap-3">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
              <Briefcase className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-black text-foreground">Portfólio empregável</h4>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                Estratégias reais
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
