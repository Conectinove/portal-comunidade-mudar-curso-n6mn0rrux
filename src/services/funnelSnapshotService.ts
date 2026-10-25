import pb from '@/lib/pocketbase/client'

export interface FunnelSnapshotRecord {
  id: string
  snapshot_date: string
  total_leads: number
  taxa_conversao: number
  valor_em_negociacao: number
  ticket_medio: number
  tempo_medio_dias: number
  matriculados: number
  leads_por_origem: Array<{ canal: string; count: number; percent: number }>
  created_by?: string
  created: string
  updated: string
}

/**
 * Retorna os últimos 30 snapshots diários de métricas do funil ordenados por snapshot_date ascendente
 */
export async function listFunnelSnapshots(limit = 30): Promise<FunnelSnapshotRecord[]> {
  try {
    const list = await pb
      .collection('funnel_metrics_snapshots')
      .getList<FunnelSnapshotRecord>(1, limit, {
        sort: '-snapshot_date',
      })
    // Reverter para ordem cronológica (mais antigo primeiro para o gráfico de linha)
    return list.items.slice().reverse()
  } catch (err) {
    console.warn('[crmService] Erro ao buscar funnel_metrics_snapshots:', err)
    return []
  }
}

/**
 * Dispara a geração manual do snapshot diário via endpoint /backend/v1/funnel/snapshot
 */
export async function triggerManualFunnelSnapshot(): Promise<{
  success: boolean
  snapshot?: any
  message?: string
}> {
  try {
    const res = await pb.send<{ success: boolean; snapshot?: any; message?: string }>(
      '/backend/v1/funnel/snapshot',
      {
        method: 'POST',
      },
    )
    return res
  } catch (err: any) {
    // Fallback: se o endpoint falhar por permissão ou rede, tentar criar diretamente pelo SDK se admin
    console.warn('[crmService] Fallback na chamada manual de snapshot:', err)
    throw err
  }
}
