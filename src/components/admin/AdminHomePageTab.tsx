import { useState, useEffect, useMemo } from 'react'
import {
  GripVertical,
  Plus,
  RefreshCw,
  Search,
  ExternalLink,
  Eye,
  Check,
  X,
  Layers,
  Sparkles,
  ArrowUpDown,
  Filter,
  Globe,
  Settings,
  HelpCircle,
  AlertCircle,
  FileText,
  Sliders,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  getHomePageSections,
  saveHomePageSections,
  getHomePageSeo,
  saveHomePageSeo,
  TEMPLATES_NATIVOS_MUDARCURSO,
  DEFAULT_SEO_CONFIG,
  type HomePageSectionItem,
  type HomePageSeoConfig,
  type SectionTemplateItem,
} from '@/services/homePage'

export default function AdminHomePageTab() {
  const [activeSubTab, setActiveSubTab] = useState<'secoes' | 'conteudo'>('secoes')
  const [conteudoTab, setConteudoTab] = useState<'seo' | 'cards' | 'historias'>('seo')

  // Estado das seções
  const [sections, setSections] = useState<HomePageSectionItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Filtros e busca
  const [searchQuery, setSearchQuery] = useState('')
  const [tipoFilter, setTipoFilter] = useState<'todos' | 'Nativa' | 'Custom'>('todos')
  const [sortAsc, setSortAsc] = useState(false)

  // Modal de Templates
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false)

  // Estado do SEO
  const [seoConfig, setSeoConfig] = useState<HomePageSeoConfig>(DEFAULT_SEO_CONFIG)
  const [savingSeo, setSavingSeo] = useState(false)

  // Drag and drop state simples
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  useEffect(() => {
    carregarDados()
  }, [])

  const carregarDados = async () => {
    setLoading(true)
    try {
      const [secData, seoData] = await Promise.all([getHomePageSections(), getHomePageSeo()])
      if (secData && secData.length > 0) {
        setSections(secData)
      }
      if (seoData) {
        setSeoConfig(seoData)
      }
    } catch (err) {
      toast.error('Erro ao carregar configurações da Home Page.')
    } finally {
      setLoading(false)
    }
  }

  // Estatísticas do topo (conforme capturas: 28 total / 9 publicadas / 4 custom / 0 embeds)
  const stats = useMemo(() => {
    const total = sections.length
    const publicadas = sections.filter((s) => s.status === 'Publicada').length
    const custom = sections.filter((s) => s.tipo === 'Custom').length
    const embeds = 0
    return { total, publicadas, custom, embeds }
  }, [sections])

  // Filtragem da lista
  const filteredSections = useMemo(() => {
    let result = [...sections]

    if (tipoFilter !== 'todos') {
      result = result.filter((s) => s.tipo === tipoFilter)
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (s) =>
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          (s.url && s.url.toLowerCase().includes(q)),
      )
    }

    if (sortAsc) {
      result.sort((a, b) => a.title.localeCompare(b.title))
    } else {
      result.sort((a, b) => a.order - b.order)
    }

    return result
  }, [sections, tipoFilter, searchQuery, sortAsc])

  // Ações de Seções
  const handleToggleStatus = async (id: string) => {
    const updated = sections.map((s) => {
      if (s.id === id) {
        const nextStatus = s.status === 'Publicada' ? 'Rascunho' : 'Publicada'
        return { ...s, status: nextStatus as 'Publicada' | 'Rascunho' }
      }
      return s
    })
    setSections(updated)
    try {
      await saveHomePageSections(updated)
      toast.success('Status da seção atualizado com sucesso!')
    } catch {
      toast.error('Erro ao salvar alteração.')
    }
  }

  const handleUpdateVariante = async (id: string, novaVariante: string) => {
    const updated = sections.map((s) => {
      if (s.id === id) {
        return { ...s, variante: novaVariante }
      }
      return s
    })
    setSections(updated)
    try {
      await saveHomePageSections(updated)
      toast.success('Variante atualizada!')
    } catch {
      toast.error('Erro ao atualizar variante.')
    }
  }

  const handlePublicarTodas = async () => {
    const updated = sections.map((s) => ({
      ...s,
      status: 'Publicada' as const,
    }))
    setSections(updated)
    try {
      await saveHomePageSections(updated)
      toast.success('Todas as seções foram publicadas na Home!')
    } catch {
      toast.error('Erro ao publicar todas as seções.')
    }
  }

  const handleDespublicarCustom = async () => {
    const updated = sections.map((s) => {
      if (s.tipo === 'Custom') {
        return { ...s, status: 'Rascunho' as const }
      }
      return s
    })
    setSections(updated)
    try {
      await saveHomePageSections(updated)
      toast.success('Seções Custom definidas como Rascunho.')
    } catch {
      toast.error('Erro ao despublicar seções custom.')
    }
  }

  // Reordenação via Drag & Drop
  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
  }

  const handleDrop = async (dropIndex: number) => {
    if (draggedIndex === null || draggedIndex === dropIndex) return

    const reordered = [...sections]
    const [moved] = reordered.splice(draggedIndex, 1)
    reordered.splice(dropIndex, 0, moved)

    // Atualiza campo order
    const updated = reordered.map((item, idx) => ({
      ...item,
      order: idx + 1,
    }))

    setSections(updated)
    setDraggedIndex(null)

    try {
      await saveHomePageSections(updated)
      toast.success('Ordem das seções atualizada!')
    } catch {
      toast.error('Erro ao salvar nova ordem.')
    }
  }

  // Adicionar Template do Modal de Templates
  const handleAddTemplate = async (tpl: SectionTemplateItem) => {
    const exists = sections.some((s) => s.title === tpl.title)
    if (exists) {
      toast.info(`O template "${tpl.title}" já está na lista da sua home.`)
      return
    }

    const newSec: HomePageSectionItem = {
      id: `sec-${Date.now()}`,
      num: sections.length + 1,
      emoji: tpl.emoji,
      title: tpl.title,
      tipo: 'Nativa',
      description: tpl.description,
      status: 'Publicada',
      variante: tpl.defaultVariante,
      categoria: tpl.categoria,
      url: tpl.url,
      order: sections.length + 1,
    }

    const updated = [...sections, newSec]
    setSections(updated)
    try {
      await saveHomePageSections(updated)
      toast.success(`Template "${tpl.title}" adicionado e publicado!`)
    } catch {
      toast.error('Erro ao adicionar template.')
    }
  }

  // Salvar SEO
  const handleSaveSeo = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingSeo(true)
    try {
      await saveHomePageSeo(seoConfig)
      toast.success('SEO da Home publicado com sucesso! Meta tags atualizadas.')
    } catch {
      toast.error('Erro ao publicar dados de SEO.')
    } finally {
      setSavingSeo(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb idêntico à captura: Conteúdo > Blog > 🏠 Home Page */}
      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
        <span className="text-slate-600">Conteúdo</span>
        <span className="text-slate-300">/</span>
        <span className="text-slate-600">Blog</span>
        <span className="text-slate-300">/</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100/70 px-3 py-1 text-xs font-black text-violet-900 border border-violet-200/60 shadow-2xs">
          <span>🏠</span> Home Page
        </span>
      </div>

      {/* Topo: Seletor de visualização (Seções vs Conteúdo da home) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-violet-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🏠</span>
            <h2 className="text-xl sm:text-2xl font-black text-violet-950 tracking-tight">
              Gerenciador da Home Page
            </h2>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Gerencie as seções da página inicial de vendas e marca, variantes e metadados de SEO.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-violet-100/70 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveSubTab('secoes')}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeSubTab === 'secoes'
                  ? 'bg-white text-violet-900 shadow-xs'
                  : 'text-violet-700 hover:text-violet-900'
              }`}
            >
              Seções da Home
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('conteudo')}
              className={`rounded-lg px-3 py-1.5 transition ${
                activeSubTab === 'conteudo'
                  ? 'bg-white text-violet-900 shadow-xs'
                  : 'text-violet-700 hover:text-violet-900'
              }`}
            >
              Conteúdo da home (SEO)
            </button>
          </div>

          <a href="/" target="_blank" rel="noreferrer">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50 gap-1.5"
            >
              <Eye className="h-3.5 w-3.5" />
              Ver Home Pública
            </Button>
          </a>
        </div>
      </div>

      {activeSubTab === 'secoes' ? (
        <div className="space-y-6">
          {/* Contadores da captura: 28 total / 9 publicadas / 4 custom / 0 embeds */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-violet-100 bg-white p-4 shadow-2xs">
              <span className="text-xs font-bold text-muted-foreground">Total de Seções</span>
              <p className="text-2xl font-black text-violet-950 mt-1">{stats.total}</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-2xs">
              <span className="text-xs font-bold text-emerald-800">Publicadas na Home</span>
              <p className="text-2xl font-black text-emerald-700 mt-1">{stats.publicadas}</p>
            </div>
            <div className="rounded-2xl border border-purple-100 bg-purple-50/50 p-4 shadow-2xs">
              <span className="text-xs font-bold text-purple-800">Seções Custom</span>
              <p className="text-2xl font-black text-purple-700 mt-1">{stats.custom}</p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 shadow-2xs">
              <span className="text-xs font-bold text-slate-600">Embeds Ativos</span>
              <p className="text-2xl font-black text-slate-800 mt-1">{stats.embeds}</p>
            </div>
          </div>

          {/* Barra de Ações e Filtros (conforme capturas) */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Buscar por título, slug ou URL..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="rounded-xl pl-9 text-xs border-violet-200"
                />
              </div>

              {/* Filtro por Tipo */}
              <select
                value={tipoFilter}
                onChange={(e) => setTipoFilter(e.target.value as any)}
                className="h-9 rounded-xl border border-violet-200 bg-white px-3 text-xs font-bold text-slate-700 focus:outline-none"
              >
                <option value="todos">Todos os tipos</option>
                <option value="Nativa">Nativas</option>
                <option value="Custom">Custom</option>
              </select>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortAsc(!sortAsc)}
                className="rounded-xl border-violet-200 text-xs font-bold text-slate-700 hover:bg-violet-50 gap-1 shrink-0"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-violet-600" />
                {sortAsc ? 'Ordem A-Z' : 'Ordem Padrão'}
              </Button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button
                size="sm"
                onClick={() => setTemplatesModalOpen(true)}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black gap-1.5 shadow-xs"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Templates de Seções
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handlePublicarTodas}
                className="rounded-xl border-violet-200 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
              >
                Publicar todas
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={handleDespublicarCustom}
                className="rounded-xl border-violet-200 text-xs font-bold text-amber-700 hover:bg-amber-50"
              >
                Despublicar custom
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={carregarDados}
                className="rounded-xl text-xs font-bold text-slate-600 hover:bg-violet-50"
                title="Recarregar dados"
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Lista das 28 seções com alça drag-and-drop e controle de variante */}
          <div className="rounded-3xl border border-violet-100 bg-white overflow-hidden shadow-sm">
            <div className="border-b border-violet-100 bg-violet-50/50 px-4 py-3 text-xs font-black text-violet-950 grid grid-cols-12 gap-3 items-center">
              <div className="col-span-1 text-center">#</div>
              <div className="col-span-5 sm:col-span-4">Seção & Descrição</div>
              <div className="col-span-2 hidden sm:block">Tipo</div>
              <div className="col-span-3 sm:col-span-3">Variante</div>
              <div className="col-span-3 sm:col-span-2 text-right">Status / Ação</div>
            </div>

            <div className="divide-y divide-violet-100/70">
              {loading ? (
                <div className="py-12 text-center text-xs font-bold text-muted-foreground">
                  Carregando seções...
                </div>
              ) : filteredSections.length === 0 ? (
                <div className="py-12 text-center text-xs font-bold text-muted-foreground">
                  Nenhuma seção encontrada com os filtros selecionados.
                </div>
              ) : (
                filteredSections.map((sec, index) => {
                  const isPublished = sec.status === 'Publicada'
                  return (
                    <div
                      key={sec.id}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDrop={() => handleDrop(index)}
                      className={`px-4 py-3.5 text-xs grid grid-cols-12 gap-3 items-center transition hover:bg-violet-50/40 ${
                        draggedIndex === index ? 'opacity-40 bg-violet-100' : ''
                      }`}
                    >
                      {/* Alça e Número */}
                      <div className="col-span-1 flex items-center justify-center gap-1 cursor-grab active:cursor-grabbing text-slate-400 hover:text-violet-600">
                        <GripVertical className="h-4 w-4" />
                        <span className="font-mono text-[11px] font-bold text-slate-500">
                          {sec.num || index + 1}
                        </span>
                      </div>

                      {/* Emoji, Título e Descrição */}
                      <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5 min-w-0">
                        <span className="text-xl shrink-0">{sec.emoji || '✨'}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-black text-violet-950 truncate">{sec.title}</span>
                            {sec.url && (
                              <span className="text-[10px] text-violet-600 font-mono bg-violet-50 px-1.5 rounded">
                                {sec.url}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate">
                            {sec.description}
                          </p>
                        </div>
                      </div>

                      {/* Tipo: Nativa / Custom */}
                      <div className="col-span-2 hidden sm:block">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-black rounded-lg ${
                            sec.tipo === 'Nativa'
                              ? 'border-violet-200 text-violet-700 bg-violet-50/50'
                              : 'border-purple-200 text-purple-700 bg-purple-50/50'
                          }`}
                        >
                          {sec.tipo}
                        </Badge>
                      </div>

                      {/* Controle de Variante */}
                      <div className="col-span-3 sm:col-span-3">
                        <select
                          value={sec.variante}
                          onChange={(e) => handleUpdateVariante(sec.id, e.target.value)}
                          className="w-full text-[11px] font-bold text-slate-700 bg-white border border-violet-200 rounded-xl px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-violet-500 truncate"
                        >
                          <option value="Editorial minimalista">Editorial minimalista</option>
                          <option value="Grid de 3 colunas">Grid de 3 colunas</option>
                          <option value="CTA padrão">CTA padrão</option>
                          <option value="Passo a passo com timeline">
                            Passo a passo com timeline
                          </option>
                          <option value="Carrossel em cards modernos">
                            Carrossel em cards modernos
                          </option>
                          <option value="Grid interativo com filtros">
                            Grid interativo com filtros
                          </option>
                          <option value="Bento card em destaque">Bento card em destaque</option>
                          <option value="Contadores com gradiente violeta">
                            Contadores com gradiente violeta
                          </option>
                          <option value="Lista com ícones ilustrados">
                            Lista com ícones ilustrados
                          </option>
                          <option value="Faixa com campo direto">Faixa com campo direto</option>
                          <option value="Grid bento moderno">Grid bento moderno</option>
                        </select>
                      </div>

                      {/* Status / Ação Toggle */}
                      <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(sec.id)}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-black transition cursor-pointer shadow-2xs ${
                            isPublished
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {isPublished ? 'Publicada' : 'Rascunho'}
                        </button>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Aba de Conteúdo da Home (conforme Captura 2) */
        <div className="rounded-3xl border border-violet-100 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h3 className="text-xl font-black text-violet-950 tracking-tight">Conteúdo da home</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              SEO, textos e fotos das histórias e dos cards do login. Ao salvar, a home publicada é
              atualizada.
            </p>
          </div>

          {/* Sub-abas: SEO / Cards do login / Histórias */}
          <div className="inline-flex rounded-xl bg-violet-50 p-1 text-xs font-bold border border-violet-100">
            <button
              type="button"
              onClick={() => setConteudoTab('seo')}
              className={`rounded-lg px-4 py-1.5 transition ${
                conteudoTab === 'seo'
                  ? 'bg-white text-violet-950 shadow-xs'
                  : 'text-violet-700 hover:text-violet-900'
              }`}
            >
              SEO
            </button>
            <button
              type="button"
              onClick={() => setConteudoTab('cards')}
              className={`rounded-lg px-4 py-1.5 transition ${
                conteudoTab === 'cards'
                  ? 'bg-white text-violet-950 shadow-xs'
                  : 'text-violet-700 hover:text-violet-900'
              }`}
            >
              Cards do login
            </button>
            <button
              type="button"
              onClick={() => setConteudoTab('historias')}
              className={`rounded-lg px-4 py-1.5 transition ${
                conteudoTab === 'historias'
                  ? 'bg-white text-violet-950 shadow-xs'
                  : 'text-violet-700 hover:text-violet-900'
              }`}
            >
              Histórias
            </button>
          </div>

          {conteudoTab === 'seo' ? (
            <form onSubmit={handleSaveSeo} className="space-y-6 max-w-2xl">
              {/* Título (13/60) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <label htmlFor="seo-title">Título ({seoConfig.title.length}/60)</label>
                </div>
                <Input
                  id="seo-title"
                  type="text"
                  maxLength={60}
                  value={seoConfig.title}
                  onChange={(e) => setSeoConfig({ ...seoConfig, title: e.target.value })}
                  placeholder="MudarCurso —"
                  className="rounded-xl border-violet-200 text-xs"
                />
              </div>

              {/* Descrição (148/160) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <label htmlFor="seo-desc">Descrição ({seoConfig.description.length}/160)</label>
                </div>
                <Textarea
                  id="seo-desc"
                  rows={4}
                  maxLength={160}
                  value={seoConfig.description}
                  onChange={(e) => setSeoConfig({ ...seoConfig, description: e.target.value })}
                  placeholder="Cursos profissionalizantes SERPRÓ com turmas ao vivo..."
                  className="rounded-xl border-violet-200 text-xs leading-relaxed"
                />
              </div>

              {/* Tags separadas por vírgula */}
              <div className="space-y-1.5">
                <label htmlFor="seo-tags" className="block text-xs font-bold text-slate-700">
                  Tags (separadas por vírgula)
                </label>
                <Textarea
                  id="seo-tags"
                  rows={3}
                  value={seoConfig.tags}
                  onChange={(e) => setSeoConfig({ ...seoConfig, tags: e.target.value })}
                  placeholder="Cursos SERPRÓ, Cursos Profissionalizantes, Aulas ao Vivo..."
                  className="rounded-xl border-violet-200 text-xs leading-relaxed"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={savingSeo}
                  className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs"
                >
                  {savingSeo ? 'Publicando...' : 'Publicar SEO'}
                </Button>
              </div>
            </form>
          ) : conteudoTab === 'cards' ? (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Configurações visuais dos cards exibidos na tela pública de login e boas-vindas.
              </p>
              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 text-xs font-bold text-violet-900">
                Cards sincronizados com a identidade institucional Conectinove / SERPRÓ.
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Depoimentos e relatos inspiradores de alunos do Norte ao Sul do Brasil.
              </p>
              <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 text-xs font-bold text-violet-900">
                3 histórias em destaque cadastradas no banco de depoimentos.
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: Templates de Seções (fiel à Captura 1) */}
      <Dialog open={templatesModalOpen} onOpenChange={setTemplatesModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-8">
          <DialogHeader>
            <div className="flex items-center gap-2 text-violet-600">
              <Sparkles className="h-5 w-5" />
              <DialogTitle className="text-xl sm:text-2xl font-black text-violet-950 tracking-tight">
                Templates de Seções
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Escolha um template pronto para adicionar rapidamente à sua home page
            </DialogDescription>
          </DialogHeader>

          {/* Banner explicativo fiel à captura 1 */}
          <div className="mt-4 space-y-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-violet-900">
              SEÇÕES NATIVAS MUDARCURSO · 23 DISPONÍVEIS
            </h4>
            <p className="text-xs text-muted-foreground">
              Componentes prontos da plataforma, com dados vivos do banco. Ordenados por categoria —
              clique para adicionar à home ativa.
            </p>
          </div>

          {/* GRUPO 1: ESTRUTURA (5 templates) */}
          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between border-b border-violet-100 pb-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-600">
                ESTRUTURA
              </span>
              <span className="text-[11px] font-bold text-muted-foreground">
                {TEMPLATES_NATIVOS_MUDARCURSO.filter((t) => t.categoria === 'ESTRUTURA').length}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {TEMPLATES_NATIVOS_MUDARCURSO.filter((t) => t.categoria === 'ESTRUTURA').map(
                (tpl) => {
                  const alreadyAdded = sections.some((s) => s.title === tpl.title)
                  return (
                    <div
                      key={tpl.id}
                      className="rounded-2xl border border-violet-100 bg-white p-4 shadow-2xs hover:border-violet-300 transition flex flex-col justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{tpl.emoji}</span>
                          <h5 className="text-sm font-black text-violet-950">{tpl.title}</h5>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-violet-50 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {alreadyAdded && (
                            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-black text-purple-700">
                              Já adicionada
                            </span>
                          )}
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                            Estrutura
                          </span>
                        </div>

                        {!alreadyAdded && (
                          <Button
                            size="sm"
                            onClick={() => handleAddTemplate(tpl)}
                            className="rounded-xl h-7 px-2.5 text-[11px] font-black bg-violet-600 hover:bg-violet-700 text-white"
                          >
                            <Plus className="h-3 w-3 mr-1" /> Adicionar
                          </Button>
                        )}
                      </div>
                    </div>
                  )
                },
              )}
            </div>
          </div>

          {/* GRUPO 2: CONTEÚDO (Templates restantes) */}
          <div className="mt-8 space-y-3">
            <div className="flex items-center justify-between border-b border-violet-100 pb-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-violet-600">
                CONTEÚDO
              </span>
              <span className="text-[11px] font-bold text-muted-foreground">
                {TEMPLATES_NATIVOS_MUDARCURSO.filter((t) => t.categoria === 'CONTEÚDO').length}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {TEMPLATES_NATIVOS_MUDARCURSO.filter((t) => t.categoria === 'CONTEÚDO').map((tpl) => {
                const alreadyAdded = sections.some((s) => s.title === tpl.title)
                return (
                  <div
                    key={tpl.id}
                    className="rounded-2xl border border-violet-100 bg-white p-4 shadow-2xs hover:border-violet-300 transition flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{tpl.emoji}</span>
                        <h5 className="text-sm font-black text-violet-950">{tpl.title}</h5>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {tpl.description}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-violet-50 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {alreadyAdded && (
                          <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-black text-purple-700">
                            Já adicionada
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                          Conteúdo
                        </span>
                      </div>

                      {!alreadyAdded && (
                        <Button
                          size="sm"
                          onClick={() => handleAddTemplate(tpl)}
                          className="rounded-xl h-7 px-2.5 text-[11px] font-black bg-violet-600 hover:bg-violet-700 text-white"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Adicionar
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
