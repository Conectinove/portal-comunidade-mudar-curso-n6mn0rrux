import { useEffect, useRef, useState } from 'react'
import { FileUp, Loader2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import {
  createStudyMaterial as createMaterial,
  deleteStudyMaterial as deleteMaterial,
  updateStudyMaterial as updateMaterial,
} from '@/services/studyMaterialsAdmin'
import type { StudyMaterialAdminPayload } from '@/services/studyMaterialsAdmin'
import type { StudyMaterialRecord, StudyMaterialType } from '@/types/community'

const TRACK_OPTIONS = [
  'Português',
  'Matemática',
  'Redação',
  'Informática',
  'Metodologia & Rotina',
  'Geral',
]

const TYPE_OPTIONS = [
  { value: 'PDF', label: '📄 Documento / PDF (upload)' },
  { value: 'Resumo', label: '💡 Resumo (upload ou texto)' },
  { value: 'Embed', label: '🔗 Embed (YouTube / Vimeo / Forms / iframe)' },
  { value: 'HTML', label: '</> HTML / JS customizado' },
]

/**
 * Draft tipado alinhado ao StudyMaterialAdminPayload do serviço:
 * só campos obrigatórios viram required; opcionais ficam `| undefined`
 * para caber em Partial<StudyMaterialAdminPayload> sem TS2345.
 */
export type MaterialEditorDraft = Omit<
  StudyMaterialAdminPayload,
  | 'description'
  | 'external_url'
  | 'html_content'
  | 'published'
  | 'file'
  | 'is_premium'
  | 'premium_teaser'
> & {
  description?: string
  external_url?: string
  html_content?: string
  published?: boolean
  is_premium?: boolean
  premium_teaser?: string
  file?: File | null
}

const EMPTY_DRAFT: MaterialEditorDraft = {
  title: '',
  description: '',
  track: 'Geral',
  type: 'PDF',
  external_url: '',
  html_content: '',
  published: true,
  is_premium: false,
  premium_teaser: '',
  file: null,
}

function draftFromRecord(rec: StudyMaterialRecord | null): MaterialEditorDraft {
  if (!rec) return { ...EMPTY_DRAFT }
  return {
    title: rec.title || '',
    description: rec.description || '',
    track: rec.track || 'Geral',
    type: rec.type || 'PDF',
    external_url: rec.external_url || '',
    html_content: rec.html_content || '',
    published: rec.published !== false,
    is_premium: rec.is_premium === true,
    premium_teaser: rec.premium_teaser || '',
    file: null,
  }
}

export function MaterialEditorModal({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean
  editing: StudyMaterialRecord | null // null = criar novo
  onClose: () => void
  onSaved: (rec: StudyMaterialRecord, mode: 'create' | 'update' | 'delete') => void
}) {
  const { toast } = useToast()
  const [draft, setDraft] = useState<MaterialEditorDraft>(() => draftFromRecord(editing))
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (open) setDraft(draftFromRecord(editing))
  }, [open, editing])

  const set = <K extends keyof MaterialEditorDraft>(key: K, value: MaterialEditorDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }))

  const handleSave = async () => {
    if (!draft.title.trim()) {
      toast({ title: 'Informe um título para o material.', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const saved =
        editing && editing.id !== 'local-temp'
          ? await updateMaterial(editing.id, draft)
          : await createMaterial(draft)
      toast({
        title: editing ? 'Material atualizado!' : 'Material criado!',
        description: editing
          ? 'As alterações foram salvas com sucesso.'
          : 'O novo material já está disponível no portal.',
      })
      onSaved(saved, editing ? 'update' : 'create')
      onClose()
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível salvar o material. Verifique os campos e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!editing || editing.id === 'local-temp') return
    setDeleting(true)
    try {
      await deleteMaterial(editing.id)
      toast({ title: 'Material excluído.' })
      onSaved(editing, 'delete')
      onClose()
    } catch (err) {
      console.error(err)
      toast({ title: 'Não foi possível excluir o material.', variant: 'destructive' })
    } finally {
      setDeleting(false)
    }
  }

  const needsFile = draft.type === 'PDF' || draft.type === 'Resumo'
  const showsEmbed = draft.type === 'Embed'
  const showsHtml = draft.type === 'HTML'

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-3xl border-violet-200 dark:border-violet-900">
        <DialogHeader>
          <DialogTitle className="text-lg font-black">
            {editing ? 'Editar Material' : 'Novo Material'}
          </DialogTitle>
          <DialogDescription>
            Crie via upload de arquivo, URL de embed ou HTML/JS colado. Publicado = visível para
            estudantes e visitantes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="material-title">Título</Label>
            <Input
              id="material-title"
              value={draft.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Ex.: Mapa Mental — Crase em Concursos"
              autoComplete="off"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="material-description">Descrição</Label>
            <Textarea
              id="material-description"
              value={draft.description}
              onChange={(e) => set('description', e.target.value)}
              rows={2}
              placeholder="Para que serve este material? Aparece na busca."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="material-track">Trilha / Categoria</Label>
              <Select value={draft.track} onValueChange={(v) => set('track', v)}>
                <SelectTrigger id="material-track" className="w-full">
                  <SelectValue placeholder="Selecione a trilha" />
                </SelectTrigger>
                <SelectContent>
                  {TRACK_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="material-type">Tipo de conteúdo</Label>
              <Select value={draft.type} onValueChange={(v) => set('type', v as StudyMaterialType)}>
                <SelectTrigger id="material-type" className="w-full">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {needsFile && (
            <div className="space-y-1.5">
              <Label htmlFor="material-file">Arquivo (PDF, DOCX, XLSX, PPTX, imagem)</Label>
              <div className="flex items-center gap-2">
                <Input
                  ref={fileInputRef}
                  id="material-file"
                  type="file"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,image/*"
                  className="cursor-pointer"
                  onChange={(e) => set('file', e.target.files?.[0] ?? null)}
                />
                {editing?.file && !draft.file && (
                  <span className="shrink-0 text-[11px] font-bold text-muted-foreground">
                    Atual: {editing.file}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                <FileUp className="h-3 w-3" />
                Upload nativo do PocketBase — o arquivo vai direto para a coleção.
              </p>
            </div>
          )}

          {showsEmbed && (
            <div className="space-y-1.5">
              <Label htmlFor="material-embed">URL de Embed</Label>
              <Input
                id="material-embed"
                type="url"
                inputMode="url"
                value={draft.external_url}
                onChange={(e) => set('external_url', e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
              />
              <p className="text-[11px] text-muted-foreground">
                YouTube, Vimeo e Google Forms viram player embutido automaticamente; outras URLs
                renderizam em iframe genérico.
              </p>
            </div>
          )}

          {showsHtml && (
            <div className="space-y-1.5">
              <Label htmlFor="material-html">HTML / JS (colar código completo)</Label>
              <Textarea
                id="material-html"
                value={draft.html_content}
                onChange={(e) => set('html_content', e.target.value)}
                rows={8}
                className="font-mono text-xs"
                placeholder={
                  '<h2>Olá!</h2>\n<script>document.body.insertAdjacentHTML("beforeend","<p>Rodando JS inline…</p>")</script>'
                }
              />
              <p className="text-[11px] text-muted-foreground">
                Renderizado em iframe isolado (sandbox allow-scripts) — o JS não toca o portal.
              </p>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-violet-100 bg-violet-50/50 p-3 dark:border-white/10 dark:bg-white/5">
            <input
              type="checkbox"
              checked={draft.published}
              onChange={(e) => set('published', e.target.checked)}
              className="h-4 w-4 accent-violet-600"
            />
            <span className="text-xs font-bold">Publicado (visível para alunos e visitantes)</span>
          </label>

          <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
            <input
              type="checkbox"
              checked={draft.is_premium === true}
              onChange={(e) => set('is_premium', e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-amber-500"
            />
            <span className="space-y-0.5">
              <span className="block text-xs font-black text-amber-900 dark:text-amber-200">
                Exclusivo Premium 🔒
              </span>
              <span className="block text-[11px] font-medium text-amber-800/80 dark:text-amber-300/80">
                Membros comuns veem o cartão com cadeado e a chamada para virar Premium; só Premium,
                Professor e Admin Master abrem o conteúdo.
              </span>
            </span>
          </label>

          {draft.is_premium && (
            <div className="space-y-1.5">
              <Label htmlFor="material-premium-teaser">Chamada exibida para não-premium</Label>
              <Textarea
                id="material-premium-teaser"
                value={draft.premium_teaser}
                onChange={(e) => set('premium_teaser', e.target.value)}
                rows={2}
                placeholder="Ex.: Guia completo com as 12 regras de ouro da crase — desbloqueie com o Plano Premium."
              />
              <p className="text-[11px] text-muted-foreground">
                Substitui a descrição no cartão bloqueado. Deixe vazio para usar a chamada padrão.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
          {editing && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleting || saving}
              className={cn('rounded-full text-xs font-bold', deleting && 'opacity-60')}
            >
              {deleting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              )}
              Excluir
            </Button>
          )}
          <div className="flex items-center gap-2 sm:ml-auto">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="rounded-full text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="gradient-button rounded-full text-xs font-black"
            >
              {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              {editing ? 'Salvar alterações' : 'Criar material'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
