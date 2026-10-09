import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Edit3, Flame, GraduationCap, Trophy, Zap } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { RoleBadge } from '@/components/common/RoleBadge'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { listUserEnrollments } from '@/services/community'
import type { EnrollmentRecord, UserRecord } from '@/types/community'
import { cn } from '@/lib/utils'

export interface StudentProfileHeaderProps {
  /**
   * Permite passar o usuário autenticado explicitamente (ou usa o useAuth()).
   */
  user?: UserRecord | null
  /**
   * Posição no ranking pré-calculada ou obtida de fora. Se omitida, o componente calcula internamente.
   */
  rankingPosition?: number
  /**
   * Lista de matrículas pré-carregada ou status explícito de matrícula ativa.
   */
  activeEnrollment?: EnrollmentRecord | null
  /**
   * Classes extras para o container
   */
  className?: string
  /**
   * Caminho de retorno para o login quando em modo visitante (default: location.pathname ou /comunidade/feed)
   */
  redirectPath?: string
}

import { useLocation } from 'react-router-dom'

export function StudentProfileHeader({
  user: userProp,
  rankingPosition: rankingProp,
  activeEnrollment: activeEnrollmentProp,
  className,
  redirectPath,
}: StudentProfileHeaderProps) {
  const { user: authUser } = useAuth()
  const location = useLocation()
  const user = userProp ?? authUser
  const returnUrl = redirectPath || location.pathname || '/comunidade/feed'

  // Ranking interno caso não seja passado via props
  const [allUsersRank, setAllUsersRank] = useState<Array<{ id: string; xp_total?: number }>>([])
  const [internalEnrollments, setInternalEnrollments] = useState<EnrollmentRecord[]>([])

  useEffect(() => {
    // Se o ranking não foi fornecido por prop, busca a ordenação no PocketBase
    if (rankingProp === undefined && user?.id) {
      let isMounted = true
      pb.collection('users')
        .getFullList<{ id: string; xp_total?: number }>({
          sort: '-xp_total',
          fields: 'id,xp_total',
        })
        .then((items) => {
          if (isMounted) setAllUsersRank(items)
        })
        .catch(() => {})

      return () => {
        isMounted = false
      }
    }
  }, [rankingProp, user?.id])

  useEffect(() => {
    // Se a matrícula ativa não foi fornecida por prop, consulta do backend
    if (activeEnrollmentProp === undefined && user?.id) {
      let isMounted = true
      listUserEnrollments(user.id)
        .then((items) => {
          if (isMounted) setInternalEnrollments(items)
        })
        .catch(() => {})

      return () => {
        isMounted = false
      }
    }
  }, [activeEnrollmentProp, user?.id])

  const calculatedRank = useMemo(() => {
    if (rankingProp !== undefined) return rankingProp
    if (!user || allUsersRank.length === 0) return 1
    const idx = allUsersRank.findIndex((u) => u.id === user.id)
    return idx >= 0 ? idx + 1 : 1
  }, [rankingProp, user, allUsersRank])

  const resolvedEnrollment = useMemo(() => {
    if (activeEnrollmentProp !== undefined) return activeEnrollmentProp
    if (internalEnrollments.length > 0) {
      return internalEnrollments.find((e) => e.payment_status === 'paga') || internalEnrollments[0]
    }
    return null
  }, [activeEnrollmentProp, internalEnrollments])

  const isSerpro = Boolean(resolvedEnrollment)

  // Se não houver usuário autenticado, renderizar variante convidativa para visitante
  if (!user) {
    return (
      <section
        aria-label="Boas-vindas à Comunidade MudarCurso"
        className={cn(
          'relative overflow-hidden rounded-3xl border border-pink-200/80 bg-gradient-to-br from-violet-600/10 via-pink-500/10 to-amber-400/5 p-5 shadow-sm transition-all dark:border-pink-900/40 dark:from-violet-950/40 dark:via-pink-950/20 dark:to-background sm:p-6',
          className,
        )}
      >
        <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-gradient-to-br from-pink-500/20 via-violet-500/15 to-transparent blur-3xl" />
        <div className="pointer-events-none absolute -left-12 -bottom-12 h-44 w-44 rounded-full bg-gradient-to-tr from-violet-600/20 via-pink-500/15 to-transparent blur-3xl" />

        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="relative shrink-0">
              <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-md ring-4 ring-pink-500/20">
                <GraduationCap className="h-8 w-8 sm:h-10 sm:w-10" />
              </div>
              <span
                className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-amber-400 text-[11px] font-black text-amber-950 shadow"
                title="Acesso Visitante"
              >
                ★
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-black tracking-tight text-foreground sm:text-2xl">
                  Bem-vindo à comunidade MudarCurso 🎓
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600/15 to-pink-600/15 px-2.5 py-0.5 text-[11px] font-black text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 border border-pink-200/50 dark:border-pink-800/40">
                  Modo Visitante
                </span>
              </div>

              <p className="text-xs text-muted-foreground sm:text-sm">
                Acompanhe as publicações em tempo real. Crie sua conta grátis para curtir, comentar
                e compartilhar seus estudos!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0 pt-2 sm:pt-0">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-10 rounded-2xl border-violet-200 dark:border-violet-800 px-4 font-bold text-xs"
            >
              <Link to="/login?mode=login" state={{ from: returnUrl }}>
                Entrar
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="h-10 rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-black text-xs px-4 shadow-sm"
            >
              <Link to="/login?mode=signup" state={{ from: returnUrl }}>
                Criar conta grátis
              </Link>
            </Button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      aria-label="Perfil do Aluno"
      className={cn(
        'relative overflow-hidden rounded-3xl border border-violet-200/70 bg-gradient-to-br from-white via-white to-violet-50/50 p-5 shadow-sm transition-all dark:border-violet-900/50 dark:from-card dark:via-card dark:to-violet-950/20 sm:p-6',
        className,
      )}
    >
      {/* Detalhes de luz gradiente roxo->rosa */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-gradient-to-br from-fuchsia-500/15 via-violet-500/10 to-transparent blur-3xl" />
      <div className="pointer-events-none absolute -left-12 -bottom-12 h-44 w-44 rounded-full bg-gradient-to-tr from-violet-500/15 via-purple-500/10 to-transparent blur-3xl" />

      <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        {/* Foto + Nome + Cargo / Matrícula */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="relative shrink-0">
            <div className="rounded-full ring-4 ring-violet-500/20 shadow-md dark:ring-violet-400/30">
              <MemberAvatar user={user} size="xl" className="h-16 w-16 sm:h-20 sm:w-20" />
            </div>
            <span
              className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-[11px] font-black text-white shadow"
              title={`Nível ${user?.level || 1}`}
            >
              ★
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-black tracking-tight text-foreground sm:text-2xl">
                {user?.name || 'Aluno Conectinove'}
              </h1>
              <RoleBadge user={user} size="sm" showIcon={true} />
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-violet-600/10 to-fuchsia-600/10 px-2.5 py-0.5 text-[11px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border border-violet-200/50 dark:border-violet-800/40">
                <GraduationCap className="h-3 w-3" /> Nível {user?.level || 1}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold text-violet-600 dark:text-violet-400">
                {isSerpro ? 'Aluno SERPRÓ Conectinove' : 'Estudante Conectinove'}
              </span>
              <span>•</span>
              <span className="truncate">{user?.email || 'aluno@mudarcurso.com.br'}</span>
            </div>

            {user?.bio && (
              <p className="hidden text-xs text-muted-foreground/90 sm:block sm:line-clamp-1 max-w-xl">
                {user.bio}
              </p>
            )}
          </div>
        </div>

        {/* Cards de Métricas em destaque: XP, Ofensiva (Streak) e Ranking */}
        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-violet-100 dark:border-violet-900/40 md:border-t-0 md:pt-0 md:flex-nowrap">
          {/* XP Total */}
          <div className="flex flex-1 md:flex-initial items-center gap-2.5 rounded-2xl border border-violet-100 bg-white/95 px-3.5 py-2.5 shadow-xs dark:border-violet-900/50 dark:bg-card/90">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/70 dark:text-violet-300">
              <Zap className="h-4 w-4 fill-current" />
            </div>
            <div className="text-left">
              <strong className="block text-xs font-black leading-none text-foreground sm:text-sm">
                {(user?.xp_total || 0).toLocaleString('pt-BR')} XP
              </strong>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Total</span>
            </div>
          </div>

          {/* Ofensiva (Streak) */}
          <div className="flex flex-1 md:flex-initial items-center gap-2.5 rounded-2xl border border-amber-100 bg-white/95 px-3.5 py-2.5 shadow-xs dark:border-amber-900/40 dark:bg-card/90">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300">
              <Flame className="h-4 w-4 fill-current" />
            </div>
            <div className="text-left">
              <strong className="block text-xs font-black leading-none text-foreground sm:text-sm">
                {user?.streak || 0} dias
              </strong>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Ofensiva
              </span>
            </div>
          </div>

          {/* Posição no Ranking */}
          <Link
            to="/comunidade/ranking"
            className="flex flex-1 md:flex-initial items-center gap-2.5 rounded-2xl border border-fuchsia-100 bg-white/95 px-3.5 py-2.5 shadow-xs transition hover:border-fuchsia-300 hover:shadow-xs dark:border-fuchsia-900/40 dark:bg-card/90"
            title="Ver classificação geral no Ranking"
          >
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-950/70 dark:text-fuchsia-300">
              <Trophy className="h-4 w-4" />
            </div>
            <div className="text-left">
              <strong className="block text-xs font-black leading-none text-foreground sm:text-sm">
                #{calculatedRank}
              </strong>
              <span className="text-[10px] font-bold text-muted-foreground uppercase">Ranking</span>
            </div>
          </Link>

          {/* Botão de Perfil */}
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-10 rounded-2xl border-violet-200 px-3 hover:bg-violet-50 hover:text-violet-600 dark:border-violet-800 dark:hover:bg-violet-950/40 shrink-0"
          >
            <Link to="/comunidade/minha-conta?secao=perfil" title="Configurar meu perfil">
              <Edit3 className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline text-xs font-bold">Perfil</span>
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
export default StudentProfileHeader
