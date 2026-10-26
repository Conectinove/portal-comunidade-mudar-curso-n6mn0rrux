import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  PlayCircle,
  Video,
  Plus,
  ArrowRight,
  Sparkles,
  Home,
  BookOpen,
  Gamepad2,
  Bot,
  Users,
  Film,
  Award,
  Loader2,
  Clock,
  Lock,
  ChevronRight,
  Check,
  ShieldCheck,
  GraduationCap,
  X,
  ExternalLink,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { recordJourneyEvent } from '@/services/studentJourneyService'
import {
  getStudentOnboardingProgress,
  updateStudentOnboardingProgress,
  creditUserXp,
  listTutorialProjects,
  createTutorialProject,
  type StudentOnboardingProgress,
  type TutorialProject,
} from '@/services/studentPortal'

interface TutorialItem {
  id: string
  icon: typeof Home
  title: string
  duration: string
  description: string
  videoUrl?: string
}

const ESSENTIAL_TUTORIALS: TutorialItem[] = [
  {
    id: 'tut-1',
    icon: Home,
    title: 'Navegação essencial da plataforma',
    duration: '3:45',
    description:
      'Aprenda a circular pelas salas de aula, dashboard, atalhos rápidos e canais de apoio.',
  },
  {
    id: 'tut-2',
    icon: BookOpen,
    title: 'Métodos de estudo de alta performance',
    duration: '5:20',
    description:
      'Como aplicar a repetição espaçada, revisão ativa e o Método MUDAR no seu dia a dia.',
  },
  {
    id: 'tut-3',
    icon: Gamepad2,
    title: 'Gamificação, XP e conquistas',
    duration: '4:15',
    description:
      'Entenda os níveis, recompensas, ranking semanal e como subir de posição estudando.',
  },
  {
    id: 'tut-4',
    icon: Bot,
    title: 'Seu copiloto de IA pessoal',
    duration: '6:00',
    description:
      'Como tirar dúvidas instantâneas, gerar flashcards e resumir temas difíceis com IA.',
  },
  {
    id: 'tut-5',
    icon: Users,
    title: 'Comunidade, mentores e networking',
    duration: '4:30',
    description:
      'Participe das discussões no feed, crie conexões profissionais e troque experiências.',
  },
]

interface MissionItem {
  id: string
  title: string
  description: string
  xp: number
  targetUrl: string
}

const INITIAL_MISSIONS: MissionItem[] = [
  {
    id: 'missao-1',
    title: 'Configure seu perfil',
    description: 'Adicione suas informações para personalizar sua experiência',
    xp: 100,
    targetUrl: '/comunidade/perfil',
  },
  {
    id: 'missao-2',
    title: 'Conclua os tutoriais essenciais',
    description: 'Aprenda a usar todas as ferramentas disponíveis',
    xp: 100,
    targetUrl: '#tutoriais',
  },
  {
    id: 'missao-3',
    title: 'Lance seu primeiro flashcard',
    description: 'Comece a memorizar conceitos importantes',
    xp: 30,
    targetUrl: '/comunidade/simulado',
  },
  {
    id: 'missao-4',
    title: 'Ative o copiloto de IA',
    description: 'Faça uma pergunta sobre qualquer tema de estudo',
    xp: 30,
    targetUrl: '/comunidade/assistente',
  },
  {
    id: 'missao-5',
    title: 'Conecte-se à comunidade',
    description: 'Descubra eventos, projetos e mentores',
    xp: 50,
    targetUrl: '/comunidade',
  },
  {
    id: 'missao-6',
    title: 'Monte sua agenda de estudos',
    description: 'Planeje seus horários de estudo com ajuda da IA',
    xp: 50,
    targetUrl: '/comunidade/calendario',
  },
  {
    id: 'missao-7',
    title: 'Decole na sua primeira aula',
    description: 'Comece sua jornada de aprendizado',
    xp: 100,
    targetUrl: '/comunidade/sala-de-aula',
  },
]

export default function StudentOnboarding() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [loading, setLoading] = useState(true)
  const [progressData, setProgressData] = useState<StudentOnboardingProgress | null>(null)
  const [tutorialProjects, setTutorialProjects] = useState<TutorialProject[]>([])
  const [activeVideoModal, setActiveVideoModal] = useState<TutorialItem | null>(null)
  const [newProjectModalOpen, setNewProjectModalOpen] = useState(false)
  const [newProjectTitle, setNewProjectTitle] = useState('')
  const [newProjectScenes, setNewProjectScenes] = useState(4)
  const [newProjectDuration, setNewProjectDuration] = useState(16)
  const [savingAction, setSavingAction] = useState(false)

  const studentName = user?.name || 'Ronaldo Barreto'

  useEffect(() => {
    if (!user) return
    let isMounted = true

    async function loadData() {
      try {
        const [prog, projects] = await Promise.all([
          getStudentOnboardingProgress(user!.id),
          listTutorialProjects(user!.id),
        ])
        if (isMounted) {
          setProgressData(prog)
          setTutorialProjects(projects)
        }
      } catch (err) {
        console.error('Erro ao carregar onboarding:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadData()
    return () => {
      isMounted = false
    }
  }, [user])

  const watchedCount = progressData?.watched_tutorials?.length || 0
  const completedMissionsCount = progressData?.completed_missions?.length || 1

  const isBolsista =
    progressData?.enrollment_type === 'bolsa' ||
    progressData?.enrollment_type === 'isencao' ||
    progressData?.enrollment_type === 'cortesia' ||
    Boolean((user as Record<string, unknown> | null | undefined)?.is_bolsista) ||
    Boolean((user as Record<string, unknown> | null | undefined)?.bolsista) ||
    (user as Record<string, unknown> | null | undefined)?.tipo_aluno === 'bolsista'

  const courseTitle = progressData?.course_title || 'Comunidade MudarCurso'

  // Cálculo real de progresso (%):
  // 3 pilares: Tour guiado (1/1 = 15%), Tutoriais (0..5 = 35%), Missões (1..7 = 50%)
  const tourWeight = progressData?.guided_tour_done ? 15 : 0
  const tutorialsWeight = Math.round((watchedCount / 5) * 35)
  const missionsWeight = Math.round((completedMissionsCount / 7) * 50)
  const totalPercentage = Math.min(100, tourWeight + tutorialsWeight + missionsWeight)

  const timelineSteps = progressData?.step_timeline || []

  const handleToggleWatchedTutorial = async (tutorialId: string) => {
    if (!user || !progressData) return
    const current = progressData.watched_tutorials || []
    const isWatched = current.includes(tutorialId)
    const updatedWatched = isWatched
      ? current.filter((id) => id !== tutorialId)
      : [...current, tutorialId]

    // Se assistiu todos os 5 tutoriais, auto-completa a missão 2
    let updatedMissions = [...(progressData.completed_missions || [])]
    let updatedClaimed = [...(progressData.claimed_xp_missions || [])]
    let addedXp = 0

    if (updatedWatched.length === 5 && !updatedMissions.includes('missao-2')) {
      updatedMissions.push('missao-2')
      if (!updatedClaimed.includes('missao-2')) {
        updatedClaimed.push('missao-2')
        addedXp += 100
        await creditUserXp(user.id, 100)
      }
    }

    try {
      const updated = await updateStudentOnboardingProgress(progressData.id, {
        watched_tutorials: updatedWatched,
        completed_missions: updatedMissions,
        claimed_xp_missions: updatedClaimed,
        total_xp_earned: (progressData.total_xp_earned || 0) + addedXp,
      })
      setProgressData(updated)
      toast({
        title: isWatched ? 'Marcado como não visto' : 'Tutorial concluído! 🎓',
        description: isWatched
          ? 'Você pode assistir novamente a qualquer momento.'
          : 'Excelente! Seu progresso no onboarding foi atualizado.',
      })
    } catch {
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível atualizar o tutorial.',
        variant: 'destructive',
      })
    }
  }

  const handleAccessMission = async (mission: MissionItem) => {
    if (!user || !progressData) return
    const completed = progressData.completed_missions || []
    const claimed = progressData.claimed_xp_missions || []

    if (!completed.includes(mission.id)) {
      const newCompleted = [...completed, mission.id]
      const newClaimed = [...claimed, mission.id]
      const newTotalXp = (progressData.total_xp_earned || 0) + mission.xp

      try {
        await creditUserXp(user.id, mission.xp)
        const updated = await updateStudentOnboardingProgress(progressData.id, {
          completed_missions: newCompleted,
          claimed_xp_missions: newClaimed,
          total_xp_earned: newTotalXp,
        })
        setProgressData(updated)

        // Registrar evento de jornada (Spec §3)
        void recordJourneyEvent({
          person_id: user.id,
          event_type: 'onboarding_step_completed',
          channel: 'site',
          metadata: { mission_id: mission.id, title: mission.title, xp: mission.xp },
        })

        toast({
          title: `Missão cumprida! +${mission.xp} XP 🌟`,
          description: `Você avançou em "${mission.title}".`,
        })
      } catch (err) {
        console.warn('Erro ao atualizar missão:', err)
      }
    }

    if (mission.targetUrl.startsWith('#')) {
      const el = document.getElementById(mission.targetUrl.replace('#', ''))
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate(mission.targetUrl)
    }
  }

  const handleCreateNewProject = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !newProjectTitle.trim()) return
    setSavingAction(true)
    try {
      const created = await createTutorialProject(user.id, {
        title: newProjectTitle.trim(),
        scenes_count: newProjectScenes,
        duration_seconds: newProjectDuration,
        status: 'pronto',
      })
      setTutorialProjects((prev) => [created, ...prev])
      setNewProjectModalOpen(false)
      setNewProjectTitle('')
      toast({
        title: 'Vídeo Tutorial Criado! 🎬',
        description: `O projeto "${created.title}" foi registrado com sucesso.`,
      })
    } catch {
      toast({
        title: 'Erro ao criar projeto',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSavingAction(false)
    }
  }

  const handleSkipOrContinue = async (mode: 'skip' | 'complete') => {
    if (!user || !progressData) {
      navigate('/aluno')
      return
    }
    try {
      await updateStudentOnboardingProgress(progressData.id, {
        skipped: mode === 'skip',
        completed: true,
        completed_at: new Date().toISOString(),
      })
    } catch (err) {
      console.warn('Non-fatal onboarding completion update:', err)
    }
    navigate('/aluno')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-violet-50/50 p-6 text-center dark:bg-zinc-950">
        <Loader2 className="h-10 w-10 animate-spin text-violet-600 mb-4" />
        <h2 className="text-base font-extrabold text-foreground">Carregando Primeiros Passos...</h2>
        <p className="text-xs text-muted-foreground mt-1">
          Sincronizando seu progresso com o MudarCurso.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#faf8ff] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 pb-20">
      {/* Top Banner / Breadcrumb */}
      <div className="border-b border-violet-100/80 bg-white/80 backdrop-blur-md px-4 py-3 sm:px-8 dark:border-zinc-800 dark:bg-zinc-900/80 sticky top-0 z-20">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white font-black text-sm shadow-sm shadow-violet-500/20">
              MC
            </span>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-400">
                Onboarding do Aluno
              </span>
              <h1 className="text-xs font-bold text-muted-foreground">Primeiros Passos</h1>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleSkipOrContinue('skip')}
            className="text-xs font-bold text-violet-700 hover:bg-violet-50 hover:text-violet-900 dark:text-violet-300 dark:hover:bg-zinc-800"
          >
            Continuar na sala do aluno
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-8">
        {/* CABEÇALHO COM DISTINÇÃO BOLSA VS PAGO E ATIVAÇÃO AUTOMÁTICA */}
        <div className="rounded-3xl border border-violet-200/60 bg-gradient-to-br from-white via-violet-50/40 to-white p-6 sm:p-10 shadow-sm dark:border-zinc-800 dark:from-zinc-900 dark:via-violet-950/20 dark:to-zinc-900 relative overflow-hidden">
          <div className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 dark:bg-violet-950/80 dark:text-violet-300">
                <Sparkles className="h-3.5 w-3.5" />
                Boas-vindas ao MudarCurso
              </span>

              {isBolsista ? (
                <Badge className="bg-amber-500 hover:bg-amber-600 text-white font-black text-xs px-2.5 py-0.5 rounded-full shadow-xs">
                  🎓 Bolsa de Estudos Ativa
                </Badge>
              ) : (
                <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-2.5 py-0.5 rounded-full shadow-xs">
                  ✓ Matrícula Paga Confirmada
                </Badge>
              )}

              {courseTitle && (
                <span className="text-xs font-bold text-muted-foreground">• {courseTitle}</span>
              )}
            </div>

            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
              {studentName}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed font-medium">
              Sua matrícula foi ativada com sucesso! Seus primeiros passos já estão preparados para
              acelerar seus estudos na Comunidade MudarCurso.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button
                asChild
                className="bg-violet-600 hover:bg-violet-700 text-white font-black text-xs h-9 px-4 rounded-xl shadow-sm shadow-violet-500/20"
              >
                <a href="#timeline-etapas">
                  <span>Começar agora</span>
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="text-xs font-bold h-9 px-4 rounded-xl border-violet-200 dark:border-zinc-700"
              >
                <a href="/comunidade/sala-de-aula">
                  <GraduationCap className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                  Ir direto para Sala de Aula
                </a>
              </Button>
            </div>
          </div>

          {/* CARD DE PROGRESSO CALCULADO REAL */}
          <div className="mt-8 rounded-2xl border border-violet-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-400">
                  Seu progresso de integração
                </span>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-3xl font-black text-zinc-900 dark:text-white">
                    {totalPercentage}%
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground">
                    concluído da jornada inicial
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Matrícula ativa (100%)
                </span>
                <span className="inline-flex items-center gap-1">
                  <PlayCircle className="h-4 w-4 text-violet-500" />
                  Tutoriais ({watchedCount}/5)
                </span>
                <span className="inline-flex items-center gap-1">
                  <Award className="h-4 w-4 text-amber-500" />
                  Missões ({completedMissionsCount}/7)
                </span>
              </div>
            </div>
            <Progress value={totalPercentage} className="h-3 bg-violet-100 dark:bg-zinc-800" />
          </div>
        </div>

        {/* TIMELINE DE ETAPAS DO ONBOARDING (REQUISITO 1) */}
        <section id="timeline-etapas" className="mt-10 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-400">
                Trilha de Integração
              </span>
              <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                Timeline de Etapas do Onboarding
              </h3>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                Progresso salvo automaticamente para retomar de onde parou.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {timelineSteps.map((step, idx) => {
              return (
                <div
                  key={step.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition-all duration-200 ${
                    step.completed
                      ? 'border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-950/40 dark:bg-emerald-950/10'
                      : step.unlocked
                        ? 'border-violet-200 bg-white hover:border-violet-400 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs'
                        : 'border-zinc-200/60 bg-zinc-50/50 dark:border-zinc-800/50 dark:bg-zinc-900/40 opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-black text-xs transition-colors duration-200 ${
                        step.completed
                          ? 'bg-emerald-500 text-white'
                          : step.unlocked
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {step.completed ? (
                        <Check className="h-4 w-4" />
                      ) : step.unlocked ? (
                        <span>{idx + 1}</span>
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                          Etapa {idx + 1}
                        </span>
                        <h4 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                          {step.title}
                        </h4>
                        {step.completed && (
                          <Badge className="bg-emerald-500 text-white text-[10px] font-black">
                            ✓ Concluída
                          </Badge>
                        )}
                        {!step.completed && step.unlocked && (
                          <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-black">
                            Liberada
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-normal leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    {step.actionUrl && (
                      <Button
                        size="sm"
                        disabled={!step.unlocked}
                        onClick={() => {
                          if (step.actionUrl?.startsWith('#')) {
                            const el = document.getElementById(step.actionUrl.replace('#', ''))
                            if (el) el.scrollIntoView({ behavior: 'smooth' })
                          } else if (step.actionUrl) {
                            navigate(step.actionUrl)
                          }
                        }}
                        className={`h-9 px-4 text-xs font-black transition-all duration-200 ${
                          step.completed
                            ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                            : step.unlocked
                              ? 'bg-violet-600 text-white hover:bg-violet-700 shadow-violet-500/20'
                              : 'bg-zinc-200 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-600 cursor-not-allowed'
                        }`}
                      >
                        <span>{step.actionLabel || (step.completed ? 'Rever' : 'Iniciar')}</span>
                        <ChevronRight className="ml-1 h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* SEÇÃO: TUTORIAIS ESSENCIAIS */}
        <section id="tutoriais" className="mt-10 scroll-mt-24">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                  Tutoriais essenciais
                </h3>
                <Badge className="bg-violet-600 text-white font-black hover:bg-violet-700">
                  {watchedCount}/5
                </Badge>
              </div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                Explore os temas para conhecer a plataforma.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ESSENTIAL_TUTORIALS.map((tutorial) => {
              const Icon = tutorial.icon
              const isWatched = (progressData?.watched_tutorials || []).includes(tutorial.id)
              return (
                <div
                  key={tutorial.id}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                    isWatched
                      ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/40 dark:bg-emerald-950/10'
                      : 'border-violet-100 bg-white hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                        <Clock className="h-3 w-3" />
                        {tutorial.duration}
                      </span>
                    </div>
                    <h4 className="mt-3 font-extrabold text-sm text-zinc-900 dark:text-zinc-100 leading-snug">
                      {tutorial.title}
                    </h4>
                    <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed font-normal">
                      {tutorial.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-violet-100/60 pt-3 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => setActiveVideoModal(tutorial)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 hover:text-violet-800 dark:text-violet-400"
                    >
                      <PlayCircle className="h-4 w-4" />
                      Assistir
                    </button>
                    <Button
                      size="sm"
                      variant={isWatched ? 'secondary' : 'outline'}
                      onClick={() => handleToggleWatchedTutorial(tutorial.id)}
                      className={`h-8 text-xs font-bold ${
                        isWatched
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {isWatched ? (
                        <>
                          <CheckCircle2 className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                          Visto
                        </>
                      ) : (
                        'Marcar como visto'
                      )}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* SEÇÃO: ESTÚDIO DE VÍDEOS TUTORIAIS */}
        <section className="mt-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-400">
                Estúdio de Vídeos Tutoriais
              </span>
              <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                Projetos de tutoriais
              </h3>
            </div>
            <Button
              onClick={() => setNewProjectModalOpen(true)}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 shadow-sm shadow-violet-500/20"
            >
              <Plus className="mr-1.5 h-4 w-4" />
              Novo Vídeo
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tutorialProjects.map((project) => (
              <div
                key={project.id}
                className="group relative rounded-2xl border border-violet-100 bg-white p-5 shadow-xs transition hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    <Video className="h-5 w-5" />
                  </div>
                  <Badge className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold">
                    ✓ {project.status === 'pronto' ? 'Pronto' : 'Em edição'}
                  </Badge>
                </div>

                <h4 className="mt-3 font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                  {project.title}
                </h4>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {project.scenes_count} cenas • ~{project.duration_seconds}s
                </p>

                <div className="mt-4 flex items-center justify-between pt-3 border-t border-violet-100/60 dark:border-zinc-800 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-400">
                    <Film className="h-3.5 w-3.5" />
                    Preview no Player
                  </span>
                  <span className="text-[11px] font-medium">Exportado em HD</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SEÇÃO: MISSÕES INICIAIS */}
        <section className="mt-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-zinc-900 dark:text-white">
                  Missões iniciais
                </h3>
                <Badge className="bg-violet-600 text-white font-black hover:bg-violet-700">
                  {completedMissionsCount}/7
                </Badge>
              </div>
              <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mt-0.5">
                Prepare sua jornada, um passo de cada vez.
              </p>
            </div>
            <div className="text-xs font-extrabold text-violet-700 dark:text-violet-300">
              XP Total Acumulado: {progressData?.total_xp_earned || 100} XP
            </div>
          </div>

          <div className="space-y-3">
            {INITIAL_MISSIONS.map((mission) => {
              const isCompleted = (progressData?.completed_missions || []).includes(mission.id)
              return (
                <div
                  key={mission.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border p-4 sm:p-5 transition ${
                    isCompleted
                      ? 'border-emerald-200/80 bg-emerald-50/30 dark:border-emerald-950/40 dark:bg-emerald-950/10'
                      : 'border-violet-100 bg-white hover:border-violet-300 dark:border-zinc-800 dark:bg-zinc-900 shadow-xs'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-black text-xs ${
                        isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : 'XP'}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-extrabold text-sm text-zinc-900 dark:text-zinc-100">
                          {mission.title}
                        </h4>
                        <Badge
                          variant="outline"
                          className="border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-[10px] font-black"
                        >
                          +{mission.xp} XP
                        </Badge>
                        {isCompleted && (
                          <Badge className="bg-emerald-500 text-white text-[10px] font-black hover:bg-emerald-600">
                            ✓ Feito
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 font-normal">
                        {mission.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleAccessMission(mission)}
                      className={`h-9 px-4 text-xs font-black shadow-xs ${
                        isCompleted
                          ? 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                          : 'bg-violet-600 text-white hover:bg-violet-700 shadow-violet-500/20'
                      }`}
                    >
                      <span>Acessar</span>
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* RODAPÉ DO ONBOARDING */}
        <div className="mt-12 rounded-2xl border border-violet-200/80 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-muted-foreground">
              Prefere pular o onboarding?
            </span>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Você pode voltar a esta tela a qualquer momento pelo menu em "Primeiros Passos".
            </p>
          </div>
          <Button
            size="lg"
            onClick={() => handleSkipOrContinue('complete')}
            className="bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-black text-sm px-6 h-11 shadow-md shadow-violet-600/20 hover:opacity-95"
          >
            Continuar na sala do aluno
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* MODAL: ASSISTIR TUTORIAL */}
      {activeVideoModal && (
        <Dialog open={Boolean(activeVideoModal)} onOpenChange={() => setActiveVideoModal(null)}>
          <DialogContent className="max-w-xl rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <DialogTitle className="text-base font-extrabold">
                  {activeVideoModal.title}
                </DialogTitle>
              </div>
            </DialogHeader>

            <div className="mt-2 aspect-video w-full overflow-hidden rounded-xl bg-zinc-900 flex flex-col items-center justify-center text-white relative">
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
              <PlayCircle className="h-16 w-16 text-violet-400 mb-2 relative z-10 animate-pulse" />
              <p className="text-xs font-semibold text-zinc-300 relative z-10">
                Player MudarCurso • Duração: {activeVideoModal.duration}
              </p>
              <div className="absolute bottom-3 left-4 right-4 z-10 flex items-center justify-between text-[11px] text-zinc-400">
                <span>00:00</span>
                <span>{activeVideoModal.duration}</span>
              </div>
            </div>

            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2">
              {activeVideoModal.description}
            </p>

            <DialogFooter className="mt-4 flex sm:justify-between items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveVideoModal(null)}
                className="text-xs font-bold"
              >
                Fechar
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  await handleToggleWatchedTutorial(activeVideoModal.id)
                  setActiveVideoModal(null)
                }}
                className="bg-violet-600 text-white hover:bg-violet-700 text-xs font-bold"
              >
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                Marcar como visto e fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* MODAL: NOVO PROJETO DE VÍDEO TUTORIAL */}
      {newProjectModalOpen && (
        <Dialog open={newProjectModalOpen} onOpenChange={setNewProjectModalOpen}>
          <DialogContent className="max-w-md rounded-2xl border-violet-200 dark:border-zinc-800">
            <DialogHeader>
              <DialogTitle className="text-base font-extrabold">Novo Vídeo Tutorial</DialogTitle>
            </DialogHeader>

            <form onSubmit={handleCreateNewProject} className="space-y-4 mt-2">
              <div>
                <Label htmlFor="proj-title" className="text-xs font-bold">
                  Título do Tutorial
                </Label>
                <Input
                  id="proj-title"
                  placeholder="Ex: Como Configurar Meu Cronograma"
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="proj-scenes" className="text-xs font-bold">
                    Cenas estimadas
                  </Label>
                  <Input
                    id="proj-scenes"
                    type="number"
                    min={1}
                    max={20}
                    value={newProjectScenes}
                    onChange={(e) => setNewProjectScenes(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="proj-dur" className="text-xs font-bold">
                    Duração estimada (s)
                  </Label>
                  <Input
                    id="proj-dur"
                    type="number"
                    min={5}
                    max={300}
                    value={newProjectDuration}
                    onChange={(e) => setNewProjectDuration(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                O estúdio gerará as cenas sequenciais para gravação e disponibilização no portal.
              </p>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setNewProjectModalOpen(false)}
                  disabled={savingAction}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={savingAction || !newProjectTitle.trim()}
                  className="bg-violet-600 text-white hover:bg-violet-700"
                >
                  {savingAction ? (
                    <>
                      <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                      Criando...
                    </>
                  ) : (
                    'Criar Projeto'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
