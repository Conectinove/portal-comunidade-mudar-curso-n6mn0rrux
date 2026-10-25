import pb from '@/lib/pocketbase/client'

export interface WebinarItem {
  id: string
  title: string
  description?: string
  event_date: string
  duration_minutes?: number
  speaker?: string
  cover_url?: string
  live_url?: string
  platform: 'zoom' | 'youtube' | 'google_meet' | 'outro'
  registration_ids?: string[]
  max_participants?: number
  status: 'scheduled' | 'live' | 'finished' | 'cancelled'
  created_by?: string
  created: string
  updated: string
  expand?: {
    created_by?: {
      id: string
      name?: string
      avatar?: string
    }
  }
}

export async function fetchWebinars(): Promise<WebinarItem[]> {
  try {
    const list = await pb.collection('community_webinars').getFullList<WebinarItem>({
      sort: '-event_date',
      expand: 'created_by',
    })
    return list
  } catch (err) {
    console.warn('[webinarsService] Erro ao buscar webinars:', err)
    return []
  }
}

export async function createWebinar(data: Partial<WebinarItem>): Promise<WebinarItem> {
  const payload = {
    ...data,
    registration_ids: data.registration_ids || [],
  }
  return await pb.collection('community_webinars').create<WebinarItem>(payload)
}

export async function updateWebinar(id: string, data: Partial<WebinarItem>): Promise<WebinarItem> {
  return await pb.collection('community_webinars').update<WebinarItem>(id, data)
}

export async function deleteWebinar(id: string): Promise<boolean> {
  return await pb.collection('community_webinars').delete(id)
}

export async function toggleWebinarRegistration(
  webinarId: string,
  userId: string,
): Promise<{ registered: boolean; count: number }> {
  const webinar = await pb.collection('community_webinars').getOne<WebinarItem>(webinarId)
  const current = Array.isArray(webinar.registration_ids) ? [...webinar.registration_ids] : []
  const idx = current.indexOf(userId)

  let registered = false
  if (idx >= 0) {
    current.splice(idx, 1)
    registered = false
  } else {
    current.push(userId)
    registered = true
  }

  await pb.collection('community_webinars').update(webinarId, {
    registration_ids: current,
  })

  return { registered, count: current.length }
}
