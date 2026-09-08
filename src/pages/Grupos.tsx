import { useEffect, useState, type FormEvent } from 'react'
import { LoaderCircle, Plus, UsersRound } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { extractFieldErrors } from '@/lib/pocketbase/errors'
import { cn } from '@/lib/utils'
import { createGroup, listGroups, listUsers, toggleGroupMembership } from '@/services/community'
import type { GroupRecord, UserRecord } from '@/types/community'

export default function Grupos() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<GroupRecord[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([listGroups(), listUsers('-xp_total')])
      .then(([groupRows, userRows]) => {
        setGroups(groupRows)
        setUsers(userRows)
      })
      .catch(() => toast.error('Não foi possível carregar os grupos.'))
      .finally(() => setLoading(false))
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
    } catch {
      setGroups((items) =>
        items.map((item) => (item.id === group.id ? { ...item, members: previous } : item)),
      )
      toast.error('Não foi possível atualizar o grupo.')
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
      const saved = await createGroup(name.trim(), description.trim())
      setGroups((items) => [saved, ...items])
      setName('')
      setDescription('')
      setDialogOpen(false)
      toast.success('Grupo criado! Convide a comunidade. ✨')
    } catch (error) {
      const fields = extractFieldErrors(error)
      setErrors(fields)
      if (!Object.keys(fields).length) toast.error('Não foi possível criar o grupo.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="APRENDA EM CONJUNTO"
        title="Grupos de Estudo"
        description="Encontre companhia, troque materiais e mantenha o ritmo com pessoas que têm objetivos parecidos."
        action={
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-button">
                <Plus className="mr-2 h-4 w-4" />
                Criar grupo
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900">
              <DialogHeader>
                <DialogTitle className="text-xl font-black">Criar grupo</DialogTitle>
                <DialogDescription>
                  Crie um espaço acolhedor e diga o que vocês vão estudar juntos.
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
                    placeholder="Qual é o foco e como o grupo vai funcionar?"
                    className="min-h-28 rounded-2xl"
                  />
                  {errors.description && (
                    <small className="field-error">{errors.description}</small>
                  )}
                </label>
                <Button disabled={creating} className="gradient-button w-full">
                  {creating && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}Criar grupo
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        }
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <div className="cards-grid lg:grid-cols-3">
          {groups.map((group) => {
            const joined = group.members?.includes(user!.id)
            const memberUsers = (group.members || [])
              .map((id) => users.find((item) => item.id === id))
              .filter(Boolean) as UserRecord[]
            return (
              <Surface key={group.id} className="group-card card-lift">
                <span className="group-icon">
                  <UsersRound />
                </span>
                <h3>{group.name}</h3>
                <p>{group.description}</p>
                <div className="mt-5 flex items-center justify-between gap-3">
                  <div>
                    <div className="avatar-stack">
                      {memberUsers.slice(0, 4).map((member) => (
                        <MemberAvatar key={member.id} user={member} size="sm" />
                      ))}
                    </div>
                    <small className="mt-2 block text-[9px] font-extrabold text-muted-foreground">
                      {group.members?.length || 0} membros
                    </small>
                  </div>
                  <Button
                    disabled={busy === group.id}
                    variant={joined ? 'secondary' : 'default'}
                    className={cn(
                      'rounded-full text-xs font-extrabold',
                      !joined && 'gradient-button',
                    )}
                    onClick={() => void toggle(group)}
                  >
                    {busy === group.id && <LoaderCircle className="mr-1 h-3 w-3 animate-spin" />}
                    {joined ? 'Sair' : 'Entrar'}
                  </Button>
                </div>
              </Surface>
            )
          })}
        </div>
      )}
    </div>
  )
}
