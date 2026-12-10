import pb from '@/lib/pocketbase/client'
import { ClientResponseError, type RecordModel } from 'pocketbase'
import type {
  BadgeRecord,
  PostRecord,
  RedemptionRecord,
  StudyMaterialRecord,
} from '@/types/community'

export interface PublicProfileUser {
  id: string
  name: string
  avatar: string
  role: string
  xp_total: number
  streak: number
  collectionId: string
}

export interface PublicProfileBadge {
  id: string
  created: string
  name: string
  description: string
  icon: string
}

export interface PublicProfileMaterial {
  id: string
  title: string
  track: string
  type: string
  file: string
  external_url: string
}

export interface PublicProfileRedemption {
  id: string
  created: string
  status: string
  reward_name: string
}

export interface PublicProfileCourse {
  id: string
  created: string
  course_id: string
  title: string
  payment_status: 'pendente' | 'paga' | 'cancelada' | string
}

export interface PublicStudentProfileData {
  profile: PublicProfileUser
  badges: PublicProfileBadge[]
  materials: PublicProfileMaterial[]
  redemptions: PublicProfileRedemption[]
  courses?: PublicProfileCourse[]
}

/** Nível derivado do XP — prefere o campo `level` do user; cai para a régua 1 nível / 100 XP. */
export function levelFromXp(xp: number, levelField?: number) {
  if (levelField && levelField > 0) return { level: levelField }
  const level = Math.max(1, Math.floor((xp || 0) / 100) + 1)
  return { level }
}

/**
 * Carrega tudo que o perfil público precisa. Tenta o endpoint de hook dedicado
 * primeiro (funciona sem sessão); se indisponível, cai para o SDK — o que exige
 * que as coleções tenham regra de leitura liberada.
 */
export async function getPublicStudentProfile(userId: string): Promise<PublicStudentProfileData> {
  const safeId = encodeURIComponent(userId)
  try {
    const res = await pb.send<{ success: boolean; data: PublicStudentProfileData }>(
      `/backend/v1/public-profiles/${safeId}`,
      { method: 'GET' },
    )
    if (res?.data?.profile) return res.data
  } catch (hookErr) {
    // 404 do hook = usuário inexistente/desativado — propaga como erro real.
    if (hookErr instanceof ClientResponseError && hookErr.status === 404) throw hookErr
    // outros erros (401/405/route ausente): tenta o fallback SDK abaixo
  }

  const [user, badges, materials, redemptions] = await Promise.all([
    pb
      .collection('users')
      .getOne(userId)
      .catch(() => null),
    pb
      .collection('badges')
      .getFullList({ filter: `user = "${userId}"`, sort: '-created', requestKey: null })
      .catch(() => []),
    pb
      .collection('study_materials')
      .getFullList({ filter: `uploaded_by = "${userId}"`, sort: '-created', requestKey: null })
      .catch(() => []),
    pb
      .collection('redemptions')
      .getFullList({ filter: `user = "${userId}"`, sort: '-created', requestKey: null })
      .catch(() => []),
  ])

  if (!user) throw new ClientResponseError({ status: 404 })

  const u = user as RecordModel
  const profile: PublicProfileUser = {
    id: u.id,
    name: String(u.name || ''),
    avatar: String(u.avatar || ''),
    role: String(u.role || 'estudante'),
    xp_total: Number(u.xp_total ?? 0),
    streak: Number(u.streak ?? 0),
    collectionId: u.collectionId,
  }

  const badgeList: PublicProfileBadge[] = (badges as RecordModel[]).map((b) => ({
    id: b.id,
    created: String(b.created || ''),
    name: String(b.label || b.nome || 'Conquista'),
    description: String(b.description || ''),
    icon: String(b.icon || ''),
  }))

  const materialList: PublicProfileMaterial[] = (materials as RecordModel[]).map((m) => ({
    id: m.id,
    title: String(m.title || ''),
    track: String(m.track || ''),
    type: String(m.type || ''),
    file: String(m.file || ''),
    external_url: String(m.external_url || ''),
  }))

  const redemptionList: PublicProfileRedemption[] = (redemptions as RecordModel[]).map((r) => ({
    id: r.id,
    created: String(r.created || ''),
    status: String(r.status || 'pendente'),
    reward_name: 'Recompensa',
  }))

  return {
    profile,
    badges: badgeList,
    materials: materialList,
    redemptions: redemptionList,
    courses: [],
  }
}

/**
 * Compartilha uma conquista (badge) do usuário logado no feed: cria um post
 * real na coleção `posts`, com o usuário como autor.
 */
export async function shareAchievementToFeed(params: {
  badgeId: string
  badgeName: string
}): Promise<PostRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Faça login para compartilhar sua conquista.')

  // post_type aceita apenas os valores do select live: regular | certificate | duel | playbook —
  // 'achievement' daria 400. Conquista compartilhada vira um post regular publicado.
  const created = await pb.collection<PostRecord>('posts').create({
    author: userId,
    post_type: 'regular',
    status: 'publicado',
    published_at: new Date().toISOString(),
    title: `Nova conquista: ${params.badgeName} 🏆`,
    content: `Acabei de conquistar a badge "${params.badgeName}" na comunidade Mudar Curso! 🎉`,
    keywords: 'conquista,badge,comunidade',
    // Posts existentes no live têm allow_comments=false (default da coleção é
    // false, não true) — então aqui é ENVIADO true explicitamente para o post
    // de conquista aceitar comentários como qualquer post conversável.
    allow_comments: true,
    // TS: PostVisibility aceita 'public' | 'members' | 'premium' — o campo live é
    // texto livre, e 'public' é o valor tipado correspondente a 'publico'.
    visibility: 'public',
  })

  // XP de publicação no feed — mesmo fluxo de createPost (falha silenciosa)
  try {
    const { awardXp } = await import('@/services/xpService')
    await awardXp({
      userId,
      actionType: 'feed_post',
      description: 'Compartilhamento de conquista no Feed',
      referenceId: created.id,
    })
  } catch {
    /* no-op */
  }

  return created
}

/**
 * Calcula o XP ganho nos últimos 7 dias (coleção xp_history, legível por
 * autenticados: user/amount/type/created).
 */
export async function getWeeklyXp(userId: string): Promise<number> {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  try {
    const rows = await pb.collection('xp_history').getFullList({
      filter: `user = "${userId}" && created >= "${since}"`,
      fields: 'amount',
    })
    return rows.reduce((acc, r) => acc + Number((r as { amount?: number }).amount ?? 0), 0)
  } catch {
    return 0
  }
}

/**
 * Compartilha o XP do usuário logado no feed: cria um post real na coleção
 * `posts`, com o usuário como autor, comentários habilitados.
 */
export async function shareXpToFeed(params: {
  level: number
  xpTotal: number
}): Promise<PostRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new Error('Faça login para compartilhar seu XP.')

  const weeklyXp = await getWeeklyXp(userId)
  const level = Math.max(1, Number(params.level) || 1)
  const xpTotal = Math.max(0, Number(params.xpTotal) || 0)

  // Mesmo padrão do shareAchievementToFeed: post_type 'regular', status
  // 'publicado' e allow_comments:true explícito (default da coleção é false).
  const created = await pb.collection<PostRecord>('posts').create({
    author: userId,
    post_type: 'regular',
    status: 'publicado',
    published_at: new Date().toISOString(),
    title: `Subi para o nível ${level} com ${xpTotal.toLocaleString('pt-BR')} XP! 🚀`,
    content: `Minha jornada na comunidade Mudar Curso está a todo vapor: ${xpTotal.toLocaleString('pt-BR')} XP no total${weeklyXp > 0 ? ` (sendo ${weeklyXp.toLocaleString('pt-BR')} XP só nesta semana)` : ''}. Vamos juntos nessa caminhada de estudos! 📚✨`,
    keywords: 'xp,gamificacao,nivel,comunidade',
    allow_comments: true,
    // Mesmo padrão acima: valor tipado PostVisibility ('public') em vez de 'publico'.
    visibility: 'public',
  })

  // XP de publicação no feed — mesmo fluxo de createPost (falha silenciosa)
  try {
    const { awardXp } = await import('@/services/xpService')
    await awardXp({
      userId,
      actionType: 'feed_post',
      description: 'Compartilhamento de XP no Feed',
      referenceId: created.id,
    })
  } catch {
    /* no-op */
  }

  return created
}
