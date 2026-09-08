import { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  History,
  Share2,
  Swords,
  Trophy,
  UserMinus,
  Zap,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { MemberAvatar, Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { createPost, removeFriendship } from '@/services/community'
import type { DuelPostData, FriendDuelComparison, FriendDuelHistory } from '@/types/community'

type FriendDuelComparisonCardProps = {
  duel: FriendDuelComparison
  history?: FriendDuelHistory
  onDuelUpdated?: () => void
}

export function FriendDuelComparisonCard({
  duel,
  history,
  onDuelUpdated,
}: FriendDuelComparisonCardProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [removing, setRemoving] = useState(false)
  const [sharingOnFeed, setSharingOnFeed] = useState(false)
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(0) // 0 = semana atual, 1 = 1 semana atrás...

  const handleRemove = async () => {
    if (
      !confirm(
        `Deseja realmente desfazer a amizade com ${duel.friend.name}? O duelo semanal não será mais exibido.`,
      )
    ) {
      return
    }

    setRemoving(true)
    try {
      await removeFriendship(duel.friendshipId)
      toast.success(`Amizade com ${duel.friend.name} desfeita.`)
      onDuelUpdated?.()
    } catch {
      toast.error('Não foi possível remover a amizade.')
    } finally {
      setRemoving(false)
    }
  }

  // Dados da semana selecionada no histórico (se disponível)
  const currentWeekHistory = history?.weeks?.[selectedWeekIndex]
  const isCurrentWeek = selectedWeekIndex === 0

  // Valores de XP para a semana ativa
  const activeUserXp = isCurrentWeek ? duel.userWeeklyXp : (currentWeekHistory?.userXp ?? 0)
  const activeFriendXp = isCurrentWeek ? duel.friendWeeklyXp : (currentWeekHistory?.friendXp ?? 0)

  const activeDifference = activeUserXp - activeFriendXp
  const activeUserWon = activeDifference > 0
  const activeFriendWon = activeDifference < 0
  const activeTied = activeDifference === 0

  const totalWeekXp = activeUserXp + activeFriendXp
  const activeUserPercentage = totalWeekXp > 0 ? Math.round((activeUserXp / totalWeekXp) * 100) : 50
  const activeFriendPercentage = totalWeekXp > 0 ? 100 - activeUserPercentage : 50

  const totalHistoryWeeks = history?.weeks?.length || 1

  const handleShareDuelOnFeed = async () => {
    if (!user) {
      toast.error('Faça login para compartilhar.')
      return
    }
    setSharingOnFeed(true)
    try {
      const diff = Math.abs(activeDifference)
      let headline = `⚔️ Desafiei meu amigo ${duel.friend.name} no Duelo de XP da Comunidade!`
      if (activeTied) {
        headline += ` Estamos empatados com ${activeUserXp} XP cada esta semana! Quem vai levar a melhor? 🔥`
      } else if (activeUserWon) {
        headline += ` Estou na liderança com ${activeUserXp} XP contra ${activeFriendXp} XP (+${diff} XP na frente)! Bora manter o ritmo! 🚀`
      } else {
        headline += ` Ele está na frente com ${activeFriendXp} XP contra meus ${activeUserXp} XP (${diff} XP de diferença), mas a semana não acabou! 💪`
      }

      const duelDataPayload: DuelPostData = {
        duel_friend_id: duel.friend.id,
        duel_friend_name: duel.friend.name,
        duel_friend_avatar: duel.friend.avatar,
        user_name: user.name,
        user_avatar: user.avatar,
        user_weekly_xp: activeUserXp,
        friend_weekly_xp: activeFriendXp,
        xp_difference: diff,
        user_leading: Boolean(activeUserWon),
        is_tied: Boolean(activeTied),
        friendship_id: duel.friendshipId,
      }

      await createPost(headline, undefined, false, {
        post_type: 'duel',
        duel_friend: duel.friend.id,
        duel_user_xp: activeUserXp,
        duel_friend_xp: activeFriendXp,
        duel_data: duelDataPayload,
      })

      toast.success('Duelo compartilhado no Feed com sucesso! ⚔️🎉')
      navigate('/comunidade/feed')
    } catch (err) {
      console.error('Falha ao compartilhar duelo no feed:', err)
      toast.error('Não foi possível compartilhar o duelo no feed.')
    } finally {
      setSharingOnFeed(false)
    }
  }

  return (
    <Surface className="overflow-hidden border-violet-100 dark:border-violet-900/50 p-5 space-y-4">
      {/* Topo do Duelo */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm">
            <Swords className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[9px] font-black uppercase',
                  isCurrentWeek
                    ? 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300'
                    : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
                )}
              >
                {isCurrentWeek
                  ? 'Semana Atual'
                  : currentWeekHistory?.weekLabel || 'Semana Anterior'}
              </span>
              <span className="text-[11px] font-bold text-muted-foreground">
                {isCurrentWeek ? 'Segunda a Domingo' : 'Confronto Anterior'}
              </span>
            </div>
            <h4 className="text-sm font-black text-foreground mt-0.5">
              Duelo com {duel.friend.name}
            </h4>
          </div>
        </div>

        {/* Status do Confronto, Botão Compartilhar no Feed e Botão Desfazer */}
        <div className="flex items-center flex-wrap gap-2">
          {activeTied ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              ⚡ Empate Técnico!
            </span>
          ) : activeUserWon ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Trophy className="h-3.5 w-3.5" />
              Você {isCurrentWeek ? 'está na frente' : 'venceu'} (+{Math.abs(activeDifference)} XP)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-800 dark:bg-violet-950 dark:text-violet-300">
              <Flame className="h-3.5 w-3.5 text-pink-500" />
              {duel.friend.name} {isCurrentWeek ? 'na frente' : 'venceu'} (+
              {Math.abs(activeDifference)} XP)
            </span>
          )}

          {/* Botão Compartilhar no Feed */}
          <Button
            size="sm"
            disabled={sharingOnFeed}
            onClick={handleShareDuelOnFeed}
            className="gradient-button rounded-full text-xs font-black h-8 px-3.5 shadow-xs"
            title="Compartilhar este duelo no Feed da Comunidade"
          >
            <Share2 className="mr-1.5 h-3.5 w-3.5" />
            {sharingOnFeed ? 'Publicando…' : 'Compartilhar no Feed'}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleRemove}
            disabled={removing}
            className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:text-rose-600"
            title="Desfazer amizade"
          >
            <UserMinus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Barra de Navegação entre Semanas (Histórico de Confrontos) */}
      {history && history.weeks.length > 1 && (
        <div className="flex items-center justify-between rounded-2xl bg-violet-50/70 p-2.5 dark:bg-white/[0.03]">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-200/70 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300">
              <History className="h-3.5 w-3.5" />
            </span>
            <div className="text-left">
              <span className="block text-[10px] font-black uppercase text-muted-foreground">
                Histórico de Confrontos
              </span>
              <span className="text-xs font-extrabold text-foreground">
                {currentWeekHistory?.weekLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              size="icon"
              variant="outline"
              disabled={selectedWeekIndex >= totalHistoryWeeks - 1}
              onClick={() =>
                setSelectedWeekIndex((prev) => Math.min(totalHistoryWeeks - 1, prev + 1))
              }
              className="h-7 w-7 rounded-full"
              title="Semana mais antiga"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="text-[11px] font-black px-1.5 text-muted-foreground">
              {selectedWeekIndex === 0 ? 'Atual' : `-${selectedWeekIndex} sem`}
            </span>
            <Button
              size="icon"
              variant="outline"
              disabled={selectedWeekIndex <= 0}
              onClick={() => setSelectedWeekIndex((prev) => Math.max(0, prev - 1))}
              className="h-7 w-7 rounded-full"
              title="Semana mais recente"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Grid com os 2 concorrentes frente a frente */}
      <div className="grid grid-cols-2 gap-3 pt-1">
        {/* Lado do Usuário */}
        <div
          className={cn(
            'flex flex-col items-center text-center p-3.5 rounded-2xl transition border',
            activeUserWon
              ? 'bg-gradient-to-b from-violet-50/70 to-pink-50/40 border-violet-200 dark:from-violet-950/30 dark:to-pink-950/20 dark:border-violet-800'
              : 'bg-violet-50/20 border-transparent dark:bg-white/[0.02]',
          )}
        >
          <div className="relative">
            <MemberAvatar user={user} size="lg" />
            {activeUserWon && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-pink-500 text-[10px] text-white shadow">
                👑
              </span>
            )}
          </div>
          <strong className="mt-2 text-xs font-black text-foreground">Você ({user?.name})</strong>
          <span className="text-[10px] text-muted-foreground font-bold">
            Nv {user?.level || 1} · 🔥 {user?.streak || 0}d
          </span>

          <div className="mt-2.5">
            <span className="text-xl font-black text-violet-600 dark:text-violet-400">
              +{activeUserXp}
            </span>
            <small className="block text-[10px] font-black uppercase text-muted-foreground">
              {isCurrentWeek ? 'XP na semana' : 'XP conquistado'}
            </small>
          </div>
        </div>

        {/* Lado do Amigo */}
        <div
          className={cn(
            'flex flex-col items-center text-center p-3.5 rounded-2xl transition border',
            activeFriendWon
              ? 'bg-gradient-to-b from-pink-50/70 to-violet-50/40 border-pink-200 dark:from-pink-950/30 dark:to-violet-950/20 dark:border-pink-800'
              : 'bg-violet-50/20 border-transparent dark:bg-white/[0.02]',
          )}
        >
          <div className="relative">
            <MemberAvatar user={duel.friend} size="lg" />
            {activeFriendWon && (
              <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-pink-500 text-[10px] text-white shadow">
                👑
              </span>
            )}
          </div>
          <strong className="mt-2 text-xs font-black text-foreground">{duel.friend.name}</strong>
          <span className="text-[10px] text-muted-foreground font-bold">
            Nv {duel.friend.level || 1} · 🔥 {duel.friend.streak || 0}d
          </span>

          <div className="mt-2.5">
            <span className="text-xl font-black text-pink-600 dark:text-pink-400">
              +{activeFriendXp}
            </span>
            <small className="block text-[10px] font-black uppercase text-muted-foreground">
              {isCurrentWeek ? 'XP na semana' : 'XP conquistado'}
            </small>
          </div>
        </div>
      </div>

      {/* Barras Comparativas Lado a Lado (estilo roxo-rosa) */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between text-xs font-extrabold text-muted-foreground">
          <span className="text-violet-600 dark:text-violet-400">
            Você ({activeUserPercentage}%)
          </span>
          <span className="text-pink-600 dark:text-pink-400">
            {duel.friend.name} ({activeFriendPercentage}%)
          </span>
        </div>

        <div className="flex h-3 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950/50 p-0.5">
          <div
            className="h-full rounded-l-full bg-gradient-to-r from-violet-600 to-violet-400 transition-all duration-700"
            style={{ width: `${Math.max(5, Math.min(95, activeUserPercentage))}%` }}
          />
          <div
            className="h-full rounded-r-full bg-gradient-to-r from-pink-400 to-pink-600 transition-all duration-700"
            style={{
              width: `${Math.max(5, Math.min(95, activeFriendPercentage))}%`,
            }}
          />
        </div>

        {/* Placar Acumulado de Vitórias no Histórico */}
        {history && (
          <div className="mt-2 flex items-center justify-between rounded-xl bg-gradient-to-r from-violet-50/60 via-purple-50/40 to-pink-50/60 p-2 text-[11px] font-extrabold text-foreground dark:from-violet-950/20 dark:via-purple-950/20 dark:to-pink-950/20 border border-violet-100/60 dark:border-violet-900/30">
            <div className="flex items-center gap-1.5 text-violet-700 dark:text-violet-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>Placar Geral:</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-violet-100 px-2 py-0.5 text-violet-800 dark:bg-violet-900 dark:text-violet-200">
                Você: <strong>{history.userWins}</strong> vitórias
              </span>
              <span className="text-muted-foreground font-black">×</span>
              <span className="rounded-md bg-pink-100 px-2 py-0.5 text-pink-800 dark:bg-pink-950 dark:text-pink-200">
                {duel.friend.name.split(' ')[0]}: <strong>{history.friendWins}</strong> vitórias
              </span>
              {history.ties > 0 && (
                <span className="text-[10px] text-muted-foreground">({history.ties} empates)</span>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-0.5">
          <span>XP Total Acumulado: {user?.xp_total || 0} XP</span>
          <span>XP Total Acumulado: {duel.friend.xp_total || 0} XP</span>
        </div>
      </div>
    </Surface>
  )
}
