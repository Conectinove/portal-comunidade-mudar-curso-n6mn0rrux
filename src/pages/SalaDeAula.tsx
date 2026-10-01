import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  EyeOff,
  FileText,
  Filter,
  GraduationCap,
  Pencil,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Video,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import {
  Confetti,
  EmptyState,
  LoadingState,
  PageHeader,
  Surface,
} from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  createCertificate,
  fileUrl,
  listCertificates,
  listClassroomLessons,
  listUserLessonProgress,
  updateLessonProgress,
} from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import type { ClassroomLessonRecord, LessonProgressRecord, LessonTrack } from '@/types/community'
import { useNavigate } from 'react-router-dom'
import { LessonEditorModal } from '@/components/classroom/LessonEditorModal'
import { LessonPlayerModal } from '@/components/classroom/LessonPlayerModal'
import { LessonAdvancedEditorModal } from '@/components/classroom/LessonAdvancedEditorModal'
import { ExcelCourseLessonListView } from '@/components/classroom/ExcelCourseLessonListView'
import { ModernCourseExperience } from '@/components/classroom/ModernCourseExperience'
import { CourseTurboGeneratorModal } from '@/components/classroom/CourseTurboGeneratorModal'
import { LearningTracksView } from '@/components/classroom/LearningTracksView'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import {
  listCourseModules,
  updateCourseModule,
  getCourseHeaderSettings,
  saveCourseHeaderSettings,
} from '@/services/community'
import type { CourseModuleRecord, CourseHeaderSettings } from '@/types/community'

const trackMeta: Record<
  LessonTrack,
  { emoji: string; colorClass: string; badgeClass: string; borderClass: string }
> = {
  Português: {
    emoji: '📚',
    colorClass: 'from-violet-500 to-indigo-500',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    borderClass: 'border-violet-100 dark:border-violet-900/50',
  },
  Matemática: {
    emoji: '📐',
    colorClass: 'from-pink-500 to-rose-500',
    badgeClass: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    borderClass: 'border-pink-100 dark:border-pink-900/50',
  },
  Redação: {
    emoji: '✍️',
    colorClass: 'from-amber-500 to-orange-500',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    borderClass: 'border-amber-100 dark:border-amber-900/50',
  },
  Informática: {
    emoji: '💻',
    colorClass: 'from-violet-600 via-purple-600 to-pink-500',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    borderClass: 'border-violet-100 dark:border-violet-900/50',
  },
  'Metodologia & Rotina': {
    emoji: '🎯',
    colorClass: 'from-purple-600 to-pink-500',
    badgeClass: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    borderClass: 'border-pink-100 dark:border-pink-900/50',
  },
}

export default function SalaDeAula() {
  const { user, refreshUser } = useAuth()
  const isAdmin = user?.role === 'admin'
  const navigate = useNavigate()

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
  const [selectedTrack, setSelectedTrack] = useState<string>('todas')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [durationFilter, setDurationFilter] = useState<'todas' | 'ate_15' | '15_30' | 'mais_30'>(
    'todas',
  )
  const [statusFilter, setStatusFilter] = useState<
    'todas' | 'nao_iniciada' | 'em_andamento' | 'concluida'
  >('todas')
  const [confetti, setConfetti] = useState(false)

  // Modais de edição e player
  const [turboModalOpen, setTurboModalOpen] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [lessonToEdit, setLessonToEdit] = useState<ClassroomLessonRecord | null>(null)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [lessonToPlay, setLessonToPlay] = useState<ClassroomLessonRecord | null>(null)
  const [certificates, setCertificates] = useState<any[]>([])
  const [issuingTrack, setIssuingTrack] = useState<string | null>(null)

  const loadData = async () => {
    try {
      const [fetchedLessons, fetchedProgress, fetchedCerts, fetchedModules, fetchedHeader] =
        await Promise.all([
          listClassroomLessons(isAdmin),
          listUserLessonProgress(),
          listCertificates(),
          listCourseModules(),
          getCourseHeaderSettings(),
        ])
      setLessons(fetchedLessons)
      setProgressList(fetchedProgress)
      setCertificates(fetchedCerts)

      // Filtrar os módulos vinculados ao curso de Informática Essencial ou com identificador do curso
      const informaticaCourseId = 'rquat03qlyrt9pz'
      const onlyInformaticaModules = fetchedModules.filter((m) => {
        if (!m.course || m.course === informaticaCourseId) return true
        return false
      })

      setCourseModules(onlyInformaticaModules.length > 0 ? onlyInformaticaModules : fetchedModules)
      if (fetchedHeader) setHeaderSettings(fetchedHeader)
    } catch {
      toast.error('Não foi possível carregar as aulas da Sala de Aula.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveHeaderSettings = async (newSettings: CourseHeaderSettings) => {
    await saveCourseHeaderSettings(newSettings)
    setHeaderSettings(newSettings)
  }

  const handleSaveModuleConectinove = async (
    moduleId: string,
    data: Partial<CourseModuleRecord>,
  ) => {
    const updated = await updateCourseModule(moduleId, data)
    setCourseModules((prev) => prev.map((m) => (m.id === moduleId ? updated : m)))
  }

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

  const tracks = useMemo(() => {
    const unique = Array.from(new Set(lessons.map((l) => l.track)))
    return unique
  }, [lessons])

  const totalLessons = lessons.length
  const completedLessonsCount = useMemo(() => {
    return lessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
  }, [lessons, progressMap])

  const overallProgressPct =
    totalLessons > 0 ? Math.round((completedLessonsCount / totalLessons) * 100) : 0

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
        await refreshUser()
      } else if (status === 'em_andamento') {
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

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      // Filtro de trilha
      if (selectedTrack !== 'todas' && l.track !== selectedTrack) return false

      // Busca por texto (título ou descrição)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const titleMatch = (l.title || '').toLowerCase().includes(q)
        const descMatch = (l.description || '').toLowerCase().includes(q)
        if (!titleMatch && !descMatch) return false
      }

      // Filtro por duração
      const dur = l.duration_minutes || 0
      if (durationFilter === 'ate_15' && dur > 15) return false
      if (durationFilter === '15_30' && (dur < 15 || dur > 30)) return false
      if (durationFilter === 'mais_30' && dur <= 30) return false

      // Filtro por status de conclusão
      const currentStatus = progressMap.get(l.id)?.status || 'nao_iniciada'
      if (statusFilter !== 'todas' && currentStatus !== statusFilter) return false

      return true
    })
  }, [lessons, selectedTrack, searchQuery, durationFilter, statusFilter, progressMap])

  const hasActiveFilters =
    selectedTrack !== 'todas' ||
    searchQuery.trim().length > 0 ||
    durationFilter !== 'todas' ||
    statusFilter !== 'todas'

  const clearAllFilters = () => {
    setSelectedTrack('todas')
    setSearchQuery('')
    setDurationFilter('todas')
    setStatusFilter('todas')
  }

  const lessonsByTrack = useMemo(() => {
    const grouped: Record<string, ClassroomLessonRecord[]> = {}
    for (const l of filteredLessons) {
      if (!grouped[l.track]) grouped[l.track] = []
      grouped[l.track].push(l)
    }
    return grouped
  }, [filteredLessons])

  if (loading) return <LoadingState label="Preparando sua Sala de Aula Planner 360…" />

  const openCreateModal = () => {
    setLessonToEdit(null)
    setEditorOpen(true)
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
      const code = `MC-${trackName.slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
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
      <CourseTurboGeneratorModal
        open={turboModalOpen}
        onClose={() => setTurboModalOpen(false)}
        onCourseCreated={() => void loadData()}
      />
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
      <LessonAdvancedEditorModal
        open={advancedEditorOpen}
        lesson={advancedEditorLesson}
        initialTab={advancedEditorInitialTab}
        onClose={() => setAdvancedEditorOpen(false)}
        onSaved={() => {
          void loadData()
          toast.success('Aula atualizada com sucesso!')
        }}
      />
      <LessonPlayerModal
        open={playerOpen}
        lesson={lessonToPlay}
        onClose={() => setPlayerOpen(false)}
      />
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Cabeçalho do Perfil do Aluno */}
        <StudentProfileHeader />

        {/* Toggle superior com as visões da Sala de Aula e Trilhas com IA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setViewMode('tracks')}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                viewMode === 'tracks'
                  ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
                  : 'bg-violet-100/60 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900/50',
              )}
            >
              <span>🧠</span>
              <span>Trilhas com IA</span>
              <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[9px] font-black uppercase">
                Novo
              </span>
            </button>
            <button
              onClick={() => setViewMode('modern')}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                viewMode === 'modern'
                  ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
                  : 'bg-violet-100/60 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900/50',
              )}
            >
              <span>💻</span>
              <span>Módulos & Conectinove</span>
            </button>
            <button
              onClick={() => setViewMode('excel')}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                viewMode === 'excel'
                  ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
                  : 'bg-violet-100/60 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900/50',
              )}
            >
              <span>📖</span>
              <span>Excel Essencial (Grade de Aulas)</span>
            </button>
            <button
              onClick={() => setViewMode('all')}
              className={cn(
                'rounded-full px-4 py-2 text-xs font-black transition-all flex items-center gap-1.5 shadow-2xs',
                viewMode === 'all'
                  ? 'bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-md'
                  : 'bg-violet-100/60 dark:bg-violet-950/40 text-violet-800 dark:text-violet-300 hover:bg-violet-200/60 dark:hover:bg-violet-900/50',
              )}
            >
              <span>📚</span>
              <span>Catálogo Geral ({lessons.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <>
                <Button
                  onClick={() => setTurboModalOpen(true)}
                  size="sm"
                  className="rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white text-xs font-black shadow-xs hover:opacity-95"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  Gerador Turbo IA
                </Button>
                <Button
                  onClick={openCreateModal}
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Nova Aula
                </Button>
              </>
            )}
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
        {viewMode === 'tracks' ? (
          <LearningTracksView />
        ) : viewMode === 'excel' ? (
          <ExcelCourseLessonListView
            lessons={lessons}
            headerSettings={headerSettings}
            isAdmin={isAdmin}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onOpenBasicEditor={(lesson) => openEditModal(lesson)}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onReload={() => void loadData()}
          />
        ) : viewMode === 'modern' ? (
          <ModernCourseExperience
            courseModules={courseModules}
            lessons={lessons}
            progressMap={progressMap}
            headerSettings={headerSettings}
            isAdmin={isAdmin}
            onToggleLessonComplete={async (lessonId, currentStatus) => {
              const nextStatus = currentStatus === 'concluida' ? 'nao_iniciada' : 'concluida'
              await handleStatusChange(lessonId, nextStatus)
            }}
            onSaveHeaderSettings={handleSaveHeaderSettings}
            onSaveModuleConectinove={handleSaveModuleConectinove}
            onReloadLessons={() => void loadData()}
            onOpenCertificate={() => navigate('/certificados')}
            onOpenCarteirinha={() => navigate('/minha-conta')}
            onOpenLab={() => navigate('/simulado')}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onPlayLesson={(lesson) => openPlayer(lesson)}
          />
        ) : (
          <>
            <PageHeader
              eyebrow="PLANNER 360 · SALA DE AULA"
              title="Sala de Aula e Trilhas de Estudo"
              description="Acesse aulas estruturadas por disciplina, assista aos vídeos, baixe PDFs de apoio, acumule +20 XP por aula concluída e fortaleça sua rotina rumo à aprovação."
            />

            {/* Barra de Progresso Geral */}
            <Surface className="overflow-hidden p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-[0_6px_18px_rgba(168,85,247,0.3)]">
                    <GraduationCap className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="overline">SEU DESEMPENHO NA SALA DE AULA</p>
                    <h3 className="text-xl font-black">
                      {completedLessonsCount} de {totalLessons} aulas concluídas
                    </h3>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-2xl font-black text-violet-600 dark:text-violet-400">
                      {overallProgressPct}%
                    </span>
                    <span className="block text-[11px] font-bold text-muted-foreground">
                      Aproveitamento Total
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <Progress
                  value={overallProgressPct}
                  className="h-3.5 rounded-full bg-violet-100 [&>div]:bg-gradient-to-r [&>div]:from-violet-500 [&>div]:via-fuchsia-500 [&>div]:to-pink-500 dark:bg-violet-900/30"
                />
              </div>

              {/* Cards de progresso rápido por trilha */}
              <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {tracks.map((t) => {
                  const trackLessons = lessons.filter((l) => l.track === t)
                  const trackCompleted = trackLessons.filter(
                    (l) => progressMap.get(l.id)?.status === 'concluida',
                  ).length
                  const pct =
                    trackLessons.length > 0
                      ? Math.round((trackCompleted / trackLessons.length) * 100)
                      : 0
                  const meta = trackMeta[t as LessonTrack] || {
                    emoji: '📖',
                    badgeClass: 'bg-violet-100 text-violet-700',
                  }
                  return (
                    <button
                      key={t}
                      onClick={() => setSelectedTrack(selectedTrack === t ? 'todas' : t)}
                      className={cn(
                        'flex flex-col items-start rounded-2xl border p-3 text-left transition hover:-translate-y-0.5',
                        selectedTrack === t
                          ? 'border-violet-500 bg-violet-50/70 shadow-sm dark:border-violet-400 dark:bg-violet-900/30'
                          : 'border-violet-100 bg-white/50 dark:border-violet-900/50 dark:bg-white/[0.02]',
                      )}
                    >
                      <span className="text-base">{meta.emoji}</span>
                      <strong className="mt-1 block text-xs font-black truncate w-full">{t}</strong>
                      <span className="mt-0.5 text-[10px] font-bold text-muted-foreground">
                        {trackCompleted}/{trackLessons.length} · {pct}%
                      </span>
                    </button>
                  )
                })}
              </div>
            </Surface>

            {/* Barra de Busca e Filtros Avançados */}
            <Surface className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                {/* Campo de Busca por Texto */}
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar aula por título, tema ou assunto..."
                    className="h-10 pl-10 pr-9 rounded-full border-violet-200 bg-background text-sm focus-visible:ring-violet-400 dark:border-violet-800"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Controles de Filtros Avançados */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Filtro de Duração */}
                  <div className="flex items-center gap-1 bg-violet-50/70 p-1 rounded-full border border-violet-100 dark:bg-white/5 dark:border-violet-900">
                    <Clock className="ml-2 h-3.5 w-3.5 text-violet-500" />
                    <button
                      onClick={() => setDurationFilter('todas')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        durationFilter === 'todas'
                          ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Todas durações
                    </button>
                    <button
                      onClick={() => setDurationFilter('ate_15')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        durationFilter === 'ate_15'
                          ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Até 15 min
                    </button>
                    <button
                      onClick={() => setDurationFilter('15_30')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        durationFilter === '15_30'
                          ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      15–30 min
                    </button>
                    <button
                      onClick={() => setDurationFilter('mais_30')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        durationFilter === 'mais_30'
                          ? 'bg-white text-violet-700 shadow-xs dark:bg-violet-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      30+ min
                    </button>
                  </div>

                  {/* Filtro de Status de Conclusão */}
                  <div className="flex items-center gap-1 bg-violet-50/70 p-1 rounded-full border border-violet-100 dark:bg-white/5 dark:border-violet-900">
                    <Filter className="ml-2 h-3.5 w-3.5 text-pink-500" />
                    <button
                      onClick={() => setStatusFilter('todas')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        statusFilter === 'todas'
                          ? 'bg-white text-pink-700 shadow-xs dark:bg-pink-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Todos status
                    </button>
                    <button
                      onClick={() => setStatusFilter('nao_iniciada')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        statusFilter === 'nao_iniciada'
                          ? 'bg-white text-slate-800 shadow-xs dark:bg-slate-800 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Não iniciadas
                    </button>
                    <button
                      onClick={() => setStatusFilter('em_andamento')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        statusFilter === 'em_andamento'
                          ? 'bg-white text-amber-700 shadow-xs dark:bg-amber-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Em andamento
                    </button>
                    <button
                      onClick={() => setStatusFilter('concluida')}
                      className={cn(
                        'rounded-full px-2.5 py-1 text-[11px] font-bold transition',
                        statusFilter === 'concluida'
                          ? 'bg-white text-emerald-700 shadow-xs dark:bg-emerald-900 dark:text-white'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      Concluídas
                    </button>
                  </div>
                </div>
              </div>

              {/* Filtros em chips de Trilha */}
              <div className="flex items-center justify-between gap-2 border-t border-violet-100 pt-3 dark:border-violet-900/50">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    onClick={() => setSelectedTrack('todas')}
                    className={cn(
                      'rounded-full px-4 py-1.5 text-xs font-black transition whitespace-nowrap',
                      selectedTrack === 'todas'
                        ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-xs'
                        : 'border border-violet-100 bg-white/70 text-muted-foreground hover:bg-violet-50 dark:border-violet-900 dark:bg-white/5',
                    )}
                  >
                    Todas as Trilhas ({lessons.length})
                  </button>
                  {tracks.map((t) => {
                    const count = lessons.filter((l) => l.track === t).length
                    const active = selectedTrack === t
                    return (
                      <button
                        key={t}
                        onClick={() => setSelectedTrack(t)}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-black transition whitespace-nowrap',
                          active
                            ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white shadow-xs'
                            : 'border border-violet-100 bg-white/70 text-muted-foreground hover:bg-violet-50 dark:border-violet-900 dark:bg-white/5',
                        )}
                      >
                        <span>{trackMeta[t as LessonTrack]?.emoji || '📖'}</span>
                        <span>{t}</span>
                        <span className="opacity-70 text-[10px]">({count})</span>
                      </button>
                    )
                  })}
                </div>

                {/* Contagem e Limpar filtros */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-muted-foreground">
                    <strong className="text-foreground">{filteredLessons.length}</strong>{' '}
                    {filteredLessons.length === 1 ? 'aula encontrada' : 'aulas encontradas'}
                  </span>
                  {hasActiveFilters && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={clearAllFilters}
                      className="h-7 rounded-full text-xs font-bold text-violet-600 hover:bg-violet-50 dark:text-violet-400"
                    >
                      <RotateCcw className="mr-1 h-3 w-3" />
                      Limpar filtros
                    </Button>
                  )}
                </div>
              </div>
            </Surface>

            {/* Lista de Aulas agrupadas */}
            {filteredLessons.length === 0 ? (
              <Surface className="p-8 text-center space-y-3">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
                  <Search className="h-7 w-7" />
                </div>
                <h3 className="text-base font-black">Nenhuma aula encontrada com esses filtros</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Nenhuma aula corresponde aos critérios combinados de busca, duração, status ou
                  trilha selecionada.
                </p>
                <Button
                  variant="outline"
                  onClick={clearAllFilters}
                  className="rounded-full text-xs font-bold mt-2 border-violet-200"
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  Limpar todos os filtros
                </Button>
              </Surface>
            ) : (
              Object.entries(lessonsByTrack).map(([trackName, trackLessons]) => {
                const meta = trackMeta[trackName as LessonTrack] || {
                  emoji: '📖',
                  colorClass: 'from-violet-500 to-pink-500',
                  badgeClass: 'bg-violet-100 text-violet-700',
                  borderClass: 'border-violet-100',
                }
                const trackCompleted = trackLessons.filter(
                  (l) => progressMap.get(l.id)?.status === 'concluida',
                ).length
                const trackPct = Math.round((trackCompleted / trackLessons.length) * 100)

                return (
                  <section key={trackName} className="space-y-4">
                    <div className="flex items-center justify-between border-b border-violet-100 pb-2 dark:border-violet-900">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{meta.emoji}</span>
                        <div>
                          <h3 className="text-lg font-black tracking-tight">{trackName}</h3>
                          <p className="text-xs text-muted-foreground">
                            {trackCompleted} de {trackLessons.length} aulas concluídas ({trackPct}%)
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {trackPct === 100 && (
                          <Button
                            size="sm"
                            disabled={issuingTrack === trackName}
                            onClick={() => void handleIssueCertificate(trackName, trackLessons)}
                            className="gradient-button rounded-full text-xs font-black shadow-sm"
                          >
                            <Award className="mr-1.5 h-3.5 w-3.5" />
                            {certificates.some((c) => c.track === trackName)
                              ? 'Baixar Certificado (PDF)'
                              : 'Emitir Certificado (PDF)'}
                          </Button>
                        )}
                        <span
                          className={cn(
                            'rounded-full px-3 py-1 text-xs font-extrabold',
                            meta.badgeClass,
                          )}
                        >
                          Trilha Oficial
                        </span>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {trackLessons.map((lesson) => {
                        const currentProgress = progressMap.get(lesson.id)
                        const status = currentProgress?.status || 'nao_iniciada'
                        const isCompleted = status === 'concluida'
                        const isInProgress = status === 'em_andamento'
                        const isBusy = updatingId === lesson.id

                        return (
                          <Surface
                            key={lesson.id}
                            className={cn(
                              'flex flex-col justify-between p-5 transition duration-200 card-lift',
                              isCompleted &&
                                'border-emerald-200 bg-emerald-50/20 dark:border-emerald-900/40 dark:bg-emerald-950/10',
                            )}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="soft-badge text-[10px]">
                                    Aula #{lesson.order || 1} · {lesson.track}
                                  </span>
                                  {!lesson.published && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                                      <EyeOff className="h-3 w-3" />
                                      Rascunho
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {isAdmin && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => openEditModal(lesson)}
                                      className="h-7 w-7 p-0 rounded-full text-muted-foreground hover:text-violet-600 hover:bg-violet-50"
                                      title="Editar aula (Admin)"
                                    >
                                      <Pencil className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                  {isCompleted && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-black text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      Concluída
                                    </span>
                                  )}
                                  {isInProgress && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-black text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                                      <PlayCircle className="h-3.5 w-3.5" />
                                      Em andamento
                                    </span>
                                  )}
                                  {!isCompleted && !isInProgress && (
                                    <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                                      Não iniciada
                                    </span>
                                  )}
                                </div>
                              </div>

                              <h4 className="mt-3 text-base font-black leading-snug tracking-tight">
                                {lesson.title}
                              </h4>
                              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                                {lesson.description}
                              </p>
                            </div>

                            <div className="mt-4 border-t border-violet-100 pt-3 dark:border-violet-900/50">
                              <div className="flex items-center justify-between text-[11px] font-extrabold text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 text-violet-500" />
                                  {lesson.duration_minutes} minutos
                                </span>
                                <span className="flex items-center gap-1 text-violet-600 dark:text-violet-400">
                                  <Trophy className="h-3.5 w-3.5" />
                                  +20 XP ao concluir
                                </span>
                              </div>

                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                {/* Botão de assistir / reproduzir aula */}
                                {(lesson.video_file || lesson.video_url || lesson.pdf_file) && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openPlayer(lesson)}
                                    className="h-9 rounded-full border-violet-200 px-3 text-xs font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                                  >
                                    {lesson.video_file || lesson.video_url ? (
                                      <>
                                        <Video className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                                        Assistir Aula
                                      </>
                                    ) : (
                                      <>
                                        <FileText className="mr-1.5 h-3.5 w-3.5 text-pink-600" />
                                        Ver Material
                                      </>
                                    )}
                                  </Button>
                                )}

                                {/* Anexo PDF direto */}
                                {lesson.pdf_file && (
                                  <a
                                    href={fileUrl(lesson, lesson.pdf_file)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-pink-200 bg-pink-50/70 px-3 text-xs font-black text-pink-700 hover:bg-pink-100 dark:border-pink-900 dark:bg-pink-950/30 dark:text-pink-300"
                                  >
                                    <FileText className="h-3 w-3" />
                                    PDF
                                    <ExternalLink className="h-2.5 w-2.5" />
                                  </a>
                                )}

                                {/* Link de material complementar */}
                                {lesson.material_url && (
                                  <a
                                    href={lesson.material_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-violet-200 bg-white px-3 text-xs font-bold text-violet-600 hover:bg-violet-50 dark:border-violet-800 dark:bg-white/5 dark:text-violet-300"
                                  >
                                    <ExternalLink className="h-3 w-3" />
                                    Link
                                  </a>
                                )}

                                {!isCompleted ? (
                                  <>
                                    {!isInProgress && (
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={isBusy}
                                        onClick={() =>
                                          handleStatusChange(lesson.id, 'em_andamento')
                                        }
                                        className="rounded-full text-xs font-bold"
                                      >
                                        <PlayCircle className="mr-1.5 h-3.5 w-3.5 text-violet-500" />
                                        Iniciar aula
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      disabled={isBusy}
                                      onClick={() => handleStatusChange(lesson.id, 'concluida')}
                                      className="gradient-button ml-auto rounded-full px-4 text-xs font-black shadow-sm"
                                    >
                                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                      Marcar como concluída
                                    </Button>
                                  </>
                                ) : (
                                  <div className="ml-auto flex items-center gap-2">
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      disabled={isBusy}
                                      onClick={() => handleStatusChange(lesson.id, 'em_andamento')}
                                      className="h-8 rounded-full text-[11px] text-muted-foreground hover:text-foreground"
                                      title="Voltar para em andamento"
                                    >
                                      <RotateCcw className="mr-1 h-3 w-3" />
                                      Revisar aula
                                    </Button>
                                    <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-600 dark:text-emerald-400">
                                      <CheckCircle2 className="h-4 w-4" />
                                      Aula dominada!
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </Surface>
                        )
                      })}
                    </div>
                  </section>
                )
              })
            )}
          </>
        )}
      </div>
    </>
  )
}
