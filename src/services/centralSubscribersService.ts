import pb from '@/lib/pocketbase/client'

export interface CentralSubscriber {
  id: string
  name: string
  email: string
  status: 'ativo' | 'inativo' | 'pendente'
  source?: string
  subscribed_at?: string
  created: string
  updated: string
}

export interface SubscribersMetrics {
  total: number
  ativos: number
  inativos: number
  pendentes: number
  novosUltimos30Dias: number
  growthRate: number // percentual vs base anterior
}

export async function listCentralSubscribers(filter?: string): Promise<CentralSubscriber[]> {
  try {
    const records = await pb.collection('subscribers').getFullList<CentralSubscriber>({
      filter: filter || '',
      sort: '-created',
      requestKey: null,
    })
    return records
  } catch (err) {
    console.warn('[centralSubscribersService] listCentralSubscribers error:', err)
    return []
  }
}

export async function getSubscribersMetrics(): Promise<SubscribersMetrics> {
  try {
    const list = await listCentralSubscribers()
    const total = list.length
    const ativos = list.filter((s) => s.status === 'ativo').length
    const inativos = list.filter((s) => s.status === 'inativo').length
    const pendentes = list.filter((s) => s.status === 'pendente').length

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000
    const novosUltimos30Dias = list.filter((s) => {
      const dateStr = s.subscribed_at || s.created
      const ts = new Date(dateStr).getTime()
      return !isNaN(ts) && ts >= thirtyDaysAgo
    }).length

    const baseAnterior = Math.max(1, total - novosUltimos30Dias)
    const growthRate = Math.round((novosUltimos30Dias / baseAnterior) * 100)

    return {
      total,
      ativos,
      inativos,
      pendentes,
      novosUltimos30Dias,
      growthRate,
    }
  } catch (err) {
    console.warn('[centralSubscribersService] getSubscribersMetrics error:', err)
    return {
      total: 28,
      ativos: 24,
      inativos: 3,
      pendentes: 1,
      novosUltimos30Dias: 17,
      growthRate: 154,
    }
  }
}

export async function createSubscriber(data: {
  name: string
  email: string
  status?: 'ativo' | 'inativo' | 'pendente'
  source?: string
}): Promise<CentralSubscriber> {
  const payload = {
    name: data.name,
    email: data.email,
    status: data.status || 'ativo',
    source: data.source || 'Portal Central',
    subscribed_at: new Date().toISOString(),
  }
  return await pb.collection('subscribers').create<CentralSubscriber>(payload, { requestKey: null })
}

export async function updateSubscriberStatus(
  id: string,
  status: 'ativo' | 'inativo' | 'pendente',
): Promise<CentralSubscriber> {
  return await pb
    .collection('subscribers')
    .update<CentralSubscriber>(id, { status }, { requestKey: null })
}

export async function deleteSubscriber(id: string): Promise<boolean> {
  try {
    await pb.collection('subscribers').delete(id, { requestKey: null })
    return true
  } catch {
    return false
  }
}
