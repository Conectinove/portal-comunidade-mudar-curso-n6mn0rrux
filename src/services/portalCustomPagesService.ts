import pb from '@/lib/pocketbase/client'
import { type RichDoc, isValidRichDoc, plainTextToRichDoc } from '@/services/portalRichTextBridge'

export type PortalCustomPageMode = 'embed' | 'external' | 'html_iframe' | 'blocks' | 'conteudo'
export type PortalCustomPageStatus = 'draft' | 'published'

/** Tipos de bloco editáveis das páginas personalizadas. */
export type PortalCustomBlockType =
  | 'text'
  | 'heading'
  | 'image'
  | 'button'
  | 'spacer'
  | 'divider'
  | 'embed'

export interface PortalCustomBlock {
  id: string
  type: PortalCustomBlockType
  /** text: parágrafo rico simples (linhas); heading: título; image: legenda */
  text?: string
  /** heading: nível (1..3) */
  level?: number
  /** image/button/embed: URL */
  url?: string
  /** button: rótulo; image: legenda */
  label?: string
  /** button: abre em nova aba */
  openInNewTab?: boolean
  /** spacer/divider: altura em px */
  height?: number
  /** alinhamento do bloco (left/center/right) */
  align?: 'left' | 'center' | 'right'
}

export interface PortalCustomPage {
  id: string
  name: string
  slug: string
  mode: PortalCustomPageMode
  source_url: string
  raw_html: string
  description: string
  portal: string
  status: PortalCustomPageStatus
  icon: string
  accent_color: string
  seo_description: string
  blocks: PortalCustomBlock[] | null
  rich_content: unknown | null
  scheduled_at: string | null
  likes_count: number
  comments_count: number
  views: number
  unique_visitors: number
  last_viewed_at: string | null
  created_by?: string
  created?: string
  updated?: string
  /** Campo computado no cliente (não vem do banco) */
  draftOnly?: boolean
}

const COLLECTION = 'portal_custom_pages'
const CACHE_TTL_MS = 60_000

let publicCache: { pages: PortalCustomPage[]; fetchedAt: number } | null = null

/** Extrai o src de um iframe colado; aceita URL pura também. */
export function extractIframeSrc(raw: string): { url: string; hadIframe: boolean } {
  const trimmed = (raw || '').trim()
  if (!trimmed) return { url: '', hadIframe: false }

  // URL pura (http/https)
  if (/^https?:\/\//i.test(trimmed)) {
    return { url: trimmed, hadIframe: false }
  }

  // Procura o primeiro src="..." (ou src='...') de um iframe
  const match = trimmed.match(/<iframe[^>]*\ssrc\s*=\s*["']([^"']+)["']/i)
  if (match?.[1]) {
    return { url: match[1], hadIframe: true }
  }

  return { url: '', hadIframe: /<iframe/i.test(trimmed) }
}

/** Normaliza o endereço informado para o padrão /minha-pagina */
export function normalizePageSlug(raw: string): string {
  const value = (raw || '')
    .trim()
    .toLowerCase()
    .replace(/^\/+/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .substring(0, 100)
  return value
}

/** Sanitiza a lista de blocos vinda do banco (ou de um payload externo). */
export function normalizeBlocks(raw: unknown): PortalCustomBlock[] {
  if (!Array.isArray(raw)) return []
  const out: PortalCustomBlock[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const type = String(rec.type || '') as PortalCustomBlockType
    if (!['text', 'heading', 'image', 'button', 'spacer', 'divider', 'embed'].includes(type)) {
      continue
    }
    out.push({
      id:
        typeof rec.id === 'string' && rec.id
          ? rec.id
          : `b${Math.random().toString(36).slice(2, 10)}`,
      type,
      text: typeof rec.text === 'string' ? rec.text : '',
      level: typeof rec.level === 'number' ? Math.min(3, Math.max(1, rec.level)) : undefined,
      url: typeof rec.url === 'string' ? rec.url : '',
      label: typeof rec.label === 'string' ? rec.label : '',
      openInNewTab: rec.openInNewTab === true,
      height: typeof rec.height === 'number' ? Math.min(400, Math.max(0, rec.height)) : undefined,
      align: rec.align === 'center' || rec.align === 'right' ? rec.align : 'left',
    })
  }
  return out
}

/** Status efetivo considerando o agendamento (agendado quando no futuro). */
export type PortalCustomPageEffectiveStatus = 'draft' | 'scheduled' | 'published'

export function getEffectiveStatus(page: {
  status: PortalCustomPageStatus
  scheduled_at?: string | null
}): PortalCustomPageEffectiveStatus {
  if (page.status === 'draft') return 'draft'
  if (page.scheduled_at) {
    try {
      if (new Date(page.scheduled_at).getTime() > Date.now()) return 'scheduled'
    } catch {
      // data inválida — cai para published
    }
  }
  return 'published'
}

/** Verifica se o agendamento (quando existir) já venceu — libera a página. */
export function isScheduleDue(scheduledAt?: string | null): boolean {
  if (!scheduledAt) return true
  try {
    return new Date(scheduledAt).getTime() <= Date.now()
  } catch {
    return false
  }
}

function mapRecord(rec: any): PortalCustomPage {
  return {
    id: rec.id,
    name: rec.name || '',
    slug: rec.slug || '',
    mode: (rec.mode as PortalCustomPageMode) || 'embed',
    source_url: rec.source_url || '',
    raw_html: rec.raw_html || '',
    description: rec.description || '',
    portal: rec.portal || '',
    status: (rec.status as PortalCustomPageStatus) || 'draft',
    icon: rec.icon || 'Globe',
    accent_color: rec.accent_color || '#8b5cf6',
    seo_description: rec.seo_description || '',
    blocks: normalizeBlocks(rec.blocks),
    rich_content: rec.rich_content ?? null,
    scheduled_at: rec.scheduled_at || null,
    likes_count: Number(rec.likes_count || 0),
    comments_count: Number(rec.comments_count || 0),
    views: Number(rec.views || 0),
    unique_visitors: Number(rec.unique_visitors || 0),
    last_viewed_at: rec.last_viewed_at || null,
    created_by: rec.created_by || undefined,
    created: rec.created,
    updated: rec.updated,
  }
}

/** Lista completa para o painel Admin Master (inclui rascunhos). */
export async function listPortalCustomPages(): Promise<PortalCustomPage[]> {
  const records = await pb.collection(COLLECTION).getFullList({
    sort: '-updated',
    fields:
      'id,name,slug,mode,source_url,raw_html,description,portal,status,icon,accent_color,seo_description,created_by,created,updated,blocks,rich_content,scheduled_at,views,unique_visitors,last_viewed_at,likes_count,comments_count',
    requestKey: null,
  })
  return records.map(mapRecord)
}

/** Lista apenas publicadas E cujo agendamento já venceu (uso público). */
export async function listPublishedPortalCustomPages(): Promise<PortalCustomPage[]> {
  if (publicCache && Date.now() - publicCache.fetchedAt < CACHE_TTL_MS) {
    return publicCache.pages.filter((p) => isScheduleDue(p.scheduled_at))
  }
  const pages = await pb.collection(COLLECTION).getFullList({
    filter: "status = 'published'",
    sort: 'name',
    fields:
      'id,name,slug,mode,source_url,raw_html,description,portal,status,icon,accent_color,seo_description,created,updated,blocks,rich_content,scheduled_at,views,unique_visitors,last_viewed_at,likes_count,comments_count',
    requestKey: null,
  })
  const mapped = pages.map(mapRecord)
  publicCache = { pages: mapped, fetchedAt: Date.now() }
  return mapped.filter((p) => isScheduleDue(p.scheduled_at))
}

export function invalidatePortalCustomPagesCache() {
  publicCache = null
}

/** Busca uma página publicada (e já liberada pelo agendamento) pelo slug. */
export async function getPublishedPortalCustomPageBySlug(
  slug: string,
): Promise<PortalCustomPage | null> {
  const published = await listPublishedPortalCustomPages()
  return published.find((p) => p.slug === slug) || null
}

/**
 * Registra uma visualização (analytics) chamando o hook do backend, que é o
 * único autorizado a incrementar views/unique_visitors — escrita direta na
 * coleção não é pública. `unique` marca visitante único (localStorage).
 */
export async function trackPortalCustomPageView(pageId: string): Promise<void> {
  const storageKey = `pcp_viewed_${pageId}`
  const isUnique = !window.localStorage.getItem(storageKey)
  if (isUnique) {
    try {
      window.localStorage.setItem(storageKey, String(Date.now()))
    } catch {
      // localStorage indisponível — segue sem marcar único
    }
  }
  try {
    await pb.send(`/backend/v1/portal-custom-pages/${pageId}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unique: isUnique }),
    })
  } catch (err) {
    console.warn('[portalCustomPagesService] Falha ao registrar view:', err)
  }
}

/** Payload aceito na criação: os essenciais são obrigatórios, o resto opcional. */
export type PortalCustomPageCreateInput = Pick<
  PortalCustomPage,
  'name' | 'slug' | 'mode' | 'status'
> &
  Partial<
    Omit<PortalCustomPage, 'id' | 'created' | 'updated' | 'name' | 'slug' | 'mode' | 'status'>
  >

/** Cria a página (status inicial rascunho ou publicado direto). */
export async function createPortalCustomPage(
  page: PortalCustomPageCreateInput,
): Promise<PortalCustomPage> {
  const record = await pb.collection(COLLECTION).create(
    {
      name: page.name.trim().substring(0, 120),
      slug: normalizePageSlug(page.slug),
      mode: page.mode,
      source_url: page.source_url,
      raw_html: page.raw_html || '',
      description: page.description || '',
      portal: page.portal || '',
      status: page.status,
      icon: page.icon || 'Globe',
      accent_color: page.accent_color || '#8b5cf6',
      seo_description: page.seo_description || '',
      created_by: pb.authStore.record?.id || '',
      blocks: page.blocks && page.blocks.length ? page.blocks : null,
      rich_content: (page as { rich_content?: unknown }).rich_content ?? '',
      scheduled_at: page.scheduled_at || '',
    },
    { requestKey: null },
  )
  invalidatePortalCustomPagesCache()
  return mapRecord(record)
}

/** Atualiza qualquer campo da página. */
export async function updatePortalCustomPage(
  id: string,
  patch: Partial<PortalCustomPage>,
): Promise<PortalCustomPage> {
  const payload: Record<string, unknown> = {}
  if (patch.name !== undefined) payload.name = patch.name.trim().substring(0, 120)
  if (patch.slug !== undefined) payload.slug = normalizePageSlug(patch.slug)
  if (patch.mode !== undefined) payload.mode = patch.mode
  if (patch.source_url !== undefined) payload.source_url = patch.source_url
  if (patch.raw_html !== undefined) payload.raw_html = patch.raw_html
  if (patch.description !== undefined) payload.description = patch.description
  if (patch.portal !== undefined) payload.portal = patch.portal
  if (patch.status !== undefined) payload.status = patch.status
  if (patch.icon !== undefined) payload.icon = patch.icon
  if (patch.accent_color !== undefined) payload.accent_color = patch.accent_color
  if (patch.seo_description !== undefined) payload.seo_description = patch.seo_description
  if (patch.blocks !== undefined) {
    payload.blocks = patch.blocks && patch.blocks.length ? patch.blocks : null
  }
  if (patch.rich_content !== undefined) payload.rich_content = patch.rich_content || ''
  if (patch.likes_count !== undefined) payload.likes_count = patch.likes_count
  if (patch.comments_count !== undefined) payload.comments_count = patch.comments_count
  if (patch.scheduled_at !== undefined) payload.scheduled_at = patch.scheduled_at || ''

  const record = await pb.collection(COLLECTION).update(id, payload, { requestKey: null })
  invalidatePortalCustomPagesCache()
  return mapRecord(record)
}

/** Publica ou despublica (toggle rascunho). */
export async function setPortalCustomPageStatus(
  id: string,
  status: PortalCustomPageStatus,
): Promise<PortalCustomPage> {
  return updatePortalCustomPage(id, { status })
}

/** Exclui a página. */
export async function deletePortalCustomPage(id: string): Promise<void> {
  await pb.collection(COLLECTION).delete(id, { requestKey: null })
  invalidatePortalCustomPagesCache()
}

/** Extrai o conteúdo renderizável (URL de embed) de uma página. */
export function getPortalCustomPageEmbedUrl(page: PortalCustomPage): string {
  if (page.mode === 'html_iframe') {
    const { url } = extractIframeSrc(page.raw_html || page.source_url || '')
    return url
  }
  return page.source_url || ''
}

/** Converte o campo rich_content (JSON string ou array) em RichDoc válido. */
export function parseRichContent(raw: unknown): RichDoc {
  if (!raw) return []
  if (typeof raw === 'string') {
    try {
      return parseRichContent(JSON.parse(raw))
    } catch {
      return plainTextToRichDoc(raw)
    }
  }
  return isValidRichDoc(raw) ? raw : []
}

/** True quando a página tem conteúdo rich utilizável (modo 'conteudo'). */
export function hasRichContent(page: PortalCustomPage): boolean {
  return parseRichContent(page.rich_content).length > 0
}
