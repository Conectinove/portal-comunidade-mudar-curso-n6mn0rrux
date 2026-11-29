// src/components/portais/PortaisStatsDashboard.tsx
// Dashboard de estatísticas dos portais (visível apenas a Admin Master).
// Números LIDOS das coleções reais: central_post_events (por event_type),
// crm_leads (por status) e registros do hub (cards nativos + embeds).
import React, { useEffect, useState } from 'react'
import { BarChart3, Eye, MousePointerClick, Users, Layers, Loader2, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { type PortaisStats, fetchPortaisStats } from '@/services/portaisStatsService'
import type { PortaisHubConfig } from '@/services/portaisHubService'

interface PortaisStatsDashboardProps {
  hubConfig: PortaisHubConfig
}

const KPI_CARDS = [
  { key: 'registros', label: 'Registros de portais', icon: Layers, accent: 'violet' },
  { key: 'eventos', label: 'Eventos de posts', icon: MousePointerClick, accent: 'blue' },
  { key: 'leads', label: 'Leads no CRM', icon: Users, accent: 'emerald' },
] as const

const ACCENTS: Record<string, string> = {
  violet: 'from-violet-600 to-fuchsia-600',
  blue: 'from-blue-500 to-cyan-600',
  emerald: 'from-emerald-500 to-teal-600',
}

export const PortaisStatsDashboard: React.FC<PortaisStatsDashboardProps> = ({ hubConfig }) => {
  const [stats, setStats] = useState<PortaisStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isMounted = true
    async function load() {
      setIsLoading(true)
      try {
        const data = await fetchPortaisStats(hubConfig)
        if (isMounted) setStats(data)
      } catch (err) {
        console.warn('[PortaisStatsDashboard] Falha ao carregar estatísticas:', err)
        if (isMounted) setStats(null)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [hubConfig, reloadKey])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 p-8 rounded-3xl border border-violet-200/60 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20 text-sm font-semibold text-violet-700 dark:text-violet-300">
        <Loader2 className="w-4 h-4 animate-spin" />
        Carregando estatísticas dos portais...
      </div>
    )
  }

  if (!stats) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-8 h-8" />}
        title="Não foi possível carregar as estatísticas"
        description="Verifique sua conexão e tente atualizar os números novamente."
        action={
          <Button
            type="button"
            size="sm"
            onClick={() => setReloadKey((k) => k + 1)}
            className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Tentar novamente
          </Button>
        }
      />
    )
  }

  const hasAnyData = stats.totalEventos > 0 || stats.totalLeads > 0 || stats.totalRegistros > 0

  if (!hasAnyData) {
    return (
      <EmptyState
        icon={<BarChart3 className="w-8 h-8" />}
        title="Ainda não há estatísticas para exibir"
        description="Assim que houver eventos de posts da Central e leads no CRM, os números aparecem aqui automaticamente."
      />
    )
  }

  const kpiValues: Record<string, number> = {
    registros: stats.totalRegistros,
    eventos: stats.totalEventos,
    leads: stats.totalLeads,
  }

  return (
    <div className="space-y-5">
      {/* KPIs principais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {KPI_CARDS.map(({ key, label, icon: Icon, accent }) => (
          <div
            key={key}
            className="relative overflow-hidden rounded-3xl p-5 bg-white dark:bg-zinc-900/80 border border-zinc-200/90 dark:border-zinc-800/90 shadow-sm"
          >
            <div
              className={`absolute -right-10 -top-10 w-28 h-28 rounded-full blur-2xl opacity-20 bg-gradient-to-br ${ACCENTS[accent]}`}
            />
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${ACCENTS[accent]} text-white flex items-center justify-center shadow-md`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-black text-zinc-900 dark:text-white leading-none">
                  {kpiValues[key].toLocaleString('pt-BR')}
                </p>
                <p className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mt-1">
                  {label}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Distribuições por tipo/status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-3xl p-5 bg-white dark:bg-zinc-900/80 border border-zinc-200/90 dark:border-zinc-800/90 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <Eye className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              Eventos de posts da Central
            </h4>
            <Badge className="bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/80 text-[10px] font-black">
              {stats.totalEventos.toLocaleString('pt-BR')} no total
            </Badge>
          </div>
          {stats.eventosPorTipo.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Nenhum evento registrado ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {stats.eventosPorTipo.map((e) => (
                <li key={e.type} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-700 dark:text-zinc-200">{e.label}</span>
                    <span className="font-mono text-zinc-500 dark:text-zinc-400">
                      {e.count.toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                      style={{
                        width: `${Math.max(4, Math.round((e.count / Math.max(1, stats.totalEventos)) * 100))}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-3xl p-5 bg-white dark:bg-zinc-900/80 border border-zinc-200/90 dark:border-zinc-800/90 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Leads no CRM por status
            </h4>
            <Badge className="bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 text-[10px] font-black">
              {stats.totalLeads.toLocaleString('pt-BR')} no total
            </Badge>
          </div>
          {stats.leadsPorStatus.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Nenhum lead registrado ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {stats.leadsPorStatus.map((l) => (
                <li key={l.status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-zinc-700 dark:text-zinc-200">{l.label}</span>
                    <span className="font-mono text-zinc-500 dark:text-zinc-400">
                      {l.count.toLocaleString('pt-BR')}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                      style={{
                        width: `${Math.max(4, Math.round((l.count / Math.max(1, stats.totalLeads)) * 100))}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

export default PortaisStatsDashboard
