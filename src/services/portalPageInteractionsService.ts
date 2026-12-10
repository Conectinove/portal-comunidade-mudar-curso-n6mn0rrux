import pb from '@/lib/pocketbase/client'

/** Curtidas e comentários das páginas personalizadas (/minha-pagina/:slug). */

export interface PageComment {
  id: string
  page: string
  user: string
  user_name: string
  body: string
  status: 'aprovado' | 'oculto'
  created: string
}

const LIKES = 'page_likes'
const COMMENTS = 'page_comments'

/** Curtiu? (usuário atual) + contagens. Usa o hook do backend quando possível. */
export async function getPageInteractions(
  pageId: string,
): Promise<{ liked: boolean; likes: number; comments: number }> {
  try {
    const res = await pb.send(`/backend/v1/portal-custom-pages/${pageId}/interactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    const data = (res as any) || {}
    return {
      liked: data.liked === true,
      likes: Number(data.likes || 0),
      comments: Number(data.comments || 0),
    }
  } catch {
    // Fallback: leitura direta (coleções têm leitura pública).
    try {
      const page = await pb.collection('portal_custom_pages').getOne(pageId, { requestKey: null })
      const likes = Number((page as any)?.likes_count || 0)
      const comments = Number((page as any)?.comments_count || 0)
      let liked = false
      if (pb.authStore.record?.id) {
        const mine = await pb.collection(LIKES).getList(1, 1, {
          filter: `page = '${pageId}' && user = '${pb.authStore.record.id}'`,
          requestKey: null,
        })
        liked = (mine?.items?.length || 0) > 0
      }
      return { liked, likes, comments }
    } catch {
      return { liked: false, likes: 0, comments: 0 }
    }
  }
}

/** Lista os comentários da página (público). */
export async function listPageComments(pageId: string): Promise<PageComment[]> {
  try {
    const res = await pb.collection(COMMENTS).getList(1, 200, {
      // Apenas comentários aprovados aparecem publicamente (moderação na /gestao).
      filter: `page = '${pageId}' && (status = 'aprovado' || status = '')`,
      sort: '-created',
      requestKey: null,
    })
    return (res?.items || []).map((rec: any) => ({
      id: rec.id,
      page: rec.page,
      user: rec.user,
      user_name: rec.user_name || 'Usuário',
      body: rec.body || '',
      status: (rec.status as PageComment['status']) || 'aprovado',
      created: rec.created || '',
    }))
  } catch {
    return []
  }
}

/** Cria um comentário (autenticado) — nasce aprovado (moderação por ocultação). */
export async function addPageComment(pageId: string, body: string): Promise<void> {
  const user = pb.authStore.record
  const name =
    (user as any)?.name ||
    (user as any)?.display_name ||
    (user as any)?.email?.split('@')[0] ||
    'Usuário'
  await pb.collection(COMMENTS).create(
    {
      page: pageId,
      user: user?.id || '',
      user_name: String(name).substring(0, 120),
      body: body.trim().substring(0, 2000),
      status: 'aprovado',
    },
    { requestKey: null },
  )
}

/** Curtir (cria) ou remover a curtida do usuário atual. */
export async function togglePageLike(
  pageId: string,
  currentlyLiked: boolean,
): Promise<{ liked: boolean; likes: number }> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('faça login para curtir')
  if (currentlyLiked) {
    try {
      const existing = await pb.collection(LIKES).getList(1, 1, {
        filter: `page = '${pageId}' && user = '${userId}'`,
        requestKey: null,
      })
      const rec = existing?.items?.[0]
      if (rec) {
        await pb.collection(LIKES).delete(rec.id, { requestKey: null })
      }
    } catch {
      // já não existe mais — segue
    }
  } else {
    try {
      await pb.collection(LIKES).create({ page: pageId, user: userId }, { requestKey: null })
    } catch {
      // curtida única por usuário por página: já existe — ignora
    }
  }
  // O hook backend recalcula likes_count; buscamos o valor atualizado.
  try {
    const page = await pb.collection('portal_custom_pages').getOne(pageId, {
      fields: 'id,likes_count,comments_count',
      requestKey: null,
    })
    return {
      liked: !currentlyLiked,
      likes: Number((page as any)?.likes_count || 0),
    }
  } catch {
    return { liked: !currentlyLiked, likes: 0 }
  }
}

/** Exclui um comentário (autor ou admin — regra da coleção). */
export async function deletePageComment(commentId: string): Promise<void> {
  await pb.collection(COMMENTS).delete(commentId, { requestKey: null })
}
