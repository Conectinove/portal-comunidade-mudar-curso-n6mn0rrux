// FRENTE — Comparação com a comunidade: usa as MESMAS sessões confiáveis dos
// rankings do lab (typing_sessions, list/view públicos desde a migração 0139,
// critério duration>=5s && correct_chars>0 && wpm>0) para expor a média/best de
// WPM do aluno vs. a média da comunidade e a posição aproximada no ranking.
// A posição vem de getTypingSpeedRanking (ranking existente, não duplicado).
import pb from '@/lib/pocketbase/client'
import { getTypingSpeedRanking } from './typingSpeedRankingService'
import type { SpeedRankingPeriod } from './typingSpeedRankingService'

export interface TypingCommunityComparison {
  /** Média de WPM do aluno (só sessões confiáveis dele). */
  myAvgWpm: number | null
  /** Melhor WPM do aluno. */
  myBestWpm: number | null
  /** Média de WPM de todas as sessões confiáveis da comunidade. */
  communityAvgWpm: number | null
  /** Média dos melhores WPMs por usuário (média dos "top pessoal" de cada aluno). */
  communityAvgBestWpm: number | null
  /** Posição do aluno no ranking por melhor WPM (1 = mais rápido). */
  myPosition: number | null
  /** Alunos distintos no ranking. */
  totalTypists: number
  /** Sessões confiáveis consideradas (comunidade toda). */
  totalSessions: number
  /** Aluno tem pelo menos 1 sessão confiável. */
  hasMyData: boolean
  /** Comunidade tem pelo menos 1 sessão confiável. */
  hasCommunityData: boolean
}

function isReliable(s: any): boolean {
  return (
    (s.duration_seconds || 0) >= 5 &&
    (s.correct_chars || 0) > 0 &&
    Math.max(0, Math.round(s.wpm || 0)) > 0
  )
}

/**
 * Compara o aluno com a comunidade nas sessões confiáveis do período
 * ('30d' = últimos 30 dias, 'all' = tudo).
 */
export async function getTypingCommunityComparison(
  currentUserId?: string,
  period: SpeedRankingPeriod = 'all',
): Promise<TypingCommunityComparison> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  const empty: TypingCommunityComparison = {
    myAvgWpm: null,
    myBestWpm: null,
    communityAvgWpm: null,
    communityAvgBestWpm: null,
    myPosition: null,
    totalTypists: 0,
    totalSessions: 0,
    hasMyData: false,
    hasCommunityData: false,
  }
  if (!uid) return empty

  // Posição no ranking existente (por melhor WPM) — mesmo fetch/critério.
  const ranking = await getTypingSpeedRanking(period, uid, 200)
  if (ranking.totalSessions === 0 || ranking.items.length === 0) {
    return empty
  }

  // Sessões brutas do período (mesmo filtro do fetchSessions) para as médias.
  const sinceIso =
    period === '30d' ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() : null
  const filters: string[] = []
  if (sinceIso) filters.push(`created >= "${sinceIso}"`)
  let reliable: any[] = []
  try {
    const records = await pb.collection('typing_sessions').getList(1, 500, {
      filter: (filters.join(' && ') || undefined) as string | undefined,
      sort: '-created',
      fields: 'id,user,wpm,duration_seconds,correct_chars,created',
      requestKey: null,
    })
    reliable = (records.items || []).filter(isReliable)
  } catch {
    reliable = []
  }

  const sumWpm = (list: any[]) =>
    list.reduce((acc, s) => acc + Math.max(0, Math.round(s.wpm || 0)), 0)

  const communityAvgWpm = reliable.length ? Math.round(sumWpm(reliable) / reliable.length) : null
  const mine = reliable.filter((s) => s.user === uid)
  const myAvgWpm = mine.length ? Math.round(sumWpm(mine) / mine.length) : null

  const bestWpms = ranking.items.map((i) => i.bestWpm)
  const communityAvgBestWpm = bestWpms.length
    ? Math.round(bestWpms.reduce((a, b) => a + b, 0) / bestWpms.length)
    : null

  const me = ranking.items.find((i) => i.isCurrentUser)

  return {
    myAvgWpm,
    myBestWpm: me ? me.bestWpm : null,
    communityAvgWpm,
    communityAvgBestWpm,
    myPosition: ranking.userPosition,
    totalTypists: ranking.fullCount,
    totalSessions: ranking.totalSessions,
    hasMyData: mine.length > 0,
    hasCommunityData: reliable.length > 0,
  }
}
