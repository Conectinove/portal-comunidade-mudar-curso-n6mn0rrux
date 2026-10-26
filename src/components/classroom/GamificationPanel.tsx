import React, { useState, useEffect } from 'react'
import {
  Trophy,
  Flame,
  Sparkles,
  Award,
  Lock,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { useAuth } from '@/contexts/AuthContext'
import {
  fetchStudentGamification,
  type StudentGamificationState,
} from '@/services/gamificationService'

export const GamificationPanel: React.FC = () => {
  const { user } = useAuth()
  const [data, setData] = useState<StudentGamificationState | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'badges' | 'historico'>('badges')

  // Estado para toast flutuante "+XP"
  const [floatingXp, setFloatingXp] = useState<{
    points: number
    label: string
    icon: string
  } | null>(null)

  const loadGamification = async () => {
    if (!user?.id) return
    try {
      const res = await fetchStudentGamification(user.id)
      setData(res)
    } catch (err) {
      console.warn('[GamificationPanel] Erro ao carregar dados:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGamification()

    // Listener para evento de XP ganho em tempo real
    const handleXpEarned = (e: any) => {
      if (e.detail) {
        setFloatingXp({
          points: e.detail.points,
          label: e.detail.label,
          icon: e.detail.icon,
        })
        setTimeout(() => setFloatingXp(null), 3500)
        loadGamification()
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('gamification:xp_earned', handleXpEarned)
      return () => window.removeEventListener('gamification:xp_earned', handleXpEarned)
    }
  }, [user?.id])

  if (!user || loading) {
    return null
  }

  return (
    <>
      {/* Toast flutuante "+XP" quando o aluno ganha pontos */}
      {floatingXp && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce flex items-center gap-3 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white px-5 py-3 rounded-2xl shadow-2xl border border-white/20">
          <span className="text-2xl">{floatingXp.icon}</span>
          <div>
            <strong className="block text-sm font-black tracking-wide">
              +{floatingXp.points} XP Conquistados!
            </strong>
            <span className="text-xs text-violet-100 font-medium">{floatingXp.label}</span>
          </div>
        </div>
      )}

      {/* Card Principal de Gamificação Violeta MudarCurso */}
      <Card className="border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-violet-50/50 via-card to-pink-50/30 dark:from-violet-950/20 dark:via-card dark:to-pink-950/10 shadow-sm overflow-hidden mb-6">
        <CardHeader className="pb-3 border-b border-violet-100 dark:border-violet-900/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Nível {data?.level || 1} • {data?.levelTitle}
                  </span>
                  <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white text-[10px] font-black border-none">
                    {data?.xpTotal || 0} XP Total
                  </Badge>
                </div>
                <h3 className="text-base sm:text-lg font-black text-foreground tracking-tight">
                  Sua Jornada de Gamificação & Conquistas
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 self-end sm:self-center">
              {/* Ofensiva */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-300">
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500" />
                <span className="text-xs font-black font-mono">
                  {data?.streak || 1} dias seguidos
                </span>
              </div>

              {/* Posição no Ranking */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/60 text-violet-700 dark:text-violet-300">
                <TrendingUp className="w-4 h-4 text-violet-600" />
                <span className="text-xs font-black font-mono">
                  #{data?.rankPosition || 1} no ranking
                </span>
              </div>
            </div>
          </div>

          {/* Barra de Progresso para o Próximo Nível */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-muted-foreground flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                Progresso para o Nível {(data?.level || 1) + 1}
              </span>
              <span className="font-mono text-violet-700 dark:text-violet-300">
                {data?.currentLevelXp}/{data?.nextLevelXp} XP ({data?.progressPercent}%)
              </span>
            </div>
            <Progress
              value={data?.progressPercent || 0}
              className="h-2.5 bg-violet-100 dark:bg-violet-950 [&>div]:bg-gradient-to-r [&>div]:from-violet-600 [&>div]:to-pink-600"
            />
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Faltam {data?.xpRemaining} XP para subir de nível</span>
              <span>Constância gera recompensa 💜</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {/* Alternador de abas internas */}
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <Button
              variant={activeTab === 'badges' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('badges')}
              className="text-xs h-8 font-bold gap-1.5"
            >
              <Award className="w-3.5 h-3.5" />
              Badges & Conquistas ({data?.unlockedBadges.length || 0}/
              {(data?.unlockedBadges.length || 0) + (data?.lockedBadges.length || 0)})
            </Button>
            <Button
              variant={activeTab === 'historico' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setActiveTab('historico')}
              className="text-xs h-8 font-bold gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              Atividades Recentes
            </Button>
          </div>

          {activeTab === 'badges' ? (
            <TooltipProvider delayDuration={150}>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {/* Desbloqueadas */}
                {data?.unlockedBadges.map((badge) => (
                  <Tooltip key={badge.id}>
                    <TooltipTrigger asChild>
                      <div className="p-3 rounded-2xl border border-violet-200 dark:border-violet-900 bg-card hover:border-violet-400 transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer shadow-xs">
                        <span className="text-3xl filter drop-shadow-sm">{badge.icon}</span>
                        <strong className="text-xs font-black text-foreground truncate w-full">
                          {badge.title}
                        </strong>
                        <Badge
                          variant="outline"
                          className="text-[9px] font-bold text-emerald-700 dark:text-emerald-300 border-emerald-300 bg-emerald-50/50"
                        >
                          <CheckCircle2 className="w-2.5 h-2.5 mr-0.5" /> Desbloqueada
                        </Badge>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">
                      <p className="font-bold">{badge.title}</p>
                      <p className="text-muted-foreground text-[11px]">{badge.description}</p>
                    </TooltipContent>
                  </Tooltip>
                ))}

                {/* Bloqueadas */}
                {data?.lockedBadges.map((badge) => (
                  <Tooltip key={badge.id}>
                    <TooltipTrigger asChild>
                      <div className="p-3 rounded-2xl border border-dashed border-border bg-muted/20 opacity-60 hover:opacity-100 transition-all text-center flex flex-col items-center justify-center gap-1 cursor-pointer">
                        <div className="relative">
                          <span className="text-3xl filter grayscale opacity-60">{badge.icon}</span>
                          <Lock className="w-3 h-3 absolute -bottom-1 -right-1 text-muted-foreground" />
                        </div>
                        <strong className="text-xs font-bold text-muted-foreground truncate w-full">
                          {badge.title}
                        </strong>
                        <span className="text-[9px] text-muted-foreground font-mono">
                          {badge.progress}%
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-xs">
                      <p className="font-bold flex items-center gap-1">
                        <Lock className="w-3 h-3" /> {badge.title} (Bloqueada)
                      </p>
                      <p className="text-muted-foreground text-[11px]">{badge.description}</p>
                      <p className="text-violet-600 font-bold mt-1 text-[10px]">
                        Meta: {badge.target} {badge.unit}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </TooltipProvider>
          ) : (
            <div className="space-y-2">
              {data?.recentEvents.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  Nenhuma atividade com XP registrada ainda. Assista aulas ou conclua simulados para
                  começar!
                </p>
              ) : (
                data?.recentEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border bg-card text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-lg">{ev.icon}</span>
                      <div>
                        <strong className="block text-xs font-bold text-foreground">
                          {ev.label}
                        </strong>
                        <span className="text-[10px] text-muted-foreground">{ev.date}</span>
                      </div>
                    </div>
                    <Badge className="bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-mono font-black border-none">
                      +{ev.pontos} XP
                    </Badge>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  )
}

export default GamificationPanel
