import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  MessageCircle,
  Share2,
  Sparkles,
  Mail,
  Send,
  Camera,
  Video,
  Pin,
} from 'lucide-react'
import { trackCentralPostEvent } from '@/services/centralAnalyticsService'
import { generateInstagramCaption } from '@/services/centralSocialShareChannels'

export interface CentralPostShareModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  post: {
    id: string
    title: string
    subtitle?: string
    slug?: string
    cover_image?: string
    author_name?: string
  }
}

export function CentralPostShareModal({ open, onOpenChange, post }: CentralPostShareModalProps) {
  const [copied, setCopied] = useState(false)
  const [copiedIg, setCopiedIg] = useState(false)
  const [copiedTiktok, setCopiedTiktok] = useState(false)

  // Link público principal: /p/:id ou /comunidade/central/posts/:id/visualizar
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://portal.mudarcurso.com.br'
  const publicPath = `/comunidade/central/posts/${post.id}/visualizar`
  const shortPath = `/p/${post.id}`
  const fullPublicUrl = `${origin}${publicPath}`

  const shareText = `📰 *${post.title || 'Boletim Oficial'}*\n${
    post.subtitle ? `${post.subtitle}\n\n` : '\n'
  }Leia o boletim completo no Portal MudarCurso:\n${fullPublicUrl}`

  const handleCopy = () => {
    navigator.clipboard.writeText(fullPublicUrl)
    setCopied(true)
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'copy_link',
    })
    toast.success('Link público copiado para a área de transferência!')
    setTimeout(() => setCopied(false), 2500)
  }

  const handleShareWhatsApp = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'whatsapp',
    })
    const encoded = encodeURIComponent(shareText)
    window.open(`https://wa.me/?text=${encoded}`, '_blank')
  }

  const handleShareWhatsAppBusiness = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'whatsapp_business',
    })
    const encoded = encodeURIComponent(shareText)
    window.open(`https://wa.me/?text=${encoded}`, '_blank')
  }

  const handleShareFacebook = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'facebook',
    })
    if (typeof window !== 'undefined') {
      import('@/services/portalAnalyticsService')
        .then((m) => m.trackSocialShare('central_post', 'facebook', post.id))
        .catch(() => {})
    }
    const encodedUrl = encodeURIComponent(fullPublicUrl)
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank')
  }

  const handleShareTelegram = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'telegram',
    })
    const encodedUrl = encodeURIComponent(fullPublicUrl)
    const encodedText = encodeURIComponent(post.title || 'Boletim MudarCurso')
    window.open(`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`, '_blank')
  }

  const handleShareTwitter = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'twitter',
    })
    const encodedUrl = encodeURIComponent(fullPublicUrl)
    const encodedText = encodeURIComponent(post.title || 'Boletim MudarCurso')
    window.open(`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`, '_blank')
  }

  const handleShareThreads = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'threads',
    })
    const encodedText = encodeURIComponent(`${post.title || 'Boletim MudarCurso'} ${fullPublicUrl}`)
    window.open(`https://threads.net/intent/post?text=${encodedText}`, '_blank')
  }

  const handleShareLinkedIn = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'linkedin',
    })
    const encodedUrl = encodeURIComponent(fullPublicUrl)
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, '_blank')
  }

  const handleShareReddit = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'reddit',
    })
    const encodedUrl = encodeURIComponent(fullPublicUrl)
    const encodedTitle = encodeURIComponent(post.title || 'Boletim MudarCurso')
    window.open(`https://reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`, '_blank')
  }

  const handleSharePinterest = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'pinterest',
    })
    const encodedUrl = encodeURIComponent(fullPublicUrl)
    const encodedDesc = encodeURIComponent(
      `${post.title || 'Boletim MudarCurso'} — ${post.subtitle || ''}`,
    )
    const mediaParam = post.cover_image ? `&media=${encodeURIComponent(post.cover_image)}` : ''
    window.open(
      `https://pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedDesc}${mediaParam}`,
      '_blank',
    )
  }

  const handleCopyInstagramCaption = () => {
    const caption = generateInstagramCaption({
      title: post.title || 'Boletim Oficial',
      subtitle: post.subtitle,
      author_name: post.author_name,
      url: fullPublicUrl,
    })
    navigator.clipboard.writeText(caption)
    setCopiedIg(true)
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'instagram',
    })
    toast.success('Legenda pronta com hashtags copiada para colar no Instagram!')
    setTimeout(() => setCopiedIg(false), 2500)
  }

  const handleCopyTikTokLink = () => {
    navigator.clipboard.writeText(fullPublicUrl)
    setCopiedTiktok(true)
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'tiktok',
    })
    toast.success('Link do post copiado para colar no TikTok!')
    setTimeout(() => setCopiedTiktok(false), 2500)
  }

  const handleShareEmail = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'email',
    })
    const subject = encodeURIComponent(`📰 Boletim MudarCurso: ${post.title || ''}`)
    const body = encodeURIComponent(
      `Olá!\n\nConfira esta matéria exclusiva no Portal MudarCurso:\n${post.title || ''}\n\n${
        post.subtitle || ''
      }\n\nLeia a íntegra no link:\n${fullPublicUrl}`,
    )
    window.location.href = `mailto:?subject=${subject}&body=${body}`
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden border-violet-200 dark:border-violet-900 bg-card rounded-[24px]">
        <DialogHeader className="p-6 pb-4 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-md shadow-inner text-white">
              <Share2 className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-xl font-black text-white">
                  Post Publicado com Sucesso! 🎉
                </DialogTitle>
                <Badge className="bg-emerald-500 text-white text-[10px] font-black border-0">
                  Web & Zap
                </Badge>
              </div>
              <DialogDescription className="text-xs text-white/90 font-medium">
                Seu post está no ar e acessível sem login. Compartilhe agora nos seus canais.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-6">
          {/* Card de Simulação de Pré-visualização no WhatsApp / Redes */}
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-black text-emerald-800 dark:text-emerald-300">
              <span className="flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4" />
                Como seus alunos verão no WhatsApp
              </span>
              <span className="text-[10px] bg-emerald-600/10 px-2 py-0.5 rounded-full font-mono">
                Preview Zap
              </span>
            </div>

            <div className="rounded-xl border border-border/80 bg-background p-3.5 shadow-sm space-y-2">
              <div className="flex items-start gap-3">
                {post.cover_image ? (
                  <img
                    src={post.cover_image}
                    alt={post.title}
                    className="h-16 w-16 rounded-lg object-cover border border-border shrink-0"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white font-black text-xl shrink-0">
                    📰
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                    portal.mudarcurso.com.br
                  </span>
                  <h4 className="text-xs font-black text-foreground truncate">
                    {post.title || 'New post'}
                  </h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                    {post.subtitle ||
                      'Confira esta edição exclusiva com as novidades, dicas e avisos do Portal MudarCurso.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Link Público com Botão Copiar */}
          <div className="space-y-2">
            <label className="text-xs font-black text-foreground flex items-center justify-between">
              <span>Link Público Direto (Sem Exigência de Login)</span>
              <span className="text-[10px] text-violet-600 font-mono">{shortPath}</span>
            </label>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={fullPublicUrl}
                className="h-10 text-xs font-mono bg-muted/30 rounded-xl"
              />
              <Button
                type="button"
                onClick={handleCopy}
                className="h-10 px-4 rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5 shrink-0"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copiado!' : 'Copiar Link'}
              </Button>
            </div>
          </div>

          {/* Botões de Compartilhamento Direto */}
          <div className="space-y-2.5">
            <label className="text-xs font-black text-foreground block">
              Disparar e Compartilhar Agora
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* WhatsApp Pessoal */}
              <Button
                type="button"
                onClick={handleShareWhatsApp}
                className="h-11 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black text-xs gap-2 shadow-xs"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                WhatsApp
              </Button>

              {/* WhatsApp Business */}
              <Button
                type="button"
                onClick={handleShareWhatsAppBusiness}
                className="h-11 rounded-xl bg-[#128C7E] hover:bg-[#075E54] text-white font-black text-xs gap-2 shadow-xs"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                WhatsApp Business
              </Button>

              {/* Instagram: Copiar Legenda Pronta */}
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyInstagramCaption}
                className="h-10 rounded-xl font-bold text-xs gap-2 border-pink-300 dark:border-pink-800 text-pink-700 dark:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/30"
              >
                <Camera className="h-4 w-4 text-[#E1306C]" />
                <span>{copiedIg ? 'Legenda Copiada!' : 'Instagram (Copiar Legenda)'}</span>
              </Button>

              {/* TikTok: Copiar Link */}
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyTikTokLink}
                className="h-10 rounded-xl font-bold text-xs gap-2 hover:bg-muted"
              >
                <Video className="h-4 w-4 text-foreground" />
                <span>{copiedTiktok ? 'Link Copiado!' : 'TikTok (Copiar Link)'}</span>
              </Button>

              {/* Reddit */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareReddit}
                className="h-10 rounded-xl font-bold text-xs gap-2 border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300 hover:bg-orange-50"
              >
                <span className="font-black text-[#FF4500]">r/</span>
                <span>Reddit</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Pinterest */}
              <Button
                type="button"
                variant="outline"
                onClick={handleSharePinterest}
                className="h-10 rounded-xl font-bold text-xs gap-2 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-50"
              >
                <Pin className="h-4 w-4 text-[#E60023]" />
                <span>Pinterest</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Facebook */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareFacebook}
                className="h-10 rounded-xl font-bold text-xs gap-2 hover:bg-muted"
              >
                <span className="text-[#1877F2] font-black">f</span>
                <span>Facebook</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Threads */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareThreads}
                className="h-10 rounded-xl font-bold text-xs gap-2 hover:bg-muted"
              >
                <span className="font-black text-xs">@</span>
                <span>Threads</span>
              </Button>

              {/* LinkedIn */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareLinkedIn}
                className="h-10 rounded-xl font-bold text-xs gap-2 hover:bg-muted"
              >
                <span className="text-[#0A66C2] font-black">in</span>
                <span>LinkedIn</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Telegram */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareTelegram}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-muted"
              >
                <Send className="h-4 w-4 text-[#229ED9]" />
                <span>Telegram</span>
              </Button>

              {/* X / Twitter */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareTwitter}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-muted"
              >
                <span className="font-black text-xs">𝕏</span>
                <span>X / Twitter</span>
              </Button>

              {/* Snapchat */}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void trackCentralPostEvent({
                    postId: post.id,
                    eventType: 'share',
                    channel: 'snapchat',
                  })
                  const snapUrl = `https://snapchat.com/scan?attachmentUrl=${encodeURIComponent(fullPublicUrl)}`
                  window.open(snapUrl, '_blank')
                }}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-yellow-50 dark:hover:bg-yellow-950/20 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-300"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#FFFC00] text-black font-black text-[10px] shadow-2xs border border-black/10">
                  👻
                </span>
                <span>Snapchat</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Tumblr */}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void trackCentralPostEvent({
                    postId: post.id,
                    eventType: 'share',
                    channel: 'tumblr',
                  })
                  const tumblrUrl = `https://tumblr.com/widgets/share/tool?canonicalUrl=${encodeURIComponent(fullPublicUrl)}&title=${encodeURIComponent(post.title || 'Boletim MudarCurso')}`
                  window.open(tumblrUrl, '_blank')
                }}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-900 border-slate-300 dark:border-slate-700 text-[#36465D] dark:text-slate-300"
              >
                <span className="font-serif font-black text-sm text-[#36465D] dark:text-sky-300">
                  t
                </span>
                <span>Tumblr</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Bluesky */}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void trackCentralPostEvent({
                    postId: post.id,
                    eventType: 'share',
                    channel: 'bluesky',
                  })
                  const bskyText = `${post.title || 'Boletim MudarCurso'} ${fullPublicUrl}`
                  const bskyUrl = `https://bsky.app/intent/compose?text=${encodeURIComponent(bskyText)}`
                  window.open(bskyUrl, '_blank')
                }}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-sky-50 dark:hover:bg-sky-950/20 border-sky-300 dark:border-sky-800 text-[#0085FF] dark:text-sky-400"
              >
                <span className="text-sm">🦋</span>
                <span>Bluesky</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Mastodon */}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void trackCentralPostEvent({
                    postId: post.id,
                    eventType: 'share',
                    channel: 'mastodon',
                  })
                  const mstdText = `${post.title || 'Boletim MudarCurso'}`
                  const mastodonUrl = `https://mastodonshare.com/?text=${encodeURIComponent(mstdText)}&url=${encodeURIComponent(fullPublicUrl)}`
                  window.open(mastodonUrl, '_blank')
                }}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800 text-[#6364FF] dark:text-indigo-400"
              >
                <span className="font-black text-xs text-[#6364FF]">🦣</span>
                <span>Mastodon</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Email */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareEmail}
                className="h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-muted"
              >
                <Mail className="h-4 w-4 text-[#EA4335]" />
                <span>E-mail</span>
              </Button>

              {/* Abrir Página Pública Web */}
              <Button
                type="button"
                variant="outline"
                onClick={() => window.open(fullPublicUrl, '_blank')}
                className="sm:col-span-2 h-11 rounded-xl font-black text-xs gap-2 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50"
              >
                <Globe className="h-4 w-4" />
                Abrir Página Pública na Web
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
