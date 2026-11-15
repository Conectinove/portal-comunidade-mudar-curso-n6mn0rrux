import pb from '@/lib/pocketbase/client'
import { dispatchCentralPostToCrm } from '@/services/centralPostCrmDispatch'

export interface CentralParagraphStyles {
  fontFamily: string
  fontWeight: string
  fontSizePx: number
  lineHeightEm: number
  color: string
  gapPx: number
  textAlign?: 'left' | 'center' | 'right' | 'justify'
}

export const DEFAULT_PARAGRAPH_STYLES: CentralParagraphStyles = {
  fontFamily: 'Raleway',
  fontWeight: 'Regular',
  fontSizePx: 18,
  lineHeightEm: 1.5,
  color: '#532299',
  gapPx: 6,
  textAlign: 'left',
}

export interface CentralPostStyles {
  canvasBg: string
  postBg: string
  borderColor: string
  margin: number
  marginMode: 'all' | 'individual'
  padding: number
  paddingMode: 'all' | 'vertical' | 'horizontal'
  borderRadius: number
  borderWidth: number
  fontFamily?: string
  textColor?: string
  paragraphStyles?: CentralParagraphStyles
  blockStyles?: Record<string, Partial<CentralParagraphStyles>>
}

export type CentralBlockType =
  | 'paragraph'
  | 'heading'
  | 'subtitle'
  | 'quote'
  | 'image'
  | 'video'
  | 'list'
  | 'divider'
  | 'callout'
  | 'cta_button'
  | 'header_block'
  | 'footer_newsletter'
  | 'file'
  | 'code'
  | 'table'
  | 'merge_tags'
  | 'money_tags'
  | 'subscribe_break'
  | 'paywall_break'
  | 'ad_network'
  | 'products'
  | 'recommendations'
  | 'referral_program'
  | 'embed'
  | 'poll'
  | 'survey'
  | 'section_group'

export interface CentralBlock {
  id: string
  type: CentralBlockType
  content: string
  meta?: Record<string, any>
  styles?: Partial<CentralParagraphStyles>
  sectionId?: string
  anchor?: string
  comment?: string
  visibility?: 'all' | 'subscribers' | 'paid_only' | 'members'
  enabled?: boolean
}

export interface CentralPost {
  id: string
  title: string
  subtitle: string
  slug: string
  status: 'rascunho' | 'publicado' | 'agendado'
  author?: string
  author_name?: string
  cover_image?: string
  content_html?: string
  content_text?: string
  words_count: number
  preview_text?: string
  canvas_bg_color: string
  post_bg_color: string
  border_color: string
  margin_px: number
  margin_mode: 'all' | 'individual'
  padding_px: number
  padding_mode: 'all' | 'vertical' | 'horizontal'
  border_radius_px: number
  border_width_px: number
  content_blocks?: CentralBlock[]
  visual_styles?: any
  advanced_styles: CentralPostStyles & {
    blocks?: CentralBlock[]
    meta_title?: string
    meta_description?: string
    og_image?: string
    allow_comments?: boolean
    allow_likes?: boolean
    show_newsletter_footer?: boolean
    campaign_id?: string
  }
  recipients_count?: number
  open_rate?: number
  click_rate?: number
  unsubscribe_rate?: number
  published_at?: string
  scheduled_at?: string
  views_count?: number
  shares_count?: number
  comments_count?: number
  ad_clicks_count?: number
  product_clicks_count?: number
  read_complete_count?: number
  feed_post_id?: string
  created?: string
  updated?: string
}

export const DEFAULT_POST_STYLES: CentralPostStyles = {
  canvasBg: '#6B03ED',
  postBg: '#F8EAFF',
  borderColor: '#6B03ED',
  margin: 51,
  marginMode: 'individual',
  padding: 30,
  paddingMode: 'all',
  borderRadius: 10,
  borderWidth: 0,
  fontFamily: 'Inter',
  textColor: '#1f1035',
  paragraphStyles: DEFAULT_PARAGRAPH_STYLES,
  blockStyles: {},
}

export const INITIAL_POST_BLOCKS: CentralBlock[] = [
  {
    id: 'block-quote-1',
    type: 'quote',
    content:
      'Quanto mais você expande os horizontes da sua imaginação, mais descobre que a verdadeira abundância sempre esteve ao seu alcance.',
    meta: {
      author: 'Author',
      placeholder: 'Quote...',
    },
    styles: {
      fontFamily: 'Raleway',
      fontWeight: 'Regular',
      fontSizePx: 16,
      lineHeightEm: 1.5,
      color: '#532299',
      gapPx: 6,
    },
  },
  {
    id: 'block-p-1',
    type: 'paragraph',
    content:
      'Você tem dois minutos? Comece suas manhãs com uma DOSE de inspiração carregada de energia nuclear que vai acender o seu dia.',
    styles: {
      fontFamily: 'Raleway',
      fontWeight: 'Regular',
      fontSizePx: 18,
      lineHeightEm: 1.5,
      color: '#532299',
      gapPx: 6,
    },
    meta: {
      anchor: 'dose-inspiracao',
    },
  },
]

export async function listCentralPosts(filter?: string): Promise<CentralPost[]> {
  try {
    const records = await pb.collection('central_posts').getFullList({
      sort: '-created',
      filter: filter || '',
      requestKey: null,
    })
    return records.map((r) => mapRecordToPost(r))
  } catch (err) {
    console.warn('[centralNewsletterService] listCentralPosts error:', err)
    return []
  }
}

export async function getCentralPostById(id: string): Promise<CentralPost | null> {
  try {
    const record = await pb.collection('central_posts').getOne(id, { requestKey: null })
    return mapRecordToPost(record)
  } catch (err) {
    console.warn('[centralNewsletterService] getCentralPostById error:', err)
    return null
  }
}

export async function getLatestCentralPost(): Promise<CentralPost | null> {
  try {
    const record = await pb.collection('central_posts').getFirstListItem('', {
      sort: '-created',
      requestKey: null,
    })
    return mapRecordToPost(record)
  } catch (err) {
    console.warn('[centralNewsletterService] getLatestCentralPost error:', err)
    return null
  }
}

export function generatePostHtml(
  post: Partial<CentralPost>,
  styles: CentralPostStyles & { blocks?: CentralBlock[] },
): string {
  const blocks = styles.blocks || []
  const blocksHtml = blocks
    .map((b) => {
      const bColor =
        b.styles?.color || styles.paragraphStyles?.color || styles.textColor || '#1f1035'
      const bFont =
        b.styles?.fontFamily || styles.paragraphStyles?.fontFamily || styles.fontFamily || 'Inter'
      const bSize = b.styles?.fontSizePx || styles.paragraphStyles?.fontSizePx || 16
      const bLine = b.styles?.lineHeightEm || styles.paragraphStyles?.lineHeightEm || 1.5
      const styleAttr = `style="color:${bColor};font-family:${bFont},sans-serif;font-size:${bSize}px;line-height:${bLine};margin-bottom:12px;"`

      switch (b.type) {
        case 'quote':
          return `<blockquote ${styleAttr} style="border-left:4px solid ${styles.borderColor};padding-left:16px;font-style:italic;">"${b.content}"${b.meta?.author ? `<cite style="display:block;font-size:12px;margin-top:6px;opacity:0.8;">— ${b.meta.author}</cite>` : ''}</blockquote>`
        case 'poll':
          return `<div style="border:1px solid rgba(107,3,237,0.2);border-radius:12px;padding:16px;margin:16px 0;background:rgba(255,255,255,0.7);"><p style="font-weight:bold;margin-bottom:8px;">📊 ${b.meta?.question || b.content}</p></div>`
        case 'survey':
          return `<div style="border:1px solid rgba(236,72,153,0.2);border-radius:12px;padding:16px;margin:16px 0;background:rgba(255,255,255,0.7);"><p style="font-weight:bold;margin-bottom:4px;">📋 ${b.meta?.title || b.content}</p><p style="font-size:12px;opacity:0.75;">${b.meta?.description || ''}</p></div>`
        case 'embed':
          return `<div style="margin:16px 0;text-align:center;"><a href="${b.meta?.url || b.content}" target="_blank" style="display:inline-block;padding:10px 18px;border-radius:8px;background:#6B03ED;color:#ffffff;text-decoration:none;font-weight:bold;font-size:13px;">▶ Assistir conteúdo externo</a></div>`
        case 'image':
          return `<figure style="margin:16px 0;text-align:center;"><img src="${b.meta?.url || b.content}" alt="Imagem do post" style="max-width:100%;border-radius:12px;" /></figure>`
        case 'code':
          return `<pre style="background:#150a2e;color:#f8eaff;padding:14px;border-radius:8px;overflow-x:auto;font-family:monospace;font-size:12px;"><code>${b.content}</code></pre>`
        case 'paragraph':
        default:
          return `<p ${styleAttr}>${b.content || ''}</p>`
      }
    })
    .join('\n')

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${post.title || 'Post'}</title>
</head>
<body style="margin:0;padding:24px;background-color:${styles.canvasBg};font-family:${styles.fontFamily},sans-serif;">
  <div style="max-width:680px;margin:${styles.margin}px auto;padding:${styles.padding}px;background-color:${styles.postBg};border:${styles.borderWidth}px solid ${styles.borderColor};border-radius:${styles.borderRadius}px;color:${styles.textColor};box-shadow:0 10px 30px rgba(0,0,0,0.1);">
    <h1 style="margin:0 0 8px 0;font-size:32px;font-weight:900;letter-spacing:-0.5px;color:${styles.textColor};">${post.title || 'New post'}</h1>
    ${post.subtitle ? `<p style="margin:0 0 20px 0;font-size:16px;font-weight:bold;color:#EC4899;">${post.subtitle}</p>` : ''}
    <div style="border-top:1px solid rgba(0,0,0,0.08);padding-top:16px;">
      ${blocksHtml}
    </div>
  </div>
</body>
</html>`
}

export function generatePostText(
  post: Partial<CentralPost>,
  styles: CentralPostStyles & { blocks?: CentralBlock[] },
): string {
  const parts: string[] = []
  if (post.title) parts.push(post.title.toUpperCase())
  if (post.subtitle) parts.push(post.subtitle)
  parts.push('----------------------------------------')
  const blocks = styles.blocks || []
  for (const b of blocks) {
    if (b.type === 'poll') {
      parts.push(`[ENQUETE] ${b.meta?.question || b.content}`)
    } else if (b.type === 'survey') {
      parts.push(`[PESQUISA] ${b.meta?.title || b.content}: ${b.meta?.description || ''}`)
    } else if (b.type === 'embed') {
      parts.push(`[VÍDEO/LINK] ${b.meta?.url || b.content}`)
    } else if (b.content) {
      parts.push(b.content)
    }
  }
  return parts.join('\n\n')
}

export async function saveCentralPost(
  postData: Partial<CentralPost> & { id?: string },
): Promise<CentralPost> {
  const incomingStyles: Partial<CentralPostStyles & { blocks?: CentralBlock[] }> =
    postData.advanced_styles || {}
  const rawBlocks =
    postData.content_blocks && postData.content_blocks.length > 0
      ? postData.content_blocks
      : incomingStyles.blocks && incomingStyles.blocks.length > 0
        ? incomingStyles.blocks
        : INITIAL_POST_BLOCKS

  const styles: CentralPostStyles & { blocks?: CentralBlock[] } = {
    ...DEFAULT_POST_STYLES,
    ...incomingStyles,
    paragraphStyles: {
      ...DEFAULT_PARAGRAPH_STYLES,
      ...(incomingStyles.paragraphStyles || {}),
    },
    blockStyles: incomingStyles.blockStyles || {},
    blocks: rawBlocks,
    canvasBg: postData.canvas_bg_color || incomingStyles.canvasBg || DEFAULT_POST_STYLES.canvasBg,
    postBg: postData.post_bg_color || incomingStyles.postBg || DEFAULT_POST_STYLES.postBg,
    borderColor:
      postData.border_color || incomingStyles.borderColor || DEFAULT_POST_STYLES.borderColor,
    margin: postData.margin_px ?? incomingStyles.margin ?? DEFAULT_POST_STYLES.margin,
    marginMode: postData.margin_mode || incomingStyles.marginMode || DEFAULT_POST_STYLES.marginMode,
    padding: postData.padding_px ?? incomingStyles.padding ?? DEFAULT_POST_STYLES.padding,
    paddingMode:
      postData.padding_mode || incomingStyles.paddingMode || DEFAULT_POST_STYLES.paddingMode,
    borderRadius:
      postData.border_radius_px ?? incomingStyles.borderRadius ?? DEFAULT_POST_STYLES.borderRadius,
    borderWidth:
      postData.border_width_px ?? incomingStyles.borderWidth ?? DEFAULT_POST_STYLES.borderWidth,
    fontFamily: incomingStyles.fontFamily || DEFAULT_POST_STYLES.fontFamily,
    textColor: incomingStyles.textColor || DEFAULT_POST_STYLES.textColor,
  }

  const generatedHtml = postData.content_html || generatePostHtml(postData, styles)
  const generatedText = postData.content_text || generatePostText(postData, styles)
  const calculatedWords = countWords(generatedText || postData.title || '')

  const effectiveStatus = postData.status || 'rascunho'
  const isPublishing = effectiveStatus === 'publicado'

  const payload: Record<string, any> = {
    title: (postData.title && postData.title.trim()) || 'New post',
    subtitle: postData.subtitle || '',
    slug:
      postData.slug && postData.slug.trim()
        ? postData.slug.trim()
        : slugify(postData.title || 'new-post'),
    status: effectiveStatus,
    author_name: postData.author_name || 'Equipe Editorial',
    cover_image: postData.cover_image || '',
    content_html: generatedHtml,
    content_text: generatedText,
    words_count: postData.words_count || calculatedWords || 662,
    preview_text:
      postData.preview_text ||
      postData.subtitle ||
      (rawBlocks[0]?.content ? rawBlocks[0].content.slice(0, 160) : ''),
    canvas_bg_color: styles.canvasBg,
    post_bg_color: styles.postBg,
    border_color: styles.borderColor,
    margin_px: styles.margin,
    margin_mode: styles.marginMode,
    padding_px: styles.padding,
    padding_mode: styles.paddingMode,
    border_radius_px: styles.borderRadius,
    border_width_px: styles.borderWidth,
    advanced_styles: styles,
    content_blocks: styles.blocks,
    ...(postData.recipients_count !== undefined
      ? { recipients_count: postData.recipients_count }
      : {}),
    ...(postData.open_rate !== undefined ? { open_rate: postData.open_rate } : {}),
    ...(postData.click_rate !== undefined ? { click_rate: postData.click_rate } : {}),
    ...(postData.unsubscribe_rate !== undefined
      ? { unsubscribe_rate: postData.unsubscribe_rate }
      : {}),
    ...(postData.scheduled_at !== undefined ? { scheduled_at: postData.scheduled_at } : {}),
    ...(isPublishing && !postData.published_at ? { published_at: new Date().toISOString() } : {}),
  }

  if (postData.author) {
    payload.author = postData.author
  }

  let savedRecord: any

  if (postData.id) {
    savedRecord = await pb
      .collection('central_posts')
      .update(postData.id, payload, { requestKey: null })
  } else {
    // Vincular autor logado se não especificado
    if (!payload.author && pb.authStore?.record?.id) {
      payload.author = pb.authStore.record.id
    }
    savedRecord = await pb.collection('central_posts').create(payload, { requestKey: null })
  }

  // Disparar evento CRM quando o post é publicado (Frente 1 — Integração posts↔CRM)
  if (isPublishing) {
    void dispatchCentralPostToCrm({
      id: savedRecord.id,
      title: savedRecord.title,
      author_name: savedRecord.author_name,
      slug: savedRecord.slug,
      status: savedRecord.status,
      published_at: savedRecord.published_at,
      feed_post_id: savedRecord.feed_post_id,
    })
  }

  // Sincronizar espelho na coleção "posts" do Feed
  try {
    const syncedFeedPostId = await syncCentralPostToFeed(savedRecord, effectiveStatus)
    if (syncedFeedPostId !== undefined && syncedFeedPostId !== savedRecord.feed_post_id) {
      await pb
        .collection('central_posts')
        .update(savedRecord.id, { feed_post_id: syncedFeedPostId || '' }, { requestKey: null })
      savedRecord.feed_post_id = syncedFeedPostId || ''
    }
  } catch (syncErr) {
    console.warn('[centralNewsletterService] Erro ao sincronizar espelho no feed:', syncErr)
  }

  return mapRecordToPost(savedRecord)
}

/**
 * Sincroniza o post da Central no Feed ("posts"):
 * - Se publicado: cria ou atualiza post no Feed com status 'publicado', conteúdo, título, autor e link
 * - Se rascunho / despublicado: oculta ou despublica o post espelhado no Feed
 */
async function syncCentralPostToFeed(
  centralRecord: any,
  effectiveStatus: 'rascunho' | 'publicado' | 'agendado',
): Promise<string | null> {
  const authorId = centralRecord.author || pb.authStore?.record?.id || ''
  if (!authorId) return null

  let feedPostId = centralRecord.feed_post_id || ''

  // Se não tem feed_post_id gravado, tentar buscar por slug ou título nos posts existentes
  if (!feedPostId) {
    try {
      const existing = await pb
        .collection('posts')
        .getFirstListItem(
          `slug = "central-${centralRecord.id}" || slug = "${centralRecord.slug}"`,
          { requestKey: null },
        )
      if (existing) feedPostId = existing.id
    } catch {
      // Nenhum existente encontrado
    }
  }

  const publicUrl = `/comunidade/central/posts/${centralRecord.id}/visualizar`
  const postTitle = centralRecord.title || 'Publicação da Central'
  const postSubtitle = centralRecord.subtitle || ''
  const postText =
    centralRecord.content_text ||
    centralRecord.preview_text ||
    'Confira o artigo completo publicado na Central de Notícias e Comunicação!'

  const feedContent = `${postSubtitle ? `*${postSubtitle}*\n\n` : ''}${postText}\n\n👉 [Ler publicação completa online](${publicUrl})`

  // Payload com estilos visuais completos para sincronização na coleção "posts"
  const feedStylePayload: Record<string, any> = {
    canvas_bg_color: centralRecord.canvas_bg_color || '',
    post_bg_color: centralRecord.post_bg_color || '',
    border_color: centralRecord.border_color || '',
    margin_px: centralRecord.margin_px ?? 0,
    padding_px: centralRecord.padding_px ?? 30,
    border_radius_px: centralRecord.border_radius_px ?? 10,
    border_width_px: centralRecord.border_width_px ?? 0,
    advanced_styles: centralRecord.advanced_styles || {},
    content_blocks: centralRecord.content_blocks || centralRecord.advanced_styles?.blocks || [],
    blocks: centralRecord.content_blocks || centralRecord.advanced_styles?.blocks || [],
  }

  if (effectiveStatus === 'publicado' || effectiveStatus === 'agendado') {
    const feedPayload: Record<string, any> = {
      title: postTitle,
      subtitle: postSubtitle,
      content: feedContent,
      author: authorId,
      status: effectiveStatus,
      scheduled_at: centralRecord.scheduled_at || '',
      hidden: effectiveStatus === 'agendado', // Agendado fica invisível ao público
      post_type: 'regular',
      summary:
        centralRecord.preview_text ||
        (postText.length > 180 ? postText.slice(0, 177) + '...' : postText),
      cover_image: centralRecord.cover_image || '',
      published_at:
        effectiveStatus === 'publicado'
          ? centralRecord.published_at || new Date().toISOString()
          : '',
      shares_count: centralRecord.shares_count || 0,
      ...feedStylePayload,
    }

    if (feedPostId) {
      try {
        await pb.collection('posts').update(feedPostId, feedPayload, { requestKey: null })
        return feedPostId
      } catch (upErr) {
        console.warn(
          '[syncCentralPostToFeed] Falha ao atualizar espelho existente, recriando:',
          upErr,
        )
      }
    }

    // Criar novo post no feed
    const newFeedPost = await pb.collection('posts').create(
      {
        ...feedPayload,
        slug: `central-${centralRecord.id}`,
        likes_count: 0,
      },
      { requestKey: null },
    )
    return newFeedPost.id
  } else {
    // Se foi despublicado / voltou para rascunho: atualizar estilos e ocultar ou despublicar espelho no Feed
    if (feedPostId) {
      try {
        await pb.collection('posts').update(
          feedPostId,
          {
            title: postTitle,
            subtitle: postSubtitle,
            status: 'rascunho',
            hidden: true,
            ...feedStylePayload,
          },
          { requestKey: null },
        )
      } catch (err) {
        console.warn('[syncCentralPostToFeed] Falha ao ocultar post espelhado no feed:', err)
      }
    }
    return feedPostId || null
  }
}

/**
 * Alterna a publicação de um post da Central:
 * - Se publicado: despublica (status = 'rascunho') e oculta o espelho no Feed
 * - Se rascunho: publica (status = 'publicado') e sincroniza o espelho no Feed
 */
export async function togglePublishCentralPost(
  id: string,
  targetStatus?: 'rascunho' | 'publicado' | 'agendado',
  options?: { scheduledAt?: string },
): Promise<CentralPost> {
  const current = await getCentralPostById(id)
  if (!current) {
    throw new Error('Post da Central não encontrado.')
  }

  const nextStatus = targetStatus || (current.status === 'publicado' ? 'rascunho' : 'publicado')
  const payload: Record<string, any> = {
    status: nextStatus,
  }
  if (nextStatus === 'publicado') {
    payload.published_at = new Date().toISOString()
  } else if (nextStatus === 'agendado' && options?.scheduledAt) {
    payload.scheduled_at = options.scheduledAt
  }

  const updatedRecord = await pb
    .collection('central_posts')
    .update(id, payload, { requestKey: null })

  // Disparar evento CRM quando publica via toggle (Frente 1 — Integração posts↔CRM)
  if (nextStatus === 'publicado') {
    void dispatchCentralPostToCrm({
      id: updatedRecord.id,
      title: updatedRecord.title,
      author_name: updatedRecord.author_name,
      slug: updatedRecord.slug,
      status: updatedRecord.status,
      published_at: updatedRecord.published_at,
      feed_post_id: updatedRecord.feed_post_id,
    })
  }

  // Sincronizar espelho no feed
  try {
    const syncedFeedPostId = await syncCentralPostToFeed(updatedRecord, nextStatus)
    if (syncedFeedPostId !== undefined && syncedFeedPostId !== updatedRecord.feed_post_id) {
      await pb
        .collection('central_posts')
        .update(updatedRecord.id, { feed_post_id: syncedFeedPostId || '' }, { requestKey: null })
      updatedRecord.feed_post_id = syncedFeedPostId || ''
    }
  } catch (syncErr) {
    console.warn('[centralNewsletterService] Erro ao sincronizar status com feed:', syncErr)
  }

  return mapRecordToPost(updatedRecord)
}

export async function deleteCentralPost(id: string): Promise<boolean> {
  try {
    // Tentar localizar e remover o espelho associado no feed antes de deletar o post central
    try {
      const centralRec = await pb.collection('central_posts').getOne(id, { requestKey: null })
      if (centralRec?.feed_post_id) {
        await pb
          .collection('posts')
          .delete(centralRec.feed_post_id, { requestKey: null })
          .catch(() => {})
      } else {
        const mirror = await pb
          .collection('posts')
          .getFirstListItem(`slug = "central-${id}"`, { requestKey: null })
          .catch(() => null)
        if (mirror?.id) {
          await pb
            .collection('posts')
            .delete(mirror.id, { requestKey: null })
            .catch(() => {})
        }
      }
    } catch {
      // Ignora erro ao tentar limpar espelho
    }

    await pb.collection('central_posts').delete(id, { requestKey: null })
    return true
  } catch (err) {
    console.error('[centralNewsletterService] deleteCentralPost error:', err)
    return false
  }
}

function mapRecordToPost(rec: any): CentralPost {
  const rawAdv =
    typeof rec.advanced_styles === 'object' && rec.advanced_styles !== null
      ? rec.advanced_styles
      : {}

  // Blocos salvos: priorizar rec.content_blocks, depois rawAdv.blocks
  const parsedBlocks =
    Array.isArray(rec.content_blocks) && rec.content_blocks.length > 0
      ? rec.content_blocks
      : Array.isArray(rawAdv.blocks) && rawAdv.blocks.length > 0
        ? rawAdv.blocks
        : undefined

  const styles: CentralPostStyles & { blocks?: CentralBlock[] } = {
    ...DEFAULT_POST_STYLES,
    paragraphStyles: {
      ...DEFAULT_PARAGRAPH_STYLES,
      ...(rawAdv.paragraphStyles || {}),
    },
    blockStyles: rawAdv.blockStyles || {},
    blocks: parsedBlocks,
    ...rawAdv,
    canvasBg: rec.canvas_bg_color || rawAdv.canvasBg || DEFAULT_POST_STYLES.canvasBg,
    postBg: rec.post_bg_color || rawAdv.postBg || DEFAULT_POST_STYLES.postBg,
    borderColor: rec.border_color || rawAdv.borderColor || DEFAULT_POST_STYLES.borderColor,
    margin:
      typeof rec.margin_px === 'number'
        ? rec.margin_px
        : (rawAdv.margin ?? DEFAULT_POST_STYLES.margin),
    marginMode: rec.margin_mode || rawAdv.marginMode || DEFAULT_POST_STYLES.marginMode,
    padding:
      typeof rec.padding_px === 'number'
        ? rec.padding_px
        : (rawAdv.padding ?? DEFAULT_POST_STYLES.padding),
    paddingMode: rec.padding_mode || rawAdv.paddingMode || DEFAULT_POST_STYLES.paddingMode,
    borderRadius:
      typeof rec.border_radius_px === 'number'
        ? rec.border_radius_px
        : (rawAdv.borderRadius ?? DEFAULT_POST_STYLES.borderRadius),
    borderWidth:
      typeof rec.border_width_px === 'number'
        ? rec.border_width_px
        : (rawAdv.borderWidth ?? DEFAULT_POST_STYLES.borderWidth),
  }

  return {
    id: rec.id,
    title: rec.title || 'New post',
    subtitle: rec.subtitle || '',
    slug: rec.slug || '',
    status: rec.status || 'rascunho',
    author: rec.author || '',
    author_name: rec.author_name || rec.author || 'Equipe Editorial',
    cover_image: rec.cover_image || '',
    content_html: rec.content_html || '',
    content_text: rec.content_text || '',
    words_count: rec.words_count || 0,
    preview_text: rec.preview_text || '',
    canvas_bg_color: styles.canvasBg,
    post_bg_color: styles.postBg,
    border_color: styles.borderColor,
    margin_px: styles.margin,
    margin_mode: styles.marginMode,
    padding_px: styles.padding,
    padding_mode: styles.paddingMode,
    border_radius_px: styles.borderRadius,
    border_width_px: styles.borderWidth,
    advanced_styles: styles,
    feed_post_id: rec.feed_post_id || '',
    recipients_count: rec.recipients_count ?? 4,
    open_rate: rec.open_rate ?? 75,
    click_rate: rec.click_rate ?? 100,
    unsubscribe_rate: rec.unsubscribe_rate ?? 0,
    published_at: rec.published_at || rec.created,
    scheduled_at: rec.scheduled_at || '',
    views_count: rec.views_count ?? 0,
    shares_count: rec.shares_count ?? 0,
    ad_clicks_count: rec.ad_clicks_count ?? 0,
    product_clicks_count: rec.product_clicks_count ?? 0,
    read_complete_count: rec.read_complete_count ?? 0,
    created: rec.created,
    updated: rec.updated,
  }
}

function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
}

function countWords(str: string): number {
  if (!str) return 0
  const clean = str.replace(/<[^>]*>?/gm, ' ')
  const words = clean.trim().split(/\s+/)
  return words.filter(Boolean).length
}
