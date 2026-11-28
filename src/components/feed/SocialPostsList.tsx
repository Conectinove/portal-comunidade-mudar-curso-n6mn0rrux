import { useState } from 'react'
import {
  Facebook,
  Instagram,
  Linkedin,
  Link2,
  Music2,
  Twitter,
  Youtube,
  Globe,
  Heart,
  MessageCircle,
  ExternalLink,
} from 'lucide-react'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import type { SocialPostItem, SocialPlatform } from '@/services/feedSections'
import { formatEventDateBR } from '@/components/feed/FeedEventsSection'

/**
 * Feed unificado de redes sociais — coleção `social_posts`.
 * Populada manualmente (Admin Master) ou via automação Zapier/Make.
 * Sem OAuth improvisado: cada card aponta para o permalink original.
 */

export const PLATFORM_META: Record<
  SocialPlatform,
  { label: string; icon: React.ReactNode; chipClass: string }
> = {
  instagram: {
    label: 'Instagram',
    icon: <Instagram className="h-3.5 w-3.5" />,
    chipClass: 'bg-pink-500/10 text-pink-600 dark:text-pink-300',
  },
  facebook: {
    label: 'Facebook',
    icon: <Facebook className="h-3.5 w-3.5" />,
    chipClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-300',
  },
  x: {
    label: 'X / Twitter',
    icon: <Twitter className="h-3.5 w-3.5" />,
    chipClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300',
  },
  tiktok: {
    label: 'TikTok',
    icon: <Music2 className="h-3.5 w-3.5" />,
    chipClass: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-300',
  },
  linkedin: {
    label: 'LinkedIn',
    icon: <Linkedin className="h-3.5 w-3.5" />,
    chipClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-300',
  },
  youtube: {
    label: 'YouTube',
    icon: <Youtube className="h-3.5 w-3.5" />,
    chipClass: 'bg-red-500/10 text-red-600 dark:text-red-300',
  },
  whatsapp: {
    label: 'WhatsApp',
    icon: <MessageCircle className="h-3.5 w-3.5" />,
    chipClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  },
  outro: {
    label: 'Outra rede',
    icon: <Globe className="h-3.5 w-3.5" />,
    chipClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-300',
  },
}

export function platformMetaOf(p: SocialPlatform | string): {
  label: string
  icon: React.ReactNode
  chipClass: string
} {
  return PLATFORM_META[(p as SocialPlatform) in PLATFORM_META ? (p as SocialPlatform) : 'outro']
}

export function SocialPostsList({ posts }: { posts: SocialPostItem[] }) {
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<Globe className="h-8 w-8 text-violet-500" />}
        title="Nenhum post de rede social publicado"
        description="O feed unificado reúne publicações do Instagram, LinkedIn, YouTube e outras redes. O Admin Master pode adicionar posts manualmente ou conectar uma automação (Zapier/Make) que popula a coleção social_posts."
        action={undefined}
      />
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((sp) => {
        const meta = platformMetaOf(sp.platform)
        const dateStr = formatEventDateBR(sp.published_at || sp.created)
        return (
          <li key={sp.id}>
            <article className="flex h-full flex-col rounded-2xl border p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${meta.chipClass}`}
                >
                  {meta.icon}
                  {meta.label}
                </span>
                {dateStr && (
                  <time className="text-[10px] text-muted-foreground" dateTime={sp.published_at}>
                    {dateStr}
                  </time>
                )}
              </div>
              <p className="mt-1.5 truncate text-xs font-bold">{sp.author}</p>
              {sp.content && (
                <p className="mt-1.5 line-clamp-4 text-xs leading-relaxed text-muted-foreground">
                  {sp.content}
                </p>
              )}
              {sp.media_url && (
                <img
                  src={sp.media_url}
                  alt={`Mídia do post de ${sp.author} no ${meta.label}`}
                  loading="lazy"
                  width={640}
                  height={360}
                  className="mt-2.5 aspect-video w-full rounded-xl object-cover"
                />
              )}
              <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                <span className="inline-flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3 w-3" />
                    {sp.likes_count ?? 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3 w-3" />
                    {sp.comments_count ?? 0}
                  </span>
                </span>
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="min-h-[44px] rounded-full px-3 text-xs font-bold"
                >
                  <a href={sp.permalink} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-1 h-3 w-3" />
                    Ver original
                  </a>
                </Button>
              </div>
            </article>
          </li>
        )
      })}
    </ul>
  )
}

export function SocialPostLinkHint() {
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
      <Link2 className="h-3 w-3" />
      Integração via coleção social_posts — populável por automação (Zapier/Make)
    </span>
  )
}

export default SocialPostsList
