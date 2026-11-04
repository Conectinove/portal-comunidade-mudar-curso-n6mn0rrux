import { useEffect, useMemo, useState } from 'react'
import {
  Check,
  Code,
  Copy,
  Instagram,
  LoaderCircle,
  Mail,
  Send,
  Share2,
  MessageCircle,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import { recordFeedShareEvent } from '@/services/community'
import { multiPlatformAdsService } from '@/services/multiPlatformAdsService'
import type { FeedShareChannel, PostRecord } from '@/types/community'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  post: PostRecord | null
  onShared?: (postId: string, sharesCount: number) => void
}

export function FeedShareModal({ open, onOpenChange, post, onShared }: Props) {
  const { toast } = useToast()
  const [copied, setCopied] = useState<FeedShareChannel | 'incorporar' | null>(null)

  const shareUrl = useMemo(() => {
    if (!post) return ''
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://mudarcurso.com'
    return `${origin}/comunidade/feed?post=${post.id}`
  }, [post])

  const shareText = useMemo(
    () => `Confira este post da Comunidade MudarCurso: ${post?.title || ''}`,
    [post],
  )

  useEffect(() => {
    if (!open) setCopied(null)
  }, [open])

  const register = async (channel: FeedShareChannel) => {
    if (!post) return
    try {
      const result = await recordFeedShareEvent({ postId: post.id, channel, shareUrl })
      onShared?.(post.id, result.shares_count)
    } catch {
      /* telemetria silenciosa */
    }
  }

  const copyToClipboard = async (text: string, channel: FeedShareChannel) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = text
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      setCopied(channel)
      window.setTimeout(() => setCopied(null), 2200)
      toast({ title: 'Link copiado!', description: 'O link do post foi copiado.' })
    } catch {
      toast({ title: 'Não foi possível copiar', variant: 'destructive' })
    }
  }

  const openExternal = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleShare = async (channel: FeedShareChannel) => {
    if (!post) return
    switch (channel) {
      case 'whatsapp': {
        const fullMessage = `${shareText}\n\n${shareUrl}`
        openExternal(`https://wa.me/?text=${encodeURIComponent(fullMessage)}`)
        break
      }
      case 'telegram':
        openExternal(
          `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
        )
        break
      case 'facebook':
        openExternal(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`)
        break
      case 'twitter':
        openExternal(
          `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
        )
        break
      case 'linkedin':
        openExternal(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
        )
        break
      case 'instagram': {
        // Instagram não tem Web Share URL direta para feed/stories.
        // Estratégia recomendada: copia o link + texto na área de transferência e abre o Instagram.
        await copyToClipboard(`${shareText}\n\n${shareUrl}`, 'instagram')
        toast({
          title: 'Link copiado!',
          description: 'Link do post copiado! Abrindo o Instagram para você colar e compartilhar.',
        })
        openExternal('https://www.instagram.com/')
        break
      }
      case 'email': {
        const subject = encodeURIComponent(`Compartilhado da Comunidade MudarCurso: ${post.title}`)
        const body = encodeURIComponent(`${shareText}\n\n${shareUrl}`)
        window.location.href = `mailto:?subject=${subject}&body=${body}`
        break
      }
      case 'copiar_link':
        await copyToClipboard(shareUrl, channel)
        break
      case 'incorporar': {
        const iframe = `<iframe src="${shareUrl}" width="600" height="400" frameborder="0" allowfullscreen loading="lazy"></iframe>`
        await copyToClipboard(iframe, channel)
        break
      }
      case 'native': {
        if (typeof navigator !== 'undefined' && (navigator as any).share) {
          try {
            await (navigator as any).share({
              title: post.title || 'Comunidade MudarCurso',
              text: shareText,
              url: shareUrl,
            })
          } catch (err: any) {
            // Abortado pelo usuário não dispara erro visual
            if (err?.name !== 'AbortError') {
              await copyToClipboard(shareUrl, 'copiar_link')
            }
          }
        } else {
          await copyToClipboard(shareUrl, 'copiar_link')
        }
        break
      }
      default:
        break
    }

    // Telemetria social e conversões integradas
    try {
      const { trackSocialShare } = await import('@/services/portalAnalyticsService')
      trackSocialShare('post', channel, post.id)
    } catch {
      /* no-op */
    }

    // Disparo em Google Ads e demais plataformas de publicidade (Facebook, TikTok, etc.)
    try {
      void multiPlatformAdsService.trackShare({
        postId: post.id,
        title: post.title,
        channel,
      })
    } catch {
      /* no-op */
    }

    await register(channel)
  }

  if (!post) return null

  const channels: {
    key: FeedShareChannel
    label: string
    icon: React.ReactNode
    className: string
  }[] = [
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      icon: <MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />,
      className: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
    },
    {
      key: 'telegram',
      label: 'Telegram',
      icon: <Send className="h-4 w-4 sm:h-5 sm:w-5" />,
      className: 'bg-sky-500 text-white hover:bg-sky-600 shadow-sm',
    },
    {
      key: 'facebook',
      label: 'Facebook',
      icon: (
        <svg className="h-4 w-4 sm:h-5 sm:w-5 fill-current" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
      className: 'bg-[#1877F2] text-white hover:bg-[#166fe5] shadow-sm',
    },
    {
      key: 'twitter',
      label: 'X (Twitter)',
      icon: (
        <svg className="h-4 w-4 sm:h-5 sm:w-5 fill-current" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
      className:
        'bg-zinc-900 text-white hover:bg-black shadow-sm dark:bg-zinc-800 dark:hover:bg-zinc-700',
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      icon: (
        <svg className="h-4 w-4 sm:h-5 sm:w-5 fill-current" viewBox="0 0 24 24">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.2V10.9H6.46M7.83 6.25a1.62 1.62 0 1 0 0 3.24 1.62 1.62 0 0 0 0-3.24z" />
        </svg>
      ),
      className: 'bg-[#0077b5] text-white hover:bg-[#006097] shadow-sm',
    },
    {
      key: 'instagram',
      label: 'Instagram',
      icon: <Instagram className="h-4 w-4 sm:h-5 sm:w-5" />,
      className:
        'bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white hover:opacity-95 shadow-sm',
    },
    {
      key: 'email',
      label: 'E-mail',
      icon: <Mail className="h-4 w-4 sm:h-5 sm:w-5" />,
      className: 'bg-amber-600 text-white hover:bg-amber-700 shadow-sm',
    },
  ]

  const hasNativeShare = typeof navigator !== 'undefined' && Boolean((navigator as any).share)

  // Prévia do post
  const postSnippet = post.summary || post.content?.slice(0, 120) || ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[28px] p-0 sm:max-w-lg overflow-hidden border-violet-100 dark:border-white/10 shadow-2xl">
        <div className="p-5 sm:p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-foreground flex items-center gap-2">
              <Share2 className="h-5 w-5 text-violet-600" />
              <span>Compartilhar Publicação</span>
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
              Espalhe conhecimento com seus colegas e redes em múltiplos canais.
            </DialogDescription>
          </DialogHeader>

          {/* Prévia do post */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-50/80 to-purple-50/40 dark:from-white/5 dark:to-white/[0.02] border border-violet-100/80 dark:border-white/10 space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Prévia do Compartilhamento
            </span>
            <p className="text-xs font-bold text-foreground line-clamp-1">{post.title}</p>
            {postSnippet && (
              <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                {postSnippet}
              </p>
            )}
          </div>

          {/* Grade de Canais Sociais */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {channels.map((channel) => (
              <button
                key={channel.key}
                type="button"
                onClick={() => void handleShare(channel.key)}
                className={cn(
                  channel.className,
                  'flex items-center justify-center sm:justify-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold transition-all transform active:scale-95',
                )}
              >
                {channel.icon}
                <span>{channel.label}</span>
              </button>
            ))}
          </div>

          {/* Ações Rápidas: Copiar Link, Outros Apps (Share Nativo), Incorporar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleShare('copiar_link')}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300',
                copied === 'copiar_link' && 'ring-2 ring-violet-600',
              )}
            >
              {copied === 'copiar_link' ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copied === 'copiar_link' ? 'Copiado!' : 'Copiar Link'}</span>
            </button>

            {hasNativeShare ? (
              <button
                type="button"
                onClick={() => void handleShare('native')}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300"
              >
                <Share2 className="h-4 w-4" />
                <span>Outros Apps</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleShare('incorporar')}
                className={cn(
                  'flex items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300',
                  copied === 'incorporar' && 'ring-2 ring-violet-600',
                )}
              >
                {copied === 'incorporar' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Code className="h-4 w-4" />
                )}
                <span>{copied === 'incorporar' ? 'Copiado!' : 'Incorporar'}</span>
              </button>
            )}

            {hasNativeShare && (
              <button
                type="button"
                onClick={() => void handleShare('incorporar')}
                className={cn(
                  'col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-3 py-2.5 text-xs font-bold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-300',
                  copied === 'incorporar' && 'ring-2 ring-violet-600',
                )}
              >
                {copied === 'incorporar' ? (
                  <Check className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Code className="h-4 w-4" />
                )}
                <span>{copied === 'incorporar' ? 'Copiado!' : 'Incorporar'}</span>
              </button>
            )}
          </div>

          {/* URL Canônica e Feedback */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 dark:border-white/10 dark:bg-white/5">
            <span className="truncate text-[11px] font-mono text-muted-foreground select-all">
              {shareUrl}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 rounded-xl px-2.5 text-xs font-bold hover:bg-violet-100 dark:hover:bg-white/10 shrink-0 text-violet-700 dark:text-violet-300"
              onClick={() => void copyToClipboard(shareUrl, 'copiar_link')}
            >
              {copied === 'copiar_link' ? 'Copiado!' : 'Copiar'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export { recordFeedShareEvent }
