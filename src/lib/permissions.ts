import { getUserPermissions, isMasterAdmin, normalizeUserRole } from '@/lib/roles'
import type { UserRecord } from '@/types/community'

/**
 * Modelo central de acesso em 4 níveis — usado por guards de rota e menus.
 * Níveis: visitante (não logado) < membro (logado, plano básico) < premium < master.
 * Os menus usam estes predicados para OCULTAR itens que o perfil não pode acessar.
 */

export type AccessLevel = 'visitante' | 'membro' | 'premium' | 'master'

export interface AccessPermissions {
  level: AccessLevel
  /** Não logado */
  isVisitor: boolean
  /** Logado em qualquer plano */
  isMember: boolean
  /** Logado com plano premium (ou master, que herda tudo) */
  isPremium: boolean
  /** Admin master */
  isMaster: boolean
  /** Comunidade completa: postar, comentar, grupos, materiais, perfil */
  canUseCommunity: boolean
  /** Conteúdos marcados como premium */
  canViewPremiumContent: boolean
  /** Gestão completa (/gestao), painéis admin, configurações */
  canAccessManagement: boolean
  /** Sala de aula / trilhas / certificados do aluno */
  canAccessClassroom: boolean
}

export function getAccessLevel(user: UserRecord | null | undefined): AccessLevel {
  if (!user) return 'visitante'
  if (isMasterAdmin(user)) return 'master'
  const role = normalizeUserRole(user.role)
  if (role === 'admin_master') return 'master'
  if (role === 'estudante_premium' || role === 'professor') return 'premium'
  return 'membro'
}

/**
 * Helper central: recebe o usuário e devolve o que ele pode ver/fazer.
 */
export function getAccessPermissions(user: UserRecord | null | undefined): AccessPermissions {
  const base = getUserPermissions(user)
  const level = getAccessLevel(user)

  return {
    level,
    isVisitor: level === 'visitante',
    isMember: level !== 'visitante',
    isPremium: level === 'premium' || level === 'master',
    isMaster: level === 'master',
    canUseCommunity: level !== 'visitante',
    canViewPremiumContent: level === 'premium' || level === 'master',
    canAccessManagement: base.canAccessManagement || level === 'master',
    canAccessClassroom: base.canAccessClassroom || level === 'premium' || level === 'master',
  }
}

/** Constrói link de login preservando a rota original para retorno pós-login. */
export function loginRedirect(currentPath: string, currentSearch = ''): string {
  const from = encodeURIComponent(currentPath + currentSearch)
  return `/login?mode=login&from=${from}`
}
