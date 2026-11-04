import { pb } from '@/lib/pocketbase/client'

export interface LessonMediaProgress {
  id?: string
  user: string
  lesson_id: string
  media_id: string
  media_type?: 'audio' | 'video'
  current_time: number
  duration: number
  playback_rate?: number
  volume?: number
  completed?: boolean
  updated?: string
}

const LOCAL_STORAGE_PREFIX = 'mudarcurso_media_progress_'

function getLocalKey(userId: string, lessonId: string, mediaId: string): string {
  return `${LOCAL_STORAGE_PREFIX}${userId}_${lessonId}_${mediaId}`
}

/**
 * Carrega a posição salva de uma mídia (PocketBase com fallback para localStorage)
 */
export async function getLessonMediaProgress(
  userId: string,
  lessonId: string,
  mediaId = 'primary',
): Promise<LessonMediaProgress | null> {
  if (!lessonId) return null

  // Tenta localStorage imediatamente como resposta rápida ou fallback
  let localData: LessonMediaProgress | null = null
  try {
    const raw = localStorage.getItem(getLocalKey(userId || 'anon', lessonId, mediaId))
    if (raw) {
      localData = JSON.parse(raw)
    }
  } catch {
    // Ignora erro de parsing
  }

  if (!userId) return localData

  try {
    const record = await pb
      .collection('lesson_media_progress')
      .getFirstListItem<LessonMediaProgress>(
        `user = "${userId}" && lesson_id = "${lessonId}" && media_id = "${mediaId}"`,
      )
    if (record) {
      // Salva no cache local também
      try {
        localStorage.setItem(getLocalKey(userId, lessonId, mediaId), JSON.stringify(record))
      } catch {
        /* intentionally ignored */
      }
      return record
    }
  } catch {
    // Registro não existe ou offline, retorna fallback local
  }

  return localData
}

/**
 * Salva a posição de reprodução, velocidade e volume (com debounce implícito na chamada)
 */
export async function saveLessonMediaProgress(payload: {
  userId: string
  lessonId: string
  mediaId?: string
  mediaType?: 'audio' | 'video'
  currentTime: number
  duration: number
  playbackRate?: number
  volume?: number
  completed?: boolean
}): Promise<void> {
  const {
    userId,
    lessonId,
    mediaId = 'primary',
    mediaType = 'audio',
    currentTime,
    duration,
    playbackRate = 1,
    volume = 1,
    completed = false,
  } = payload

  if (!lessonId) return

  const itemData: LessonMediaProgress = {
    user: userId || 'anon',
    lesson_id: lessonId,
    media_id: mediaId,
    media_type: mediaType,
    current_time: Math.max(0, Math.round(currentTime * 10) / 10),
    duration: Math.max(0, Math.round(duration * 10) / 10),
    playback_rate: playbackRate,
    volume: volume,
    completed,
    updated: new Date().toISOString(),
  }

  // Grava sempre no localStorage para persistência offline imediata
  try {
    localStorage.setItem(getLocalKey(userId || 'anon', lessonId, mediaId), JSON.stringify(itemData))
  } catch {
    /* intentionally ignored */
  }

  if (!userId) return

  try {
    // Procura registro existente
    let existingId: string | null = null
    try {
      const existing = await pb
        .collection('lesson_media_progress')
        .getFirstListItem(
          `user = "${userId}" && lesson_id = "${lessonId}" && media_id = "${mediaId}"`,
          {
            fields: 'id',
          },
        )
      if (existing) existingId = existing.id
    } catch {
      // Não existe ainda
    }

    if (existingId) {
      await pb.collection('lesson_media_progress').update(existingId, {
        current_time: itemData.current_time,
        duration: itemData.duration,
        playback_rate: itemData.playback_rate,
        volume: itemData.volume,
        completed: itemData.completed,
      })
    } else {
      await pb.collection('lesson_media_progress').create({
        user: userId,
        lesson_id: lessonId,
        media_id: mediaId,
        media_type: mediaType,
        current_time: itemData.current_time,
        duration: itemData.duration,
        playback_rate: itemData.playback_rate,
        volume: itemData.volume,
        completed: itemData.completed,
      })
    }
  } catch (err) {
    console.warn('[lessonMediaProgressService] Falha ao persistir no PocketBase:', err)
  }
}
