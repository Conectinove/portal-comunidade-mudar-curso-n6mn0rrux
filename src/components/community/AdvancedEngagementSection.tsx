import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Users, Repeat, Activity, Clock, Zap } from 'lucide-react'
import { AdvancedEngagementStats } from '@/services/advancedEngagementService'

interface AdvancedEngagementSectionProps {
  stats: AdvancedEngagementStats | null
  loading?: boolean
  periodLabel?: string
}

export function AdvancedEngagementSection({
  stats,
  loading = false,
  periodLabel = 'Últimos 30 dias',
}: AdvancedEngagementSectionProps) {
  if (loading) {
    return (
      <Card className="border-border/60 bg-card">
        <CardContent className="py-8 text-center text-xs text-muted-foreground">
          Calculando métricas avançadas de engajamento da comunidade...
        </CardContent>
      </Card>
    )
  }

  if (!stats) return null

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 shadow-sm">
      <CardHeader className="pb-3 border-b border-border/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  Métricas Avançadas de Engajamento
                </CardTitle>
                <Badge
                  variant="outline"
                  className="text-[10px] bg-primary/5 text-primary border-primary/20"
                >
                  Comunidade Ativa
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Retenção real, frequência de participação e cadência de retorno calculadas
                diretamente da base de membros e postagens ({periodLabel})
              </CardDescription>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Taxa de Retenção */}
          <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>Taxa de Retenção</span>
              <Users className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">{stats.retentionRatePercent}%</div>
            <p className="text-[11px] text-muted-foreground">
              {stats.activeMembersInPeriod} de {stats.totalMembers} membros ativos no período
            </p>
          </div>

          {/* 2. Frequência de Participação */}
          <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>Frequência de Posts</span>
              <Activity className="w-4 h-4 text-sky-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {stats.participationFrequency}{' '}
              <span className="text-xs font-normal text-muted-foreground">posts/membro</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {stats.totalPostsInPeriod} publicações por {stats.activeMembersInPeriod} criadores
            </p>
          </div>

          {/* 3. Taxa de Retorno */}
          <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>Taxa de Retorno</span>
              <Repeat className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">{stats.returnRatePercent}%</div>
            <p className="text-[11px] text-muted-foreground">
              Membros que postaram em múltiplos dias distintos
            </p>
          </div>

          {/* 4. Tempo Médio entre Posts */}
          <div className="p-3.5 rounded-lg border border-border/60 bg-muted/20 space-y-1">
            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>Cadência entre Posts</span>
              <Clock className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl font-bold text-foreground">
              {stats.avgHoursBetweenPosts > 0 ? (
                <>
                  {stats.avgHoursBetweenPosts >= 24
                    ? `${(stats.avgHoursBetweenPosts / 24).toFixed(1)} dias`
                    : `${stats.avgHoursBetweenPosts}h`}
                </>
              ) : (
                <span className="text-sm font-normal text-muted-foreground">Intervalo único</span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tempo médio decorrido entre postagens recorrentes
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
