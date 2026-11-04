import React from 'react'
import {
  Bell,
  Check,
  MoreHorizontal,
  Plus,
  Shield,
  Sparkles,
  Users,
  Compass,
  Settings2,
  Camera,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BRAND_ASSETS } from '@/components/common/BrandLogo'
import type { CommunityRecord } from '@/types/community'
import { getCommunityAvatarUrl, getCommunityBannerUrl } from '@/services/community'

export interface RedditCommunityHeaderProps {
  isAdmin: boolean
  community?: CommunityRecord | null
  onOpenCreatePost: () => void
  onOpenModerationQueue?: () => void
  onToggleJoin?: () => void
  isJoined?: boolean
  pendingCount?: number
  isGuest?: boolean
  onActionAttempt?: (
    actionText: string,
    feature?: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral',
  ) => void
  onOpenCreateCommunity?: () => void
  onExploreCommunities?: () => void
  onOpenEditCommunity?: () => void
}

export function RedditCommunityHeader({
  isAdmin,
  community,
  onOpenCreatePost,
  onOpenModerationQueue,
  onToggleJoin,
  isJoined = false,
  pendingCount = 0,
  isGuest = false,
  onActionAttempt,
  onOpenCreateCommunity,
  onExploreCommunities,
  onOpenEditCommunity,
}: RedditCommunityHeaderProps) {
  const communityName =
    community?.display_name ||
    community?.name ||
    (community?.slug ? `comunidade/${community.slug}` : 'Comunidade MudarCurso')
  const communityHandle =
    community?.display_name ||
    (community?.slug ? `comunidade/${community.slug}` : 'Comunidade MudarCurso')
  const communityDesc =
    community?.description ||
    'Canal oficial para discutir Metodologia Planner 360, IA, redação e aceleração profissional. Junte-se a nós!'

  const avatarUrl = getCommunityAvatarUrl(community)
  const resolvedBanner = getCommunityBannerUrl(community)

  // Banner teal vibrante estilo captura r/ChatGPT do Reddit ou imagem/gradiente configurado
  const bannerBg = resolvedBanner
    ? resolvedBanner.startsWith('http') || resolvedBanner.startsWith('blob:')
      ? `url(${resolvedBanner}) center/cover no-repeat`
      : resolvedBanner
    : 'linear-gradient(110deg, #14b8a6 0%, #0d9488 40%, #2dd4bf 70%, #0f766e 100%)'

  return (
    <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-xs transition-all">
      {/* Banner estilo Reddit r/ChatGPT (teal com elementos ilustrativos e nuvens) */}
      <div
        className="relative h-32 sm:h-44 w-full overflow-hidden"
        style={{ background: bannerBg }}
      >
        {/* Iluminação suave e padrão de nós/dados */}
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 15% 25%, rgba(255,255,255,0.8) 0, transparent 35%), radial-gradient(circle at 85% 75%, rgba(15,118,110,0.9) 0, transparent 45%)`,
          }}
        />

        {/* Formas abstratas inspiradas na arte central do banner da captura */}
        <div className="absolute inset-0 flex items-center justify-around opacity-15 pointer-events-none">
          <div className="h-20 w-36 rounded-3xl bg-white blur-xs transform -rotate-6" />
          <div className="h-28 w-56 rounded-3xl bg-white blur-xs hidden sm:block transform rotate-3" />
          <div className="h-16 w-40 rounded-3xl bg-white blur-xs" />
        </div>

        {/* Tag sutil de comunidade oficial ou grupo de estudos no canto superior do banner */}
        <div className="absolute top-3 right-4 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/30 backdrop-blur-md text-[11px] font-medium text-white border border-white/10">
          <Sparkles className="w-3 h-3 text-teal-200" />
          <span>{community?.is_official ? 'Comunidade Oficial' : 'Grupo de Estudos'}</span>
        </div>
      </div>

      {/* Conteúdo do Cabeçalho abaixo do Banner */}
      <div className="px-4 pb-4 sm:px-6 sm:pb-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-12 sm:-mt-14">
          {/* Avatar circular estilo Reddit + Nome */}
          <div className="flex items-end gap-3.5">
            <div className="relative shrink-0">
              <div
                className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full border-4 border-card bg-card p-1 shadow-2xl overflow-hidden ring-1 ring-border"
                style={{
                  backgroundColor: community?.theme_color || '#0d9488',
                }}
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={communityName}
                    className="h-full w-full object-cover rounded-full"
                  />
                ) : (
                  <div className="h-full w-full rounded-full flex items-center justify-center bg-teal-600 text-white font-black text-2xl shadow-inner">
                    <img
                      src={BRAND_ASSETS.officialLogo}
                      alt={communityName}
                      className="h-full w-full object-contain p-1 rounded-full"
                    />
                  </div>
                )}

                {/* Atalho rápido para trocar avatar se for admin */}
                {isAdmin && onOpenEditCommunity && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onOpenEditCommunity()
                    }}
                    title="Personalizar avatar e capa da comunidade"
                    className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center rounded-full text-white text-xs font-bold"
                  >
                    <Camera className="w-5 h-5 drop-shadow-md" />
                  </button>
                )}
              </div>
              <span
                className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[11px] text-white ring-2 ring-card shadow-xs"
                title="Verificado"
              >
                ✓
              </span>
            </div>

            <div className="pb-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                  {communityHandle}
                </h1>
                {community?.is_official && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/20"
                    title="Comunidade Oficial MudarCurso"
                  >
                    <Sparkles className="w-3 h-3" />
                    Oficial
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-medium max-w-xl line-clamp-1 sm:line-clamp-2">
                {communityDesc}
              </p>
            </div>
          </div>

          {/* Botões de Ação estilo Reddit (+ Postar, Sino, Membro/Unir-se, ...) */}
          <div className="flex items-center gap-2 flex-wrap sm:shrink-0">
            {/* Botão Postar estilo Reddit */}
            <Button
              type="button"
              onClick={() => {
                if (isGuest && onActionAttempt) {
                  onActionAttempt('criar um post no feed', 'publicar')
                } else {
                  onOpenCreatePost()
                }
              }}
              className="rounded-full bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold px-4 h-9 shadow-xs gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Postar
            </Button>

            {/* Sino de Notificações */}
            <button
              type="button"
              onClick={() => {
                if (isGuest && onActionAttempt) {
                  onActionAttempt('receber notificações da comunidade', 'geral')
                }
              }}
              aria-label="Notificações da comunidade"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-2xs"
            >
              <Bell className="h-4 w-4" />
            </button>

            {/* Botão Membro / Unir-se funcional */}
            {isGuest ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (onActionAttempt) {
                    onActionAttempt('entrar como membro na comunidade', 'comunidade')
                  }
                }}
                className="rounded-full border-border hover:bg-muted text-foreground px-4 h-9 text-xs font-bold shadow-2xs"
              >
                Unir-se
              </Button>
            ) : (
              <Button
                type="button"
                variant={isJoined ? 'outline' : 'default'}
                onClick={onToggleJoin}
                className={`rounded-full px-4 h-9 text-xs font-bold shadow-2xs transition-all ${
                  isJoined
                    ? 'border-border bg-background text-foreground hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30'
                    : 'bg-foreground text-background hover:bg-foreground/90'
                }`}
              >
                {isJoined ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                    Membro
                  </span>
                ) : (
                  'Unir-se'
                )}
              </Button>
            )}

            {/* Apenas Admin / Professor: Botão Personalizar Comunidade (Avatar, Banner, Regras) */}
            {isAdmin && onOpenEditCommunity && (
              <Button
                type="button"
                variant="outline"
                onClick={onOpenEditCommunity}
                className="rounded-full border-teal-500/30 text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/30 text-xs font-bold px-3.5 h-9 gap-1.5 shadow-2xs"
                title="Personalizar avatar, banner e regras da comunidade"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Personalizar
              </Button>
            )}

            {/* Apenas Admin Master: Botão Moderação */}
            {isAdmin && onOpenModerationQueue && (
              <Button
                type="button"
                variant="outline"
                onClick={onOpenModerationQueue}
                className="rounded-full border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-xs font-bold px-3.5 h-9 gap-1.5 shadow-2xs"
              >
                <Shield className="h-3.5 w-3.5" />
                Moderação
                {pendingCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </Button>
            )}

            {/* Explorar mais comunidades */}
            {onExploreCommunities && (
              <Button
                type="button"
                variant="ghost"
                onClick={onExploreCommunities}
                className="rounded-full text-xs font-bold px-3 h-9 text-muted-foreground hover:text-foreground gap-1"
                title="Explorar comunidades"
              >
                <Compass className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Explorar</span>
              </Button>
            )}

            {/* Botão Criar Comunidade */}
            {onOpenCreateCommunity && (
              <Button
                type="button"
                variant="ghost"
                onClick={onOpenCreateCommunity}
                className="rounded-full text-xs font-bold px-2.5 h-9 text-muted-foreground hover:text-foreground"
                title="Criar comunidade"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
