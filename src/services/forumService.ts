import pb from '@/lib/pocketbase/client'

export interface ForumCategory {
  id: string
  nome: string
  descricao?: string
  cor?: string
  icone?: string
  ordem?: number
  slug?: string
  created: string
  updated: string
  threads_count?: number
  replies_count?: number
}

export interface ForumThread {
  id: string
  categoria: string
  titulo: string
  conteudo: string
  autor: string
  pinned?: boolean
  locked?: boolean
  views?: number
  likes?: string[]
  replies_count?: number
  last_reply_at?: string
  created: string
  updated: string
  expand?: {
    autor?: {
      id: string
      name?: string
      avatar?: string
      role?: string
      level?: number
    }
    categoria?: ForumCategory
  }
}

export interface ForumReply {
  id: string
  thread: string
  autor: string
  conteudo: string
  likes?: string[]
  resposta_a?: string // ID de outra resposta para árvore
  created: string
  updated: string
  expand?: {
    autor?: {
      id: string
      name?: string
      avatar?: string
      role?: string
      level?: number
    }
  }
}

export async function fetchForumCategories(): Promise<ForumCategory[]> {
  try {
    const list = await pb.collection('forum_categories').getFullList<ForumCategory>({
      sort: 'ordem',
    })
    return list
  } catch (err) {
    console.warn('[forumService] Erro ao buscar categorias:', err)
    return []
  }
}

export async function fetchForumThreads(options?: {
  categoriaId?: string
  sort?: string
  search?: string
}): Promise<ForumThread[]> {
  try {
    const filters: string[] = []
    if (options?.categoriaId) {
      filters.push(`categoria = "${options.categoriaId}"`)
    }
    if (options?.search) {
      filters.push(`(titulo ~ "${options.search}" || conteudo ~ "${options.search}")`)
    }

    const sortOption = options?.sort || '-pinned,-created'

    const list = await pb.collection('forum_threads').getFullList<ForumThread>({
      filter: filters.length ? filters.join(' && ') : '',
      sort: sortOption,
      expand: 'autor,categoria',
    })
    return list
  } catch (err) {
    console.warn('[forumService] Erro ao buscar tópicos:', err)
    return []
  }
}

export async function getForumThread(id: string): Promise<ForumThread | null> {
  try {
    const thread = await pb.collection('forum_threads').getOne<ForumThread>(id, {
      expand: 'autor,categoria',
    })
    // Incrementa visualização de forma assíncrona
    pb.collection('forum_threads')
      .update(id, { views: (thread.views || 0) + 1 })
      .catch(() => {})
    return thread
  } catch (err) {
    console.warn('[forumService] Erro ao buscar tópico:', err)
    return null
  }
}

export async function createForumThread(data: {
  categoria: string
  titulo: string
  conteudo: string
  autor: string
}): Promise<ForumThread> {
  return await pb.collection('forum_threads').create<ForumThread>({
    ...data,
    views: 0,
    likes: [],
    pinned: false,
    locked: false,
    replies_count: 0,
  })
}

export async function togglePinThread(id: string, pinned: boolean): Promise<ForumThread> {
  return await pb.collection('forum_threads').update<ForumThread>(id, { pinned })
}

export async function toggleLockThread(id: string, locked: boolean): Promise<ForumThread> {
  return await pb.collection('forum_threads').update<ForumThread>(id, { locked })
}

export async function toggleLikeThread(
  id: string,
  userId: string,
): Promise<{ liked: boolean; likes: string[] }> {
  const thread = await pb.collection('forum_threads').getOne<ForumThread>(id)
  const current = Array.isArray(thread.likes) ? [...thread.likes] : []
  const idx = current.indexOf(userId)

  let liked = false
  if (idx >= 0) {
    current.splice(idx, 1)
    liked = false
  } else {
    current.push(userId)
    liked = true

    // Notificar autor do tópico se for outra pessoa
    if (thread.autor && thread.autor !== userId) {
      try {
        await pb.collection('notifications').create({
          user: thread.autor,
          title: 'Curtiram seu tópico no Fórum! ❤️',
          body: `Seu tópico "${thread.titulo}" recebeu uma nova curtida da comunidade.`,
          read: false,
        })
      } catch {
        /* intentionally ignored */
      }
    }
  }

  await pb.collection('forum_threads').update(id, { likes: current })
  return { liked, likes: current }
}

export async function fetchForumReplies(threadId: string): Promise<ForumReply[]> {
  try {
    const list = await pb.collection('forum_replies').getFullList<ForumReply>({
      filter: `thread = "${threadId}"`,
      sort: 'created',
      expand: 'autor',
    })
    return list
  } catch (err) {
    console.warn('[forumService] Erro ao buscar respostas:', err)
    return []
  }
}

export async function createForumReply(data: {
  thread: string
  autor: string
  conteudo: string
  resposta_a?: string
}): Promise<ForumReply> {
  return await pb.collection('forum_replies').create<ForumReply>({
    ...data,
    likes: [],
  })
}

export async function toggleLikeReply(
  id: string,
  userId: string,
): Promise<{ liked: boolean; likes: string[] }> {
  const reply = await pb.collection('forum_replies').getOne<ForumReply>(id)
  const current = Array.isArray(reply.likes) ? [...reply.likes] : []
  const idx = current.indexOf(userId)

  let liked = false
  if (idx >= 0) {
    current.splice(idx, 1)
    liked = false
  } else {
    current.push(userId)
    liked = true
  }

  await pb.collection('forum_replies').update(id, { likes: current })
  return { liked, likes: current }
}

export async function deleteForumThread(id: string): Promise<boolean> {
  return await pb.collection('forum_threads').delete(id)
}

export async function deleteForumReply(id: string): Promise<boolean> {
  return await pb.collection('forum_replies').delete(id)
}
