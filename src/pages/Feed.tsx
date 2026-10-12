import { useEffect, useRef, useState } from 'react'
import {
  Flame,
  Heart,
  LoaderCircle,
  MessageCircle,
  MessageSquareText,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState, MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { GuestAuthDialog } from '@/components/community/GuestAuthDialog'
import { PostCard, PostComposer } from '@/components/community/Posts'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/use-realtime'
import { getUserPermissions } from '@/lib/roles'
import { listPosts, listWeeklyHighlights } from '@/services/community'
import type { PostRecord } from '@/types/community'

export default function Feed() {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  const isVisitante = perms.role === 'visitante'

  const [guestAuthOpen, setGuestAuthOpen] = useState(false)
  const [guestActionText, setGuestActionText] = useState('participar do Feed')
  const [searchParams] = useSearchParams()
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [highlights, setHighlights] = useState<PostRecord[]>([])
  const [loadingHighlights, setLoadingHighlights] = useState(true)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [newIds, setNewIds] = useState<Set<string>>(new Set())
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    Promise.all([listPosts(1), listWeeklyHighlights()])
      .then(([result, highlightItems]) => {
        setPosts(result.items)
        setPage(1)
        setTotalPages(result.totalPages)
        setHighlights(highlightItems)
      })
      .catch(() => toast.error('Não foi possível carregar o feed.'))
      .finally(() => {
        setLoading(false)
        setLoadingHighlights(false)
      })
  }, [])

  useRealtime<PostRecord>(
    'posts',
    (event) => {
      if (event.action === 'create') {
        // Feed público só exibe publicado
        if (event.record.status && event.record.status !== 'publicado') return
        setPosts((current) =>
          current.some((item) => item.id === event.record.id)
            ? current
            : [{ ...event.record, liked: false, comments_count: 0 }, ...current],
        )
        setNewIds((current) => new Set(current).add(event.record.id))
        window.setTimeout(
          () =>
            setNewIds((current) => {
              const next = new Set(current)
              next.delete(event.record.id)
              return next
            }),
          1400,
        )
      }
      if (event.action === 'update') {
        setPosts((current) =>
          current.map((item) =>
            item.id === event.record.id
              ? {
                  ...item,
                  ...event.record,
                  expand: item.expand,
                  liked: item.liked,
                  comments_count: item.comments_count,
                }
              : item,
          ),
        )
      }
      if (event.action === 'delete')
        setPosts((current) => current.filter((item) => item.id !== event.record.id))
    },
    // Subscrição em realtime ativa tanto para usuários autenticados quanto para visitantes
    true,
  )

  useEffect(() => {
    const node = sentinel.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loadingMore || page >= totalPages) return
        setLoadingMore(true)
        listPosts(page + 1)
          .then((result) => {
            setPosts((current) => [
              ...current,
              ...result.items.filter((post) => !current.some((item) => item.id === post.id)),
            ])
            setPage(result.page)
            setTotalPages(result.totalPages)
          })
          .catch(() => toast.error('Não foi possível carregar mais publicações.'))
          .finally(() => setLoadingMore(false))
      },
      { rootMargin: '260px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [loadingMore, page, totalPages])

  const updatePost = (post: PostRecord) => {
    setPosts((current) => current.map((item) => (item.id === post.id ? post : item)))
    setHighlights((current) =>
      current.map((item) => (item.id === post.id ? { ...item, ...post } : item)),
    )
  }

  const handleInterceptGuestAction = (actionText: string): boolean => {
    if (isVisitante) {
      setGuestActionText(actionText)
      setGuestAuthOpen(true)
      return true
    }
    return false
  }

  const scrollToPost = (postId: string) => {
    const el = document.getElementById(`post-${postId}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el.classList.add('ring-2', 'ring-pink-500', 'ring-offset-2')
      window.setTimeout(() => {
        el.classList.remove('ring-2', 'ring-pink-500', 'ring-offset-2')
      }, 2500)
    } else {
      toast.info('Rolando até as conversas da comunidade...')
      window.scrollTo({ top: 400, behavior: 'smooth' })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Cabeçalho de Perfil do Aluno */}
      <StudentProfileHeader />

      <PageHeader
        eyebrow="CONVERSAS DA COMUNIDADE"
        title="Feed da Comunidade"
        description="Compartilhe sua jornada, troque experiências e celebre pequenas vitórias com quem entende esse momento."
      />

      {/* Seção Destaques da Semana */}
      {!loadingHighlights && highlights.length > 0 && (
        <Surface className="overflow-hidden border border-pink-200/60 bg-gradient-to-br from-violet-500/10 via-pink-500/5 to-transparent p-4 sm:p-5 dark:border-pink-900/40">
          <div className="flex items-center justify-between gap-2 border-b border-pink-100/80 pb-3 dark:border-pink-950/60">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm">
                <Flame className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-sm font-black tracking-tight text-foreground flex items-center gap-1.5">
                  Destaques da Semana
                  <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-extrabold text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                    <Sparkles className="h-3 w-3" /> Top mais curtidos
                  </span>
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  As publicações mais inspiradoras e engajadas dos últimos 7 dias
                </p>
              </div>
            </div>
            <TrendingUp className="hidden h-5 w-5 text-pink-500 sm:block" />
          </div>

          <div className="mt-3.5 flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:overflow-visible scrollbar-none">
            {highlights.map((item, index) => {
              const author = item.expand?.author
              const excerpt =
                item.content.length > 110 ? `${item.content.slice(0, 107)}...` : item.content
              return (
                <div
                  key={item.id}
                  onClick={() => scrollToPost(item.id)}
                  className="group relative flex min-w-[240px] sm:min-w-0 shrink-0 sm:shrink cursor-pointer flex-col justify-between rounded-2xl border border-violet-100/80 bg-white/80 p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-pink-300 hover:shadow-md dark:border-white/5 dark:bg-white/[.03] dark:hover:border-pink-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <MemberAvatar user={author} size="sm" />
                        <span className="text-xs font-black truncate max-w-[110px]">
                          {author?.name?.split(' ')[0] || 'Membro'}
                        </span>
                      </div>
                      <span className="rounded-full bg-violet-50 px-1.5 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        #{index + 1}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs text-foreground/90 line-clamp-3 leading-relaxed">
                      "{excerpt}"
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-violet-100/60 pt-2 text-[11px] text-muted-foreground dark:border-white/5">
                    <span className="flex items-center gap-1 font-bold text-pink-600 dark:text-pink-400">
                      <Heart className="h-3 w-3 fill-current" /> {item.likes_count || 0}
                    </span>
                    <span className="flex items-center gap-1 font-medium">
                      <MessageCircle className="h-3 w-3" /> {item.comments_count || 0}
                    </span>
                    <span className="text-[10px] text-violet-600 font-bold group-hover:underline dark:text-violet-400">
                      Ver post →
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </Surface>
      )}

      <PostComposer
        autofocus={searchParams.get('criar') === '1'}
        onCreated={(post) => {
          setPosts((items) => [post, ...items])
          setNewIds((ids) => new Set(ids).add(post.id))
        }}
        onActionAttempt={handleInterceptGuestAction}
      />
      {loading ? (
        <div className="grid min-h-40 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText />}
          title="O feed está esperando por você"
          description="Compartilhe a primeira publicação e dê início à conversa."
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onChange={updatePost}
              onDelete={(postId) => {
                setPosts((items) => items.filter((p) => p.id !== postId))
              }}
              onDuplicate={(duplicated) => {
                setPosts((items) => [duplicated, ...items])
                setNewIds((ids) => new Set(ids).add(duplicated.id))
              }}
              isNew={newIds.has(post.id)}
              onActionAttempt={handleInterceptGuestAction}
            />
          ))}
        </div>
      )}
      <div ref={sentinel} className="grid h-12 place-items-center">
        {loadingMore && <LoaderCircle className="h-5 w-5 animate-spin text-violet-500" />}
        {!loadingMore && page >= totalPages && posts.length > 0 && (
          <span className="text-xs font-bold text-muted-foreground">
            Você chegou ao começo da história ✨
          </span>
        )}
      </div>

      {/* Modal de Conversão / Autenticação do Visitante */}
      <GuestAuthDialog
        open={guestAuthOpen}
        onOpenChange={setGuestAuthOpen}
        customTitle="Crie sua conta para participar"
        customDescription={`Para ${guestActionText}, interagir com os outros alunos, publicar relatos e acumular XP nas trilhas, crie sua conta gratuita em poucos segundos na MudarCurso.`}
        actionLabel={guestActionText}
      />
    </div>
  )
}
