import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

export interface GamificationXpConfig {
  lesson_complete: number
  typing_session: number
  simulado_base: number
  goal_validated: number
  mission_claim: number
  badge_earned: number
  feed_post: number
  feed_comment: number
  feed_like_received: number
}

export const DEFAULT_XP_CONFIG: GamificationXpConfig = {
  lesson_complete: 20,
  typing_session: 15,
  simulado_base: 25,
  goal_validated: 50,
  mission_claim: 30,
  badge_earned: 40,
  feed_post: 10,
  feed_comment: 5,
  feed_like_received: 2,
}

export type XpActionType =
  | 'lesson_complete'
  | 'typing_session'
  | 'simulado'
  | 'goal_validated'
  | 'mission'
  | 'badge'
  | 'feed_post'
  | 'feed_comment'
  | 'feed_like_received'
  | 'reward_redeem'
  | 'challenge_reward'
  | 'manual_adjustment'
  | 'referral'
  | 'other'

export interface XpHistoryRecord extends RecordModel {
  user: string
  amount: number
  type: XpActionType
  description: string
  reference_id?: string
  performed_by?: string
  balance_before: number
  balance_after: number
}

export interface CreditXpParams {
  userId?: string
  amount?: number
  actionType: XpActionType
  description: string
  referenceId?: string
  performedBy?: string
}

export interface XpCirculationSummary {
  totalCirculation: number
  totalUsersWithXp: number
  avgXpPerUser: number
  topUserXp: number
  recentTransactionsCount: number
}

/**
 * Lê a configuração atual de valores de XP em app_settings (chave 'gamification_xp_config')
 */
export async function getGamificationXpConfig(): Promise<GamificationXpConfig> {
  try {
    const rec = await pb
      .collection('app_settings')
      .getFirstListItem('key = "gamification_xp_config"')
      .catch(() => null)

    if (rec && rec.value_text) {
      const parsed = JSON.parse(rec.value_text)
      return {
        ...DEFAULT_XP_CONFIG,
        ...parsed,
      }
    }
  } catch (err) {
    console.warn('[xpService] Erro ao carregar gamification_xp_config:', err)
  }
  return { ...DEFAULT_XP_CONFIG }
}

/**
 * Salva a nova configuração de XP em app_settings (apenas Admin Master)
 */
export async function saveGamificationXpConfig(config: GamificationXpConfig): Promise<boolean> {
  try {
    const rec = await pb
      .collection('app_settings')
      .getFirstListItem('key = "gamification_xp_config"')
      .catch(() => null)

    const payload = {
      key: 'gamification_xp_config',
      value_bool: true,
      value_text: JSON.stringify(config),
      description: 'Valores de XP creditados por ação do portal (editável no painel Master)',
    }

    if (rec) {
      await pb.collection('app_settings').update(rec.id, payload)
    } else {
      await pb.collection('app_settings').create(payload)
    }
    return true
  } catch (err) {
    console.error('[xpService] Erro ao salvar gamification_xp_config:', err)
    return false
  }
}

/**
 * Serviço central atômico e consistente para creditar (ou debitar) XP de qualquer usuário,
 * atualizando xp_total, xp_month, recalculando nível e gravando registro em xp_history.
 */
export async function awardXp(params: CreditXpParams): Promise<{
  success: boolean
  amount: number
  balanceBefore: number
  balanceAfter: number
  nextLevel: number
}> {
  const targetUserId = params.userId || pb.authStore.record?.id
  if (!targetUserId) {
    return { success: false, amount: 0, balanceBefore: 0, balanceAfter: 0, nextLevel: 1 }
  }

  try {
    // 1. Determina valor de XP: se amount fornecido usa ele, caso contrário consulta config
    let finalAmount = params.amount
    if (finalAmount === undefined || finalAmount === null) {
      const config = await getGamificationXpConfig()
      switch (params.actionType) {
        case 'lesson_complete':
          finalAmount = config.lesson_complete
          break
        case 'typing_session':
          finalAmount = config.typing_session
          break
        case 'simulado':
          finalAmount = config.simulado_base
          break
        case 'goal_validated':
          finalAmount = config.goal_validated
          break
        case 'mission':
          finalAmount = config.mission_claim
          break
        case 'badge':
          finalAmount = config.badge_earned
          break
        case 'feed_post':
          finalAmount = config.feed_post
          break
        case 'feed_comment':
          finalAmount = config.feed_comment
          break
        case 'feed_like_received':
          finalAmount = config.feed_like_received
          break
        default:
          finalAmount = 0
      }
    }

    if (finalAmount === 0 && params.actionType !== 'manual_adjustment') {
      return { success: true, amount: 0, balanceBefore: 0, balanceAfter: 0, nextLevel: 1 }
    }

    // 2. Busca usuário atual
    const user = await pb.collection('users').getOne(targetUserId)
    const currentTotal = Number(user.xp_total || 0)
    const currentMonth = Number(user.xp_month || 0)
    const newTotal = Math.max(0, currentTotal + finalAmount)
    const newMonth = Math.max(0, currentMonth + finalAmount)

    // Nível: a cada 350 XP sobre 1 nível
    const calculatedLevel = Math.max(1, Math.floor(newTotal / 350) + 1)
    const currentLevel = Number(user.level || 1)
    const nextLevel = Math.max(currentLevel, calculatedLevel)

    // 3. Atualiza usuário
    await pb.collection('users').update(targetUserId, {
      xp_total: newTotal,
      xp_month: newMonth,
      level: nextLevel,
    })

    // Dispara notificação de subida de nível caso tenha subido
    if (nextLevel > currentLevel) {
      try {
        const { notifyLevelUp } = await import('@/services/feedNotificationService')
        await notifyLevelUp({
          userId: targetUserId,
          newLevel: nextLevel,
        })
      } catch (lvlErr) {
        console.warn('[xpService] Aviso ao disparar notifyLevelUp:', lvlErr)
      }
    }

    // 4. Registra histórico em xp_history
    try {
      await pb.collection('xp_history').create({
        user: targetUserId,
        amount: finalAmount,
        type: params.actionType,
        description: params.description,
        reference_id: params.referenceId || '',
        performed_by: params.performedBy || pb.authStore.record?.id || '',
        balance_before: currentTotal,
        balance_after: newTotal,
      })
    } catch (hErr) {
      console.warn('[xpService] Aviso ao gravar xp_history:', hErr)
    }

    return {
      success: true,
      amount: finalAmount,
      balanceBefore: currentTotal,
      balanceAfter: newTotal,
      nextLevel,
    }
  } catch (err) {
    console.error('[xpService] Erro ao creditar XP:', err)
    return { success: false, amount: 0, balanceBefore: 0, balanceAfter: 0, nextLevel: 1 }
  }
}

/**
 * Ajuste manual de pontos por um Admin Master com motivo gravado em log/history.
 */
export async function adjustUserXpManually(params: {
  userId: string
  newTotal: number
  reason: string
}): Promise<{ success: boolean; delta: number; balanceAfter: number }> {
  const adminId = pb.authStore.record?.id
  try {
    const user = await pb.collection('users').getOne(params.userId)
    const oldTotal = Number(user.xp_total || 0)
    const oldMonth = Number(user.xp_month || 0)
    const targetTotal = Math.max(0, Math.round(params.newTotal))
    const delta = targetTotal - oldTotal
    const newMonth = Math.max(0, oldMonth + delta)
    const nextLevel = Math.max(1, Math.floor(targetTotal / 350) + 1)

    await pb.collection('users').update(params.userId, {
      xp_total: targetTotal,
      xp_month: newMonth,
      level: nextLevel,
    })

    await pb.collection('xp_history').create({
      user: params.userId,
      amount: delta,
      type: 'manual_adjustment',
      description: `Ajuste manual pelo Admin Master: ${params.reason.trim() || 'Sem motivo informado'}`,
      performed_by: adminId || '',
      balance_before: oldTotal,
      balance_after: targetTotal,
    })

    return { success: true, delta, balanceAfter: targetTotal }
  } catch (err) {
    console.error('[xpService] Erro ao ajustar XP manualmente:', err)
    return { success: false, delta: 0, balanceAfter: 0 }
  }
}

/**
 * Consulta totais em circulação para o Painel Admin Master
 */
export async function getXpCirculationSummary(): Promise<XpCirculationSummary> {
  try {
    const users = await pb.collection('users').getFullList({
      fields: 'id,xp_total,xp_month,disabled',
      filter: 'disabled = false',
    })

    let total = 0
    let withXp = 0
    let max = 0
    for (const u of users as any[]) {
      const xp = Number(u.xp_total || 0)
      total += xp
      if (xp > 0) withXp++
      if (xp > max) max = xp
    }

    const recentHistory = await pb
      .collection('xp_history')
      .getList(1, 1)
      .catch(() => ({ totalItems: 0 }))

    return {
      totalCirculation: total,
      totalUsersWithXp: withXp,
      avgXpPerUser: withXp > 0 ? Math.round(total / withXp) : 0,
      topUserXp: max,
      recentTransactionsCount: recentHistory.totalItems || 0,
    }
  } catch (err) {
    console.error('[xpService] Erro ao obter sumário de circulação:', err)
    return {
      totalCirculation: 0,
      totalUsersWithXp: 0,
      avgXpPerUser: 0,
      topUserXp: 0,
      recentTransactionsCount: 0,
    }
  }
}

/**
 * Lista extrato de transações de XP de um usuário ou global
 */
export async function listXpHistory(params?: {
  userId?: string
  limit?: number
}): Promise<XpHistoryRecord[]> {
  try {
    const filter = params?.userId ? `user = "${params.userId}"` : ''
    const list = await pb
      .collection<XpHistoryRecord>('xp_history')
      .getList(1, params?.limit || 20, {
        filter,
        sort: '-created',
        expand: 'user,performed_by',
      })
    return list.items
  } catch (err) {
    console.warn('[xpService] Aviso ao listar histórico de XP:', err)
    return []
  }
}

export interface GamificationLevelItem {
  id?: string
  level_number: number
  nome: string
  min_xp: number
  cor: string
  icone: string
  descricao?: string
  beneficios?: string
}

export interface GamificationRuleItem {
  id?: string
  action_key: string
  nome: string
  descricao?: string
  xp_points: number
  active: boolean
  cooldown_minutes?: number
  icone?: string
}

export async function fetchGamificationLevels(): Promise<GamificationLevelItem[]> {
  try {
    const records = await pb.collection('gamification_levels').getFullList<GamificationLevelItem>({
      sort: 'min_xp',
    })
    if (records.length > 0) return records
  } catch (err) {
    console.warn('[gamification] Usando níveis estáticos:', err)
  }
  return [
    {
      level_number: 1,
      nome: 'Iniciante Curioso',
      min_xp: 0,
      cor: '#8b5cf6',
      icone: '🌱',
      descricao: 'Primeiros passos na jornada de aprendizado',
    },
    {
      level_number: 2,
      nome: 'Aprendiz Ativo',
      min_xp: 350,
      cor: '#6366f1',
      icone: '📚',
      descricao: 'Consistência nos estudos e participação',
    },
    {
      level_number: 3,
      nome: 'Praticante Dedicado',
      min_xp: 700,
      cor: '#0ea5e9',
      icone: '⚡',
      descricao: 'Domínio das rotinas e aulas concluídas',
    },
    {
      level_number: 4,
      nome: 'Explorador Ávido',
      min_xp: 1200,
      cor: '#10b981',
      icone: '🧭',
      descricao: 'Participação ativa na comunidade e fórum',
    },
    {
      level_number: 5,
      nome: 'Especialista Criativo',
      min_xp: 1800,
      cor: '#f59e0b',
      icone: '🏆',
      descricao: 'Alto desempenho em simulados e projetos',
    },
    {
      level_number: 6,
      nome: 'Mestre da Comunidade',
      min_xp: 2500,
      cor: '#ec4899',
      icone: '👑',
      descricao: 'Liderança e inspiração para outros alunos',
    },
    {
      level_number: 7,
      nome: 'Lenda MudarCurso',
      min_xp: 3500,
      cor: '#ef4444',
      icone: '🌟',
      descricao: 'Nível máximo de maestria e conquistas',
    },
  ]
}

export async function awardUserXpAction(
  userId: string,
  actionKey: XpActionType | string,
  options?: { referenceId?: string; description?: string; pointsOverride?: number },
): Promise<{ success: boolean; amount: number; balanceAfter: number }> {
  const res = await awardXp({
    userId,
    actionType: actionKey as XpActionType,
    amount: options?.pointsOverride,
    referenceId: options?.referenceId,
    description: options?.description || `Ação: ${actionKey}`,
  })
  return {
    success: res.success,
    amount: res.amount,
    balanceAfter: res.balanceAfter,
  }
}

export async function fetchGamificationRules(): Promise<GamificationRuleItem[]> {
  try {
    const records = await pb.collection('gamification_rules').getFullList<GamificationRuleItem>({
      sort: '-xp_points',
    })
    if (records.length > 0) return records
  } catch (err) {
    console.warn('[gamification] Usando regras estáticas:', err)
  }
  return [
    {
      action_key: 'lesson_complete',
      nome: 'Aula Concluída',
      xp_points: 20,
      active: true,
      icone: '🎓',
    },
    {
      action_key: 'simulado_base',
      nome: 'Simulado Feito',
      xp_points: 25,
      active: true,
      icone: '📝',
    },
    {
      action_key: 'forum_post',
      nome: 'Tópico Criado no Fórum',
      xp_points: 15,
      active: true,
      icone: '💬',
    },
    {
      action_key: 'forum_reply',
      nome: 'Resposta no Fórum',
      xp_points: 8,
      active: true,
      icone: '✍️',
    },
    { action_key: 'feed_post', nome: 'Post no Feed', xp_points: 10, active: true, icone: '📢' },
    {
      action_key: 'feed_comment',
      nome: 'Comentário no Feed',
      xp_points: 5,
      active: true,
      icone: '💭',
    },
    {
      action_key: 'event_attendance',
      nome: 'Presença em Webinar/Evento',
      xp_points: 30,
      active: true,
      icone: '🎥',
    },
    {
      action_key: 'typing_session',
      nome: 'Laboratório de Digitação',
      xp_points: 15,
      active: true,
      icone: '⌨️',
    },
    {
      action_key: 'goal_validated',
      nome: 'Meta Mensal Validada',
      xp_points: 50,
      active: true,
      icone: '🎯',
    },
  ]
}

export async function saveGamificationLevel(level: Partial<GamificationLevelItem>) {
  if (level.id) {
    return await pb.collection('gamification_levels').update(level.id, level)
  }
  return await pb.collection('gamification_levels').create(level)
}

export async function deleteGamificationLevel(id: string) {
  return await pb.collection('gamification_levels').delete(id)
}

export async function saveGamificationRule(rule: Partial<GamificationRuleItem>) {
  if (rule.id) {
    return await pb.collection('gamification_rules').update(rule.id, rule)
  }
  return await pb.collection('gamification_rules').create(rule)
}

export async function deleteGamificationRule(id: string) {
  return await pb.collection('gamification_rules').delete(id)
}
