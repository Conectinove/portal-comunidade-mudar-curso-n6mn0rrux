import React, { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  PencilLine,
  Search,
  Type,
  Loader2,
  Copy,
  ArrowDownWideNarrow,
  Sparkles,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  computeTypingTextUsage,
  deleteTypingText,
  duplicateTypingText,
  listTypingTexts,
  saveTypingText,
  type TypingTextRecord,
  type TypingTextUsage,
} from '@/services/typingTextsService'
import {
  TypingTextsAiDialog,
  type AiCreatedText,
  type AiMode,
} from '@/components/typing/TypingTextsAiDialog'
import { toast } from 'sonner'

interface TypingTextsAdminSectionProps {
  onTextsChanged?: () => void
}

const DIFFICULTY_LABELS: Record<string, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
}

const EMPTY_FORM = {
  id: '',
  title: '',
  content: '',
  difficulty: 'iniciante',
  language: 'pt-BR',
  topic: 'Textos Inspirados',
  active: true,
  order: 1,
}

interface SessionUsageRow {
  material_id?: string
  duration_seconds: number
  correct_chars: number
  wpm: number
  accuracy: number
}

const SORT_OPTIONS = [
  { key: 'usage', label: 'Mais usados' },
  { key: 'order', label: 'Ordem de exibição' },
  { key: 'title', label: 'Título (A–Z)' },
] as const

type SortKey = (typeof SORT_OPTIONS)[number]['key']

/** Gestão de textos de digitação (Admin Master / Professor) — coleção typing_texts. */
export function TypingTextsAdminSection({ onTextsChanged }: TypingTextsAdminSectionProps) {
  const [texts, setTexts] = useState<TypingTextRecord[]>([])
  const [usage, setUsage] = useState<TypingTextUsage>({})
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [topicFilter, setTopicFilter] = useState('todos')
  const [difficultyFilter, setDifficultyFilter] = useState('todas')
  const [sortBy, setSortBy] = useState<SortKey>('usage')
  const [editing, setEditing] = useState<typeof EMPTY_FORM | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [aiOpen, setAiOpen] = useState(false)
  const [aiMode, setAiMode] = useState<AiMode>('novo')
  const [aiSource, setAiSource] = useState<{
    title: string
    content: string
    difficulty: string
    topic: string
  } | null>(null)

  const load = async () => {
    setIsLoading(true)
    try {
      const list = await listTypingTexts(false)
      // Oculta fallbacks locais da gestão (não são editáveis no banco)
      setTexts(list.filter((t) => !t.id.startsWith('fallback-')))

      // Uso real: sessões confiáveis ligadas ao texto via material_id
      try {
        const rows = await pb.collection('typing_sessions').getFullList<SessionUsageRow>({
          filter: 'material_id != ""',
          fields: 'material_id,wpm,accuracy,errors,duration_seconds,correct_chars',
          requestKey: null,
        })
        setUsage(computeTypingTextUsage(rows))
      } catch (err) {
        console.warn('Erro ao calcular uso dos textos:', err)
        setUsage({})
      }
    } catch (err) {
      console.warn('Erro ao carregar textos de digitação:', err)
      setTexts([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const topics = useMemo(
    () =>
      [...new Set(texts.map((t) => t.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [texts],
  )

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let out = texts.filter((t) => {
      if (topicFilter !== 'todos' && t.topic !== topicFilter) return false
      if (difficultyFilter !== 'todas' && t.difficulty !== difficultyFilter) return false
      if (!q) return true
      return (
        t.title.toLowerCase().includes(q) ||
        t.topic.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q)
      )
    })
    out = [...out].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title)
      if (sortBy === 'usage') {
        const ua = usage[a.id]?.sessions ?? 0
        const ub = usage[b.id]?.sessions ?? 0
        if (ub !== ua) return ub - ua
      }
      return (Number(a.order) || 0) - (Number(b.order) || 0) || a.title.localeCompare(b.title)
    })
    return out
  }, [texts, usage, search, topicFilter, difficultyFilter, sortBy])

  const totalUso = useMemo(() => Object.values(usage).reduce((a, u) => a + u.sessions, 0), [usage])

  const openNew = () => setEditing({ ...EMPTY_FORM, order: texts.length + 1 })

  const openAiNovo = () => {
    setAiMode('novo')
    setAiSource(null)
    setAiOpen(true)
  }

  const openAiVariacao = (t: TypingTextRecord) => {
    setAiMode('variacao')
    setAiSource({
      title: t.title,
      content: t.content,
      difficulty: t.difficulty || 'iniciante',
      topic: t.topic || 'Textos Inspirados',
    })
    setAiOpen(true)
  }

  const handleAiCreated = async (t: AiCreatedText) => {
    await saveTypingText({
      ...EMPTY_FORM,
      ...t,
      order: texts.length + 1,
    })
    toast.success(`Texto "${t.title}" salvo na biblioteca.`)
    await load()
    onTextsChanged?.()
  }

  const openEdit = (t: TypingTextRecord) =>
    setEditing({
      id: t.id,
      title: t.title,
      content: t.content,
      difficulty: t.difficulty || 'iniciante',
      language: t.language || 'pt-BR',
      topic: t.topic || 'Textos Inspirados',
      active: t.active !== false,
      order: Number(t.order) || 1,
    })

  const handleSave = async () => {
    if (!editing) return
    if (!editing.title.trim() || !editing.content.trim()) {
      toast.error('Informe título e conteúdo do texto antes de salvar.')
      return
    }
    setIsSaving(true)
    try {
      await saveTypingText(editing)
      toast.success(editing.id ? 'Texto atualizado com sucesso.' : 'Texto criado com sucesso.')
      setEditing(null)
      await load()
      onTextsChanged?.()
    } catch (err: any) {
      console.error('Erro ao salvar texto de digitação:', err)
      toast.error(err?.message || 'Falha ao salvar o texto de digitação.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleActive = async (t: TypingTextRecord) => {
    try {
      await saveTypingText({ ...t, active: !t.active })
      toast.success(t.active ? 'Texto desativado (fora da prática).' : 'Texto reativado.')
      await load()
      onTextsChanged?.()
    } catch (err: any) {
      console.error('Erro ao alternar status do texto:', err)
      toast.error(err?.message || 'Falha ao alternar o status do texto.')
    }
  }

  const handleDuplicate = async (t: TypingTextRecord) => {
    setDuplicatingId(t.id)
    try {
      const copy = await duplicateTypingText(t.id)
      toast.success(`Texto duplicado como "${copy.title}" (inativo).`)
      await load()
      onTextsChanged?.()
    } catch (err: any) {
      console.error('Erro ao duplicar texto:', err)
      toast.error(err?.message || 'Falha ao duplicar o texto.')
    } finally {
      setDuplicatingId(null)
    }
  }

  const handleDelete = async (t: TypingTextRecord) => {
    if (!window.confirm(`Excluir definitivamente o texto "${t.title}"?`)) return
    try {
      await deleteTypingText(t.id)
      toast.success('Texto excluído.')
      await load()
      onTextsChanged?.()
    } catch (err: any) {
      console.error('Erro ao excluir texto:', err)
      toast.error(err?.message || 'Falha ao excluir o texto.')
    }
  }

  if (isLoading) {
    return <SkeletonCardRows rows={4} />
  }

  return (
    <section className="space-y-4" aria-label="Gestão de textos de digitação">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-neutral-900 dark:text-white flex items-center gap-2">
            <Type className="w-4 h-4 text-violet-600" />
            Textos de Digitação
          </h3>
          <p className="text-xs text-neutral-500 mt-0.5">
            Crie e gerencie os textos usados na prática — com uso e desempenho reais de quem já
            treinou com cada um ({totalUso} sessões registradas).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            onClick={openAiNovo}
            variant="outline"
            className="min-h-[44px] px-4 rounded-xl text-xs font-bold gap-2 border-violet-200 hover:border-violet-300 text-violet-700 dark:text-violet-300 dark:border-violet-800"
          >
            <Sparkles className="w-4 h-4" />
            <span>Gerar com IA</span>
          </Button>
          <Button
            type="button"
            onClick={openNew}
            className="min-h-[44px] px-4 rounded-xl text-xs font-bold gap-2 bg-violet-600 hover:bg-violet-700 text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Texto</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título, tema ou conteúdo..."
            className="pl-9 min-h-[44px] rounded-xl"
            aria-label="Buscar textos de digitação"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={topicFilter} onValueChange={setTopicFilter}>
            <SelectTrigger
              aria-label="Filtrar por tópico"
              className="min-h-[44px] w-auto min-w-[150px] rounded-xl text-xs font-bold"
            >
              <SelectValue placeholder="Tópico" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os tópicos</SelectItem>
              {topics.map((tp) => (
                <SelectItem key={tp} value={tp}>
                  {tp}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
            <SelectTrigger
              aria-label="Filtrar por dificuldade"
              className="min-h-[44px] w-auto min-w-[150px] rounded-xl text-xs font-bold"
            >
              <SelectValue placeholder="Dificuldade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as dificuldades</SelectItem>
              {Object.entries(DIFFICULTY_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-1.5">
            <ArrowDownWideNarrow className="w-4 h-4 text-neutral-400" aria-hidden="true" />
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
              <SelectTrigger
                aria-label="Ordenar lista de textos"
                className="min-h-[44px] w-auto min-w-[150px] rounded-xl text-xs font-bold"
              >
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((o) => (
                  <SelectItem key={o.key} value={o.key}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Type className="w-5 h-5" />}
          title={
            search || topicFilter !== 'todos' || difficultyFilter !== 'todas'
              ? 'Nenhum texto com esses filtros'
              : 'Nenhum texto cadastrado ainda'
          }
          description={
            search || topicFilter !== 'todos' || difficultyFilter !== 'todas'
              ? 'Ajuste a busca, o tópico ou a dificuldade para encontrar textos.'
              : 'Crie o primeiro texto de digitação para destravar a prática personalizada.'
          }
          action={
            search || topicFilter !== 'todos' || difficultyFilter !== 'todas' ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setTopicFilter('todos')
                  setDifficultyFilter('todas')
                }}
                className="min-h-[44px] rounded-xl text-xs font-bold gap-2"
              >
                Limpar filtros
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={openNew}
                className="min-h-[44px] rounded-xl text-xs font-bold gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>Novo Texto</span>
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((t) => {
            const u = usage[t.id]
            return (
              <div
                key={t.id}
                className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                      {t.title}
                    </p>
                    <Badge variant="outline" className="text-[10px] font-bold py-0">
                      {DIFFICULTY_LABELS[t.difficulty] || t.difficulty}
                    </Badge>
                    {t.active === false && (
                      <Badge className="text-[10px] font-bold py-0 bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
                        Inativo
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-neutral-500 truncate mt-0.5">
                    {t.topic} · {t.language} · {t.content.length} caracteres
                  </p>
                  <p className="text-[11px] text-neutral-500 mt-1 flex flex-wrap gap-x-3">
                    <span className="font-bold text-violet-600 dark:text-violet-400">
                      {u ? `${u.sessions} sessão(ões)` : 'Sem uso ainda'}
                    </span>
                    {u && <span>WPM médio: {u.avgWpm}</span>}
                    {u && <span>Precisão média: {u.avgAccuracy}%</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch
                    checked={t.active !== false}
                    onCheckedChange={() => handleToggleActive(t)}
                    aria-label={`Ativar ou desativar o texto ${t.title}`}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-0 sm:px-2.5 text-violet-600 hover:text-violet-700 border-violet-200 hover:border-violet-300"
                    onClick={() => openAiVariacao(t)}
                    disabled={duplicatingId === t.id}
                    aria-label={`Gerar variação com IA do texto ${t.title}`}
                    title="Gerar variação com IA"
                  >
                    <Sparkles className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-0 sm:px-2.5"
                    onClick={() => openEdit(t)}
                    aria-label={`Editar o texto ${t.title}`}
                    title="Editar"
                  >
                    <PencilLine className="w-4 h-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-0 sm:px-2.5"
                    onClick={() => handleDuplicate(t)}
                    disabled={duplicatingId === t.id}
                    aria-label={`Duplicar o texto ${t.title}`}
                    title="Duplicar"
                  >
                    {duplicatingId === t.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-0 sm:px-2.5 text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                    onClick={() => handleDelete(t)}
                    aria-label={`Excluir o texto ${t.title}`}
                    title="Excluir"
                  >
                    <span className="text-sm font-black">✕</span>
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Type className="w-4 h-4 text-violet-600" />
              {editing?.id ? 'Editar Texto' : 'Novo Texto de Digitação'}
            </DialogTitle>
            <DialogDescription>
              O texto fica disponível imediatamente na prática do laboratório.
            </DialogDescription>
          </DialogHeader>

          {editing && (
            <div className="space-y-4 py-1">
              <div className="space-y-1.5">
                <Label htmlFor="typing-text-title">Título</Label>
                <Input
                  id="typing-text-title"
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="Ex: Linha Guia ASDF JKLÇ"
                  className="min-h-[44px] rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="typing-text-content">Texto de prática</Label>
                <Textarea
                  id="typing-text-content"
                  value={editing.content}
                  onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  rows={6}
                  placeholder="Cole ou digite o conteúdo que o aluno vai praticar..."
                  className="rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="typing-text-difficulty">Dificuldade</Label>
                  <select
                    id="typing-text-difficulty"
                    value={editing.difficulty}
                    onChange={(e) => setEditing({ ...editing, difficulty: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 text-sm"
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="typing-text-language">Idioma</Label>
                  <select
                    id="typing-text-language"
                    value={editing.language}
                    onChange={(e) => setEditing({ ...editing, language: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 text-sm"
                  >
                    <option value="pt-BR">Português (pt-BR)</option>
                    <option value="en">Inglês (en)</option>
                    <option value="es">Espanhol (es)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="typing-text-topic">Tema / Categoria</Label>
                  <Input
                    id="typing-text-topic"
                    value={editing.topic}
                    onChange={(e) => setEditing({ ...editing, topic: e.target.value })}
                    placeholder="Ex: Fundamentos ABNT2"
                    className="min-h-[44px] rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="typing-text-order">Ordem de exibição</Label>
                  <Input
                    id="typing-text-order"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={editing.order}
                    onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) || 1 })}
                    className="min-h-[44px] rounded-xl"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 p-3">
                <div>
                  <Label htmlFor="typing-text-active" className="text-sm font-bold">
                    Ativo na prática
                  </Label>
                  <p className="text-xs text-neutral-500">
                    Textos inativos não aparecem para o aluno.
                  </p>
                </div>
                <Switch
                  id="typing-text-active"
                  checked={editing.active}
                  onCheckedChange={(v) => setEditing({ ...editing, active: v })}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
              className="min-h-[44px] rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="min-h-[44px] rounded-xl text-xs font-bold gap-2 bg-violet-600 hover:bg-violet-700 text-white"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              <span>{isSaving ? 'Salvando...' : 'Salvar Texto'}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TypingTextsAiDialog
        open={aiOpen}
        mode={aiMode}
        sourceText={aiSource}
        onClose={() => setAiOpen(false)}
        onCreated={handleAiCreated}
      />
    </section>
  )
}

export default TypingTextsAdminSection
