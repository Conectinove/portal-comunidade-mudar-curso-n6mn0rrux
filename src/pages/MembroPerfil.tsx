import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Flame, Heart, MessageCircle, Pencil, Search, UserRound } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { EmptyState, MemberAvatar } from '@/components/community/CommunityUI'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import { MDS_BODY, MDS_CARD_TITLE } from '@/lib/designTokens'
import { cn } from '@/lib/utils'
import { listMemberPosts } from '@/services/community'
import { getPublicStudentProfile } from '@/services/publicProfileService'
import { useAuth } from '@/contexts/AuthContext'
import type { PostRecord, UserRecord } from '@/types/community'

/**
 * Frente 2 — Página pública de perfil de membro (rota /membro/:id, dentro do Layout).
 * Avatar grande + nome + bio (quando existir em users), estatísticas (posts,
 * curtidas recebidas, comentários recebidos) e posts do membro em RedditPostCard.
 */
export function MembroPerfilPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [member, setMember] = useState<UserRecord | null>(null)
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [stats, setStats] = useState({ posts: 0, likes: 0, comments: 0 })
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const isMe = user?.id === id

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setLoading(true)
    setNotFound(false)
    void (async () => {
      try {
        // 1) Perfil público via hook /backend/v1/public-profiles/:id (campos seguros de users)
        let found: UserRecord | null = null
        try {
          const data = await getPublicStudentProfile(id)
          found = {
            ...data.profile,
            xp_total: Number(data.profile.xp_total || 0),
            streak: Number(data.profile.streak || 0),
          } as unknown as UserRecord
        } catch {
          found = null
        }

        // 2) Posts do membro (já enriquecidos com likes_count/comments_count)
        let memberPosts: PostRecord[] = []
        try {
          memberPosts = await listMemberPosts(id)
        } catch {
          memberPosts = []
        }
        if (cancelled) return

        setMember(found)
        setPosts(memberPosts)
        // Stats agregadas client-side a partir dos posts enriquecidos
        setStats({
          posts: memberPosts.length,
          likes: memberPosts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
          comments: memberPosts.reduce((sum, p) => sum + (p.comments_count || 0), 0),
        })
        if (!found) setNotFound(true)
      } catch {
        if (!cancelled) setNotFound(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id])

  const updatePost = useCallback((updated: PostRecord) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
  }, [])

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-8">
        <SkeletonCardRows rows={4} />
        <div className="mt-6">
          <SkeletonCardRows rows={3} />
        </div>
      </div>
    )
  }

  if (notFound || !member) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10">
        <EmptyState
          icon={<UserRound className="h-5 w-5" />}
          title="Membro não encontrado"
          description="Este perfil não existe, foi removido ou está indisponível."
          action={
            <Button asChild variant="outline">
              <Link to="/oi">Voltar ao feed</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const statCards = [
    { icon: Pencil, label: 'Posts', value: stats.posts },
    { icon: Heart, label: 'Curtidas recebidas', value: stats.likes },
    { icon: MessageCircle, label: 'Comentários recebidos', value: stats.comments },
    { icon: Flame, label: 'Seguidores', value: null },
  ]

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6">
      {/* Cabeçalho do perfil */}
      <section
        aria-label="Perfil do membro"
        className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      >
        <div
          aria-hidden="true"
          className="h-24 w-full"
          style={{ background: 'linear-gradient(90deg, #6B03ED 0%, #a855f7 100%)' }}
        />
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end">
          <div className="-mt-10 shrink-0 rounded-full ring-4 ring-card">
            <MemberAvatar user={member} size="xl" className="h-20 w-20" />
          </div>
          <div className="min-w-0 flex-1 pt-2 sm:pt-0">
            <h1
              className={cn(
                MDS_CARD_TITLE,
                'text-2xl font-black tracking-tight truncate text-foreground',
              )}
            >
              {member.name || 'Membro'}
            </h1>
            {member.bio && (
              <p className={cn(MDS_BODY, 'mt-1 text-sm text-muted-foreground sm:text-base')}>
                {member.bio}
              </p>
            )}
          </div>
          {isMe && (
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <Link to="/comunidade/perfil">Editar meu perfil</Link>
            </Button>
          )}
        </div>
      </section>

      {/* Estatísticas */}
      <section
        aria-label="Estatísticas do membro"
        className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        {statCards.map(({ icon: Icon, label, value }) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-card p-3 text-center shadow-sm"
          >
            <Icon className="mx-auto h-4 w-4 text-[#6B03ED]" aria-hidden="true" />
            <p className="mt-1 text-lg font-extrabold text-foreground">
              {value === null ? '—' : value}
            </p>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ))}
      </section>

      {/* Posts do membro */}
      <section aria-label="Publicações do membro" className="mt-6">
        <h2 className={cn(MDS_CARD_TITLE, 'mb-3 text-foreground')}>Publicações</h2>
        {posts.length === 0 ? (
          <EmptyState
            icon={<Pencil className="h-5 w-5" />}
            title="Nenhuma publicação"
            description={
              isMe
                ? 'Você ainda não publicou nada no feed. Compartilhe algo em /oi!'
                : 'Este membro ainda não publicou nada no feed.'
            }
            action={
              isMe ? (
                <Button asChild>
                  <Link to="/oi">Publicar no feed</Link>
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="space-y-3">
            {posts.map((post) => (
              <RedditPostCard key={post.id} post={post} compact onChange={updatePost} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

export default MembroPerfilPage
