import pb from '@/lib/pocketbase/client'

export type EngagementEventType =
  | 'login'
  | 'lesson_completed'
  | 'lesson_started'
  | 'lesson_progress_25'
  | 'lesson_progress_50'
  | 'lesson_progress_75'
  | 'lesson_watch_time'
  | 'post_created'
  | 'comment_created'
  | 'like_created'
  | 'share_created'
  | 'quiz_completed'
  | 'certificate_issued'
  | 'group_joined'
  | 'event_participated'
  | 'streak_day'

export interface TrackEngagementParams {
  userId?: string
  eventType: EngagementEventType
  entityId?: string
  entityName?: string
  metadata?: Record<string, any>
}

// Cache local em memória por sessão do navegador para garantir idempotência estrita
const sessionDeduplicationSet = new Set<string>()

/**
 * Registra um evento de engajamento na coleção `engagement_events` com garantia
 * de idempotência por sessão (ex.: marcos de 25%, 50%, 75% disparados uma única vez).
 */
export async function trackEngagementEvent(params: TrackEngagementParams): Promise<boolean> {
  const currentUserId = params.userId || pb.authStore.model?.id
  if (!currentUserId) {
    return false
  }

  // Chave de deduplicação por tipo de evento e entidade
  const dedupKey = `${currentUserId}_${params.eventType}_${params.entityId || 'generic'}`

  // Eventos de marcos e início de aula não devem duplicar na mesma sessão
  const isOneTimePerSession =
    params.eventType === 'lesson_started' ||
    params.eventType === 'lesson_progress_25' ||
    params.eventType === 'lesson_progress_50' ||
    params.eventType === 'lesson_progress_75' ||
    params.eventType === 'lesson_completed'

  if (isOneTimePerSession && sessionDeduplicationSet.has(dedupKey)) {
    return false
  }

  try {
    await pb.collection('engagement_events').create({
      user: currentUserId,
      event_type: params.eventType,
      entity_id: params.entityId || '',
      entity_name: params.entityName || '',
      metadata: {
        ...(params.metadata || {}),
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
        timestamp: new Date().toISOString(),
      },
    })

    if (isOneTimePerSession) {
      sessionDeduplicationSet.add(dedupKey)
    }

    return true
  } catch (err) {
    console.warn('[trackEngagementEvent] Falha ao registrar evento de engajamento:', err)
    return false
  }
}

/**
 * Limpa o cache de deduplicação (útil para testes ou logout)
 */
export function clearEngagementDeduplicationCache(): void {
  sessionDeduplicationSet.clear()
}
