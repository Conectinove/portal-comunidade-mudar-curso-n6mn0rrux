/**
 * Serviço responsável por extrair métricas aprofundadas de comentários
 * tanto para a coleção 'comments' quanto 'post_comments' associadas a um post do Feed / Central.
 */
import pb from '@/lib/pocketbase/client'

export interface CommentAuthorStats {
  authorId: string
  name: string
  avatar?: string
  commentsCount: number
}

export interface EngagedComment {
  id: string
  authorName: string
  authorAvatar?: string
  content: string
  repliesCount: number
  created: string
}

export interface PostCommentMetrics {
  totalComments: number
  uniqueCommenters: number
  commentRatePercent: number // comentários / visualizações %
  avgRepliesPerComment: number
  mostEngagedComment: EngagedComment | null
  topCommenters: CommentAuthorStats[]
}

/**
 * Coleta e consolida as métricas de comentários de um post
 */
export async function getPostCommentMetrics(
  feedPostId: string | null | undefined,
  viewsCount: number = 0,
): Promise<PostCommentMetrics> {
  if (!feedPostId) {
    return {
      totalComments: 0,
      uniqueCommenters: 0,
      commentRatePercent: 0,
      avgRepliesPerComment: 0,
      mostEngagedComment: null,
      topCommenters: [],
    }
  }

  const allComments: Array<{
    id: string
    authorId: string
    authorName: string
    authorAvatar?: string
    content: string
    created: string
    parentId?: string
  }> = []

  // 1. Buscar na coleção comments
  try {
    const res = await pb.collection('comments').getList(1, 200, {
      filter: `post = "${feedPostId}"`,
      sort: '-created',
      expand: 'author',
      requestKey: null,
    })
    for (const item of res.items) {
      const exp = item.expand?.author
      allComments.push({
        id: item.id,
        authorId: item.author || exp?.id || 'anon',
        authorName: exp?.name || 'Membro da Comunidade',
        authorAvatar: exp?.avatar,
        content: item.content || '',
        created: item.created,
      })
    }
  } catch {
    /* fallback para post_comments */
  }

  // 2. Buscar também na coleção post_comments (que possui parent para cálculo de replies)
  try {
    const resPostComments = await pb.collection('post_comments').getList(1, 200, {
      filter: `post = "${feedPostId}"`,
      sort: '-created',
      expand: 'author',
      requestKey: null,
    })
    for (const item of resPostComments.items) {
      // Evitar duplicação se o id já foi inserido
      if (!allComments.some((c) => c.id === item.id)) {
        const exp = item.expand?.author
        allComments.push({
          id: item.id,
          authorId: item.author || exp?.id || 'anon',
          authorName: exp?.name || 'Membro da Comunidade',
          authorAvatar: exp?.avatar,
          content: item.content || '',
          created: item.created,
          parentId: item.parent || undefined,
        })
      }
    }
  } catch {
    /* silencioso */
  }

  const totalComments = allComments.length
  if (totalComments === 0) {
    return {
      totalComments: 0,
      uniqueCommenters: 0,
      commentRatePercent: 0,
      avgRepliesPerComment: 0,
      mostEngagedComment: null,
      topCommenters: [],
    }
  }

  // Comentaristas únicos e contagem por autor
  const authorMap = new Map<string, CommentAuthorStats>()
  allComments.forEach((c) => {
    const existing = authorMap.get(c.authorId)
    if (existing) {
      existing.commentsCount++
    } else {
      authorMap.set(c.authorId, {
        authorId: c.authorId,
        name: c.authorName,
        avatar: c.authorAvatar,
        commentsCount: 1,
      })
    }
  })

  const uniqueCommenters = authorMap.size
  const topCommenters = Array.from(authorMap.values())
    .sort((a, b) => b.commentsCount - a.commentsCount)
    .slice(0, 5)

  // Taxa de comentários / visualizações %
  const commentRatePercent =
    viewsCount > 0 ? Math.round((totalComments / viewsCount) * 1000) / 10 : 0

  // Respostas e comentário mais engajado
  const repliesCountByParent = new Map<string, number>()
  let totalReplies = 0
  allComments.forEach((c) => {
    if (c.parentId) {
      totalReplies++
      repliesCountByParent.set(c.parentId, (repliesCountByParent.get(c.parentId) || 0) + 1)
    }
  })

  const rootComments = allComments.filter((c) => !c.parentId)
  const rootCount = rootComments.length || totalComments
  const avgRepliesPerComment = rootCount > 0 ? Math.round((totalReplies / rootCount) * 10) / 10 : 0

  let mostEngagedComment: EngagedComment | null = null
  let maxReplies = -1

  for (const c of allComments) {
    const reps = repliesCountByParent.get(c.id) || 0
    // Comentário mais engajado considera mais respostas ou maior tamanho de debate
    if (reps > maxReplies) {
      maxReplies = reps
      mostEngagedComment = {
        id: c.id,
        authorName: c.authorName,
        authorAvatar: c.authorAvatar,
        content: c.content,
        repliesCount: reps,
        created: c.created,
      }
    }
  }

  // Se nenhum comentário tiver respostas explícitas mas houver comentários, usa o primeiro/mais longo
  if (!mostEngagedComment && allComments.length > 0) {
    const first = allComments[0]
    mostEngagedComment = {
      id: first.id,
      authorName: first.authorName,
      authorAvatar: first.authorAvatar,
      content: first.content,
      repliesCount: 0,
      created: first.created,
    }
  }

  return {
    totalComments,
    uniqueCommenters,
    commentRatePercent,
    avgRepliesPerComment,
    mostEngagedComment,
    topCommenters,
  }
}
