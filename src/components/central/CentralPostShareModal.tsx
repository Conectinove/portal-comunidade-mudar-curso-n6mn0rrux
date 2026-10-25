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
import { Check, Copy, ExternalLink, Globe, MessageCircle, Share2, Sparkles } from 'lucide-react'
import { trackCentralPostEvent } from '@/services/centralAnalyticsService'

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

  const handleShareFacebook = () => {
    void trackCentralPostEvent({
      postId: post.id,
      eventType: 'share',
      channel: 'facebook',
    })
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
              {/* WhatsApp */}
              <Button
                type="button"
                onClick={handleShareWhatsApp}
                className="h-11 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-black text-xs gap-2 shadow-xs"
              >
                <MessageCircle className="h-4 w-4 fill-white" />
                Compartilhar no WhatsApp
              </Button>

              {/* Abrir Página Pública Web */}
              <Button
                type="button"
                variant="outline"
                onClick={() => window.open(fullPublicUrl, '_blank')}
                className="h-11 rounded-xl font-black text-xs gap-2 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50"
              >
                <Globe className="h-4 w-4" />
                Abrir na Web
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Facebook */}
              <Button
                type="button"
                variant="outline"
                onClick={handleShareFacebook}
                className="h-10 rounded-xl font-bold text-xs gap-2 hover:bg-muted"
              >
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
                <span>LinkedIn</span>
                <ExternalLink className="h-3 w-3 opacity-60" />
              </Button>

              {/* Telegram / X */}
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleShareTelegram}
                  className="flex-1 h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-muted"
                >
                  <span>Telegram</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleShareTwitter}
                  className="flex-1 h-10 rounded-xl font-bold text-xs gap-1.5 hover:bg-muted"
                >
                  <span>X / Twitter</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
