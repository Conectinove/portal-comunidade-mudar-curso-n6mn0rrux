import React, { useState, useMemo } from 'react'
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

  // Editor de Aula Admin
  const [lessonToEdit, setLessonToEdit] = useState<ClassroomLessonRecord | null>(null)
  const [lessonEditorOpen, setLessonEditorOpen] = useState(false)

  // Organizar módulos por ordem (garante 6 módulos)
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
      // Pega 4 aulas para cada módulo baseado no índice
      const sliceStart = idx * 4
      const sliceEnd = sliceStart + 4
      const modLessons = infLessons.slice(sliceStart, sliceEnd)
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

      const isUnlocked = previousModuleUnlockedNext
      const neededFor80 = Math.ceil(total * 0.8)
      const remainingToUnlockNext = Math.max(0, neededFor80 - completed)

      statusMap.set(m.order, {
        total,
        completed,
        percentage,
        isUnlocked,
        remainingToUnlockNext,
      })

      // Regra dos 80% para liberar o próximo módulo
      previousModuleUnlockedNext = isUnlocked && percentage >= 80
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
  const overallCoursePct = Math.round((completedCourseLessons / totalCourseLessons) * 100)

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
      />

      {/* ========================================================
          CABEÇALHO EM GRADIENTE (ROXO -> AZUL) IDÊNTICO AO PRINT 3
          ======================================================== */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#2c4ecf] via-[#524be3] to-[#8031dc] p-6 sm:p-8 text-white shadow-xl">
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
                  onClick={() =>
                    toast.info('Personalização de trilha ativa para o perfil de estudos!')
                  }
                  className="h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/90 border border-white/15 text-xs font-bold px-3"
                >
                  🎯 Personalizar Curso
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    toast.info(
                      headerSettings.bonusInfo ||
                        'Bônus inclusos: Apostila PDF + Suporte com Tutor',
                    )
                  }
                  className="h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/90 border border-white/15 text-xs font-bold px-3"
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

          {/* Metadados: 6 módulos · 24 aulas · 6h */}
          <div className="flex items-center gap-3 text-xs text-white/80 font-bold pt-1">
            <span className="flex items-center gap-1">
              <BookOpen className="h-3.5 w-3.5" />
              {headerSettings.modulesCount || 6} módulos
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <PlayCircle className="h-3.5 w-3.5" />
              {headerSettings.lessonsCount || 24} aulas
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {headerSettings.totalHours || '6h'}
            </span>
          </div>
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
            onClick={onOpenCertificate}
            className="h-9 rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 text-xs font-black gap-1.5 shadow-2xs"
          >
            <Award className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            Certificado
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={onOpenCarteirinha}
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
      <div className="flex items-center gap-2.5 p-3.5 rounded-2xl border border-violet-200/80 bg-violet-50/50 dark:border-violet-900/60 dark:bg-violet-950/30 text-xs text-foreground font-semibold">
        <Lock className="h-4 w-4 text-violet-600 shrink-0" />
        <span>
          <strong className="text-violet-700 dark:text-violet-300">Progressão por módulo:</strong>{' '}
          Complete pelo menos <strong className="text-violet-700 dark:text-violet-300">80%</strong>{' '}
          de cada módulo para desbloquear o próximo.
        </span>
      </div>

      {/* ========================================================
          SEÇÃO 1: MÓDULOS DO PROGRAMA (GRID DE 3 COLUNAS - PRINT 3)
          ======================================================== */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🎓</span>
          <h2 className="text-base font-black tracking-tight text-foreground">
            Módulos do Programa
          </h2>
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
