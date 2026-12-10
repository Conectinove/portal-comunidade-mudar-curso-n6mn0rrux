import type { PostContentType } from '@/types/community'

/**
 * Tipos de conteúdo de um CURSO derivados das aulas (coleção classroom_lessons) —
 * mesma semântica de getPostContentTypes (src/lib/postContentTypes.ts), sem campos novos
 * e sem migração. O filtro é 100% client-side (mesmo padrão do feed da 0.0.1013):
 * nunca montar cláusula PocketBase com esses tipos (a cláusula 'texto' dava 400).
 */

const VIDEO_BLOCK_TYPES = ['video', 'magicvideo', 'embed']
const IMAGE_BLOCK_TYPES = ['image', 'gallery', 'ai_image']
const POLL_BLOCK_TYPES = ['poll', 'quiz', 'nps', 'interactive']

const parseBlocks = (raw: unknown): Array<Record<string, unknown>> => {
  try {
    if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>
    if (typeof raw === 'string' && raw.trim() !== '') {
      return JSON.parse(raw) as Array<Record<string, unknown>>
    }
  } catch {
    /* json inválido — ignora */
  }
  return []
}

const isFilled = (v: unknown): boolean =>
  Array.isArray(v) ? v.length > 0 : Boolean(v && String(v).trim() !== '')

/**
 * Deriva os tipos de conteúdo de UMA aula:
 * - video: video_url/video_file/embeds preenchidos ou bloco de vídeo/embed
 * - imagem: blocos image/gallery/ai_image
 * - enquete: blocos poll/quiz/nps/interactive ou quiz_config preenchido
 * - texto: aula sem nenhuma mídia (conteúdo textual puro)
 */
export function getCourseContentTypesFromLesson(
  lesson: Record<string, unknown>,
): PostContentType[] {
  const types: PostContentType[] = []
  const blocks = parseBlocks(lesson.content_blocks)
  const blockHas = (list: string[]) =>
    blocks.some((b) => list.includes(String((b as { type?: string } | null)?.type ?? '')))

  const hasVideo =
    isFilled(lesson.video_url) ||
    isFilled(lesson.video_file) ||
    isFilled(lesson.embeds) ||
    blockHas(VIDEO_BLOCK_TYPES)
  const hasImage = blockHas(IMAGE_BLOCK_TYPES)
  const hasPoll = blockHas(POLL_BLOCK_TYPES) || isFilled(lesson.quiz_config)

  if (hasImage) types.push('imagem')
  if (hasVideo) types.push('video')
  if (hasPoll) types.push('enquete')
  if (types.length === 0) types.push('texto')

  return types
}

/** União incremental dos tipos de todas as aulas de um curso. */
export function unionContentTypes(
  acc: PostContentType[] | undefined,
  next: PostContentType[],
): PostContentType[] {
  if (!acc || acc.length === 0) return [...next]
  return Array.from(new Set([...acc, ...next]))
}

/**
 * Verifica se o curso corresponde aos chips selecionados (multi-seleção):
 * - sem chips: tudo passa;
 * - mapa de tipos ainda não carregado: tudo passa (evita piscar lista vazia);
 * - curso sem aulas mapeadas: conta como 'texto';
 * - o chip 'curso' casa com todos (todo item da lista é um curso).
 */
export function courseMatchesContentTypes(
  course: { id: string },
  selected: PostContentType[],
  typesByCourse: Record<string, PostContentType[]> | null,
): boolean {
  if (selected.length === 0) return true
  if (!typesByCourse) return true
  const types = typesByCourse[course.id] ?? ['texto']
  return selected.some((t) => t === 'curso' || types.includes(t))
}
