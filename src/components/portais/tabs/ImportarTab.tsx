import React, { useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Download, Eye, Loader2 } from 'lucide-react'
import {
  createPortalCustomPage,
  extractIframeSrc,
  normalizePageSlug,
} from '@/services/portalCustomPagesService'

/**
 * Aba "Importar" da Edição Avançada de Portais — importação de página por
 * embed/URL/HTML colado, criando um rascunho em portal_custom_pages.
 * Migração da antiga seção de formulário da aba Embed (que continua listando
 * as páginas em CustomPagesSection).
 */

type EmbedMode = 'embed' | 'external' | 'html_iframe'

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

interface ImportarTabProps {
  onPreview: (url: string, name: string) => void
}

export const ImportarTab: React.FC<ImportarTabProps> = ({ onPreview }) => {
  const [embedForm, setEmbedForm] = useState<EmbedFormState>(EMPTY_EMBED_FORM)
  const [isImporting, setIsImporting] = useState(false)

  const previewSource = React.useMemo(() => {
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
    onPreview(url, embedForm.name.trim())
  }

  const handleImportAsDraft = async () => {
    const { ok, url } = validateEmbedForm()
    if (!ok) return

    setIsImporting(true)
    try {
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
        description: `A página /${slug} foi criada. Publique na lista da aba Embed para torná-la acessível em /minha-pagina.`,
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

  return (
    <section aria-label="Importar página externa">
      <h3 className="text-lg font-black text-zinc-900 dark:text-white mb-1">
        Importar página por embed
      </h3>
      <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
        Cole o link (HTTPS) ou o código iframe do conteúdo externo. A página nasce como rascunho em{' '}
        <code className="font-mono">portal_custom_pages</code> — publique na lista da aba Embed para
        liberá-la no portal.
      </p>

      {/* Modos */}
      <div
        className="grid grid-cols-3 gap-1.5 bg-zinc-100 dark:bg-zinc-900 rounded-2xl p-1.5 mb-4"
        role="group"
        aria-label="Modo de importação"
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
          htmlFor={embedForm.mode === 'html_iframe' ? 'embed-page-html' : 'embed-page-url'}
          className="text-xs font-bold"
        >
          {embedForm.mode === 'html_iframe'
            ? 'Código HTML do iframe'
            : 'Link HTTPS ou código iframe'}
        </Label>
        <Textarea
          id={embedForm.mode === 'html_iframe' ? 'embed-page-html' : 'embed-page-url'}
          value={embedForm.source}
          onChange={(e) => setEmbedForm((f) => ({ ...f, source: e.target.value }))}
          placeholder='<iframe src="https://www.exemplo.com.br/"></iframe>'
          rows={3}
          className="text-xs font-mono"
        />
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          HTML colado: apenas o endereço de um iframe autorizado é aproveitado; scripts não são
          executados. O site de origem pode bloquear a incorporação.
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
            onChange={(e) => setEmbedForm((f) => ({ ...f, description: e.target.value }))}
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
  )
}

export default ImportarTab
