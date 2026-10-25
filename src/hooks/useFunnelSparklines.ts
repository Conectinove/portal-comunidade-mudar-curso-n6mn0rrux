import { useEffect, useState, useMemo } from 'react'
import { listFunnelSnapshots, type FunnelSnapshotRecord } from '@/services/funnelSnapshotService'
import {
  FUNNEL_METRIC_CONFIGS,
  type FunnelMetricKey,
} from '@/components/admin/matriculas/FunnelHistoryModal'

/**
 * Hook que carrega os últimos snapshots do funil (funnel_metrics_snapshots)
 * e expõe micro-séries de até 7 pontos para renderizar sparklines nas
 * métricas consolidadas do Kanban de Leads.
 *
 * Falha silenciosamente: quando não há histórico (ou a coleção não está
 * acessível), retorna listas vazias e a UI simplesmente não mostra sparkline.
 */
export function useFunnelSparklines() {
  const [snapshots, setSnapshots] = useState<FunnelSnapshotRecord[]>([])

  useEffect(() => {
    let isMounted = true
    listFunnelSnapshots(7)
      .then((data) => {
        if (isMounted) setSnapshots(data)
      })
      .catch(() => {
        // Silencia — sem histórico não há sparkline
      })
    return () => {
      isMounted = false
    }
  }, [])

  const sparklineSeries = useMemo(() => {
    const result = {} as Record<FunnelMetricKey, Array<{ date: string; value: number }>>
    for (const cfg of FUNNEL_METRIC_CONFIGS) {
      result[cfg.key] = snapshots.map((s) => ({
        date: s.snapshot_date || s.created.slice(0, 10),
        value: Number(s[cfg.key]) || 0,
      }))
    }
    return result
  }, [snapshots])

  return { snapshots, sparklineSeries }
}

/** Config de exibição das sparklines por métrica do Kanban (usa cor do modal de Histórico) */
export function getFunnelMetricConfig(key: FunnelMetricKey) {
  return FUNNEL_METRIC_CONFIGS.find((c) => c.key === key)!
}
