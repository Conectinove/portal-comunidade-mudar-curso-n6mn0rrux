import { useEffect, useState, type FormEvent } from 'react'
import {
  Check,
  Globe,
  Info,
  LoaderCircle,
  Lock,
  Mail,
  Plus,
  Shield,
  UserCheck,
  UserPlus,
  UsersRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { cn } from '@/lib/utils'
import {
  createGroup,
  listGroupInvites,
  listGroups,
  listUsers,
  respondGroupInvite,
  sendGroupInvite,
  toggleGroupMembership,
} from '@/services/community'
import type { GroupInviteRecord, GroupRecord, UserRecord } from '@/types/community'

export default function Grupos() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<GroupRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [invites, setInvites] = useState<GroupInviteRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [inviteModalGroup, setInviteModalGroup] = useState<GroupRecord | null>(null)
  const [inviteeSearch, setInviteeSearch] = useState('')
  const [selectedInviteeId, setSelectedInviteeId] = useState<string | null>(null)
  const [sendingInvite, setSendingInvite] = useState(false)
  const [respondingInviteId, setRespondingInviteId] = useState<string | null>(null)

  // Campos do formulário de criação
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const loadData = async () => {
    try {
      const [groupRows, userRows, inviteRows] = await Promise.all([
        listGroups(),
        listUsers('-xp_total'),
        listGroupInvites(),
      ])
      setGroups(groupRows)
      setUsers(userRows)
      setInvites(inviteRows)
    } catch {
      toast.error('Não foi possível carregar os dados dos grupos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const toggle = async (group: GroupRecord) => {
    setBusy(group.id)
    const joined = group.members?.includes(user!.id)
    const previous = group.members || []
    const next = joined ? previous.filter((id) => id !== user!.id) : [...previous, user!.id]
    setGroups((items) =>
      items.map((item) => (item.id === group.id ? { ...item, members: next } : item)),
    )
    try {
      const result = await toggleGroupMembership(group.id)
      setGroups((items) =>
        items.map((item) => (item.id === group.id ? { ...item, members: result.members } : item)),
      )
      toast.success(result.joined ? 'Você entrou no grupo! 👋' : 'Você saiu do grupo.')
    } catch (err: unknown) {
      setGroups((items) =>
        items.map((item) => (item.id === group.id ? { ...item, members: previous } : item)),
      )
      const errorMsg = err instanceof Error ? err.message : 'Não foi possível atualizar o grupo.'
      toast.error(errorMsg)
    } finally {
      setBusy(null)
    }
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    if (!name.trim()) nextErrors.name = 'Informe o nome do grupo.'
    if (!description.trim()) nextErrors.description = 'Conte qual é o objetivo do grupo.'
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    setCreating(true)
    setErrors({})
    try {
      const saved = await createGroup(name.trim(), description.trim(), isPrivate)
      setGroups((items) => [saved, ...items])
      setName('')
      setDescription('')
      setIsPrivate(false)
      setDialogOpen(false)
      toast.success(
        isPrivate
          ? 'Grupo privado criado! Agora convide os membros desejados. 🔒'
          : 'Grupo público criado! Convide a comunidade. ✨',
      )
      void loadData()
    } catch (error) {
      const fields = extractFieldErrors(error)
      setErrors(fields)
      if (!Object.keys(fields).length) toast.error('Não foi possível criar o grupo.')
    } finally {
      setCreating(false)
    }
  }

  const handleSendInvite = async () => {
    if (!inviteModalGroup || !selectedInviteeId) return
    setSendingInvite(true)
    try {
      const newInvite = await sendGroupInvite(inviteModalGroup.id, selectedInviteeId)
      setInvites((prev) => [newInvite, ...prev])
      const inviteeUser = users.find((u) => u.id === selectedInviteeId)
      toast.success(`Convite enviado com sucesso para ${inviteeUser?.name || 'o membro'}! ✉️`)
      setSelectedInviteeId(null)
      setInviteeSearch('')
      setInviteModalGroup(null)
      void loadData()
    } catch {
      toast.error('Não foi possível enviar o convite. Verifique se o membro já foi convidado.')
    } finally {
      setSendingInvite(false)
    }
  }

  const handleRespondInvite = async (
    inviteId: string,
    action: 'accepted' | 'rejected',
    groupName?: string,
  ) => {
    setRespondingInviteId(inviteId)
    try {
      await respondGroupInvite(inviteId, action)
      if (action === 'accepted') {
        toast.success(`Convite aceito! Você agora faz parte do grupo "${groupName}". 🎉`)
      } else {
        toast.info('Convite recusado.')
      }
      void loadData()
    } catch {
      toast.error('Erro ao responder ao convite de grupo.')
    } finally {
      setRespondingInviteId(null)
    }
  }

  // Convites pendentes recebidos pelo usuário logado
  const pendingIncomingInvites = invites.filter(
    (inv) => inv.invitee === user?.id && inv.status === 'pending',
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="APRENDA EM CONJUNTO"
        title="Grupos de Estudo"
        description="Encontre companhia, participe de grupos públicos ou crie grupos privados exclusivos apenas para convidados."
        action={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-button">
                <Plus className="mr-2 h-4 w-4" />
                Criar grupo
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-lg">
              <DialogHeader>
                <DialogTitle className="text-xl font-black">Criar grupo de estudos</DialogTitle>
                <DialogDescription>
                  Crie um espaço acolhedor e decida se ele será aberto a todos ou privado apenas
                  para convidados.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={submit} className="mt-3 space-y-4">
                <label className="field-label">
                  <span>Nome do grupo</span>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Biologia sem complicação"
                    className="h-11 rounded-2xl"
                  />
                  {errors.name && <small className="field-error">{errors.name}</small>}
                </label>

                <label className="field-label">
                  <span>Descrição</span>
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Qual é o foco, as metas e como o grupo vai funcionar?"
                    className="min-h-24 rounded-2xl"
                  />
                  {errors.description && (
                    <small className="field-error">{errors.description}</small>
                  )}
                </label>

                {/* Opção Público vs Privado */}
                <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-violet-900/60 dark:bg-white/[0.03] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-xl transition',
                          isPrivate
                            ? 'bg-gradient-to-tr from-pink-600 to-rose-500 text-white'
                            : 'bg-violet-100 text-violet-700 dark:bg-violet-900/50 dark:text-violet-300',
                        )}
                      >
                        {isPrivate ? <Lock className="h-4 w-4" /> : <Globe className="h-4 w-4" />}
                      </span>
                      <div>
                        <strong className="block text-xs font-black">
                          {isPrivate ? 'Grupo Privado (Apenas por Convite)' : 'Grupo Público'}
                        </strong>
                        <small className="text-[11px] text-muted-foreground">
                          {isPrivate
                            ? 'Apenas membros convidados pelo dono podem entrar e ver o conteúdo.'
                            : 'Qualquer membro da comunidade pode entrar livremente.'}
                        </small>
                      </div>
                    </div>
                    <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
                  </div>
                </div>

                <Button disabled={creating} className="gradient-button w-full mt-2">
                  {creating && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                  {isPrivate ? 'Criar grupo privado 🔒' : 'Criar grupo público ✨'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Banner de Convites Pendentes Recebidos */}
      {pendingIncomingInvites.length > 0 && (
        <div className="rounded-3xl border border-pink-200 bg-gradient-to-br from-pink-500/10 via-violet-600/10 to-amber-500/10 p-5 dark:border-pink-900/50">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-pink-500 text-white shadow-xs">
                <Lock className="h-4 w-4" />
              </span>
              <h3 className="text-sm font-black text-foreground">
                Convites Pendentes para Grupos Privados ({pendingIncomingInvites.length})
              </h3>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {pendingIncomingInvites.map((inv) => {
              const group = groups.find((g) => g.id === inv.group) || inv.expand?.group
              const inviter = users.find((u) => u.id === inv.inviter) || inv.expand?.inviter

              return (
                <Surface
                  key={inv.id}
                  className="p-4 flex flex-col justify-between gap-3 border-pink-200/80 dark:border-pink-900/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[9px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                        🔒 Privado
                      </span>
                      <small className="text-[10px] text-muted-foreground font-bold">
                        Convite de {inviter?.name || 'Colega'}
                      </small>
                    </div>
                    <h4 className="mt-1 text-sm font-black text-foreground">
                      {group?.name || 'Grupo Exclusivo'}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                      {group?.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/30">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={respondingInviteId === inv.id}
                      onClick={() => handleRespondInvite(inv.id, 'rejected', group?.name)}
                      className="rounded-full text-xs font-extrabold h-8 px-3 text-muted-foreground hover:text-rose-600"
                    >
                      <X className="mr-1 h-3.5 w-3.5" />
                      Recusar
                    </Button>
                    <Button
                      size="sm"
                      disabled={respondingInviteId === inv.id}
                      onClick={() => handleRespondInvite(inv.id, 'accepted', group?.name)}
                      className="gradient-button rounded-full text-xs font-black h-8 px-4"
                    >
                      {respondingInviteId === inv.id ? (
                        <LoaderCircle className="mr-1 h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="mr-1 h-3.5 w-3.5" />
                      )}
                      Aceitar e Entrar
                    </Button>
                  </div>
                </Surface>
              )
            })}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <div className="cards-grid lg:grid-cols-3">
          {groups.map((group) => {
            const isOwner = group.owner === user?.id
            const isAdmin = user?.role === 'admin'
            const isPrivateGroup = Boolean(group.is_private)
            const joined = group.members?.includes(user!.id)
            const memberUsers = (group.members || [])
              .map((id) => users.find((item) => item.id === id))
              .filter(Boolean) as UserRecord[]

            // Verificar se o usuário possui convite pendente para este grupo privado
            const userPendingInvite = invites.find(
              (inv) =>
                inv.group === group.id && inv.invitee === user?.id && inv.status === 'pending',
            )

            // Pode ver conteúdo e interagir se for público, ou se o usuário já for membro/dono/admin ou tiver convite
            const canManageInvites = isOwner || isAdmin

            return (
              <Surface
                key={group.id}
                className="group-card card-lift relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'group-icon',
                        isPrivateGroup && 'bg-gradient-to-tr from-pink-500 to-rose-500 text-white',
                      )}
                    >
                      {isPrivateGroup ? (
                        <Lock className="h-5 w-5" />
                      ) : (
                        <UsersRound className="h-5 w-5" />
                      )}
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {isPrivateGroup ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                          <Lock className="h-3 w-3" />
                          Privado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          <Globe className="h-3 w-3" />
                          Público
                        </span>
                      )}

                      {isOwner && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Seu Grupo
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3 font-black text-base">{group.name}</h3>
                  <p className="mt-1 text-xs text-muted-foreground line-clamp-3">
                    {group.description}
                  </p>
                </div>

                <div className="mt-5 space-y-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="avatar-stack">
                        {memberUsers.slice(0, 4).map((member) => (
                          <MemberAvatar key={member.id} user={member} size="sm" />
                        ))}
                      </div>
                      <small className="mt-1.5 block text-[9px] font-extrabold text-muted-foreground">
                        {group.members?.length || 0} membro{group.members?.length === 1 ? '' : 's'}
                      </small>
                    </div>

                    {/* Botões de Ação para o Usuário */}
                    <div className="flex items-center gap-2">
                      {/* Se o usuário é o dono/admin e o grupo é privado, botão de Convidar Membro */}
                      {canManageInvites && isPrivateGroup && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInviteModalGroup(group)}
                          className="rounded-full text-xs font-black h-8 px-3 border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300"
                          title="Convidar membro para este grupo privado"
                        >
                          <UserPlus className="mr-1 h-3.5 w-3.5" />
                          Convidar
                        </Button>
                      )}

                      {joined ? (
                        <Button
                          disabled={busy === group.id}
                          variant="secondary"
                          className="rounded-full text-xs font-extrabold h-8 px-3"
                          onClick={() => void toggle(group)}
                        >
                          {busy === group.id && (
                            <LoaderCircle className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          Sair
                        </Button>
                      ) : isPrivateGroup ? (
                        userPendingInvite ? (
                          <Button
                            size="sm"
                            disabled={respondingInviteId === userPendingInvite.id}
                            onClick={() =>
                              handleRespondInvite(userPendingInvite.id, 'accepted', group.name)
                            }
                            className="gradient-button rounded-full text-xs font-black h-8 px-3"
                          >
                            <Check className="mr-1 h-3 w-3" />
                            Aceitar Convite
                          </Button>
                        ) : (
                          <Button
                            disabled
                            variant="ghost"
                            className="rounded-full text-xs font-black h-8 px-3 text-muted-foreground bg-violet-50/50 dark:bg-white/5 cursor-not-allowed"
                            title="Entrada permitida somente com convite do dono"
                          >
                            <Lock className="mr-1 h-3 w-3" />
                            Apenas Convite
                          </Button>
                        )
                      ) : (
                        <Button
                          disabled={busy === group.id}
                          className="gradient-button rounded-full text-xs font-extrabold h-8 px-4"
                          onClick={() => void toggle(group)}
                        >
                          {busy === group.id && (
                            <LoaderCircle className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          Entrar
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Surface>
            )
          })}
        </div>
      )}

      {/* Modal de Convidar Membro para Grupo Privado */}
      <Dialog
        open={Boolean(inviteModalGroup)}
        onOpenChange={(open) => {
          if (!open) {
            setInviteModalGroup(null)
            setSelectedInviteeId(null)
            setInviteeSearch('')
          }
        }}
      >
        <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                <Lock className="h-4 w-4" />
              </span>
              Convidar Membro
            </DialogTitle>
            <DialogDescription>
              Selecione um membro da comunidade para convidá-lo ao grupo privado{' '}
              <strong>"{inviteModalGroup?.name}"</strong>. Ele receberá uma notificação in-app,
              notificação push e aviso por e-mail.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div>
              <label className="text-xs font-extrabold text-foreground mb-1 block">
                Buscar colega
              </label>
              <Input
                value={inviteeSearch}
                onChange={(e) => setInviteeSearch(e.target.value)}
                placeholder="Digite o nome do membro…"
                className="h-10 rounded-xl"
              />
            </div>

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {users
                .filter((u) => u.id !== user?.id)
                .filter((u) => !inviteModalGroup?.members?.includes(u.id))
                .filter((u) =>
                  inviteeSearch.trim()
                    ? u.name.toLowerCase().includes(inviteeSearch.toLowerCase())
                    : true,
                )
                .slice(0, 15)
                .map((member) => {
                  const isSelected = selectedInviteeId === member.id
                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => setSelectedInviteeId(member.id)}
                      className={cn(
                        'w-full flex items-center justify-between p-2.5 rounded-xl text-left transition border',
                        isSelected
                          ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 text-foreground'
                          : 'border-transparent hover:bg-violet-50/40 dark:hover:bg-white/5',
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <MemberAvatar user={member} size="sm" />
                        <div>
                          <strong className="block text-xs font-bold">{member.name}</strong>
                          <span className="text-[10px] text-muted-foreground">
                            Nv {member.level || 1} · {member.xp_total || 0} XP
                          </span>
                        </div>
                      </div>
                      {isSelected ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          Selecionar
                        </span>
                      )}
                    </button>
                  )
                })}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInviteModalGroup(null)}
                className="rounded-full text-xs font-extrabold"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                disabled={!selectedInviteeId || sendingInvite}
                onClick={handleSendInvite}
                className="gradient-button rounded-full text-xs font-black px-4"
              >
                {sendingInvite && <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                Enviar Convite ✉️
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
