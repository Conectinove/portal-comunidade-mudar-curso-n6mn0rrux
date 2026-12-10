import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/hooks/use-toast'
import {
  Globe,
  Plus,
  Trash2,
  Edit2,
  Eye,
  Search,
  RefreshCw,
  LayoutGrid,
  Rocket,
  FileText,
  Clock,
  Blocks,
} from 'lucide-react'
import {
  type PortalCustomPage,
  type PortalCustomPageMode,
  type PortalCustomBlock,
  listPortalCustomPages,
  createPortalCustomPage,
  updatePortalCustomPage,
  setPortalCustomPageStatus,
  deletePortalCustomPage,
  extractIframeSrc,
  normalizePageSlug,
  getEffectiveStatus,
} from '@/services/portalCustomPagesService'
import { PortalCustomBlocksEditor } from '@/components/portais/PortalCustomBlocksEditor'
import { PortalRichTextEditor } from '@/components/portais/PortalRichTextEditor'
import { parseRichContent } from '@/services/portalCustomPagesService'
import { type RichDoc, isValidRichDoc } from '@/services/portalRichTextBridge'
import { PortalPagesStatsSection } from '@/components/portais/PortalPagesStatsSection'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'

interface CustomPagesSectionProps {
  open: boolean
  onPreview: (page: PortalCustomPage) => void
}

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

const MODE_LABELS: Record<PortalCustomPageMode, string> = {
  embed: 'Embed / iframe',
  external: 'Link externo',
  html_iframe: 'HTML com iframe',
  blocks: 'Página por blocos',
  conteudo: 'Conteúdo (rich text)',
}

/** Converte a data do banco para o formato aceito por <input type="datetime-local">. */
const toDatetimeLocal = (value?: string | null): string => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** Badge de status efetivo (rascunho/agendada/publicada), igual ao da aba Admin. */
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

/**
 * Seção "Páginas personalizadas" da aba Embed — CRUD completo sobre
 * a coleção portal_custom_pages, com busca e filtros (portal/status).
 */
export const CustomPagesSection: React.FC<CustomPagesSectionProps> = ({ open, onPreview }) => {
  const [pages, setPages] = useState<PortalCustomPage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [portalFilter, setPortalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [editingPage, setEditingPage] = useState<PortalCustomPage | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [richDoc, setRichDoc] = useState<RichDoc>([])

  const load = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const list = await listPortalCustomPages()
      setPages(list)
    } catch (err: any) {
      console.warn('[CustomPagesSection] Falha ao carregar páginas:', err)
      toast({
        title: 'Erro ao carregar páginas',
        description: err?.message || 'Não foi possível listar as páginas personalizadas.',
        variant: 'destructive',
      })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    if (open) load()
  }, [open, load])

  const publishedCount = pages.filter((p) => getEffectiveStatus(p) === 'published').length
  const scheduledCount = pages.filter((p) => getEffectiveStatus(p) === 'scheduled').length
  const draftCount = pages.length - publishedCount - scheduledCount

  const filtered = pages.filter((p) => {
    const query = search.toLowerCase().trim()
    const matchesQuery =
      !query ||
      p.name.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query) ||
      `/paginas/${p.slug}`.includes(query) ||
      p.slug.toLowerCase().includes(query)
    const matchesPortal = !portalFilter || p.portal === portalFilter
    const matchesStatus = !statusFilter || getEffectiveStatus(p) === statusFilter
    return matchesQuery && matchesPortal && matchesStatus
  })

  const handleNewPage = () => {
    setEditingPage({
      id: '',
      name: '',
      slug: '',
      mode: 'embed',
      source_url: '',
      raw_html: '',
      description: '',
      portal: 'portais',
      status: 'draft',
      icon: 'Globe',
      accent_color: '#8b5cf6',
      seo_description: '',
      blocks: [],
      rich_content: '',
      scheduled_at: null,
      likes_count: 0,
      comments_count: 0,
      views: 0,
      unique_visitors: 0,
      last_viewed_at: null,
    })
    setRichDoc([])
    setIsFormOpen(true)
  }

  const handleEditPage = (page: PortalCustomPage) => {
    setEditingPage({ ...page })
    setRichDoc(parseRichContent(page.rich_content))
    setIsFormOpen(true)
  }

  const handleSavePage = async () => {
    if (!editingPage) return

    if (!editingPage.name.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Informe o nome da página para identificá-la no painel.',
        variant: 'destructive',
      })
      return
    }

    const slug = normalizePageSlug(editingPage.slug)
    if (!slug) {
      toast({
        title: 'Endereço obrigatório',
        description: 'Informe o endereço no portal (ex: /minha-pagina).',
        variant: 'destructive',
      })
      return
    }

    if (editingPage.mode === 'blocks' && (!editingPage.blocks || editingPage.blocks.length === 0)) {
      toast({
        title: 'Blocos obrigatórios',
        description: 'Adicione pelo menos um bloco à página (ou escolha outro modo).',
        variant: 'destructive',
      })
      return
    }

    if (editingPage.mode === 'conteudo' && !isValidRichDoc(richDoc)) {
      toast({
        title: 'Conteúdo obrigatório',
        description: 'Escreva o conteúdo rich text da página (ou escolha outro modo).',
        variant: 'destructive',
      })
      return
    }

    // Modo embed/external exige URL https; html_iframe extrai o src do iframe
    let sourceUrl = editingPage.source_url.trim()
    if (editingPage.mode === 'html_iframe') {
      const { url } = extractIframeSrc(editingPage.raw_html || sourceUrl)
      if (!url) {
        toast({
          title: 'Iframe inválido',
          description: 'Cole um código <iframe src="https://..."> ou informe um link HTTPS válido.',
          variant: 'destructive',
        })
        return
      }
      sourceUrl = url
    } else if (
      editingPage.mode !== 'blocks' &&
      editingPage.mode !== 'conteudo' &&
      !/^https:\/\//i.test(sourceUrl)
    ) {
      toast({
        title: 'Link HTTPS obrigatório',
        description: 'O link deve iniciar com https:// para ser incorporado com segurança.',
        variant: 'destructive',
      })
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        ...editingPage,
        slug,
        source_url: sourceUrl,
        description: editingPage.description.trim().substring(0, 600),
        seo_description: (editingPage.seo_description || editingPage.description)
          .trim()
          .substring(0, 300),
        blocks: editingPage.mode === 'blocks' ? editingPage.blocks || [] : null,
        rich_content: editingPage.mode === 'conteudo' ? JSON.stringify(richDoc) : '',
        scheduled_at: editingPage.scheduled_at || '',
      }

      if (editingPage.id) {
        await updatePortalCustomPage(editingPage.id, payload)
        toast({
          title: 'Página atualizada!',
          description: `/paginas/${slug} foi salva com sucesso.`,
        })
      } else {
        await createPortalCustomPage({ ...payload, status: 'draft' })
        toast({
          title: 'Rascunho criado!',
          description: `A página /${slug} foi criada como rascunho. Publique quando estiver pronta.`,
        })
      }
      setIsFormOpen(false)
      setEditingPage(null)
      await load()
    } catch (err: any) {
      const isConflict = err?.status === 400 || err?.response?.data?.slug
      toast({
        title: isConflict ? 'Endereço já em uso' : 'Erro ao salvar página',
        description: isConflict
          ? `O endereço /paginas/${slug} já está ocupado por outra página. Escolha outro.`
          : err?.message || 'Falha ao persistir a página personalizada.',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleTogglePublish = async (page: PortalCustomPage) => {
    const nextStatus = page.status === 'published' ? 'draft' : 'published'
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
    }
  }

  /** Cancela o agendamento da página (mantém o status atual). */
  const handleCancelSchedule = async (page: PortalCustomPage) => {
    if (!window.confirm(`Cancelar o agendamento de publicação de "${page.name}"?`)) return
    try {
      await updatePortalCustomPage(page.id, { scheduled_at: null })
      toast({
        title: 'Agendamento cancelado',
        description:
          page.status === 'published'
            ? 'A página segue publicada, agora imediatamente.'
            : 'A página segue como rascunho, sem publicação automática.',
      })
      await load()
    } catch (err: any) {
      toast({
        title: 'Erro ao cancelar agendamento',
        description: err?.message || 'Falha ao remover a data agendada.',
        variant: 'destructive',
      })
    }
  }

  // Publicar com um clique (confirmação leve) — atalho direto do rascunho.
  const handleQuickPublish = async (page: PortalCustomPage) => {
    if (
      !window.confirm(
        `Publicar "${page.name}"? Ela ficará acessível em /paginas/${page.slug} e na seção do feed.`,
      )
    ) {
      return
    }
    await handleTogglePublish(page)
  }

  const handleDelete = async (page: PortalCustomPage) => {
    if (!window.confirm(`Excluir definitivamente a página "${page.name}" (/${page.slug})?`)) return
    try {
      await deletePortalCustomPage(page.id)
      toast({
        title: 'Página excluída',
        description: `/paginas/${page.slug} foi removida do portal.`,
      })
      await load()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Falha ao excluir a página.',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="space-y-4" aria-label="Páginas personalizadas">
      {/* Cabeçalho com contagem */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-violet-600" />
            Páginas personalizadas
          </h4>
          <Badge className="bg-violet-600 text-white text-[10px] font-black">
            {publishedCount} publicadas · {scheduledCount} agendadas · {draftCount} rascunhos
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={load}
            disabled={isLoading}
            className="h-8 w-8 p-0 text-zinc-500 hover:text-violet-600"
            aria-label="Recarregar lista de páginas"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleNewPage}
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

      {/* Lista */}
      {isLoading ? (
        <SkeletonCardRows rows={4} />
      ) : filtered.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 space-y-2">
          <FileText className="w-8 h-8 mx-auto text-zinc-400" />
          <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
            {pages.length === 0
              ? 'Nenhuma página personalizada criada ainda.'
              : 'Nenhuma página encontrada com os filtros atuais.'}
          </p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            {pages.length === 0
              ? 'Use o formulário acima para criar a primeira página com embed, link externo ou HTML com iframe.'
              : 'Ajuste a busca ou limpe os filtros de portal e status.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {filtered.map((page) => (
            <div
              key={page.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900/70 hover:bg-violet-50/40 dark:hover:bg-violet-950/10 transition"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h5 className="text-sm font-black text-zinc-900 dark:text-zinc-100 truncate">
                    {page.name}
                  </h5>
                  <StatusBadge page={page} />
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">
                    {MODE_LABELS[page.mode]}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                    /paginas/{page.slug}
                  </span>
                  <span className="inline-flex items-center gap-0.5">
                    <Eye className="w-3 h-3" />
                    {page.views} views · {page.unique_visitors} únicos
                  </span>
                  {getEffectiveStatus(page) === 'scheduled' && page.scheduled_at && (
                    <span className="inline-flex items-center gap-0.5 text-sky-600 dark:text-sky-400 font-bold">
                      <Clock className="w-3 h-3" />
                      {new Date(page.scheduled_at).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}
                  {getEffectiveStatus(page) === 'scheduled' && page.scheduled_at && (
                    <button
                      type="button"
                      onClick={() => handleCancelSchedule(page)}
                      className="text-[10px] font-bold underline decoration-dotted text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                      title="Cancelar agendamento"
                    >
                      cancelar agendamento
                    </button>
                  )}
                  {page.portal && <span>· {page.portal}</span>}
                  {page.description && (
                    <span className="truncate max-w-md hidden md:inline">· {page.description}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {page.status === 'draft' && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleQuickPublish(page)}
                    className="h-8 px-3 text-[11px] font-black bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-1.5"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    Publicar
                  </Button>
                )}
                <Switch
                  checked={page.status === 'published'}
                  onCheckedChange={() => handleTogglePublish(page)}
                  aria-label={
                    page.status === 'published'
                      ? `Despublicar ${page.name}`
                      : `Publicar ${page.name}`
                  }
                />
                {onPreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onPreview(page)}
                    className="h-8 px-2 text-[11px] text-zinc-600 hover:text-violet-700 dark:text-zinc-400"
                    title="Pré-visualizar embed"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Button>
                )}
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
                  onClick={() => handleEditPage(page)}
                  className="h-8 px-2.5 text-[11px] font-bold text-violet-700 border-violet-200 hover:bg-violet-50 dark:text-violet-300 dark:border-violet-800"
                >
                  <Edit2 className="w-3 h-3 mr-1" /> Editar
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(page)}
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

      {/* Estatísticas de visualizações (dados reais do hook de views) */}
      <PortalPagesStatsSection />

      {/* MODAL DE FORMULÁRIO DA PÁGINA */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="max-w-lg p-0 overflow-hidden bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <DialogHeader className="p-5 pb-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/80">
            <DialogTitle className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-violet-600" />
              {editingPage?.id ? 'Editar Página Personalizada' : 'Nova Página Personalizada'}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Defina nome, endereço, modo de incorporação e descrição para busca. A página nasce
              como rascunho.
            </DialogDescription>
          </DialogHeader>

          {editingPage && (
            <div className="p-5 space-y-3.5 max-h-[70vh] overflow-y-auto">
              <div className="space-y-1">
                <Label htmlFor="custom-page-name" className="text-xs font-bold">
                  Nome da página
                </Label>
                <Input
                  id="custom-page-name"
                  value={editingPage.name}
                  onChange={(e) => setEditingPage({ ...editingPage, name: e.target.value })}
                  placeholder="Ex: Ferramentas Internas"
                  className="text-xs h-9"
                  autoComplete="off"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="custom-page-slug" className="text-xs font-bold">
                  Endereço no portal
                </Label>
                <Input
                  id="custom-page-slug"
                  value={editingPage.slug ? `/${editingPage.slug}` : ''}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      slug: normalizePageSlug(e.target.value),
                    })
                  }
                  placeholder="/minha-pagina"
                  className="text-xs h-9 font-mono"
                  autoComplete="off"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="custom-page-mode" className="text-xs font-bold">
                  Modo de incorporação
                </Label>
                <select
                  id="custom-page-mode"
                  value={editingPage.mode}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      mode: e.target.value as PortalCustomPageMode,
                    })
                  }
                  className="w-full h-9 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                  <option value="embed">Embed / iframe</option>
                  <option value="external">Link externo</option>
                  <option value="html_iframe">HTML com iframe</option>
                  <option value="blocks">Página por blocos</option>
                  <option value="conteudo">Conteúdo (rich text)</option>
                </select>
              </div>

              {editingPage.mode === 'blocks' && (
                <div className="space-y-1">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <Blocks className="w-3.5 h-3.5 text-violet-600" />
                    Blocos da página
                  </Label>
                  <PortalCustomBlocksEditor
                    blocks={editingPage.blocks || []}
                    onChange={(blocks: PortalCustomBlock[]) =>
                      setEditingPage({ ...editingPage, blocks })
                    }
                  />
                </div>
              )}

              {editingPage.mode === 'conteudo' && (
                <div className="space-y-1">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-violet-600" />
                    Conteúdo da página (rich text)
                  </Label>
                  <PortalRichTextEditor
                    value={richDoc}
                    onChange={setRichDoc}
                    accentColor="#8b5cf6"
                  />
                  <p className="text-[10px] text-zinc-500">
                    Negrito, itálico, títulos, listas, links e imagens. Renderizado em /paginas/
                    {editingPage.slug || '…'}.
                  </p>
                </div>
              )}

              {editingPage.mode === 'html_iframe' ? (
                <div className="space-y-1">
                  <Label htmlFor="custom-page-html" className="text-xs font-bold">
                    Código HTML do iframe
                  </Label>
                  <Textarea
                    id="custom-page-html"
                    value={editingPage.raw_html}
                    onChange={(e) => setEditingPage({ ...editingPage, raw_html: e.target.value })}
                    placeholder='<iframe src="https://exemplo.com.br/"></iframe>'
                    rows={4}
                    className="text-xs font-mono"
                  />
                  <p className="text-[10px] text-zinc-500">
                    Apenas o endereço do iframe autorizado é aproveitado; scripts não são
                    executados.
                  </p>
                </div>
              ) : editingPage.mode === 'blocks' || editingPage.mode === 'conteudo' ? null : (
                <div className="space-y-1">
                  <Label htmlFor="custom-page-url" className="text-xs font-bold">
                    Link HTTPS
                  </Label>
                  <Input
                    id="custom-page-url"
                    type="url"
                    value={editingPage.source_url}
                    onChange={(e) => setEditingPage({ ...editingPage, source_url: e.target.value })}
                    placeholder="https://exemplo.com.br"
                    className="text-xs h-9 font-mono"
                    autoComplete="off"
                  />
                </div>
              )}

              <div className="space-y-1">
                <Label htmlFor="custom-page-desc" className="text-xs font-bold">
                  Descrição para busca
                </Label>
                <Textarea
                  id="custom-page-desc"
                  value={editingPage.description}
                  onChange={(e) => setEditingPage({ ...editingPage, description: e.target.value })}
                  placeholder="Explique o que o visitante encontra nesta página..."
                  rows={2}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="custom-page-portal" className="text-xs font-bold">
                    Portal
                  </Label>
                  <select
                    id="custom-page-portal"
                    value={editingPage.portal}
                    onChange={(e) => setEditingPage({ ...editingPage, portal: e.target.value })}
                    className="w-full h-9 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus-visible:outline-2 focus-visible:outline-violet-500"
                  >
                    {PORTAL_OPTIONS.filter((o) => o.value).map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="custom-page-seo"
                    className="text-xs font-bold text-zinc-700 dark:text-zinc-300"
                  >
                    SEO (meta description)
                  </Label>
                  <Input
                    id="custom-page-seo"
                    value={editingPage.seo_description}
                    onChange={(e) =>
                      setEditingPage({ ...editingPage, seo_description: e.target.value })
                    }
                    placeholder="Resumo curto para buscadores"
                    className="text-xs h-9"
                    autoComplete="off"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="custom-page-schedule"
                  className="text-xs font-bold flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Agendar publicação (opcional)
                </Label>
                <Input
                  id="custom-page-schedule"
                  type="datetime-local"
                  value={toDatetimeLocal(editingPage.scheduled_at)}
                  onChange={(e) =>
                    setEditingPage({
                      ...editingPage,
                      scheduled_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                  className="text-xs h-9"
                />
                <p className="text-[10px] text-zinc-500">
                  {editingPage.scheduled_at
                    ? `Só aparece em /paginas/${editingPage.slug || '…'} a partir dessa data/hora.`
                    : 'Sem agendamento: fica pública imediatamente ao publicar.'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-violet-50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 text-[11px] text-violet-800 dark:text-violet-200 flex items-start gap-2">
                <Rocket className="w-3.5 h-3.5 mt-0.5 shrink-0 text-violet-600" />
                <span>
                  A página nasce como <strong>rascunho</strong>. Use o toggle na lista para publicar
                  e torná-la acessível em{' '}
                  <code className="font-mono">/paginas/{editingPage.slug}</code>.
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="p-4 px-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsFormOpen(false)}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSavePage}
              disabled={isSaving}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-4 rounded-xl gap-1.5"
            >
              {editingPage?.id ? 'Salvar Alterações' : 'Criar Rascunho'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
