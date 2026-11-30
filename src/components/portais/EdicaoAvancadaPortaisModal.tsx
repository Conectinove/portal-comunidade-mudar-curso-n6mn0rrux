import React, { useState, useEffect, useMemo } from 'react'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  X,
  Globe,
  Eye,
  Download,
  Palette,
  LayoutGrid,
  GraduationCap,
  Plug,
  Search,
  Shield,
  Settings,
  Code2,
  Upload,
  ExternalLink,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { extractIframeSrc, normalizePageSlug } from '@/services/portalCustomPagesService'
import { CustomPagesSection } from './CustomPagesSection'
import { PortalEmbedViewerModal } from './PortalEmbedViewerModal'

type AdvancedTabId =
  | 'geral'
  | 'aparencia'
  | 'modulos'
  | 'pedagogico'
  | 'integracoes'
  | 'seo'
  | 'compliance'
  | 'avancado'
  | 'embed'
  | 'importar'
  | 'subdominio'

const TABS: Array<{
  id: AdvancedTabId
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: 'geral', label: 'Geral', icon: Globe },
  { id: 'aparencia', label: 'Aparência', icon: Palette },
  { id: 'modulos', label: 'Módulos', icon: LayoutGrid },
  { id: 'pedagogico', label: 'Pedagógico', icon: GraduationCap },
  { id: 'integracoes', label: 'Integrações', icon: Plug },
  { id: 'seo', label: 'SEO', icon: Search },
  { id: 'compliance', label: 'Compliance', icon: Shield },
  { id: 'avancado', label: 'Avançado', icon: Settings },
  { id: 'embed', label: 'Embed', icon: Code2 },
  { id: 'importar', label: 'Importar', icon: Upload },
  { id: 'subdominio', label: 'Subdomínio', icon: ExternalLink },
]

type EmbedMode = 'embed' | 'external' | 'html_iframe'

interface EdicaoAvancadaPortaisModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

interface EmbedFormState {
  mode: EmbedMode
  name: string
  slug: string
  source: string
  description: string
  portal: string
  seoDescription: string
}

const EMPTY_EMBED_FORM: EmbedFormState = {
  mode: 'embed',
  name: '',
  slug: '',
  source: '',
  description: '',
  portal: 'portais',
  seoDescription: '',
}

const PORTAL_TARGETS = [
  { value: 'portais', label: 'Hub de Portais (/portais)' },
  { value: 'vendas', label: 'Portais de Vendas' },
  { value: 'catalogo', label: 'Catálogo' },
  { value: 'comunidade', label: 'Comunidade' },
]

export const EdicaoAvancadaPortaisModal: React.FC<EdicaoAvancadaPortaisModalProps> = ({
  open,
  onOpenChange,
}) => {
  const [activeTab, setActiveTab] = useState<AdvancedTabId>('geral')
  const [embedForm, setEmbedForm] = useState<EmbedFormState>(EMPTY_EMBED_FORM)
  const [isImporting, setIsImporting] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<{ url: string; name: string } | null>(null)

  useEffect(() => {
    if (open) {
      setActiveTab('geral')
      setEmbedForm(EMPTY_EMBED_FORM)
      vtor
    }
  }, [open])

  const previewSource = useMemo(() => {
    if (embedForm.mode === 'html_iframe') {
      return extractIframeSrc(embedForm.source).url
    }
    return embedForm.source.trim()
  }, [embedForm.mode, embedForm.source])

  const validateEmbedForm = (): { ok: boolean; url: string } => {
    if (!embedForm.name.trim()) {
      toast({ title: 'Informe o nome da página', variant: 'destructive' })
      return { ok: false, url: '' }
    }
    if (!normalizePageSlug(embedForm.slug)) {
      toast({
        title: 'Informe o endereço no portal',
        description: 'Exemplo: /minha-pagina',
        variant: 'destructive',
      })
      return { ok: false, url: '' }
    }
    if (!previewSource) {
      toast({
        title: embedForm.mode === 'html_iframe' ? 'Iframe inválido' : 'Link obrigatório',
        description:
          embedForm.mode === 'html_iframe'
            ? 'Cole um código <iframe src="https://..."> válido.'
            : 'Informe um link começando com https://',
        variant: 'destructive',
      })
      return { ok: false, url: '' }
    }
    if (!/^https:\/\//i.test(previewSource)) {
      toast({
        title: 'Apenas links HTTPS',
        description: 'O site de origem precisa estar em HTTPS para ser incorporado.',
        variant: 'destructive',
      })
      return { ok: false, url: '' }
    }
    return { ok: true, url: previewSource }
  }

  const handlePreview = () => {
    const { ok, url } = validateEmbedForm()
    if (!ok) return
    setPreviewUrl({ url, name: embedForm.name.trim() })
  }

  const handleImportAsDraft = async () => {
    const { ok, url } = validateEmbedForm()
    if (!ok) return

    setIsImporting(true)
    try {
      const { createPortalCustomPage } = await import('@/services/portalCustomPagesService')
      const slug = normalizePageSlug(embedForm.slug)
      await createPortalCustomPage({
        name: embedForm.name.trim(),
        slug,
        mode: embedForm.mode,
        source_url: url,
        raw_html: embedForm.mode === 'html_iframe' ? embedForm.source.trim() : '',
        description: embedForm.description.trim(),
        portal: embedForm.portal,
        status: 'draft',
        icon: 'Globe',
        accent_color: '#8b5cf6',
        seo_description: (embedForm.seoDescription || embedForm.description).trim(),
      })
      toast({
        title: 'Importado como rascunho!',
        description: `A página /${slug} foi criada. Publique na lista abaixo para torná-la acessível.`,
      })
      setEmbedForm(EMPTY_EMBED_FORM)
    } catch (err: any) {
      const conflict = err?.status === 400 || String(err?.message || '').includes('slug')
      toast({
        title: conflict ? 'Endereço já em uso' : 'Erro ao importar',
        description: conflict
          ? 'Já existe uma página com esse endereço. Escolha outro.'
          : err?.message || 'Falha ao criar o rascunho da página.',
        variant: 'destructive',
      })
    } finally {
      setIsImporting(false)
    }
  }

  if (!open) return null

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="max-w-5xl w-[95vw] max-h-[92vh] overflow-hidden p-0 bg-white dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 flex flex-col"
          aria-describedby={undefined}
        >
          <DialogHeader className="px-6 pt-5 pb-4 shrink-0">
            <DialogTitle className="text-xl font-black text-zinc-900 dark:text-white flex items-center gap-2.5">
              <Globe className="w-5 h-5 text-violet-600" />
              Edição Avançada — Portais e páginas
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Configure aparência, módulos, integrações, SEO e páginas personalizadas de todos os
              portais do app.
            </DialogDescription>
          </DialogHeader>

          {/* Grade de abas */}
          <nav aria-label="Seções da edição avançada" className="px-6 shrink-0">
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 bg-violet-50/60 dark:bg-violet-950/20 rounded-2xl p-1.5 border border-violet-100 dark:border-violet-900/40">
              {TABS.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls="portais-advanced-tabpanel"
                    id={`portais-tab-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-[11px] font-bold transition-all',
                      isActive
                        ? 'bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 shadow-sm ring-1 ring-violet-200 dark:ring-violet-800'
                        : 'text-zinc-600 dark:text-zinc-400 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-white/60 dark:hover:bg-zinc-900/60',
                    )}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          </nav>

          {/* Painel de conteúdo */}
          <div
            id="portais-advanced-tabpanel"
            role="tabpanel"
            aria-labelledby={`portais-tab-${activeTab}`}
            className="flex-1 overflow-y-auto px-6 py-5 min-h-0"
          >
            {activeTab === 'geral' && (
              <React.Suspense fallback={<GeralTabFallback />}>
                <GeralTab />
              </React.Suspense>
            )}
            {activeTab === 'aparencia' && <PlaceholderTab label="Aparência" />}
            {activeTab === 'modulos' && <PlaceholderTab label="Módulos" />}
            {activeTab === 'pedagogico' && <PlaceholderTab label="Pedagógico" />}
            {activeTab === 'integracoes' && <PlaceholderTab label="Integrações" />}
            {activeTab === 'seo' && <PlaceholderTab label="SEO" />}
            {activeTab === 'compliance' && <PlaceholderTab label="Compliance" />}
            {activeTab === 'avancado' && <PlaceholderTab label="Avançado" />}
            {activeTab === 'importar' && <PlaceholderTab label="Importar" />}
            {activeTab === 'subdominio' && <PlaceholderTab label="Subdomínio" />}

            {activeTab === 'embed' && (
              <div className="space-y-5">
                <section aria-label="Incorporar página externa">
                  <h3 className="text-lg font-black text-zinc-900 dark:text-white mb-3">
                    Incorporar página externa
                  </h3>

                  {/* Modos */}
                  <div
                    className="grid grid-cols-3 gap-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-2xl p-1.5 mb-4"
                    role="group"
                    aria-label="Modo de incorporação"
                  >
                    {(
                      [
                        { id: 'embed', label: 'Embed / iframe' },
                        { id: 'external', label: 'Link externo' },
                        { id: 'html_iframe', label: 'HTML com iframe' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        aria-pressed={embedForm.mode === m.id}
                        onClick={() => setEmbedForm((f) => ({ ...f, mode: m.id }))}
                        className={cn(
                          'py-2 rounded-xl text-xs font-bold transition-all',
                          embedForm.mode === m.id
                            ? 'bg-white dark:bg-zinc-800 text-violet-700 dark:text-violet-300 shadow-sm ring-1 ring-violet-200 dark:ring-violet-800'
                            : 'text-zinc-600 dark:text-zinc-400 hover:text-violet-700',
                        )}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="embed-page-name" className="text-xs font-bold">
                        Nome da página
                      </Label>
                      <Input
                        id="embed-page-name"
                        value={embedForm.name}
                        onChange={(e) => setEmbedForm((f) => ({ ...f, name: e.target.value }))}
                        className="h-10 text-sm"
                        autoComplete="off"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="embed-page-slug" className="text-xs font-bold">
                        Endereço no portal
                      </Label>
                      <Input
                        id="embed-page-slug"
                        value={embedForm.slug ? `/${embedForm.slug}` : ''}
                        onChange={(e) =>
                          setEmbedForm((f) => ({
                            ...f,
                            slug: normalizePageSlug(e.target.value),
                          }))
                        }
                        placeholder="/minha-pagina"
                        className="h-10 text-sm font-mono"
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 mt-4">
                    <Label
                      htmlFor={
                        embedForm.mode === 'html_iframe' ? 'embed-page-html' : 'embed-page-url'
                      }
                      className="text-xs font-bold"
                    >
                      {embedForm.mode === 'html_iframe'
                        ? 'Código HTML do iframe'
                        : 'Link HTTPS ou código iframe'}
                    </Label>
                    {embedForm.mode === 'html_iframe' ? (
                      <Textarea
                        id="embed-page-html"
                        value={embedForm.source}
                        onChange={(e) => setEmbedForm((f) => ({ ...f, source: e.target.value }))}
                        placeholder='<iframe src="https://www.exemplo.com.br/"></iframe>'
                        rows={3}
                        className="text-xs font-mono"
                      />
                    ) : (
                      <Textarea
                        id="embed-page-url"
                        value={embedForm.source}
                        onChange={(e) => setEmbedForm((f) => ({ ...f, source: e.target.value }))}
                        placeholder='<iframe src="https://www.exemplo.com.br/"></iframe>'
                        rows={3}
                        className="text-xs font-mono"
                      />
                    )}
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      HTML colado: apenas o endereço de um iframe autorizado é aproveitado; scripts
                      não são executados. O site de origem pode bloquear a incorporação.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="embed-page-portal" className="text-xs font-bold">
                        Portal de destino
                      </Label>
                      <select
                        id="embed-page-portal"
                        value={embedForm.portal}
                        onChange={(e) => setEmbedForm((f) => ({ ...f, portal: e.target.value }))}
                        className="w-full h-10 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus-visible:outline-2 focus-visible:outline-violet-500"
                      >
                        {PORTAL_TARGETS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="embed-page-desc" className="text-xs font-bold">
                        Descrição para busca
                      </Label>
                      <Textarea
                        id="embed-page-desc"
                        value={embedForm.description}
                        onChange={(e) =>
                          setEmbedForm((f) => ({ ...f, description: e.target.value }))
                        }
                        placeholder="Como a página deve aparecer nas buscas do portal"
                        rows={2}
                        className="text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 mt-5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handlePreview}
                      className="h-10 px-5 text-xs font-bold text-violet-700 border-violet-200 hover:bg-violet-50 dark:text-violet-300 dark:border-violet-800 rounded-xl gap-1.5"
                    >
                      <Eye className="w-4 h-4" />
                      Pré-visualizar
                    </Button>
                    <Button
                      type="button"
                      onClick={handleImportAsDraft}
                      disabled={isImporting}
                      className="h-10 px-5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-1.5"
                    >
                      {isImporting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      Importar como rascunho
                    </Button>
                  </div>
                </section>

                <hr className="border-zinc-200 dark:border-zinc-800" />

                <CustomPagesSection
                  open={open && activeTab === 'embed'}
                  onPreview={(page) =>
                    setPreviewUrl({
                      url:
                        page.mode === 'html_iframe'
                          ? extractIframeSrc(page.raw_html || page.source_url).url
                          : page.source_url,
                      name: page.name,
                    })
                  }
                />
              </div>
            )}
          </div>

          <div className="px-6 py-3 border-t border-zinc-100 dark:border-zinc-800 shrink-0 flex items-center justify-between bg-zinc-50/60 dark:bg-zinc-900/60">
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <Sparkles className="w-3.5 h-3.5 text-violet-500" />
              Páginas importadas ficam disponíveis em{' '}
              <code className="font-mono">/minha-pagina</code>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-bold"
            >
              <X className="w-4 h-4 mr-1" />
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <PortalEmbedViewerModal
        open={!!previewUrl}
        onOpenChange={(o) => !o && setPreviewUrl(null)}
        title={previewUrl?.name || ''}
        url={previewUrl?.url || ''}
        badge="Pré-visualização"
      />
    </>
  )
}

/* ============ Abas de conteúdo ============ */

const GeralTab = React.lazy(async () => await import('./tabs/GeralTab'))

const PlaceholderTab: React.FC<{ label: string }> = ({ label }) => (
  <div className="p-8 text-center space-y-2 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30">
    <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">Configurações de {label}</p>
    <p className="text-xs text-zinc-500 max-w-md mx-auto">
      Esta seção acompanha a estrutura completa da Edição Avançada de Portais. O conteúdo
      operacional desta aba será ativado na próxima iteração — a aba Embed já está totalmente
      funcional.
    </p>
  </div>
)

const GeralTabFallback: React.FC = () => (
  <div className="p-8 text-center text-xs text-zinc-500">Carregando aba Geral…</div>
)
