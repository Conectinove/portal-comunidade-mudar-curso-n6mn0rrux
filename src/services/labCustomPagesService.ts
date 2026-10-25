// src/services/labCustomPagesService.ts
import pb from '@/lib/pocketbase/client'

export interface LabCustomPageRecord {
  id: string
  title: string
  slug: string
  seo_description?: string
  content_html?: string
  hero_badge?: string
  published: boolean
  order?: number
  created?: string
  updated?: string
}

export async function listLabCustomPages(onlyPublished = false): Promise<LabCustomPageRecord[]> {
  try {
    const filter = onlyPublished ? 'published = true' : ''
    const list = await pb.collection('lab_custom_pages').getFullList<LabCustomPageRecord>({
      filter,
      sort: 'order,created',
      requestKey: null,
    })
    return list
  } catch (err) {
    console.warn('[labCustomPagesService] Falha ao listar páginas customizadas:', err)
    return []
  }
}

export async function getLabCustomPageBySlug(slug: string): Promise<LabCustomPageRecord | null> {
  const clean = slug.trim().toLowerCase().replace(/^\/+/, '')
  try {
    const record = await pb
      .collection('lab_custom_pages')
      .getFirstListItem<LabCustomPageRecord>(`slug = "${clean}"`, { requestKey: null })
    return record
  } catch (err) {
    return null
  }
}

export async function saveLabCustomPage(
  data: Partial<LabCustomPageRecord> & { title: string; slug: string },
): Promise<LabCustomPageRecord> {
  const cleanSlug = data.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
  const payload = {
    title: data.title.trim(),
    slug: cleanSlug,
    seo_description: data.seo_description || '',
    content_html: data.content_html || '',
    hero_badge: data.hero_badge || 'CtLabs',
    published: data.published !== false,
    order: Number(data.order) || 1,
  }

  if (data.id) {
    return await pb.collection('lab_custom_pages').update<LabCustomPageRecord>(data.id, payload)
  }
  return await pb.collection('lab_custom_pages').create<LabCustomPageRecord>(payload)
}

export async function deleteLabCustomPage(id: string): Promise<boolean> {
  try {
    await pb.collection('lab_custom_pages').delete(id)
    return true
  } catch (err) {
    console.error('[labCustomPagesService] Erro ao deletar página:', err)
    return false
  }
}
