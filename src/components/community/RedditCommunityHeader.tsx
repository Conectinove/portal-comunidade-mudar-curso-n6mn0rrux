import { Bell, CheckCircle2, Lock, MoreHorizontal, Plus, Shield, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandLogo, BRAND_ASSETS } from '@/components/common/BrandLogo'

export interface RedditCommunityHeaderProps {
  isAdmin: boolean
  onOpenCreatePost: () => void
  onOpenModerationQueue: () => void
  onToggleJoin?: () => void
  isJoined?: boolean
  pendingCount?: number
  isGuest?: boolean
  onActionAttempt?: (
    actionText: string,
    feature?: 'curtir' | 'comentar' | 'publicar' | 'comunidade' | 'geral',
  ) => void
  onOpenCreateCommunity?: () => void
}

export function RedditCommunityHeader({
  isAdmin,
  onOpenCreatePost,
  onOpenModerationQueue,
  onToggleJoin,
  isJoined = false,
  pendingCount = 0,
  isGuest = false,
  onActionAttempt,
  onOpenCreateCommunity,
}: RedditCommunityHeaderProps) {
  return (
    <div className="overflow-hidden rounded-3xl border border-violet-100 bg-card shadow-xs dark:border-[#2e285d] dark:bg-[#1E1B4B]">
      {/* Banner decorativo com padrão estilo Reddit */}
      <div className="relative h-28 sm:h-36 w-full bg-gradient-to-r from-[#1E1B4B] via-[#7C3AED]/40 to-[#F472B6]/30 overflow-hidden">
        {/* Padrão geométrico de balões/nuvens ilustrativo */}
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: `radial-gradient(circle at 20% 30%, #F472B6 0, transparent 40%), radial-gradient(circle at 80% 70%, #7C3AED 0, transparent 50%)`,
          }}
        />
        <div className="absolute inset-0 flex items-center justify-around opacity-10">
          <div className="h-16 w-32 rounded-3xl bg-white" />
          <div className="h-20 w-44 rounded-3xl bg-white hidden sm:block" />
          <div className="h-14 w-36 rounded-3xl bg-white" />
          <div className="h-18 w-40 rounded-3xl bg-white hidden md:block" />
        </div>
      </div>

      {/* Conteúdo do Cabeçalho abaixo do Banner */}
      <div className="px-4 pb-4 sm:px-6 sm:pb-5">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-10 sm:-mt-12">
          {/* Avatar da comunidade + Nome */}
          <div className="flex items-end gap-3.5">
            <div className="relative">
              <div className="flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-2xl border-4 border-card bg-card p-0.5 shadow-xl overflow-hidden">
                <img
                  src={BRAND_ASSETS.officialLogo}
                  alt="r/mudarcurso"
                  className="h-full w-full object-contain rounded-xl"
                />
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] text-white ring-2 ring-card shadow-xs">
                ✓
              </span>
            </div>

            <div className="pb-1">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
                  r/mudarcurso
                </h1>
                <span className="text-sm select-none" title="Comunidade Verificada">
                  ✨
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-semibold">
                Comunidade Oficial de Alunos & Mestres · Metodologia Planner 360
              </p>
            </div>
          </div>

          {/* Botões de Ação estilo Reddit */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Botão Unir-se / Entrar */}
            {isGuest ? (
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  if (onActionAttempt) {
                    onActionAttempt('entrar como membro no r/mudarcurso', 'comunidade')
                  }
                }}
                className="rounded-full bg-gradient-to-r from-[#7C3AED] to-[#F472B6] hover:opacity-95 text-white px-5 text-xs font-black shadow-xs"
              >
                Unir-se grátis
              </Button>
            ) : (
              <Button
                type="button"
                variant={isJoined ? 'outline' : 'default'}
                onClick={onToggleJoin}
                className={`rounded-full px-5 text-xs font-black shadow-xs transition ${
                  isJoined
                    ? 'border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5'
                    : 'bg-black text-white hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90'
                }`}
              >
                {isJoined ? 'Membro' : 'Unir-se'}
              </Button>
            )}

            {/* Botão Criar Comunidade */}
            {onOpenCreateCommunity && (
              <Button
                type="button"
                variant="outline"
                onClick={onOpenCreateCommunity}
                className="rounded-full border-violet-200 text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white dark:hover:bg-white/5 text-xs font-black px-3.5 gap-1.5 shadow-2xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Criar comunidade
              </Button>
            )}

            {/* Apenas Admin Master: Botão Postar */}
            {isAdmin && (
              <Button
                type="button"
                onClick={onOpenCreatePost}
                className="rounded-full bg-gradient-to-r from-[#7C3AED] to-[#F472B6] hover:opacity-95 text-white text-xs font-black px-4 shadow-md gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Postar
              </Button>
            )}

            {/* Apenas Admin Master: Botão Moderação */}
            {isAdmin && (
              <Button
                type="button"
                onClick={onOpenModerationQueue}
                className="relative rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-black px-4 shadow-md gap-1.5"
              >
                <Shield className="h-4 w-4" />
                Moderação
                {pendingCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-black text-black">
                    {pendingCount}
                  </span>
                )}
              </Button>
            )}

            {/* Botão de Notificações / Sino */}
            <button
              type="button"
              onClick={() => {
                if (isGuest && onActionAttempt) {
                  onActionAttempt('receber notificações do r/mudarcurso', 'geral')
                }
              }}
              aria-label="Notificações da comunidade"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-violet-100 bg-white/70 text-muted-foreground transition hover:text-foreground dark:border-white/10 dark:bg-white/5"
            >
              <Bell className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
