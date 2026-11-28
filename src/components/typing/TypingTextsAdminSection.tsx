import React, { useEffect, useMemo, useState } from 'react'
import { Plus, PencilLine, Search, Type, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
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
  deleteTypingText,
  listTypingTexts,
  saveTypingText,
  type TypingTextRecord,
} from '@/services/typingTextsService'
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

/** Gestão de textos de digitação (Admin Master / Professor) — coleção typing_texts. */
export function TypingTextsAdminSection({ onTextsChanged }: TypingTextsAdminSectionProps) {
  const [texts, setTexts] = useState<TypingTextRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<typeof EMPTY_FORM | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const load = async () => {
    setIsLoading(true)
    try {
      const list = await listTypingTexts(false)
      // Oculta fallbacks locais da gestão (não são editáveis no banco)
      setTexts(list.filter((t) => !t.id.startsWith('fallback-')))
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return texts
    return texts.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.topic.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q),
    )
  }, [texts, search])

  const openNew = () => setEditing({ ...EMPTY_FORM, order: texts.length + 1 })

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
            Crie e gerencie os textos usados na prática do laboratório.
          </p>
        </div>
        <Button
          type="button"
          onClick={openNew}
          className="min-h-[44px] px-4 rounded-xl text-xs font-bold gap-2 bg-violet-600 hover:bg-violet-700 text-white"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Texto</span>
        </Button>
      </div>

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

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Type className="w-5 h-5" />}
          title={search ? 'Nenhum texto encontrado' : 'Nenhum texto cadastrado ainda'}
          description={
            search
              ? 'Ajuste a busca ou crie um novo texto de prática.'
              : 'Crie o primeiro texto de digitação para destravar a prática personalizada.'
          }
          action={
            search ? undefined : (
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
          {filtered.map((t) => (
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
                  className="min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] p-0 sm:px-2.5 text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                  onClick={() => handleDelete(t)}
                  aria-label={`Excluir o texto ${t.title}`}
                  title="Excluir"
                >
                  <span className="text-sm font-black">✕</span>
                </Button>
              </div>
            </div>
          ))}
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
    </section>
  )
}

export default TypingTextsAdminSection
