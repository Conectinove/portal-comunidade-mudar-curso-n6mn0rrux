import { useState, useMemo } from 'react'
import {
  Users,
  Search,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  RefreshCw,
  UserCheck,
  CheckCircle2,
  Lock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Surface } from '@/components/community/CommunityUI'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { AccessDenied } from '@/components/common/AccessDenied'
import { RoleBadge } from '@/components/common/RoleBadge'
import { useAuth } from '@/contexts/AuthContext'
import {
  getUserPermissions,
  normalizeUserRole,
  ROLE_LIST,
  USER_ROLES,
  type UserRole,
} from '@/lib/roles'
import { updateUserRoleAndStatus } from '@/services/community'
import { cancelPremiumSubscription } from '@/services/premiumPayments'
import { ImportarUsuariosModal } from '@/components/admin/ImportarUsuariosModal'
import { UserPlus } from 'lucide-react'
import type { UserRecord } from '@/types/community'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface RoleManagementPanelProps {
  users: UserRecord[]
  onUsersUpdated?: () => void | Promise<void>
  className?: string
}

export function RoleManagementPanel({
  users,
  onUsersUpdated,
  className,
}: RoleManagementPanelProps) {
  const { user: currentUser, refreshUser } = useAuth()
  const perms = getUserPermissions(currentUser)

  const [search, setSearch] = useState('')
  const [selectedRoleFilter, setSelectedRoleFilter] = useState<'all' | UserRole>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'disabled'>('all')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  // Modal de importação avançada de usuários (CSV/XLSX)
  const [importModalOpen, setImportModalOpen] = useState(false)

  // Confirmação de cancelamento da assinatura Premium (Asaas) de um usuário premium
  const [cancelSubDialog, setCancelSubDialog] = useState<{
    open: boolean
    user: UserRecord | null
  }>({
    open: false,
    user: null,
  })
  const [cancellingSub, setCancellingSub] = useState(false)

  // Confirmação para auto-rebaixamento de Admin Master
  const [selfDemoteDialog, setSelfDemoteDialog] = useState<{
    open: boolean
    targetRole: UserRole
  }>({
    open: false,
    targetRole: 'estudante',
  })

  // Contadores por perfil
  const countsByRole = useMemo(() => {
    const counts: Record<UserRole, number> = {
      visitante: 0,
      estudante: 0,
      estudante_premium: 0,
      professor: 0,
      vendedor: 0,
      admin_master: 0,
    }
    users.forEach((u) => {
      const r = normalizeUserRole(u.role)
      counts[r] = (counts[r] || 0) + 1
    })
    return counts
  }, [users])

  // Filtragem dos usuários
  const filteredUsers = useMemo(() => {
    const term = search.toLowerCase().trim()
    return users.filter((u) => {
      const normalized = normalizeUserRole(u.role)
      const matchesRole = selectedRoleFilter === 'all' || normalized === selectedRoleFilter
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && !u.disabled) ||
        (statusFilter === 'disabled' && Boolean(u.disabled))
      const matchesSearch =
        !term ||
        (u.name || '').toLowerCase().includes(term) ||
        (u.email || '').toLowerCase().includes(term) ||
        (u.phone || '').includes(term)

      return matchesRole && matchesStatus && matchesSearch
    })
  }, [users, search, selectedRoleFilter, statusFilter])

  // RoleManagementPanel é visível e funcional SOMENTE para admin_master
  if (!perms.isAdminMaster) {
    return (
      <AccessDenied
        title="Gerenciamento de Perfis Restrito"
        description="Esta área é restrita aos administradores master da plataforma. Apenas usuários com perfil Admin Master podem alterar os papéis e permissões."
        requiredRole="admin_master"
        allowedRoles={['admin_master']}
        backUrl="/gestao"
        backLabel="Voltar para a Gestão"
      />
    )
  }

  // Executa troca de papel no banco
  const executeRoleChange = async (targetUser: UserRecord, nextRole: UserRole) => {
    // Regra de segurança: auto-rebaixamento
    if (targetUser.id === currentUser?.id && nextRole !== 'admin_master') {
      setSelfDemoteDialog({ open: true, targetRole: nextRole })
      return
    }

    await applyRoleChange(targetUser.id, nextRole, targetUser.name)
  }

  const applyRoleChange = async (userId: string, nextRole: UserRole, userName: string) => {
    setUpdatingId(userId)
    try {
      await updateUserRoleAndStatus(userId, { role: nextRole })
      const cfg = USER_ROLES[nextRole]
      toast.success(`Papel de ${userName} alterado para ${cfg.icon} ${cfg.label}!`)
      if (userId === currentUser?.id) {
        await refreshUser()
      }
      if (onUsersUpdated) {
        await onUsersUpdated()
      }
    } catch (err) {
      console.error('Erro ao atualizar papel do usuário:', err)
      toast.error('Não foi possível alterar o papel. Verifique suas permissões.')
    } finally {
      setUpdatingId(null)
    }
  }

  // Cancela a assinatura Premium do usuário (Asaas) via hook asaas_premium_cancel.js
  const handleCancelSubscription = async (targetUser: UserRecord) => {
    setCancellingSub(true)
    try {
      const res = await cancelPremiumSubscription({ user_id: targetUser.id })
      if (res.success) {
        toast.success(
          `Assinatura de ${targetUser.name} cancelada. O usuário perdeu o acesso premium.`,
        )
        setCancelSubDialog({ open: false, user: null })
        if (onUsersUpdated) {
          await onUsersUpdated()
        }
      } else {
        toast.error(res.message || 'Não foi possível cancelar a assinatura.')
      }
    } catch (err) {
      console.error('Erro ao cancelar assinatura premium:', err)
      toast.error('Não foi possível cancelar a assinatura. Tente novamente.')
    } finally {
      setCancellingSub(false)
    }
  }

  // Alternar status ativo/desativado
  const handleToggleDisabled = async (targetUser: UserRecord) => {
    if (targetUser.id === currentUser?.id) {
      toast.error('Você não pode desativar sua própria conta de administrador.')
      return
    }
    const nextDisabled = !targetUser.disabled
    setUpdatingId(targetUser.id)
    try {
      await updateUserRoleAndStatus(targetUser.id, { disabled: nextDisabled })
      toast.success(
        nextDisabled
          ? `Conta de ${targetUser.name} desativada.`
          : `Conta de ${targetUser.name} reativada com sucesso!`,
      )
      if (onUsersUpdated) {
        await onUsersUpdated()
      }
    } catch (err) {
      console.error('Erro ao alterar status:', err)
      toast.error('Não foi possível alterar o status da conta.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Cabeçalho do Painel */}
      <Surface className="p-6 relative overflow-hidden bg-gradient-to-r from-violet-50/70 via-purple-50/40 to-pink-50/50 dark:from-violet-950/20 dark:via-purple-950/10 dark:to-pink-950/10 border border-violet-100 dark:border-violet-900/40">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white flex items-center justify-center shadow-md">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-foreground">
                  Gestão de Perfis & Permissões de Usuários
                </h2>
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-800 dark:bg-violet-900/60 dark:text-violet-200">
                  Exclusivo Admin Master
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Controle centralizado dos 6 papéis da comunidade. Alterações persistem imediatamente
                e refletem nos acessos em tempo real.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {perms.isAdminMaster && (
              <Button
                size="sm"
                onClick={() => setImportModalOpen(true)}
                className="rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Importar usuários
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => onUsersUpdated && void onUsersUpdated()}
              className="rounded-full text-xs font-bold gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Atualizar lista
            </Button>
            <RoleBadge user={currentUser} size="md" />
          </div>
        </div>
      </Surface>

      {perms.isAdminMaster && (
        <ImportarUsuariosModal
          open={importModalOpen}
          onOpenChange={setImportModalOpen}
          onImported={() => onUsersUpdated && void onUsersUpdated()}
        />
      )}

      {/* Cards de Contadores por Perfil */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {ROLE_LIST.map((roleDef) => {
          const count = countsByRole[roleDef.key] || 0
          const isSelected = selectedRoleFilter === roleDef.key

          return (
            <button
              key={roleDef.key}
              type="button"
              onClick={() => setSelectedRoleFilter(isSelected ? 'all' : roleDef.key)}
              className={cn(
                'p-3.5 rounded-2xl border text-left transition-all relative group flex flex-col justify-between shadow-2xs',
                isSelected
                  ? 'border-violet-500 bg-violet-50/90 dark:bg-violet-950/40 ring-2 ring-violet-500/30'
                  : 'border-violet-100 bg-white dark:bg-card dark:border-violet-900/40 hover:border-violet-300 dark:hover:border-violet-700',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-lg">{roleDef.icon}</span>
                <span
                  className={cn(
                    'text-[10px] font-black uppercase px-2 py-0.5 rounded-full',
                    roleDef.colorBadgeClass,
                  )}
                >
                  {roleDef.shortLabel}
                </span>
              </div>
              <div className="mt-2">
                <span className="text-2xl font-black text-foreground block">{count}</span>
                <span className="text-[11px] font-bold text-muted-foreground truncate block">
                  {roleDef.label}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      {/* Barra de Filtros e Busca */}
      <Surface className="p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Buscar por nome, e-mail ou telefone…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 rounded-2xl text-xs bg-violet-50/30 dark:bg-white/[0.02]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
            {/* Filtro de Papel */}
            <select
              aria-label="Filtrar por papel"
              value={selectedRoleFilter}
              onChange={(e) => setSelectedRoleFilter(e.target.value as 'all' | UserRole)}
              className="h-9 px-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-card text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-violet-500"
            >
              <option value="all">Todos os papéis ({users.length})</option>
              {ROLE_LIST.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.icon} {r.label} ({countsByRole[r.key] || 0})
                </option>
              ))}
            </select>

            {/* Filtro de Status */}
            <select
              aria-label="Filtrar por status da conta"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'disabled')}
              className="h-9 px-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-card text-xs font-bold text-foreground focus:outline-hidden focus:ring-2 focus:ring-violet-500"
            >
              <option value="all">Todos os status</option>
              <option value="active">Somente Ativos</option>
              <option value="disabled">Somente Desativados</option>
            </select>

            {(selectedRoleFilter !== 'all' || search || statusFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedRoleFilter('all')
                  setSearch('')
                  setStatusFilter('all')
                }}
                className="rounded-xl text-xs font-bold text-muted-foreground"
              >
                Limpar filtros
              </Button>
            )}
          </div>
        </div>
      </Surface>

      {/* Tabela de Usuários */}
      <Surface className="overflow-hidden p-0 border border-violet-100 dark:border-violet-900/40">
        <div className="p-4 border-b border-violet-100 dark:border-violet-900/40 flex items-center justify-between bg-violet-50/40 dark:bg-white/[0.02]">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-600" />
            <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Usuários cadastrados ({filteredUsers.length} de {users.length})
            </h3>
          </div>
          <span className="text-[11px] font-bold text-muted-foreground">
            Altere o papel diretamente no menu suspenso de cada usuário
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-violet-100 bg-violet-50/50 font-black text-muted-foreground dark:border-violet-900 dark:bg-white/[0.02]">
              <tr>
                <th className="p-3.5">Usuário</th>
                <th className="p-3.5">Papel Atual</th>
                <th className="p-3.5">Trocar Papel (1 clique)</th>
                <th className="p-3.5">Nível / XP</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-violet-100 dark:divide-violet-900/40">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    Nenhum usuário encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const role = normalizeUserRole(u.role)
                  const isBusy = updatingId === u.id
                  const isCurrentUser = u.id === currentUser?.id
                  const isTargetAdminMaster = role === 'admin_master'

                  return (
                    <tr
                      key={u.id}
                      className={cn(
                        'hover:bg-violet-50/30 dark:hover:bg-white/[0.01] transition-colors',
                        u.disabled && 'opacity-60 bg-rose-50/20',
                        isCurrentUser && 'bg-violet-50/40 dark:bg-violet-950/20',
                      )}
                    >
                      {/* Usuário info */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <MemberAvatar user={u} size="sm" />
                          <div>
                            <div className="flex items-center gap-1.5">
                              <strong className="block font-black text-foreground">{u.name}</strong>
                              {isCurrentUser && (
                                <span className="rounded-full bg-violet-100 px-1.5 py-0.2 text-[9px] font-black text-violet-700 dark:bg-violet-900/60 dark:text-violet-200">
                                  VOCÊ
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-muted-foreground block">
                              {u.email || 'Sem e-mail'}
                              {u.phone ? ` · ${u.phone}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Badge papel */}
                      <td className="p-3.5">
                        <RoleBadge role={role} size="sm" />
                      </td>

                      {/* Select 1 clique */}
                      <td className="p-3.5">
                        <div className="inline-flex items-center gap-2">
                          <select
                            aria-label={`Alterar papel de ${u.name}`}
                            disabled={isBusy}
                            value={role}
                            onChange={(e) => void executeRoleChange(u, e.target.value as UserRole)}
                            className={cn(
                              'h-8 px-2.5 rounded-xl border text-xs font-black transition-all cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-violet-500',
                              isTargetAdminMaster
                                ? 'border-violet-400 bg-violet-50 text-violet-900 dark:bg-violet-950/40 dark:text-violet-200'
                                : 'border-violet-200 bg-white text-foreground dark:border-violet-800 dark:bg-card',
                            )}
                          >
                            {ROLE_LIST.map((r) => (
                              <option key={r.key} value={r.key}>
                                {r.icon} {r.label}
                              </option>
                            ))}
                          </select>
                          {isBusy && <RefreshCw className="h-3 w-3 animate-spin text-violet-600" />}
                        </div>
                      </td>

                      {/* Nível / XP */}
                      <td className="p-3.5">
                        <span className="font-extrabold text-violet-600 dark:text-violet-400 block">
                          Nv {u.level || 1} · {u.xp_total || 0} XP
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Mês: {u.xp_month || 0} XP
                        </span>
                      </td>

                      {/* Status */}
                      <td className="p-3.5">
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[10px] font-black',
                            u.disabled
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300',
                          )}
                        >
                          {u.disabled ? 'Desativado' : 'Ativo'}
                        </span>
                      </td>

                      {/* Ações */}
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {role === 'estudante_premium' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBusy || cancellingSub}
                              onClick={() => setCancelSubDialog({ open: true, user: u })}
                              className="h-7 rounded-full text-[11px] font-bold text-violet-600 hover:bg-violet-50"
                              title="Cancelar a assinatura Premium (Asaas) deste usuário"
                            >
                              Cancelar assinatura
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={isBusy || isCurrentUser}
                            onClick={() => void handleToggleDisabled(u)}
                            className={cn(
                              'h-7 rounded-full text-[11px] font-bold',
                              u.disabled
                                ? 'text-emerald-600 hover:bg-emerald-50'
                                : 'text-rose-600 hover:bg-rose-50',
                            )}
                            title={u.disabled ? 'Reativar conta' : 'Desativar conta'}
                          >
                            {u.disabled ? 'Reativar' : 'Desativar'}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Surface>

      {/* Diálogo de confirmação de auto-rebaixamento */}
      <AlertDialog
        open={selfDemoteDialog.open}
        onOpenChange={(open) => setSelfDemoteDialog((prev) => ({ ...prev, open }))}
      >
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900">
          <AlertDialogHeader>
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              <AlertDialogTitle className="font-black text-base">
                Confirmação de Auto-Rebaixamento
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground pt-2">
              Atenção: você está prestes a remover o papel de <strong>Admin Master</strong> da sua
              própria conta e atribuir o perfil{' '}
              <strong>
                {USER_ROLES[selfDemoteDialog.targetRole]?.label || selfDemoteDialog.targetRole}
              </strong>
              .
              <br />
              <br />
              Se prosseguir, você <strong>perderá o acesso total</strong> a este painel de
              gerenciamento de perfis e às configurações restritas do portal até que outro Admin
              Master promova sua conta novamente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl text-xs font-bold">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => {
                if (currentUser) {
                  void applyRoleChange(
                    currentUser.id,
                    selfDemoteDialog.targetRole,
                    currentUser.name,
                  )
                }
              }}
            >
              Sim, confirmar auto-rebaixamento
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Diálogo de confirmação de cancelamento da assinatura Premium */}
      <AlertDialog
        open={cancelSubDialog.open}
        onOpenChange={(open) => setCancelSubDialog((prev) => ({ ...prev, open }))}
      >
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900">
          <AlertDialogHeader>
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
              <AlertDialogTitle className="font-black text-base">
                Cancelar assinatura Premium
              </AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-xs leading-relaxed text-muted-foreground pt-2">
              Cancelar assinatura de <strong>{cancelSubDialog.user?.name || 'usuário'}</strong>? O
              usuário perderá o acesso premium.
              <br />
              <br />
              A assinatura será cancelada no Asaas (novas cobranças param imediatamente) e o papel
              da conta volta para <strong>Estudante</strong>. O histórico, cursos e progresso
              permanecem salvos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl text-xs font-bold" disabled={cancellingSub}>
              Voltar
            </AlertDialogCancel>
            <AlertDialogAction
              className="rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white"
              disabled={cancellingSub}
              onClick={(ev) => {
                ev.preventDefault()
                if (cancelSubDialog.user) {
                  void handleCancelSubscription(cancelSubDialog.user)
                }
              }}
            >
              {cancellingSub ? 'Cancelando…' : 'Confirmar cancelamento'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
