import { useId, useMemo, useState } from 'react'
import { Eye, EyeOff, Filter, Pencil, Plus, Search, ShieldCheck, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { EmptyState, Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import { MaterialEditorModal } from '@/components/community/MaterialEditorModal'
import { MaterialViewerBody } from '@/components/community/MaterialViewer'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { fileUrl } from '@/services/community'
import { toggleStudyMaterialPublished } from '@/services/studyMaterialsAdmin'
import type { StudyMaterialRecord } from '@/types/community'

const TYPE_BADGES: Record<string, { label: string; className: string }> = {
  PDF: {
    label: '📄 PDF',
    className: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
  Resumo: {
    label: '💡 Resumo',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  Embed: {
    label: '🔗 Embed',
    className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
  },
  HTML: {
    label: '</> HTML/JS',
    className: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  },
}

/**
 * Seção de administração do portal /comunidade/materiais.
 * Renderizada SOMENTE para quem tem canCreateContent (admin_master/professor),
 * mesmo gate do editor avançado de posts. Reaproveita os modais já escritos
 * (MaterialEditorModal / MaterialViewerBody) — nada duplicado.
 */
export function MaterialsAdminSection({
  materials,
  onChanged,
}: {
  materials: StudyMaterialRecord[]
  onChanged: (rec: StudyMaterialRecord, mode: 'create' | 'update' | 'delete') => void
}) {
  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<StudyMaterialRecord | null>(null)
  const [viewerMaterial, setViewerMaterial] = useState<StudyMaterialRecord | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Filtros da gestão (client-side — o painel já recebe a lista completa da página)
  const [adminSearch, setAdminSearch] = useState('')
  const [adminType, setAdminType] = useState<string>('todos')
  const [adminStatus, setAdminStatus] = useState<'todos' | 'publicado' | 'oculto'>('todos')
  const searchInputId = useId()

  const hiddenCount = useMemo(
    () => materials.filter((m) => m.published === false).length,
    [materials],
  )

  const hasActiveFilters =
    adminSearch.trim() !== '' || adminType !== 'todos' || adminStatus !== 'todos'

  const clearFilters = () => {
    setAdminSearch('')
    setAdminType('todos')
    setAdminStatus('todos')
  }

  const filteredMaterials = useMemo(() => {
    const q = adminSearch.trim().toLowerCase()
    return materials.filter((m) => {
      if (q && !m.title.toLowerCase().includes(q)) return false
      if (adminType !== 'todos' && m.type !== adminType) return false
      if (adminStatus === 'publicado' && m.published === false) return false
      if (adminStatus === 'oculto' && m.published !== false) return false
      return true
    })
  }, [materials, adminSearch, adminType, adminStatus])

  const handleTogglePublished = async (item: StudyMaterialRecord) => {
    const nextValue = item.published === false
    setTogglingId(item.id)
    try {
      const updated = await toggleStudyMaterialPublished(item)
      onChanged(updated, 'update')
      toast.success(
        nextValue
          ? `"${item.title}" está público — alunos voltam a ver.`
          : `"${item.title}" foi ocultado dos alunos.`,
      )
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível alterar a publicação do material.')
    } finally {
      setTogglingId(null)
    }
  }

  const handleEdit = (item: StudyMaterialRecord) => {
    if (item.id === 'local-temp' || item.id.startsWith('local-')) {
      toast.error('Registro local não sincronizado — recarregue a página antes de editar.')
      return
    }
    setEditing(item)
  }

  return (
    <Surface className="overflow-hidden border border-violet-300 dark:border-violet-800 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-sm">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div>
            <h2 className="text-sm font-black text-foreground">Painel do Admin — Materiais</h2>
            <p className="text-xs text-muted-foreground">
              Criar, editar, publicar ou ocultar materiais (Embed, HTML/JS, PDF e Resumo).{' '}
              {hiddenCount > 0 && (
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {hiddenCount} oculto(s) dos alunos.
                </span>
              )}
            </p>
          </div>
        </div>
        <Button
          onClick={() => {
            setEditing(null)
            setEditorOpen(true)
          }}
          className="gradient-button rounded-full text-xs font-black shadow-sm shrink-0"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Material
        </Button>
      </div>

      {/* Busca e filtros da gestão */}
      {materials.length > 0 && (
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <label htmlFor={searchInputId} className="sr-only">
              Buscar material por título
            </label>
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={searchInputId}
              type="search"
              enterKeyHint="search"
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              placeholder="Buscar material por título…"
              className="rounded-2xl pl-10 text-xs h-10 bg-background font-semibold"
            />
            {adminSearch && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setAdminSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-black text-muted-foreground uppercase">Tipo:</span>
              <div className="flex items-center rounded-2xl bg-violet-50 p-1 dark:bg-white/5">
                {(['todos', 'PDF', 'Resumo', 'Embed', 'HTML'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setAdminType(t)}
                    className={cn(
                      'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                      adminType === t
                        ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t === 'todos' ? 'Todos' : (TYPE_BADGES[t]?.label ?? t)}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-muted-foreground uppercase">Status:</span>
              <div className="flex items-center rounded-2xl bg-violet-50 p-1 dark:bg-white/5">
                {(
                  [
                    { id: 'todos', label: 'Todos' },
                    { id: 'publicado', label: 'Publicado' },
                    { id: 'oculto', label: 'Oculto' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setAdminStatus(s.id)}
                    className={cn(
                      'rounded-xl px-3 py-1.5 text-xs font-extrabold transition',
                      adminStatus === s.id
                        ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {materials.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-violet-200 p-4 text-center text-xs text-muted-foreground dark:border-white/10">
          Nenhum material cadastrado ainda — crie o primeiro com "Novo Material".
        </p>
      ) : hasActiveFilters && filteredMaterials.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" />}
          title="Nenhum material encontrado com esses filtros"
          description="Tente outro termo de busca ou ajuste os filtros de tipo e status."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={clearFilters}
              className="rounded-full text-xs font-bold"
            >
              Limpar filtros
            </Button>
          }
        />
      ) : (
        <ul className="divide-y divide-violet-100 dark:divide-white/10">
          {filteredMaterials.map((item) => {
            const badge = TYPE_BADGES[item.type] ?? TYPE_BADGES.PDF
            const isHidden = item.published === false
            const isBusy = togglingId === item.id
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-black ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <span className="truncate text-sm font-bold text-foreground">{item.title}</span>
                    {isHidden && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        Oculto dos alunos
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {item.track}
                    {item.description ? ` · ${item.description}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setViewerMaterial(item)}
                    className="rounded-full text-xs font-bold"
                    title="Pré-visualizar como aluno vê"
                  >
                    <Eye className="mr-1 h-3.5 w-3.5" />
                    Ver
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(item)}
                    disabled={isBusy}
                    className="rounded-full text-xs font-bold"
                  >
                    <Pencil className="mr-1 h-3.5 w-3.5" />
                    Editar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTogglePublished(item)}
                    disabled={isBusy}
                    className="rounded-full text-xs font-bold"
                    title={isHidden ? 'Publicar (aluno volta a ver)' : 'Ocultar dos alunos'}
                  >
                    {isHidden ? (
                      <EyeOff className="mr-1 h-3.5 w-3.5" />
                    ) : (
                      <Eye className="mr-1 h-3.5 w-3.5" />
                    )}
                    {isHidden ? 'Publicar' : 'Ocultar'}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <MaterialEditorModal
        open={editorOpen}
        editing={editing}
        onClose={() => setEditorOpen(false)}
        onSaved={onChanged}
      />

      <Dialog open={Boolean(viewerMaterial)} onOpenChange={(o) => !o && setViewerMaterial(null)}>
        <DialogContent className="max-w-4xl w-[95vw] h-[85vh] max-h-[88vh] flex flex-col p-0 overflow-hidden rounded-3xl border-violet-200 dark:border-violet-900">
          <DialogHeader className="border-b border-violet-100 p-4 dark:border-white/10 shrink-0">
            <DialogTitle className="text-sm font-black">
              Pré-visualização · {viewerMaterial?.title}
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            {viewerMaterial && (
              <MaterialViewerBody
                material={{
                  title: viewerMaterial.title,
                  file: viewerMaterial.file,
                  fileUrl: fileUrl(viewerMaterial, viewerMaterial.file),
                  external_url: viewerMaterial.external_url,
                  html_content: viewerMaterial.html_content,
                }}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Surface>
  )
}
