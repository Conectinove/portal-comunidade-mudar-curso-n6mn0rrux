import { Link } from 'react-router-dom'
import type { PostRecord } from '@/types/community'

export interface RedditRecentPostsSidebarProps {
  posts: PostRecord[]
  onClear?: () => void
}

function relativeTime(value: string) {
  const diff = Math.max(0, Date.now() - new Date(value).getTime())
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'agora'
  if (minutes < 60) return `há ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `há ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return `há ${days} dias`
  const months = Math.floor(days / 30)
  return `há ${months} ${months === 1 ? 'mês' : 'meses'}`
}

export function RedditRecentPostsSidebar({ posts, onClear }: RedditRecentPostsSidebarProps) {
  if (!posts || posts.length === 0) return null

  return (
    <div className="rounded-3xl border border-violet-100 bg-card p-4 shadow-xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
      <div className="flex items-center justify-between border-b border-violet-100/70 pb-2.5 dark:border-white/5">
        <h4 className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
          POSTS RECENTES
        </h4>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-bold text-[#7C3AED] dark:text-[#F472B6] hover:underline"
          >
            Limpar
          </button>
        )}
      </div>

      <div className="mt-3 divide-y divide-violet-100/60 dark:divide-white/5">
        {posts.slice(0, 6).map((post) => {
          const displayTitle =
            post.title ||
            (post.content.length > 55 ? post.content.slice(0, 52) + '...' : post.content)
          const author = post.expand?.author
          const authorHandle = author?.name
            ? `u/${author.name.toLowerCase().replace(/\s+/g, '_')}`
            : null
          const communityName = post.expand?.community?.display_name || 'r/mudarcurso'
          const upvotes = post.likes_count || 0
          const commentsCount = post.comments_count || 0

          return (
            <div key={post.id} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-[#7C3AED] to-[#F472B6] text-white text-[8px] font-black">
                  {post.expand?.community?.icon || 'MC'}
                </span>
                <span className="font-bold text-foreground truncate max-w-[110px]">
                  {communityName}
                </span>
                {authorHandle && (
                  <>
                    <span className="text-muted-foreground text-[10px]">•</span>
                    <span className="text-muted-foreground text-[10px] truncate max-w-[90px]">
                      {authorHandle}
                    </span>
                  </>
                )}
                <span className="text-muted-foreground text-[10px]">•</span>
                <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                  {relativeTime(post.created)}
                </span>
              </div>

              <Link
                to={`/comunidade/feed?post=${post.id}`}
                onClick={() => {
                  const el = document.getElementById(`post-${post.id}`)
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
                className="mt-1 block text-xs font-bold text-foreground hover:text-[#7C3AED] dark:hover:text-[#F472B6] transition line-clamp-2 leading-snug"
              >
                {displayTitle}
              </Link>

              <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground font-semibold">
                <span>
                  {upvotes} {upvotes === 1 ? 'upvote' : 'upvotes'}
                </span>
                <span>•</span>
                <span>
                  {commentsCount} {commentsCount === 1 ? 'comentário' : 'comentários'}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
