// src/components/admin/AdminLandingPagesTab.tsx
import { useState, useEffect } from 'react'
import type { LandingPageRecord } from '@/types/landingPages'
import {
  listLandingPages,
  deleteLandingPage,
  downloadLandingHtmlFile,
} from '@/services/landingPages'
import {
  Rocket,
  Plus,
  ExternalLink,
  Edit,
  Trash2,
  Download,
  Eye,
  Users,
  MousePointer,
  Sparkles,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Layers,
  Copy,
  Bot,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Surface } from '@/components/community/CommunityUI'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { LandingPageBuilderModal } from '@/components/landing/LandingPageBuilderModal'
import { AdminMarketingAiToolsTab } from '@/components/admin/AdminMarketingAiToolsTab'

export function AdminLandingPagesTab() {
  const [activeSubTab, setActiveSubTab] = useState<'paginas' | 'ia'>('paginas')
  const [pages, setPages] = useState<LandingPageRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [builderOpen, setBuilderOpen] = useState(false)
  const [editingLanding, setEditingLanding] = useState<LandingPageRecord | null>(null)

  const loadPages = async () => {
    setLoading(true)
    try {
      const records = await listLandingPages()
      setPages(records)
    } catch (err) {
      console.error('Erro ao carregar landing pages:', err)
      toast.error('Não foi possível carregar as landing pages.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadPages()
  }, [])

  const handleCreateNew = () => {
    setEditingLanding(null)
    setBuilderOpen(true)
  }

  const handleEdit = (landing: LandingPageRecord) => {
    setEditingLanding(landing)
    setBuilderOpen(true)
  }

  const handleDelete = async (id: string, nome: string) => {
    if (!confirm(`Tem certeza que deseja excluir a landing page "${nome}"?`)) return
    try {
      const ok = await deleteLandingPage(id)
      if (ok) {
        setPages((prev) => prev.filter((p) => p.id !== id))
        toast.success('Landing page excluída.')
      } else {
        toast.error('Erro ao excluir.')
      }
    } catch {
      toast.error('Erro ao excluir a página.')
    }
  }

  const handleCopyLink = (slug: string) => {
    const fullUrl = `${window.location.origin}/lp/${slug}`
    navigator.clipboard.writeText(fullUrl)
    toast.success('Link copiado para a área de transferência!')
  }

  const filteredPages = pages.filter(
    (p) =>
      p.nome?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.slug?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.tipo?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  const totalViews = pages.reduce((acc, p) => acc + (p.views_count || 0), 0)
  const totalLeads = pages.reduce((acc, p) => acc + (p.leads_count || 0), 0)
  const totalClicks = pages.reduce((acc, p) => acc + (p.clicks_count || 0), 0)

  return (
    <div className="space-y-6">
      {/* SELETOR DE SUB-ABAS DENTRO DE PÁGINAS QUE VENDEM */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3 flex-wrap gap-2">
        <Tabs
          value={activeSubTab}
          onValueChange={(v) => setActiveSubTab(v as 'paginas' | 'ia')}
          className="w-full sm:w-auto"
        >
          <TabsList className="bg-muted/60 p-1">
            <TabsTrigger
              value="paginas"
              className="gap-2 text-xs font-bold data-[state=active]:bg-background"
            >
              <Layers className="h-3.5 w-3.5" />
              Páginas de Conversão ({pages.length})
            </TabsTrigger>
            <TabsTrigger
              value="ia"
              className="gap-2 text-xs font-bold data-[state=active]:bg-purple-600 data-[state=active]:text-white"
            >
              <Bot className="h-3.5 w-3.5" />🤖 Ferramentas de Marketing IA
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {activeSubTab === 'paginas' && (
          <Button
            type="button"
            onClick={handleCreateNew}
            className="rounded-full px-4 py-2 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow transition gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />+ Nova Landing Page
          </Button>
        )}
      </div>

      {activeSubTab === 'ia' ? (
        <AdminMarketingAiToolsTab />
      ) : (
        <>
          {/* BANNER PRINCIPAL COM MÉTRICAS */}
          <Surface className="overflow-hidden p-5 sm:p-7 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-white shadow-xl relative border-none">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-xl">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-white/20 backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5" />
                  Sistema Avançado de Vendas & Conversão
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Páginas que Vendem (Landing Pages)
                </h2>
                <p className="text-xs sm:text-sm text-purple-100 font-medium leading-relaxed">
                  Crie páginas de alta conversão no padrão visual roxo #8b5cf6 com Central de SEO
                  com IA, preview multi-device e régua de follow-up de e-mails agendados.
                </p>
              </div>

              <Button
                type="button"
                onClick={handleCreateNew}
                className="rounded-full px-6 py-5 text-xs font-black bg-white text-violet-700 hover:bg-white/90 shadow-lg hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] transition gap-2 shrink-0"
              >
                <Plus className="h-4 w-4" />+ Nova Landing Page
              </Button>
            </div>

            {/* 3 CARDS DE KPI */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-white/20 mt-6">
              <div className="p-3 sm:p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                <span className="block text-[11px] font-bold text-purple-200 flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" /> Visualizações Totais
                </span>
                <strong className="text-xl sm:text-2xl font-black text-white">{totalViews}</strong>
              </div>
              <div className="p-3 sm:p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                <span className="block text-[11px] font-bold text-purple-200 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" /> Leads Captados
                </span>
                <strong className="text-xl sm:text-2xl font-black text-white">{totalLeads}</strong>
              </div>
              <div className="p-3 sm:p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                <span className="block text-[11px] font-bold text-purple-200 flex items-center gap-1.5">
                  <MousePointer className="h-3.5 w-3.5" /> Cliques em CTAs
                </span>
                <strong className="text-xl sm:text-2xl font-black text-white">{totalClicks}</strong>
              </div>
            </div>
          </Surface>

          {/* FILTRO E LISTAGEM */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, slug ou tipo..."
                className="pl-9 text-xs rounded-xl"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={loadPages}
              disabled={loading}
              className="rounded-full text-xs font-bold gap-1.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Atualizar Lista
            </Button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-muted-foreground">
              <RefreshCw className="mx-auto h-6 w-6 animate-spin text-violet-600 mb-2" />
              Carregando páginas de conversão...
            </div>
          ) : filteredPages.length === 0 ? (
            <Surface className="p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mx-auto">
                <Layers className="h-6 w-6" />
              </div>
              <h3 className="font-black text-base text-foreground">
                Nenhuma landing page encontrada
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Crie sua primeira página de vendas ou captura agora para gerar leads e matricular
                alunos.
              </p>
              <Button
                type="button"
                onClick={handleCreateNew}
                className="rounded-full text-xs font-bold bg-violet-600 text-white"
              >
                + Criar Nova Página
              </Button>
            </Surface>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPages.map((lp) => {
                const isPublicada = lp.status === 'publicada'
                return (
                  <Surface
                    key={lp.id}
                    className="p-5 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            isPublicada
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                        >
                          {isPublicada ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" /> Publicada
                            </>
                          ) : (
                            <>
                              <Clock className="h-3 w-3" /> Rascunho
                            </>
                          )}
                        </span>

                        <span className="text-[11px] font-mono text-muted-foreground font-bold">
                          /{lp.slug}
                        </span>
                      </div>

                      <h3 className="text-base font-black text-foreground tracking-tight leading-snug line-clamp-1">
                        {lp.nome}
                      </h3>

                      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {lp.config?.hero?.subheadline ||
                          lp.config?.seo?.metaDescription ||
                          'Página de alta conversão integrada ao portal.'}
                      </p>

                      {/* Métricas rápidas da página */}
                      <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-2xl bg-violet-50/50 dark:bg-white/[0.02] border border-violet-100/60 dark:border-white/5 text-center text-xs">
                        <div>
                          <span className="block text-[10px] text-muted-foreground">Views</span>
                          <strong className="font-black text-violet-900 dark:text-violet-300">
                            {lp.views_count || 0}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-muted-foreground">Leads</span>
                          <strong className="font-black text-emerald-700 dark:text-emerald-400">
                            {lp.leads_count || 0}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] text-muted-foreground">Cliques</span>
                          <strong className="font-black text-purple-700 dark:text-purple-400">
                            {lp.clicks_count || 0}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* BOTÕES DE AÇÃO */}
                    <div className="pt-2 border-t border-violet-100 dark:border-white/5 flex items-center justify-between gap-1.5 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(lp)}
                          className="rounded-full text-xs font-bold gap-1 px-3"
                        >
                          <Edit className="h-3 w-3" /> Editar
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadLandingHtmlFile(lp)}
                          title="Baixar HTML"
                          className="rounded-full h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyLink(lp.slug)}
                          title="Copiar Link"
                          className="rounded-full h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-1">
                        <a
                          href={`/lp/${lp.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-xs transition"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Ver LP
                        </a>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(lp.id, lp.nome)}
                          className="rounded-full h-8 w-8 p-0 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}

          {/* MODAL DO CONSTRUTOR */}
          <LandingPageBuilderModal
            open={builderOpen}
            onOpenChange={setBuilderOpen}
            initialLanding={editingLanding}
            onSaved={() => {
              void loadPages()
            }}
          />
        </>
      )}
    </div>
  )
}
