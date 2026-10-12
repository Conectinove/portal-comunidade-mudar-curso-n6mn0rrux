import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Gift,
  LoaderCircle,
  Minimize2,
  PartyPopper,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Video,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Surface, Confetti } from '@/components/community/CommunityUI'
import type { OnboardingStep, UserOnboardingRecord } from '@/types/community'
import { markWelcomeVideoWatched } from '@/services/community'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface OnboardingDashboardCardProps {
  steps: OnboardingStep[]
  percent: number
  completedCount: number
  totalCount: number
  onboardingRecord: UserOnboardingRecord | null
  claimingReward: boolean
  userId?: string
  onDismiss: () => void
  onClaimReward?: () => void
  onStepCompleted?: () => void
}

// URL oficial do vídeo institucional/guia interativo de boas-vindas
const WELCOME_EMBED_URL = 'https://www.youtube.com/embed/ScMzIvxBSi4?autoplay=1&rel=0'

const ONBOARDING_MINIMIZED_KEY = 'mudarcurso_onboarding_minimized'

// Overrides de navegação: o serviço aponta /comunidade/configuracoes para o
// passo de perfil, mas o destino correto do portal é /comunidade/perfil.
function resolveStepUrl(step: OnboardingStep): string {
  if (step.id === 'profile') return '/comunidade/perfil'
  if (step.id === 'ai_assistant') return '/comunidade/assistente'
  return step.actionUrl
}

/**
 * Card de Onboarding EMBUTIDO para o /dashboard (portal do aluno).
 * Diferente do OnboardingChecklistCard (usado no /comunidade), este:
 *  - não é modal: vive embutido no fluxo do dashboard;
 *  - pode ser MINIMIZADO (persistido em localStorage por usuário);
 *  - o X dispensa definitivamente (persistido em user_onboarding.dismissed,
 *    sem conceder XP);
 *  - fica oculto se dispensado ou se concluído com recompensa resgatada.
 */
export function OnboardingDashboardCard({
  steps,
  percent,
  completedCount,
  totalCount,
  onboardingRecord,
  claimingReward,
  userId,
  onDismiss,
  onClaimReward,
  onStepCompleted,
}: OnboardingDashboardCardProps) {
  const [expanded, setExpanded] = useState(true)
  const [showConfetti, setShowConfetti] = useState(false)
  const [videoModalOpen, setVideoModalOpen] = useState(false)
  const [markingVideo, setMarkingVideo] = useState(false)
  const [minimized, setMinimized] = useState(false)

  // Restaura estado minimizado do localStorage (por usuário).
  // Hooks SEMPRE antes de qualquer early-return (regra dos hooks do React).
  const minimizedKey = `${ONBOARDING_MINIMIZED_KEY}:${userId || onboardingRecord?.user || 'anon'}`
  useEffect(() => {
    try {
      setMinimized(localStorage.getItem(minimizedKey) === '1')
    } catch {
      /* intentionally ignored */
    }
  }, [minimizedKey])

  const isAllDone = completedCount === totalCount
  const isRewardClaimed = Boolean(onboardingRecord?.reward_claimed)
  const isDismissed = Boolean(onboardingRecord?.dismissed)

  // Oculto se dispensado OU se completo com recompensa resgatada.
  if (isDismissed || (isAllDone && isRewardClaimed)) return null

  const handleToggleMinimize = () => {
    const next = !minimized
    setMinimized(next)
    try {
      localStorage.setItem(minimizedKey, next ? '1' : '0')
    } catch {
      /* intentionally ignored */
    }
  }

  // Verifica se o vídeo de boas-vindas já foi assistido
  const welcomeStep = steps.find((s) => s.id === 'welcome_video')
  const isVideoWatched = Boolean(
    welcomeStep?.completed ||
    (onboardingRecord?.completed_steps &&
      Array.isArray(onboardingRecord.completed_steps) &&
      onboardingRecord.completed_steps.includes('welcome_video')),
  )

  // Próximo passo pendente
  const nextPendingStep = steps.find((s) => !s.completed)

  const handleOpenVideo = () => setVideoModalOpen(true)

  const handleMarkVideoWatched = async () => {
    if (isVideoWatched) return
    setMarkingVideo(true)
    try {
      const ok = await markWelcomeVideoWatched()
      if (ok) {
        setShowConfetti(true)
        toast.success('Guia de boas-vindas assistido! Passo concluído na trilha. 🎉', {
          icon: '✨',
        })
        onStepCompleted?.()
      } else {
        toast.error('Não foi possível registrar o progresso do vídeo.')
      }
    } catch {
      toast.error('Erro ao registrar a conclusão do vídeo.')
    } finally {
      setMarkingVideo(false)
    }
  }

  // Estado minimizado: barra compacta com botão de reexpanir
  if (minimized) {
    return (
      <Surface className="relative overflow-hidden rounded-3xl border-violet-100/90 bg-white/90 p-4 shadow-sm dark:border-violet-900/40 dark:bg-card/90">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-xs font-black text-foreground">
                Trilha de Boas-Vindas · {completedCount}/{totalCount} concluídos ({percent}%)
              </strong>
              <span className="block text-[10px] text-muted-foreground">
                Minimizada — seu progresso continua salvo.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="ghost"
              onClick={handleToggleMinimize}
              className="h-7 rounded-full px-2 text-[10px] font-extrabold text-violet-600 hover:bg-violet-100/50 hover:text-violet-700 dark:text-violet-400"
            >
              <RotateCcw className="mr-1 h-3 w-3" /> Reabrir
            </Button>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1.5 text-muted-foreground transition hover:bg-violet-100/60 hover:text-foreground dark:hover:bg-white/10"
              title="Dispensar trilha definitivamente"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Surface>
    )
  }

  return (
    <>
      <Confetti active={showConfetti} onDone={() => setShowConfetti(false)} />

      <Surface className="relative overflow-hidden rounded-3xl border-violet-100/90 bg-white/90 p-5 shadow-sm transition-all dark:border-violet-900/40 dark:bg-card/90">
        {/* Glow de fundo */}
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br from-pink-500/15 to-violet-600/15 blur-3xl" />

        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 text-white shadow-md shadow-violet-500/25">
              {isAllDone ? (
                <PartyPopper className="h-6 w-6 animate-bounce" />
              ) : (
                <Sparkles className="h-5 w-5 text-pink-200" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                  {isAllDone ? 'Trilha Completa 🎉' : 'Primeiros Passos'}
                </span>
                <span className="text-xs font-extrabold text-pink-600 dark:text-pink-400">
                  +50 XP de Bônus
                </span>
              </div>
              <h3 className="mt-0.5 text-base font-black text-foreground">
                {isAllDone
                  ? 'Você concluiu todos os primeiros passos da comunidade!'
                  : 'Sua Trilha de Boas-Vindas na MudarCurso'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleMinimize}
              className="rounded-full p-1.5 text-muted-foreground transition hover:bg-violet-100/60 dark:hover:bg-white/10"
              title="Minimizar (fica salvo no seu navegador)"
            >
              <Minimize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="rounded-full p-1.5 text-muted-foreground transition hover:bg-violet-100/60 hover:text-foreground dark:hover:bg-white/10"
              title="Dispensar aviso do onboarding"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Banner Interativo de Vídeo de Boas-Vindas em Destaque */}
        <div
          id="video-boas-vindas"
          className={cn(
            'mt-4 relative overflow-hidden rounded-2xl border transition-all p-4',
            isVideoWatched
              ? 'border-emerald-200/80 bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-violet-500/5 dark:border-emerald-900/40 dark:bg-emerald-950/20'
              : 'border-pink-200/80 bg-gradient-to-r from-pink-500/15 via-purple-500/15 to-violet-600/15 shadow-md shadow-pink-500/10 dark:border-pink-900/60 dark:from-pink-950/40 dark:via-purple-950/30',
          )}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleOpenVideo}
                className="relative group flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-pink-500 via-rose-500 to-violet-600 text-white shadow-md shadow-pink-500/30 hover:scale-105 active:scale-95 transition"
                title="Assistir ao vídeo de boas-vindas"
              >
                <Play className="h-5 w-5 fill-current ml-0.5 group-hover:scale-110 transition" />
                {!isVideoWatched && (
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500" />
                  </span>
                )}
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-pink-700 dark:text-pink-300">
                    🎬 Guia Interativo em Vídeo
                  </span>
                  {isVideoWatched ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Assistido
                    </span>
                  ) : (
                    <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-black uppercase text-pink-800 dark:bg-pink-950 dark:text-pink-300">
                      Recomendado
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-black text-foreground">
                  Boas-vindas à Comunidade MudarCurso & Metodologia 360
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  Aprenda como acumular XP, manter sua ofensiva, participar de grupos e aproveitar
                  as aulas.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <Button
                onClick={handleOpenVideo}
                size="sm"
                className="gradient-button rounded-full text-xs font-black h-8 px-4 shadow-sm"
              >
                <Play className="mr-1.5 h-3.5 w-3.5 fill-current" />
                {isVideoWatched ? 'Reassistir Guia' : 'Dar o Play Agora'}
              </Button>
            </div>
          </div>
        </div>

        {/* Barra de Progresso em Gradiente */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-muted-foreground">
              Progresso do Checklist:{' '}
              <span className="text-foreground">
                {completedCount} de {totalCount} concluídos
              </span>
            </span>
            <span className="bg-gradient-to-r from-violet-600 to-pink-600 bg-clip-text text-transparent">
              {percent}% concluído
            </span>
          </div>

          <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-500 to-pink-500 transition-all duration-500 shadow-xs"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        {/* Dica para o próximo passo pendente se não completou tudo */}
        {!isAllDone && nextPendingStep && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-200/60 bg-violet-50/60 p-3 dark:border-violet-900/40 dark:bg-card/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-lg">{nextPendingStep.icon}</span>
              <div className="min-w-0">
                <span className="block text-xs font-black text-foreground truncate">
                  Próxima dica: {nextPendingStep.title}
                </span>
                <span className="block text-[11px] text-muted-foreground truncate">
                  {nextPendingStep.description}
                </span>
              </div>
            </div>
            {nextPendingStep.id === 'welcome_video' ? (
              <Button
                size="sm"
                onClick={handleOpenVideo}
                className="gradient-button rounded-full h-7 px-3 text-[11px] font-black shrink-0"
              >
                {nextPendingStep.actionLabel}
                <Play className="ml-1 h-3 w-3 fill-current" />
              </Button>
            ) : (
              <Link to={resolveStepUrl(nextPendingStep)}>
                <Button
                  size="sm"
                  className="gradient-button rounded-full h-7 px-3 text-[11px] font-black shrink-0"
                >
                  {nextPendingStep.actionLabel}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* Bloco de 100% Concluído e Recompensa */}
        {isAllDone && (
          <div className="mt-4 rounded-2xl border border-pink-200 bg-gradient-to-r from-pink-500/15 via-purple-500/15 to-violet-600/15 p-4 text-center dark:border-pink-900/50">
            <div className="flex items-center justify-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              <strong className="text-sm font-black text-foreground">
                Incrível! Você explorou todas as áreas essenciais.
              </strong>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {isRewardClaimed
                ? 'Seu bônus de +50 XP de boas-vindas já foi creditado no seu perfil! Continue evoluindo.'
                : 'Resgate agora seu bônus de boas-vindas de +50 XP para seu ranking mensal e nível!'}
            </p>
            {!isRewardClaimed && onClaimReward && (
              <Button
                onClick={() => {
                  setShowConfetti(true)
                  onClaimReward()
                }}
                disabled={claimingReward}
                className="gradient-button rounded-full font-black text-xs h-9 px-6 mt-3 shadow-md"
              >
                {claimingReward ? (
                  <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <Gift className="mr-1.5 h-4 w-4" />
                )}
                Resgatar Recompensa (+50 XP) 🎁
              </Button>
            )}
          </div>
        )}

        {/* Lista expansível de itens com verificação em tempo real */}
        {expanded && (
          <div className="mt-4 space-y-2 border-t border-violet-100 pt-3 dark:border-violet-900/40">
            <div className="grid gap-2 sm:grid-cols-2">
              {steps.map((step) => {
                return (
                  <div
                    key={step.id}
                    className={cn(
                      'flex items-center justify-between gap-2.5 rounded-2xl border p-2.5 transition',
                      step.completed
                        ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-950/60 dark:bg-emerald-950/20'
                        : 'border-violet-100 bg-white/60 hover:bg-white dark:border-violet-900/30 dark:bg-card/40 dark:hover:bg-card',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="shrink-0">
                        {step.completed ? (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs">
                            <CheckCircle2 className="h-4 w-4" />
                          </span>
                        ) : (
                          <span className="flex h-6 w-6 items-center justify-center rounded-full border border-violet-200 bg-violet-50 text-[11px] font-extrabold text-violet-500 dark:border-violet-800 dark:bg-violet-950">
                            {step.icon}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <strong
                          className={cn(
                            'block text-xs font-black truncate',
                            step.completed
                              ? 'text-emerald-950 dark:text-emerald-300 line-through opacity-85'
                              : 'text-foreground',
                          )}
                        >
                          {step.title}
                        </strong>
                        <p className="text-[10px] text-muted-foreground line-clamp-1">
                          {step.description}
                        </p>
                      </div>
                    </div>

                    {!step.completed &&
                      (step.id === 'welcome_video' ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={handleOpenVideo}
                          className="h-7 rounded-full px-2 text-[10px] font-extrabold text-violet-600 hover:bg-violet-100/50 hover:text-violet-700 dark:text-violet-400 shrink-0"
                          title="Assistir vídeo de boas-vindas"
                        >
                          Ver <Play className="ml-0.5 h-3 w-3 fill-current" />
                        </Button>
                      ) : (
                        <Link to={resolveStepUrl(step)} className="shrink-0">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 rounded-full px-2 text-[10px] font-extrabold text-violet-600 hover:bg-violet-100/50 hover:text-violet-700 dark:text-violet-400"
                            title={step.actionLabel}
                          >
                            Ir <ChevronRight className="ml-0.5 h-3 w-3" />
                          </Button>
                        </Link>
                      ))}
                  </div>
                )
              })}
            </div>

            {/* Ação discreta de recolher a lista (sem persistir) */}
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground transition hover:bg-violet-100/50 hover:text-violet-600 dark:hover:bg-white/5"
              >
                Recolher lista <ChevronUp className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {!expanded && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground transition hover:bg-violet-100/50 hover:text-violet-600 dark:hover:bg-white/5"
            >
              Ver todos os {totalCount} passos <ChevronDown className="h-3 w-3" />
            </button>
          </div>
        )}
      </Surface>

      {/* Modal Interativo do Player de Vídeo de Boas-Vindas */}
      <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl rounded-[28px] border-violet-200 dark:border-violet-900">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <span className="soft-badge text-[10px] font-black uppercase">
                Trilha de Boas-Vindas · Planner 360
              </span>
              <span className="text-xs text-muted-foreground font-semibold">3 min de duração</span>
            </div>
            <DialogTitle className="text-xl font-black text-foreground">
              Guia de Boas-Vindas à Comunidade MudarCurso 🎓
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              Descubra os principais recursos da plataforma: ranking de XP, Sala de Aula, grupos de
              estudos com chat em tempo real, duelos de amigos e simulados semanais.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Player de Vídeo Responsivo */}
            <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-xl ring-1 ring-violet-500/20">
              <iframe
                src={WELCOME_EMBED_URL}
                title="Guia Interativo de Boas-Vindas da Comunidade MudarCurso"
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Ações de Conclusão */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
              <div className="text-xs text-muted-foreground">
                {isVideoWatched ? (
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" /> Passo concluído! Você já assistiu a este
                    guia.
                  </span>
                ) : (
                  <span>Clique abaixo para marcar como assistido e avançar na sua trilha.</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setVideoModalOpen(false)}
                  className="rounded-full text-xs font-extrabold h-9 px-4"
                >
                  Fechar
                </Button>

                {!isVideoWatched ? (
                  <Button
                    size="sm"
                    disabled={markingVideo}
                    onClick={() => {
                      void handleMarkVideoWatched().then(() => {
                        setVideoModalOpen(false)
                      })
                    }}
                    className="gradient-button rounded-full text-xs font-black h-9 px-5 shadow-md"
                  >
                    {markingVideo ? (
                      <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />
                    )}
                    Marcar como Assistido (+Avançar)
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setShowConfetti(true)
                      setVideoModalOpen(false)
                    }}
                    className="rounded-full text-xs font-black h-9 px-4 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950"
                  >
                    Concluído ✓
                  </Button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
