import { pb } from '@/lib/pocketbase/client'

export interface AdvancedEngagementStats {
  totalMembers: number
  activeMembersInPeriod: number
  retentionRatePercent: number // (ativos no período / total membros) * 100
  participationFrequency: number // posts por membro ativo
  returnRatePercent: number // % de membros que postaram em mais de um dia diferente
  avgHoursBetweenPosts: number // tempo médio em horas entre posts por membro que postou >= 2 vezes
  totalPostsInPeriod: number
  totalLikesInPeriod: number
  totalCommentsInPeriod: number
}

export async function fetchAdvancedEngagementMetrics(
  daysCount = 30,
): Promise<AdvancedEngagementStats> {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - daysCount)
  const cutoffIso = cutoff.toISOString().replace('T', ' ')

  try {
    // 1. Total de membros na base
    const totalMembersRes = await pb
      .collection('users')
      .getList(1, 1, {
        filter: 'disabled = false',
        requestKey: null,
      })
      .catch(() => ({ totalItems: 0 }))
    const totalMembers = Math.max(1, totalMembersRes.totalItems || 1)

    // 2. Posts no período
    const postsRes = await pb
      .collection('posts')
      .getList(1, 300, {
        filter: `hidden = false && created >= '${cutoffIso}'`,
        sort: '-created',
        requestKey: null,
      })
      .catch(() => ({ items: [], totalItems: 0 }))

    const posts = postsRes.items || []

    // Agrupar posts por autor
    const authorPostsMap = new Map<string, Array<{ created: string }>>()
    for (const p of posts) {
      const authorId = p.author as string
      if (!authorId) continue
      const list = authorPostsMap.get(authorId) || []
      list.push({ created: p.created })
      authorPostsMap.set(authorId, list)
    }

    const activeMemberIds = new Set<string>(authorPostsMap.keys())
    const activeMembersCount = activeMemberIds.size

    // Taxa de retenção
    const retentionRatePercent = Math.min(
      100,
      parseFloat(((activeMembersCount / totalMembers) * 100).toFixed(1)),
    )

    // Frequência de participação
    const participationFrequency =
      activeMembersCount > 0 ? parseFloat((posts.length / activeMembersCount).toFixed(2)) : 0

    // Taxa de retorno: membros que postaram em mais de 1 dia diferente
    let membersWithMultipleDays = 0
    let totalDeltasHours = 0
    let totalDeltasCount = 0

    authorPostsMap.forEach((userPosts) => {
      const distinctDays = new Set(
        userPosts.map((p) => p.created.split('T')[0] || p.created.split(' ')[0]),
      )
      if (distinctDays.size > 1) {
        membersWithMultipleDays += 1
      }

      if (userPosts.length >= 2) {
        // Ordena por data crescente
        const sorted = [...userPosts].sort(
          (a, b) => new Date(a.created).getTime() - new Date(b.created).getTime(),
        )
        for (let i = 1; i < sorted.length; i++) {
          const diffMs =
            new Date(sorted[i].created).getTime() - new Date(sorted[i - 1].created).getTime()
          const diffHours = diffMs / (1000 * 60 * 60)
          if (diffHours > 0) {
            totalDeltasHours += diffHours
            totalDeltasCount += 1
          }
        }
      }
    })

    const returnRatePercent =
      activeMembersCount > 0
        ? parseFloat(((membersWithMultipleDays / activeMembersCount) * 100).toFixed(1))
        : 0

    const avgHoursBetweenPosts =
      totalDeltasCount > 0 ? parseFloat((totalDeltasHours / totalDeltasCount).toFixed(1)) : 0

    const totalLikes = posts.reduce((acc, p) => acc + (Number(p.likes_count) || 0), 0)

    return {
      totalMembers,
      activeMembersInPeriod: activeMembersCount,
      retentionRatePercent,
      participationFrequency,
      returnRatePercent,
      avgHoursBetweenPosts,
      totalPostsInPeriod: posts.length,
      totalLikesInPeriod: totalLikes,
      totalCommentsInPeriod: 0,
    }
  } catch (err) {
    console.error('Erro ao calcular métricas avançadas de engajamento:', err)
    return {
      totalMembers: 0,
      activeMembersInPeriod: 0,
      retentionRatePercent: 0,
      participationFrequency: 0,
      returnRatePercent: 0,
      avgHoursBetweenPosts: 0,
      totalPostsInPeriod: 0,
      totalLikesInPeriod: 0,
      totalCommentsInPeriod: 0,
    }
  }
}
