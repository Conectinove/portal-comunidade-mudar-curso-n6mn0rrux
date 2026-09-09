import { useState, useMemo } from 'react'
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileCode,
  Globe,
  Layers,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  downloadHtmlFile,
  generateEmbedSnippet,
  generateMateriaisHtml,
} from '@/lib/materiaisExport'
import type { StudyMaterialRecord } from '@/types/community'

interface ExportMateriaisModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  materials: StudyMaterialRecord[]
}

export function ExportMateriaisModal({ open, onOpenChange, materials }: ExportMateriaisModalProps) {
  const [activeTab, setActiveTab] = useState<'html' | 'embed'>('html')
  const [copiedHtml, setCopiedHtml] = useState(false)
  const [copiedEmbed, setCopiedEmbed] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState(false)

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com.br'
  const embedUrl = `${origin}/comunidade/materiais?embed=1`

  const htmlContent = useMemo(() => {
    return generateMateriaisHtml({
      materials,
      origin,
    })
  }, [materials, origin])

  const embedSnippet = useMemo(() => {
    return generateEmbedSnippet({
      origin,
      path: '/comunidade/materiais?embed=1',
      width: '100%',
      height: '850px',
    })
  }, [origin])

  const handleDownloadHtml = () => {
    const filename = `materiais-mudarcurso-${new Date().toISOString().slice(0, 10)}.html`
    downloadHtmlFile(htmlContent, filename)
    toast.success('Arquivo HTML baixado com sucesso!')
  }

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(htmlContent)
      setCopiedHtml(true)
      toast.success('Código HTML completo copiado para a área de transferência!')
      setTimeout(() => setCopiedHtml(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o HTML automaticamente.')
    }
  }

  const handleCopyEmbed = async () => {
    try {
      await navigator.clipboard.writeText(embedSnippet)
      setCopiedEmbed(true)
      toast.success('Snippet <iframe> copiado! Cole no seu site ou página de destino.')
      setTimeout(() => setCopiedEmbed(false), 2500)
    } catch {
      toast.error('Não foi possível copiar o código embed.')
    }
  }

  const handleCopyEmbedUrl = async () => {
    try {
      await navigator.clipboard.writeText(embedUrl)
      setCopiedUrl(true)
      toast.success('URL do modo Embed copiada!')
      setTimeout(() => setCopiedUrl(false), 2500)
    } catch {
      toast.error('Não foi possível copiar a URL.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[94vw] p-0 overflow-hidden rounded-3xl border-violet-200 shadow-2xl dark:border-violet-900 bg-background">
        {/* Cabeçalho estilizado com gradiente Planner 360 */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-5 sm:p-6 shrink-0 relative">
          <div className="space-y-1.5 pr-8">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                PLANNER 360
              </span>
              <span className="rounded-full bg-pink-500/80 px-2.5 py-0.5 text-[10px] font-black text-white flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Exportação Oficial
              </span>
            </div>
            <DialogTitle className="text-lg sm:text-xl font-black text-white leading-tight">
              Exportar Página de Materiais
            </DialogTitle>
            <DialogDescription className="text-xs text-white/90 leading-relaxed">
              Exporte todos os {materials.length} materiais em um arquivo HTML autocontido ou gere o
              código Embed (iframe) para incorporar em outros portais e sites.
            </DialogDescription>
          </div>
        </div>

        {/* Conteúdo com Abas: HTML Standalone e Embed (Iframe) */}
        <div className="p-5 sm:p-6 space-y-4">
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as 'html' | 'embed')}
            className="w-full"
          >
            <TabsList className="grid grid-cols-2 w-full rounded-2xl bg-violet-50 p-1 dark:bg-white/5 h-11">
              <TabsTrigger
                value="html"
                className="rounded-xl font-extrabold text-xs data-[state=active]:bg-white data-[state=active]:text-violet-700 data-[state=active]:shadow-xs dark:data-[state=active]:bg-card dark:data-[state=active]:text-violet-300 flex items-center gap-1.5"
              >
                <FileCode className="h-4 w-4" />
                Arquivo HTML Standalone
              </TabsTrigger>
              <TabsTrigger
                value="embed"
                className="rounded-xl font-extrabold text-xs data-[state=active]:bg-white data-[state=active]:text-violet-700 data-[state=active]:shadow-xs dark:data-[state=active]:bg-card dark:data-[state=active]:text-violet-300 flex items-center gap-1.5"
              >
                <Code2 className="h-4 w-4" />
                Código Embed (Iframe)
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: HTML Standalone */}
            <TabsContent value="html" className="mt-4 space-y-4">
              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-white/10 dark:bg-white/5 space-y-2">
                <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-black text-xs">
                  <Globe className="h-4 w-4" />
                  Arquivo Autocontido com CSS e Busca Dinâmica
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Gera um documento <strong className="text-foreground">.html</strong> completo, com
                  os estilos visuais oficiais (gradiente roxo-rosa, cards arredondados e tipografia
                  Nunito), filtros em JavaScript nativo e os {materials.length} materiais atualmente
                  cadastrados, incluindo o acesso ao Portal Método Conectinove.
                </p>
              </div>

              {/* Pré-visualização do código */}
              <div className="relative">
                <div className="text-[11px] font-black uppercase text-muted-foreground mb-1.5 flex items-center justify-between">
                  <span>Prévia do HTML ({Math.round(htmlContent.length / 1024)} KB)</span>
                  <span className="text-violet-600 dark:text-violet-400 font-bold">
                    Pronto para download
                  </span>
                </div>
                <div className="relative rounded-2xl bg-slate-900 text-slate-100 p-3 font-mono text-[11px] max-h-36 overflow-auto border border-slate-800">
                  <pre className="whitespace-pre-wrap break-all text-slate-300">
                    {htmlContent.slice(0, 450)}...
                  </pre>
                </div>
              </div>

              {/* Ações de Download e Cópia */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCopyHtml}
                  className="rounded-full text-xs font-bold border-violet-200 hover:bg-violet-50 text-violet-700 dark:border-white/10 dark:text-violet-300 h-9"
                >
                  {copiedHtml ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-500" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Copiar Código HTML
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="gradient-button rounded-full text-xs font-black shadow-md h-9 px-5"
                >
                  <Download className="mr-1.5 h-4 w-4" />
                  Baixar Arquivo HTML (.html)
                </Button>
              </div>
            </TabsContent>

            {/* ABA 2: Código Embed (Iframe) */}
            <TabsContent value="embed" className="mt-4 space-y-4">
              <div className="rounded-2xl border border-pink-100 bg-pink-50/50 p-4 dark:border-pink-950/40 dark:bg-pink-950/20 space-y-2">
                <div className="flex items-center gap-2 text-pink-700 dark:text-pink-300 font-black text-xs">
                  <Code2 className="h-4 w-4" />
                  Incorporação Responsiva sem Layout Global
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  O snippet renderiza a página de materiais com o parâmetro{' '}
                  <code className="bg-pink-100 dark:bg-pink-900/40 px-1.5 py-0.5 rounded text-[11px] font-bold text-pink-700 dark:text-pink-200">
                    ?embed=1
                  </code>
                  , ocultando a barra de navegação superior, menu mobile e rodapé do portal para se
                  integrar harmoniosamente em qualquer página externa ou LMS.
                </p>
              </div>

              {/* URL do Embed */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-black uppercase text-muted-foreground block">
                  URL Direta do Embed
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={embedUrl}
                    className="flex-1 rounded-xl border border-violet-100 bg-muted/40 px-3 py-2 text-xs font-mono text-foreground focus:outline-none dark:border-white/10"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyEmbedUrl}
                    className="rounded-xl text-xs font-bold shrink-0 h-8"
                  >
                    {copiedUrl ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    asChild
                    className="rounded-xl text-xs font-bold shrink-0 h-8"
                  >
                    <a href={embedUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              </div>

              {/* Snippet Iframe */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black uppercase text-muted-foreground">
                    Código HTML do Snippet &lt;iframe&gt;
                  </label>
                  <span className="text-[11px] text-muted-foreground">
                    Largura 100% · Altura 850px
                  </span>
                </div>
                <div className="relative rounded-2xl bg-slate-900 text-slate-100 p-3 font-mono text-[11px] border border-slate-800">
                  <pre className="whitespace-pre-wrap break-all text-slate-300">{embedSnippet}</pre>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  onClick={handleCopyEmbed}
                  className="gradient-button rounded-full text-xs font-black shadow-md h-9 px-5"
                >
                  {copiedEmbed ? (
                    <>
                      <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-300" />
                      Snippet Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                      Copiar Código Embed
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Rodapé do Modal */}
        <div className="p-4 border-t border-violet-100 bg-muted/20 flex items-center justify-between gap-3 dark:border-white/10">
          <span className="text-[11px] text-muted-foreground">
            Compatível com todos os navegadores modernos, LMS e CMS (WordPress, Notion, etc.).
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-full text-xs font-bold"
          >
            Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
