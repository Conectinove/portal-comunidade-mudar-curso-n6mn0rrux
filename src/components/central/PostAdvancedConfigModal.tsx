import React, { useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Settings,
  Globe,
  Share2,
  Mail,
  Send,
  Sparkles,
  Search,
  CheckCircle2,
  RefreshCw,
  Copy,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  saveMarketingCampaign,
  dispatchMarketingCampaign,
  type MarketingBroadcast,
} from '@/services/emailMarketingService'

export interface PostAdvancedConfigData {
  slug: string
  meta_title?: string
  meta_description?: string
  og_image?: string
  status: 'rascunho' | 'publicado' | 'agendado'
  scheduled_at?: string
  allow_comments: boolean
  allow_likes: boolean
  show_newsletter_footer: boolean
  campaign_id?: string
  default_ad_title?: string
  default_ad_link?: string
  default_product_price?: number
}

interface PostAdvancedConfigModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  postId?: string
  postTitle: string
  postSubtitle?: string
  postHtml?: string
  postText?: string
  config: PostAdvancedConfigData
  onSaveConfig: (updated: PostAdvancedConfigData) => void
}

export function PostAdvancedConfigModal({
  open,
  onOpenChange,
  postId,
  postTitle,
  postSubtitle = '',
  postHtml = '',
  postText = '',
  config,
  onSaveConfig,
}: PostAdvancedConfigModalProps) {
  const [formData, setFormData] = useState<PostAdvancedConfigData>({
    slug: config.slug || '',
    meta_title: config.meta_title || postTitle,
    meta_description: config.meta_description || postSubtitle,
    og_image: config.og_image || '',
    status: config.status || 'rascunho',
    scheduled_at: config.scheduled_at || '',
    allow_comments: config.allow_comments ?? true,
    allow_likes: config.allow_likes ?? true,
    show_newsletter_footer: config.show_newsletter_footer ?? true,
    campaign_id: config.campaign_id || '',
    default_ad_title: config.default_ad_title || '',
    default_ad_link: config.default_ad_link || '',
    default_product_price: config.default_product_price,
  })

  const [activeTab, setActiveTab] = useState<'geral' | 'seo' | 'email' | 'monetizacao'>('geral')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [campaignCreated, setCampaignCreated] = useState<MarketingBroadcast | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://portal.mudarcurso.com.br'
  const publicPostUrl = `${origin}/comunidade/central/posts/${postId || 'preview'}/visualizar`

  const handleSave = () => {
    onSaveConfig(formData)
    toast.success('Configurações avançadas atualizadas!')
    onOpenChange(false)
  }

  // Criação ou disparo de campanha via serviço de E-mail Marketing do portal
  const handleCreateOrSendEmailCampaign = async (isTest: boolean = false) => {
    try {
      setSendingEmail(true)
      const campaignTitle = `[Boletim Central] ${postTitle}`
      const campaignSubject = postTitle || 'Nova publicação no Portal MudarCurso'
      const campaignHeadline = postSubtitle || 'Confira os destaques da semana'

      // Salva ou atualiza campanha na coleção marketing_broadcasts
      const savedCampaign = await saveMarketingCampaign({
        id: formData.campaign_id || undefined,
        title: campaignTitle,
        subject: campaignSubject,
        headline: campaignHeadline,
        content_html: postHtml,
        content_text: postText,
        target_audience: 'subscribers',
        status: isTest ? 'draft' : 'draft',
      })

      setCampaignCreated(savedCampaign)
      setFormData((prev) => ({ ...prev, campaign_id: savedCampaign.id }))

      // Se for teste ou disparo real, invoca dispatch
      const dispatchRes = await dispatchMarketingCampaign({
        campaign_id: savedCampaign.id,
        title: campaignTitle,
        subject: campaignSubject,
        headline: campaignHeadline,
        content_html: postHtml,
        target_audience: 'subscribers',
        is_test: isTest,
      })

      if (dispatchRes.success) {
        toast.success(
          isTest
            ? 'E-mail de teste disparado para os administradores!'
            : `Campanha disparada para ${dispatchRes.sent_count} assinantes! 🚀`,
        )
      } else {
        toast.info('Campanha criada e salva na Central de E-mail Marketing. Pronta para envio.')
      }
    } catch (err: any) {
      console.error('Erro ao integrar com E-mail Marketing:', err)
      toast.error(
        err?.message ||
          'Campanha salva como rascunho. O envio final depende de configuração do servidor de e-mail.',
      )
    } finally {
      setSendingEmail(false)
    }
  }

  const handleCopyPublicUrl = () => {
    navigator.clipboard.writeText(publicPostUrl)
    setCopiedLink(true)
    toast.success('URL pública copiada!')
    setTimeout(() => setCopiedLink(false), 2000)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden rounded-3xl border-violet-200 dark:border-violet-900 bg-background shadow-2xl">
        {/* Cabeçalho */}
        <DialogHeader className="p-6 pb-4 bg-muted/40 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-violet-600 text-white flex items-center justify-center shadow-md">
                <Settings className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-black text-foreground">
                  Configuração Avançada do Post
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Ajuste slug, meta tags, engajamento e integração com E-mail Marketing.
                </DialogDescription>
              </div>
            </div>
          </div>

          {/* Abas */}
          <div className="flex items-center gap-2 pt-4">
            <Button
              type="button"
              variant={activeTab === 'geral' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('geral')}
              className="h-8 rounded-xl text-xs font-bold"
            >
              Geral & Engajamento
            </Button>
            <Button
              type="button"
              variant={activeTab === 'seo' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('seo')}
              className="h-8 rounded-xl text-xs font-bold"
            >
              SEO & Social Share
            </Button>
            <Button
              type="button"
              variant={activeTab === 'email' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('email')}
              className="h-8 rounded-xl text-xs font-bold gap-1"
            >
              <Mail className="h-3.5 w-3.5" />
              Disparo por E-mail
            </Button>
            <Button
              type="button"
              variant={activeTab === 'monetizacao' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('monetizacao')}
              className="h-8 rounded-xl text-xs font-bold gap-1"
            >
              <span>Monetização</span>
            </Button>
          </div>
        </DialogHeader>

        {/* Corpo com Rolagem */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
          {/* ABA 1: GERAL & ENGAJAMENTO */}
          {activeTab === 'geral' && (
            <div className="space-y-5">
              {/* Slug / URL Pública */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Slug / Identificador da URL
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="ex: p-sucesso-exige-um-plano"
                    className="h-9 text-xs font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPublicUrl}
                    className="h-9 text-xs font-bold shrink-0 gap-1 rounded-xl"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedLink ? 'Copiado' : 'Copiar URL'}
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground font-mono truncate">
                  {publicPostUrl}
                </p>
              </div>

              {/* Status do Post */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Status de Publicação</Label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === 'rascunho'}
                      onChange={() => setFormData({ ...formData, status: 'rascunho' })}
                      className="accent-violet-600"
                    />
                    <span>Rascunho (Privado)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === 'publicado'}
                      onChange={() => setFormData({ ...formData, status: 'publicado' })}
                      className="accent-violet-600"
                    />
                    <span>Publicado (Aberto & Espelho no Feed)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-xs">
                    <input
                      type="radio"
                      name="status"
                      checked={formData.status === 'agendado'}
                      onChange={() => setFormData({ ...formData, status: 'agendado' })}
                      className="accent-violet-600"
                    />
                    <span>Agendado (Publicação Futura)</span>
                  </label>
                </div>

                {/* Opção de Data/Hora de Agendamento */}
                {formData.status === 'agendado' && (
                  <div className="mt-3 p-3.5 rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/60 dark:bg-violet-950/30 space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-foreground">
                        Data e Hora de Publicação Automática
                      </Label>
                      <span className="text-[10px] text-violet-600 dark:text-violet-400 font-bold">
                        Fuso Horário Local
                      </span>
                    </div>
                    <Input
                      type="datetime-local"
                      value={
                        formData.scheduled_at
                          ? new Date(formData.scheduled_at).toISOString().slice(0, 16)
                          : ''
                      }
                      onChange={(e) => {
                        const val = e.target.value
                        setFormData({
                          ...formData,
                          scheduled_at: val ? new Date(val).toISOString() : '',
                        })
                      }}
                      className="h-9 text-xs bg-background"
                    />
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <p className="text-[11px] text-muted-foreground leading-relaxed flex-1">
                        Ao atingir a data/hora agendada, o robô do servidor publicará o post
                        automaticamente e criará o espelho no Feed da Comunidade.
                      </p>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {formData.scheduled_at && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                scheduled_at: '',
                              })
                              toast.info('Data e hora limpas.')
                            }}
                            className="text-[11px] font-bold text-muted-foreground hover:text-foreground h-8"
                          >
                            Limpar Data
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              status: 'rascunho',
                              scheduled_at: '',
                            })
                            toast.info(
                              'Agendamento cancelado. O post voltará para Rascunho ao salvar.',
                            )
                          }}
                          className="text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border-rose-200 h-8"
                        >
                          Cancelar Agendamento
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Toggles de Engajamento */}
              <div className="pt-2 border-t border-border space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-foreground">
                      Permitir Curtidas no Post
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Exibe o botão de coração e contador de engajamento no rodapé.
                    </p>
                  </div>
                  <Switch
                    checked={formData.allow_likes}
                    onCheckedChange={(val) => setFormData({ ...formData, allow_likes: val })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-foreground">
                      Permitir Comentários de Leitores
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Permite que alunos e leitores enviem respostas e comentários.
                    </p>
                  </div>
                  <Switch
                    checked={formData.allow_comments}
                    onCheckedChange={(val) => setFormData({ ...formData, allow_comments: val })}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold text-foreground">
                      Exibir Bloco de Rodapé de Newsletter (beehiiv style)
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Mostra a faixa "ANUNCIE // APRENDA..." e rodapé institucional no fim da
                      página.
                    </p>
                  </div>
                  <Switch
                    checked={formData.show_newsletter_footer}
                    onCheckedChange={(val) =>
                      setFormData({ ...formData, show_newsletter_footer: val })
                    }
                  />
                </div>
              </div>
            </div>
          )}

          {/* ABA 2: SEO & METATAGS */}
          {activeTab === 'seo' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Título SEO (Meta Title)</Label>
                <Input
                  value={formData.meta_title || ''}
                  onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })}
                  placeholder="Título para o Google e redes sociais..."
                  className="h-9 text-xs"
                />
                <span className="text-[10px] text-muted-foreground">
                  Recomendado: até 60 caracteres.
                </span>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Meta Descrição (Meta Description)
                </Label>
                <Textarea
                  rows={3}
                  value={formData.meta_description || ''}
                  onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
                  placeholder="Breve resumo da publicação exibido no Google e prévias de link..."
                  className="text-xs"
                />
                <span className="text-[10px] text-muted-foreground">
                  Recomendado: entre 120 e 160 caracteres.
                </span>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Imagem de Compartilhamento (OG Image / Capa)
                </Label>
                <Input
                  value={formData.og_image || ''}
                  onChange={(e) => setFormData({ ...formData, og_image: e.target.value })}
                  placeholder="https://exemplo.com/imagem-destaque.jpg"
                  className="h-9 text-xs"
                />
              </div>

              {/* Preview Google */}
              <div className="p-3 rounded-2xl border border-border/80 bg-muted/20 space-y-1">
                <span className="text-[10px] font-black uppercase text-muted-foreground">
                  Prévia no Google
                </span>
                <p className="text-xs font-bold text-blue-600 truncate hover:underline cursor-pointer">
                  {formData.meta_title || postTitle || 'Título da Publicação'} · Portal MudarCurso
                </p>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
                  {publicPostUrl}
                </p>
                <p className="text-[11px] text-muted-foreground line-clamp-2">
                  {formData.meta_description ||
                    postSubtitle ||
                    'Confira o artigo completo publicado na Central de Notícias e Comunicação.'}
                </p>
              </div>
            </div>
          )}

          {/* ABA 3: DISPARO POR E-MAIL MARKETING */}
          {activeTab === 'email' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/50 dark:bg-violet-950/30 space-y-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-violet-600" />
                  <h4 className="text-xs font-black text-foreground">
                    Enviar este post por e-mail aos assinantes
                  </h4>
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Conecte o conteúdo deste post com o motor de campanhas e transmissões do Portal
                  MudarCurso (v0.0.385). O post será formatado como newsletter rica.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <Button
                  type="button"
                  onClick={() => handleCreateOrSendEmailCampaign(true)}
                  disabled={sendingEmail}
                  variant="outline"
                  className="w-full h-10 rounded-xl text-xs font-bold gap-2"
                >
                  {sendingEmail ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                  )}
                  <span>Enviar E-mail de Teste para Mim</span>
                </Button>

                <Button
                  type="button"
                  onClick={() => handleCreateOrSendEmailCampaign(false)}
                  disabled={sendingEmail}
                  className="w-full h-10 rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-2 shadow-md"
                >
                  {sendingEmail ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Criar Campanha e Disparar aos Assinantes</span>
                </Button>
              </div>

              {formData.campaign_id && (
                <div className="p-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>Campanha vinculada: #{formData.campaign_id}</span>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    Ativa
                  </Badge>
                </div>
              )}
            </div>
          )}

          {/* ABA 4: MONETIZAÇÃO */}
          {activeTab === 'monetizacao' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-2">
                <h4 className="text-xs font-black text-foreground">
                  Configurações Globais de Monetização do Post
                </h4>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Defina parâmetros padrão para os blocos de Anúncio e Produtos que forem inseridos
                  nesta publicação.
                </p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Título do Anúncio Patrocinador Padrão
                </Label>
                <Input
                  value={formData.default_ad_title || ''}
                  onChange={(e) => setFormData({ ...formData, default_ad_title: e.target.value })}
                  placeholder="ex: Cursos Profissionalizantes MudarCurso com 40% OFF"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Link de Redirecionamento Padrão do Anúncio
                </Label>
                <Input
                  value={formData.default_ad_link || ''}
                  onChange={(e) => setFormData({ ...formData, default_ad_link: e.target.value })}
                  placeholder="https://portal.mudarcurso.com.br/catalogo"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Preço Sugerido para Produtos (R$)
                </Label>
                <Input
                  type="number"
                  value={formData.default_product_price || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      default_product_price: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  placeholder="ex: 197"
                  className="h-9 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Rodapé do Modal */}
        <DialogFooter className="p-4 border-t border-border bg-muted/20 flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="rounded-xl text-xs font-bold"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white px-5 shadow-sm"
          >
            Salvar Configurações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default PostAdvancedConfigModal
