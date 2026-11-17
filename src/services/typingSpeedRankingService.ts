// src/services/typingSpeedRankingService.ts
// Agregação real do Ranking de Velocidade do TypingLab:
// melhor WPM por aluno a partir da coleção typing_sessions (fonte da persistência do lab).
// Sem números inventados: sem dados reais, o card mostra o estado vazio.

import pb from '@/lib/pocketbase/client'
import type { TypingSessionRecord } from './labTypingSessions'

export type SpeedRankingPeriod = '30d' | 'all'

export interface SpeedRankingItem {
  userId: string
  userName: string
  userEmail: string
  bestWpm: number
  avgAccuracy: number
  sessionsCount: number
  rank: number
  isCurrentUser: boolean
}

export interface SpeedRankingData {
  items: SpeedRankingItem[]
  totalSessions: number
  userPosition: number | null
  /** Posição fora do top N exibido (p/ "Você está em Xº") */
  fullCount: number
}

const LOCAL_SESSIONS_KEY = 'mudarcurso_typing_sessions_cache'

function localFallbackSessions(): TypingSessionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY)
    if (raw) return JSON.parse(raw) as TypingSessionRecord[]
  } catch {
    /* ignore */
  }
  return []
}

/**
 * Agrega as sessões de digitação: melhor WPM por usuário, precisão média,
 * contagem de sessões e posição do usuário logado.
 */
export async function getTypingSpeedRanking(
  period: SpeedRankingPeriod = 'all',
  currentUserId?: string,
  limit = 20,
): Promise<SpeedRankingData> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  const sinceIso =
    period === '30d' ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() : null

  let sessions: TypingSessionRecord[] = []
  let loadError = false

  try {
    const filter = sinceIso ? `created >= "${sinceIso}"` : ''
    const records = await pb.collection('typing_sessions').getList<TypingSessionRecord>(1, 500, {
      filter: filter || undefined,
      sort: '-created',
      fields: 'id,user,user_email,user_name,wpm,accuracy,duration_seconds,completed,created',
      requestKey: null,
    })
    sessions = records.items || []
  } catch (err) {
    console.warn('[typingSpeedRanking] Erro ao buscar typing_sessions:', err)
    loadError = true
  }

  // Fallback local (apenas sessões da própria máquina) quando o backend falhou
  if (loadError && sessions.length === 0) {
    sessions = localFallbackSessions().filter((s) => !sinceIso || (s.created || '') >= sinceIso)
  }

  const map = new Map<
    string,
    {
      userId: string
      userName: string
      userEmail: string
      bestWpm: number
      accSum: number
      sessionsCount: number
    }
  >()

  for (const rec of sessions) {
    const rUid = rec.user || rec.user_email || 'anonimo'
    // Usa apenas o WPM consolidado da sessão (não o pico) para o ranking
    const wpm = Math.max(0, Math.round(rec.wpm || 0))
    const existing = map.get(rUid)
    if (!existing) {
      map.set(rUid, {
        userId: rUid,
        userName: rec.user_name || 'Aluno(a)',
        userEmail: rec.user_email || '',
        bestWpm: wpm,
        accSum: rec.accuracy || 0,
        sessionsCount: 1,
      })
    } else {
      existing.bestWpm = Math.max(existing.bestWpm, wpm)
      existing.accSum += rec.accuracy || 0
      existing.sessionsCount += 1
    }
  }

  const sorted = Array.from(map.values()).sort(
    (a, b) => b.bestWpm - a.bestWpm || b.accSum / b.sessionsCount - a.accSum / a.sessionsCount,
  )

  const items: SpeedRankingItem[] = sorted.map((row, idx) => ({
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    bestWpm: row.bestWpm,
    avgAccuracy: Math.round(row.accSum / Math.max(1, row.sessionsCount)),
    sessionsCount: row.sessionsCount,
    rank: idx + 1,
    isCurrentUser: !!uid && (row.userId === uid || row.userEmail === pb.authStore.record?.email),
  }))

  const current = items.find((i) => i.isCurrentUser)

  return {
    items: items.slice(0, limit),
    totalSessions: sessions.length,
    userPosition: current ? current.rank : null,
    fullCount: items.length,
  }
}
