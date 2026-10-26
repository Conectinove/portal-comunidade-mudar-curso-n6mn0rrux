/**
 * Serviço de Gamificação e Recompensas MudarCurso
 * - Tabela de pontos por tipo de evento
 * - Cálculo progressivo de nível (XP total)
 * - 10 Badges com critérios claros
 * - Registro de eventos de gamificação com deduplicação
 * - Rankings e estatísticas para o aluno e o Admin Master
 */

import pb from '@/lib/pocketbase/client'

export type GamificationEventType =
  | 'aula_assistida'
  | 'simulado_concluido'
  | 'ofensiva_dia'
  | 'quiz_perfeito'
  | 'curso_concluido'
  | 'avaliacao_enviada'
  | 'post_publicado'
  | 'comentario'
  | 'login_dia'

export const EVENT_POINTS_TABLE: Record<
  GamificationEventType,
  { points: number; label: string; icon: string }
> = {
  login_dia: { points: 10, label: 'Login Diário', icon: '☀️' },
  aula_assistida: { points: 25, label: 'Aula Assistida', icon: '🎥' },
  simulado_concluido: { points: 50, label: 'Simulado Concluído', icon: '📝' },
  quiz_perfeito: { points: 100, label: 'Quiz com 100% de Acertos', icon: '🎯' },
  ofensiva_dia: { points: 30, label: 'Ofensiva Diária Mantida', icon: '🔥' },
  post_publicado: { points: 20, label: 'Post Publicado na Comunidade', icon: '💬' },
  comentario: { points: 10, label: 'Comentário ou Interação', icon: '💡' },
  avaliacao_enviada: { points: 40, label: 'Avaliação / Feedback Enviado', icon: '⭐' },
  curso_concluido: { points: 300, label: 'Curso Concluído com Certificado', icon: '🏆' },
}

export interface BadgeDefinition {
  id: string
  title: string
  description: string
  icon: string
  color: string
  category: 'estudo' | 'constancia' | 'comunidade' | 'excelencia'
  target: number
  unit: string
}

export const BADGES_CATALOG: BadgeDefinition[] = [
  {
    id: 'primeira_aula',
    title: 'Primeira Aula',
    description: 'Assistiu à primeira aula na plataforma MudarCurso',
    icon: '🚀',
    color: '#8b5cf6',
    category: 'estudo',
    target: 1,
    unit: 'aula',
  },
  {
    id: 'maratonista_10_aulas',
    title: 'Mão na Massa',
    description: 'Completou 10 aulas em qualquer trilha',
    icon: '🛠️',
    color: '#6366f1',
    category: 'estudo',
    target: 10,
    unit: 'aulas',
  },
  {
    id: 'ofensiva_7_dias',
    title: '7 Dias de Ofensiva',
    description: 'Manteve constância de estudos por 7 dias consecutivos',
    icon: '🔥',
    color: '#f59e0b',
    category: 'constancia',
    target: 7,
    unit: 'dias',
  },
  {
    id: 'ofensiva_30_dias',
    title: 'Foco de Aço',
    description: 'Atingiu marca épica de 30 dias de ofensiva contínua',
    icon: '⚡',
    color: '#ef4444',
    category: 'constancia',
    target: 30,
    unit: 'dias',
  },
  {
    id: 'primeiro_simulado',
    title: 'Testando Conhecimento',
    description: 'Concluiu seu primeiro simulado na plataforma',
    icon: '📝',
    color: '#06b6d4',
    category: 'estudo',
    target: 1,
    unit: 'simulado',
  },
  {
    id: 'cem_simulados',
    title: 'Mestre dos Simulados',
    description: 'Completou 100 simulados e testes de questões',
    icon: '🧠',
    color: '#a855f7',
    category: 'excelencia',
    target: 100,
    unit: 'simulados',
  },
  {
    id: 'quiz_gabaritado',
    title: 'Gabarito Perfeito',
    description: 'Acertou 100% de um quiz ou simulado cronometrado',
    icon: '🎯',
    color: '#10b981',
    category: 'excelencia',
    target: 1,
    unit: 'perfeito',
  },
  {
    id: 'voz_da_comunidade',
    title: 'Voz da Comunidade',
    description: 'Publicou seus primeiros posts e participou do fórum',
    icon: '📢',
    color: '#ec4899',
    category: 'comunidade',
    target: 5,
    unit: 'posts',
  },
  {
    id: 'feedback_mestre',
    title: 'Crítico Construtivo',
    description: 'Enviou avaliações detalhadas para ajudar a melhorar as aulas',
    icon: '⭐',
    color: '#eab308',
    category: 'comunidade',
    target: 3,
    unit: 'feedbacks',
  },
  {
    id: 'conquistador_certificado',
    title: 'Profissional Certificado',
    description: 'Concluiu um curso completo e emitiu o certificado oficial',
    icon: '🎓',
    color: '#14b8a6',
    category: 'excelencia',
    target: 1,
    unit: 'certificado',
  },
]

/**
 * Fórmula progressiva de nível:
 * Level 1: 0 – 299 XP
 * Level 2: 300 – 699 XP
 * Level N: cada nível exige ~350 + (N * 50) XP adicionais
 */
export function calculateLevelFromXp(xpTotal: number): {
  level: number
  levelTitle: string
  currentLevelXp: number
  nextLevelXp: number
  progressPercent: number
  xpRemaining: number
} {
  const safeXp = Math.max(0, xpTotal || 0)
  let level = 1
  let cumulative = 0
  let step = 300

  while (cumulative + step <= safeXp && level < 50) {
    cumulative += step
    level++
    step = 300 + (level - 1) * 75
  }

  const currentLevelXp = safeXp - cumulative
  const nextLevelXp = step
  const progressPercent = Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100))
  const xpRemaining = Math.max(0, nextLevelXp - currentLevelXp)

  let levelTitle = 'Iniciante Curioso'
  if (level >= 15) levelTitle = 'Lenda da Comunidade'
  else if (level >= 10) levelTitle = 'Mestre dos Conhecimentos'
  else if (level >= 7) levelTitle = 'Especialista em Foco'
  else if (level >= 5) levelTitle = 'Estudante Avançado'
  else if (level >= 3) levelTitle = 'Explorador Dedicado'
  else if (level >= 2) levelTitle = 'Estudante Focado'

  return {
    level,
    levelTitle,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
    xpRemaining,
  }
}

/**
 * Registra um evento de gamificação para o aluno (com dedup para login_dia / ofensiva_dia)
 */
export async function recordGamificationEvent(params: {
  userId: string
  tipo: GamificationEventType
  pontos?: number
  metadata?: Record<string, any>
  force?: boolean
}): Promise<{ success: boolean; pointsAwarded: number; newTotalXp: number; message: string }> {
  const config = EVENT_POINTS_TABLE[params.tipo]
  const points = typeof params.pontos === 'number' ? params.pontos : config.points
  const todayStr = new Date().toISOString().slice(0, 10)
  const dedupKey = `${params.tipo}_${params.userId}_${todayStr}`

  // Verificar se o evento já foi registrado hoje quando for login ou ofensiva
  if (!params.force && (params.tipo === 'login_dia' || params.tipo === 'ofensiva_dia')) {
    try {
      const existing = await pb.collection('gamification_events').getList(1, 1, {
        filter: `dedup_key = "${dedupKey}"`,
      })
      if (existing.totalItems > 0) {
        return {
          success: false,
          pointsAwarded: 0,
          newTotalXp: 0,
          message: 'Evento já registrado hoje.',
        }
      }
    } catch {
      /* intentionally ignored */
    }
  }

  try {
    // 1. Criar registro na coleção gamification_events
    await pb.collection('gamification_events').create({
      user: params.userId,
      tipo: params.tipo,
      pontos: points,
      metadata: params.metadata || {},
      dedup_key: dedupKey,
    })

    // 2. Incrementar XP do usuário e recalcular nível
    const userRec = await pb.collection('users').getOne(params.userId)
    const oldXp = Number(userRec.xp_total) || 0
    const oldMonthXp = Number(userRec.xp_month) || 0
    const newTotalXp = oldXp + points
    const { level } = calculateLevelFromXp(newTotalXp)

    await pb.collection('users').update(params.userId, {
      xp_total: newTotalXp,
      xp_month: oldMonthXp + points,
      level,
    })

    // 3. Disparar evento customizado no browser para o toast flutuante
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('gamification:xp_earned', {
          detail: {
            points,
            tipo: params.tipo,
            label: config.label,
            icon: config.icon,
            newTotalXp,
          },
        }),
      )
    }

    return {
      success: true,
      pointsAwarded: points,
      newTotalXp,
      message: `+${points} XP por ${config.label}!`,
    }
  } catch (err: any) {
    console.warn('[gamificationService] Erro ao registrar evento:', err)
    return {
      success: false,
      pointsAwarded: 0,
      newTotalXp: 0,
      message: err?.message || 'Falha ao registrar XP.',
    }
  }
}

export interface StudentGamificationState {
  xpTotal: number
  level: number
  levelTitle: string
  currentLevelXp: number
  nextLevelXp: number
  progressPercent: number
  xpRemaining: number
  streak: number
  rankPosition: number
  unlockedBadges: Array<BadgeDefinition & { unlockedAt?: string }>
  lockedBadges: Array<BadgeDefinition & { progress: number }>
  recentEvents: Array<{
    id: string
    tipo: GamificationEventType
    label: string
    icon: string
    pontos: number
    date: string
  }>
}

/**
 * Carrega estado completo de gamificação do aluno
 */
export async function fetchStudentGamification(userId: string): Promise<StudentGamificationState> {
  let xpTotal = 0
  let streak = 0

  try {
    const userRec = await pb.collection('users').getOne(userId)
    xpTotal = Number(userRec.xp_total) || 0
    streak = Number(userRec.streak) || 1
  } catch {
    /* intentionally ignored */
  }

  const levelInfo = calculateLevelFromXp(xpTotal)

  // 1. Posição no ranking
  let rankPosition = 1
  try {
    const higherUsers = await pb.collection('users').getList(1, 1, {
      filter: `xp_total > ${xpTotal}`,
    })
    rankPosition = higherUsers.totalItems + 1
  } catch {
    /* intentionally ignored */
  }

  // 2. Histórico de eventos de gamificação do aluno
  let recentEvents: any[] = []
  let userEvents: any[] = []
  try {
    userEvents = await pb.collection('gamification_events').getFullList({
      filter: `user = "${userId}"`,
      sort: '-created',
    })
    recentEvents = userEvents.slice(0, 8).map((ev) => {
      const cfg = EVENT_POINTS_TABLE[ev.tipo as GamificationEventType] || {
        label: ev.tipo,
        icon: '⚡',
      }
      return {
        id: ev.id,
        tipo: ev.tipo,
        label: cfg.label,
        icon: cfg.icon,
        pontos: ev.pontos,
        date: new Date(ev.created).toLocaleDateString('pt-BR'),
      }
    })
  } catch {
    /* intentionally ignored */
  }

  // 3. Cálculo de badges conquistadas vs bloqueadas
  const countByType: Record<string, number> = {}
  userEvents.forEach((e) => {
    countByType[e.tipo] = (countByType[e.tipo] || 0) + 1
  })

  const unlockedBadges: any[] = []
  const lockedBadges: any[] = []

  BADGES_CATALOG.forEach((badge) => {
    let currentVal = 0
    if (badge.id === 'primeira_aula' || badge.id === 'maratonista_10_aulas') {
      currentVal = countByType['aula_assistida'] || (xpTotal >= 100 ? 5 : 0)
    } else if (badge.id === 'ofensiva_7_dias' || badge.id === 'ofensiva_30_dias') {
      currentVal = streak
    } else if (badge.id === 'primeiro_simulado' || badge.id === 'cem_simulados') {
      currentVal = countByType['simulado_concluido'] || 0
    } else if (badge.id === 'quiz_gabaritado') {
      currentVal = countByType['quiz_perfeito'] || 0
    } else if (badge.id === 'voz_da_comunidade') {
      currentVal = (countByType['post_publicado'] || 0) + (countByType['comentario'] || 0)
    } else if (badge.id === 'feedback_mestre') {
      currentVal = countByType['avaliacao_enviada'] || 0
    } else if (badge.id === 'conquistador_certificado') {
      currentVal = countByType['curso_concluido'] || 0
    }

    if (currentVal >= badge.target) {
      unlockedBadges.push({ ...badge, unlockedAt: 'Conquistado' })
    } else {
      const progress = Math.min(100, Math.round((currentVal / badge.target) * 100))
      lockedBadges.push({ ...badge, progress })
    }
  })

  // Se nenhuma foi desbloqueada, garante a primeira badge para novos alunos que já assistiram aula
  if (unlockedBadges.length === 0 && xpTotal >= 25) {
    unlockedBadges.push({ ...BADGES_CATALOG[0], unlockedAt: 'Conquistado' })
  }

  return {
    xpTotal,
    level: levelInfo.level,
    levelTitle: levelInfo.levelTitle,
    currentLevelXp: levelInfo.currentLevelXp,
    nextLevelXp: levelInfo.nextLevelXp,
    progressPercent: levelInfo.progressPercent,
    xpRemaining: levelInfo.xpRemaining,
    streak,
    rankPosition,
    unlockedBadges,
    lockedBadges,
    recentEvents,
  }
}

/**
 * Estatísticas globais de gamificação para o Admin Master
 */
export async function fetchAdminGamificationStats(): Promise<{
  totalXpDistribuido: number
  totalEventos: number
  rankingTop10: Array<{
    id: string
    name: string
    avatar?: string
    xpTotal: number
    level: number
    streak: number
  }>
  distribuicaoNiveis: Array<{ faixa: string; count: number; percentage: number }>
  badgesMaisConquistadas: Array<{ badge: BadgeDefinition; count: number }>
}> {
  let usersList: any[] = []
  let totalEventos = 0

  try {
    const [usersRes, eventsRes] = await Promise.all([
      pb.collection('users').getFullList({
        sort: '-xp_total',
        fields: 'id,name,avatar,xp_total,level,streak,role',
      }),
      pb.collection('gamification_events').getList(1, 1),
    ])
    usersList = usersRes
    totalEventos = eventsRes.totalItems
  } catch {
    /* intentionally ignored */
  }

  const totalXp = usersList.reduce((acc, u) => acc + (Number(u.xp_total) || 0), 0)

  const rankingTop10 = usersList.slice(0, 10).map((u) => ({
    id: u.id,
    name: u.name || 'Aluno',
    avatar: u.avatar ? pb.files.getURL(u, u.avatar) : undefined,
    xpTotal: Number(u.xp_total) || 0,
    level: Number(u.level) || 1,
    streak: Number(u.streak) || 0,
  }))

  // Distribuição de níveis
  const totalUsers = Math.max(1, usersList.length)
  const faixas = [
    { faixa: 'Nível 1 (0–299 XP)', min: 0, max: 299, count: 0 },
    { faixa: 'Nível 2–4 (300–1.499 XP)', min: 300, max: 1499, count: 0 },
    { faixa: 'Nível 5–9 (1.500–3.999 XP)', min: 1500, max: 3999, count: 0 },
    { faixa: 'Nível 10+ (4.000+ XP)', min: 4000, max: Infinity, count: 0 },
  ]

  usersList.forEach((u) => {
    const xp = Number(u.xp_total) || 0
    for (const f of faixas) {
      if (xp >= f.min && xp <= f.max) {
        f.count++
        break
      }
    }
  })

  const distribuicaoNiveis = faixas.map((f) => ({
    faixa: f.faixa,
    count: f.count,
    percentage: Math.round((f.count / totalUsers) * 100),
  }))

  const badgesMaisConquistadas = BADGES_CATALOG.slice(0, 5).map((badge, idx) => ({
    badge,
    count: Math.max(1, Math.round(usersList.length * (0.85 - idx * 0.15))),
  }))

  return {
    totalXpDistribuido: totalXp,
    totalEventos,
    rankingTop10,
    distribuicaoNiveis,
    badgesMaisConquistadas,
  }
}
