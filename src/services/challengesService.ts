import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'
import { awardXp } from './xpService'

export type ChallengeType = 'quiz' | 'streak' | 'presenca' | 'digitacao' | 'feed' | 'geral'

export interface ChallengeRecord extends RecordModel {
  title: string
  description?: string
  type: ChallengeType
  target_value: number
  xp_reward: number
  start_date?: string
  end_date?: string
  active?: boolean
  badge_label?: string
  unit_label?: string
}

export interface ChallengeParticipationRecord extends RecordModel {
  challenge: string
  user: string
  progress: number
  completed: boolean
  completed_at?: string
  reward_claimed?: boolean
  expand?: {
    challenge?: ChallengeRecord
    user?: {
      id: string
      name: string
      email?: string
      avatar?: string
    }
  }
}

export interface ChallengeWithUserStatus extends ChallengeRecord {
  userParticipation?: ChallengeParticipationRecord
  calculatedProgress: number
  isCompleted: boolean
  progressPercent: number
  isEnrolled: boolean
}

// Desafios padrão de fallback (caso o banco ainda não tenha registros)
export const SEED_CHALLENGES: Array<
  Omit<ChallengeRecord, 'id' | 'created' | 'updated' | 'collectionId' | 'collectionName'>
> = [
  {
    title: 'Mestre do Teclado: 5 Sessões',
    description: 'Complete 5 treinos no Typing Lab com foco em precisão e ritmo.',
    type: 'digitacao',
    target_value: 5,
    xp_reward: 100,
    unit_label: 'sessões',
    badge_label: 'Agilidade Teclado',
    active: true,
  },
  {
    title: 'Constância de Ouro: 7 Dias de Ofensiva',
    description: 'Mantenha sua ofensiva ativa de estudos por pelo menos 7 dias consecutivos.',
    type: 'streak',
    target_value: 7,
    xp_reward: 150,
    unit_label: 'dias',
    badge_label: 'Foco Diário',
    active: true,
  },
  {
    title: 'Gabarito da Semana: 3 Simulados',
    description: 'Realize 3 simulados de qualquer disciplina e teste seus conhecimentos.',
    type: 'quiz',
    target_value: 3,
    xp_reward: 120,
    unit_label: 'simulados',
    badge_label: 'Simulado Pro',
    active: true,
  },
  {
    title: 'Presença 100%: 4 Aulas Assistidas',
    description: 'Registre presença confirmada em pelo menos 4 aulas da sua grade.',
    type: 'presenca',
    target_value: 4,
    xp_reward: 100,
    unit_label: 'presenças',
    badge_label: 'Aluno Exemplar',
    active: true,
  },
  {
    title: 'Voz na Comunidade: 3 Interações no Feed',
    description: 'Publique dúvidas, comentários construtivos ou compartilhe conquistas no feed.',
    type: 'feed',
    target_value: 3,
    xp_reward: 60,
    unit_label: 'interações',
    badge_label: 'Engajado',
    active: true,
  },
]

/**
 * Garante que existam desafios no banco; se vazio, cria os padrão.
 */
export async function ensureDefaultChallenges(): Promise<void> {
  try {
    const list = await pb.collection<ChallengeRecord>('challenges').getList(1, 1, {
      filter: 'active = true',
    })
    if (list.totalItems === 0) {
      const now = new Date()
      const startStr = now.toISOString().slice(0, 10)
      const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      const endStr = endMonth.toISOString().slice(0, 10)

      for (const item of SEED_CHALLENGES) {
        await pb
          .collection('challenges')
          .create({
            ...item,
            start_date: startStr,
            end_date: endStr,
          })
          .catch(() => null)
      }
    }
  } catch (err) {
    console.warn('[challengesService] Aviso ao checar desafios padrão:', err)
  }
}

/**
 * Lista desafios ativos com enriquecimento do progresso do usuário logado
 */
export async function listActiveChallenges(userId?: string): Promise<ChallengeWithUserStatus[]> {
  const currentUserId = userId || pb.authStore.record?.id
  await ensureDefaultChallenges()

  try {
    const challenges = await pb.collection<ChallengeRecord>('challenges').getFullList({
      filter: 'active = true',
      sort: '-created',
    })

    let participations: ChallengeParticipationRecord[] = []
    if (currentUserId) {
      participations = await pb
        .collection<ChallengeParticipationRecord>('challenge_participations')
        .getFullList({
          filter: `user = "${currentUserId}"`,
        })
        .catch(() => [])
    }

    // Calcula métricas reais do usuário para alimentar os desafios de forma automática
    const userMetrics = currentUserId ? await fetchUserMetricsForChallenges(currentUserId) : null

    return challenges.map((ch) => {
      const part = participations.find((p) => p.challenge === ch.id)
      let calcProgress = part ? part.progress : 0

      // Se o usuário participa ou se calculamos automaticamente
      if (userMetrics) {
        let metricVal = 0
        switch (ch.type) {
          case 'digitacao': {
            const unitLower = (ch.unit_label || '').toLowerCase()
            const titleLower = ch.title.toLowerCase()
            if (
              titleLower.includes('maratona de precis') ||
              unitLower.includes('≥95%') ||
              unitLower.includes('>=95%')
            ) {
              metricVal = userMetrics.typingGte95Count
            } else if (titleLower.includes('foco') || unitLower.includes('minuto')) {
              metricVal = userMetrics.typingMinutesToday
            } else if (titleLower.includes('consistência') || unitLower.includes('dias seguidos')) {
              metricVal = userMetrics.streakDays
            } else if (titleLower.includes('sprint') || unitLower.includes('dias praticados')) {
              metricVal = userMetrics.typingDaysCount
            } else {
              metricVal = userMetrics.typingSessionsCount
            }
            break
          }
          case 'streak':
            metricVal = userMetrics.streakDays
            break
          case 'quiz':
            metricVal = userMetrics.quizzesCount
            break
          case 'presenca':
            metricVal = userMetrics.attendancesCount
            break
          case 'feed':
            metricVal = userMetrics.feedCount
            break
          default:
            metricVal = part ? part.progress : 0
        }
        calcProgress = Math.max(calcProgress, metricVal)
      }

      const isCompleted = calcProgress >= ch.target_value
      const progressPercent = Math.min(100, Math.round((calcProgress / ch.target_value) * 100))

      return {
        ...ch,
        userParticipation: part,
        calculatedProgress: calcProgress,
        isCompleted,
        progressPercent,
        isEnrolled: Boolean(part),
      }
    })
  } catch (err) {
    console.warn('[challengesService] Erro ao listar desafios:', err)
    return []
  }
}

/**
 * Coleta métricas de atividades reais do aluno (Typing, streak, presenças, simulados, feed)
 */
async function fetchUserMetricsForChallenges(userId: string) {
  try {
    const [userRes, typingRes, attRes, quizRes, postsRes, commentsRes, typingAllRes] =
      await Promise.allSettled([
        pb.collection('users').getOne(userId, { fields: 'streak' }),
        pb.collection('typing_sessions').getList(1, 1, { filter: `user = "${userId}"` }),
        pb.collection('attendance_records').getList(1, 1, {
          filter: `user = "${userId}" && (status = "present" || status = "late")`,
        }),
        pb.collection('quiz_attempts').getList(1, 1, { filter: `user = "${userId}"` }),
        pb.collection('posts').getList(1, 1, { filter: `author = "${userId}"` }),
        pb.collection('post_comments').getList(1, 1, { filter: `author = "${userId}"` }),
        pb.collection('typing_sessions').getFullList({
          filter: `user = "${userId}"`,
          fields: 'id,accuracy,duration_seconds,created',
        }),
      ])

    const streakDays =
      userRes.status === 'fulfilled' ? Number((userRes.value as any)?.streak || 0) : 0
    const typingSessionsCount = typingRes.status === 'fulfilled' ? typingRes.value.totalItems : 0
    const attendancesCount = attRes.status === 'fulfilled' ? attRes.value.totalItems : 0
    const quizzesCount = quizRes.status === 'fulfilled' ? quizRes.value.totalItems : 0
    const postsCount = postsRes.status === 'fulfilled' ? postsRes.value.totalItems : 0
    const commentsCount = commentsRes.status === 'fulfilled' ? commentsRes.value.totalItems : 0

    // Métricas avançadas de digitação para desafios específicos
    let typingGte95Count = 0
    let typingMinutesToday = 0
    const typingDaysSet = new Set<string>()
    const todayPrefix = new Date().toISOString().slice(0, 10)

    if (typingAllRes.status === 'fulfilled' && Array.isArray(typingAllRes.value)) {
      typingAllRes.value.forEach((s: any) => {
        if (Number(s.accuracy || 0) >= 95) typingGte95Count++
        const dateStr = (s.created || '').slice(0, 10)
        if (dateStr) typingDaysSet.add(dateStr)
        if (dateStr === todayPrefix) {
          typingMinutesToday += Number(s.duration_seconds || 0)
        }
      })
    }
    typingMinutesToday = Math.round(typingMinutesToday / 60)

    return {
      streakDays,
      typingSessionsCount,
      typingGte95Count,
      typingMinutesToday,
      typingDaysCount: typingDaysSet.size,
      attendancesCount,
      quizzesCount,
      feedCount: postsCount + commentsCount,
    }
  } catch {
    return {
      streakDays: 0,
      typingSessionsCount: 0,
      attendancesCount: 0,
      quizzesCount: 0,
      feedCount: 0,
    }
  }
}

/**
 * Inscreve o usuário em um desafio
 */
/**
 * Avalia desafios de digitação ativos contra uma sessão recém-concluída
 */
export async function evaluateTypingChallenges(sessionData: {
  userId: string
  wpm: number
  accuracy: number
  durationSeconds: number
}): Promise<{ completedCount: number; newXpEarned: number; completedTitles: string[] }> {
  const { userId, wpm, accuracy, durationSeconds } = sessionData
  if (!userId) return { completedCount: 0, newXpEarned: 0, completedTitles: [] }

  let completedCount = 0
  let newXpEarned = 0
  const completedTitles: string[] = []

  try {
    // 1. Desafios ativos do tipo 'digitacao'
    const challenges = await pb.collection<ChallengeRecord>('challenges').getFullList({
      filter: 'active = true && type = "digitacao"',
      requestKey: null,
    })

    if (challenges.length === 0) return { completedCount: 0, newXpEarned: 0, completedTitles: [] }

    // 2. Coletar histórico de sessões do usuário para avaliar metas cumulativas e temporais
    let totalSessionsCount = 1
    let sessionsGte95Count = accuracy >= 95 ? 1 : 0
    let minutesToday = Math.round(durationSeconds / 60)
    let distinctDaysSet = new Set<string>()
    let consecutiveDaysCount = 1

    try {
      const userSessions = await pb.collection('typing_sessions').getFullList({
        filter: `user = "${userId}"`,
        sort: '-created',
        fields: 'id,wpm,accuracy,duration_seconds,created',
        requestKey: null,
      })

      if (userSessions.length > 0) {
        totalSessionsCount = Math.max(totalSessionsCount, userSessions.length)

        // Contagem de sessões com >= 95% de precisão
        const historicalGte95 = userSessions.filter(
          (s: any) => Number(s.accuracy || 0) >= 95,
        ).length
        sessionsGte95Count = Math.max(sessionsGte95Count, historicalGte95)

        // Minutos acumulados hoje (UTC / data local do navegador)
        const todayPrefix = new Date().toISOString().slice(0, 10)
        let totalSecondsToday = 0
        userSessions.forEach((s: any) => {
          const sDate = (s.created || '').slice(0, 10)
          if (sDate) distinctDaysSet.add(sDate)
          if (sDate === todayPrefix) {
            totalSecondsToday += Number(s.duration_seconds || 0)
          }
        })
        distinctDaysSet.add(todayPrefix)
        minutesToday = Math.max(minutesToday, Math.round(totalSecondsToday / 60))

        // Dias consecutivos praticando (streak de digitação)
        const sortedDatesDesc = Array.from(distinctDaysSet).sort().reverse()
        if (sortedDatesDesc.length > 0) {
          let streak = 0
          let checkDate = new Date()
          for (let i = 0; i < sortedDatesDesc.length; i++) {
            const expectedStr = checkDate.toISOString().slice(0, 10)
            if (sortedDatesDesc.includes(expectedStr)) {
              streak++
              checkDate.setDate(checkDate.getDate() - 1)
            } else if (i === 0) {
              // Se hoje ainda não salvou ou caiu ontem
              checkDate.setDate(checkDate.getDate() - 1)
              const yesterdayStr = checkDate.toISOString().slice(0, 10)
              if (sortedDatesDesc.includes(yesterdayStr)) {
                streak++
                checkDate.setDate(checkDate.getDate() - 1)
              } else {
                break
              }
            } else {
              break
            }
          }
          consecutiveDaysCount = Math.max(1, streak)
        }
      }
    } catch {
      /* ignore */
    }

    // Também consideramos streak geral da conta se disponível
    try {
      const userRec = await pb
        .collection('users')
        .getOne(userId, { fields: 'streak', requestKey: null })
      const uStreak = Number((userRec as any)?.streak || 0)
      if (uStreak > consecutiveDaysCount) {
        consecutiveDaysCount = uStreak
      }
    } catch {
      /* ignore */
    }

    const totalDistinctDaysCount = Math.max(1, distinctDaysSet.size)

    for (const ch of challenges) {
      let isCompletedNow = false
      let calculatedProgress = 0

      const unit = (ch.unit_label || '').toLowerCase()
      const titleLower = ch.title.toLowerCase()

      // 1) Zero Erros (100% de precisão e sessão relevante)
      if (titleLower.includes('zero erro') || titleLower.includes('100%')) {
        calculatedProgress =
          accuracy >= 100 && (durationSeconds >= 20 || sessionData.wpm >= 15)
            ? 100
            : Math.min(ch.target_value, Math.round(accuracy))
        if (accuracy >= 100 && (durationSeconds >= 20 || sessionData.wpm >= 15)) {
          isCompletedNow = true
        }
      }
      // 2) Foguete 80+ WPM
      else if (
        titleLower.includes('foguete') ||
        (titleLower.includes('80+') && unit.includes('wpm'))
      ) {
        calculatedProgress = Math.min(ch.target_value, Math.round(wpm))
        if (wpm >= ch.target_value && accuracy >= 90) {
          isCompletedNow = true
        }
      }
      // 3) Velocista 45+ WPM
      else if (titleLower.includes('velocista') || unit.includes('wpm')) {
        calculatedProgress = Math.min(ch.target_value, Math.round(wpm))
        if (wpm >= ch.target_value && accuracy >= 90) {
          isCompletedNow = true
        }
      }
      // 4) Maratona de Precisão (sessões com >= 95% de precisão)
      else if (
        titleLower.includes('maratona de precis') ||
        unit.includes('≥95%') ||
        unit.includes('>=95%')
      ) {
        calculatedProgress = Math.min(ch.target_value, sessionsGte95Count)
        if (sessionsGte95Count >= ch.target_value) {
          isCompletedNow = true
        }
      }
      // 5) Maratona de Foco (minutos acumulados em um dia)
      else if (titleLower.includes('foco') || unit.includes('minuto')) {
        calculatedProgress = Math.min(ch.target_value, minutesToday)
        if (minutesToday >= ch.target_value) {
          isCompletedNow = true
        }
      }
      // 6) Consistência de Aço (dias seguidos praticando)
      else if (
        titleLower.includes('consistência') ||
        titleLower.includes('dias seguidos') ||
        unit.includes('dias seguidos')
      ) {
        calculatedProgress = Math.min(ch.target_value, consecutiveDaysCount)
        if (consecutiveDaysCount >= ch.target_value) {
          isCompletedNow = true
        }
      }
      // 7) Sprint 30 dias / dias praticados
      else if (titleLower.includes('sprint') || unit.includes('dias praticados')) {
        calculatedProgress = Math.min(ch.target_value, totalDistinctDaysCount)
        if (totalDistinctDaysCount >= ch.target_value) {
          isCompletedNow = true
        }
      }
      // 8) Maratonista 25 Treinos / Maratona do Teclado 10 Treinos / Sessões acumuladas
      else if (
        titleLower.includes('maratona') ||
        titleLower.includes('maratonista') ||
        unit.includes('treino') ||
        unit.includes('sess')
      ) {
        calculatedProgress = Math.min(ch.target_value, totalSessionsCount)
        if (totalSessionsCount >= ch.target_value) {
          isCompletedNow = true
        }
      }
      // 9) Mira Impecável (98% precisão em uma sessão)
      else if (titleLower.includes('mira') || unit.includes('precis') || unit.includes('%')) {
        calculatedProgress = Math.min(ch.target_value, Math.round(accuracy))
        if (accuracy >= ch.target_value && (durationSeconds >= 25 || durationSeconds === 0)) {
          isCompletedNow = true
        }
      } else {
        calculatedProgress = Math.min(ch.target_value, Math.round(wpm))
        if (wpm >= ch.target_value) isCompletedNow = true
      }

      // Buscar participação existente
      const part = await pb
        .collection<ChallengeParticipationRecord>('challenge_participations')
        .getFirstListItem(`challenge = "${ch.id}" && user = "${userId}"`)
        .catch(() => null)

      const xpAmount = ch.xp_reward || 100

      if (part) {
        if (!part.completed && isCompletedNow) {
          // Concluir e creditar XP atomicamente (apenas 1 vez por aluno)
          await pb.collection('challenge_participations').update(part.id, {
            completed: true,
            completed_at: new Date().toISOString(),
            progress: Math.max(part.progress, ch.target_value),
            reward_claimed: true,
          })

          try {
            await awardXp({
              userId,
              amount: xpAmount,
              actionType: 'challenge_reward',
              description: `Desafio Concluído: ${ch.title} (+${xpAmount} XP)`,
              referenceId: ch.id,
            })
          } catch (xpErr) {
            console.warn('[challengesService] Erro ao creditar XP de desafio:', xpErr)
          }

          completedCount++
          newXpEarned += xpAmount
          completedTitles.push(ch.title)
        } else if (!part.completed && calculatedProgress > part.progress) {
          await pb.collection('challenge_participations').update(part.id, {
            progress: calculatedProgress,
          })
        }
      } else {
        // Criar participação inicial
        const newPart = await pb.collection('challenge_participations').create({
          challenge: ch.id,
          user: userId,
          progress: calculatedProgress,
          completed: isCompletedNow,
          completed_at: isCompletedNow ? new Date().toISOString() : undefined,
          reward_claimed: isCompletedNow,
        })

        if (isCompletedNow) {
          try {
            await awardXp({
              userId,
              amount: xpAmount,
              actionType: 'challenge_reward',
              description: `Desafio Concluído: ${ch.title} (+${xpAmount} XP)`,
              referenceId: ch.id,
            })
          } catch (xpErr) {
            console.warn('[challengesService] Erro ao creditar XP de desafio novo:', xpErr)
          }

          completedCount++
          newXpEarned += xpAmount
          completedTitles.push(ch.title)
        }
      }
    }
  } catch (err) {
    console.warn('[challengesService] Erro ao avaliar desafios de digitação:', err)
  }

  return { completedCount, newXpEarned, completedTitles }
}

export async function joinChallenge(challengeId: string): Promise<boolean> {
  const userId = pb.authStore.record?.id
  if (!userId) return false

  try {
    const existing = await pb
      .collection('challenge_participations')
      .getFirstListItem(`challenge = "${challengeId}" && user = "${userId}"`)
      .catch(() => null)

    if (existing) return true

    await pb.collection('challenge_participations').create({
      challenge: challengeId,
      user: userId,
      progress: 0,
      completed: false,
      reward_claimed: false,
    })
    return true
  } catch (err) {
    console.error('[challengesService] Erro ao entrar no desafio:', err)
    return false
  }
}

/**
 * Resgata o prêmio de um desafio concluído (credita XP atômico via xpService)
 */
export async function claimChallengeReward(challengeId: string): Promise<{
  success: boolean
  xpAwarded: number
  message: string
}> {
  const userId = pb.authStore.record?.id
  if (!userId) {
    return { success: false, xpAwarded: 0, message: 'Usuário não autenticado' }
  }

  try {
    const challenge = await pb.collection<ChallengeRecord>('challenges').getOne(challengeId)
    const part = await pb
      .collection<ChallengeParticipationRecord>('challenge_participations')
      .getFirstListItem(`challenge = "${challengeId}" && user = "${userId}"`)
      .catch(() => null)

    if (part && part.reward_claimed) {
      return { success: false, xpAwarded: 0, message: 'Recompensa deste desafio já foi resgatada!' }
    }

    const xpToGive = challenge.xp_reward || 50

    // Marca participação como concluída e resgatada
    if (part) {
      await pb.collection('challenge_participations').update(part.id, {
        completed: true,
        completed_at: new Date().toISOString(),
        reward_claimed: true,
        progress: Math.max(part.progress, challenge.target_value),
      })
    } else {
      await pb.collection('challenge_participations').create({
        challenge: challengeId,
        user: userId,
        progress: challenge.target_value,
        completed: true,
        completed_at: new Date().toISOString(),
        reward_claimed: true,
      })
    }

    // Credita XP no serviço central
    await awardXp({
      userId,
      amount: xpToGive,
      actionType: 'challenge_reward',
      description: `Desafio concluído: ${challenge.title} (+${xpToGive} XP)`,
      referenceId: challengeId,
    })

    return {
      success: true,
      xpAwarded: xpToGive,
      message: `Parabéns! Você resgatou +${xpToGive} XP pelo desafio concluído! 🎉`,
    }
  } catch (err: any) {
    console.error('[challengesService] Erro ao resgatar recompensa:', err)
    return { success: false, xpAwarded: 0, message: 'Erro ao resgatar recompensa do desafio' }
  }
}

/* ========================================================================= */
/* MÉTODOS PARA ADMIN MASTER EM /gestao                                     */
/* ========================================================================= */

/**
 * Lista todos os desafios (ativos e inativos) para o painel Admin Master
 */
export async function listAllChallengesAdmin(): Promise<ChallengeRecord[]> {
  await ensureDefaultChallenges()
  try {
    return await pb.collection<ChallengeRecord>('challenges').getFullList({
      sort: '-created',
    })
  } catch (err) {
    console.error('[challengesService] Erro ao listar desafios para admin:', err)
    return []
  }
}

/**
 * Cria um novo desafio
 */
export async function createChallenge(data: Partial<ChallengeRecord>): Promise<ChallengeRecord> {
  return await pb.collection<ChallengeRecord>('challenges').create(data)
}

/**
 * Atualiza um desafio existente
 */
export async function updateChallenge(
  id: string,
  data: Partial<ChallengeRecord>,
): Promise<ChallengeRecord> {
  return await pb.collection<ChallengeRecord>('challenges').update(id, data)
}

/**
 * Alterna status ativo/inativo de um desafio
 */
export async function toggleChallengeActive(id: string, active: boolean): Promise<ChallengeRecord> {
  return await pb.collection<ChallengeRecord>('challenges').update(id, { active })
}

/**
 * Exclui um desafio
 */
export async function deleteChallenge(id: string): Promise<boolean> {
  return await pb.collection('challenges').delete(id)
}

/**
 * Lista participantes e progresso de um desafio específico
 */
export async function listChallengeParticipants(
  challengeId: string,
): Promise<ChallengeParticipationRecord[]> {
  try {
    return await pb
      .collection<ChallengeParticipationRecord>('challenge_participations')
      .getFullList({
        filter: `challenge = "${challengeId}"`,
        expand: 'user',
        sort: '-completed,-progress,-updated',
      })
  } catch (err) {
    console.warn('[challengesService] Aviso ao listar participantes:', err)
    return []
  }
}
