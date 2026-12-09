import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Medal,
  Award,
  Lock,
  Sparkles,
  ChevronRight,
  Pencil,
  GraduationCap,
  BookOpen,
  Keyboard,
  Brain,
  Flame,
  Zap,
  Trophy,
  Compass,
  Shield,
  Crown,
  Calendar,
  CheckCircle2,
  MessageSquare,
  MessagesSquare,
  MessageSquarePlus,
  CalendarCheck,
  Share2,
  LoaderCircle,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  getBadgeCatalog,
  getUserEarnedBadges,
  fetchUserEvaluationMetrics,
  evaluateAndAwardBadges,
  type BadgeEvaluationContext,
} from '@/services/badgeService'
import { toast } from 'sonner'

import type { BadgeRecord, UserBadgeRecord } from '@/types/community'
import { shareAchievementToFeed } from '@/services/publicProfileService'

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  GraduationCap,
  BookOpen,
  Keyboard,
  Brain,
  Flame,
  Zap,
  Trophy,
  Compass,
  Shield,
  Crown,
  Award,
  Medal,
  MessageSquare,
  MessagesSquare,
  MessageSquarePlus,
  CalendarCheck,
}

interface CommunityBadgesShowcaseCardProps {
  userId?: string
  isAdminMaster?: boolean
  title?: string
  onSaveTitle?: (newTitle: string) => Promise<void>
}

export function CommunityBadgesShowcaseCard({
  userId,
  isAdminMaster,
  title = 'Conquistas & Crachás',
  onSaveTitle,
}: CommunityBadgesShowcaseCardProps) {
  const [catalog, setCatalog] = useState<BadgeRecord[]>([])
  const [earnedBadges, setEarnedBadges] = useState<UserBadgeRecord[]>([])
  const [metrics, setMetrics] = useState<BadgeEvaluationContext>({})
  const [loading, setLoading] = useState(true)

  // Edição inline do título
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [editingTitleText, setEditingTitleText] = useState(title)

  // Modal com detalhes do badge
  const [selectedBadge, setSelectedBadge] = useState<BadgeRecord | null>(null)
  const [selectedEarnedDate, setSelectedEarnedDate] = useState<string | null>(null)

  // Compartilhar conquista no feed
  const [sharingBadgeId, setSharingBadgeId] = useState<string | null>(null)
  const handleShareBadge = async (badge: BadgeRecord) => {
    if (!userId || sharingBadgeId) return
    setSharingBadgeId(badge.id)
    try {
      await shareAchievementToFeed({
        badgeId: badge.id,
        badgeName: badge.nome || badge.label || badge.key || 'Conquista',
      })
      toast.success('Conquista compartilhada no Feed da comunidade! 🏆')
      setSelectedBadge(null)
    } catch (err) {
      console.warn('Erro ao compartilhar conquista:', err)
      toast.error('Não foi possível compartilhar a conquista. Tente novamente.')
    } finally {
      setSharingBadgeId(null)
    }
  }

  useEffect(() => {
    setEditingTitleText(title)
  }, [title])

  useEffect(() => {
    let mounted = true

    async function loadData() {
      setLoading(true)
      try {
        // Dispara avaliação inicial para conceder badges elegíveis se houver usuário
        if (userId) {
          try {
            await evaluateAndAwardBadges(undefined, userId)
          } catch (e) {
            // Silencioso se der falha de permissão ou rede
          }
        }

        const [cat, earned, userMetrics] = await Promise.all([
          getBadgeCatalog(),
          getUserEarnedBadges(userId),
          fetchUserEvaluationMetrics(userId),
        ])

        if (mounted) {
          // Exibir catálogo completo com fallback para os que tiverem criterion_type ou nome
          const activeCatalog = cat.filter((b) => b.active !== false)
          setCatalog(activeCatalog.length > 0 ? activeCatalog : cat)
          setEarnedBadges(earned)
          setMetrics(userMetrics)
        }
      } catch (err) {
        console.warn('Erro ao carregar vitrine de badges na comunidade:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadData()

    // Ouve evento de novo badge desbloqueado em tempo real
    const handleBadgeEarned = () => {
      void loadData()
    }
    window.addEventListener('mudarcurso:badge_earned', handleBadgeEarned)

    return () => {
      mounted = false
      window.removeEventListener('mudarcurso:badge_earned', handleBadgeEarned)
    }
  }, [userId])

  const earnedMap = new Map<string, UserBadgeRecord>()
  earnedBadges.forEach((ub) => {
    earnedMap.set(ub.badge, ub)
  })

  const earnedCount = catalog.filter((b) => earnedMap.has(b.id)).length
  const totalCount = catalog.length
  const progressPercent = totalCount > 0 ? Math.round((earnedCount / totalCount) * 100) : 0

  const handleCommitTitle = async () => {
    const trimmed = editingTitleText.trim()
    setIsEditingTitle(false)
    if (trimmed && trimmed !== title && onSaveTitle) {
      await onSaveTitle(trimmed)
    }
  }

  const getMetricValue = (criterion?: string): number => {
    if (!criterion) return 0
    return Number(metrics[criterion as keyof BadgeEvaluationContext] || 0)
  }

  const getCriterionUnitLabel = (criterion?: string, target = 0): string => {
    switch (criterion) {
      case 'lessons_completed':
        return target === 1 ? 'aula concluída' : 'aulas concluídas'
      case 'typing_sessions':
        return target === 1 ? 'sessão de digitação' : 'sessões de digitação'
      case 'quiz_attempts':
        return target === 1 ? 'simulado realizado' : 'simulados realizados'
      case 'streak_days':
        return target === 1 ? 'dia de ofensiva' : 'dias de ofensiva'
      case 'xp_total':
        return 'XP acumulado'
      case 'posts_count':
        return target === 1 ? 'post no feed' : 'posts no feed'
      case 'comments_count':
        return target === 1 ? 'comentário' : 'comentários'
      case 'certificates_count':
        return target === 1 ? 'certificado emitido' : 'certificados emitidos'
      case 'courses_completed':
        return target === 1 ? 'curso concluído' : 'cursos concluídos'
      case 'tracks_completed':
        return target === 1 ? 'trilha concluída' : 'trilhas concluídas'
      default:
        return 'pontos'
    }
  }

  const getTierBadge = (tier?: string) => {
    switch (tier) {
      case 'ouro':
        return (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
            🥇 Ouro
          </span>
        )
      case 'prata':
        return (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-300/30 text-slate-700 dark:text-slate-300 border border-slate-400/30 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
            🥈 Prata
          </span>
        )
      case 'diamante':
        return (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-400/40 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
            💎 Diamante
          </span>
        )
      case 'bronze':
      default:
        return (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-700/15 text-amber-800 dark:text-amber-400 border border-amber-700/30 px-1.5 py-0.2 text-[9px] font-black uppercase tracking-wider">
            🥉 Bronze
          </span>
        )
    }
  }

  return (
    <section
      className="rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-white dark:bg-card p-5 sm:p-6 shadow-xs space-y-4 transition-all"
      aria-label="Vitrine de Conquistas & Crachás"
    >
      {/* Cabeçalho do Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100/70 dark:border-violet-900/40">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 via-fuchsia-600 to-pink-500 text-white shadow-xs">
            <Medal className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {isAdminMaster && isEditingTitle ? (
                <input
                  type="text"
                  value={editingTitleText}
                  autoFocus
                  onChange={(e) => setEditingTitleText(e.target.value)}
                  onBlur={() => void handleCommitTitle()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleCommitTitle()
                    if (e.key === 'Escape') {
                      setEditingTitleText(title)
                      setIsEditingTitle(false)
                    }
                  }}
                  className="text-base sm:text-lg font-black bg-white dark:bg-card border border-violet-300 dark:border-violet-700 rounded-lg px-2 py-0.5 outline-hidden"
                />
              ) : (
                <h2
                  onClick={() => {
                    if (isAdminMaster) setIsEditingTitle(true)
                  }}
                  className={cn(
                    'text-base sm:text-lg font-black tracking-tight text-foreground flex items-center gap-1.5',
                    isAdminMaster && 'cursor-pointer hover:text-violet-600',
                  )}
                  title={isAdminMaster ? 'Clique para editar título inline' : undefined}
                >
                  <span>{title}</span>
                  {isAdminMaster && (
                    <Pencil className="h-3 w-3 opacity-50 hover:opacity-100 text-violet-600" />
                  )}
                </h2>
              )}
              <Badge
                variant="outline"
                className="bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-800 text-[10px] font-black"
              >
                {earnedCount}/{totalCount} Conquistados
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Crachás oficiais desbloqueados pelas suas aulas, digitação, simulados e ofensiva
            </p>
          </div>
        </div>

        {/* Link para página completa de conquistas */}
        <Link
          to="/comunidade/conquistas?aba=crachas"
          className="inline-flex items-center gap-1 text-xs font-black text-violet-600 dark:text-violet-400 hover:text-violet-700 hover:underline shrink-0 self-start sm:self-center"
        >
          <span>Ver vitrine completa</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Barra de progresso geral */}
      <div className="space-y-1.5 bg-violet-50/50 dark:bg-violet-950/20 rounded-2xl p-3 border border-violet-100/60 dark:border-violet-900/30">
        <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider">
          <span className="text-muted-foreground flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Progresso Geral dos Crachás
          </span>
          <span className="text-violet-700 dark:text-violet-300 font-mono">
            {progressPercent}% completado
          </span>
        </div>
        <Progress
          value={progressPercent}
          className="h-2 rounded-full bg-violet-200/50 dark:bg-violet-900/60 [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:via-purple-600 [&>div]:to-pink-500"
        />
      </div>

      {/* Grid com os 10 badges */}
      <TooltipProvider delayDuration={200}>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 pt-1">
          {catalog.map((badge) => {
            const userBadge = earnedMap.get(badge.id)
            const isEarned = Boolean(userBadge)
            const IconComponent = ICON_MAP[badge.icon || ''] || Award

            const currentVal = getMetricValue(badge.criterion_type)
            const targetVal = Number(badge.target_value || 1)
            const badgeProgress = Math.min(100, Math.round((currentVal / targetVal) * 100))
            const badgeColor = badge.color || '#8b5cf6'

            return (
              <Tooltip key={badge.id}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBadge(badge)
                      setSelectedEarnedDate(userBadge?.earned_at || null)
                    }}
                    className={cn(
                      'group relative rounded-2xl p-3 text-left transition-all duration-200 border flex flex-col justify-between focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 min-h-[148px]',
                      isEarned
                        ? 'bg-gradient-to-b from-white to-violet-50/40 dark:from-card dark:to-violet-950/20 border-violet-200 dark:border-violet-800 shadow-xs hover:border-violet-400 hover:shadow-md hover:-translate-y-0.5'
                        : 'bg-slate-50/70 dark:bg-slate-900/30 border-slate-200/80 dark:border-slate-800 opacity-75 hover:opacity-100 hover:border-slate-300 dark:hover:border-slate-700',
                    )}
                  >
                    {/* Badge Icon & Status Pill */}
                    <div className="flex items-start justify-between gap-1.5 w-full">
                      <div
                        className={cn(
                          'h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-xs',
                          isEarned
                            ? 'text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500',
                        )}
                        style={isEarned ? { backgroundColor: badgeColor } : undefined}
                      >
                        <IconComponent className="h-6 w-6" />
                      </div>

                      {isEarned ? (
                        <span
                          className="h-5 w-5 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0 shadow-xs"
                          style={{ backgroundColor: badgeColor }}
                          title="Conquistado!"
                        >
                          ✓
                        </span>
                      ) : (
                        <span
                          className="h-5 w-5 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400 shrink-0"
                          title="Bloqueado"
                        >
                          <Lock className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>

                    {/* Título & Detalhes */}
                    <div className="mt-2.5 w-full">
                      <strong
                        className={cn(
                          'block text-xs font-black truncate leading-tight',
                          isEarned
                            ? 'text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400'
                            : 'text-slate-600 dark:text-slate-400',
                        )}
                      >
                        {badge.nome || badge.label || badge.key}
                      </strong>

                      <div className="flex items-center justify-between gap-1 mt-1">
                        {getTierBadge(badge.tier)}
                        <span className="text-[9px] font-bold text-violet-600 dark:text-violet-400">
                          +{badge.xp_reward || 50} XP
                        </span>
                      </div>

                      {isEarned ? (
                        <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          <span>Conquistado</span>
                        </p>
                      ) : (
                        <div className="mt-1 space-y-1 w-full">
                          <div className="flex items-center justify-between text-[9px] font-extrabold text-muted-foreground font-mono">
                            <span>Progresso</span>
                            <span>
                              {currentVal}/{targetVal}
                            </span>
                          </div>
                          <Progress
                            value={badgeProgress}
                            className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 [&>div]:bg-slate-400 dark:[&>div]:bg-slate-500"
                          />
                        </div>
                      )}
                    </div>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="rounded-xl p-2.5 max-w-xs text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-black text-foreground">
                      {badge.nome || badge.label || badge.key}
                    </p>
                    {getTierBadge(badge.tier)}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    {badge.description}
                  </p>
                  <div className="pt-1 text-[10px] font-bold text-violet-600 dark:text-violet-400">
                    {isEarned
                      ? `✓ Desbloqueado em ${userBadge?.earned_at ? new Date(userBadge.earned_at).toLocaleDateString('pt-BR') : 'data anterior'} (+${badge.xp_reward || 50} XP)`
                      : `Meta: ${currentVal} de ${targetVal} ${getCriterionUnitLabel(badge.criterion_type, targetVal)} (${badgeProgress}%) • Recompensa: +${badge.xp_reward || 50} XP`}
                  </div>
                </TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      </TooltipProvider>

      {/* Modal de Detalhes do Badge ao Clicar */}
      <Dialog
        open={Boolean(selectedBadge)}
        onOpenChange={(open) => !open && setSelectedBadge(null)}
      >
        {selectedBadge && (
          <DialogContent className="max-w-md rounded-3xl p-6 bg-white dark:bg-card border-violet-100 dark:border-violet-900/40">
            {(() => {
              const isEarned = Boolean(earnedMap.has(selectedBadge.id))
              const IconComp = ICON_MAP[selectedBadge.icon || ''] || Award
              const badgeColor = selectedBadge.color || '#8b5cf6'
              const currentVal = getMetricValue(selectedBadge.criterion_type)
              const targetVal = Number(selectedBadge.target_value || 1)
              const badgeProgress = Math.min(100, Math.round((currentVal / targetVal) * 100))

              return (
                <div className="space-y-4">
                  <DialogHeader className="space-y-2 text-center sm:text-left">
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div
                        className={cn(
                          'h-16 w-16 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md',
                          !isEarned && 'bg-slate-300 dark:bg-slate-700 text-slate-500',
                        )}
                        style={isEarned ? { backgroundColor: badgeColor } : undefined}
                      >
                        <IconComp className="h-9 w-9" />
                      </div>
                      <div className="space-y-1 text-center sm:text-left min-w-0">
                        <DialogTitle className="text-lg font-black text-foreground">
                          {selectedBadge.nome || selectedBadge.label || selectedBadge.key}
                        </DialogTitle>
                        <div className="flex items-center justify-center sm:justify-start gap-1.5 flex-wrap">
                          <Badge
                            className={cn(
                              'text-white text-[10px] font-black',
                              isEarned ? 'bg-emerald-600 hover:bg-emerald-600' : 'bg-slate-500',
                            )}
                          >
                            {isEarned ? '✓ Conquistado' : 'Bloqueado'}
                          </Badge>
                          {getTierBadge(selectedBadge.tier)}
                          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
                            +{selectedBadge.xp_reward || 50} XP
                          </span>
                          <span className="text-[11px] font-bold text-muted-foreground">
                            Meta: {targetVal}{' '}
                            {getCriterionUnitLabel(selectedBadge.criterion_type, targetVal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </DialogHeader>

                  <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/50 space-y-2">
                    <strong className="block text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                      Como desbloquear:
                    </strong>
                    <DialogDescription className="text-xs text-foreground/80 leading-relaxed">
                      {selectedBadge.description ||
                        'Participe das atividades da comunidade para conquistar esta insígnia.'}
                    </DialogDescription>
                  </div>

                  {/* Estado Conquistado vs Em Progresso */}
                  {isEarned ? (
                    <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="text-xs">
                        <strong className="block font-black text-emerald-950 dark:text-emerald-200">
                          Insígnia já desbloqueada!
                        </strong>
                        <span className="text-[11px] text-emerald-800 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                          <Calendar className="h-3 w-3" />
                          Conquistada em{' '}
                          {selectedEarnedDate
                            ? new Date(selectedEarnedDate).toLocaleDateString('pt-BR')
                            : 'fase anterior'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs font-black">
                        <span className="text-muted-foreground">Seu progresso atual:</span>
                        <span className="font-mono text-violet-700 dark:text-violet-300">
                          {currentVal} / {targetVal} ({badgeProgress}%)
                        </span>
                      </div>
                      <Progress
                        value={badgeProgress}
                        className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 [&>div]:bg-gradient-to-r [&>div]:from-violet-500 [&>div]:to-pink-500"
                      />
                      <p className="text-[11px] text-muted-foreground pt-0.5">
                        Faltam {Math.max(0, targetVal - currentVal)}{' '}
                        {getCriterionUnitLabel(selectedBadge.criterion_type, targetVal)} para
                        desbloquear este crachá!
                      </p>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    {userId && isEarned && (
                      <Button
                        type="button"
                        onClick={() => void handleShareBadge(selectedBadge)}
                        disabled={sharingBadgeId === selectedBadge.id}
                        className="rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 to-pink-600 text-white hover:opacity-95"
                      >
                        {sharingBadgeId === selectedBadge.id ? (
                          <>
                            <LoaderCircle className="mr-2 h-3.5 w-3.5 animate-spin" />
                            Compartilhando…
                          </>
                        ) : (
                          <>
                            <Share2 className="mr-2 h-3.5 w-3.5" />
                            Compartilhar no Feed
                          </>
                        )}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedBadge(null)}
                      className="rounded-xl text-xs font-bold"
                    >
                      Fechar
                    </Button>
                  </div>
                </div>
              )
            })()}
          </DialogContent>
        )}
      </Dialog>
    </section>
  )
}
