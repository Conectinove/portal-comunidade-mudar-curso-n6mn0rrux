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

export interface PublicStudentProfileData {
  profile: PublicProfileUser
  badges: PublicProfileBadge[]
  materials: PublicProfileMaterial[]
  redemptions: PublicProfileRedemption[]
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

  return { profile, badges: badgeList, materials: materialList, redemptions: redemptionList }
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
    visibility: 'publico',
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
