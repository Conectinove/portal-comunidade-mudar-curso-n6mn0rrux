import pb from '@/lib/pocketbase/client'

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
}

export interface CentralPost {
  id: string
  title: string
  subtitle: string
  slug: string
  status: 'rascunho' | 'publicado' | 'agendado'
  author?: string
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
  advanced_styles: CentralPostStyles
  recipients_count?: number
  open_rate?: number
  click_rate?: number
  unsubscribe_rate?: number
  published_at?: string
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
}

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

export async function saveCentralPost(
  postData: Partial<CentralPost> & { id?: string },
): Promise<CentralPost> {
  const styles: CentralPostStyles = {
    ...DEFAULT_POST_STYLES,
    ...(postData.advanced_styles || {}),
    canvasBg:
      postData.canvas_bg_color ||
      postData.advanced_styles?.canvasBg ||
      DEFAULT_POST_STYLES.canvasBg,
    postBg:
      postData.post_bg_color || postData.advanced_styles?.postBg || DEFAULT_POST_STYLES.postBg,
    borderColor:
      postData.border_color ||
      postData.advanced_styles?.borderColor ||
      DEFAULT_POST_STYLES.borderColor,
    margin: postData.margin_px ?? postData.advanced_styles?.margin ?? DEFAULT_POST_STYLES.margin,
    marginMode:
      postData.margin_mode ||
      postData.advanced_styles?.marginMode ||
      DEFAULT_POST_STYLES.marginMode,
    padding:
      postData.padding_px ?? postData.advanced_styles?.padding ?? DEFAULT_POST_STYLES.padding,
    paddingMode:
      postData.padding_mode ||
      postData.advanced_styles?.paddingMode ||
      DEFAULT_POST_STYLES.paddingMode,
    borderRadius:
      postData.border_radius_px ??
      postData.advanced_styles?.borderRadius ??
      DEFAULT_POST_STYLES.borderRadius,
    borderWidth:
      postData.border_width_px ??
      postData.advanced_styles?.borderWidth ??
      DEFAULT_POST_STYLES.borderWidth,
  }

  const payload: Record<string, any> = {
    title: postData.title || 'New post',
    subtitle: postData.subtitle || '',
    slug: postData.slug || slugify(postData.title || 'new-post'),
    status: postData.status || 'rascunho',
    content_html: postData.content_html || '',
    content_text: postData.content_text || '',
    words_count: postData.words_count || countWords(postData.content_text || postData.title || ''),
    preview_text: postData.preview_text || '',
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
    ...(postData.recipients_count !== undefined
      ? { recipients_count: postData.recipients_count }
      : {}),
    ...(postData.open_rate !== undefined ? { open_rate: postData.open_rate } : {}),
    ...(postData.click_rate !== undefined ? { click_rate: postData.click_rate } : {}),
    ...(postData.unsubscribe_rate !== undefined
      ? { unsubscribe_rate: postData.unsubscribe_rate }
      : {}),
  }

  if (postData.id) {
    const record = await pb
      .collection('central_posts')
      .update(postData.id, payload, { requestKey: null })
    return mapRecordToPost(record)
  } else {
    const record = await pb.collection('central_posts').create(payload, { requestKey: null })
    return mapRecordToPost(record)
  }
}

export async function deleteCentralPost(id: string): Promise<boolean> {
  try {
    await pb.collection('central_posts').delete(id, { requestKey: null })
    return true
  } catch (err) {
    console.error('[centralNewsletterService] deleteCentralPost error:', err)
    return false
  }
}

function mapRecordToPost(rec: any): CentralPost {
  const styles: CentralPostStyles = {
    ...DEFAULT_POST_STYLES,
    ...(typeof rec.advanced_styles === 'object' && rec.advanced_styles !== null
      ? rec.advanced_styles
      : {}),
    canvasBg: rec.canvas_bg_color || DEFAULT_POST_STYLES.canvasBg,
    postBg: rec.post_bg_color || DEFAULT_POST_STYLES.postBg,
    borderColor: rec.border_color || DEFAULT_POST_STYLES.borderColor,
    margin: typeof rec.margin_px === 'number' ? rec.margin_px : DEFAULT_POST_STYLES.margin,
    marginMode: rec.margin_mode || DEFAULT_POST_STYLES.marginMode,
    padding: typeof rec.padding_px === 'number' ? rec.padding_px : DEFAULT_POST_STYLES.padding,
    paddingMode: rec.padding_mode || DEFAULT_POST_STYLES.paddingMode,
    borderRadius:
      typeof rec.border_radius_px === 'number'
        ? rec.border_radius_px
        : DEFAULT_POST_STYLES.borderRadius,
    borderWidth:
      typeof rec.border_width_px === 'number'
        ? rec.border_width_px
        : DEFAULT_POST_STYLES.borderWidth,
  }

  return {
    id: rec.id,
    title: rec.title || 'New post',
    subtitle: rec.subtitle || '',
    slug: rec.slug || '',
    status: rec.status || 'rascunho',
    author: rec.author || '',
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
    recipients_count: rec.recipients_count ?? 4,
    open_rate: rec.open_rate ?? 75,
    click_rate: rec.click_rate ?? 100,
    unsubscribe_rate: rec.unsubscribe_rate ?? 0,
    published_at: rec.published_at || rec.created,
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
