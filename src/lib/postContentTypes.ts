import type { PostRecord } from '@/types/community'
import type { PostContentType } from '@/types/community'

/**
 * Deriva os TIPOS DE CONTEÚDO de um post a partir dos campos reais da coleção
 * `posts` — sem campos novos, sem migração:
 * - imagem: image (file) ou cover_image (text) preenchidos
 * - video: embeds (json) preenchido (embed nativo de vídeo/iframe)
 * - enquete: blocks contém quiz/nps ou poll_options preenchido
 * - conquista: post_type = certificate ou certificate preenchido
 * - curso: promoted_course preenchido
 * - texto: nenhum dos acima (post de texto puro)
 */
export function getPostContentTypes(post: PostRecord): PostContentType[] {
  const types: PostContentType[] = []

  const hasImage = Boolean(post.image) || Boolean(post.cover_image)
  const hasEmbeds = Array.isArray(post.embeds)
    ? post.embeds.length > 0
    : Boolean(post.embeds && String(post.embeds).trim() !== '')
  const blocksJson = (() => {
    try {
      if (Array.isArray(post.blocks)) return post.blocks as Array<Record<string, unknown>>
      if (typeof post.blocks === 'string' && post.blocks.trim() !== '')
        return JSON.parse(post.blocks) as Array<Record<string, unknown>>
    } catch {
      /* blocks inválido — ignora */
    }
    return [] as Array<Record<string, unknown>>
  })()
  const hasPollBlock = blocksJson.some((b) => {
    const t = (b as { type?: string } | null)?.type
    return t === 'quiz' || t === 'poll' || t === 'nps' || t === 'interactive'
  })
  const rawPollOptions = (post as unknown as { poll_options?: unknown }).poll_options
  const hasPollOptions = Boolean(
    rawPollOptions &&
    String(Array.isArray(rawPollOptions) ? rawPollOptions.join('') : rawPollOptions).trim() !== '',
  )
  const isCertificate = post.post_type === 'certificate' || Boolean(post.certificate)
  const isCourse = Boolean(post.promoted_course)

  if (hasImage) types.push('imagem')
  if (hasEmbeds) types.push('video')
  if (hasPollBlock || hasPollOptions) types.push('enquete')
  if (isCertificate) types.push('conquista')
  if (isCourse) types.push('curso')
  if (types.length === 0) types.push('texto')

  return types
}

/** Verifica se o post corresponde a ao menos um dos tipos selecionados (multi-seleção). */
export function postMatchesContentTypes(post: PostRecord, selected: PostContentType[]): boolean {
  if (!selected.length) return true
  const types = getPostContentTypes(post)
  return selected.some((t) => types.includes(t))
}
