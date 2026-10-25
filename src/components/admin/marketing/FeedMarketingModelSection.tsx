// src/components/admin/marketing/FeedMarketingModelSection.tsx
import { useState, useMemo } from 'react'
import {
  Share2,
  Copy,
  ExternalLink,
  QrCode,
  Sparkles,
  BarChart2,
  CheckCircle2,
  Globe,
  Flame,
  Download,
  Link2,
  Save,
  MessageCircle,
  Eye,
  RefreshCw,
  Send,
  Layers,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { QRCodeRenderer } from '@/components/common/QRCodeRenderer'
import {
  CENTRAL_SOCIAL_CHANNELS,
  buildCentralShareUrl,
} from '@/services/centralSocialShareChannels'
import { trackCentralPostEvent } from '@/services/centralAnalyticsService'
import { trackCentralGaEvent } from '@/services/centralGaBridge'
import {
  savePageSeoOverrides,
  getPageSeoOverrides,
  type PageMetaItem,
} from '@/services/marketingSeoService'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface FeedMarketingModelSectionProps {
  onNavigateToTab?: (tabSlug: string) => void
  onSeoUpdated?: () => void
}

export function FeedMarketingModelSection({
  onNavigateToTab,
  onSeoUpdated,
}: FeedMarketingModelSectionProps) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
  const feedPath = '/comunidade/feed'
  const feedFullUrl = `${origin}${feedPath}`

  // Configuração SEO do Feed (Modelo Oficial)
  const [feedTitle, setFeedTitle] = useState(
    'Comunidade MudarCurso — Feed Oficial de Debates, Dúvidas e Artigos',
  )
  const [feedDescription, setFeedDescription] = useState(
    'Participe da maior comunidade prática de capacitação profissional: tire dúvidas com mentores, acompanhe artigos em tempo real e acelere sua carreira.',
  )
  const [feedKeywords, setFeedKeywords] = useState(
    'comunidade mudarcurso, feed de debates, artigos práticos, networking profissional, mentorias, carreiras',
  )
  const [feedOgImage, setFeedOgImage] = useState('/og-image.png')
  const [feedCanonical, setFeedCanonical] = useState(feedFullUrl)
  const [savingSeo, setSavingSeo] = useState(false)

  // UTM Generator exclusivo para o modelo do Feed
  const [utmSource, setUtmSource] = useState('instagram')
  const [utmMedium, setUtmMedium] = useState('stories')
  const [utmCampaign, setUtmCampaign] = useState('feed_comunidade')
  const [utmContent, setUtmContent] = useState('post_convite')

  // QR Code settings
  const [qrSize, setQrSize] = useState<number>(200)
  const [qrForeground, setQrForeground] = useState('#7c3aed') // violet-600

  // Copiando estados visuais
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedTextKey, setCopiedTextKey] = useState<string | null>(null)

  // URL final da campanha do Feed
  const generatedFeedCampaignUrl = useMemo(() => {
    try {
      const u = new URL(feedFullUrl)
      if (utmSource) u.searchParams.set('utm_source', utmSource)
      if (utmMedium) u.searchParams.set('utm_medium', utmMedium)
      if (utmCampaign) u.searchParams.set('utm_campaign', utmCampaign)
      if (utmContent) u.searchParams.set('utm_content', utmContent)
      return u.toString()
    } catch {
      return `${feedFullUrl}?utm_source=${utmSource}&utm_medium=${utmMedium}&utm_campaign=${utmCampaign}`
    }
  }, [feedFullUrl, utmSource, utmMedium, utmCampaign, utmContent])

  // Textos promocionais prontos para o Feed
  const PROMO_TEXTS = [
    {
      id: 'whatsapp_direto',
      channel: 'WhatsApp / Grupos',
      title: 'Convite Direto com Benefícios',
      text: `🚀 Venha fazer parte da Comunidade MudarCurso!\n\nNo nosso Feed você encontra discussões práticas sobre carreiras, materiais exclusivos e mentorias ao vivo.\n\n👉 Acesse agora: ${generatedFeedCampaignUrl}`,
    },
    {
      id: 'stories_instagram',
      channel: 'Instagram Stories / Bio',
      title: 'Chamada Curta para Stories',
      text: `Já conferiu os novos artigos e discussões práticas no Feed da Comunidade MudarCurso? 💡\n\nToque no link e participe gratuitamente: ${generatedFeedCampaignUrl}`,
    },
    {
      id: 'linkedin_post',
      channel: 'LinkedIn / Networking',
      title: 'Publicação Profissional',
      text: `A melhor forma de crescer profissionalmente é estar cercado por quem busca o mesmo objetivo.\n\nNa Comunidade MudarCurso, nosso Feed reúne dúvidas reais, trocas de experiências e oportunidades de capacitação prática.\n\n🔗 Conecte-se conosco pelo link oficial: ${generatedFeedCampaignUrl}\n\n#CapacitaçãoProfissional #Educação #MudarCurso #CarreiraTech`,
    },
    {
      id: 'email_newsletter',
      channel: 'E-mail / Newsletter',
      title: 'Chamada para E-mail',
      text: `Olá!\n\nPreparamos conteúdos e debates inéditos em nosso Feed Oficial da Comunidade MudarCurso. Venha conferir o que os alunos e especialistas estão discutindo hoje.\n\nClique no botão abaixo para acessar:\n${generatedFeedCampaignUrl}\n\nAbraços,\nEquipe MudarCurso`,
    },
  ]

  // Salvar metadados do Feed no banco (app_settings -> marketing_seo_page_overrides)
  const handleSaveFeedSeo = async () => {
    try {
      setSavingSeo(true)
      const currentOverrides = await getPageSeoOverrides()
      const nextOverrides: Record<string, Partial<PageMetaItem>> = {
        ...currentOverrides,
        [feedPath]: {
          title: feedTitle.trim(),
          description: feedDescription.trim(),
          keywords: feedKeywords.trim(),
          ogImage: feedOgImage.trim(),
          canonicalUrl: feedCanonical.trim(),
        },
      }
      const ok = await savePageSeoOverrides(nextOverrides)
      if (ok) {
        toast.success('Metadados e modelo de divulgação do Feed salvos com sucesso no banco!')
        onSeoUpdated?.()

        // Dispara telemetria de auditoria
        void trackCentralGaEvent('share', {
          postId: 'feed-marketing-model',
          channel: 'seo_override_saved',
          source: 'direct',
          metadata: { path: feedPath },
        })
      } else {
        toast.error('Erro ao salvar as configurações de SEO do Feed.')
      }
    } catch (err) {
      console.error(err)
      toast.error('Falha de conexão com o servidor ao persistir SEO.')
    } finally {
      setSavingSeo(false)
    }
  }

  // Copiar link com feedback e telemetria
  const handleCopyLink = (urlToCopy: string, label: string) => {
    navigator.clipboard.writeText(urlToCopy)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2500)
    toast.success(`${label} copiado para a área de transferência!`)

    void trackCentralGaEvent('share', {
      postId: 'feed-marketing-model',
      channel: 'copy_link',
      source: 'direct',
      metadata: { label, action: 'feed_link_copied' },
    })
    void trackCentralPostEvent({
      postId: 'feed-marketing-model',
      eventType: 'share',
      channel: 'copy_link',
      source: 'direct',
      metadata: { target: label, source: 'marketing_seo_dashboard' },
    })
  }

  // Copiar texto promocional pronto
  const handleCopyPromoText = (key: string, text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedTextKey(key)
    setTimeout(() => setCopiedTextKey(null), 2500)
    toast.success('Texto promocional copiado! Pronto para colar e divulgar.')

    void trackCentralGaEvent('share', {
      postId: 'feed-marketing-model',
      channel: 'promo_text',
      source: 'direct',
      metadata: { label: key, action: 'feed_promo_text_copied' },
    })
  }

  // Compartilhamento em canal social com telemetria
  const handleShareChannel = (channelKey: string) => {
    const channel = CENTRAL_SOCIAL_CHANNELS.find((c) => c.key === channelKey)
    if (!channel) return

    const shareUrl = buildCentralShareUrl(channelKey, {
      url: generatedFeedCampaignUrl,
      title: feedTitle,
      text: feedDescription,
    })

    void trackCentralGaEvent('share', {
      postId: 'feed-marketing-model',
      channel: channelKey,
      source: 'direct',
      metadata: { url: generatedFeedCampaignUrl },
    })

    void trackCentralPostEvent({
      postId: 'feed-marketing-model',
      eventType: 'share',
      channel: channelKey,
      source: 'direct',
      metadata: { url: generatedFeedCampaignUrl },
    })

    window.open(shareUrl, '_blank', 'noopener,noreferrer,width=640,height=560')
    toast.info(`Abrindo compartilhamento para ${channel.name || channel.label}...`)
  }

  // Download do QR Code como SVG
  const handleDownloadQrSvg = () => {
    const svgElem = document.getElementById('feed-model-qrcode')?.querySelector('svg')
    if (!svgElem) {
      toast.error('QR Code ainda não renderizado.')
      return
    }
    const svgData = new XMLSerializer().serializeToString(svgElem)
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `qrcode-mudarcurso-feed-${Date.now()}.svg`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Download do QR Code SVG concluído!')

    void trackCentralGaEvent('share', {
      postId: 'feed-marketing-model',
      channel: 'qr_download',
      source: 'direct',
      metadata: { format: 'svg' },
    })
  }

  return (
    <div className="space-y-6">
      {/* BANNER PRINCIPAL: PÁGINA MODELO DE REFERÊNCIA */}
      <div className="relative overflow-hidden rounded-[24px] border-2 border-violet-300 dark:border-violet-700 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 p-6 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/20 backdrop-blur-md px-3.5 py-1 text-xs font-black uppercase tracking-wider text-white">
              <Sparkles className="h-4 w-4 text-yellow-300 animate-spin" />
              Página de Referência Oficial para Divulgação
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2">
              Modelo Central: /comunidade/feed
            </h2>
            <p className="text-xs sm:text-sm text-white/90 max-w-2xl leading-relaxed">
              O <strong>Feed da Comunidade</strong> é o ponto de entrada principal para atração de
              novos alunos e engajamento. Aqui você configura os metadados canônicos, dispara links
              rastreáveis com UTMs, gera materiais gráficos (QR Code) e compartilha em 15 canais.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Button
              size="sm"
              onClick={() => window.open(feedPath, '_blank')}
              className="h-11 rounded-xl bg-white text-violet-700 hover:bg-white/90 font-black text-xs gap-2 shadow-lg min-h-[44px]"
            >
              <Eye className="h-4 w-4 text-violet-700" />
              Abrir Feed ao Vivo
              <ExternalLink className="h-3.5 w-3.5 text-violet-500" />
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleCopyLink(feedFullUrl, 'Link Direto do Feed')}
              className="h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white border-white/30 font-black text-xs gap-2 shadow-sm min-h-[44px]"
            >
              <Copy className="h-4 w-4" />
              {copiedLink ? 'Copiado!' : 'Copiar URL do Feed'}
            </Button>
          </div>
        </div>

        {/* Badges de Destaque da Rota */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/20 flex flex-wrap items-center gap-3 text-xs font-bold text-white/95">
          <span className="flex items-center gap-1.5 bg-black/20 rounded-lg px-2.5 py-1">
            <Globe className="h-3.5 w-3.5 text-emerald-300" />
            Rota Indexável: <code className="font-mono text-yellow-200">{feedPath}</code>
          </span>
          <span className="flex items-center gap-1.5 bg-black/20 rounded-lg px-2.5 py-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
            Ponte GA4 Ativa: <span className="text-white">centralGaBridge.ts</span>
          </span>
          <span className="flex items-center gap-1.5 bg-black/20 rounded-lg px-2.5 py-1">
            <Share2 className="h-3.5 w-3.5 text-cyan-300" />
            15 Canais Sociais Integrados
          </span>
        </div>
      </div>

      {/* GRID DE DUAS COLUNAS: CONFIGURAÇÃO DE SEO DO FEED + GERADOR UTM & QR CODE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUNA 1: METADADOS SEO MODELO DO FEED (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-violet-600" />
                    Metadados de SEO & Open Graph do Feed
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Esses metadados definem como o Feed aparece nas buscas do Google, no WhatsApp e
                    no preview das redes sociais ao ser divulgado.
                  </CardDescription>
                </div>
                <Badge className="bg-emerald-600 text-white font-mono text-[10px] font-bold">
                  ● Modelo de Referência
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Título da Página (Title Tag)</Label>
                  <span
                    className={cn(
                      'text-[10px] font-mono font-bold',
                      feedTitle.length >= 30 && feedTitle.length <= 60
                        ? 'text-emerald-600'
                        : 'text-amber-600',
                    )}
                  >
                    {feedTitle.length} carac (ideal 30–60)
                  </span>
                </div>
                <Input
                  value={feedTitle}
                  onChange={(e) => setFeedTitle(e.target.value)}
                  className="rounded-xl text-xs font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold">Descrição (Meta Description)</Label>
                  <span
                    className={cn(
                      'text-[10px] font-mono font-bold',
                      feedDescription.length >= 70 && feedDescription.length <= 160
                        ? 'text-emerald-600'
                        : 'text-amber-600',
                    )}
                  >
                    {feedDescription.length} carac (ideal 70–160)
                  </span>
                </div>
                <Textarea
                  value={feedDescription}
                  onChange={(e) => setFeedDescription(e.target.value)}
                  rows={3}
                  className="rounded-xl text-xs font-medium resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Palavras-chave (Keywords)</Label>
                  <Input
                    value={feedKeywords}
                    onChange={(e) => setFeedKeywords(e.target.value)}
                    className="rounded-xl text-xs font-medium"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Imagem Open Graph (1200x630)</Label>
                  <Input
                    value={feedOgImage}
                    onChange={(e) => setFeedOgImage(e.target.value)}
                    className="rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">URL Canônica Oficial</Label>
                <Input
                  value={feedCanonical}
                  onChange={(e) => setFeedCanonical(e.target.value)}
                  className="rounded-xl text-xs font-mono"
                />
              </div>

              {/* Pré-visualização Google Snippet */}
              <div className="rounded-2xl border border-violet-100 bg-violet-50/40 dark:border-violet-900/50 dark:bg-violet-950/20 p-4 space-y-1.5">
                <span className="text-[10px] font-black uppercase text-violet-700 dark:text-violet-300 block tracking-wider">
                  Prévia no Google (Desktop & Mobile)
                </span>
                <p className="text-xs font-mono text-muted-foreground truncate">{feedCanonical}</p>
                <h4 className="text-sm font-bold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer line-clamp-1">
                  {feedTitle}
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {feedDescription}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (onNavigateToTab) {
                      onNavigateToTab('seo')
                    }
                  }}
                  className="rounded-xl text-xs font-bold min-h-[40px]"
                >
                  <Layers className="h-3.5 w-3.5 mr-1.5" />
                  Ver Todas as Rotas no SEO
                </Button>

                <Button
                  onClick={handleSaveFeedSeo}
                  disabled={savingSeo}
                  className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 min-h-[44px] px-5 shadow-sm"
                >
                  {savingSeo ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Salvar Metadados do Feed
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* MATERIAIS DE DIVULGAÇÃO PRONTOS (TEXTOS COM UTM EMBUTIDA) */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-black flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-violet-600" />
                Textos Promocionais Prontos para Campanha
              </CardTitle>
              <CardDescription className="text-xs">
                Copie textos otimizados com o link rastreado do Feed já embutido para envio rápido.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {PROMO_TEXTS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-border p-3.5 bg-muted/20 hover:bg-muted/30 transition-all space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-bold text-[10px]">
                        {item.channel}
                      </Badge>
                      <strong className="text-xs font-black text-foreground">{item.title}</strong>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCopyPromoText(item.id, item.text)}
                      className={cn(
                        'h-8 px-2.5 text-xs font-bold rounded-lg',
                        copiedTextKey === item.id
                          ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40'
                          : 'text-violet-600 hover:text-violet-700 hover:bg-violet-50',
                      )}
                    >
                      {copiedTextKey === item.id ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 mr-1" /> Copiar Texto
                        </>
                      )}
                    </Button>
                  </div>
                  <pre className="text-xs font-sans text-muted-foreground whitespace-pre-wrap rounded-xl bg-background p-2.5 border border-border/60">
                    {item.text}
                  </pre>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* COLUNA 2: UTM BUILDER FOCADO NO FEED + QR CODE + 15 CANAIS (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* UTM BUILDER DO FEED */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-black flex items-center gap-2">
                <Link2 className="h-5 w-5 text-violet-600" />
                Link Rastreável da Campanha
              </CardTitle>
              <CardDescription className="text-xs">
                Parâmetros UTM preenchidos automaticamente para a rota do Feed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold">Origem (utm_source)</Label>
                  <Input
                    value={utmSource}
                    onChange={(e) => setUtmSource(e.target.value)}
                    className="h-9 rounded-xl text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold">Mídia (utm_medium)</Label>
                  <Input
                    value={utmMedium}
                    onChange={(e) => setUtmMedium(e.target.value)}
                    className="h-9 rounded-xl text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold">Campanha (utm_campaign)</Label>
                  <Input
                    value={utmCampaign}
                    onChange={(e) => setUtmCampaign(e.target.value)}
                    className="h-9 rounded-xl text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-bold">Conteúdo (utm_content)</Label>
                  <Input
                    value={utmContent}
                    onChange={(e) => setUtmContent(e.target.value)}
                    className="h-9 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              {/* Link Gerado com Ações */}
              <div className="rounded-xl border border-violet-200 bg-violet-50/50 dark:border-violet-900/60 dark:bg-violet-950/30 p-3 space-y-2">
                <span className="text-[10px] font-black uppercase text-violet-700 dark:text-violet-300 block">
                  Link Final Rastreado:
                </span>
                <p className="font-mono text-xs break-all text-foreground leading-snug">
                  {generatedFeedCampaignUrl}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <Button
                    size="sm"
                    onClick={() =>
                      handleCopyLink(generatedFeedCampaignUrl, 'Link Rastreado do Feed')
                    }
                    className="flex-1 rounded-xl gradient-button text-white font-black text-xs gap-1.5 h-9 min-h-[36px]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copiar Link Rastreável
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(generatedFeedCampaignUrl, '_blank')}
                    className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 font-bold text-xs h-9 min-h-[36px]"
                    title="Testar rota no navegador"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* QR CODE GERADOR PARA O FEED */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-black flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-violet-600" />
                    QR Code Oficial do Feed
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Imprima ou compartilhe em panfletos, cartazes e telões da escola.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="text-[10px] font-mono">
                  SVG Nativo
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center p-5 rounded-2xl border border-border bg-card">
                <div id="feed-model-qrcode" className="p-3 bg-white rounded-2xl shadow-inner">
                  <QRCodeRenderer
                    value={generatedFeedCampaignUrl}
                    size={qrSize}
                    fgColor={qrForeground}
                    bgColor="#ffffff"
                  />
                </div>
                <p className="text-[11px] font-mono text-muted-foreground mt-3 text-center truncate max-w-[240px]">
                  {feedPath}
                </p>
              </div>

              {/* Controles do QR Code */}
              <div className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <Label className="text-[11px] font-bold">Cor:</Label>
                  <input
                    type="color"
                    value={qrForeground}
                    onChange={(e) => setQrForeground(e.target.value)}
                    className="h-8 w-8 rounded-lg cursor-pointer border border-border"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Label className="text-[11px] font-bold">Tamanho:</Label>
                  <select
                    value={qrSize}
                    onChange={(e) => setQrSize(Number(e.target.value))}
                    className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-bold"
                  >
                    <option value={160}>Pequeno (160px)</option>
                    <option value={200}>Médio (200px)</option>
                    <option value={260}>Grande (260px)</option>
                  </select>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDownloadQrSvg}
                  className="rounded-xl border-violet-300 text-violet-700 hover:bg-violet-50 font-black text-xs h-9"
                >
                  <Download className="h-3.5 w-3.5 mr-1" />
                  Baixar SVG
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 15 CANAIS DE COMPARTILHAMENTO SOCIAL (APROVEITA centralSocialShareChannels) */}
          <Card className="rounded-[20px] border-border shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-black flex items-center gap-2">
                <Share2 className="h-5 w-5 text-violet-600" />
                Divulgar em 15 Redes Sociais
              </CardTitle>
              <CardDescription className="text-xs">
                Clique para abrir a tela de compartilhamento nativa com o link e texto do Feed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CENTRAL_SOCIAL_CHANNELS.map((ch) => (
                  <Button
                    key={ch.key}
                    variant="outline"
                    size="sm"
                    onClick={() => handleShareChannel(ch.key)}
                    className="rounded-xl text-xs font-bold justify-start gap-2 h-10 hover:border-violet-300 hover:bg-violet-50/50 dark:hover:bg-violet-950/30"
                  >
                    <span className="text-base leading-none">{ch.icon}</span>
                    <span className="truncate">{ch.name}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
export default FeedMarketingModelSection
