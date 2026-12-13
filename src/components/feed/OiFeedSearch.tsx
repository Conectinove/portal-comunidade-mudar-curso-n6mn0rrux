import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { LoaderCircle, Search, User as UserIcon } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { EmptyState, MemberAvatar } from '@/components/community/CommunityUI'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import { searchPosts, searchUsersPublic } from '@/services/community'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import type { PostRecord, UserRecord } from '@/types/community'

/**
 * Frente 3 — Busca de posts e membros no feed /oi.
 * Abas "Posts" (busca server-side searchPosts, já existente) e "Membros"
 * (consulta pública de usuários via hook public_profile.js).
 */
export function OiFeedSearch() {
  const { user } = useAuth()
  const [term, setTerm] = useState('')
  const [debounced, setDebounced] = useState('')
  const [tab, setTab] = useState<'posts' | 'membros'>('posts')
  const [loading, setLoading] = useState(false)
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [members, setMembers] = useState<UserRecord[]>([])
  const [searched, setSearched] = useState('')
  const [failed, setFailed] = useState(false)
  const reqId = useRef(0)

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(term.trim()), 400)
    return () => window.clearTimeout(t)
  }, [term])

  const runSearch = useCallback(async (q: string) => {
    const current = ++reqId.current
    setLoading(true)
    setFailed(false)
    try {
      const [postsRes, usersRes] = await Promise.all([
        searchPosts(q, 1, 20),
        searchUsersPublic(q, 20),
      ])
      if (current !== reqId.current) return
      setPosts(postsRes.items)
      setMembers(usersRes)
      setSearched(q)
    } catch {
      if (current === reqId.current) setFailed(true)
    } finally {
      if (current === reqId.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounced.length >= 2) {
      void runSearch(debounced)
    } else {
      reqId.current++
      setPosts([])
      setMembers([])
      setSearched('')
      setLoading(false)
      setFailed(false)
    }
  }, [debounced, runSearch])

  const hasQuery = debounced.length >= 2
  const updatePost = useCallback((updated: PostRecord) => {
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
  }, [])

  const tabs = useMemo(
    () => [
      { key: 'posts' as const, label: 'Posts', count: posts.length },
      { key: 'membros' as const, label: 'Membros', count: members.length },
    ],
    [posts.length, members.length],
  )

  return (
    <section
      aria-label="Buscar no feed"
      className="rounded-2xl border border-border bg-card p-4 shadow-sm"
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Buscar posts e membros…"
          aria-label="Buscar posts e membros"
          className="h-11 rounded-full border-border bg-background pl-11"
        />
      </div>

      {hasQuery && (
        <>
          <div role="tablist" aria-label="Resultados da busca" className="mt-3 flex gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  'rounded-full px-4 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B03ED]',
                  tab === t.key
                    ? 'bg-[#6B03ED] text-white'
                    : 'border border-border bg-background text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
                <span className="ml-1.5 text-xs opacity-80">{t.count}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-3" role="tabpanel">
            {loading && <SkeletonCardRows rows={3} />}

            {!loading && failed && (
              <p className="py-4 text-center text-sm text-destructive">
                Não foi possível buscar agora. Tente novamente.
              </p>
            )}

            {!loading && !failed && tab === 'posts' && (
              <>
                {posts.length === 0 ? (
                  <EmptyState
                    icon={<Search className="h-5 w-5" />}
                    title="Nenhum post encontrado"
                    description={`Nada em posts para "${searched}". Tente outros termos.`}
                  />
                ) : (
                  posts.map((post) => (
                    <RedditPostCard key={post.id} post={post} compact onChange={updatePost} />
                  ))
                )}
              </>
            )}

            {!loading && !failed && tab === 'membros' && (
              <>
                {members.length === 0 ? (
                  <EmptyState
                    icon={<UserIcon className="h-5 w-5" />}
                    title="Nenhum membro encontrado"
                    description={`Nada em membros para "${searched}". Tente outro nome.`}
                  />
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {members.map((m) => (
                      <li key={m.id}>
                        <Link
                          to={`/membro/${m.id}`}
                          className="flex items-center gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:border-[#6B03ED]/50 hover:bg-[#6B03ED]/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6B03ED]"
                        >
                          <MemberAvatar user={m} size="md" />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-foreground">
                              {m.name || 'Membro'}
                            </span>
                            {m.bio && (
                              <span className="block truncate text-xs text-muted-foreground">
                                {m.bio}
                              </span>
                            )}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {!loading && !failed && user && searched && (
              <p className="pt-1 text-center text-xs text-muted-foreground">
                Exibindo resultados para “{searched}”.
              </p>
            )}
          </div>
        </>
      )}
    </section>
  )
}

export default OiFeedSearch
