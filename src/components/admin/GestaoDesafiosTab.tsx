import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Trophy,
  Plus,
  Pencil,
  Trash2,
  Users,
  Power,
  Loader2,
  Search,
  Calendar,
  Award,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { toast } from 'sonner'
import {
  listAllChallengesAdmin,
  createChallenge,
  updateChallenge,
  toggleChallengeActive,
  deleteChallenge,
  listChallengeParticipants,
  type ChallengeRecord,
  type ChallengeType,
} from '@/services/challengesService'
import { cn } from '@/lib/utils'

const CHALLENGE_TYPES: Array<{ value: ChallengeType; label: string; icon: string }> = [
  { value: 'quiz', label: 'Simulados & Quizzes', icon: '❓' },
  { value: 'streak', label: 'Ofensiva Diária (Streak)', icon: '🔥' },
  { value: 'presenca', label: 'Presença em Aula', icon: '✅' },
  { value: 'digitacao', label: 'Digitação Lab', icon: '⌨️' },
  { value: 'feed', label: 'Comunidade & Feed', icon: '💬' },
  { value: 'geral', label: 'Desafio Geral', icon: '🏆' },
]

interface ChallengeFormState {
  title: string
  description: string
  type: ChallengeType
  target_value: number
  xp_reward: number
  start_date: string
  end_date: string
  badge_label: string
  unit_label: string
  active: boolean
}

const EMPTY_FORM: ChallengeFormState = {
  title: '',
  description: '',
  type: 'geral',
  target_value: 5,
  xp_reward: 100,
  start_date: new Date().toISOString().slice(0, 10),
  end_date: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10),
  badge_label: '',
  unit_label: 'atividades',
  active: true,
}

export function GestaoDesafiosTab() {
  const [challenges, setChallenges] = useState<ChallengeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Modal de Criação/Edição
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ChallengeFormState>({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)

  // Modal de Participantes
  const [participantsOpen, setParticipantsOpen] = useState(false)
  const [participantsChallenge, setParticipantsChallenge] = useState<ChallengeRecord | null>(null)
  const [participants, setParticipants] = useState<
    Awaited<ReturnType<typeof listChallengeParticipants>>
  >([])
  const [loadingParticipants, setLoadingParticipants] = useState(false)

  const loadChallenges = useCallback(async () => {
    try {
      setLoading(true)
      const data = await listAllChallengesAdmin()
      setChallenges(data)
    } catch (err) {
      console.error('Erro ao carregar desafios (admin):', err)
      toast.error('Não foi possível carregar a lista de desafios.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadChallenges()
  }, [loadChallenges])

  const filteredChallenges = useMemo(() => {
    const term = search.toLowerCase().trim()
    if (!term) return challenges
    return challenges.filter(
      (c) =>
        (c.title || '').toLowerCase().includes(term) ||
        (c.type || '').toLowerCase().includes(term) ||
        (c.badge_label || '').toLowerCase().includes(term),
    )
  }, [challenges, search])

  const openCreateModal = () => {
    setEditingId(null)
    setForm({ ...EMPTY_FORM })
    setModalOpen(true)
  }

  const openEditModal = (ch: ChallengeRecord) => {
    setEditingId(ch.id)
    setForm({
      title: ch.title || '',
      description: ch.description || '',
      type: (ch.type as ChallengeType) || 'geral',
      target_value: Number(ch.target_value || 1),
      xp_reward: Number(ch.xp_reward || 50),
      start_date: ch.start_date ? String(ch.start_date).slice(0, 10) : '',
      end_date: ch.end_date ? String(ch.end_date).slice(0, 10) : '',
      badge_label: ch.badge_label || '',
      unit_label: ch.unit_label || 'atividades',
      active: ch.active !== false,
    })
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.title.trim()) {
      toast.error('Informe o título do desafio.')
      return
    }
    if (form.target_value <= 0) {
      toast.error('A meta numérica deve ser maior que zero.')
      return
    }
    try {
      setSaving(true)
      const payload: Partial<ChallengeRecord> = {
        title: form.title.trim(),
        description: form.description.trim(),
        type: form.type,
        target_value: Number(form.target_value),
        xp_reward: Number(form.xp_reward),
        start_date: form.start_date || undefined,
        end_date: form.end_date || undefined,
        badge_label: form.badge_label.trim() || undefined,
        unit_label: form.unit_label.trim() || 'atividades',
        active: form.active,
      }
      if (editingId) {
        await updateChallenge(editingId, payload)
        toast.success('Desafio atualizado com sucesso!')
      } else {
        await createChallenge(payload)
        toast.success('Desafio criado e publicado na comunidade!')
      }
      setModalOpen(false)
      await loadChallenges()
    } catch (err) {
      console.error('Erro ao salvar desafio:', err)
      toast.error('Erro ao salvar o desafio. Verifique os campos e tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (ch: ChallengeRecord) => {
    try {
      await toggleChallengeActive(ch.id, !ch.active)
      toast.success(`Desafio ${ch.active ? 'desativado' : 'ativado'} com sucesso!`)
      await loadChallenges()
    } catch {
      toast.error('Erro ao alternar status do desafio.')
    }
  }

  const handleDelete = async (ch: ChallengeRecord) => {
    if (!window.confirm(`Excluir o desafio "${ch.title}"? Esta ação não pode ser desfeita.`)) return
    try {
      await deleteChallenge(ch.id)
      toast.success('Desafio excluído permanentemente.')
      await loadChallenges()
    } catch {
      toast.error('Erro ao excluir o desafio.')
    }
  }

  const openParticipants = async (ch: ChallengeRecord) => {
    setParticipantsChallenge(ch)
    setParticipantsOpen(true)
    setLoadingParticipants(true)
    try {
      const list = await listChallengeParticipants(ch.id)
      setParticipants(list)
    } catch {
      toast.error('Erro ao carregar participantes do desafio.')
      setParticipants([])
    } finally {
      setLoadingParticipants(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Gerenciador de Desafios"
        description="Crie, edite e monitore desafios gamificados com recompensas em XP para toda a comunidade."
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadChallenges}
              disabled={loading}
              className="rounded-xl font-bold border-violet-200 dark:border-violet-800 gap-1.5 h-9"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
              Atualizar
            </Button>
            <Button
              onClick={openCreateModal}
              size="sm"
              className="rounded-xl font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-sm hover:opacity-90 gap-1.5 h-9"
            >
              <Plus className="h-4 w-4" />
              Criar Desafio
            </Button>
          </div>
        }
      />

      {/* Cards resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Desafios Ativos
            </span>
            <Power className="h-4 w-4 text-emerald-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {challenges.filter((c) => c.active !== false).length}
          </span>
        </Surface>
        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Total de Desafios
            </span>
            <Trophy className="h-4 w-4 text-violet-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {challenges.length}
          </span>
        </Surface>
        <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              XP Total em Jogo
            </span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <span className="text-2xl font-black text-foreground mt-1 block">
            {challenges
              .filter((c) => c.active !== false)
              .reduce((sum, c) => sum + Number(c.xp_reward || 0), 0)
              .toLocaleString('pt-BR')}
          </span>
        </Surface>
      </div>

      {/* Busca */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar desafio por título, tipo ou selo..."
          className="pl-9 rounded-2xl h-10 bg-background"
        />
      </div>

      {/* Lista de desafios */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card/60 animate-pulse"
            />
          ))}
        </div>
      ) : filteredChallenges.length === 0 ? (
        <Surface className="p-8 rounded-3xl border-dashed border-violet-200 dark:border-violet-900/40 text-center">
          <Trophy className="h-10 w-10 text-violet-300 mx-auto mb-3" />
          <p className="font-black text-sm text-foreground">
            {search
              ? 'Nenhum desafio encontrado para a busca.'
              : 'Nenhum desafio cadastrado ainda.'}
          </p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            {search
              ? 'Ajuste o termo de busca ou limpe o filtro.'
              : 'Crie o primeiro desafio para engajar os alunos da comunidade.'}
          </p>
          {!search && (
            <Button
              onClick={openCreateModal}
              size="sm"
              className="rounded-xl font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Criar Primeiro Desafio
            </Button>
          )}
        </Surface>
      ) : (
        <div className="space-y-3">
          {filteredChallenges.map((ch) => {
            const typeInfo = CHALLENGE_TYPES.find((t) => t.value === ch.type)
            return (
              <Surface
                key={ch.id}
                className={cn(
                  'p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4',
                  ch.active !== false
                    ? 'border-violet-100 dark:border-violet-900/40 bg-card'
                    : 'border-muted bg-muted/20 opacity-75',
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-11 w-11 rounded-xl bg-violet-50 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 flex items-center justify-center text-lg shrink-0">
                    {typeInfo?.icon || '🏆'}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="text-sm font-black text-foreground truncate">
                        {ch.title || 'Desafio sem título'}
                      </strong>
                      <Badge
                        className={cn(
                          'text-[9px] font-black uppercase px-2 py-0',
                          ch.active !== false
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200'
                            : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {ch.active !== false ? 'Ativo' : 'Inativo'}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="text-[9px] font-bold border-amber-200 text-amber-700 dark:border-amber-800 dark:text-amber-300"
                      >
                        +{ch.xp_reward} XP
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      {ch.description || '—'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[10px] text-muted-foreground font-semibold">
                      <span>{typeInfo?.label || 'Geral'}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {ch.start_date ? String(ch.start_date).slice(0, 10) : '—'} até{' '}
                        {ch.end_date ? String(ch.end_date).slice(0, 10) : '—'}
                      </span>
                      <span>
                        Meta: {ch.target_value} {ch.unit_label || 'atividades'}
                      </span>
                      {ch.badge_label && (
                        <span className="inline-flex items-center gap-1 text-violet-600 dark:text-violet-300">
                          <Award className="h-3 w-3" /> {ch.badge_label}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openParticipants(ch)}
                    className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 h-9 gap-1.5"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Participantes
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleToggle(ch)}
                    className={cn(
                      'rounded-xl text-xs font-bold h-9 gap-1.5',
                      ch.active !== false
                        ? 'border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                        : 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40',
                    )}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {ch.active !== false ? 'Desativar' : 'Ativar'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditModal(ch)}
                    className="rounded-xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 h-9"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDelete(ch)}
                    className="rounded-xl text-xs font-bold border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 h-9"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </Surface>
            )
          })}
        </div>
      )}

      {/* Modal Criar/Editar Desafio */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-[24px] border-violet-200 dark:border-violet-900/60">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <Trophy className="h-5 w-5 text-violet-600" />
              {editingId ? 'Editar Desafio' : 'Criar Novo Desafio'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Defina a meta prática, o período de vigência e a recompensa em XP que será creditada
              automaticamente no resgate do aluno.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="challenge-title" className="text-xs font-black">
                Título do Desafio *
              </Label>
              <Input
                id="challenge-title"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ex: Mestre do Teclado: 5 Sessões"
                className="rounded-xl h-10"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="challenge-desc" className="text-xs font-black">
                Descrição
              </Label>
              <Textarea
                id="challenge-desc"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Explique o que o aluno precisa fazer para concluir o desafio..."
                rows={3}
                className="rounded-xl resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-black">Tipo do Desafio</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm((p) => ({ ...p, type: v as ChallengeType }))}
              >
                <SelectTrigger className="rounded-xl h-10 w-full">
                  <SelectValue placeholder="Selecionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  {CHALLENGE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.icon} {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="challenge-target" className="text-xs font-black">
                  Meta Numérica *
                </Label>
                <Input
                  id="challenge-target"
                  type="number"
                  min={1}
                  value={form.target_value}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, target_value: Number(e.target.value) || 1 }))
                  }
                  className="rounded-xl h-10"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="challenge-unit" className="text-xs font-black">
                  Unidade
                </Label>
                <Input
                  id="challenge-unit"
                  value={form.unit_label}
                  onChange={(e) => setForm((p) => ({ ...p, unit_label: e.target.value }))}
                  placeholder="sessões, dias, aulas..."
                  className="rounded-xl h-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="challenge-xp" className="text-xs font-black">
                Recompensa em XP *
              </Label>
              <Input
                id="challenge-xp"
                type="number"
                min={0}
                value={form.xp_reward}
                onChange={(e) => setForm((p) => ({ ...p, xp_reward: Number(e.target.value) || 0 }))}
                className="rounded-xl h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="challenge-badge" className="text-xs font-black">
                Selo do Desafio (badge_label)
              </Label>
              <Input
                id="challenge-badge"
                value={form.badge_label}
                onChange={(e) => setForm((p) => ({ ...p, badge_label: e.target.value }))}
                placeholder="Ex: Agilidade Teclado"
                className="rounded-xl h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="challenge-start" className="text-xs font-black">
                Data de Início
              </Label>
              <Input
                id="challenge-start"
                type="date"
                value={form.start_date}
                onChange={(e) => setForm((p) => ({ ...p, start_date: e.target.value }))}
                className="rounded-xl h-10"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="challenge-end" className="text-xs font-black">
                Data de Fim (Prazo)
              </Label>
              <Input
                id="challenge-end"
                type="date"
                value={form.end_date}
                onChange={(e) => setForm((p) => ({ ...p, end_date: e.target.value }))}
                className="rounded-xl h-10"
              />
            </div>

            <div className="sm:col-span-2 flex items-center justify-between p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/50 dark:bg-violet-950/20">
              <div className="space-y-0.5">
                <Label className="text-xs font-black">Desafio Ativo</Label>
                <p className="text-[10px] text-muted-foreground">
                  Desafios ativos aparecem imediatamente na página de Desafios da comunidade.
                </p>
              </div>
              <Switch
                checked={form.active}
                onCheckedChange={(v) => setForm((p) => ({ ...p, active: v }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              className="rounded-xl font-bold"
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="rounded-xl font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white hover:opacity-90 gap-1.5"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Salvar Alterações' : 'Criar Desafio'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Participantes */}
      <Dialog open={participantsOpen} onOpenChange={setParticipantsOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] rounded-[24px] border-violet-200 dark:border-violet-900/60 flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600" />
              Participantes — {participantsChallenge?.title || 'Desafio'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Progresso real de cada aluno inscrito neste desafio, ordenado por conclusão e avanço.
            </DialogDescription>
          </DialogHeader>

          {loadingParticipants ? (
            <div className="py-10 text-center space-y-2">
              <Loader2 className="h-6 w-6 text-violet-600 animate-spin mx-auto" />
              <p className="text-xs text-muted-foreground font-semibold">
                Carregando participantes...
              </p>
            </div>
          ) : participants.length === 0 ? (
            <div className="py-10 text-center">
              <Users className="h-8 w-8 text-violet-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-foreground">
                Nenhum participante inscrito ainda.
              </p>
              <p className="text-[10px] text-muted-foreground mt-1">
                Divulgue o desafio na comunidade para engajar os alunos.
              </p>
            </div>
          ) : (
            <ScrollArea className="flex-1 min-h-0 max-h-[55vh] pr-2">
              <div className="space-y-2.5">
                {participants.map((p) => {
                  const expandedUser = (p as any)?.expand?.user
                  const name = expandedUser?.name || 'Aluno(a)'
                  const email = expandedUser?.email || ''
                  const pct = Math.min(
                    100,
                    Math.round(
                      ((p.progress || 0) /
                        Math.max(1, Number(participantsChallenge?.target_value || 1))) *
                        100,
                    ),
                  )
                  return (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <strong className="block text-xs font-black text-foreground truncate">
                            {name}
                          </strong>
                          <span className="text-[10px] text-muted-foreground truncate block">
                            {email || 'Sem e-mail'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {p.reward_claimed && (
                            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200 text-[9px] font-black">
                              Resgatado
                            </Badge>
                          )}
                          {p.completed && !p.reward_claimed && (
                            <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-200 text-[9px] font-black">
                              Concluído
                            </Badge>
                          )}
                          <Badge
                            variant="outline"
                            className="text-[9px] font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300"
                          >
                            {p.progress || 0}/{participantsChallenge?.target_value || '—'}{' '}
                            {participantsChallenge?.unit_label || ''}
                          </Badge>
                        </div>
                      </div>
                      <Progress
                        value={pct}
                        className={cn(
                          'h-2 rounded-full bg-violet-100 dark:bg-violet-950/60',
                          p.completed && '[&>div]:bg-emerald-500',
                        )}
                      />
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
