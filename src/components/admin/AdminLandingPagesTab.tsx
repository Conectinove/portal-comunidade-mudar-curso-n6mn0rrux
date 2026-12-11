// src/components/admin/AdminLandingPagesTab.tsx
import { useState, useEffect } from 'react'
import {
  listLandingPages,
  deleteLandingPage,
  downloadLandingHtmlFile,
  duplicateLandingPage,
} from '@/services/landingPages'
import { listAllCoursePayments } from '@/services/coursePayments'
import { LandingSalesChartCard, type LandingSalesPoint } from './LandingSalesChartCard'
import type { LandingPageRecord } from '@/types/landingPages'
import { LandingPageBuilderModal } from '@/components/landing/LandingPageBuilderModal'
import { CourseSetupWizardModal } from '@/components/classroom/CourseSetupWizardModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Plus,
  Edit,
  Trash2,
  Copy,
  ExternalLink,
  Download,
  Search,
  RefreshCw,
  Sparkles,
  Eye,
  TrendingUp,
  Globe,
  CheckCircle2,
  Settings,
  Upload,
  FileCode,
  Layout,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import AdminMarketingAiToolsTab from './AdminMarketingAiToolsTab'

export default AdminLandingPagesTab
export function AdminLandingPagesTab() {
  const [pages, setPages] = useState<LandingPageRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [builderOpen, setBuilderOpen] = useState(false)
  const [editingLanding, setEditingLanding] = useState<LandingPageRecord | null>(null)
  const [builderInitialModo, setBuilderInitialModo] = useState<
    'builder' | 'html_importado' | 'embed_url'
  >('builder')
  const [activeSubTab, setActiveSubTab] = useState<
    'paginas' | 'leads' | 'gerador_ia' | 'analytics' | 'otimizador_ia' | 'versoes' | 'incorporar'
  >('paginas')
  // Modo edição via wizard de curso (etapa 3 — construtor de landing do curso)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardLanding, setWizardLanding] = useState<LandingPageRecord | null>(null)

  const loadPages = async () => {
    try {
      setLoading(true)
      const data = await listLandingPages()
      setPages(data)
    } catch {
      toast.error('Erro ao carregar landing pages.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadPages()
  }, [])

  // Compras reais por curso (coleção course_payments, status confirmed) —
  // sem números ilustrativos: sem dados, o mapa fica vazio e exibe 0.
  const [purchasesByCourse, setPurchasesByCourse] = useState<Record<string, number>>({})
  // FRENTE 2: compras confirmadas com data/valor, para o gráfico de vendas.
  const [confirmedPayments, setConfirmedPayments] = useState<LandingSalesPoint[]>([])

  useEffect(() => {
    let alive = true
    listAllCoursePayments()
      .then((payments) => {
        if (!alive) return
        const map: Record<string, number> = {}
        const chartPoints: LandingSalesPoint[] = []
        for (const p of payments) {
          if (p.status !== 'confirmed' || !p.course) continue
          map[p.course] = (map[p.course] || 0) + 1
          chartPoints.push({ created: p.created, amount: Number(p.amount) || 0 })
        }
        setPurchasesByCourse(map)
        setConfirmedPayments(chartPoints)
      })
      .catch(() => {
        if (alive) {
          setPurchasesByCourse({})
          setConfirmedPayments([])
        }
      })
    return () => {
      alive = false
    }
  }, [])

  const handleCreateNew = (modo: 'builder' | 'html_importado' | 'embed_url' = 'builder') => {
    setEditingLanding(null)
    setBuilderInitialModo(modo)
    setBuilderOpen(true)
  }

  const handleEdit = (lp: LandingPageRecord) => {
    setEditingLanding(lp)
    setBuilderOpen(true)
  }

  // Rascunho vinculado a curso: abre o construtor da etapa 3 do wizard de curso
  // pré-carregado com o registro clicado (upsert no mesmo landing_pages).
  const handleEditInWizard = (lp: LandingPageRecord) => {
    if (!lp.curso_id) {
      toast.error('Este rascunho não está vinculado a um curso.', {
        description:
          'Somente landings criadas pelo wizard de curso (com curso vinculado) podem ser editadas aqui.',
      })
      return
    }
    setWizardLanding(lp)
    setWizardOpen(true)
  }

  const handleDelete = async (id: string, nome: string) => {
    if (!confirm(`Deseja realmente excluir a landing page "${nome}"?`)) return
    try {
      const ok = await deleteLandingPage(id)
      if (ok) {
        toast.success('Landing page excluída.')
        await loadPages()
      }
    } catch {
      toast.error('Erro ao excluir a página.')
    }
  }

  // Duplicação real: cria um novo registro em landing_pages (rascunho, slug único
  // sufixado -2/-3..., título " (cópia)", contadores zerados).
  const handleDuplicate = async (lp: LandingPageRecord) => {
    try {
      const copy = await duplicateLandingPage(lp)
      if (!copy) {
        toast.error('Não foi possível duplicar a landing page.')
        return
      }
      toast.success(`Cópia criada: "${copy.nome}" (slug /lp/${copy.slug}).`, {
        description: 'A cópia foi salva como rascunho com métricas zeradas.',
      })
      await loadPages()
    } catch {
      toast.error('Erro ao duplicar landing page.')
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

  const totalPages = pages.length
  const publishedPages = pages.filter((p) => p.status === 'publicada').length
  const totalViews = pages.reduce((acc, p) => acc + (p.views_count || 0), 0)
  const totalLeads = pages.reduce((acc, p) => acc + (p.leads_count || 0), 0)
  const conversionRate = totalViews > 0 ? ((totalLeads / totalViews) * 100).toFixed(1) : '0.0'

  return (
    <div className="space-y-6">
      {/* BANNER ROXO FIEL À CAPTURA 2 */}
      <div className="rounded-2xl p-6 sm:p-7 bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-700 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20">
            <Globe className="w-7 h-7 text-white" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Landing Pages</h2>
            <p className="text-purple-100 text-xs sm:text-sm mt-0.5">
              Crie, importe e publique páginas de alta conversão
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              toast.info('Configurações Globais', {
                description: 'Pixels de rastreio, domínio personalizado e SEO padrão.',
              })
            }
            className="border-white/30 text-white hover:bg-white/10 bg-transparent text-xs font-semibold h-9 rounded-lg gap-1.5"
          >
            <Settings className="w-4 h-4" />
            Configurações
          </Button>

          <Button
            type="button"
            onClick={() => handleCreateNew('builder')}
            className="bg-purple-800 hover:bg-purple-900 text-white text-xs font-bold h-9 rounded-lg gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nova Página
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleCreateNew('html_importado')}
            className="border-white/30 text-white hover:bg-white/10 bg-transparent text-xs font-semibold h-9 rounded-lg gap-1.5"
          >
            <Upload className="w-4 h-4" />
            Importar HTML
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => handleCreateNew('embed_url')}
            className="border-white/30 text-white hover:bg-white/10 bg-transparent text-xs font-semibold h-9 rounded-lg gap-1.5"
          >
            <Globe className="w-4 h-4" />
            Importar Embed
          </Button>
        </div>
      </div>

      {/* BARRA DE ABAS FIÉIS À CAPTURA 2 */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto pb-2 text-xs font-medium">
        <button
          type="button"
          onClick={() => setActiveSubTab('paginas')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
            activeSubTab === 'paginas'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Páginas
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('leads')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
            activeSubTab === 'leads'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-purple-500" />
          Leads
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('gerador_ia')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
            activeSubTab === 'gerador_ia'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-500" />
          Gerador IA
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('analytics')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
            activeSubTab === 'analytics'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Eye className="w-3.5 h-3.5 text-purple-500" />
          Analytics
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('otimizador_ia')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
            activeSubTab === 'otimizador_ia'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          Otimizador IA
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('versoes')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
            activeSubTab === 'versoes'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          Versões
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('incorporar')}
          className={`px-4 py-2 rounded-lg font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 border ${
            activeSubTab === 'incorporar'
              ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          &lt;&gt; Incorporar
        </button>
      </div>

      {activeSubTab === 'gerador_ia' ? (
        <AdminMarketingAiToolsTab />
      ) : activeSubTab === 'leads' ? (
        <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
          <TrendingUp className="w-10 h-10 text-purple-600 mx-auto" />
          <h3 className="text-lg font-bold text-slate-900">Leads Captados por Landing Page</h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Total consolidado: <strong className="text-purple-700">{totalLeads} leads</strong>.
            Consulte a aba Captação ou Régua de Atendimento para disparar fluxos.
          </p>
        </div>
      ) : (
        <>
          {/* CARDS DE MÉTRICAS FIÉIS À CAPTURA 2 (5 colunas) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {/* Total */}
            <div className="p-4 rounded-2xl border border-purple-200/80 bg-white shadow-sm flex flex-col items-center justify-center text-center">
              <Globe className="w-5 h-5 text-purple-600 mb-1" />
              <strong className="text-2xl sm:text-3xl font-extrabold text-purple-900">
                {totalPages}
              </strong>
              <span className="text-xs text-slate-500 font-medium">Total</span>
            </div>

            {/* Publicadas */}
            <div className="p-4 rounded-2xl border border-purple-200/80 bg-white shadow-sm flex flex-col items-center justify-center text-center">
              <CheckCircle2 className="w-5 h-5 text-purple-600 mb-1" />
              <strong className="text-2xl sm:text-3xl font-extrabold text-purple-900">
                {publishedPages}
              </strong>
              <span className="text-xs text-slate-500 font-medium">Publicadas</span>
            </div>

            {/* Visualizações */}
            <div className="p-4 rounded-2xl border border-purple-200/80 bg-white shadow-sm flex flex-col items-center justify-center text-center">
              <Eye className="w-5 h-5 text-purple-600 mb-1" />
              <strong className="text-2xl sm:text-3xl font-extrabold text-purple-900">
                {totalViews}
              </strong>
              <span className="text-xs text-slate-500 font-medium">Visualizações</span>
            </div>

            {/* Conversões */}
            <div className="p-4 rounded-2xl border border-purple-200/80 bg-white shadow-sm flex flex-col items-center justify-center text-center">
              <TrendingUp className="w-5 h-5 text-purple-600 mb-1" />
              <strong className="text-2xl sm:text-3xl font-extrabold text-purple-900">
                {totalLeads}
              </strong>
              <span className="text-xs text-slate-500 font-medium">Conversões</span>
            </div>

            {/* Taxa Conv. */}
            <div className="p-4 rounded-2xl border border-purple-200/80 bg-white shadow-sm flex flex-col items-center justify-center text-center col-span-2 sm:col-span-1">
              <Sparkles className="w-5 h-5 text-purple-600 mb-1" />
              <strong className="text-2xl sm:text-3xl font-extrabold text-purple-900">
                {conversionRate}%
              </strong>
              <span className="text-xs text-slate-500 font-medium">Taxa Conv.</span>
            </div>
          </div>

          {/* FRENTE 2: GRÁFICO DE VENDAS (somente course_payments confirmed) */}
          <LandingSalesChartCard payments={confirmedPayments} windowDays={30} />

          {/* 3 CARDS DE AÇÃO RÁPIDA FIÉIS À CAPTURA 2 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => handleCreateNew('builder')}
              className="p-4 sm:p-5 rounded-2xl border border-purple-200 bg-white hover:bg-purple-50/40 hover:shadow-md transition-all text-left flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-purple-700">
                    Criar com Template
                  </h4>
                  <p className="text-xs text-slate-500">6 templates prontos para usar</p>
                </div>
              </div>
              <span className="text-slate-400 group-hover:text-purple-600 text-lg font-bold">
                &rsaquo;
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleCreateNew('html_importado')}
              className="p-4 sm:p-5 rounded-2xl border border-purple-200 bg-white hover:bg-purple-50/40 hover:shadow-md transition-all text-left flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <FileCode className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-purple-700">
                    Importar HTML
                  </h4>
                  <p className="text-xs text-slate-500">Cole código ou suba arquivo .html</p>
                </div>
              </div>
              <span className="text-slate-400 group-hover:text-purple-600 text-lg font-bold">
                &rsaquo;
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleCreateNew('embed_url')}
              className="p-4 sm:p-5 rounded-2xl border border-purple-200 bg-white hover:bg-purple-50/40 hover:shadow-md transition-all text-left flex items-center justify-between cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-purple-700">
                    Importar Página Embed
                  </h4>
                  <p className="text-xs text-slate-500">Servir URL externa na rota pública</p>
                </div>
              </div>
              <span className="text-slate-400 group-hover:text-purple-600 text-lg font-bold">
                &rsaquo;
              </span>
            </button>
          </div>

          {/* LISTAGEM "Suas Landing Pages" FIEL À CAPTURA 2 */}
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Globe className="w-4 h-4 text-purple-600" />
                Suas Landing Pages
              </h3>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por nome ou slug..."
                  className="pl-9 h-9 text-xs bg-slate-50 border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="p-4 sm:p-5">
              {loading ? (
                <div className="py-12 text-center text-slate-500">
                  <RefreshCw className="mx-auto h-6 w-6 animate-spin text-purple-600 mb-2" />
                  Carregando landing pages...
                </div>
              ) : filteredPages.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-xl">
                  <p className="text-slate-500 text-sm mb-3">Nenhuma landing page encontrada.</p>
                  <Button
                    onClick={() => handleCreateNew('builder')}
                    className="bg-purple-600 text-white font-bold text-xs"
                  >
                    + Criar Primeira Página
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredPages.map((lp) => {
                    const views = lp.views_count || 0
                    const leads = lp.leads_count || 0
                    const compras = lp.curso_id ? purchasesByCourse[lp.curso_id] || 0 : 0
                    const taxa = views > 0 ? `${((leads / views) * 100).toFixed(1)}%` : '—'

                    return (
                      <div
                        key={lp.id}
                        className="p-4 rounded-xl border border-slate-200 hover:border-purple-200 hover:shadow-sm bg-white transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                      >
                        {/* Bloco Esquerda (Ícone, Nome, Slug com botão copiar) */}
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
                            <Globe className="w-5 h-5" />
                          </div>

                          <div className="min-w-0">
                            <h4 className="font-extrabold text-slate-900 text-base leading-snug">
                              {lp.nome}
                            </h4>
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-mono mt-0.5">
                              <span>&#x2194;</span>
                              <span>/lp/{lp.slug}</span>
                              <button
                                type="button"
                                onClick={() => handleCopyLink(lp.slug)}
                                className="text-slate-400 hover:text-purple-600 p-0.5"
                                title="Copiar URL"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Bloco Centro: Estatísticas de Conversão */}
                        <div className="flex items-center gap-6 text-center shrink-0 self-center md:self-auto">
                          <div>
                            <span className="block text-base font-bold text-slate-900">
                              {views}
                            </span>
                            <span className="text-[11px] text-slate-500">views</span>
                          </div>

                          <div>
                            <span className="block text-base font-bold text-slate-900">
                              {leads}
                            </span>
                            <span className="text-[11px] text-slate-500">conversões</span>
                          </div>

                          <div>
                            <span className="block text-base font-bold text-purple-700">
                              {taxa}
                            </span>
                            <span className="text-[11px] text-slate-500">taxa</span>
                          </div>

                          <div>
                            <span className="block text-base font-bold text-emerald-700">
                              {compras}
                            </span>
                            <span className="text-[11px] text-slate-500">compras</span>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-bold shadow-xs ${
                              lp.status === 'publicada'
                                ? 'bg-purple-600 text-white'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {lp.status === 'publicada' ? 'Publicada' : 'Rascunho'}
                          </span>
                        </div>

                        {/* Bloco Direita: Ícones de Ação fiéis à captura 2 */}
                        <div className="flex items-center gap-1.5 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100 justify-end">
                          <a
                            href={`/lp/${lp.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Abrir Página"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>

                          <button
                            type="button"
                            onClick={() => handleCopyLink(lp.slug)}
                            className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Compartilhar Link"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleEdit(lp)}
                            className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Editar Landing Page"
                          >
                            <Edit className="w-4 h-4" />
                          </button>

                          {lp.status === 'rascunho' && (
                            <button
                              type="button"
                              onClick={() => handleEditInWizard(lp)}
                              className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-bold text-purple-700 hover:text-purple-800 hover:bg-purple-50 border border-purple-200 rounded-lg transition-colors"
                              title="Editar no construtor da etapa 3 do wizard de curso"
                            >
                              <Settings className="w-3.5 h-3.5" />
                              Editar no Wizard
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDuplicate(lp)}
                            className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Duplicar"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadLandingHtmlFile(lp)}
                            className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Exportar HTML"
                          >
                            <Download className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(lp.id, lp.nome)}
                            className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Excluir"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* MODAL DO CONSTRUTOR FIEL À CAPTURA 1 */}
          <LandingPageBuilderModal
            open={builderOpen}
            onOpenChange={setBuilderOpen}
            initialLanding={editingLanding}
            initialModoRender={builderInitialModo}
            onSaved={() => {
              void loadPages()
            }}
          />

          {/* Wizard de curso (etapa 3) aberto pelo botão Editar de rascunhos */}
          <CourseSetupWizardModal
            open={wizardOpen}
            courseId={wizardLanding?.curso_id || undefined}
            initialStep={3}
            initialLanding={wizardLanding}
            onClose={() => {
              setWizardOpen(false)
              setWizardLanding(null)
              void loadPages()
            }}
          />
        </>
      )}
    </div>
  )
}
