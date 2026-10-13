// src/components/landing/LandingPageBuilderModal.tsx
import { useState, useEffect } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Settings,
  Users,
  CreditCard,
  Layout,
  Palette,
  Code,
  Globe,
  Sliders,
  Share2,
  Download,
  Eye,
  EyeOff,
  Sparkles,
  Save,
  Rocket,
  Plus,
  Trash2,
  CheckCircle2,
  HelpCircle,
  ExternalLink,
  ChevronDown,
  Edit,
} from 'lucide-react'
import type {
  LandingPageRecord,
  LandingPageConfig,
  LandingPageType,
  LandingPageStatus,
  FollowupEmailItem,
} from '@/types/landingPages'
import {
  DEFAULT_LANDING_CONFIG,
  DEFAULT_PESQUISA_IFRAME,
  createLandingPage,
  updateLandingPage,
  exportLandingPageHtml,
  downloadLandingHtmlFile,
  sanitizeIframeCode,
  getFollowupSequenceByLanding,
} from '@/services/landingPages'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import { LandingSeoAiTab } from './LandingSeoAiTab'
import { LandingPageLivePreview } from './LandingPageLivePreview'
import { FollowupPreviewModal } from './FollowupPreviewModal'

interface LandingPageBuilderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialLanding?: LandingPageRecord | null
  onSaved?: (saved: LandingPageRecord) => void
}

type TabKey = 'basico' | 'leads' | 'pagamento' | 'visual' | 'tema' | 'html' | 'seo' | 'ab' | 'embed'

export function LandingPageBuilderModal({
  open,
  onOpenChange,
  initialLanding,
  onSaved,
}: LandingPageBuilderModalProps) {
  // Estado básico
  const [activeTab, setActiveTab] = useState<TabKey>('basico')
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

  // Modal de Régua de Follow-up (Captura 1)
  const [followupModalOpen, setFollowupModalOpen] = useState(false)
  const [customEmails, setCustomEmails] = useState<FollowupEmailItem[]>([])

  // Embed customizado
  const [newEmbedTitle, setNewEmbedTitle] = useState('')
  const [newEmbedCode, setNewEmbedCode] = useState(DEFAULT_PESQUISA_IFRAME)

  // Carregar cursos disponíveis para o dropdown "Vincular a Curso (opcional)"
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
      setCustomEmails([])
    }
  }, [initialLanding, open])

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

    setIsSaving(true)
    try {
      const payload = {
        nome: pageName.trim(),
        slug: slug.trim(),
        tipo,
        curso_id: cursoId === 'nenhum' ? '' : cursoId,
        status,
        config,
      }

      let savedRecord: LandingPageRecord
      if (initialLanding?.id) {
        savedRecord = await updateLandingPage(initialLanding.id, payload)
        toast.success(
          status === 'publicada'
            ? 'Landing page publicada com sucesso!'
            : 'Rascunho salvo com sucesso!',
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
      config,
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    }
    downloadLandingHtmlFile(mockRecord)
    toast.success('Arquivo HTML exportado com sucesso!')
  }

  // Adicionar Embed Iframe
  const handleAddEmbed = () => {
    if (!newEmbedCode.trim()) {
      toast.error('Cole o código do iframe.')
      return
    }

    const { valid, html } = sanitizeIframeCode(newEmbedCode)
    if (!valid) {
      toast.error('Por segurança, são permitidos apenas iframes do portal e de mudarcurso.com.br.')
      return
    }

    const newEmbed = {
      id: `embed-${Date.now()}`,
      titulo: newEmbedTitle.trim() || 'Iframe Externo MudarCurso',
      codigo: html,
      posicao: 'bottom' as const,
    }

    setConfig((prev) => ({
      ...prev,
      embeds: [...(prev.embeds || []), newEmbed],
    }))
    setNewEmbedTitle('')
    toast.success('Embed seguro adicionado com sucesso!')
  }

  const handleRemoveEmbed = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      embeds: prev.embeds.filter((item) => item.id !== id),
    }))
  }

  // Templates prontos
  const handleApplyTemplate = (type: 'empreste-lucres' | 'vendas-curso' | 'captura-rapida') => {
    if (type === 'empreste-lucres') {
      setPageName('EMPRESTE LUCRES')
      setSlug('e')
      setTipo('leads')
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
      toast.success('Template aplicado com sucesso!')
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[96vw] w-[1500px] h-[92vh] max-h-[92vh] p-0 overflow-hidden rounded-3xl border-2 border-violet-100 shadow-2xl bg-white dark:bg-card flex flex-col">
          {/* CABEÇALHO FIEL À CAPTURA 1 */}
          <div className="px-6 py-4 border-b border-purple-100 bg-white dark:bg-card dark:border-white/10 flex flex-wrap items-center justify-between gap-4 shrink-0">
            <div>
              <DialogTitle className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Edit className="w-5 h-5 text-purple-600" />
                <span>Editar Landing Page</span>
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5 font-medium">
                Atualize as configurações da sua página
              </p>
            </div>

            {/* BOTÕES À DIREITA FIÉIS À CAPTURA 1 */}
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
                Preview Ao Vivo
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportHtml}
                className="rounded-lg text-xs font-semibold border-purple-200 text-purple-600 hover:bg-purple-50 gap-1.5 h-9"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar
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

          {/* CORPO: 2 COLUNAS (EDITOR À ESQUERDA, PREVIEW AO VIVO À DIREITA) */}
          <div className="flex-1 flex overflow-hidden">
            {/* COLUNA ESQUERDA: EDITOR E ABAS */}
            <div
              className={`flex-1 flex flex-col border-r border-violet-100 dark:border-white/10 overflow-hidden ${
                showPreview ? 'max-w-[55%]' : 'max-w-full'
              }`}
            >
              {/* BARRA DE ABAS FIEL ÀS CAPTURAS: Básico, Leads, Pagamento, Visual, Tema, HTML, SEO, A/B, Embed */}
              <div className="px-6 py-2.5 border-b border-violet-100 bg-violet-50/40 dark:bg-white/[0.02] dark:border-white/10 flex items-center gap-1.5 overflow-x-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveTab('basico')}
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'basico'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  ⚙ Básico
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('leads')}
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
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
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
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
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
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
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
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
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'html'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Code className="h-3 w-3" /> HTML
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('seo')}
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'seo'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Globe className="h-3 w-3" /> SEO
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('ab')}
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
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
                  className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
                    activeTab === 'embed'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Share2 className="h-3 w-3" /> Embed
                </button>
              </div>

              {/* CONTEÚDO DAS ABAS COM SCROLL */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* ABA 1: BÁSICO (FIEL À CAPTURA 3) */}
                {activeTab === 'basico' && (
                  <div className="space-y-6">
                    {/* Card: Informações Básicas */}
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-violet-600 text-lg">⚙</span>
                          <h3 className="text-base font-black text-foreground">
                            Informações Básicas
                          </h3>
                        </div>
                        <p className="text-xs text-muted-foreground font-medium">
                          Defina o nome, URL e tipo da sua landing page
                        </p>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-4">
                        {/* Nome da Página * */}
                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Nome da Página *
                          </label>
                          <Input
                            value={pageName}
                            onChange={(e) => handleNameChange(e.target.value)}
                            placeholder="Ex: Curso de Design Gráfico"
                            className="rounded-xl text-xs"
                          />
                        </div>

                        {/* Slug (URL) * */}
                        <div>
                          <label className="block text-xs font-bold text-foreground mb-1">
                            Slug (URL) *
                          </label>
                          <div className="flex items-center rounded-xl border border-input bg-background overflow-hidden focus-within:ring-2 focus-within:ring-violet-500">
                            <span className="px-3 py-2 text-xs font-mono text-muted-foreground bg-gray-50 dark:bg-white/5 border-r border-input">
                              /lp/
                            </span>
                            <input
                              type="text"
                              value={slug}
                              onChange={(e) => setSlug(e.target.value)}
                              placeholder="curso-design"
                              className="flex-1 px-3 py-2 text-xs font-mono bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Tipo de Página */}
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
                              <SelectItem value="personalizada">📄 Personalizada</SelectItem>
                              <SelectItem value="vendas">🛒 Vendas</SelectItem>
                              <SelectItem value="leads">◎ Captura de Leads</SelectItem>
                              <SelectItem value="webinar">📹 Webinar/Evento</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Vincular a Curso (opcional) */}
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

                    {/* Card Hero e Mensagens Iniciais */}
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

                {/* ABA 2: LEADS & RÉGUA DE FOLLOW-UP */}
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

                    {/* BOTÃO DA RÉGUA DE FOLLOW-UP FIEL À CAPTURA 1 */}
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
                            Visualize os e-mails da sequência, configure os textos e faça o
                            agendamento completo antes de publicar.
                          </p>
                        </div>
                        <Button
                          type="button"
                          onClick={() => setFollowupModalOpen(true)}
                          className="rounded-full px-5 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-md gap-1.5 shrink-0"
                        >
                          ✉ Prévia da Régua de Follow-up
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ABA 3: PAGAMENTO */}
                {activeTab === 'pagamento' && (
                  <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                    <h4 className="text-base font-black text-foreground">
                      Configurações de Pagamento
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Defina texto de preço, link de checkout integrado e garantia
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
                    </div>
                  </div>
                )}

                {/* ABA 4: VISUAL */}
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

                {/* ABA 5: TEMA */}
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

                {/* ABA 6: HTML */}
                {activeTab === 'html' && (
                  <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                    <h4 className="text-base font-black text-foreground">
                      Scripts e CSS Customizado
                    </h4>
                    <div>
                      <label className="block text-xs font-bold mb-1">
                        Tags &lt;head&gt; adicionais
                      </label>
                      <Textarea
                        rows={3}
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
                        rows={3}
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

                {/* ABA 7: SEO (CENTRAL DE SEO COM IA FIEL À CAPTURA 2) */}
                {activeTab === 'seo' && (
                  <LandingSeoAiTab
                    seo={config.seo}
                    pageName={pageName}
                    onChange={(updatedSeo) => setConfig((prev) => ({ ...prev, seo: updatedSeo }))}
                  />
                )}

                {/* ABA 8: TESTE A/B */}
                {activeTab === 'ab' && (
                  <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-base font-black text-foreground">
                          Teste A/B de Conversão
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Divida o tráfego entre diferentes headlines e CTAs para validar a maior
                          conversão.
                        </p>
                      </div>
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
                )}

                {/* ABA 9: EMBED (COM SANITIZE E IFRAME DA PESQUISA DO USUÁRIO) */}
                {activeTab === 'embed' && (
                  <div className="space-y-6">
                    <div className="p-5 sm:p-6 rounded-3xl border border-violet-100 bg-white dark:bg-card shadow-xs space-y-4">
                      <div className="space-y-1">
                        <h4 className="text-base font-black text-foreground">
                          Adicionar Bloco de Embed Seguro
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Permite colar iframes confiáveis da MudarCurso (ex: formulário de
                          pesquisa, vídeos, etc.)
                        </p>
                      </div>

                      <div className="space-y-3 pt-2">
                        <div>
                          <label className="block text-xs font-bold mb-1">Título do Bloco</label>
                          <Input
                            value={newEmbedTitle}
                            onChange={(e) => setNewEmbedTitle(e.target.value)}
                            placeholder="Ex: Pesquisa de Satisfação MudarCurso"
                            className="text-xs rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold mb-1">Código do Iframe</label>
                          <Textarea
                            rows={4}
                            value={newEmbedCode}
                            onChange={(e) => setNewEmbedCode(e.target.value)}
                            placeholder='<iframe src="https://www.mudarcurso.com.br/pesquisa/..." width="100%" height="500px"></iframe>'
                            className="text-xs font-mono rounded-xl"
                          />
                        </div>

                        <Button
                          type="button"
                          onClick={handleAddEmbed}
                          className="rounded-xl px-5 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-md gap-1.5"
                        >
                          <Plus className="h-3.5 w-3.5" /> Adicionar Bloco de Embed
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
                              <strong className="text-xs font-black text-foreground block">
                                {em.titulo}
                              </strong>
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

              {/* RODAPÉ DO EDITOR FIEL À CAPTURA 1 */}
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

            {/* COLUNA DIREITA: PREVIEW AO VIVO FIEL ÀS CAPTURAS */}
            {showPreview && (
              <div className="flex-1 p-6 bg-violet-50/20 dark:bg-black/20 overflow-hidden flex flex-col">
                <LandingPageLivePreview nome={pageName} slug={slug} tipo={tipo} config={config} />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal da Régua de Follow-up (Captura 1) */}
      <FollowupPreviewModal
        open={followupModalOpen}
        onOpenChange={setFollowupModalOpen}
        landingId={initialLanding?.id || 'temp'}
        landingNome={pageName || 'EMPRESTE LUCRES'}
        landingSlug={slug || 'e'}
        segmento={`Leads · ${pageName || 'EMPRESTE LUCRES'}`}
        emails={customEmails}
        onSuccess={() => {
          toast.success('Régua de follow-up sincronizada!')
        }}
      />
    </>
  )
}
