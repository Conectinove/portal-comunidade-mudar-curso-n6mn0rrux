import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import pb from '@/lib/pocketbase/client'
import { listThematicSeries, getSeriesImageUrl, SERIES_GRADIENTS } from '@/services/thematicSeries'
import type { ThematicSeriesRecord } from '@/types/thematicSeries'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions, canUseAdvancedPostEditor } from '@/lib/roles'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Button } from '@/components/ui/button'
import { Globe, Layers, Mail, Newspaper, PenLine, Plus, Sparkles } from 'lucide-react'
import SeriesAdvancedList from '@/components/feed/SeriesAdvancedList'
import CentralPostComments from '@/components/feed/CentralPostComments'
import SocialPostsList from '@/components/feed/SocialPostsList'
import AddSocialPostModal from '@/components/feed/AddSocialPostModal'
import { listSocialPosts, type SocialPostItem } from '@/services/feedSections'

/**
 * Seção "Da Central & Séries" do Feed (/comunidade/feed).
 * Lê dados REAIS do banco: thematic_series (séries geradas),
 * central_posts (posts da /central) e marketing_broadcasts (e-mails da /central).
 * Sem mocks: quando não há dado, estado vazio honesto.
 */

interface CentralPostItem {
  id: string
  title: string
  subtitle?: string
  preview_text?: string
  status?: string
  published_at?: string
  created?: string
  views_count?: number
  expand?: { author?: { name?: string } }
  author?: string
}

interface BroadcastItem {
  id: string
  title: string
  status?: string
  created?: string
  recipients_count?: number
  open_rate?: number
}

const ptShortDate = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
})

function formatDateBR(value?: string): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return ptShortDate.format(d)
}

type SectionTab = 'series' | 'posts' | 'emails' | 'social'

export function FeedCentralSection() {
  const { user } = useAuth()
  const permissions = useMemo(() => getUserPermissions(user), [user])
  const canEditAdvanced = canUseAdvancedPostEditor(user)

  const [tab, setTab] = useState<SectionTab>('series')
  const [loading, setLoading] = useState(true)
  const [seriesList, setSeriesList] = useState<ThematicSeriesRecord[]>([])
  const [centralPosts, setCentralPosts] = useState<CentralPostItem[]>([])
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([])
  const [socialPosts, setSocialPosts] = useState<SocialPostItem[]>([])
  const [socialModalOpen, setSocialModalOpen] = useState(false)

  const reloadSocialPosts = async () => {
    const list = await listSocialPosts()
    setSocialPosts(list)
  }

  useEffect(() => {
    let cancelled = false

    async function loadAll() {
      setLoading(true)
      const [series, postsRes, broadcastsRes] = await Promise.allSettled([
        listThematicSeries({ onlyPublished: true }),
        pb.collection('central_posts').getList<CentralPostItem>(1, 6, {
          filter: 'status = "publicado"',
          sort: '-published_at,-created',
          requestKey: null,
        }),
        pb.collection('marketing_broadcasts').getList<BroadcastItem>(1, 6, {
          sort: '-created',
          requestKey: null,
        }),
        listSocialPosts(),
      ])

      if (cancelled) return
      if (series.status === 'fulfilled') setSeriesList(series.value)
      if (postsRes.status === 'fulfilled') setCentralPosts(postsRes.value.items)
      if (broadcastsRes.status === 'fulfilled') setBroadcasts(broadcastsRes.value.items)
      if (socialRes.status === 'fulfilled') setSocialPosts(socialRes.value)
      setLoading(false)
    }

    loadAll()
    return () => {
      cancelled = true
    }
  }, [])

  const TABS: { id: SectionTab; label: string; icon: React.ReactNode; count: number }[] = [
    {
      id: 'series',
      label: 'Séries Geradas',
      icon: <Layers className="h-4 w-4" />,
      count: seriesList.length,
    },
    {
      id: 'posts',
      label: 'Posts da Central',
      icon: <Newspaper className="h-4 w-4" />,
      count: centralPosts.length,
    },
    {
      id: 'emails',
      label: 'E-mails da Central',
      icon: <Mail className="h-4 w-4" />,
      count: broadcasts.length,
    },
    {
      id: 'social',
      label: 'Redes Sociais',
      icon: <Globe className="h-4 w-4" />,
      count: socialPosts.length,
    },
  ]

  return (
    <section
      aria-labelledby="feed-central-heading"
      className="rounded-3xl border bg-card/60 p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-300">
            <Sparkles className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2
              id="feed-central-heading"
              className="text-base font-black tracking-tight sm:text-lg"
            >
              Da Central & Séries
            </h2>
            <p className="truncate text-xs text-muted-foreground">
              Séries geradas, posts e e-mails produzidos na /central
            </p>
          </div>
        </div>

        {canEditAdvanced && (
          <Button
            asChild
            className="min-h-[44px] w-full rounded-full px-4 text-xs font-black sm:w-auto"
          >
            <Link to="/comunidade/central/posts/novo/editor">
              <PenLine className="mr-1.5 h-4 w-4" />
              Escrever com edição avançada
            </Link>
          </Button>
        )}
      </div>

      {/* Abas — alvos ≥44px, colapsam em fileira rolável no mobile */}
      <div
        role="tablist"
        aria-label="Conteúdo da Central no feed"
        className="mt-4 flex w-full min-w-0 gap-1.5 overflow-x-auto pb-1 scrollbar-none"
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
              tab === t.id
                ? 'bg-violet-600 text-white shadow-xs'
                : 'bg-muted/60 text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
            <span
              className={`rounded-full px-1.5 text-[10px] font-black ${
                tab === t.id ? 'bg-white/20' : 'bg-background'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="animate-pulse rounded-2xl border bg-muted/40 p-4">
                <div className="aspect-[16/9] w-full rounded-xl bg-muted" />
                <div className="mt-3 h-4 w-3/4 rounded bg-muted" />
                <div className="mt-2 h-3 w-1/2 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : tab === 'series' ? (
          <SeriesAdvancedList seriesList={seriesList} />
        ) : tab === 'posts' ? (
          <CentralPostsList
            posts={centralPosts}
            canEdit={canEditAdvanced}
            isStaff={permissions.canAccessManagement}
          />
        ) : tab === 'social' ? (
          <div className="space-y-3">
            {permissions.isAdminMaster && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => setSocialModalOpen(true)}
                  className="min-h-[44px] rounded-full px-4 text-xs font-bold"
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  Adicionar post de rede social
                </Button>
              </div>
            )}
            <SocialPostsList posts={socialPosts} />
            <AddSocialPostModal
              open={socialModalOpen}
              onOpenChange={setSocialModalOpen}
              onCreated={reloadSocialPosts}
            />
          </div>
        ) : (
          <BroadcastsList broadcasts={broadcasts} />
        )}
      </div>
    </section>
  )
}

function SeriesList({ seriesList }: { seriesList: ThematicSeriesRecord[] }) {
  if (seriesList.length === 0) {
    return (
      <EmptyState
        icon={<Layers className="h-8 w-8 text-violet-500" />}
        title="Nenhuma série gerada ainda"
        description="As séries temáticas geradas pela equipe aparecem aqui assim que forem publicadas na /central."
        action={
          <Button asChild variant="outline" className="min-h-[44px] rounded-full text-xs font-bold">
            <Link to="/comunidade/series">Ver página de Séries</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {seriesList.slice(0, 6).map((series) => {
        const gradient = SERIES_GRADIENTS[series.gradient ?? 2] ?? SERIES_GRADIENTS[2]
        const imageUrl = getSeriesImageUrl(series)
        const articlesCount = Array.isArray(series.articles) ? series.articles.length : 0
        return (
          <Link
            key={series.id}
            to="/comunidade/series"
            className="group block overflow-hidden rounded-2xl border transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            <div
              className="flex aspect-[16/9] w-full flex-col justify-between p-4 text-white"
              style={
                imageUrl
                  ? {
                      backgroundImage: `linear-gradient(rgba(0,0,0,0.35), rgba(0,0,0,0.55)), url(${imageUrl})`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    }
                  : { backgroundImage: gradient.style }
              }
            >
              {series.badge && (
                <span className="w-fit max-w-full truncate rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide backdrop-blur-xs">
                  {series.badge}
                </span>
              )}
              <h3 className="line-clamp-2 text-sm font-black leading-snug sm:text-base">
                {series.title}
              </h3>
            </div>
            <div className="space-y-1.5 p-3.5">
              <p className="line-clamp-2 text-xs text-muted-foreground">{series.subtitle}</p>
              <p className="text-[11px] font-bold text-violet-600 dark:text-violet-300">
                {articlesCount} {articlesCount === 1 ? 'artigo' : 'artigos'} na coleção
              </p>
            </div>
          </Link>
        )
      })}
    </div>
  )
}

function CentralPostsList({
  posts,
  canEdit,
  isStaff,
}: {
  posts: CentralPostItem[]
  canEdit: boolean
  isStaff: boolean
}) {
  if (posts.length === 0) {
    return (
      <EmptyState
        icon={<Newspaper className="h-8 w-8 text-violet-500" />}
        title="Nenhum post publicado na Central"
        description="Os posts criados na /central aparecem aqui automaticamente quando são publicados."
        action={
          isStaff ? (
            <Button
              asChild
              variant="outline"
              className="min-h-[44px] rounded-full text-xs font-bold"
            >
              <Link to="/comunidade/central/posts">Abrir Central de Posts</Link>
            </Button>
          ) : undefined
        }
      />
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <article key={post.id} className="flex flex-col overflow-hidden rounded-2xl border">
          <div className="flex aspect-[16/9] w-full items-end bg-gradient-to-br from-violet-500/15 to-pink-500/10 p-3">
            <span className="rounded-full bg-violet-600/90 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-white">
              {formatDateBR(post.published_at || post.created) || 'Central'}
            </span>
          </div>
          <div className="flex flex-1 flex-col gap-1.5 p-3.5">
            <h3 className="line-clamp-2 text-sm font-black leading-snug">{post.title}</h3>
            <p className="line-clamp-2 text-xs text-muted-foreground">
              {post.preview_text || post.subtitle || 'Post da Central de Conteúdo.'}
            </p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <Button
                asChild
                size="sm"
                className="min-h-[44px] rounded-full px-4 text-xs font-bold"
              >
                <Link to={`/comunidade/central/posts/${post.id}/visualizar`}>Ler post</Link>
              </Button>
              {canEdit && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="min-h-[44px] rounded-full px-4 text-xs font-bold"
                >
                  <Link to={`/comunidade/central/posts/${post.id}/editor`}>Editar avançado</Link>
                </Button>
              )}
            </div>
            <CentralPostComments postId={post.id} />
          </div>
        </article>
      ))}
    </div>
  )
}

function BroadcastsList({ broadcasts }: { broadcasts: BroadcastItem[] }) {
  if (broadcasts.length === 0) {
    return (
      <EmptyState
        icon={<Mail className="h-8 w-8 text-violet-500" />}
        title="Nenhum e-mail criado na Central"
        description="Os e-mails produzidos na /central (envios e newsletters) aparecem aqui quando forem registrados."
        action={undefined}
      />
    )
  }

  return (
    <ul className="divide-y rounded-2xl border">
      {broadcasts.map((b) => (
        <li
          key={b.id}
          className="flex flex-col gap-1 p-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-300">
              <Mail className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{b.title || 'E-mail sem título'}</p>
              <p className="text-[11px] text-muted-foreground">
                {formatDateBR(b.created) || '—'}
                {typeof b.recipients_count === 'number' && b.recipients_count > 0
                  ? ` · ${b.recipients_count} destinatários`
                  : ''}
              </p>
            </div>
          </div>
          {b.status && (
            <span className="w-fit rounded-full bg-muted px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-muted-foreground">
              {b.status}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}

export default FeedCentralSection
