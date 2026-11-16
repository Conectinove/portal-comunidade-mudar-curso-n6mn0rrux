import React, { useState, useEffect } from 'react'
import {
  Trophy,
  Zap,
  Target,
  Sparkles,
  Award,
  ChevronRight,
  TrendingUp,
  Flame,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  BookOpen,
  MessageSquare,
  Users,
  FileText,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { StudentIndividualReportModal } from '@/components/student/StudentIndividualReportModal'
import { Button } from '@/components/ui/button'
import {
  fetchGamificationLevels,
  fetchGamificationRules,
  listXpHistory,
  type GamificationLevelItem,
  type GamificationRuleItem,
  type XpHistoryRecord,
} from '@/services/xpService'
import { fetchUserBadges, type Badge } from '@/services/badgeService'
import { getRanking, type RankingItem } from '@/services/rankingService'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { Progress } from '@/components/ui/progress'
import { Badge as UiBadge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'

export const GamificacaoPage: React.FC = () => {
  const { user } = useAuth()
  const [levels, setLevels] = useState<GamificationLevelItem[]>([])
  const [rules, setRules] = useState<GamificationRuleItem[]>([])
  const [badges, setBadges] = useState<Badge[]>([])
  const [history, setHistory] = useState<XpHistoryRecord[]>([])
  const [ranking, setRanking] = useState<RankingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [reportModalOpen, setReportModalOpen] = useState(false)

  const currentXp = Number(user?.xp_total || 0)
  const currentStreak = Number(user?.streak_days || 0)

  useEffect(() => {
    let mounted = true
    const loadAll = async () => {
      try {
        const [lvls, rls, bdgs, rnk] = await Promise.all([
          fetchGamificationLevels(),
          fetchGamificationRules(),
          fetchUserBadges(user?.id),
          getRanking('all', 10),
        ])

        if (user?.id) {
          const hist = await listXpHistory({ userId: user.id, limit: 15 })
          if (mounted) setHistory(hist)
        }

        if (mounted) {
          setLevels(lvls)
          setRules(rls)
          setBadges(bdgs)
          setRanking(rnk)
        }
      } catch (err) {
        console.error('Erro ao carregar gamificação:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadAll()
    return () => {
      mounted = false
    }
  }, [user?.id])

  // Identificar nível atual e próximo
  const sortedLevels = [...levels].sort((a, b) => a.min_xp - b.min_xp)
  let currentLvl = sortedLevels[0] || {
    level_number: 1,
    nome: 'Iniciante',
    min_xp: 0,
    cor: '#8b5cf6',
    icone: '🌱',
  }
  let nextLvl: GamificationLevelItem | null = null

  for (let i = 0; i < sortedLevels.length; i++) {
    if (currentXp >= sortedLevels[i].min_xp) {
      currentLvl = sortedLevels[i]
      nextLvl = sortedLevels[i + 1] || null
    }
  }

  const xpNeeded = nextLvl ? nextLvl.min_xp - currentLvl.min_xp : 1
  const xpCurrentInLevel = nextLvl ? Math.max(0, currentXp - currentLvl.min_xp) : 1
  const progressPercent = nextLvl
    ? Math.min(100, Math.round((xpCurrentInLevel / xpNeeded) * 100))
    : 100

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8">
        <SkeletonCardRows rows={6} />
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in-50 duration-300">
      {/* Top Banner de Resumo */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white p-6 md:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-xs font-semibold text-purple-200">
              <Sparkles className="w-3.5 h-3.5 text-yellow-400" />
              Sua Jornada de Maestria
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              Gamificação & Conquistas
            </h1>
            <p className="text-sm md:text-base text-purple-200/80 max-w-xl">
              Cada aula assistida, simulado realizado e dúvida respondida no fórum acumula XP e
              eleva sua posição na comunidade.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-end sm:items-center gap-3">
            <Button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="bg-white/20 hover:bg-white/30 text-white font-black text-xs rounded-xl backdrop-blur-md border border-white/20 shadow-md gap-2"
            >
              <FileText className="w-4 h-4 text-yellow-300" />
              Meu Relatório de Progresso
            </Button>

            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md p-4 rounded-xl border border-white/10 shadow-lg">
              <div className="text-4xl">{currentLvl.icone}</div>
              <div>
                <div className="text-xs uppercase font-bold tracking-wider text-purple-300">
                  Nível {currentLvl.level_number}
                </div>
                <div className="text-lg font-bold">{currentLvl.nome}</div>
                <div className="text-xs text-purple-200/70 font-mono">
                  {currentXp} XP Acumulados
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Barra de Progresso para Próximo Nível */}
        <div className="relative z-10 mt-8 pt-6 border-t border-white/10 space-y-2">
          <div className="flex justify-between text-xs font-medium text-purple-200">
            <span>
              Progresso para o Nível {nextLvl ? nextLvl.level_number : 'MÁXIMO'} (
              {nextLvl ? nextLvl.nome : 'Lenda'})
            </span>
            <span>
              {nextLvl
                ? `${currentXp} / ${nextLvl.min_xp} XP (${progressPercent}%)`
                : 'Você atingiu o topo!'}
            </span>
          </div>
          <Progress value={progressPercent} className="h-3 bg-white/20" />
        </div>
      </div>

      {/* Grid de Métricas Rápidas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 flex items-center gap-3 bg-card/60 backdrop-blur-xs border-muted/60">
          <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">XP Total</div>
            <div className="text-xl font-bold font-mono text-foreground">{currentXp}</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3 bg-card/60 backdrop-blur-xs border-muted/60">
          <div className="p-2.5 rounded-xl bg-orange-500/10 text-orange-600">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">Ofensiva de Estudos</div>
            <div className="text-xl font-bold text-foreground">{currentStreak} dias</div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3 bg-card/60 backdrop-blur-xs border-muted/60">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">Crachás / Conquistas</div>
            <div className="text-xl font-bold text-foreground">
              {badges.filter((b) => b.unlocked).length} / {badges.length || 8}
            </div>
          </div>
        </Card>

        <Card className="p-4 flex items-center gap-3 bg-card/60 backdrop-blur-xs border-muted/60">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">Posição Atual</div>
            <div className="text-xl font-bold text-foreground">
              {ranking.findIndex((r) => r.id === user?.id) >= 0
                ? `#${ranking.findIndex((r) => r.id === user?.id) + 1}`
                : 'Top 100'}
            </div>
          </div>
        </Card>
      </div>

      {/* Conteúdo com Abas */}
      <Tabs defaultValue="conquistas" className="space-y-6">
        <TabsList className="bg-muted/60 p-1">
          <TabsTrigger value="conquistas" className="gap-1.5 text-xs">
            <Award className="w-4 h-4" />
            Conquistas & Crachás
          </TabsTrigger>
          <TabsTrigger value="niveis" className="gap-1.5 text-xs">
            <Trophy className="w-4 h-4" />
            Escada de Níveis
          </TabsTrigger>
          <TabsTrigger value="regras" className="gap-1.5 text-xs">
            <Target className="w-4 h-4" />
            Como Ganhar XP
          </TabsTrigger>
          <TabsTrigger value="ranking" className="gap-1.5 text-xs">
            <TrendingUp className="w-4 h-4" />
            Leaderboard Oficial
          </TabsTrigger>
          <TabsTrigger value="historico" className="gap-1.5 text-xs">
            <Clock className="w-4 h-4" />
            Extrato de XP
          </TabsTrigger>
        </TabsList>

        {/* 1. Conquistas */}
        <TabsContent value="conquistas" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {badges.map((b) => (
              <Card
                key={b.id}
                className={`p-4 border transition-all ${
                  b.unlocked
                    ? 'bg-purple-500/5 border-purple-500/30 shadow-xs'
                    : 'opacity-60 bg-muted/20 border-dashed'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="text-3xl p-2 rounded-xl bg-background border shadow-xs shrink-0">
                    {b.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="font-semibold text-sm truncate">{b.title}</h4>
                      {b.unlocked ? (
                        <UiBadge variant="default" className="text-[10px] bg-emerald-600">
                          Desbloqueado
                        </UiBadge>
                      ) : (
                        <UiBadge variant="outline" className="text-[10px]">
                          Bloqueado
                        </UiBadge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {b.description}
                    </p>
                    <div className="mt-2 text-[11px] font-mono text-purple-600 dark:text-purple-400 font-semibold">
                      +{b.points || 50} XP
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* 2. Escada de Níveis */}
        <TabsContent value="niveis" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedLevels.map((lvl) => {
              const isCurrent = currentLvl.level_number === lvl.level_number
              const isPassed = currentXp >= lvl.min_xp
              return (
                <Card
                  key={lvl.level_number}
                  className={`p-4 border transition-all ${
                    isCurrent
                      ? 'ring-2 ring-purple-600 bg-purple-500/10'
                      : isPassed
                        ? 'bg-card'
                        : 'opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{lvl.icone}</span>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">
                            Nível {lvl.level_number}: {lvl.nome}
                          </span>
                          {isCurrent && (
                            <UiBadge className="bg-purple-600 text-[10px]">Você está aqui</UiBadge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {lvl.descricao || 'Conquiste XP para desbloquear novos privilégios.'}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-xs font-bold text-purple-600">
                        {lvl.min_xp} XP
                      </div>
                      <div className="text-[10px] text-muted-foreground">mínimo</div>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        {/* 3. Como Ganhar XP */}
        <TabsContent value="regras" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {rules.map((r) => (
              <Card key={r.action_key} className="p-4 flex items-center justify-between border">
                <div className="flex items-center gap-3">
                  <span className="text-2xl p-2 rounded-lg bg-muted">{r.icone || '⚡'}</span>
                  <div>
                    <h5 className="font-semibold text-sm">{r.nome}</h5>
                    <p className="text-xs text-muted-foreground line-clamp-1">{r.descricao}</p>
                  </div>
                </div>
                <UiBadge
                  variant="secondary"
                  className="font-mono text-xs font-bold text-purple-600"
                >
                  +{r.xp_points} XP
                </UiBadge>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* 4. Leaderboard */}
        <TabsContent value="ranking" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" /> Top 10 Alunos da Comunidade
              </CardTitle>
              <CardDescription className="text-xs">
                Classificação atualizada em tempo real com base no XP total acumulado.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {ranking.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-4 transition-colors ${
                      item.id === user?.id ? 'bg-purple-500/10 font-medium' : 'hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                          idx === 0
                            ? 'bg-amber-500 text-white shadow-xs'
                            : idx === 1
                              ? 'bg-slate-300 text-slate-800'
                              : idx === 2
                                ? 'bg-amber-700 text-white'
                                : 'text-muted-foreground'
                        }`}
                      >
                        {idx + 1}
                      </div>
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={item.avatar} />
                        <AvatarFallback>{item.name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-semibold">{item.name}</div>
                        <div className="text-xs text-muted-foreground">Nível {item.level || 1}</div>
                      </div>
                    </div>
                    <div className="font-mono font-bold text-sm text-purple-600">
                      {item.xpTotal ?? item.xpPeriod ?? 0} XP
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 5. Histórico */}
        <TabsContent value="historico" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Clock className="w-4 h-4 text-purple-600" /> Extrato Recente de Conquistas
              </CardTitle>
            </CardHeader>
            <CardContent>
              {history.length === 0 ? (
                <EmptyState
                  className="py-6"
                  icon={<Clock className="h-5 w-5" />}
                  title="Nenhum registro de XP recente"
                  description="Conclua uma aula para ganhar seus primeiros pontos!"
                />
              ) : (
                <div className="space-y-3">
                  {history.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between p-3 rounded-xl border bg-muted/20"
                    >
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <div>
                          <div className="text-xs font-semibold">{h.description || h.type}</div>
                          <div className="text-[10px] text-muted-foreground">
                            {new Date(h.created).toLocaleString('pt-BR')}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-600">
                        +{h.amount} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {user?.id && (
        <StudentIndividualReportModal
          open={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          studentId={user.id}
          studentName={user.name}
          studentEmail={user.email}
        />
      )}
    </div>
  )
}
export default GamificacaoPage
