import React, { useState, useEffect } from 'react'
import {
  Trophy,
  Plus,
  Sparkles,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  Edit2,
  Trash2,
  Power,
  Flame,
  MessageSquare,
  MessagesSquare,
  GraduationCap,
  Target,
  RefreshCw,
  Search,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  listAllCommunityChallengesAdmin,
  createCommunityChallenge,
  updateCommunityChallenge,
  toggleCommunityChallengeActive,
  deleteCommunityChallenge,
  listCommunityChallengeParticipants,
  type CommunityChallenge,
  type ChallengeType,
  type ChallengeParticipantSummary,
  CHALLENGE_TYPE_METADATA,
} from '@/services/challengeService'

export function AdminDesafiosTab() {
  const [challenges, setChallenges] = useState<CommunityChallenge[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')

  // Modal Criar / Editar
  const [modalOpen, setModalOpen] = useState(false)
  const [editingChallenge, setEditingChallenge] = useState<CommunityChallenge | null>(null)
  const [saving, setSaving] = useState(false)

  // Form State
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formType, setFormType] = useState<ChallengeType>('posts')
  const [formGoal, setFormGoal] = useState<number>(5)
  const [formXp, setFormXp] = useState<number>(100)
  const [formStartsAt, setFormStartsAt] = useState('')
  const [formEndsAt, setFormEndsAt] = useState('')
  const [formIsActive, setFormIsActive] = useState(true)

  // Modal de Participantes
  const [participantsModalOpen, setParticipantsModalOpen] = useState(false)
  const [selectedChallengeForParts, setSelectedChallengeForParts] =
    useState<CommunityChallenge | null>(null)
  const [participants, setParticipants] = useState<ChallengeParticipantSummary[]>([])
  const [loadingParticipants, setLoadingParticipants] = useState(false)
  const [participantSearch, setParticipantSearch] = useState('')

  const loadChallenges = async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    try {
      const data = await listAllCommunityChallengesAdmin()
      setChallenges(data)
    } catch (err) {
      console.error('Erro ao carregar desafios:', err)
      toast.error('Erro ao listar desafios cadastrados.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void loadChallenges()
  }, [])

  const handleOpenCreate = () => {
    setEditingChallenge(null)
    setFormTitle('')
    setFormDesc('')
    setFormType('posts')
    setFormGoal(5)
    setFormXp(100)
    const now = new Date()
    setFormStartsAt(now.toISOString().slice(0, 10))
    const ends = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000)
    setFormEndsAt(ends.toISOString().slice(0, 10))
    setFormIsActive(true)
    setModalOpen(true)
  }

  const handleOpenEdit = (c: CommunityChallenge) => {
    setEditingChallenge(c)
    setFormTitle(c.title)
    setFormDesc(c.description || '')
    setFormType(c.type)
    setFormGoal(c.goal_value)
    setFormXp(c.xp_reward)
    setFormStartsAt(c.starts_at ? c.starts_at.slice(0, 10) : '')
    setFormEndsAt(c.ends_at ? c.ends_at.slice(0, 10) : '')
    setFormIsActive(c.is_active)
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formTitle.trim()) {
      toast.error('Informe o título do desafio')
      return
    }

    setSaving(true)
    try {
      const payload: Partial<CommunityChallenge> = {
        title: formTitle.trim(),
        description: formDesc.trim(),
        type: formType,
        goal_value: Number(formGoal) || 1,
        xp_reward: Number(formXp) || 0,
        starts_at: formStartsAt ? new Date(formStartsAt).toISOString() : undefined,
        ends_at: formEndsAt ? new Date(formEndsAt).toISOString() : undefined,
        is_active: formIsActive,
      }

      if (editingChallenge) {
        await updateCommunityChallenge(editingChallenge.id, payload)
        toast.success('Desafio atualizado com sucesso!')
      } else {
        await createCommunityChallenge(payload)
        toast.success('Desafio criado com sucesso!')
      }

      setModalOpen(false)
      void loadChallenges(true)
    } catch (err) {
      console.error('Erro ao salvar desafio:', err)
      toast.error('Erro ao salvar desafio.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggleActive = async (c: CommunityChallenge) => {
    const nextState = !c.is_active
    try {
      await toggleCommunityChallengeActive(c.id, nextState)
      setChallenges((prev) =>
        prev.map((item) => (item.id === c.id ? { ...item, is_active: nextState } : item)),
      )
      toast.success(nextState ? 'Desafio ativado!' : 'Desafio desativado.')
    } catch (err) {
      console.error('Erro ao alterar status:', err)
      toast.error('Erro ao alterar status do desafio.')
    }
  }

  const handleDelete = async (c: CommunityChallenge) => {
    if (!confirm(`Tem certeza que deseja excluir o desafio "${c.title}"?`)) return
    try {
      await deleteCommunityChallenge(c.id)
      setChallenges((prev) => prev.filter((item) => item.id !== c.id))
      toast.success('Desafio excluído com sucesso!')
    } catch (err) {
      console.error('Erro ao excluir desafio:', err)
      toast.error('Erro ao excluir desafio.')
    }
  }

  const handleOpenParticipants = async (c: CommunityChallenge) => {
    setSelectedChallengeForParts(c)
    setParticipantsModalOpen(true)
    setLoadingParticipants(true)
    try {
      const data = await listCommunityChallengeParticipants(c.id)
      setParticipants(data)
    } catch (err) {
      console.error('Erro ao carregar participantes:', err)
      toast.error('Erro ao listar participantes.')
    } finally {
      setLoadingParticipants(false)
    }
  }

  const filteredChallenges = challenges.filter((c) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      c.title.toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q) ||
      c.type.toLowerCase().includes(q)
    )
  })

  const filteredParticipants = participants.filter((p) => {
    if (!participantSearch.trim()) return true
    const q = participantSearch.toLowerCase()
    return p.userName.toLowerCase().includes(q) || p.userEmail.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-6">
      {/* Top Banner / Cabeçalho */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-violet-100/90 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-6 text-white shadow-sm dark:border-violet-900/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/20 backdrop-blur-xs">
              <Trophy className="h-4 w-4 text-amber-300" />
            </span>
            <h2 className="text-xl font-black tracking-tight">Gestão de Desafios da Comunidade</h2>
            <Badge className="bg-amber-400 text-stone-900 font-black text-[10px] px-2 py-0.5">
              Admin Master
            </Badge>
          </div>
          <p className="text-xs text-violet-100 max-w-xl">
            Crie desafios semanais gamificados com metas reais de ofensiva, posts, comentários e
            aulas. Recompensa atômica com XP e notificações instantâneas no sino dos alunos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadChallenges(true)}
            disabled={refreshing}
            className="rounded-xl bg-white/10 text-white border-white/20 hover:bg-white/20 text-xs font-bold"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', refreshing && 'animate-spin')} />
            Atualizar
          </Button>

          <Button
            size="sm"
            onClick={handleOpenCreate}
            className="rounded-xl bg-white text-violet-900 hover:bg-white/90 text-xs font-black shadow-xs"
          >
            <Plus className="h-4 w-4 mr-1.5 text-violet-600" />
            Novo Desafio
          </Button>
        </div>
      </div>

      {/* Barra de Filtro e Métricas Rápidas */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por título, tipo ou regra..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl text-xs h-9 bg-white dark:bg-card border-violet-100 dark:border-violet-900/60"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground self-end sm:self-center">
          <span className="rounded-lg bg-violet-50 px-2.5 py-1 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            Total: {challenges.length}
          </span>
          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            Ativos: {challenges.filter((c) => c.is_active).length}
          </span>
        </div>
      </div>

      {/* Grid de Desafios */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-48 rounded-3xl border border-violet-100 bg-muted/40 animate-pulse dark:border-violet-900/40"
            />
          ))}
        </div>
      ) : filteredChallenges.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-violet-200 p-10 text-center space-y-3 dark:border-violet-900/60">
          <Trophy className="h-10 w-10 text-violet-300 mx-auto" />
          <p className="text-sm font-black text-foreground">Nenhum desafio encontrado</p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {search
              ? 'Nenhum resultado com o termo pesquisado.'
              : 'Crie o primeiro desafio para engajar a turma.'}
          </p>
          {!search && (
            <Button size="sm" onClick={handleOpenCreate} className="rounded-xl text-xs font-bold">
              <Plus className="h-3.5 w-3.5 mr-1" /> Criar Desafio
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredChallenges.map((c) => {
            const meta = CHALLENGE_TYPE_METADATA[c.type] || {
              label: 'Desafio',
              icon: '🏆',
              unit: 'pontos',
            }

            return (
              <div
                key={c.id}
                className={cn(
                  'relative flex flex-col justify-between rounded-3xl border p-5 transition-all shadow-xs bg-white dark:bg-card',
                  c.is_active
                    ? 'border-violet-100 dark:border-violet-900/60'
                    : 'border-stone-200/80 bg-stone-50/50 opacity-70 dark:border-stone-800 dark:bg-stone-900/30',
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{meta.icon}</span>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {meta.label}
                        </span>
                        <h3 className="text-sm font-black text-foreground line-clamp-1">
                          {c.title}
                        </h3>
                      </div>
                    </div>

                    <Badge
                      className={cn(
                        'shrink-0 text-[10px] font-black',
                        c.is_active
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-300',
                      )}
                    >
                      {c.is_active ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </div>

                  {c.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {c.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/40 text-xs">
                    <div className="rounded-xl bg-violet-50/70 p-2 dark:bg-violet-950/40">
                      <span className="block text-[10px] font-semibold text-muted-foreground">
                        Meta
                      </span>
                      <strong className="text-xs font-black text-violet-700 dark:text-violet-300">
                        {c.goal_value} {meta.unit}
                      </strong>
                    </div>

                    <div className="rounded-xl bg-amber-50/70 p-2 dark:bg-amber-950/40">
                      <span className="block text-[10px] font-semibold text-muted-foreground">
                        Recompensa
                      </span>
                      <strong className="text-xs font-black text-amber-700 dark:text-amber-300 flex items-center gap-1">
                        <Sparkles className="h-3 w-3" /> +{c.xp_reward} XP
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-3 border-t border-violet-100 dark:border-violet-900/40 flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenParticipants(c)}
                    className="h-8 rounded-xl text-xs font-bold text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                  >
                    <Users className="h-3.5 w-3.5 mr-1 text-violet-500" />
                    Participantes
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleActive(c)}
                      title={c.is_active ? 'Desativar desafio' : 'Ativar desafio'}
                      className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
                    >
                      <Power
                        className={cn(
                          'h-4 w-4',
                          c.is_active ? 'text-emerald-600' : 'text-stone-400',
                        )}
                      />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenEdit(c)}
                      title="Editar desafio"
                      className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
                    >
                      <Edit2 className="h-4 w-4 text-violet-600" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(c)}
                      title="Excluir desafio"
                      className="h-8 w-8 rounded-xl text-muted-foreground hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Criar / Editar Desafio */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Trophy className="h-5 w-5 text-violet-600" />
              {editingChallenge ? 'Editar Desafio' : 'Novo Desafio da Comunidade'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Título do Desafio *</Label>
              <Input
                placeholder="Ex.: Desafio da Semana: publique 5 posts"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                required
                className="rounded-xl text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Descrição motivacional</Label>
              <Textarea
                placeholder="Explique o propósito deste desafio e como os alunos podem cumpri-lo..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                rows={2}
                className="rounded-xl text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Tipo de Meta *</Label>
                <Select value={formType} onValueChange={(val: ChallengeType) => setFormType(val)}>
                  <SelectTrigger className="rounded-xl text-xs h-9">
                    <SelectValue placeholder="Selecione o tipo" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl text-xs">
                    <SelectItem value="streak">🔥 Ofensiva (dias seguidos)</SelectItem>
                    <SelectItem value="posts">✍️ Publicações no Feed</SelectItem>
                    <SelectItem value="comments">💬 Comentários</SelectItem>
                    <SelectItem value="lessons_watched">🎓 Aulas Concluídas</SelectItem>
                    <SelectItem value="quiz_score">🎯 Simulados / Quizzes</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Meta Numérica *</Label>
                <Input
                  type="number"
                  min={1}
                  value={formGoal}
                  onChange={(e) => setFormGoal(Math.max(1, Number(e.target.value)))}
                  required
                  className="rounded-xl text-xs h-9"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Recompensa (XP) *</Label>
                <Input
                  type="number"
                  min={0}
                  value={formXp}
                  onChange={(e) => setFormXp(Math.max(0, Number(e.target.value)))}
                  required
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Status do Desafio</Label>
                <div className="flex items-center gap-2 pt-2">
                  <Switch checked={formIsActive} onCheckedChange={setFormIsActive} />
                  <span className="text-xs font-bold text-muted-foreground">
                    {formIsActive ? 'Ativo na comunidade' : 'Inativo / Rascunho'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Data de Início</Label>
                <Input
                  type="date"
                  value={formStartsAt}
                  onChange={(e) => setFormStartsAt(e.target.value)}
                  className="rounded-xl text-xs h-9"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Data de Término</Label>
                <Input
                  type="date"
                  value={formEndsAt}
                  onChange={(e) => setFormEndsAt(e.target.value)}
                  className="rounded-xl text-xs h-9"
                />
              </div>
            </div>

            <DialogFooter className="pt-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={saving}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold"
              >
                {saving ? 'Salvando...' : editingChallenge ? 'Atualizar Desafio' : 'Criar Desafio'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Participantes do Desafio */}
      <Dialog open={participantsModalOpen} onOpenChange={setParticipantsModalOpen}>
        <DialogContent className="max-w-2xl rounded-3xl p-6 max-h-[85vh] flex flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle className="text-base font-black flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-violet-600" />
                <span>Participantes: {selectedChallengeForParts?.title}</span>
              </div>
              {selectedChallengeForParts && (
                <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 text-[10px]">
                  Meta: {selectedChallengeForParts.goal_value}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 pt-2 shrink-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome ou e-mail do aluno..."
                value={participantSearch}
                onChange={(e) => setParticipantSearch(e.target.value)}
                className="pl-9 rounded-xl text-xs h-9"
              />
            </div>
          </div>

          <div className="overflow-y-auto space-y-2 pt-2 pr-1 flex-1">
            {loadingParticipants ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                <RefreshCw className="h-6 w-6 mx-auto animate-spin text-violet-600 mb-2" />
                Calculando progresso dos alunos...
              </div>
            ) : filteredParticipants.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                Nenhum aluno encontrado para este desafio.
              </div>
            ) : (
              filteredParticipants.map((p) => (
                <div
                  key={p.userId}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-violet-100/80 bg-violet-50/20 dark:border-violet-900/40 dark:bg-card text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-8 w-8 rounded-full bg-violet-200 dark:bg-violet-800 grid place-items-center font-bold text-violet-800 dark:text-violet-200 shrink-0">
                      {p.userName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <strong className="block truncate font-black text-foreground">
                        {p.userName}
                      </strong>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {p.userEmail}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] font-black">
                        {p.currentProgress} / {p.goalValue}
                      </div>
                      <div className="w-24">
                        <Progress value={p.progressPct} className="h-1.5" />
                      </div>
                    </div>

                    {p.isCompleted ? (
                      <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-black">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Concluído
                      </Badge>
                    ) : (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-semibold text-muted-foreground"
                      >
                        {p.progressPct}%
                      </Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <DialogFooter className="pt-3 border-t shrink-0">
            <Button
              size="sm"
              onClick={() => setParticipantsModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminDesafiosTab
