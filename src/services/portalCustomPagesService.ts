import pb from '@/lib/pocketbase/client'

export type PortalCustomPageMode = 'embed' | 'external' | 'html_iframe'
export type PortalCustomPageStatus = 'draft' | 'published'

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
      'id,name,slug,mode,source_url,raw_html,description,portal,status,icon,accent_color,seo_description,created_by,created,updated',
    requestKey: null,
  })
  return records.map(mapRecord)
}

/** Lista apenas publicadas (uso em rota pública e no hub). */
export async function listPublishedPortalCustomPages(): Promise<PortalCustomPage[]> {
  if (publicCache && Date.now() - publicCache.fetchedAt < CACHE_TTL_MS) {
    return publicCache.pages
  }
  const pages = await pb.collection(COLLECTION).getFullList({
    filter: "status = 'published'",
    sort: 'name',
    fields:
      'id,name,slug,mode,source_url,raw_html,description,portal,status,icon,accent_color,seo_description,created,updated',
    requestKey: null,
  })
  const mapped = pages.map(mapRecord)
  publicCache = { pages: mapped, fetchedAt: Date.now() }
  return mapped
}

export function invalidatePortalCustomPagesCache() {
  publicCache = null
}

/** Busca uma página publicada pelo slug (rota /:slug). */
export async function getPublishedPortalCustomPageBySlug(
  slug: string,
): Promise<PortalCustomPage | null> {
  const published = await listPublishedPortalCustomPages()
  return published.find((p) => p.slug === slug) || null
}

/** Cria a página (status inicial rascunho ou publicado direto). */
export async function createPortalCustomPage(
  page: Omit<PortalCustomPage, 'id' | 'created' | 'updated'>,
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
