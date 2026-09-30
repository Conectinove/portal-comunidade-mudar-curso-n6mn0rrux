import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  CheckCircle2,
  ChevronRight,
  Copy,
  Crown,
  Edit3,
  Eye,
  Gift,
  HelpCircle,
  LoaderCircle,
  Mail,
  Medal,
  MessageSquare,
  PartyPopper,
  Save,
  Share2,
  ShieldAlert,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  EmptyState,
  LoadingState,
  MemberAvatar,
  PageHeader,
  Surface,
} from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  ConvidarAmigosModal,
  getUserReferralCode,
  buildReferralMessage,
  BASE_PRODUCTION_PORTAL_URL,
} from '@/components/community/ConvidarAmigosModal'
import { MessageCircle } from 'lucide-react'
import {
  listUserAmbassadorMilestones,
  listUserReferrals,
  saveCustomInviteMessage,
} from '@/services/community'
import type {
  AmbassadorMilestoneRecord,
  AmbassadorTierConfig,
  ReferralRecord,
} from '@/types/community'

export const AMBASSADOR_TIERS: AmbassadorTierConfig[] = [
  {
    key: 'aspirante',
    title: 'Aspirante',
    minFriends: 0,
    maxFriends: 4,
    bonusXp: 0,
    badgeColor:
      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700',
    bgGradient: 'from-slate-500/10 to-violet-500/10',
    textColor: 'text-slate-700 dark:text-slate-300',
    borderColor: 'border-slate-200 dark:border-slate-700',
    iconName: 'Sparkles',
  },
  {
    key: 'bronze',
    title: 'Embaixador de Bronze',
    minFriends: 5,
    maxFriends: 9,
    bonusXp: 50,
    badgeColor:
      'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800',
    bgGradient: 'from-amber-500/15 to-orange-500/15',
    textColor: 'text-amber-800 dark:text-amber-400',
    borderColor: 'border-amber-300 dark:border-amber-800',
    iconName: 'Medal',
  },
  {
    key: 'prata',
    title: 'Embaixador de Prata',
    minFriends: 10,
    maxFriends: 14,
    bonusXp: 100,
    badgeColor:
      'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-600',
    bgGradient: 'from-slate-400/15 to-zinc-400/15',
    textColor: 'text-slate-700 dark:text-slate-300',
    borderColor: 'border-slate-300 dark:border-slate-600',
    iconName: 'Award',
  },
  {
    key: 'ouro',
    title: 'Embaixador de Ouro',
    minFriends: 15,
    maxFriends: 19,
    bonusXp: 150,
    badgeColor:
      'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/60 dark:text-yellow-300 border-yellow-400 dark:border-yellow-700',
    bgGradient: 'from-yellow-500/15 to-amber-500/15',
    textColor: 'text-yellow-800 dark:text-yellow-400',
    borderColor: 'border-yellow-300 dark:border-yellow-700',
    iconName: 'Trophy',
  },
  {
    key: 'diamante',
    title: 'Embaixador de Diamante',
    minFriends: 20,
    maxFriends: null,
    bonusXp: 200,
    badgeColor:
      'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-300 border-cyan-400 dark:border-cyan-700',
    bgGradient: 'from-cyan-500/20 via-sky-500/15 to-pink-500/15',
    textColor: 'text-cyan-800 dark:text-cyan-300',
    borderColor: 'border-cyan-300 dark:border-cyan-700',
    iconName: 'Crown',
  },
]

export default function Indicacoes() {
  const { user } = useAuth()
  const [referrals, setReferrals] = useState<ReferralRecord[]>([])
  const [milestones, setMilestones] = useState<AmbassadorMilestoneRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [customMessage, setCustomMessage] = useState(user?.custom_invite_message || '')
  const [savingMessage, setSavingMessage] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)

  // Gerar código único e link oficial solicitado
  const myCode = getUserReferralCode(user)
  const baseUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : BASE_PRODUCTION_PORTAL_URL
  const inviteLink = `${baseUrl}/login?ref=${encodeURIComponent(myCode)}`
  const exactInviteMessage = buildReferralMessage(myCode)

  const loadData = async () => {
    try {
      const [refsData, milestonesData] = await Promise.all([
        listUserReferrals(),
        listUserAmbassadorMilestones(),
      ])
      setReferrals(refsData)
      setMilestones(milestonesData)
      if (user?.custom_invite_message !== undefined) {
        setCustomMessage(user.custom_invite_message)
      }
    } catch {
      toast.error('Erro ao carregar sua lista de amigos convidados e marcos de embaixador.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [user])

  const totalFriendsInvited = referrals.length
  const totalReferralXp = referrals.reduce((acc, curr) => acc + (curr.xp_referrer || 30), 0)
  const totalMilestoneXp = milestones.reduce((acc, curr) => acc + (curr.bonus_xp || 0), 0)
  const totalXpEarned = totalReferralXp + totalMilestoneXp

  // Identificação do nível atual do usuário
  const currentTier = useMemo(() => {
    if (totalFriendsInvited >= 20) return AMBASSADOR_TIERS[4]
    if (totalFriendsInvited >= 15) return AMBASSADOR_TIERS[3]
    if (totalFriendsInvited >= 10) return AMBASSADOR_TIERS[2]
    if (totalFriendsInvited >= 5) return AMBASSADOR_TIERS[1]
    return AMBASSADOR_TIERS[0]
  }, [totalFriendsInvited])

  // Próximo nível a ser alcançado
  const nextTier = useMemo(() => {
    const currentIndex = AMBASSADOR_TIERS.findIndex((t) => t.key === currentTier.key)
    if (currentIndex < AMBASSADOR_TIERS.length - 1) {
      return AMBASSADOR_TIERS[currentIndex + 1]
    }
    return null
  }, [currentTier])

  // Progresso para o próximo nível
  const progressInfo = useMemo(() => {
    if (!nextTier) {
      return {
        percent: 100,
        friendsRemaining: 0,
        text: 'Nível Máximo Atingido! Você é Embaixador de Diamante.',
      }
    }
    const currentBase = currentTier.minFriends
    const target = nextTier.minFriends
    const needed = target - totalFriendsInvited
    const range = target - currentBase
    const currentOverBase = totalFriendsInvited - currentBase
    const percent = Math.min(100, Math.max(0, Math.round((currentOverBase / range) * 100)))

    return {
      percent,
      friendsRemaining: needed,
      text: `Faltam ${needed} ${needed === 1 ? 'amigo' : 'amigos'} para ${nextTier.title} (+${nextTier.bonusXp} XP)`,
    }
  }, [currentTier, nextTier, totalFriendsInvited])

  const defaultInviteText =
    'Vem estudar comigo no Planner 360 da Comunidade MudarCurso! Use meu código para começar ganhando +20 XP de boas-vindas:'

  const shareTextContent = exactInviteMessage

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(exactInviteMessage)
      setCopied(true)
      toast.success('Mensagem de convite copiada com sucesso! Compartilhe com seus amigos. 🎉')
      setTimeout(() => setCopied(false), 3000)
    } catch {
      toast.error('Não foi possível copiar a mensagem automaticamente.')
    }
  }

  const handleCopyCodeOnly = async () => {
    try {
      await navigator.clipboard.writeText(myCode)
      toast.success(`Código ${myCode} copiado!`)
    } catch {
      toast.error('Não foi possível copiar o código.')
    }
  }

  const handleShareWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(exactInviteMessage)}`
    window.open(url, '_blank')
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Convite Planner 360 · Comunidade MudarCurso',
          text: exactInviteMessage,
        })
        toast.success('Compartilhamento iniciado!')
      } catch (err: unknown) {
        if ((err as Error)?.name !== 'AbortError') {
          void handleCopyLink()
        }
      }
    } else {
      void handleCopyLink()
    }
  }

  const handleSaveMessage = async () => {
    setSavingMessage(true)
    try {
      await saveCustomInviteMessage(customMessage)
      toast.success('Mensagem personalizada de convite salva com sucesso! 💬')
    } catch {
      toast.error('Não foi possível salvar a mensagem personalizada.')
    } finally {
      setSavingMessage(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="PROGRAMA DE INDICAÇÃO · PLANNER 360"
        title="Convide um Amigo e Ganhe XP"
        description="Compartilhe seu link exclusivo com amigos, concurseiros e vestibulandos. Quando eles se cadastrarem, você ganha +30 XP e eles recebem +20 XP de boas-vindas!"
        action={
          <div className="flex items-center gap-2">
            <span className="soft-badge">
              <Gift className="mr-1 h-3.5 w-3.5 text-pink-500" />
              +30 XP por amigo ativo
            </span>
            <ConvidarAmigosModal
              user={user}
              trigger={
                <Button className="gradient-button h-9 rounded-full px-4 text-xs font-black shadow-xs">
                  <Share2 className="mr-1.5 h-3.5 w-3.5" />
                  Convidar Amigos
                </Button>
              }
            />
          </div>
        }
      />

      {/* Cartão de Destaque com o Link */}
      <Surface className="overflow-hidden p-6 sm:p-8 bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white shadow-lg">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-0.5 text-xs font-black uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Seu Link Exclusivo de Indicação
              </span>
              <h3 className="text-xl sm:text-2xl font-black">
                Traga quem você gosta para evoluir junto
              </h3>
              <p className="text-xs text-white/90 max-w-xl leading-relaxed">
                Cada amigo que criar conta usando o seu link ou código recebe pontuação extra de
                início imediato e entra para o seu círculo de estudos na comunidade.
              </p>
            </div>

            <div className="rounded-2xl bg-black/25 p-4 border border-white/20 text-center shrink-0 flex flex-col items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/80 block">
                Seu Código
              </span>
              <span className="text-lg font-black tracking-widest text-amber-300 font-mono block mt-0.5">
                {myCode}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyCodeOnly}
                className="mt-1 h-7 text-[10px] text-white hover:bg-white/20 font-bold px-2 rounded-lg"
              >
                <Copy className="h-3 w-3 mr-1" /> Copiar Código
              </Button>
            </div>
          </div>

          {/* Caixa de Texto Exata da Mensagem Solicitada */}
          <div className="rounded-2xl bg-black/20 border border-white/15 p-3.5 text-xs text-white/95 space-y-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
              Mensagem Oficial de Convite:
            </span>
            <p className="font-mono text-[11px] leading-relaxed whitespace-pre-line bg-black/30 p-2.5 rounded-xl border border-white/10 select-all">
              {exactInviteMessage}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
            <Button
              type="button"
              onClick={handleCopyLink}
              className="w-full sm:flex-1 rounded-2xl bg-white text-violet-800 hover:bg-white/90 text-xs font-black h-11 px-4 shadow-sm shrink-0"
            >
              {copied ? (
                <CheckCircle2 className="mr-1.5 h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="mr-1.5 h-4 w-4 text-violet-700" />
              )}
              {copied ? 'Mensagem Copiada!' : 'Copiar Mensagem'}
            </Button>

            <Button
              type="button"
              onClick={handleShareWhatsApp}
              className="w-full sm:flex-1 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-black h-11 px-4 shadow-sm shrink-0"
            >
              <MessageCircle className="mr-1.5 h-4 w-4 text-white" />
              Compartilhar no WhatsApp
            </Button>

            <Button
              type="button"
              onClick={handleShare}
              variant="outline"
              className="w-full sm:w-auto rounded-2xl border-white/40 bg-white/10 text-white hover:bg-white/20 text-xs font-black h-11 px-4 shrink-0"
            >
              <Share2 className="mr-1.5 h-4 w-4" />
              Outros Apps
            </Button>
          </div>
        </div>
      </Surface>

      {/* Seção Nova: Personalizar Mensagem de Convite do Embaixador */}
      <Surface className="p-6 sm:p-7 space-y-4 border border-violet-100 dark:border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100/70 pb-4 dark:border-white/10">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              Toque Pessoal do Embaixador
            </span>
            <h3 className="text-lg font-black text-foreground">
              Personalize sua Mensagem de Convite
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
              Escreva uma mensagem especial para seus convidados. Ela será incluída automaticamente
              ao compartilhar seu link e no corpo do e-mail oficial de boas-vindas quando seu amigo
              se cadastrar!
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPreviewModal(true)}
            className="rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5 h-9 shrink-0"
          >
            <Eye className="mr-1.5 h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            Visualizar Preview
          </Button>
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-foreground">Sua Mensagem Personalizada:</span>
            <span
              className={cn(
                'font-mono font-bold text-[11px]',
                customMessage.length > 280
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-muted-foreground',
              )}
            >
              {customMessage.length} / 300 caracteres
            </span>
          </div>

          <textarea
            value={customMessage}
            onChange={(e) => setCustomMessage(e.target.value.slice(0, 300))}
            placeholder="Ex: Vem estudar comigo no Planner 360! Essa comunidade tem me ajudado muito a manter o foco, fazer simulados e acompanhar metas de estudos. Bora juntos rumo à aprovação!"
            rows={3}
            className="w-full rounded-2xl border border-violet-200/90 bg-violet-50/30 p-3.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-white/10 dark:bg-white/5 resize-none leading-relaxed transition"
          />

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
            <p className="text-[11px] text-muted-foreground">
              💡 <em>Deixe em branco se preferir usar a mensagem padrão do Planner 360.</em>
            </p>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setCustomMessage('')}
                disabled={!customMessage}
                className="rounded-full text-xs font-bold h-9 text-muted-foreground hover:text-foreground"
              >
                Limpar
              </Button>
              <Button
                type="button"
                onClick={handleSaveMessage}
                disabled={savingMessage}
                className="gradient-button rounded-full text-xs font-black shadow-xs h-9 px-4"
              >
                {savingMessage ? (
                  <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="mr-1.5 h-3.5 w-3.5" />
                )}
                Salvar Mensagem
              </Button>
            </div>
          </div>
        </div>
      </Surface>

      {/* Card Painel de Embaixador: Nível Atual, Progresso e Próximos Bônus */}
      <Surface
        className={cn(
          'overflow-hidden p-6 sm:p-7 border transition space-y-6',
          `bg-gradient-to-br ${currentTier.bgGradient} ${currentTier.borderColor}`,
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                Seu Nível de Embaixador
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-black uppercase tracking-wider border shadow-xs',
                  currentTier.badgeColor,
                )}
              >
                {currentTier.key === 'diamante' && <Crown className="h-3.5 w-3.5 text-cyan-500" />}
                {currentTier.key === 'ouro' && <Trophy className="h-3.5 w-3.5 text-yellow-500" />}
                {currentTier.key === 'prata' && <Award className="h-3.5 w-3.5 text-slate-500" />}
                {currentTier.key === 'bronze' && <Medal className="h-3.5 w-3.5 text-amber-600" />}
                {currentTier.key === 'aspirante' && (
                  <Sparkles className="h-3.5 w-3.5 text-slate-500" />
                )}
                {currentTier.title}
              </span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-black text-foreground">
              {currentTier.title} ({totalFriendsInvited}{' '}
              {totalFriendsInvited === 1 ? 'amigo convidado' : 'amigos convidados'})
            </h3>

            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Suba de nível a cada 5 amigos convidados com sucesso e desbloqueie bônus crescentes de
              XP (+50, +100, +150 e +200 XP) creditados automaticamente na sua conta!
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="rounded-2xl bg-white/90 p-4 dark:bg-card border border-violet-100 dark:border-white/10 text-center shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Bônus de Embaixador
              </span>
              <span className="text-xl font-black text-violet-700 dark:text-violet-300 block mt-0.5">
                +{totalMilestoneXp} XP
              </span>
            </div>

            <div className="rounded-2xl bg-white/90 p-4 dark:bg-card border border-violet-100 dark:border-white/10 text-center shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Total Acumulado
              </span>
              <span className="text-xl font-black text-pink-600 dark:text-pink-400 block mt-0.5">
                +{totalXpEarned} XP
              </span>
            </div>
          </div>
        </div>

        {/* Barra de Progresso até o Próximo Nível */}
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-xs font-bold text-foreground">
            <span className="flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              {progressInfo.text}
            </span>
            <span className="font-mono text-xs font-black text-violet-700 dark:text-violet-300">
              {totalFriendsInvited} / {nextTier ? nextTier.minFriends : 20} amigos (
              {progressInfo.percent}%)
            </span>
          </div>

          <div className="h-3 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-white/10 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 transition-all duration-500 shadow-xs"
              style={{ width: `${progressInfo.percent}%` }}
            />
          </div>
        </div>

        {/* Escada Visual dos Níveis de Embaixador */}
        <div className="grid gap-2.5 sm:grid-cols-5 pt-2">
          {AMBASSADOR_TIERS.map((tier) => {
            const isUnlocked = totalFriendsInvited >= tier.minFriends
            const isCurrent = currentTier.key === tier.key

            return (
              <div
                key={tier.key}
                className={cn(
                  'rounded-2xl p-3 border transition flex flex-col justify-between text-left relative overflow-hidden',
                  isCurrent
                    ? 'border-violet-600 bg-white/95 shadow-sm dark:bg-card dark:border-violet-500'
                    : isUnlocked
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20'
                      : 'border-violet-100 bg-white/60 dark:border-white/5 dark:bg-card/40 opacity-70',
                )}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">
                      {tier.minFriends === 0
                        ? '0 a 4 amigos'
                        : tier.maxFriends
                          ? `${tier.minFriends} a ${tier.maxFriends} amigos`
                          : '20+ amigos'}
                    </span>
                    {isUnlocked && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <strong
                    className={cn(
                      'block text-xs font-black leading-tight',
                      isCurrent ? 'text-violet-700 dark:text-violet-300' : 'text-foreground',
                    )}
                  >
                    {tier.title}
                  </strong>
                </div>

                <div className="mt-2.5 pt-2 border-t border-violet-100/70 dark:border-white/5 flex items-center justify-between text-[11px]">
                  <span className="font-bold text-muted-foreground">Bônus:</span>
                  <span
                    className={cn(
                      'font-black',
                      tier.bonusXp > 0
                        ? 'text-pink-600 dark:text-pink-400'
                        : 'text-muted-foreground',
                    )}
                  >
                    {tier.bonusXp > 0 ? `+${tier.bonusXp} XP` : 'Padrão'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </Surface>

      {/* Métricas e Estatísticas do Usuário */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Surface className="p-5 flex items-center gap-4 border border-violet-100 dark:border-white/10">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xs">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Amigos Convidados
            </span>
            <div className="text-2xl font-black text-foreground mt-0.5">
              {totalFriendsInvited}{' '}
              <small className="text-xs font-bold text-muted-foreground">amigos</small>
            </div>
          </div>
        </Surface>

        <Surface className="p-5 flex items-center gap-4 border border-violet-100 dark:border-white/10">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white shadow-xs">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              XP Total Acumulado
            </span>
            <div className="text-2xl font-black text-foreground mt-0.5">
              +{totalXpEarned} <small className="text-xs font-bold text-muted-foreground">XP</small>
            </div>
          </div>
        </Surface>

        <Surface className="p-5 flex items-center gap-4 border border-violet-100 dark:border-white/10">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs">
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Nível Atual
            </span>
            <div className="text-lg font-black text-foreground mt-0.5 truncate">
              {currentTier.title}
            </div>
          </div>
        </Surface>
      </div>

      {/* Histórico de Bônus de Níveis Conquistados */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-violet-100 pb-3.5 dark:border-white/10">
          <div>
            <h3 className="text-base font-black text-foreground flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              Histórico de Bônus de Embaixador
            </h3>
            <p className="text-xs text-muted-foreground">
              Premiações exclusivas liberadas pelo servidor a cada marca de 5 amigos convidados.
            </p>
          </div>
          <span className="soft-badge">
            <Crown className="mr-1 h-3.5 w-3.5 text-amber-500" />
            {milestones.length} conquistados
          </span>
        </div>

        {milestones.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground space-y-1.5">
            <Medal className="mx-auto h-8 w-8 text-muted-foreground/40" />
            <p className="font-bold">Nenhum marco de embaixador atingido ainda.</p>
            <p className="text-[11px]">
              Ao atingir 5 amigos convidados, você receberá seu primeiro bônus de Embaixador de
              Bronze (+50 XP)!
            </p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {milestones.map((m) => {
              const awardedDate = m.awarded_at
                ? new Intl.DateTimeFormat('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  }).format(new Date(m.awarded_at))
                : 'Concedido'

              return (
                <div
                  key={m.id}
                  className="rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/50 to-orange-50/50 p-3.5 flex items-center justify-between gap-3 dark:border-amber-900/50 dark:bg-amber-950/20"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 place-items-center rounded-xl bg-amber-500 text-white shadow-xs">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <strong className="block text-xs font-black text-foreground">
                        {m.level_title}
                      </strong>
                      <span className="text-[11px] text-muted-foreground">
                        {m.friends_threshold} amigos atingidos · {awardedDate}
                      </span>
                    </div>
                  </div>

                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 shrink-0">
                    +{m.bonus_xp} XP
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </Surface>

      {/* Lista de Amigos Convidados */}
      <Surface className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-white/10">
          <div>
            <h3 className="text-base font-black text-foreground">Seus Amigos Convidados</h3>
            <p className="text-xs text-muted-foreground">
              Acompanhe quem já ativou a conta com o seu link e os pontos recebidos.
            </p>
          </div>
          <span className="soft-badge">
            <UserCheck className="mr-1 h-3.5 w-3.5 text-violet-600" />
            {referrals.length} concluídos
          </span>
        </div>

        {loading ? (
          <LoadingState label="Carregando suas indicações…" />
        ) : referrals.length === 0 ? (
          <EmptyState
            icon={<UserPlus className="h-6 w-6" />}
            title="Nenhum amigo convidado ainda"
            description="Copie o link acima e mande para seus colegas de estudo no WhatsApp ou Telegram para ganhar seus primeiros +30 XP!"
            action={
              <Button
                onClick={handleCopyLink}
                className="gradient-button rounded-full text-xs font-black shadow-xs"
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copiar Meu Link de Convite
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-violet-100 dark:divide-white/10">
            {referrals.map((r) => {
              const friend = r.expand?.referred
              const friendName = friend?.name || 'Novo Membro'
              const friendEmail = friend?.email ? `(${friend.email})` : ''
              const dateStr = new Intl.DateTimeFormat('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }).format(new Date(r.created))

              return (
                <div
                  key={r.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between py-3.5 gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar user={friend || ({} as any)} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="block text-sm font-black text-foreground truncate">
                          {friendName}
                        </strong>
                        {r.referral_code && (
                          <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300 font-bold">
                            {r.referral_code}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground block">
                        Cadastrou em {dateStr} {friendEmail}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
                    <span className="rounded-full bg-pink-100 px-2.5 py-1 text-[11px] font-bold text-pink-700 dark:bg-pink-950/40 dark:text-pink-300">
                      Convidado recebeu +{r.xp_referred || 20} XP
                    </span>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 shadow-2xs">
                      +{r.xp_referrer || 30} XP Ganho
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Surface>

      {/* Modal de Pré-Visualização da Mensagem de Convite */}
      <Dialog open={showPreviewModal} onOpenChange={setShowPreviewModal}>
        <DialogContent className="max-w-xl rounded-3xl p-0 overflow-hidden border-violet-200 dark:border-violet-900 shadow-2xl">
          <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white p-6">
            <div className="flex items-center gap-2 mb-1">
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                Preview do E-mail e Compartilhamento
              </span>
            </div>
            <DialogTitle className="text-xl font-black text-white">
              Como seu amigo verá seu convite
            </DialogTitle>
            <DialogDescription className="text-xs text-white/85 mt-1">
              Assim sua mensagem personalizada aparecerá no e-mail oficial de boas-vindas e no
              WhatsApp/Telegram.
            </DialogDescription>
          </div>

          <div className="p-6 space-y-5 bg-background">
            {/* Simulação do E-mail Oficial */}
            <div className="space-y-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-violet-500" />
                Preview do E-mail Oficial de Boas-Vindas
              </span>

              <div className="rounded-2xl border border-violet-100 bg-[#f6f3fb] p-5 dark:border-white/10 dark:bg-card/40 space-y-3">
                <div className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white p-3 text-center">
                  <strong className="block text-xs font-black">
                    Bem-vindo(a) à Comunidade MudarCurso! 💜
                  </strong>
                  <span className="text-[10px] text-white/90">
                    Bônus Inicial: +20 XP Creditados
                  </span>
                </div>

                <div className="rounded-xl border-l-4 border-violet-500 bg-white p-3.5 text-xs shadow-2xs dark:bg-card">
                  <span className="text-[10px] font-black text-violet-700 dark:text-violet-300 uppercase block mb-1">
                    Mensagem de {user?.name || 'Seu Nome'}:
                  </span>
                  <p className="italic text-foreground leading-relaxed">
                    “
                    {customMessage.trim() ||
                      'Estou muito feliz por ter você aqui com a gente! Vamos estudar juntos no Planner 360, manter a ofensiva e conquistar nossos objetivos acadêmicos.'}
                    ”
                  </p>
                </div>
              </div>
            </div>

            {/* Simulação do Texto de Compartilhamento no WhatsApp */}
            <div className="space-y-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Share2 className="h-3.5 w-3.5 text-pink-500" />
                Preview do Texto Copiado / Compartilhado
              </span>

              <div className="rounded-2xl border border-violet-100 bg-emerald-50/50 p-4 text-xs font-mono text-emerald-950 dark:border-white/10 dark:bg-emerald-950/20 dark:text-emerald-200 leading-relaxed whitespace-pre-wrap">
                {exactInviteMessage}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-violet-100 dark:border-white/10">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowPreviewModal(false)}
                className="rounded-full text-xs font-bold"
              >
                Fechar Preview
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setShowPreviewModal(false)
                  void handleSaveMessage()
                }}
                className="gradient-button rounded-full text-xs font-black shadow-xs px-4"
              >
                Salvar Mensagem
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Como Funciona o Programa */}
      <Surface className="p-6 space-y-4">
        <h4 className="text-sm font-black uppercase tracking-wider text-violet-700 dark:text-violet-400 flex items-center gap-1.5">
          <HelpCircle className="h-4 w-4" />
          Como Funciona o Programa de Indicação?
        </h4>

        <div className="grid gap-4 sm:grid-cols-3 pt-2">
          <div className="rounded-2xl border border-violet-100 p-4 space-y-1.5 dark:border-white/10">
            <span className="text-base font-black text-violet-600 dark:text-violet-400">
              01. Envie o Link
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Envie seu link de indicação personalizado para amigos, grupos de estudo e colegas de
              concurso.
            </p>
          </div>

          <div className="rounded-2xl border border-violet-100 p-4 space-y-1.5 dark:border-white/10">
            <span className="text-base font-black text-pink-500">02. Amigo Cadastra</span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Ao abrir a página de cadastro, o badge de recomendação com o seu nome é exibido
              automaticamente.
            </p>
          </div>

          <div className="rounded-2xl border border-violet-100 p-4 space-y-1.5 dark:border-white/10">
            <span className="text-base font-black text-amber-500">03. Ambos Ganham XP</span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Você ganha +30 XP na hora com notificação e e-mail oficial, e o amigo recebe +20 XP de
              boas-vindas para começar na frente.
            </p>
          </div>
        </div>
      </Surface>
    </div>
  )
}
