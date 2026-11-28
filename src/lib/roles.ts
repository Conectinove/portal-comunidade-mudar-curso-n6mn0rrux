import type { UserRecord, UserRole } from '@/types/community'

export type { UserRecord, UserRole }

export interface RoleConfig {
  key: UserRole
  label: string
  shortLabel: string
  icon: string
  description: string
  colorBadgeClass: string
  borderBadgeClass: string
  glowClass: string
  canAccessClassroom: boolean
  canEarnXpAndRewards: boolean
  canAccessPremiumLessons: boolean
  canUseUnlimitedAi: boolean
  canCreateContent: boolean // MagicAuthor, Editor Avançado, Gerador Turbo, Nova Aula
  canManageClasses: boolean // Turmas, Grade, Presença
  canAccessCommercial: boolean // Gestão de Leads, Vagas, Origens
  canAccessManagement: boolean // Painéis de Gestão (todos ou comercial)
  canStandardizeCatalog: boolean // Padronizar Catálogo
  canManageUsersAndRoles: boolean // Troca de papéis e admin completo
}

/**
 * Edição Avançada de Posts/Boletins da Central: liberada para TODOS os perfis
 * autenticados (aluno, premium, professor, vendedor e admin_master). Visitante
 * continua sem acesso. Professor/admin não perdem nada — o gate anterior
 * (canCreateContent) continua valendo para as demais ferramentas de criação.
 */
export function canUseAdvancedPostEditor(user: UserRecord | null | undefined): boolean {
  if (!user) return false
  return normalizeUserRole(user.role) !== 'visitante'
}

export const USER_ROLES: Record<UserRole, RoleConfig> = {
  visitante: {
    key: 'visitante',
    label: 'Visitante',
    shortLabel: 'Visitante',
    icon: '👀',
    description:
      'Navegação por conteúdo público e feed em modo leitura, sem progresso de XP ou Sala de Aula.',
    colorBadgeClass: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300',
    borderBadgeClass: 'border-slate-200 dark:border-slate-800',
    glowClass: 'from-slate-500/10 to-slate-500/20',
    canAccessClassroom: false,
    canEarnXpAndRewards: false,
    canAccessPremiumLessons: false,
    canUseUnlimitedAi: false,
    canCreateContent: false,
    canManageClasses: false,
    canAccessCommercial: false,
    canAccessManagement: false,
    canStandardizeCatalog: false,
    canManageUsersAndRoles: false,
  },
  estudante: {
    key: 'estudante',
    label: 'Estudante',
    shortLabel: 'Estudante',
    icon: '🎒',
    description:
      'Acesso completo à Sala de Aula, progresso, missões, XP, recompensas, enquetes e candidaturas a carreiras.',
    colorBadgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300',
    borderBadgeClass: 'border-emerald-200 dark:border-emerald-800',
    glowClass: 'from-emerald-500/15 to-emerald-500/25',
    canAccessClassroom: true,
    canEarnXpAndRewards: true,
    canAccessPremiumLessons: false,
    canUseUnlimitedAi: false,
    canCreateContent: false,
    canManageClasses: false,
    canAccessCommercial: false,
    canAccessManagement: false,
    canStandardizeCatalog: false,
    canManageUsersAndRoles: false,
  },
  estudante_premium: {
    key: 'estudante_premium',
    label: 'Estudante Premium',
    shortLabel: 'Premium',
    icon: '🎓',
    description:
      'Tudo do Estudante + conteúdos/blocos premium nos módulos, IA avançada ilimitada (MagicVideo, MagicCast, Labs) e prioridade.',
    colorBadgeClass:
      'bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-200 text-amber-900 dark:from-amber-950/50 dark:to-yellow-900/40 dark:text-amber-200',
    borderBadgeClass: 'border-amber-300 dark:border-amber-700',
    glowClass: 'from-amber-500/20 to-yellow-500/30',
    canAccessClassroom: true,
    canEarnXpAndRewards: true,
    canAccessPremiumLessons: true,
    canUseUnlimitedAi: true,
    canCreateContent: false,
    canManageClasses: false,
    canAccessCommercial: false,
    canAccessManagement: false,
    canStandardizeCatalog: false,
    canManageUsersAndRoles: false,
  },
  professor: {
    key: 'professor',
    label: 'Professor',
    shortLabel: 'Professor',
    icon: '👨‍🏫',
    description:
      'Tudo do Estudante + ferramentas de criação/edição: MagicAuthor, Gerador Turbo IA, Editor Avançado e gestão de turmas.',
    colorBadgeClass: 'bg-purple-100 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300',
    borderBadgeClass: 'border-purple-200 dark:border-purple-800',
    glowClass: 'from-purple-500/20 to-indigo-500/30',
    canAccessClassroom: true,
    canEarnXpAndRewards: true,
    canAccessPremiumLessons: true,
    canUseUnlimitedAi: true,
    canCreateContent: true,
    canManageClasses: true,
    canAccessCommercial: false,
    canAccessManagement: true, // Acessa painel pedagógico/turmas da Gestão
    canStandardizeCatalog: false,
    canManageUsersAndRoles: false,
  },
  vendedor: {
    key: 'vendedor',
    label: 'Vendedor',
    shortLabel: 'Vendedor',
    icon: '💼',
    description:
      'Painel comercial executivo: Gestão de Vagas/Carreiras, Cadastros por Origem, leads de checkout e acompanhamento de matrículas.',
    colorBadgeClass: 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300',
    borderBadgeClass: 'border-blue-200 dark:border-blue-800',
    glowClass: 'from-blue-500/20 to-cyan-500/30',
    canAccessClassroom: false,
    canEarnXpAndRewards: false,
    canAccessPremiumLessons: false,
    canUseUnlimitedAi: false,
    canCreateContent: false,
    canManageClasses: false,
    canAccessCommercial: true,
    canAccessManagement: true, // Acessa aba comercial da Gestão
    canStandardizeCatalog: false,
    canManageUsersAndRoles: false,
  },
  admin_master: {
    key: 'admin_master',
    label: 'Admin Master',
    shortLabel: 'Admin Master',
    icon: '👑',
    description:
      'Acesso irrestrito a todas as áreas, painéis executivos, padronização de catálogo, gestão de usuários e atribuição de perfis.',
    colorBadgeClass: 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs',
    borderBadgeClass: 'border-violet-500/50',
    glowClass: 'from-violet-600/30 to-pink-600/30',
    canAccessClassroom: true,
    canEarnXpAndRewards: true,
    canAccessPremiumLessons: true,
    canUseUnlimitedAi: true,
    canCreateContent: true,
    canManageClasses: true,
    canAccessCommercial: true,
    canAccessManagement: true,
    canStandardizeCatalog: true,
    canManageUsersAndRoles: true,
  },
}

export const ROLE_LIST: RoleConfig[] = [
  USER_ROLES.visitante,
  USER_ROLES.estudante,
  USER_ROLES.estudante_premium,
  USER_ROLES.professor,
  USER_ROLES.vendedor,
  USER_ROLES.admin_master,
]

/**
 * Normaliza o papel do usuário (suporta papéis legados 'admin' e 'member')
 */
export function normalizeUserRole(rawRole?: string | null): UserRole {
  if (!rawRole) return 'visitante'
  if (rawRole === 'admin' || rawRole === 'admin_master') return 'admin_master'
  if (rawRole === 'member') return 'estudante'
  if (rawRole in USER_ROLES) return rawRole as UserRole
  return 'estudante'
}

/**
 * Retorna as permissões consolidadas do usuário atual
 */
/**
 * Helper para verificar se um usuário possui privilégios de Admin Master
 */
export function isMasterAdmin(user: UserRecord | null | undefined): boolean {
  if (!user) return false
  if (user.email === 'ronaldoconectinove@gmail.com') return true
  return normalizeUserRole(user.role) === 'admin_master'
}

/**
 * Regra central para acesso a recursos de Edição Avançada do Portal.
 * A ENTRADA fica visível para os perfis administrativos que acessam /gestao
 * (admin_master e vendedor). Aluno, aluno premium, visitante e professor comum
 * continuam sem acesso. Seções internas exclusivas de master são filtradas
 * dentro do próprio modal (EdicaoAvancadaPortalModal).
 */
export function canAccessAdvancedEdition(user: UserRecord | null | undefined): boolean {
  if (!user) return false
  if (isMasterAdmin(user)) return true
  return normalizeUserRole(user.role) === 'vendedor'
}

export function getUserPermissions(user: UserRecord | null | undefined) {
  if (!user) {
    return {
      role: 'visitante' as UserRole,
      config: USER_ROLES.visitante,
      isAdminMaster: false,
      isProfessor: false,
      isVendedor: false,
      isPremium: false,
      isStudent: false,
      isGuest: true,
      canAccessClassroom: false,
      canEarnXpAndRewards: false,
      canAccessPremiumLessons: false,
      canUseUnlimitedAi: false,
      canCreateContent: false,
      canManageClasses: false,
      canAccessCommercial: false,
      canAccessManagement: false,
      canStandardizeCatalog: false,
      canManageUsersAndRoles: false,
    }
  }

  // Se email for o master oficial, garante admin_master sempre
  const isHardcodedMaster = user.email === 'ronaldoconectinove@gmail.com'
  const role: UserRole = isHardcodedMaster ? 'admin_master' : normalizeUserRole(user.role)
  const config = USER_ROLES[role]

  const isAdminMaster = isMasterAdmin(user)
  const isProfessor = role === 'professor' || isAdminMaster
  const isVendedor = role === 'vendedor' || isAdminMaster
  const isPremium = role === 'estudante_premium' || isAdminMaster
  const isStudent =
    role === 'estudante' || role === 'estudante_premium' || isAdminMaster || isProfessor

  return {
    role,
    config,
    isAdminMaster,
    isProfessor,
    isVendedor,
    isPremium,
    isStudent,
    isGuest: role === 'visitante',
    canAccessClassroom: config.canAccessClassroom || isAdminMaster,
    canEarnXpAndRewards: config.canEarnXpAndRewards || isAdminMaster,
    canAccessPremiumLessons: config.canAccessPremiumLessons || isAdminMaster,
    canUseUnlimitedAi: config.canUseUnlimitedAi || isAdminMaster,
    canCreateContent: config.canCreateContent || isAdminMaster,
    canManageClasses: config.canManageClasses || isAdminMaster,
    canAccessCommercial: config.canAccessCommercial || isAdminMaster,
    canAccessManagement: config.canAccessManagement || isAdminMaster,
    canStandardizeCatalog: config.canStandardizeCatalog || isAdminMaster,
    canManageUsersAndRoles: config.canManageUsersAndRoles || isAdminMaster,
  }
}
