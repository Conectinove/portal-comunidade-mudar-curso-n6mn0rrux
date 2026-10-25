import pb from '@/lib/pocketbase/client'
import { notifyNewEventCreated } from './feedNotificationService'

export type CommunityEventStatus = 'upcoming' | 'ongoing' | 'done' | 'cancelled'

export interface CommunityEventRecord {
  id: string
  title: string
  description?: string
  event_date?: string
  location?: string
  cover_url?: string
  created_by?: string
  attendee_ids?: string[]
  max_attendees?: number
  status?: CommunityEventStatus
  created: string
  updated: string
  expand?: {
    created_by?: {
      id: string
      name?: string
      avatar?: string
      email?: string
    }
  }
}

export interface CreateEventInput {
  title: string
  description?: string
  event_date?: string
  location?: string
  cover_url?: string
  max_attendees?: number
  status?: CommunityEventStatus
}

export async function listCommunityEvents(): Promise<CommunityEventRecord[]> {
  try {
    const list = await pb.collection<CommunityEventRecord>('community_events').getFullList({
      sort: 'event_date,-created',
      expand: 'created_by',
      requestKey: null,
    })
    return list.map((item) => ({
      ...item,
      attendee_ids: Array.isArray(item.attendee_ids) ? item.attendee_ids : [],
    }))
  } catch (err) {
    console.warn('[communityEventsService] Erro ao listar eventos:', err)
    return []
  }
}

export async function createCommunityEvent(input: CreateEventInput): Promise<CommunityEventRecord> {
  const currentUserId = pb.authStore?.record?.id
  const payload = {
    ...input,
    created_by: currentUserId,
    attendee_ids: currentUserId ? [currentUserId] : [],
    status: input.status || 'upcoming',
  }

  const created = await pb.collection<CommunityEventRecord>('community_events').create(payload, {
    expand: 'created_by',
    requestKey: null,
  })

  // Disparar notificação para a comunidade
  void notifyNewEventCreated({
    eventTitle: created.title,
    eventDate: created.event_date,
    creatorId: currentUserId,
  })

  return created
}

export async function updateCommunityEvent(
  id: string,
  input: Partial<CreateEventInput>,
): Promise<CommunityEventRecord> {
  return pb.collection<CommunityEventRecord>('community_events').update(id, input, {
    expand: 'created_by',
    requestKey: null,
  })
}

export async function deleteCommunityEvent(id: string): Promise<boolean> {
  return pb.collection('community_events').delete(id, { requestKey: null })
}

/**
 * Alterna presença no evento (adiciona ou remove userId de attendee_ids)
 */
export async function toggleEventAttendance(
  eventId: string,
  userId?: string,
): Promise<{ attending: boolean; attendee_ids: string[] }> {
  const targetUser = userId || pb.authStore?.record?.id
  if (!targetUser) throw new Error('Usuário não autenticado.')

  const event = await pb.collection<CommunityEventRecord>('community_events').getOne(eventId, {
    requestKey: null,
  })

  const currentAttendees: string[] = Array.isArray(event.attendee_ids) ? event.attendee_ids : []
  const isAttending = currentAttendees.includes(targetUser)

  let updatedAttendees: string[]
  if (isAttending) {
    updatedAttendees = currentAttendees.filter((id) => id !== targetUser)
  } else {
    if (event.max_attendees && currentAttendees.length >= event.max_attendees) {
      throw new Error('Este evento já atingiu a lotação máxima de participantes.')
    }
    updatedAttendees = [...currentAttendees, targetUser]
  }

  const updated = await pb
    .collection<CommunityEventRecord>('community_events')
    .update(eventId, { attendee_ids: updatedAttendees }, { requestKey: null })

  const finalAttendees = Array.isArray(updated.attendee_ids) ? updated.attendee_ids : []
  return {
    attending: !isAttending,
    attendee_ids: finalAttendees,
  }
}
