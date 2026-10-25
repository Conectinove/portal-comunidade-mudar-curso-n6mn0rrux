import { useEffect, useMemo, useState } from 'react'
import { Check, Code, Copy, LoaderCircle, Mail, Send, Share2, MessageCircle } from 'lucide-react'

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
    const slug = (post as any)?.community_slug || (post as any)?.community_id || ''
    if (slug) return `${origin}/comunidade/post/${slug}/${post.id}`
    return `${origin}/comunidade/post/${post.id}`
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
      default:
        break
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
      icon: <MessageCircle className="h-5 w-5" />,
      className: 'bg-emerald-500 text-white hover:bg-emerald-600',
    },
    {
      key: 'telegram',
      label: 'Telegram',
      icon: <Send className="h-5 w-5" />,
      className: 'bg-sky-500 text-white hover:bg-sky-600',
    },
    {
      key: 'facebook',
      label: 'Facebook',
      icon: <Share2 className="h-5 w-5" />,
      className: 'bg-blue-600 text-white hover:bg-blue-700',
    },
    {
      key: 'email',
      label: 'E-mail',
      icon: <Mail className="h-5 w-5" />,
      className: 'bg-amber-500 text-white hover:bg-amber-600',
    },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[28px] p-0 sm:max-w-md">
        <div className="p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-extrabold">Compartilhar</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Escolha por onde quer compartilhar este post
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {channels.map((channel) => (
              <button
                key={channel.key}
                type="button"
                onClick={() => void handleShare(channel.key)}
                className={cn(
                  channel.className,
                  'flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition-colors',
                )}
              >
                {channel.icon}
                {channel.label}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleShare('copiar_link')}
              className={cn(
                'flex items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-bold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-300',
                copied === 'copiar_link' && 'ring-2 ring-violet-600',
              )}
            >
              {copied === 'copiar_link' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copied === 'copiar_link' ? 'Copiado!' : 'Copiar link'}
            </button>
            <button
              type="button"
              onClick={() => void handleShare('incorporar')}
              className={cn(
                'flex items-center justify-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-bold text-violet-700 transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-300',
                copied === 'incorporar' && 'ring-2 ring-violet-600',
              )}
            >
              {copied === 'incorporar' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Code className="h-4 w-4" />
              )}
              {copied === 'incorporar' ? 'Copiado!' : 'Incorporar'}
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-white/10 dark:bg-white/5">
            <span className="truncate text-xs text-muted-foreground">{shareUrl}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 rounded-full px-3 text-xs font-bold"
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
