import React from 'react'
import { Bookmark, BookmarkX, Sparkles, ArrowRight, FolderHeart, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { RedditPostCard } from '@/components/community/RedditPostCard'
import {
  FeedContentTypeFilter,
  FEED_CONTENT_TYPE_OPTIONS,
} from '@/components/feed/FeedContentTypeFilter'
import { getPostContentTypes } from '@/lib/postContentTypes'
import type { PostContentType, PostRecord } from '@/types/community'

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
  contentTypes?: PostContentType[]
  onChangeContentTypes?: (types: PostContentType[]) => void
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
  contentTypes = [],
  onChangeContentTypes,
}: SavedPostsViewProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 rounded-2xl border border-violet-100 bg-violet-50/50 p-3 dark:border-violet-900/40 dark:bg-violet-950/30">
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-violet-600 border-t-transparent dark:border-violet-300 dark:border-t-transparent"
            aria-hidden="true"
          />
          <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
            Carregando suas publicações salvas...
          </span>
        </div>
        <SkeletonCardRows rows={2} />
      </div>
    )
  }

  if (isGuest) {
    return (
      <EmptyState
        className="p-10"
        icon={
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
            <Bookmark className="h-5 w-5" />
          </div>
        }
        title="Salve publicações para ler depois"
        description="Crie uma conta gratuita para favoritar posts do feed, salvar links importantes e acompanhar discussões."
        action={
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
        }
      />
    )
  }

  // Filtro de tipo de conteúdo aplicado no cliente sobre os posts salvos
  const filteredPosts =
    contentTypes.length > 0
      ? posts.filter((p) => {
          const types = getPostContentTypes(p)
          return contentTypes.some((ct) => types.includes(ct))
        })
      : posts

  if (posts.length === 0) {
    return (
      <EmptyState
        className="p-10"
        icon={
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
            <FolderHeart className="h-5 w-5" />
          </div>
        }
        title="Você ainda não salvou nenhum post"
        description='Quando encontrar um conteúdo interessante no Feed, clique no ícone de marcador "Salvar" no card para guardá-lo aqui.'
        action={
          onGoToFeed ? (
            <Button
              type="button"
              variant="outline"
              onClick={onGoToFeed}
              className="rounded-full border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5"
            >
              Explorar o Feed
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          ) : undefined
        }
      />
    )
  }

  if (filteredPosts.length === 0 && contentTypes.length > 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-violet-100 bg-card/80 p-3 shadow-xs shadow-black/[0.03] sm:p-4 dark:border-violet-900/40 dark:bg-violet-950/20">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <Filter className="h-4 w-4" />
            </span>
            <h2 className="text-xs sm:text-sm font-black text-foreground">
              Filtrar por tipo de conteúdo
            </h2>
          </div>
          <FeedContentTypeFilter
            className="mt-2.5"
            selected={contentTypes}
            onToggle={(type) => {
              const next = contentTypes.includes(type)
                ? contentTypes.filter((t) => t !== type)
                : [...contentTypes, type]
              onChangeContentTypes?.(next)
            }}
            onClear={() => onChangeContentTypes?.([])}
          />
        </div>
        <EmptyState
          className="p-10"
          icon={
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
              <FolderHeart className="h-5 w-5" />
            </div>
          }
          title="Nenhum post salvo desse tipo"
          description="Nenhum dos seus posts salvos corresponde aos tipos de conteúdo selecionados. Limpe os filtros para ver tudo que você guardou."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => onChangeContentTypes?.([])}
              className="rounded-full border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5"
            >
              Limpar filtros de tipo
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-violet-100 bg-card/80 p-3 shadow-xs shadow-black/[0.03] sm:p-4 transition-colors duration-200 ease-out dark:border-violet-900/40 dark:bg-violet-950/20 dark:shadow-black/20">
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
        {filteredPosts.map((post) => {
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
