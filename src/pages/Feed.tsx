import { useEffect, useRef, useState } from 'react'
import { LoaderCircle, MessageSquareText } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { EmptyState, PageHeader } from '@/components/community/CommunityUI'
import { PostCard, PostComposer } from '@/components/community/Posts'
import { useRealtime } from '@/hooks/use-realtime'
import { listPosts } from '@/services/community'
import type { PostRecord } from '@/types/community'

export default function Feed() {
  const [searchParams] = useSearchParams()
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [newIds, setNewIds] = useState<Set<string>>(new Set())
  const sentinel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listPosts(1)
      .then((result) => {
        setPosts(result.items)
        setPage(1)
        setTotalPages(result.totalPages)
      })
      .catch(() => toast.error('Não foi possível carregar o feed.'))
      .finally(() => setLoading(false))
  }, [])

  useRealtime<PostRecord>('posts', (event) => {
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
  })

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

  const updatePost = (post: PostRecord) =>
    setPosts((current) => current.map((item) => (item.id === post.id ? post : item)))

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow="CONVERSAS DA COMUNIDADE"
        title="Feed"
        description="Compartilhe sua jornada, troque experiências e celebre pequenas vitórias com quem entende esse momento."
      />
      <PostComposer
        autofocus={searchParams.get('criar') === '1'}
        onCreated={(post) => {
          setPosts((items) => [post, ...items])
          setNewIds((ids) => new Set(ids).add(post.id))
        }}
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
            <PostCard key={post.id} post={post} onChange={updatePost} isNew={newIds.has(post.id)} />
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
    </div>
  )
}
