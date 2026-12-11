// src/components/landing/LandingPageBuilderModal.tsx
import React, { useState, useEffect, useRef } from 'react'
import {
  X,
  Save,
  Rocket,
  Palette,
  Eye,
  Download,
  Upload,
  Globe,
  Code,
  Share2,
  Sliders,
  Sparkles,
  Edit,
  Layers,
  Check,
  Plus,
  Trash2,
  CreditCard,
  Layout,
  FileCode2,
  ExternalLink,
  Link2,
} from 'lucide-react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import type {
  LandingPageRecord,
  LandingPageConfig,
  LandingPageType,
  LandingPageStatus,
  LandingModoRender,
  FollowupEmailItem,
} from '@/types/landingPages'
import {
  DEFAULT_LANDING_CONFIG,
  DEFAULT_PESQUISA_IFRAME,
  createLandingPage,
  updateLandingPage,
  downloadLandingHtmlFile,
  sanitizeIframeCode,
  getFollowupSequenceByLanding,
} from '@/services/landingPages'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'
import { LandingPageLivePreview } from './LandingPageLivePreview'
import { LandingSeoAiTab } from './LandingSeoAiTab'
import { FollowupPreviewModal } from './FollowupPreviewModal'

interface LandingPageBuilderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialLanding?: LandingPageRecord | null
  initialModoRender?: LandingModoRender
  onSaved?: (record: LandingPageRecord) => void
}

type BuilderTab =
  | 'basico'
  | 'modo_render'
  | 'leads'
  | 'pagamento'
  | 'visual'
  | 'tema'
  | 'html'
  | 'seo'
  | 'ab'
  | 'embed'

export const LandingPageBuilderModal: React.FC<LandingPageBuilderModalProps> = ({
  open,
  onOpenChange,
  initialLanding,
  initialModoRender,
  onSaved,
}) => {
  const [activeTab, setActiveTab] = useState<BuilderTab>('basico')
  const [showPreview, setShowPreview] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  // Campos do formulário
  const [pageName, setPageName] = useState('')
  const [slug, setSlug] = useState('')
  const [tipo, setTipo] = useState<LandingPageType>('personalizada')
  const [cursoId, setCursoId] = useState<string>('nenhum')
  const [coursesList, setCoursesList] = useState<
    Array<{ id: string; title: string; slug: string }>
  >([])
  const [config, setConfig] = useState<LandingPageConfig>(DEFAULT_LANDING_CONFIG)

  // Modos avançados: builder vs html_importado vs embed_url
  const [modoRender, setModoRender] = useState<LandingModoRender>('builder')
  const [htmlRaw, setHtmlRaw] = useState<string>('')
  const [embedUrl, setEmbedUrl] = useState<string>('')
  const [canonicalUrl, setCanonicalUrl] = useState<string>('')
  const [robots, setRobots] = useState<string>('index,follow')

  // Modal de Régua de Follow-up
  const [followupModalOpen, setFollowupModalOpen] = useState(false)
  const [customEmails, setCustomEmails] = useState<FollowupEmailItem[]>([])

  // Embed / Link nativo
  const [newEmbedTitle, setNewEmbedTitle] = useState('')
  const [newEmbedInput, setNewEmbedInput] = useState('')
  const [nativeDetectedBadge, setNativeDetectedBadge] = useState<string | null>(null)

  // Input de arquivo HTML
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Carregar cursos disponíveis
  useEffect(() => {
    async function fetchCourses() {
      try {
        const records = await pb.collection('courses').getFullList<{
          id: string
          title: string
          slug: string
        }>({
          sort: 'title',
          requestKey: null,
        })
        setCoursesList(records)
      } catch (err) {
        console.warn('Erro ao carregar lista de cursos:', err)
      }
    }
    void fetchCourses()
  }, [])

  // Inicializar dados ao abrir/editar
  useEffect(() => {
    if (initialLanding) {
      setPageName(initialLanding.nome || '')
      setSlug(initialLanding.slug || '')
      setTipo(initialLanding.tipo || 'personalizada')
      setCursoId(initialLanding.curso_id || 'nenhum')
      setConfig(initialLanding.config || DEFAULT_LANDING_CONFIG)
      setModoRender(initialLanding.modo_render || 'builder')
      setHtmlRaw(initialLanding.html_raw || '')
      setEmbedUrl(initialLanding.embed_url || '')
      setCanonicalUrl(initialLanding.canonical_url || '')
      setRobots(initialLanding.robots || 'index,follow')

      // Carregar sequência de follow-up se houver
      void (async () => {
        const seq = await getFollowupSequenceByLanding(initialLanding.id)
        if (seq && seq.emails) {
          setCustomEmails(seq.emails)
        }
      })()
    } else {
      setPageName('')
      setSlug('')
      setTipo('personalizada')
      setCursoId('nenhum')
      setConfig(DEFAULT_LANDING_CONFIG)
      setModoRender(initialModoRender || 'builder')
      setHtmlRaw('')
      setEmbedUrl('')
      setCanonicalUrl('')
      setRobots('index,follow')
      setCustomEmails([])
      if (initialModoRender === 'html_importado') {
        setActiveTab('modo_render')
      } else if (initialModoRender === 'embed_url') {
        setActiveTab('modo_render')
      } else {
        setActiveTab('basico')
      }
    }
  }, [initialLanding, initialModoRender, open])

  // Analisa link colado para sugerir provedor nativo
  useEffect(() => {
    if (newEmbedInput.trim()) {
      const converted = convertCommonLinkToNativeEmbed(newEmbedInput, newEmbedTitle)
      if (converted) {
        setNativeDetectedBadge(converted.providerLabel)
      } else {
        setNativeDetectedBadge(null)
      }
    } else {
      setNativeDetectedBadge(null)
    }
  }, [newEmbedInput, newEmbedTitle])

  // Gerador automático de slug
  const handleNameChange = (val: string) => {
    setPageName(val)
    if (!initialLanding) {
      const autoSlug = val
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
      setSlug(autoSlug)
    }
  }

  // Upload de arquivo .html
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.name.endsWith('.html') && !file.name.endsWith('.htm')) {
      toast.error('Selecione um arquivo .html válido!')
      return
    }

    const reader = new FileReader()
    reader.onload = (ev) => {
      const content = ev.target?.result as string
      if (content) {
        setHtmlRaw(content)
        setModoRender('html_importado')
        if (!pageName) {
          const guessedName = file.name.replace(/\.html?$/i, '').replace(/[-_]/g, ' ')
          setPageName(guessedName.charAt(0).toUpperCase() + guessedName.slice(1))
          handleNameChange(guessedName)
        }
        toast.success(
          `Arquivo ${file.name} importado com sucesso! Modo de exibição definido como HTML Importado.`,
        )
      }
    }
    reader.onerror = () => {
      toast.error('Erro ao ler o arquivo HTML.')
    }
    reader.readAsText(file)
  }

  // Salvar (Rascunho ou Publicada)
  const handleSave = async (status: LandingPageStatus) => {
    if (!pageName.trim()) {
      toast.error('Informe o nome da página.')
      setActiveTab('basico')
      return
    }
    if (!slug.trim()) {
      toast.error('Informe o slug da URL.')
      setActiveTab('basico')
      return
    }

    if (modoRender === 'html_importado' && !htmlRaw.trim()) {
      toast.error(
        'Você selecionou o modo "HTML Importado", mas nenhum HTML foi colado ou carregado!',
      )
      setActiveTab('modo_render')
      return
    }

    if (modoRender === 'embed_url' && !embedUrl.trim()) {
      toast.error('Você selecionou o modo "Página Embed", mas nenhuma URL externa foi fornecida!')
      setActiveTab('modo_render')
      return
    }

    setIsSaving(true)
    try {
      const payload = {
        nome: pageName.trim(),
        slug: slug.trim(),
        tipo,
        curso_id: cursoId === 'nenhum' ? '' : cursoId,
        status,
        modo_render: modoRender,
        html_raw: htmlRaw,
        embed_url: embedUrl.trim(),
        canonical_url: canonicalUrl.trim(),
        robots: robots.trim(),
        config,
      }

      let savedRecord: LandingPageRecord
      if (initialLanding?.id) {
        savedRecord = await updateLandingPage(initialLanding.id, payload)
        toast.success(
          status === 'publicada'
            ? 'Landing page atualizada e publicada com sucesso!'
            : 'Rascunho atualizado com sucesso!',
        )
      } else {
        savedRecord = await createLandingPage(payload)
        toast.success(
          status === 'publicada'
            ? 'Nova Landing Page criada e publicada!'
            : 'Rascunho criado com sucesso!',
        )
      }

      onSaved?.(savedRecord)
      onOpenChange(false)
    } catch (err: unknown) {
      console.error('Erro ao salvar landing page:', err)
      const msg = err instanceof Error ? err.message : 'Verifique os campos.'
      toast.error(`Erro ao salvar: ${msg}`)
    } finally {
      setIsSaving(false)
    }
  }

  // Exportar HTML
  const handleExportHtml = () => {
    const mockRecord: LandingPageRecord = {
      id: initialLanding?.id || 'temp',
      nome: pageName || 'Landing Page',
      slug: slug || 'lp-temp',
      tipo,
      curso_id: cursoId === 'nenhum' ? '' : cursoId,
      status: 'publicada',
      modo_render: modoRender,
      html_raw: htmlRaw,
      embed_url: embedUrl,
      config,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    }
    downloadLandingHtmlFile(mockRecord)
    toast.success('Arquivo HTML exportado com sucesso!')
  }

  // Adicionar Embed Nativo ou Iframe Seguro
  const handleAddEmbed = () => {
    if (!newEmbedInput.trim()) {
      toast.error('Cole um link ou código de iframe.')
      return
    }

    // Tenta primeiro converter como link nativo inteligente (YouTube, Instagram, Tally, Spotify, Maps, etc.)
    const converted = convertCommonLinkToNativeEmbed(newEmbedInput, newEmbedTitle)
    if (converted) {
      const newEmbed = {
        id: `embed-${Date.now()}`,
        titulo:
          newEmbedTitle.trim() || converted.cardNativePreview?.title || converted.providerLabel,
        codigo: converted.iframeHtml,
        posicao: 'bottom' as const,
        provider: converted.provider,
        original_url: converted.originalUrl,
        aspect_ratio: converted.aspectRatio,
        altura: converted.defaultHeight,
      }

      setConfig((prev) => ({
        ...prev,
        embeds: [...(prev.embeds || []), newEmbed],
      }))
      setNewEmbedInput('')
      setNewEmbedTitle('')
      toast.success(`Embed nativo [${converted.providerLabel}] inserido com sucesso!`)
      return
    }

    // Fallback do sanitizeIframeCode
    const { valid, html, providerLabel } = sanitizeIframeCode(newEmbedInput, newEmbedTitle)
    if (!valid) {
      toast.error(
        'URL ou código de embed inválido. Certifique-se de colar uma URL HTTP/HTTPS ou tag <iframe>.',
      )
      return
    }

    const newEmbed = {
      id: `embed-${Date.now()}`,
      titulo: newEmbedTitle.trim() || providerLabel || 'Embed Integrado',
      codigo: html,
      posicao: 'bottom' as const,
    }

    setConfig((prev) => ({
      ...prev,
      embeds: [...(prev.embeds || []), newEmbed],
    }))
    setNewEmbedInput('')
    setNewEmbedTitle('')
    toast.success('Embed adicionado com sucesso!')
  }

  const handleRemoveEmbed = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      embeds: prev.embeds.filter((item) => item.id !== id),
    }))
  }

  // Templates prontos
  const handleApplyTemplate = (type: 'empreste-lucres' | 'vendas-curso') => {
    if (type === 'empreste-lucres') {
      setPageName('EMPRESTE LUCRES')
      setSlug('e')
      setTipo('leads')
      setModoRender('builder')
      setConfig({
        ...config,
        hero: {
          headline: 'EMPRESTE LUCRES — Domine o Mercado de Crédito e Fature Alto',
          subheadline:
            'Aprenda a operar no mercado financeiro com segurança e chancela do MEC. Sem precisar de capital próprio.',
          cta_text: 'QUERO COMEÇAR AGORA',
          badge: 'CERTIFICAÇÃO RECONHECIDA PELO MEC',
          hero_image:
            'https://img.usecurling.com/p/1280/720?q=credit%20finance%20investment%20banking&color=purple',
        },
        leads: {
          form_title: 'Garanta Seu Acesso ao Guia Empreste Lucres',
          form_subtitle:
            'Preencha os dados abaixo e receba o material instantaneamente em seu e-mail e WhatsApp.',
          button_text: 'ACESSAR MEU MATERIAL AGORA',
          fields: ['nome', 'email', 'whatsapp'],
          success_message: 'Parabéns! Seu material foi liberado com sucesso.',
        },
      })
      toast.success('Template EMPRESTE LUCRES aplicado!')
    } else {
      toast.success('Template aplicado!')
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-full max-w-none sm:max-w-[1500px] h-[92dvh] max-h-[92dvh] p-0 overflow-hidden rounded-none sm:rounded-3xl border-2 border-violet-100 shadow-2xl bg-white dark:bg-card flex flex-col">
          {/* CABEÇALHO */}
          <div className="px-6 py-4 border-b border-purple-100 bg-white dark:bg-card dark:border-white/10 flex flex-wrap items-center justify-between gap-4 shrink-0">
            <div>
              <DialogTitle className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Edit className="w-5 h-5 text-purple-600" />
                <span>
                  {initialLanding ? 'Editar Página que Vende' : 'Criar Nova Página que Vende'}
                </span>
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Importe HTML, integre embeds com aparência nativa, configure SEO avançado e
                personalize cada detalhe
              </p>
            </div>

            {/* BOTÕES DE TOPO */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleApplyTemplate('empreste-lucres')}
                className="rounded-lg text-xs font-semibold border-purple-300 text-purple-700 hover:bg-purple-50 gap-1.5 h-9"
              >
                <Palette className="h-3.5 w-3.5" />
                Templates
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(!showPreview)}
                className="rounded-lg text-xs font-semibold border-purple-300 text-purple-700 hover:bg-purple-50 gap-1.5 h-9"
              >
                <Eye className="h-3.5 w-3.5" />
                {showPreview ? 'Ocultar Preview' : 'Preview Ao Vivo'}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportHtml}
                className="rounded-lg text-xs font-semibold border-purple-200 text-purple-600 hover:bg-purple-50 gap-1.5 h-9"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar HTML
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => handleApplyTemplate('empreste-lucres')}
                className="rounded-lg text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm gap-1.5 h-9"
              >
                <Rocket className="h-3.5 w-3.5" />🚀 Promoção de Curso
              </Button>
            </div>
          </div>

          {/* CORPO: 2 COLUNAS NO DESKTOP, EMPILHADAS NO MOBILE (PREVIEW COLAPSÁVEL PELO BOTÃO DE TOPO) */}
          <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
            {/* COLUNA ESQUERDA */}
            <div
              className={`flex flex-col border-b lg:border-b-0 lg:border-r border-violet-100 dark:border-white/10 lg:flex-1 lg:overflow-hidden ${
                showPreview ? 'lg:max-w-[55%]' : 'max-w-full'
              }`}
            >
              {/* BARRA DE ABAS */}
              <div className="px-6 py-2.5 border-b border-violet-100 bg-violet-50/40 dark:bg-white/[0.02] dark:border-white/10 flex items-center gap-1.5 overflow-x-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('basico')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'basico'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  ⚙ Básico
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('modo_render')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'modo_render'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <FileCode2 className="h-3 w-3" /> Importar HTML / Embed
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('leads')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'leads'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  ◎ Leads
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('pagamento')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'pagamento'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <CreditCard className="h-3 w-3" /> Pagamento
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('visual')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'visual'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Layout className="h-3 w-3" /> Visual
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tema')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'tema'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Palette className="h-3 w-3" /> Tema
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('html')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'html'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Code className="h-3 w-3" /> Scripts & CSS
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('seo')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'seo'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Globe className="h-3 w-3" /> SEO Avançado & IA
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('ab')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'ab'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Sliders className="h-3 w-3" /> A/B
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('embed')}
                  className={`px-3 sm:px-4 min-h-10 whitespace-nowrap shrink-0 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'embed'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Share2 className="h-3 w-3" /> Embeds Nativos
                </button>
              </div>

              {/* CONTEÚDO DAS ABAS */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* ABA 1: BÁSICO */}
                {activeTab === 'basico' && (
                  <div className="space-y-6">
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-violet-600 text-lg">⚙</span>
                          <h3 className="text-base font-black text-foreground">
                            Informações Básicas
                          </h3>
                        </div>
                        <p className="text-xs text-muted-foreground font-medium">
                          Defina o nome, URL pública e tipo da sua página de vendas
                        </p>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Nome da Página *
                          </label>
                          <Input
                            value={pageName}
                            onChange={(e) => handleNameChange(e.target.value)}
                            placeholder="Ex: Curso de Assistente Administrativo"
                            className="rounded-xl text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Slug (URL Pública) *
                          </label>
                          <div className="flex items-center rounded-xl border border-input bg-background overflow-hidden focus-within:ring-2 focus-within:ring-violet-500">
                            <span className="px-3 py-2 text-xs font-mono text-muted-foreground bg-gray-50 dark:bg-white/5 border-r border-input">
                              /lp/
                            </span>
                            <input
                              type="text"
                              value={slug}
                              onChange={(e) => setSlug(e.target.value)}
                              placeholder="assistente-adm"
                              className="flex-1 px-3 py-2 text-xs font-mono bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Tipo de Página
                          </label>
                          <Select
                            value={tipo}
                            onValueChange={(val: LandingPageType) => setTipo(val)}
                          >
                            <SelectTrigger className="rounded-xl text-xs">
                              <SelectValue placeholder="Selecione o tipo" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl">
                              <SelectItem value="vendas">🛒 Vendas (Conversão Direta)</SelectItem>
                              <SelectItem value="leads">◎ Captura de Leads</SelectItem>
                              <SelectItem value="personalizada">📄 Personalizada</SelectItem>
                              <SelectItem value="webinar">📹 Webinar / Masterclass</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Vincular a Curso (opcional)
                          </label>
                          <Select value={cursoId} onValueChange={setCursoId}>
                            <SelectTrigger className="rounded-xl text-xs">
                              <SelectValue placeholder="Nenhum" />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl max-h-[280px]">
                              <SelectItem value="nenhum">Nenhum</SelectItem>
                              {coursesList.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                  {c.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Modo de Renderização Resumo */}
                    <div className="p-4 rounded-2xl border border-violet-200 bg-violet-50/50 dark:bg-violet-950/20 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-violet-900 dark:text-violet-200">
                          Modo de Exibição Atual:
                        </span>
                        <div className="text-sm font-black text-violet-700 dark:text-violet-300">
                          {modoRender === 'html_importado'
                            ? '📄 HTML Completo Importado (Full-bleed)'
                            : modoRender === 'embed_url'
                              ? '🌐 Página Externa Embed (URL Embutida)'
                              : '🎨 Construtor Nativo de Blocos'}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setActiveTab('modo_render')}
                        className="rounded-xl text-xs font-bold text-violet-700 border-violet-300"
                      >
                        Alterar Modo
                      </Button>
                    </div>

                    {/* Hero section */}
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        Chamada Principal (Hero)
                      </h4>
                      <div>
                        <label className="block text-xs font-bold mb-1">Headline Principal</label>
                        <Input
                          value={config.hero.headline}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              hero: { ...config.hero, headline: e.target.value },
                            })
                          }
                          className="text-xs rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Subheadline Explicativa
                        </label>
                        <Textarea
                          rows={2}
                          value={config.hero.subheadline}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              hero: { ...config.hero, subheadline: e.target.value },
                            })
                          }
                          className="text-xs rounded-xl"
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold mb-1">Texto do Botão CTA</label>
                          <Input
                            value={config.hero.cta_text}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                hero: { ...config.hero, cta_text: e.target.value },
                              })
                            }
                            className="text-xs rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">Badge de Destaque</label>
                          <Input
                            value={config.hero.badge || ''}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                hero: { ...config.hero, badge: e.target.value },
                              })
                            }
                            className="text-xs rounded-xl"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 2: MODO DE RENDERIZAÇÃO (IMPORTAR HTML / IMPORTAR PÁGINA EMBED) */}
                {activeTab === 'modo_render' && (
                  <div className="space-y-6">
                    {/* Seletor dos 3 modos */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={() => setModoRender('builder')}
                        className={`p-4 rounded-2xl border text-left transition ${
                          modoRender === 'builder'
                            ? 'border-violet-600 bg-violet-50/70 shadow-sm ring-2 ring-violet-500/20 dark:bg-violet-950/40'
                            : 'border-border bg-card hover:border-violet-300'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center font-bold mb-2">
                          🎨
                        </div>
                        <h4 className="text-xs font-black text-foreground">Construtor Nativo</h4>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Monte por blocos visuais, hero, formulário de leads, benefícios e embeds.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModoRender('html_importado')}
                        className={`p-4 rounded-2xl border text-left transition ${
                          modoRender === 'html_importado'
                            ? 'border-violet-600 bg-violet-50/70 shadow-sm ring-2 ring-violet-500/20 dark:bg-violet-950/40'
                            : 'border-border bg-card hover:border-violet-300'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold mb-2">
                          📄
                        </div>
                        <h4 className="text-xs font-black text-foreground">
                          Importar HTML Completo
                        </h4>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Cole código HTML pronto ou faça upload de arquivo .html standalone.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setModoRender('embed_url')}
                        className={`p-4 rounded-2xl border text-left transition ${
                          modoRender === 'embed_url'
                            ? 'border-violet-600 bg-violet-50/70 shadow-sm ring-2 ring-violet-500/20 dark:bg-violet-950/40'
                            : 'border-border bg-card hover:border-violet-300'
                        }`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold mb-2">
                          🌐
                        </div>
                        <h4 className="text-xs font-black text-foreground">
                          Importar Página Embed
                        </h4>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Sirva uma página externa embutida por URL pública do portal.
                        </p>
                      </button>
                    </div>

                    {/* Painel do HTML Importado */}
                    {modoRender === 'html_importado' && (
                      <div className="p-5 sm:p-6 rounded-3xl border border-amber-200 bg-amber-50/30 dark:bg-amber-950/10 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-0.5">
                            <h4 className="text-sm font-black text-foreground flex items-center gap-1.5">
                              <FileCode2 className="h-4 w-4 text-amber-600" />
                              Upload ou Código HTML da Página de Vendas
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              Renderiza fielmente na rota pública{' '}
                              <strong className="text-foreground">
                                /lp/{slug || 'sua-pagina'}
                              </strong>
                            </p>
                          </div>

                          <div>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept=".html,.htm"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                            <Button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white gap-1.5 shadow-sm"
                            >
                              <Upload className="h-3.5 w-3.5" /> Fazer Upload de .html
                            </Button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Código HTML Completo (&lt;!DOCTYPE html&gt; ... &lt;/html&gt;)
                          </label>
                          <Textarea
                            rows={14}
                            value={htmlRaw}
                            onChange={(e) => setHtmlRaw(e.target.value)}
                            placeholder="<!DOCTYPE html><html><head><title>Minha Página</title></head><body><h1>Oferta Exclusiva</h1></body></html>"
                            className="font-mono text-xs rounded-2xl bg-white dark:bg-slate-950 border-amber-200 focus:border-amber-500"
                          />
                          <p className="text-[11px] text-muted-foreground mt-1">
                            Dica: Você pode importar qualquer landing criada em ferramentas
                            externas, Webflow, Tailwind ou WordPress. O CSS e JavaScript embutidos
                            são preservados.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Painel de Página Externa Embed */}
                    {modoRender === 'embed_url' && (
                      <div className="p-5 sm:p-6 rounded-3xl border border-sky-200 bg-sky-50/30 dark:bg-sky-950/10 space-y-4">
                        <div className="space-y-0.5">
                          <h4 className="text-sm font-black text-foreground flex items-center gap-1.5">
                            <Globe className="h-4 w-4 text-sky-600" />
                            URL da Página Externa para Embutir
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            A URL pública{' '}
                            <strong className="text-foreground">
                              /lp/{slug || 'sua-pagina'}
                            </strong>{' '}
                            servirá essa página externa com frame full-page elegante
                          </p>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            URL Externa Completa (https://...) *
                          </label>
                          <Input
                            value={embedUrl}
                            onChange={(e) => setEmbedUrl(e.target.value)}
                            placeholder="https://sua-pagina-externa.com/vendas"
                            className="rounded-xl text-xs font-mono bg-white dark:bg-slate-950 border-sky-200"
                          />
                        </div>

                        <div className="p-3 rounded-2xl bg-white dark:bg-card border border-sky-100 text-xs text-muted-foreground flex items-center gap-2">
                          <ExternalLink className="h-4 w-4 text-sky-600 shrink-0" />
                          <span>
                            Dica: Ótimo para páginas hospedadas em Hotmart, Kiwify, Vturb, Notion,
                            ClickFunnels ou sistemas legados que você queira servir sob o domínio da
                            Comunidade MudarCurso.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ABA 3: LEADS */}
                {activeTab === 'leads' && (
                  <div className="space-y-6">
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-base font-black text-foreground">
                            Formulário de Captura de Leads
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Configure campos e mensagens exibidas aos visitantes
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold">Exibir Formulário</span>
                          <Switch
                            checked={config.visual.show_form}
                            onCheckedChange={(checked) =>
                              setConfig({
                                ...config,
                                visual: { ...config.visual, show_form: checked },
                              })
                            }
                          />
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4 pt-2">
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Título do Formulário
                          </label>
                          <Input
                            value={config.leads.form_title}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                leads: { ...config.leads, form_title: e.target.value },
                              })
                            }
                            className="text-xs rounded-xl"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold mb-1">Subtítulo</label>
                          <Input
                            value={config.leads.form_subtitle}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                leads: { ...config.leads, form_subtitle: e.target.value },
                              })
                            }
                            className="text-xs rounded-xl"
                          />
                        </div>
                      </div>
                    </div>

                    {/* RÉGUA DE FOLLOW-UP */}
                    <div className="p-5 sm:p-6 rounded-3xl border-2 border-violet-200 bg-gradient-to-br from-violet-50/70 via-purple-50/40 to-pink-50/50 dark:from-violet-950/20 dark:to-pink-950/10 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-violet-600 text-white">
                            Automação de Nutrição
                          </span>
                          <h4 className="text-sm font-black text-foreground">
                            Régua de Follow-up de E-mails Agendados (D+0, D+2, D+4...)
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Nutra os leads capturados com sequência automática de mensagens.
                          </p>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setFollowupModalOpen(true)}
                          className="rounded-full px-5 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-md gap-1.5 shrink-0"
                        >
                          ✉ Régua de Follow-up
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 4: PAGAMENTO */}
                {activeTab === 'pagamento' && (
                  <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                    <h4 className="text-base font-black text-foreground">
                      Configurações de Pagamento & Oferta
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Defina texto de preço, link de checkout integrado, garantia e valor
                      estruturado para o Google Schema
                    </p>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Texto de Preço na Página
                        </label>
                        <Input
                          value={config.pagamento.price_display}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              pagamento: { ...config.pagamento, price_display: e.target.value },
                            })
                          }
                          className="text-xs rounded-xl"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">URL de Checkout</label>
                        <Input
                          value={config.pagamento.checkout_url || ''}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              pagamento: { ...config.pagamento, checkout_url: e.target.value },
                            })
                          }
                          placeholder="/matricula/serpro"
                          className="text-xs rounded-xl font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">
                          Preço Numérico (Schema.org / R$)
                        </label>
                        <Input
                          type="number"
                          value={config.pagamento.preco_numerico || 297}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              pagamento: {
                                ...config.pagamento,
                                preco_numerico: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className="text-xs rounded-xl font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Garantia (Dias)</label>
                        <Input
                          type="number"
                          value={config.pagamento.garantia_dias || 7}
                          onChange={(e) =>
                            setConfig({
                              ...config,
                              pagamento: {
                                ...config.pagamento,
                                garantia_dias: Number(e.target.value) || 7,
                              },
                            })
                          }
                          className="text-xs rounded-xl"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 5: VISUAL */}
                {activeTab === 'visual' && (
                  <div className="space-y-6">
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                      <h4 className="text-base font-black text-foreground">
                        Seções Visuais da Página
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3 text-xs">
                        <label className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30">
                          <span className="font-bold">Exibir Hero Principal</span>
                          <Switch
                            checked={config.visual.show_hero}
                            onCheckedChange={(c) =>
                              setConfig({
                                ...config,
                                visual: { ...config.visual, show_hero: c },
                              })
                            }
                          />
                        </label>
                        <label className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30">
                          <span className="font-bold">Exibir Bloco de Benefícios</span>
                          <Switch
                            checked={config.visual.show_benefits}
                            onCheckedChange={(c) =>
                              setConfig({
                                ...config,
                                visual: { ...config.visual, show_benefits: c },
                              })
                            }
                          />
                        </label>
                        <label className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30">
                          <span className="font-bold">Exibir Prova Social / Depoimentos</span>
                          <Switch
                            checked={config.visual.show_testimonials}
                            onCheckedChange={(c) =>
                              setConfig({
                                ...config,
                                visual: { ...config.visual, show_testimonials: c },
                              })
                            }
                          />
                        </label>
                        <label className="flex items-center justify-between p-3 rounded-xl border border-violet-100 bg-violet-50/30">
                          <span className="font-bold">Exibir Formulário de Captura</span>
                          <Switch
                            checked={config.visual.show_form}
                            onCheckedChange={(c) =>
                              setConfig({
                                ...config,
                                visual: { ...config.visual, show_form: c },
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 6: TEMA */}
                {activeTab === 'tema' && (
                  <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                    <h4 className="text-base font-black text-foreground">
                      Cores e Identidade Visual
                    </h4>
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">Cor Primária</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={config.tema.primaryColor}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                tema: { ...config.tema, primaryColor: e.target.value },
                              })
                            }
                            className="h-9 w-12 rounded-xl cursor-pointer border border-input"
                          />
                          <Input
                            value={config.tema.primaryColor}
                            onChange={(e) =>
                              setConfig({
                                ...config,
                                tema: { ...config.tema, primaryColor: e.target.value },
                              })
                            }
                            className="text-xs font-mono"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Tipografia</label>
                        <Select
                          value={config.tema.fontFamily}
                          onValueChange={(val) =>
                            setConfig({
                              ...config,
                              tema: { ...config.tema, fontFamily: val },
                            })
                          }
                        >
                          <SelectTrigger className="rounded-xl text-xs">
                            <SelectValue placeholder="Fonte" />
                          </SelectTrigger>
                          <SelectContent className="rounded-2xl">
                            <SelectItem value="Inter">Inter (Padrão Moderno)</SelectItem>
                            <SelectItem value="Poppins">Poppins (Comercial/Vibrante)</SelectItem>
                            <SelectItem value="Montserrat">Montserrat (Executivo)</SelectItem>
                            <SelectItem value="Quicksand">Quicksand (Didático/Suave)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 7: HTML / SCRIPTS / CSS */}
                {activeTab === 'html' && (
                  <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                    <h4 className="text-base font-black text-foreground">
                      Scripts e CSS Customizado
                    </h4>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Tags &lt;head&gt; adicionais (Pixel, Meta tags extras, GTM)
                      </label>
                      <Textarea
                        rows={4}
                        value={config.html.custom_head}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            html: { ...config.html, custom_head: e.target.value },
                          })
                        }
                        placeholder="<!-- Pixel do Facebook, Google Tag Manager, etc -->"
                        className="text-xs font-mono rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">CSS Personalizado</label>
                      <Textarea
                        rows={4}
                        value={config.html.custom_css}
                        onChange={(e) =>
                          setConfig({
                            ...config,
                            html: { ...config.html, custom_css: e.target.value },
                          })
                        }
                        placeholder=".meu-botao { border-radius: 99px; }"
                        className="text-xs font-mono rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {/* ABA 8: SEO AVANÇADO */}
                {activeTab === 'seo' && (
                  <LandingSeoAiTab
                    seo={config.seo}
                    pageName={pageName}
                    pageSlug={slug}
                    pagamentoPreco={config.pagamento?.preco_numerico}
                    onChange={(updatedSeo) => {
                      setConfig((prev) => ({ ...prev, seo: updatedSeo }))
                      if (updatedSeo.canonicalUrl) setCanonicalUrl(updatedSeo.canonicalUrl)
                      if (updatedSeo.robots) setRobots(updatedSeo.robots)
                    }}
                  />
                )}

                {/* ABA 9: TESTE A/B */}
                {activeTab === 'ab' && (
                  <div className="space-y-6">
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-base font-black text-foreground">
                            Teste A/B de Conversão
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Divida o tráfego entre diferentes headlines e CTAs para validar a maior
                            conversão de visitantes em leads.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-violet-900 dark:text-violet-200">
                            {config.ab_test.enabled ? 'Ativado' : 'Desativado'}
                          </span>
                          <Switch
                            checked={config.ab_test.enabled}
                            onCheckedChange={(c) =>
                              setConfig({
                                ...config,
                                ab_test: { ...config.ab_test, enabled: c },
                              })
                            }
                          />
                        </div>
                      </div>

                      {/* Botão de gerar par A/B padrão se a lista estiver vazia */}
                      {(!config.ab_test.variants || config.ab_test.variants.length === 0) && (
                        <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-200 flex items-center justify-between">
                          <div className="text-xs text-violet-900 font-medium">
                            Nenhuma variante cadastrada. Deseja criar o par Variante A (Original) e
                            Variante B (Hipótese)?
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              const varA = {
                                id: 'var-a',
                                name: 'Variante A (Original)',
                                headline: config.hero.headline || pageName,
                                subheadline: config.hero.subheadline || '',
                                cta_text: config.hero.cta_text || 'QUERO ME INSCREVER',
                                badge: config.hero.badge || 'VERSÃO ORIGINAL',
                                traffic_percent: 50,
                                views_count: 0,
                                leads_count: 0,
                              }
                              const varB = {
                                id: 'var-b',
                                name: 'Variante B (Hipótese de Conversão)',
                                headline: `Descubra como faturar mais com ${pageName}`,
                                subheadline: config.hero.subheadline || '',
                                cta_text: 'QUERO COMEÇAR AGORA COM DESCONTO',
                                badge: 'OPORTUNIDADE EXCLUSIVA',
                                traffic_percent: 50,
                                views_count: 0,
                                leads_count: 0,
                              }
                              setConfig({
                                ...config,
                                ab_test: {
                                  enabled: true,
                                  variants: [varA, varB],
                                },
                              })
                            }}
                            className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white gap-1"
                          >
                            <Plus className="h-3.5 w-3.5" /> Criar Variantes A e B
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* Resumo de Desempenho e Sugestão de Vencedor */}
                    {config.ab_test.variants &&
                      config.ab_test.variants.length >= 2 &&
                      (() => {
                        const vA = config.ab_test.variants[0]
                        const vB = config.ab_test.variants[1]
                        const crA =
                          vA.views_count && vA.views_count > 0
                            ? ((vA.leads_count || 0) / vA.views_count) * 100
                            : 0
                        const crB =
                          vB.views_count && vB.views_count > 0
                            ? ((vB.leads_count || 0) / vB.views_count) * 100
                            : 0

                        let winnerText =
                          'Amostra inicial em andamento. Aguardando mais acessos e leads para determinar vencedor.'
                        let winnerBadge = 'Em Teste'
                        let badgeColor = 'bg-slate-100 text-slate-800'

                        if (crA > crB && (vA.views_count || 0) >= 5) {
                          winnerText = `A ${vA.name} está convertendo melhor (${crA.toFixed(1)}% vs ${crB.toFixed(1)}%). Recomendado manter a headline da Variante A.`
                          winnerBadge = `Líder: ${vA.name}`
                          badgeColor = 'bg-emerald-100 text-emerald-800'
                        } else if (crB > crA && (vB.views_count || 0) >= 5) {
                          winnerText = `A ${vB.name} está convertendo melhor (${crB.toFixed(1)}% vs ${crA.toFixed(1)}%). Recomendado adotar a headline da Variante B.`
                          winnerBadge = `Líder: ${vB.name}`
                          badgeColor = 'bg-emerald-100 text-emerald-800'
                        } else if ((vA.views_count || 0) > 0 || (vB.views_count || 0) > 0) {
                          winnerText = `Tráfego dividido 50/50. Variante A: ${vA.views_count || 0} views / ${vA.leads_count || 0} leads (${crA.toFixed(1)}%) | Variante B: ${vB.views_count || 0} views / ${vB.leads_count || 0} leads (${crB.toFixed(1)}%).`
                          winnerBadge = 'Amostra Ativa'
                          badgeColor = 'bg-violet-100 text-violet-800'
                        }

                        return (
                          <div className="p-5 rounded-3xl border-2 border-violet-200 bg-gradient-to-br from-violet-50/60 to-purple-50/40 dark:from-violet-950/20 dark:to-purple-950/10 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="w-8 h-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-sm">
                                  📊
                                </span>
                                <strong className="text-sm font-black text-violet-950 dark:text-violet-100">
                                  Desempenho e Conversão Comparada
                                </strong>
                              </div>
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${badgeColor}`}
                              >
                                {winnerBadge}
                              </span>
                            </div>
                            <p className="text-xs text-violet-900/80 dark:text-violet-200/80 leading-relaxed font-medium">
                              {winnerText}
                            </p>
                          </div>
                        )
                      })()}

                    {/* Lista e Edição das Variantes */}
                    {config.ab_test.variants && config.ab_test.variants.length > 0 && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                            Variantes Configuradas ({config.ab_test.variants.length})
                          </h5>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const nextId = `var-${String.fromCharCode(97 + config.ab_test.variants.length)}`
                              const newVar = {
                                id: nextId,
                                name: `Variante ${String.fromCharCode(65 + config.ab_test.variants.length)}`,
                                headline: config.hero.headline || pageName,
                                subheadline: config.hero.subheadline || '',
                                cta_text: config.hero.cta_text || 'QUERO ME INSCREVER',
                                badge: 'NOVA VARIAÇÃO',
                                traffic_percent: 50,
                                views_count: 0,
                                leads_count: 0,
                              }
                              setConfig({
                                ...config,
                                ab_test: {
                                  ...config.ab_test,
                                  variants: [...config.ab_test.variants, newVar],
                                },
                              })
                            }}
                            className="rounded-xl text-xs font-bold text-violet-700 border-violet-200"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar Variante
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {config.ab_test.variants.map((variant, idx) => {
                            const conversionRate =
                              variant.views_count && variant.views_count > 0
                                ? (
                                    ((variant.leads_count || 0) / variant.views_count) *
                                    100
                                  ).toFixed(1)
                                : '0.0'

                            return (
                              <div
                                key={variant.id || idx}
                                className="p-5 rounded-3xl border border-violet-200 bg-white dark:bg-card shadow-xs space-y-4"
                              >
                                <div className="flex items-center justify-between border-b border-violet-100 pb-3">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-lg bg-violet-600 text-white text-xs font-black flex items-center justify-center">
                                      {String.fromCharCode(65 + idx)}
                                    </span>
                                    <strong className="text-xs font-black text-foreground">
                                      {variant.name}
                                    </strong>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                                    <span className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800">
                                      {variant.traffic_percent}% Tráfego
                                    </span>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => {
                                        const filtered = config.ab_test.variants.filter(
                                          (_, i) => i !== idx,
                                        )
                                        setConfig({
                                          ...config,
                                          ab_test: { ...config.ab_test, variants: filtered },
                                        })
                                      }}
                                      className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50 rounded-lg"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                </div>

                                {/* Métricas da variante */}
                                <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 dark:bg-white/5 text-center">
                                  <div>
                                    <span className="text-[10px] text-muted-foreground block font-bold">
                                      Views
                                    </span>
                                    <strong className="text-xs font-black text-foreground">
                                      {variant.views_count || 0}
                                    </strong>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-muted-foreground block font-bold">
                                      Leads
                                    </span>
                                    <strong className="text-xs font-black text-emerald-600">
                                      {variant.leads_count || 0}
                                    </strong>
                                  </div>
                                  <div>
                                    <span className="text-[10px] text-muted-foreground block font-bold">
                                      Taxa Conversão
                                    </span>
                                    <strong className="text-xs font-black text-violet-600">
                                      {conversionRate}%
                                    </strong>
                                  </div>
                                </div>

                                <div className="space-y-3 pt-1">
                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Nome da Variante
                                    </label>
                                    <Input
                                      value={variant.name}
                                      onChange={(e) => {
                                        const updated = [...config.ab_test.variants]
                                        updated[idx] = { ...updated[idx], name: e.target.value }
                                        setConfig({
                                          ...config,
                                          ab_test: { ...config.ab_test, variants: updated },
                                        })
                                      }}
                                      className="text-xs rounded-xl"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Headline Testada *
                                    </label>
                                    <Textarea
                                      rows={2}
                                      value={variant.headline}
                                      onChange={(e) => {
                                        const updated = [...config.ab_test.variants]
                                        updated[idx] = { ...updated[idx], headline: e.target.value }
                                        setConfig({
                                          ...config,
                                          ab_test: { ...config.ab_test, variants: updated },
                                        })
                                      }}
                                      className="text-xs rounded-xl"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Texto do CTA Testado *
                                    </label>
                                    <Input
                                      value={variant.cta_text}
                                      onChange={(e) => {
                                        const updated = [...config.ab_test.variants]
                                        updated[idx] = { ...updated[idx], cta_text: e.target.value }
                                        setConfig({
                                          ...config,
                                          ab_test: { ...config.ab_test, variants: updated },
                                        })
                                      }}
                                      className="text-xs rounded-xl"
                                    />
                                  </div>

                                  <div>
                                    <label className="block text-[11px] font-bold mb-1">
                                      Badge de Destaque
                                    </label>
                                    <Input
                                      value={variant.badge || ''}
                                      onChange={(e) => {
                                        const updated = [...config.ab_test.variants]
                                        updated[idx] = { ...updated[idx], badge: e.target.value }
                                        setConfig({
                                          ...config,
                                          ab_test: { ...config.ab_test, variants: updated },
                                        })
                                      }}
                                      placeholder="Ex: NOVO MÉTODO ou OFERTA LIMITADA"
                                      className="text-xs rounded-xl"
                                    />
                                  </div>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ABA 10: EMBEDS NATIVOS (TRANSFORMAÇÃO INTELIGENTE DE LINKS) */}
                {activeTab === 'embed' && (
                  <div className="space-y-6">
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-base font-black text-foreground flex items-center gap-1.5">
                          <Link2 className="h-4 w-4 text-violet-600" />
                          Transformador Inteligente de Links em Embeds Nativos
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Cole qualquer link comum (YouTube, Instagram, Tally, Typeform, Calendly,
                          Spotify, Loom, Google Forms ou Maps) e o sistema gera um card ou player
                          nativo responsivo.
                        </p>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div>
                          <label className="block text-xs font-bold mb-1">
                            Título do Embed (Opcional)
                          </label>
                          <Input
                            value={newEmbedTitle}
                            onChange={(e) => setNewEmbedTitle(e.target.value)}
                            placeholder="Ex: Demonstração do Método ou Formulário de Aplicação"
                            className="text-xs rounded-xl"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-xs font-bold">
                              Link Comum ou Código de Embed *
                            </label>
                            {nativeDetectedBadge && (
                              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                                <Check className="h-3 w-3" /> Provedor Detectado:{' '}
                                {nativeDetectedBadge}
                              </span>
                            )}
                          </div>
                          <Textarea
                            rows={3}
                            value={newEmbedInput}
                            onChange={(e) => setNewEmbedInput(e.target.value)}
                            placeholder="Ex: https://youtu.be/xyz OU https://tally.so/r/abc OU https://instagram.com/p/xyz OU iframe completo"
                            className="text-xs font-mono rounded-xl"
                          />
                        </div>

                        <Button
                          type="button"
                          onClick={handleAddEmbed}
                          className="rounded-xl px-5 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-md gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" /> Adicionar Embed com Aparência Nativa
                        </Button>
                      </div>
                    </div>

                    {/* Lista de Embeds existentes */}
                    <div className="space-y-3">
                      <h5 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                        Embeds Ativos Nesta Página ({config.embeds?.length || 0})
                      </h5>
                      {config.embeds && config.embeds.length > 0 ? (
                        config.embeds.map((em) => (
                          <div
                            key={em.id}
                            className="p-4 rounded-2xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 flex items-start justify-between gap-3"
                          >
                            <div className="space-y-1 flex-1">
                              <div className="flex items-center gap-2">
                                <strong className="text-xs font-black text-foreground">
                                  {em.titulo}
                                </strong>
                                {em.provider && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 font-bold uppercase">
                                    {em.provider}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] font-mono text-muted-foreground line-clamp-2">
                                {em.codigo}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveEmbed(em.id)}
                              className="text-rose-600 hover:bg-rose-50 rounded-xl h-8 w-8 p-0"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="p-6 text-center rounded-2xl border border-dashed border-violet-100 text-xs text-muted-foreground">
                          Nenhum embed configurado ainda.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* RODAPÉ DO EDITOR */}
              <div className="px-6 py-4 border-t border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => onOpenChange(false)}
                  className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSaving}
                    onClick={() => handleSave('rascunho')}
                    className="rounded-lg px-5 text-xs font-bold border-purple-300 text-purple-700 hover:bg-purple-50 gap-1.5 h-10"
                  >
                    <Save className="h-4 w-4" /> Salvar Rascunho
                  </Button>

                  <Button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSave('publicada')}
                    className="rounded-lg px-6 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm gap-1.5 h-10"
                  >
                    <Rocket className="h-4 w-4" /> Publicar Agora
                  </Button>
                </div>
              </div>
            </div>

            {/* COLUNA DIREITA: PREVIEW AO VIVO (ALTURA FIXA NO MOBILE, FLEX NO DESKTOP) */}
            {showPreview && (
              <div className="h-[70vh] lg:h-auto lg:flex-1 p-4 sm:p-6 bg-violet-50/20 dark:bg-black/20 overflow-hidden flex flex-col shrink-0 lg:shrink">
                <LandingPageLivePreview
                  nome={pageName}
                  slug={slug}
                  tipo={tipo}
                  config={config}
                  modoRender={modoRender}
                  htmlRaw={htmlRaw}
                  embedUrl={embedUrl}
                />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal da Régua de Follow-up */}
      <FollowupPreviewModal
        open={followupModalOpen}
        onOpenChange={setFollowupModalOpen}
        landingId={initialLanding?.id || 'temp'}
        landingNome={pageName || 'Página de Vendas'}
        landingSlug={slug || 'e'}
        segmento={`Leads · ${pageName || 'Página de Vendas'}`}
        emails={customEmails}
        onSuccess={() => {
          toast.success('Régua de follow-up sincronizada!')
        }}
      />
    </>
  )
}
