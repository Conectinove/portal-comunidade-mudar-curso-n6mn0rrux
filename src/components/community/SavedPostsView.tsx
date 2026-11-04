import React from 'react'
import { Bookmark, BookmarkX, Sparkles, ArrowRight, LoaderCircle, FolderHeart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import type { PostRecord } from '@/types/community'

export interface SavedPostsViewProps {
  posts: PostRecord[]
  loading: boolean
  onUnsave: (postId: string) => void
  onUpdatePost?: (post: PostRecord) => void
  onDeletePost?: (postId: string) => void
  onEditPost?: (post: PostRecord) => void
  onGoToFeed?: () => void
  isGuest?: boolean
  onActionAttempt?: (
    actionText: string,
    feature?: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral',
  ) => void
  viewMode?: 'card' | 'compact'
  userPostStates?: Record<string, { saved: boolean; hidden: boolean; following: boolean }>
}

export function SavedPostsView({
  posts,
  loading,
  onUnsave,
  onUpdatePost,
  onDeletePost,
  onEditPost,
  onGoToFeed,
  isGuest = false,
  onActionAttempt,
  viewMode = 'card',
  userPostStates = {},
}: SavedPostsViewProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 p-3 rounded-2xl bg-violet-50/50 border border-violet-100 dark:bg-[#1E1B4B]/30 dark:border-violet-900/40">
          <LoaderCircle className="h-4 w-4 animate-spin text-violet-600" />
          <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
            Carregando suas publicações salvas...
          </span>
        </div>
        {[1, 2].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-violet-100 bg-white p-4 dark:border-[#2e285d] dark:bg-[#1E1B4B] animate-pulse space-y-3"
          >
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-full bg-violet-100 dark:bg-white/10" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3 w-32 rounded bg-violet-100 dark:bg-white/10" />
                <div className="h-2.5 w-20 rounded bg-violet-50 dark:bg-white/5" />
              </div>
            </div>
            <div className="h-4 w-3/4 rounded bg-violet-100 dark:bg-white/10" />
          </div>
        ))}
      </div>
    )
  }

  if (isGuest) {
    return (
      <div className="rounded-3xl border border-dashed border-violet-200 bg-violet-50/30 p-10 text-center dark:border-violet-900/40 dark:bg-[#1E1B4B]/30 space-y-3">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
          <Bookmark className="h-7 w-7" />
        </div>
        <h3 className="text-base font-black text-foreground">Salve publicações para ler depois</h3>
        <p className="mx-auto max-w-sm text-xs text-muted-foreground leading-relaxed">
          Crie uma conta gratuita para favoritar posts do feed, salvar links importantes e
          acompanhar discussões.
        </p>
        <Button
          type="button"
          onClick={() => {
            if (onActionAttempt) {
              onActionAttempt('acessar seus posts salvos', 'geral')
            }
          }}
          className="rounded-full bg-gradient-to-r from-violet-600 to-pink-600 px-5 text-xs font-black text-white shadow-md hover:opacity-95 gap-1.5"
        >
          <Sparkles className="h-4 w-4" />
          Criar conta grátis
        </Button>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-violet-200 bg-violet-50/30 p-10 text-center dark:border-violet-900/40 dark:bg-[#1E1B4B]/30 space-y-3">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
          <FolderHeart className="h-7 w-7" />
        </div>
        <h3 className="text-base font-black text-foreground">Você ainda não salvou nenhum post</h3>
        <p className="mx-auto max-w-sm text-xs text-muted-foreground leading-relaxed">
          Quando encontrar um conteúdo interessante no Feed, clique no ícone de marcador
          &quot;Salvar&quot; no card para guardá-lo aqui.
        </p>
        {onGoToFeed && (
          <Button
            type="button"
            variant="outline"
            onClick={onGoToFeed}
            className="rounded-full border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5 text-xs font-black gap-1.5"
          >
            Explorar o Feed
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-violet-100 bg-white/80 p-3 sm:p-4 dark:border-violet-900/40 dark:bg-[#1E1B4B]">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Bookmark className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-xs sm:text-sm font-black text-foreground flex items-center gap-1.5">
              Publicações Salvas
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                {posts.length} {posts.length === 1 ? 'item' : 'itens'}
              </span>
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Seus conteúdos favoritos guardados para estudo e consulta rápida
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3 sm:space-y-4">
        {posts.map((post) => {
          const userState = userPostStates[post.id]
          return (
            <div key={post.id} className="relative group/saved">
              <RedditPostCard
                post={post}
                compact={viewMode === 'compact'}
                isSaved={true}
                isHiddenByUser={userState?.hidden}
                isFollowing={userState?.following}
                onChange={onUpdatePost}
                onDelete={onDeletePost}
                onEdit={onEditPost}
                onSaveToggle={(saved) => {
                  if (!saved) {
                    onUnsave(post.id)
                  }
                }}
              />
              <div className="absolute top-3 right-3 hidden sm:flex items-center gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onUnsave(post.id)}
                  className="h-7 px-2 rounded-full text-[11px] font-bold text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1"
                  title="Remover dos salvos"
                >
                  <BookmarkX className="h-3.5 w-3.5" />
                  <span>Remover dos salvos</span>
                </Button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
