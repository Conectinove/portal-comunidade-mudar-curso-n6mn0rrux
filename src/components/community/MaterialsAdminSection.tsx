import { useId, useMemo, useState } from 'react'
import {
  ArrowDownAZ,
  ArrowDownZA,
  ArrowUpDown,
  Check,
  Download,
  Eye,
  EyeOff,
  Filter,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react'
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
import {
  DEFAULT_SORT,
  HighlightedText,
  exportMaterialsCsv,
  filterAndSortMaterials,
  filterSummaryLabel,
  getAuthorName,
  adminSortAriaLabel,
} from '@/components/community/materialsAdminHelpers'
import type { AdminSortState, SortDir } from '@/components/community/materialsAdminHelpers'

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

const TYPE_FILTERS = ['PDF', 'Resumo', 'Embed', 'HTML'] as const

const STATUS_FILTERS = [
  { id: 'todos', label: 'Todos' },
  { id: 'publicado', label: 'Publicado' },
  { id: 'oculto', label: 'Oculto' },
] as const

const SORT_OPTIONS: { id: AdminSortState['key']; label: string }[] = [
  { id: 'recent', label: 'Mais recentes' },
  { id: 'title', label: 'Título (A–Z)' },
  { id: 'type', label: 'Tipo' },
  { id: 'created', label: 'Criação' },
  { id: 'updated', label: 'Atualização' },
  { id: 'status', label: 'Status' },
]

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
  const [selectedTypes, setSelectedTypes] = useState<string[]>([])
  const [adminStatus, setAdminStatus] = useState<'todos' | 'publicado' | 'oculto'>('todos')
  const [sort, setSort] = useState<AdminSortState>(DEFAULT_SORT)
  const searchInputId = useId()

  const hiddenCount = useMemo(
    () => materials.filter((m) => m.published === false).length,
    [materials],
  )

  const filteredMaterials = useMemo(
    () => filterAndSortMaterials(materials, adminSearch, selectedTypes, adminStatus, sort),
    [materials, adminSearch, selectedTypes, adminStatus, sort],
  )

  const hasActiveFilters =
    adminSearch.trim() !== '' ||
    selectedTypes.length > 0 ||
    adminStatus !== 'todos' ||
    sort.key !== DEFAULT_SORT.key ||
    sort.dir !== DEFAULT_SORT.dir

  const clearFilters = () => {
    setAdminSearch('')
    setSelectedTypes([])
    setAdminStatus('todos')
    setSort(DEFAULT_SORT)
  }

  const toggleType = (t: string) => {
    setSelectedTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
  }

  const handleTogglePublished = async (item: StudyMaterialRecord) => {
    const nextValue = item.published === false
    setTogglingId(item.id)
    toggleStudyMaterialPublished(item)
      .then((updated) => {
        onChanged(updated, 'update')
        toast.success(
          nextValue
            ? `"${item.title}" está público — alunos voltam a ver.`
            : `"${item.title}" foi ocultado dos alunos.`,
        )
      })
      .catch((err) => {
        console.error(err)
        toast.error('Não foi possível alterar a publicação do material.')
      })
      .finally(() => setTogglingId(null))
    return
  }

  const handleEdit = (item: StudyMaterialRecord) => {
    if (item.id === 'local-temp' || item.id.startsWith('local-')) {
      toast.error('Registro local não sincronizado — recarregue a página antes de editar.')
      return
    }
    setEditing(item)
  }

  const handleExportCsv = () => {
    if (filteredMaterials.length === 0) {
      toast.error('Nenhum material na lista atual para exportar.')
      return
    }
    const ok = exportMaterialsCsv(filteredMaterials)
    if (ok) {
      toast.success(`CSV gerado com ${filteredMaterials.length} material(is).`)
    } else {
      toast.error('Não foi possível gerar o CSV.')
    }
  }

  const cycleSort = (key: AdminSortState['key']) => {
    setSort((prev) => {
      if (prev.key === key) {
        return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
      }
      // default "natural" ao escolher uma coluna nova
      const naturalDir: SortDir = key === 'status' ? 'asc' : key === 'title' ? 'asc' : 'desc'
      return { key, dir: naturalDir }
    })
  }

  const q = adminSearch.trim()

  return (
    <Surface className="overflow-hidden border border-violet-300 dark:border-violet-800 p-4 sm:p-5 space-y-4">
      {/* Cabeçalho */}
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
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={handleExportCsv}
            disabled={filteredMaterials.length === 0}
            variant="outline"
            className="rounded-full text-xs font-black shadow-sm"
          >
            <Download className="mr-1.5 h-4 w-4" />
            Exportar CSV
          </Button>
          <Button
            onClick={() => {
              setEditing(null)
              setEditorOpen(true)
            }}
            className="gradient-button rounded-full text-xs font-black shadow-sm"
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Novo Material
          </Button>
        </div>
      </div>

      {/* Busca + filtros + ordenação */}
      {materials.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <label htmlFor={searchInputId} className="sr-only">
                Buscar material por título, descrição, conteúdo ou autor
              </label>
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id={searchInputId}
                type="search"
                enterKeyHint="search"
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                placeholder="Buscar por título, descrição, conteúdo ou autor…"
                className="rounded-2xl pl-10 pr-9 text-xs h-10 bg-background font-semibold"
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

            {/* Ordenação */}
            <div className="flex items-center gap-2">
              <ArrowUpDown className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-black text-muted-foreground uppercase">Ordenar:</span>
              <div className="flex flex-wrap items-center gap-1">
                {SORT_OPTIONS.map((opt) => {
                  const isActive = sort.key === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-label={adminSortAriaLabel(opt.label, isActive ? sort.dir : 'asc')}
                      onClick={() => cycleSort(opt.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition',
                        isActive
                          ? 'bg-white text-violet-700 shadow-sm dark:bg-card dark:text-violet-300'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {opt.label}
                      {isActive &&
                        (sort.dir === 'asc' ? (
                          <ArrowDownZA className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ArrowDownAZ className="h-3.5 w-3.5" aria-hidden="true" />
                        ))}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Filtros de tipo (multi-seleção) + status */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-black text-muted-foreground uppercase">Tipo:</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {TYPE_FILTERS.map((t) => {
                  const active = selectedTypes.includes(t)
                  return (
                    <button
                      key={t}
                      type="button"
                      role="switch"
                      aria-checked={active}
                      aria-pressed={active}
                      onClick={() => toggleType(t)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-extrabold transition',
                        active
                          ? 'border-violet-400 bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300'
                          : 'border-violet-200 bg-white text-muted-foreground hover:text-foreground dark:border-white/10 dark:bg-card',
                      )}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                      {t === 'todos' ? 'Todos' : (TYPE_BADGES[t]?.label ?? t)}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-muted-foreground uppercase">Status:</span>
              <div className="flex items-center rounded-2xl bg-violet-50 p-1 dark:bg-white/5">
                {STATUS_FILTERS.map((s) => (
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

            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground">
                {filterSummaryLabel(filteredMaterials.length, materials.length)}
              </span>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="rounded-full text-xs font-bold text-muted-foreground"
                >
                  <X className="mr-1 h-3.5 w-3.5" />
                  Limpar filtros
                </Button>
              )}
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
            const authorName = getAuthorName(item)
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
                    <span className="truncate text-sm font-bold text-foreground">
                      <HighlightedText text={item.title} query={q} />
                    </span>
                    {isHidden && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                        Oculto dos alunos
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {item.track}
                    {item.description ? (
                      <>
                        {' · '}
                        <HighlightedText text={item.description} query={q} />
                      </>
                    ) : null}
                    {authorName ? ` · ${authorName}` : ''}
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
