import { useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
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
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  LayoutTemplate,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { type CatalogCourseRecord, SlugConflictError } from '@/services/catalogAdmin'
import { type CatalogAdminState } from '@/hooks/usePortalTemplates'

export interface CatalogCourseFormValues {
  title: string
  slug: string
  description: string
  category: string
  course_cover: string
  is_published: boolean
  is_destaque_home: boolean
}

const EMPTY_FORM: CatalogCourseFormValues = {
  title: '',
  slug: '',
  description: '',
  category: '',
  course_cover: '',
  is_published: true,
  is_destaque_home: false,
}

function courseToForm(course: CatalogCourseRecord): CatalogCourseFormValues {
  return {
    title: course.title || '',
    slug: course.slug || '',
    description: course.description || '',
    category: course.category || '',
    course_cover: course.course_cover || '',
    is_published: course.is_published !== false,
    is_destaque_home: course.is_destaque_home === true,
  }
}

interface CatalogAdminTabProps {
  admin: CatalogAdminState
}

/**
 * Aba "Catálogo" do AdvancedEditorDrawer (CtLabs): CRUD completo dos cursos
 * exibidos no hub /catalogo — editar, inserir, duplicar, excluir, reordenar
 * (up/down persistindo sort_order) e switches inline de publicado/destaque.
 * Visível apenas para Admin Master (gate feito no drawer).
 */
export function CatalogAdminTab({ admin }: CatalogAdminTabProps) {
  const [form, setForm] = useState<CatalogCourseFormValues>(EMPTY_FORM)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<CatalogCourseRecord | null>(null)
  const [duplicateTarget, setDuplicateTarget] = useState<CatalogCourseRecord | null>(null)

  const startCreate = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
    setFormOpen(true)
  }

  const startEdit = (course: CatalogCourseRecord) => {
    setForm(courseToForm(course))
    setEditingId(course.id)
    setFormOpen(true)
  }

  const submitForm = async () => {
    if (!form.title.trim()) {
      toast.error('Informe o título do curso.')
      return
    }
    setIsSaving(true)
    try {
      if (editingId) {
        await admin.update(editingId, form)
      } else {
        await admin.create(form)
      }
      setFormOpen(false)
      setEditingId(null)
    } catch (err) {
      if (err instanceof SlugConflictError) {
        const ok = window.confirm(`${err.message}\n\nUsar o slug "${err.candidateSlug}"?`)
        if (ok) {
          try {
            await admin.update(editingId!, {
              ...form,
              slug: err.candidateSlug,
            })
            setFormOpen(false)
            setEditingId(null)
          } catch {
            toast.error('Não foi possível salvar o curso com o slug alternativo.')
          }
        }
      } else {
        toast.error('Erro ao salvar o curso. Verifique os campos e tente novamente.')
      }
    } finally {
      setIsSaving(false)
    }
  }

  const confirmDuplicate = async () => {
    if (!duplicateTarget) return
    try {
      await admin.duplicate(duplicateTarget)
    } catch (err) {
      if (err instanceof SlugConflictError) {
        const ok = window.confirm(`${err.message}\n\nDuplicar com o slug "${err.candidateSlug}"?`)
        if (ok) {
          try {
            await admin.duplicate(duplicateTarget, {
              force: true,
              candidateSlug: err.candidateSlug,
            })
          } catch {
            toast.error('Não foi possível duplicar o curso.')
          }
        }
      } else {
        toast.error('Não foi possível duplicar o curso.')
      }
    } finally {
      setDuplicateTarget(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await admin.remove(deleteTarget)
    } catch {
      toast.error('Não foi possível excluir o curso.')
    } finally {
      setDeleteTarget(null)
    }
  }

  const moveCourse = async (index: number, direction: -1 | 1) => {
    const ordered = [...admin.courses]
    const target = index + direction
    if (target < 0 || target >= ordered.length) return
    ;[ordered[index], ordered[target]] = [ordered[target], ordered[index]]
    await admin.reorder(ordered.map((c) => c.id))
  }

  const toggleField = async (
    course: CatalogCourseRecord,
    field: 'is_published' | 'is_destaque_home',
  ) => {
    const currentValue =
      field === 'is_published' ? course.is_published !== false : course.is_destaque_home === true
    try {
      await admin.update(course.id, { [field]: !currentValue })
    } catch (err) {
      if (err instanceof SlugConflictError) return
      toast.error('Não foi possível atualizar o curso.')
    }
  }

  const rows = useMemo(() => admin.courses, [admin.courses])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-neutral-900 dark:text-white flex items-center gap-2">
            <LayoutTemplate className="w-4 h-4 text-violet-600" />
            Cursos do catálogo
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Edite, insira, duplique ou remova os cursos exibidos no hub. Use as setas para
            reordenar.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => void admin.refresh()}>
            <RefreshCw className="w-3.5 h-3.5" />
            Atualizar
          </Button>
          <Button type="button" size="sm" onClick={startCreate}>
            <Plus className="w-3.5 h-3.5" />
            Inserir curso
          </Button>
        </div>
      </div>

      {admin.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-neutral-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          Carregando cursos…
        </div>
      ) : admin.error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300">
          {admin.error}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center text-sm text-neutral-500">
          Nenhum curso no catálogo ainda. Use "Inserir curso" para criar o primeiro.
        </div>
      ) : (
        <ul className="space-y-2">
          {rows.map((course, index) => (
            <li
              key={course.id}
              className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 flex flex-col sm:flex-row sm:items-center gap-3"
            >
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Mover ${course.title} para cima`}
                  disabled={index === 0}
                  onClick={() => void moveCourse(index, -1)}
                  className="h-7 w-7"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Mover ${course.title} para baixo`}
                  disabled={index === rows.length - 1}
                  onClick={() => void moveCourse(index, 1)}
                  className="h-7 w-7"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </Button>
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-neutral-900 dark:text-white truncate flex items-center gap-1.5">
                  {course.title}
                  {course.is_destaque_home === true && (
                    <Star
                      className="w-3.5 h-3.5 text-amber-500 fill-amber-400"
                      aria-hidden="true"
                    />
                  )}
                </p>
                <p className="text-xs text-neutral-500 truncate">
                  /{course.slug}
                  {course.category ? ` · ${course.category}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  <Switch
                    checked={course.is_published !== false}
                    onCheckedChange={() => void toggleField(course, 'is_published')}
                    aria-label={`Alternar publicação de ${course.title}`}
                  />
                  {course.is_published !== false ? (
                    <Eye className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
                  )}
                </label>
                <label className="flex items-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-neutral-300">
                  <Switch
                    checked={course.is_destaque_home === true}
                    onCheckedChange={() => void toggleField(course, 'is_destaque_home')}
                    aria-label={`Alternar destaque de ${course.title}`}
                  />
                  <Star className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                </label>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar ${course.title}`}
                    onClick={() => startEdit(course)}
                    className="h-7 w-7"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Duplicar ${course.title}`}
                    onClick={() => setDuplicateTarget(course)}
                    className="h-7 w-7"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir ${course.title}`}
                    onClick={() => setDeleteTarget(course)}
                    className="h-7 w-7 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Modal Inserir/Editar curso */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Editar curso' : 'Inserir curso'}</DialogTitle>
            <DialogDescription>
              Os campos abaixo alimentam o card do curso no hub /catalogo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-1">
            <div className="grid gap-1.5">
              <Label htmlFor="catalog-course-title">Título</Label>
              <Input
                id="catalog-course-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Ex.: Redação 1000"
                autoComplete="off"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="catalog-course-slug">Slug</Label>
              <Input
                id="catalog-course-slug"
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="gerado a partir do título se vazio"
                autoComplete="off"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="catalog-course-description">Descrição</Label>
              <Input
                id="catalog-course-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Resumo exibido no card"
                autoComplete="off"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label htmlFor="catalog-course-category">Categoria</Label>
                <Input
                  id="catalog-course-category"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  placeholder="Ex.: Redação"
                  autoComplete="off"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="catalog-course-cover">Thumb (URL)</Label>
                <Input
                  id="catalog-course-cover"
                  value={form.course_cover}
                  onChange={(e) => setForm((f) => ({ ...f, course_cover: e.target.value }))}
                  placeholder="https://…"
                  type="url"
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="flex items-center gap-6 pt-1">
              <label className="flex items-center gap-2 text-sm font-bold text-neutral-700 dark:text-neutral-200">
                <Switch
                  checked={form.is_published}
                  onCheckedChange={(checked) => setForm((f) => ({ ...f, is_published: checked }))}
                  aria-label="Curso publicado"
                />
                Publicado
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-neutral-700 dark:text-neutral-200">
                <Switch
                  checked={form.is_destaque_home}
                  onCheckedChange={(checked) =>
                    setForm((f) => ({ ...f, is_destaque_home: checked }))
                  }
                  aria-label="Curso em destaque"
                />
                Destaque
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void submitForm()} disabled={isSaving}>
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {editingId ? 'Salvar alterações' : 'Criar curso'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir curso do catálogo?</AlertDialogTitle>
            <AlertDialogDescription>
              O curso "{deleteTarget?.title}" será removido do hub. Esta ação pede confirmação e
              pode ser revertida reativando o curso, quando o backend suportar exclusão suave.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              onClick={(e) => {
                e.preventDefault()
                void confirmDelete()
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de duplicação */}
      <AlertDialog
        open={duplicateTarget !== null}
        onOpenChange={(open) => !open && setDuplicateTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Duplicar curso?</AlertDialogTitle>
            <AlertDialogDescription>
              Uma cópia de "{duplicateTarget?.title}" será criada com o sufixo "(cópia)" e um novo
              slug. Se o slug já existir, você poderá confirmar um alternativo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void confirmDuplicate()
              }}
            >
              Duplicar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
