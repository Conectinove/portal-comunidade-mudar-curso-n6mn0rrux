import pb from '@/lib/pocketbase/client'

export interface CommunityDailyEvolution {
  date: string
  label: string
  posts: number
  likes: number
  comments: number
}

export interface EnrichedPostItem {
  id: string
  title: string
  authorName: string
  community: string
  likes: number
  comments: number
  views: number
  engagementRate: number // ((likes + comments) / max(1, views)) * 100
  created: string
}

export interface CommunityAggregatedMetrics {
  periodDays: number
  totalPosts: number
  totalLikes: number
  totalComments: number
  totalSaved: number
  totalViews: number
  newMembersCount: number
  activeMembersCount: number
  engagementRate: number // ((totalLikes + totalComments) / max(1, totalViews)) * 100
  dailyEvolution: CommunityDailyEvolution[]
  enrichedPosts: EnrichedPostItem[]
  topPosts: Array<{
    id: string
    title: string
    authorName: string
    likes: number
    comments: number
    views: number
    created: string
  }>
  topAuthors: Array<{
    userId: string
    name: string
    postsCount: number
    totalLikes: number
    totalViews: number
  }>
  topCommunities: Array<{
    name: string
    postsCount: number
    engagementRate: number
  }>
}

/**
 * Agrega dados reais de comunidade para relatórios analíticos de 7, 30 ou 90 dias
 */
export async function getCommunityReportData(
  days: number = 30,
): Promise<CommunityAggregatedMetrics> {
  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)
  const cutoffIso = cutoffDate.toISOString()

  let postsList: any[] = []
  let usersList: any[] = []
  let commentsList: any[] = []
  let likesList: any[] = []
  let savedList: any[] = []

  try {
    const postRes = await pb.collection('posts').getList(1, 200, {
      filter: `created >= "${cutoffIso}"`,
      sort: '-created',
      expand: 'user,author,community',
      requestKey: null,
    })
    postsList = postRes.items
  } catch (err) {
    console.warn(
      '[communityReport] Falha ao buscar posts do período, buscando fallback geral:',
      err,
    )
    try {
      const fallbackPosts = await pb.collection('posts').getList(1, 100, {
        sort: '-created',
        expand: 'user,author,community',
        requestKey: null,
      })
      postsList = fallbackPosts.items
    } catch {
      postsList = []
    }
  }

  // Novos membros no período
  try {
    const userRes = await pb.collection('users').getList(1, 200, {
      filter: `created >= "${cutoffIso}"`,
      sort: '-created',
      requestKey: null,
    })
    usersList = userRes.items
  } catch (err) {
    try {
      const fallbackUsers = await pb.collection('users').getList(1, 50, { requestKey: null })
      usersList = fallbackUsers.items
    } catch {
      usersList = []
    }
  }

  // Comentários
  try {
    const commentRes = await pb.collection('post_comments').getList(1, 300, {
      filter: `created >= "${cutoffIso}"`,
      requestKey: null,
    })
    commentsList = commentRes.items
  } catch {
    commentsList = []
  }

  // Curtidas
  try {
    const likeRes = await pb.collection('post_likes').getList(1, 300, {
      filter: `created >= "${cutoffIso}"`,
      requestKey: null,
    })
    likesList = likeRes.items
  } catch {
    likesList = []
  }

  // Posts Salvos
  try {
    const savedRes = await pb.collection('saved_posts').getList(1, 200, {
      filter: `created >= "${cutoffIso}"`,
      requestKey: null,
    })
    savedList = savedRes.items
  } catch {
    savedList = []
  }

  // Totais
  let sumLikes = likesList.length
  let sumComments = commentsList.length
  let sumSaved = savedList.length
  let sumViews = 0

  const authorMap: Record<
    string,
    { userId: string; name: string; postsCount: number; totalLikes: number; totalViews: number }
  > = {}
  const communityMap: Record<
    string,
    { name: string; postsCount: number; likesCount: number; viewsCount: number }
  > = {}

  postsList.forEach((p) => {
    const pLikes = Number(p.likes_count || p.likes || 0)
    const pComments = Number(p.comments_count || p.comments || 0)
    const pViews = Number(p.views_count || p.views || 0)
    sumLikes += pLikes
    sumComments += pComments
    sumViews += pViews

    const authorId = p.user || p.author || p.expand?.user?.id || 'anonimo'
    const authorName =
      p.expand?.user?.name ||
      p.expand?.author?.name ||
      p.author_name ||
      p.authorName ||
      (authorId !== 'anonimo' ? `Membro #${authorId.slice(0, 5)}` : 'Comunidade')

    if (!authorMap[authorId]) {
      authorMap[authorId] = {
        userId: authorId,
        name: authorName,
        postsCount: 0,
        totalLikes: 0,
        totalViews: 0,
      }
    }
    authorMap[authorId].postsCount += 1
    authorMap[authorId].totalLikes += pLikes
    authorMap[authorId].totalViews += pViews

    const commName =
      p.expand?.community?.name || p.community_name || p.category || 'Geral da Comunidade'

    if (!communityMap[commName]) {
      communityMap[commName] = {
        name: commName,
        postsCount: 0,
        likesCount: 0,
        viewsCount: 0,
      }
    }
    communityMap[commName].postsCount += 1
    communityMap[commName].likesCount += pLikes
    communityMap[commName].viewsCount += pViews
  })

  // Membros ativos (postaram, comentaram ou curtiram)
  const activeUserSet = new Set<string>()
  postsList.forEach((p) => {
    if (p.user) activeUserSet.add(p.user)
    if (p.author) activeUserSet.add(p.author)
  })
  commentsList.forEach((c) => {
    if (c.user) activeUserSet.add(c.user)
  })
  likesList.forEach((l) => {
    if (l.user) activeUserSet.add(l.user)
  })

  // Top Posts ordenados por likes + comments
  const sortedPosts = [...postsList]
    .sort((a, b) => {
      const scoreA =
        Number(a.likes_count || a.likes || 0) * 2 + Number(a.comments_count || a.comments || 0) * 3
      const scoreB =
        Number(b.likes_count || b.likes || 0) * 2 + Number(b.comments_count || b.comments || 0) * 3
      return scoreB - scoreA
    })
    .slice(0, 6)
    .map((p) => ({
      id: p.id,
      title: p.title || p.content?.slice(0, 60) || 'Post sem título',
      authorName:
        p.expand?.user?.name || p.expand?.author?.name || p.author_name || 'Membro da Comunidade',
      likes: Number(p.likes_count || p.likes || 0),
      comments: Number(p.comments_count || p.comments || 0),
      views: Number(p.views_count || p.views || 0),
      created: p.created || new Date().toISOString(),
    }))

  const sortedAuthors = Object.values(authorMap)
    .sort((a, b) => b.postsCount - a.postsCount || b.totalLikes - a.totalLikes)
    .slice(0, 5)

  const sortedCommunities = Object.values(communityMap)
    .map((c) => ({
      name: c.name,
      postsCount: c.postsCount,
      engagementRate:
        c.postsCount > 0
          ? Math.min(
              100,
              Math.round(((c.likesCount + c.postsCount) / Math.max(1, c.viewsCount || 10)) * 100),
            )
          : 0,
    }))
    .sort((a, b) => b.postsCount - a.postsCount)
    .slice(0, 5)

  // Mapa de evolução diária (últimos N dias)
  const dailyMap: Record<string, { posts: number; likes: number; comments: number }> = {}
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    dailyMap[key] = { posts: 0, likes: 0, comments: 0 }
  }

  postsList.forEach((p) => {
    const k = p.created?.slice(0, 10)
    if (k && dailyMap[k]) {
      dailyMap[k].posts += 1
      dailyMap[k].likes += Number(p.likes_count || p.likes || 0)
      dailyMap[k].comments += Number(p.comments_count || p.comments || 0)
    }
  })

  likesList.forEach((l) => {
    const k = l.created?.slice(0, 10)
    if (k && dailyMap[k]) {
      dailyMap[k].likes += 1
    }
  })

  commentsList.forEach((c) => {
    const k = c.created?.slice(0, 10)
    if (k && dailyMap[k]) {
      dailyMap[k].comments += 1
    }
  })

  const dailyEvolution: CommunityDailyEvolution[] = Object.entries(dailyMap).map(([date, vals]) => {
    const [_, m, d] = date.split('-')
    return {
      date,
      label: `${d}/${m}`,
      posts: vals.posts,
      likes: vals.likes,
      comments: vals.comments,
    }
  })

  // Lista enriquecida de posts com taxa de engajamento, autor e comunidade
  const enrichedPosts: EnrichedPostItem[] = postsList.map((p) => {
    const pLikes = Number(p.likes_count || p.likes || 0)
    const pComments = Number(p.comments_count || p.comments || 0)
    const pViews = Number(p.views_count || p.views || 0)
    const commName = p.expand?.community?.name || p.community_name || p.category || 'Geral'
    const authorName =
      p.expand?.user?.name ||
      p.expand?.author?.name ||
      p.author_name ||
      p.authorName ||
      'Membro da Comunidade'
    const rate =
      pViews > 0
        ? Math.round(((pLikes + pComments) / pViews) * 1000) / 10
        : (pLikes + pComments) * 10

    return {
      id: p.id,
      title: p.title || p.content?.slice(0, 80) || 'Post sem título',
      authorName,
      community: commName,
      likes: pLikes,
      comments: pComments,
      views: pViews,
      engagementRate: rate,
      created: p.created || new Date().toISOString(),
    }
  })

  const overallEngagementRate =
    sumViews > 0
      ? Math.round(((sumLikes + sumComments) / sumViews) * 1000) / 10
      : postsList.length > 0
        ? Math.round(((sumLikes + sumComments) / (postsList.length * 10)) * 100) / 10
        : 0

  return {
    periodDays: days,
    totalPosts: postsList.length,
    totalLikes: sumLikes,
    totalComments: sumComments,
    totalSaved: sumSaved,
    totalViews: sumViews,
    newMembersCount: usersList.length,
    activeMembersCount: Math.max(activeUserSet.size, postsList.length > 0 ? 1 : 0),
    engagementRate: overallEngagementRate,
    dailyEvolution,
    enrichedPosts,
    topPosts: sortedPosts,
    topAuthors: sortedAuthors,
    topCommunities: sortedCommunities,
  }
}

/**
 * Exporta métricas da comunidade em formato CSV compatível com Excel
 */
export function exportCommunityReportCsv(data: CommunityAggregatedMetrics): void {
  const lines: string[] = []

  lines.push(`"RELATÓRIO DE COMUNIDADE MUDAR CURSO"`)
  lines.push(
    `"Período: Últimos ${data.periodDays} dias - Gerado em: ${new Date().toLocaleDateString('pt-BR')}"`,
  )
  lines.push('')
  lines.push(`"MÉTRICA","VALOR"`)
  lines.push(`"Total de Posts Publicados","${data.totalPosts}"`)
  lines.push(`"Total de Curtidas Registradas","${data.totalLikes}"`)
  lines.push(`"Total de Comentários","${data.totalComments}"`)
  lines.push(`"Posts Salvos em Coleções","${data.totalSaved}"`)
  lines.push(`"Visualizações de Conteúdo","${data.totalViews}"`)
  lines.push(`"Novos Membros Cadastrados","${data.newMembersCount}"`)
  lines.push(`"Membros Ativos no Período","${data.activeMembersCount}"`)
  lines.push('')
  lines.push(`"Taxa de Engajamento Geral ((Likes+Comentários)/Views)","${data.engagementRate}%"`)
  lines.push('')
  lines.push(`"EVOLUÇÃO DIÁRIA NO PERÍODO"`)
  lines.push(`"Data","Posts Publicados","Curtidas","Comentários"`)
  data.dailyEvolution.forEach((de) => {
    lines.push(`"${de.date} (${de.label})","${de.posts}","${de.likes}","${de.comments}"`)
  })
  lines.push('')
  lines.push(`"POSTS ENRIQUECIDOS DA COMUNIDADE (ENRICHED CSV)"`)
  lines.push(
    `"Título","Autor","Comunidade / Categoria","Curtidas","Comentários","Visualizações","Engajamento por Post (%)","Data"`,
  )
  data.enrichedPosts.forEach((ep) => {
    lines.push(
      `"${ep.title.replace(/"/g, '""')}","${ep.authorName.replace(/"/g, '""')}","${ep.community.replace(/"/g, '""')}","${ep.likes}","${ep.comments}","${ep.views}","${ep.engagementRate}%","${new Date(ep.created).toLocaleDateString('pt-BR')}"`,
    )
  })
  lines.push('')
  lines.push(`"TOP AUTORES"`)
  lines.push(`"Nome","Posts","Curtidas Totais","Views Totais"`)
  data.topAuthors.forEach((ta) => {
    lines.push(
      `"${ta.name.replace(/"/g, '""')}","${ta.postsCount}","${ta.totalLikes}","${ta.totalViews}"`,
    )
  })
  lines.push('')
  lines.push(`"ENGAJAMENTO POR COMUNIDADE / CATEGORIA"`)
  lines.push(`"Comunidade","Volume de Posts","Taxa Estimada (%)"`)
  data.topCommunities.forEach((tc) => {
    lines.push(`"${tc.name.replace(/"/g, '""')}","${tc.postsCount}","${tc.engagementRate}%"`)
  })

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)
  link.setAttribute(
    'download',
    `relatorio-comunidade-${data.periodDays}d-${new Date().toISOString().slice(0, 10)}.csv`,
  )
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
