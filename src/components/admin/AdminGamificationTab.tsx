import React, { useState, useEffect } from 'react'
import {
  Trophy,
  Award,
  Zap,
  Users,
  Flame,
  TrendingUp,
  RefreshCw,
  BarChart3,
  Sparkles,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useToast } from '@/hooks/use-toast'
import { fetchAdminGamificationStats, BADGES_CATALOG } from '@/services/gamificationService'

export const AdminGamificationTab: React.FC = () => {
  const { toast } = useToast()
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const loadStats = async () => {
    setLoading(true)
    try {
      const res = await fetchAdminGamificationStats()
      setStats(res)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar estatísticas de gamificação',
        description: err?.message || 'Falha na conexão.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-gradient-to-r from-amber-500 to-violet-600 text-white shadow-sm">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight flex items-center gap-2">
                Gamificação & Engajamento dos Alunos
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-bold border-amber-200">
                  Sistema XP MudarCurso
                </Badge>
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Acompanhe o ranking geral, a distribuição de níveis e as badges mais conquistadas na
                comunidade.
              </p>
            </div>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadStats}
          disabled={loading}
          className="text-xs h-9 gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar Dados
        </Button>
      </div>

      {/* KPIs Rápidos */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-violet-100 dark:border-violet-900 bg-gradient-to-br from-violet-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>XP Total Distribuído</span>
                <Sparkles className="w-4 h-4 text-violet-600" />
              </CardDescription>
              <CardTitle className="text-2xl sm:text-3xl font-black text-violet-600 dark:text-violet-400">
                {stats.totalXpDistribuido.toLocaleString('pt-BR')} XP
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              Acumulado por toda a base de alunos da comunidade
            </CardContent>
          </Card>

          <Card className="border-amber-100 dark:border-amber-900 bg-gradient-to-br from-amber-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>Eventos de Gamificação</span>
                <Zap className="w-4 h-4 text-amber-500" />
              </CardDescription>
              <CardTitle className="text-2xl sm:text-3xl font-black text-foreground">
                {stats.totalEventos.toLocaleString('pt-BR')}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              Aulas assistidas, simulados, ofensivas e logins registrados
            </CardContent>
          </Card>

          <Card className="border-emerald-100 dark:border-emerald-900 bg-gradient-to-br from-emerald-50/40 to-card">
            <CardHeader className="pb-2">
              <CardDescription className="text-xs font-bold uppercase text-muted-foreground flex items-center justify-between">
                <span>Top Aluno em Destaque</span>
                <Trophy className="w-4 h-4 text-emerald-600" />
              </CardDescription>
              <CardTitle className="text-lg sm:text-xl font-black text-foreground truncate">
                {stats.rankingTop10[0]?.name || 'Nenhum aluno'}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-[11px] text-muted-foreground pt-0">
              Líder do ranking com {stats.rankingTop10[0]?.xpTotal || 0} XP acumulados
            </CardContent>
          </Card>
        </div>
      )}

      {/* Grid: Ranking Geral + Distribuição de Níveis */}
      {stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Ranking Top 10 */}
          <Card className="border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-black flex items-center gap-2">
                <Trophy className="w-4 h-4 text-amber-500" />
                Ranking Geral da Comunidade (Top 10 Alunos)
              </CardTitle>
              <CardDescription className="text-xs">
                Alunos com maior pontuação de XP e nível conquistado
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {stats.rankingTop10.map((aluno: any, idx: number) => (
                  <div
                    key={aluno.id}
                    className="flex items-center justify-between p-3.5 px-6 hover:bg-muted/20 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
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
                      </span>
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={aluno.avatar} />
                        <AvatarFallback>{aluno.name?.charAt(0) || 'A'}</AvatarFallback>
                      </Avatar>
                      <div>
                        <strong className="text-xs font-black block text-foreground">
                          {aluno.name}
                        </strong>
                        <span className="text-[10px] text-muted-foreground">
                          Nível {aluno.level} • {aluno.streak} dias de ofensiva
                        </span>
                      </div>
                    </div>

                    <div className="text-right font-mono">
                      <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                        {aluno.xpTotal.toLocaleString('pt-BR')} XP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Distribuição de Níveis & Badges mais Conquistadas */}
          <div className="space-y-6">
            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-violet-600" />
                  Distribuição de Alunos por Nível
                </CardTitle>
                <CardDescription className="text-xs">
                  Proporção da base de alunos em cada degrau de XP
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-0">
                {stats.distribuicaoNiveis.map((item: any) => (
                  <div key={item.faixa} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-foreground">{item.faixa}</span>
                      <span className="font-mono text-muted-foreground">
                        {item.count} alunos ({item.percentage}%)
                      </span>
                    </div>
                    <Progress value={item.percentage} className="h-2" />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-black flex items-center gap-2">
                  <Award className="w-4 h-4 text-pink-600" />
                  Badges & Conquistas Mais Populares
                </CardTitle>
                <CardDescription className="text-xs">
                  Emblemas desbloqueados com mais frequência pelos estudantes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-0">
                {stats.badgesMaisConquistadas.map((item: any) => (
                  <div
                    key={item.badge.id}
                    className="flex items-center justify-between p-2.5 rounded-xl border bg-card hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xl">{item.badge.icon}</span>
                      <div>
                        <strong className="text-xs font-bold block text-foreground">
                          {item.badge.title}
                        </strong>
                        <span className="text-[10px] text-muted-foreground">
                          {item.badge.description}
                        </span>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs font-mono font-bold">
                      {item.count} desbloqueios
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminGamificationTab
