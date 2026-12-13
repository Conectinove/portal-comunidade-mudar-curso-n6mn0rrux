import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LoaderCircle, Plus, Sparkles, TrendingUp, Users, X } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { RedditCreatePostModal } from '@/components/community/RedditCreatePostModal'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { MdsHero } from '@/components/design/MdsHero'
import { OiFeedSearch } from '@/components/feed/OiFeedSearch'
import {
  CARD_BASE,
  SECTION_TITLE,
  SECTION_SUB,
  MDS_CARD_TITLE,
  MDS_BTN_PRIMARY,
} from '@/lib/designTokens'
import { useAuth } from '@/contexts/AuthContext'
import { usePageMeta } from '@/hooks/usePageMeta'
import { getUserPermissions } from '@/lib/roles'
import { createPost, listPosts, listCommunities } from '@/services/community'
import type { CommunityRecord, PostRecord } from '@/types/community'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 8
const INITIAL_COUNT = 10

type FeedTab = 'para-voce' | 'seguindo' | 'comunidades'

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

function extractHashtags(posts: PostRecord[]): string[] {
  const counts = new Map<string, number>()
  for (const post of posts) {
    const text = `${post.title || ''} ${post.content || ''}`
    const matches = text.matchAll(/#([\p{L}\p{N}_]{2,30})/gu)
    for (const m of matches) {
      const tag = m[1].toLowerCase()
      counts.set(tag, (counts.get(tag) || 0) + 1)
    }
    // Tags/keywords dos posts também viram chips (mesma semântica do /comunidade/feed)
    const raw = post.keywords
    if (raw) {
      for (const part of raw.split(',')) {
        const kw = part.trim()
        if (kw.length >= 2 && kw.length <= 24) {
          const key = kw.toLowerCase()
          counts.set(key, (counts.get(key) || 0) + 1)
        }
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([tag]) => tag)
}

const DEFAULT_CHIPS = ['estudos', 'concursos', 'redação', 'carreira', 'motivação']

function engagementScore(post: PostRecord): number {
  return (
    (post.likes_count || 0) * 3 +
    (post.comments_count || 0) * 2 +
    (post.shares_count || 0) * 2 +
    (post.views_count || 0) * 0.1
  )
}

/** Post recente vale mais: decai ~metade a cada 33h. */
function recencyBoost(post: PostRecord): number {
  const hours = (Date.now() - new Date(post.created).getTime()) / 3_600_000
  return Math.exp(-hours / 48)
}

function postMatchesChip(post: PostRecord, chip: string): boolean {
  const needle = chip.toLowerCase()
  return (
    (post.keywords || '').toLowerCase().includes(needle) ||
    (post.content || '').toLowerCase().includes(`#${needle}`) ||
    (post.title || '').toLowerCase().includes(`#${needle}`)
  )
}

/* ------------------------------------------------------------------ */
/* Página /oi                                                          */
/* ------------------------------------------------------------------ */

export default function Oi() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const perms = getUserPermissions(user)
  const canPost = perms.canCreateContent

  usePageMeta({
    title: 'Oi — Comunidade MudarCurso',
    description: 'O que está acontecendo na Comunidade MudarCurso agora.',
    canonicalUrl: '/oi',
    keywords: 'feed, comunidade, mudarcurso',
  })

  const [tab, setTab] = useState<FeedTab>('para-voce')
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [communities, setCommunities] = useState<CommunityRecord[]>([])
  const [activeChip, setActiveChip] = useState<string | null>(null)
  const [composerOpen, setComposerOpen] = useState(false)

  /* --------------------------- Carga ------------------------------ */

  const load = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      const result = await listPosts(1, 50)
      setPosts(result.items)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    let active = true
    listCommunities()
      .then((items) => {
        if (active) setCommunities(items)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  /* --------------------- Derivados / memos ------------------------ */

  const trendingChips = useMemo(() => {
    const set = new Set(extractHashtags(posts))
    for (const d of DEFAULT_CHIPS) if (set.size < 8) set.add(d)
    return Array.from(set).slice(0, 12)
  }, [posts])

  const popularPosts = useMemo(
    () =>
      [...posts]
        .filter((p) => !p.hidden)
        .sort((a, b) => engagementScore(b) - engagementScore(a))
        .slice(0, 4),
    [posts],
  )

  // Sem backing de follow neste projeto: "Seguindo" degrada elegantemente
  // para os posts do próprio usuário + sugestões de membros.
  const followingIds = useMemo(() => new Set(user ? [user.id] : []), [user])

  const filteredPosts = useMemo(() => {
    let list = posts.filter((p) => !p.hidden)
    if (tab === 'seguindo') {
      list = list.filter((p) => followingIds.has(p.author))
    }
    if (activeChip) {
      list = list.filter((p) => postMatchesChip(p, activeChip))
    }
    if (tab === 'para-voce' && !activeChip) {
      return list.sort(
        (a, b) => engagementScore(b) * recencyBoost(b) - engagementScore(a) * recencyBoost(a),
      )
    }
    return list.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())
  }, [posts, tab, followingIds, activeChip])

  const visiblePosts = filteredPosts.slice(0, visibleCount)
  const remaining = Math.max(0, filteredPosts.length - visibleCount)

  const suggestedAuthors = useMemo(() => {
    const map = new Map<string, NonNullable<PostRecord['expand']['author']>>()
    for (const p of posts) {
      if (p.author === user?.id) continue
      const author = p.expand?.author
      if (author && !map.has(p.author)) map.set(p.author, author)
    }
    return Array.from(map.values()).slice(0, 5)
  }, [posts, user])

  /* --------------------------- Ações ------------------------------ */

  // Sem login, o compositor dispara o fluxo de auth do portal: /login com
  // ?redirect=/oi, para voltar ao feed após entrar (equivalente ao openAuth
  // do Ctlabs, usando o mecanismo nativo deste portal).
  const openComposer = useCallback(() => {
    if (!user) {
      toast.info('Faça login para publicar no feed.')
      navigate('/login?mode=login&redirect=%2Foi')
      return
    }
    setComposerOpen(true)
  }, [user, navigate])

  const handleCreated = useCallback((created: PostRecord) => {
    setPosts((prev) => [created, ...prev])
    setVisibleCount((c) => c + 1)
    setActiveChip(null)
    setTab('para-voce')
  }, [])

  const resetPaging = () => setVisibleCount(INITIAL_COUNT)

  /* --------------------------- Render ----------------------------- */

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-6">
        <SkeletonCardRows rows={5} />
      </div>
    )
  }

  const tabs: Array<{ key: FeedTab; label: string }> = [
    { key: 'para-voce', label: 'Para Você' },
    { key: 'seguindo', label: 'Seguindo' },
    { key: 'comunidades', label: 'Comunidades' },
  ]

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-44 pt-4 sm:pb-16">
      {/* ---------- Hero MDS 1.1 (peso 900, gradiente radial) ---------- */}
      <MdsHero
        className="mb-5"
        eyebrow="Comunidade MudarCurso"
        title={user?.name ? `Oi, ${user.name.split(' ')[0]}!` : 'Oi! 👋'}
        subtitle="O que está acontecendo na comunidade agora: publique, siga membros e participe das comunidades."
        actions={
          <button type="button" onClick={openComposer} className={MDS_BTN_PRIMARY}>
            Criar publicação
          </button>
        }
      />
      {/* ---------- Nav sticky de 3 abas com sublinhado animado ---------- */}
      <div className="sticky top-0 z-30 mb-4 -mx-4 border-b border-border/60 bg-background/85 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <nav className="flex" aria-label="Abas do feed">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key)
                resetPaging()
              }}
              aria-current={tab === t.key ? 'page' : undefined}
              className={cn(
                'relative min-h-11 flex-1 px-2 text-sm font-semibold transition-colors',
                'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#6B03ED]',
                tab === t.key
                  ? 'text-foreground'
                  : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              )}
            >
              {t.label}
              {tab === t.key && (
                <span
                  aria-hidden
                  className="absolute inset-x-4 bottom-0 h-[3px] rounded-full bg-[#6B03ED] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200"
                />
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* ---------- Barra de compor ---------- */}
      <button
        onClick={openComposer}
        aria-label="Criar nova publicação"
        className={cn(
          CARD_BASE,
          'mb-4 flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B03ED]',
        )}
      >
        <MemberAvatar user={user} size="sm" />
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          {user ? 'O que está acontecendo?' : 'Faça login para publicar no feed...'}
        </span>
        <span className="shrink-0 rounded-full bg-[#6B03ED] px-4 py-1.5 text-xs font-semibold text-white">
          Publicar
        </span>
      </button>

      {/* ---------- Chips "Em alta" (carrossel horizontal sem scrollbar) ---------- */}
      <section className="mb-5" aria-label="Hashtags em alta">
        <h2 className={cn(SECTION_TITLE, 'mb-2 flex items-center gap-1.5 text-sm')}>
          <TrendingUp className="h-4 w-4 text-[#6B03ED]" aria-hidden /> Em alta
        </h2>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {trendingChips.map((chip) => (
            <button
              key={chip}
              onClick={() => {
                setActiveChip((cur) => (cur === chip ? null : chip))
                resetPaging()
              }}
              aria-pressed={activeChip === chip}
              className={cn(
                'shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B03ED]',
                activeChip === chip
                  ? 'border-transparent bg-[#6B03ED] text-white'
                  : 'border-border/70 bg-muted/40 text-foreground hover:border-[#6B03ED]/50 hover:bg-muted',
              )}
            >
              #{chip}
            </button>
          ))}
        </div>
        {activeChip && (
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <span>
              Filtrando por <span className="font-semibold text-[#6B03ED]">#{activeChip}</span>
            </span>
            <button
              onClick={() => {
                setActiveChip(null)
                resetPaging()
              }}
              className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 transition-colors hover:bg-muted/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B03ED]"
            >
              <X className="h-3 w-3" aria-hidden /> limpar
            </button>
          </div>
        )}
      </section>

      {/* ---------- Populares ---------- */}
      {popularPosts.length > 0 && tab !== 'comunidades' && (
        <section className="mb-5" aria-label="Populares agora">
          <h2 className={cn(SECTION_TITLE, 'mb-2 flex items-center gap-1.5 text-sm')}>
            <Sparkles className="h-4 w-4 text-[#6B03ED]" aria-hidden /> Populares agora
          </h2>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {popularPosts.map((post) => (
              <article key={`pop-${post.id}`} className={cn(CARD_BASE, 'w-64 shrink-0 p-3')}>
                <div className="mb-2 flex items-center gap-2">
                  <Link
                    to={post.expand?.author?.id ? `/membro/${post.expand.author.id}` : '#'}
                    aria-label={`Perfil de ${post.expand?.author?.name || 'membro'}`}
                    className="flex min-w-0 items-center gap-2 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B03ED]"
                  >
                    <MemberAvatar user={post.expand?.author} size="sm" />
                    <span className="min-w-0 truncate text-xs font-medium">
                      {post.expand?.author?.name || 'Membro'}
                    </span>
                  </Link>
                  <span
                    className="ml-auto shrink-0 rounded-full bg-[#6B03ED]/10 px-2 py-0.5 text-[10px] font-semibold text-[#6B03ED] dark:bg-[#6B03ED]/25 dark:text-purple-200"
                    aria-label={`${post.likes_count || 0} curtidas`}
                  >
                    ♥ {post.likes_count || 0}
                  </span>
                </div>
                <p className="line-clamp-3 text-xs text-muted-foreground">
                  {post.title || post.content || ''}
                </p>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Busca (posts + membros, em abas) ---------- */}
      {tab !== 'comunidades' && <OiFeedSearch className="mb-4" />}

      {/* ---------- Conteúdo por aba ---------- */}
      {tab === 'comunidades' ? (
        <div className="space-y-3">
          {communities.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Nenhuma comunidade por aqui"
              desc="As comunidades do portal aparecem nesta aba quando existirem."
            />
          ) : (
            communities.map((c) => (
              <Link
                key={c.id}
                to="/comunidade/explorar"
                className={cn(
                  CARD_BASE,
                  'block p-4 transition-colors hover:bg-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B03ED]',
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#6B03ED]/10 text-lg">
                    {c.icon || '👥'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn(MDS_CARD_TITLE, 'truncate text-foreground')}>
                      {c.display_name || c.name}
                    </p>
                    <p className={cn(SECTION_SUB, 'line-clamp-2')}>{c.description || '—'}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                    {c.members_count ?? 0} membros
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      ) : tab === 'seguindo' && filteredPosts.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={<Sparkles className="h-6 w-6" />}
            title="Sua aba Seguindo está vazia"
            desc="Por enquanto você vê apenas as suas próprias publicações aqui. Explore o feed, interaja com a comunidade e essa aba vai ganhando vida."
            action={
              <Button size="sm" onClick={() => setTab('para-voce')}>
                Explorar Para Você
              </Button>
            }
          />
          {suggestedAuthors.length > 0 && (
            <section aria-label="Sugestões de membros para seguir">
              <h3 className={cn(SECTION_TITLE, 'mb-2 text-sm')}>Membros mais ativos</h3>
              <div className={cn(CARD_BASE, 'divide-y divide-border/60')}>
                {suggestedAuthors.map((author) => (
                  <Link
                    key={author.id}
                    to={`/membro/${author.id}`}
                    className="flex items-center gap-3 p-3 transition-colors hover:bg-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B03ED]"
                  >
                    <MemberAvatar user={author} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{author.name || 'Membro'}</p>
                      {author.bio ? (
                        <p className="truncate text-xs text-muted-foreground">{author.bio}</p>
                      ) : null}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePosts.map((post) => (
            <RedditPostCard
              key={post.id}
              post={post}
              compact
              onChange={(updated) =>
                setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
              }
              onDelete={(id) => setPosts((prev) => prev.filter((p) => p.id !== id))}
              onActionAttempt={() => {
                if (!user || perms.isGuest) {
                  toast.info('Faça login para interagir com o feed.')
                  return false
                }
                return true
              }}
            />
          ))}
          {filteredPosts.length === 0 && (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="Nada por aqui ainda"
              desc={
                activeChip
                  ? `Nenhuma publicação com #${activeChip} ainda.`
                  : 'Seja o primeiro a publicar algo!'
              }
              action={
                <Button size="sm" onClick={openComposer}>
                  Criar publicação
                </Button>
              }
            />
          )}
        </div>
      )}

      {/* ---------- Carregar mais (de 8 em 8) ---------- */}
      {tab !== 'comunidades' && remaining > 0 && (
        <div className="mt-5 flex justify-center">
          <Button variant="outline" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
            Carregar mais posts (restam {remaining})
          </Button>
        </div>
      )}

      {/* ---------- Erro ---------- */}
      {error && (
        <div className="mt-6 flex flex-col items-center gap-3">
          <p className="text-sm text-muted-foreground">Não foi possível carregar o feed.</p>
          <Button onClick={load} disabled={loading}>
            <LoaderCircle className={cn('mr-2 h-4 w-4', loading && 'animate-spin')} aria-hidden />
            Tentar novamente
          </Button>
        </div>
      )}

      {/* ---------- FAB de nova publicação (apenas mobile, acima da MobileNav) ---------- */}
      <Button
        onClick={openComposer}
        size="icon"
        aria-label="Nova publicação"
        className="fixed bottom-20 right-4 z-40 h-14 w-14 rounded-full bg-[#6B03ED] text-white shadow-lg shadow-[#6B03ED]/30 hover:bg-[#5a02c9] sm:hidden motion-reduce:transition-none"
      >
        <Plus className="h-6 w-6" aria-hidden />
      </Button>

      {/* ---------- Modal de criação (reuso do feed da comunidade) ---------- */}
      <RedditCreatePostModal
        open={composerOpen}
        onOpenChange={setComposerOpen}
        onCreated={handleCreated}
      />
    </div>
  )
}
