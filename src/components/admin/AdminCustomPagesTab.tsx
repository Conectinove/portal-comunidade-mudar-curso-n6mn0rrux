import { useEffect, useMemo, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { SkeletonCardRows, ErrorState, EmptyState } from '@/components/design/PortalPrimitives'
import { CARD_BASE, TRANSITION } from '@/lib/designTokens'
import { cn } from '@/lib/utils'
import {
  Globe,
  Plus,
  Trash2,
  Edit2,
  Search,
  RefreshCw,
  LayoutGrid,
  FileText,
  ExternalLink,
  Code2,
  Clock,
  Eye,
  Blocks,
} from 'lucide-react'
import {
  type PortalCustomPage,
  type PortalCustomPageMode,
  type PortalCustomPageCreateInput,
  listPortalCustomPages,
  createPortalCustomPage,
  updatePortalCustomPage,
  setPortalCustomPageStatus,
  deletePortalCustomPage,
  normalizePageSlug,
  getEffectiveStatus,
  normalizeBlocks,
  type PortalCustomBlock,
} from '@/services/portalCustomPagesService'
import { PortalCustomBlocksEditor } from '@/components/portais/PortalCustomBlocksEditor'

const PORTAL_OPTIONS = [
  { value: '', label: 'Todos os portais' },
  { value: 'portais', label: 'Hub de Portais (/portais)' },
  { value: 'vendas', label: 'Portais de Vendas' },
  { value: 'catalogo', label: 'Catálogo' },
  { value: 'comunidade', label: 'Comunidade' },
]

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'published', label: 'Publicadas' },
  { value: 'scheduled', label: 'Agendadas' },
  { value: 'draft', label: 'Rascunhos' },
]

const MODE_OPTIONS: { value: PortalCustomPageMode; label: string; hint: string }[] = [
  { value: 'embed', label: 'Embed / iframe', hint: 'URL de um site ou app incorporado' },
  { value: 'external', label: 'Link externo', hint: 'Abre o destino em nova aba' },
  { value: 'html_iframe', label: 'HTML com iframe', hint: 'Cole o HTML com <iframe src=…>' },
  {
    value: 'blocks',
    label: 'Página por blocos',
    hint: 'Monte com texto, título, imagem, botão, divisor e embed',
  },
]

const MODE_LABELS: Record<PortalCustomPageMode, string> = {
  embed: 'Embed / iframe',
  external: 'Link externo',
  html_iframe: 'HTML com iframe',
  blocks: 'Página por blocos',
}

interface PageForm {
  name: string
  slug: string
  mode: PortalCustomPageMode
  source_url: string
  raw_html: string
  description: string
  portal: string
  status: 'draft' | 'published'
  scheduled_at: string
  blocks: PortalCustomBlock[]
}

/** Converte a data do banco para o formato aceito por <input type="datetime-local">. */
const toDatetimeLocal = (value?: string | null): string => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Badge de status efetivo (rascunho/agendada/publicada) reutilizado na lista. */
const StatusBadge: React.FC<{ page: PortalCustomPage }> = ({ page }) => {
  const eff = getEffectiveStatus(page)
  const cls =
    eff === 'published'
      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold'
      : eff === 'scheduled'
        ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[10px] font-bold'
        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-[10px] font-bold'
  const label = eff === 'published' ? 'Publicada' : eff === 'scheduled' ? 'Agendada' : 'Rascunho'
  return <Badge className={cls}>{label}</Badge>
}

const EMPTY_FORM: PageForm = {
  name: '',
  slug: '',
  mode: 'embed',
  source_url: '',
  raw_html: '',
  description: '',
  portal: 'portais',
  status: 'draft',
  scheduled_at: '',
  blocks: [],
}

/**
 * Aba "Páginas Personalizadas" do Admin (/comunidade/admin, exclusiva Admin
 * Master): CRUD completo da coleção portal_custom_pages — criar, editar,
 * publicar/despublicar e excluir, com busca, filtros e estados do design
 * system (SkeletonCardRows / ErrorState / EmptyState). Páginas publicadas
 * ficam acessíveis publicamente em /paginas/:slug.
 */
export const AdminCustomPagesTab: React.FC = () => {
  const [pages, setPages] = useState<PortalCustomPage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [portalFilter, setPortalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [pageToDelete, setPageToDelete] = useState<PortalCustomPage | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  // Modal de criar/editar
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<PageForm>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const load = async () => {
    setIsLoading(true)
    setError(null)
    try {
      setPages(await listPortalCustomPages())
    } catch (err: any) {
      console.warn('[AdminCustomPagesTab] Falha ao carregar páginas:', err)
      setError(err?.message || 'Não foi possível listar as páginas personalizadas.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const openCreate = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setEditorOpen(true)
  }

  const openEdit = (page: PortalCustomPage) => {
    setEditingId(page.id)
    setForm({
      name: page.name,
      slug: page.slug,
      mode: page.mode,
      source_url: page.source_url,
      raw_html: page.raw_html || '',
      description: page.description || '',
      portal: page.portal || 'portais',
      status: page.status,
      scheduled_at: toDatetimeLocal(page.scheduled_at),
      blocks: normalizeBlocks(page.blocks),
    })
    setFormError(null)
    setEditorOpen(true)
  }

  const slugPreview = useMemo(
    () => normalizePageSlug(form.slug || form.name),
    [form.slug, form.name],
  )

  const handleSave = async () => {
    if (!form.name.trim()) {
      setFormError('Informe o nome da página.')
      return
    }
    if (form.mode === 'blocks' && form.blocks.length === 0) {
      setFormError('Adicione pelo menos um bloco à página (ou escolha outro tipo de conteúdo).')
      return
    }
    if (
      form.mode !== 'blocks' &&
      form.mode !== 'external' &&
      !form.source_url.trim() &&
      !form.raw_html.trim()
    ) {
      setFormError('Informe o endereço de incorporação (URL) ou o HTML com iframe.')
      return
    }
    if (form.mode === 'external' && !form.source_url.trim()) {
      setFormError('Informe o link externo da página.')
      return
    }
    setFormError(null)
    setIsSaving(true)
    try {
      const payload: PortalCustomPageCreateInput = {
        name: form.name,
        slug: normalizePageSlug(form.slug || form.name),
        mode: form.mode,
        source_url: form.source_url.trim(),
        raw_html: form.raw_html,
        description: form.description.trim(),
        portal: form.portal,
        status: form.status,
        scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : '',
        blocks: form.mode === 'blocks' ? form.blocks : [],
      }
      if (editingId) {
        await updatePortalCustomPage(editingId, payload)
        toast({
          title: 'Página atualizada!',
          description: 'As mudanças já valem no endereço público /paginas/' + payload.slug,
        })
      } else {
        await createPortalCustomPage(payload)
        toast({
          title: form.status === 'published' ? 'Página publicada!' : 'Rascunho criado!',
          description:
            form.status === 'published'
              ? `Ela já está acessível em /paginas/${payload.slug}`
              : `Publique quando quiser — o endereço público será /paginas/${payload.slug}`,
        })
      }
      setEditorOpen(false)
      await load()
    } catch (err: any) {
      const message = err?.message || 'Falha ao salvar a página.'
      setFormError(
        /unique|slug/i.test(message)
          ? 'Já existe uma página com esse endereço (slug). Escolha outro.'
          : message,
      )
    } finally {
      setIsSaving(false)
    }
  }

  const handleTogglePublish = async (page: PortalCustomPage) => {
    const nextStatus = page.status === 'published' ? 'draft' : 'published'
    setBusyId(page.id)
    try {
      await setPortalCustomPageStatus(page.id, nextStatus)
      toast({
        title: nextStatus === 'published' ? 'Página publicada!' : 'Página despublicada',
        description:
          nextStatus === 'published'
            ? `A página agora está acessível em /paginas/${page.slug}`
            : 'A página voltou para rascunho e não é mais acessível publicamente.',
      })
      await load()
    } catch (err: any) {
      toast({
        title: 'Erro ao alterar status',
        description: err?.message || 'Falha ao atualizar o status da página.',
        variant: 'destructive',
      })
    } finally {
      setBusyId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!pageToDelete) return
    setIsDeleting(true)
    try {
      await deletePortalCustomPage(pageToDelete.id)
      toast({
        title: 'Página excluída',
        description: `/paginas/${pageToDelete.slug} foi removida do portal.`,
      })
      setPageToDelete(null)
      await load()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Falha ao excluir a página.',
        variant: 'destructive',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const publishedCount = pages.filter((p) => getEffectiveStatus(p) === 'published').length
  const scheduledCount = pages.filter((p) => getEffectiveStatus(p) === 'scheduled').length
  const draftCount = pages.length - publishedCount - scheduledCount

  const filtered = pages.filter((p) => {
    const query = search.toLowerCase().trim()
    const matchesQuery =
      !query ||
      p.name.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query) ||
      p.slug.toLowerCase().includes(query)
    const matchesPortal = !portalFilter || p.portal === portalFilter
    const matchesStatus =
      !statusFilter ||
      getEffectiveStatus(p) === (statusFilter as 'draft' | 'published' | 'scheduled')
    return matchesQuery && matchesPortal && matchesStatus
  })

  return (
    <div className="space-y-4" aria-label="Páginas personalizadas do portal">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="text-sm font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-violet-600" />
            Páginas Personalizadas
          </h3>
          <Badge className="bg-violet-600 text-white text-[10px] font-black">
            {publishedCount} publicadas · {scheduledCount} agendadas · {draftCount} rascunhos
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void load()}
            disabled={isLoading}
            className="h-8 w-8 p-0 text-zinc-500 hover:text-violet-600"
            aria-label="Recarregar lista de páginas"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={openCreate}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-3 rounded-xl gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Página
          </Button>
        </div>
      </div>

      {/* Busca + Filtros */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_auto] gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, descrição ou rota…"
            aria-label="Buscar páginas personalizadas"
            className="pl-10 h-10 rounded-xl text-xs bg-white dark:bg-zinc-900"
          />
        </div>
        <select
          value={portalFilter}
          onChange={(e) => setPortalFilter(e.target.value)}
          aria-label="Filtrar por portal"
          className="h-10 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-500"
        >
          {PORTAL_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filtrar por status"
          className="h-10 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-500"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Conteúdo: loading / erro / vazio / lista */}
      {isLoading ? (
        <SkeletonCardRows rows={4} />
      ) : error ? (
        <ErrorState
          title="Não foi possível carregar as páginas"
          description={error}
          onRetry={() => void load()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-8 h-8 text-zinc-400" />}
          title={
            pages.length === 0
              ? 'Nenhuma página personalizada criada ainda'
              : 'Nenhuma página encontrada com os filtros atuais'
          }
          description={
            pages.length === 0
              ? 'Crie a primeira página com embed, link externo ou HTML com iframe. Ela nasce como rascunho e vira pública em /paginas/:slug quando publicada.'
              : 'Ajuste a busca ou limpe os filtros de portal e status.'
          }
          action={
            pages.length === 0 ? (
              <Button
                type="button"
                size="sm"
                onClick={openCreate}
                className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-3 rounded-xl gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar primeira página
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {filtered.map((page) => (
            <div
              key={page.id}
              className={cn(
                'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900/70 hover:bg-violet-50/40 dark:hover:bg-violet-950/10',
                TRANSITION,
              )}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100 truncate">
                    {page.name}
                  </h4>
                  <StatusBadge page={page} />
                  {getEffectiveStatus(page) === 'scheduled' && page.scheduled_at && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-600 dark:text-sky-400">
                      <Clock className="w-3 h-3" />
                      {new Date(page.scheduled_at).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-500">
                    <Eye className="w-3 h-3" />
                    {page.views} views · {page.unique_visitors} únicos
                  </span>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                    {MODE_LABELS[page.mode]}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                    /paginas/{page.slug}
                  </span>
                  {page.portal && <span>· {page.portal}</span>}
                  {page.description && (
                    <span className="truncate max-w-md hidden md:inline">· {page.description}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <Switch
                  checked={page.status === 'published'}
                  disabled={busyId === page.id}
                  onCheckedChange={() => void handleTogglePublish(page)}
                  aria-label={
                    page.status === 'published'
                      ? `Despublicar ${page.name}`
                      : `Publicar ${page.name}`
                  }
                />
                <a
                  href={`/paginas/${page.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center h-8 px-2 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:underline"
                  title="Abrir página no endereço público"
                >
                  <Globe className="w-3.5 h-3.5 mr-1" />
                  Abrir
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(page)}
                  className="h-8 px-2.5 text-[11px] font-bold text-violet-700 border-violet-200 hover:bg-violet-50 dark:text-violet-300 dark:border-violet-800"
                >
                  <Edit2 className="w-3 h-3 mr-1" /> Editar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPageToDelete(page)}
                  className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  aria-label={`Excluir ${page.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
        <ExternalLink className="w-3 h-3" />
        Páginas publicadas ficam acessíveis publicamente em /paginas/:slug — o mesmo motor usado
        pelo hub /portais (aba Embed).
      </p>

      {/* Modal criar/editar */}
      <Dialog open={editorOpen} onOpenChange={(o) => !isSaving && setEditorOpen(o)}>
        <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm font-black flex items-center gap-2">
              <Globe className="w-4 h-4 text-violet-600" />
              {editingId ? 'Editar página personalizada' : 'Nova página personalizada'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editingId
                ? 'Altere os dados abaixo. Ao publicar, a página responde no endereço público.'
                : 'A página nasce como rascunho; publique quando quiser para liberar o endereço público.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="acp-name" className="text-xs font-bold">
                Nome
              </Label>
              <Input
                id="acp-name"
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Ex.: Central de Ajuda"
                autoComplete="off"
                className="h-9 rounded-xl text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acp-slug" className="text-xs font-bold">
                Endereço público
              </Label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold text-zinc-400 shrink-0">
                  /paginas/
                </span>
                <Input
                  id="acp-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder={normalizePageSlug(form.name) || 'central-de-ajuda'}
                  autoComplete="off"
                  className="h-9 rounded-xl text-xs font-mono"
                />
              </div>
              <p className="text-[10px] text-zinc-500">
                Ficará em <span className="font-mono font-bold">/paginas/{slugPreview}</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acp-mode" className="text-xs font-bold">
                Tipo de conteúdo
              </Label>
              <select
                id="acp-mode"
                value={form.mode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, mode: e.target.value as PortalCustomPageMode }))
                }
                className="h-9 w-full rounded-xl text-xs font-bold px-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-500"
              >
                {MODE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="text-[10px] text-zinc-500">
                {MODE_OPTIONS.find((o) => o.value === form.mode)?.hint}
              </p>
            </div>

            {form.mode === 'blocks' && (
              <div className="space-y-2">
                <Label className="text-xs font-bold flex items-center gap-1.5">
                  <Blocks className="w-3.5 h-3.5 text-violet-600" />
                  Blocos da página
                </Label>
                <PortalCustomBlocksEditor
                  blocks={form.blocks}
                  onChange={(blocks) => setForm((f) => ({ ...f, blocks }))}
                />
              </div>
            )}

            {form.mode !== 'html_iframe' && form.mode !== 'blocks' && (
              <div className="space-y-1.5">
                <Label htmlFor="acp-url" className="text-xs font-bold">
                  {form.mode === 'external' ? 'Link externo' : 'URL de incorporação'}
                </Label>
                <Input
                  id="acp-url"
                  type="url"
                  value={form.source_url}
                  onChange={(e) => setForm((f) => ({ ...f, source_url: e.target.value }))}
                  placeholder="https://…"
                  autoComplete="off"
                  className="h-9 rounded-xl text-xs font-mono"
                />
              </div>
            )}

            {form.mode === 'html_iframe' && (
              <div className="space-y-1.5">
                <Label htmlFor="acp-html" className="text-xs font-bold flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5" />
                  HTML com iframe
                </Label>
                <Textarea
                  id="acp-html"
                  value={form.raw_html}
                  onChange={(e) => setForm((f) => ({ ...f, raw_html: e.target.value }))}
                  placeholder={'<iframe src="https://…" …></iframe>'}
                  rows={5}
                  className="rounded-xl text-xs font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="acp-portal" className="text-xs font-bold">
                  Portal
                </Label>
                <select
                  id="acp-portal"
                  value={form.portal}
                  onChange={(e) => setForm((f) => ({ ...f, portal: e.target.value }))}
                  className="h-9 w-full rounded-xl text-xs font-bold px-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-200 focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                  {PORTAL_OPTIONS.filter((o) => o.value).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="acp-desc" className="text-xs font-bold">
                  Descrição (opcional)
                </Label>
                <Input
                  id="acp-desc"
                  type="text"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Aparece no cabeçalho público"
                  autoComplete="off"
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            </div>

            <div
              className={cn(
                'flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 p-3',
                CARD_BASE,
              )}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                  {form.status === 'published' ? 'Publicada' : 'Rascunho'}
                </p>
                <p className="text-[10px] text-zinc-500">
                  {form.status === 'published'
                    ? `Visível para todos em /paginas/${slugPreview}`
                    : 'Somente admins veem; publique para liberar o acesso público'}
                </p>
              </div>
              <Switch
                checked={form.status === 'published'}
                onCheckedChange={(checked) =>
                  setForm((f) => ({ ...f, status: checked ? 'published' : 'draft' }))
                }
                aria-label="Publicar página"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acp-schedule" className="text-xs font-bold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Agendar publicação (opcional)
              </Label>
              <Input
                id="acp-schedule"
                type="datetime-local"
                value={form.scheduled_at}
                onChange={(e) => setForm((f) => ({ ...f, scheduled_at: e.target.value }))}
                className="h-9 rounded-xl text-xs"
              />
              <p className="text-[10px] text-zinc-500">
                {form.scheduled_at
                  ? `Só aparece em /paginas/${slugPreview} a partir dessa data/hora.`
                  : 'Sem agendamento: fica pública imediatamente ao publicar.'}
              </p>
            </div>

            {formError && (
              <p
                role="alert"
                className="text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl px-3 py-2"
              >
                {formError}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditorOpen(false)}
              disabled={isSaving}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleSave()}
              disabled={isSaving}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl"
            >
              {isSaving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Criar página'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmação de exclusão */}
      <Dialog open={!!pageToDelete} onOpenChange={(o) => !o && setPageToDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm font-black">
              Excluir "{pageToDelete?.name}"?
            </DialogTitle>
            <DialogDescription className="text-xs">
              A página /paginas/{pageToDelete?.slug} deixará de existir no endereço público. Esta
              ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setPageToDelete(null)}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
              className="text-xs font-bold"
            >
              {isDeleting ? 'Excluindo…' : 'Excluir definitivamente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminCustomPagesTab
