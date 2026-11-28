import pb from '@/lib/pocketbase/client'

export type BannerPosition = 'topo' | 'sidebar' | 'feed'

export interface PortalBanner {
  id: string
  title: string
  image_url: string
  link_url: string
  position: BannerPosition
  active: boolean
  sort: number
  created?: string
  updated?: string
}

const COLLECTION = 'banners'

/** Busca banners ativos por posição, ordenados (sort asc, depois created). */
export async function getActiveBanners(position: BannerPosition): Promise<PortalBanner[]> {
  try {
    const recs = await pb.collection(COLLECTION).getFullList({
      filter: `active = true && position = "${position}"`,
      sort: 'sort,created',
      requestKey: null,
    })
    return recs.map((r) => ({
      id: r.id,
      title: r.get('title') || '',
      image_url: r.get('image_url') || '',
      link_url: r.get('link_url') || '',
      position: (r.get('position') || 'topo') as BannerPosition,
      active: r.get('active') === true,
      sort: Number(r.get('sort') || 0),
      created: r.get('created'),
      updated: r.get('updated'),
    }))
  } catch {
    return []
  }
}

/** Lista TODOS os banners (admin). */
export async function listBanners(): Promise<PortalBanner[]> {
  const recs = await pb.collection(COLLECTION).getFullList({
    sort: 'sort,created',
    requestKey: null,
  })
  return recs.map((r) => ({
    id: r.id,
    title: r.get('title') || '',
    image_url: r.get('image_url') || '',
    link_url: r.get('link_url') || '',
    position: (r.get('position') || 'topo') as BannerPosition,
    active: r.get('active') === true,
    sort: Number(r.get('sort') || 0),
    created: r.get('created'),
    updated: r.get('updated'),
  }))
}

export async function createBanner(
  data: Omit<PortalBanner, 'id' | 'created' | 'updated'>,
): Promise<PortalBanner> {
  const rec = await pb.collection(COLLECTION).create(data)
  return { id: rec.id, ...data }
}

export async function updateBanner(
  id: string,
  data: Partial<Omit<PortalBanner, 'id' | 'created' | 'updated'>>,
): Promise<void> {
  await pb.collection(COLLECTION).update(id, data)
}

export async function deleteBanner(id: string): Promise<void> {
  await pb.collection(COLLECTION).delete(id)
}
