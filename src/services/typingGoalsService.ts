import { pb } from '@/lib/pocketbase/client'

/**
 * Serviço de metas pessoais de WPM do /typing-lab.
 * Coleção (migração 1772622600): user_typing_goals (user único, targetWpm, reachedAt)
 */

export interface UserTypingGoal {
  id: string
  user: string
  targetWpm: number
  reachedAt: string
  updated: string
}

export const WPM_GOAL_PRESETS = [40, 60, 80] as const

/** Alias mantido para os consumidores (TypingLab, DashboardAluno). */
export type TypingGoalData = UserTypingGoal

export interface TypingGoalProgress {
  targetWpm: number
  currentWpm: number
  progressPct: number
  reached: boolean
}

/**
 * Calcula o progresso de uma meta de WPM a partir de um resultado de teste.
 * Idempotente e pura: não grava nada (gravar é papel de markGoalReachedIfNeeded).
 */
export function evaluateTypingGoalProgress(
  goal: TypingGoalData | null | undefined,
  currentWpm: number,
): TypingGoalProgress {
  const targetWpm = goal?.targetWpm ?? 0
  if (!targetWpm || targetWpm <= 0) {
    return { targetWpm: 0, currentWpm, progressPct: 0, reached: false }
  }
  const progressPct = Math.max(0, Math.min(100, Math.round((currentWpm / targetWpm) * 100)))
  return {
    targetWpm,
    currentWpm,
    progressPct,
    reached: currentWpm >= targetWpm || Boolean(goal?.reachedAt),
  }
}

export async function getUserTypingGoal(userId: string): Promise<UserTypingGoal | null> {
  if (!userId) return null
  try {
    const rec = await pb.collection('user_typing_goals').getFirstListItem(`user="${userId}"`)
    return rec as unknown as UserTypingGoal
  } catch {
    return null
  }
}

export async function saveUserTypingGoal(userId: string, targetWpm: number): Promise<void> {
  const existing = await getUserTypingGoal(userId)
  if (existing) {
    const patch: Record<string, unknown> = { targetWpm }
    if (existing.reachedAt && targetWpm > existing.targetWpm) {
      patch.reachedAt = '' // subiu a meta: reseta a comemoração
    }
    await pb.collection('user_typing_goals').update(existing.id, patch)
  } else {
    await pb.collection('user_typing_goals').create({ user: userId, targetWpm })
  }
}

/** Marca a meta como atingida (uma única vez por meta atual). Idempotente. */
export async function markGoalReachedIfNeeded(userId: string, wpm: number): Promise<boolean> {
  const goal = await getUserTypingGoal(userId)
  if (!goal || !goal.targetWpm) return false
  if (goal.reachedAt) return false
  if (wpm < goal.targetWpm) return false
  await pb.collection('user_typing_goals').update(goal.id, { reachedAt: new Date().toISOString() })
  return true
}
