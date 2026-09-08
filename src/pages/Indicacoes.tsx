import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Copy,
  Gift,
  HelpCircle,
  PartyPopper,
  Share2,
  Sparkles,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  EmptyState,
  LoadingState,
  MemberAvatar,
  PageHeader,
  Surface,
} from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { listUserReferrals } from '@/services/community'
import type { ReferralRecord } from '@/types/community'

export default function Indicacoes() {
  const { user } = useAuth()
  const [referrals, setReferrals] = useState<ReferralRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  // Gerar código único e link
  const myCode =
    user?.referral_code ||
    (user
      ? `${(user.email || 'membro')
          .split('@')[0]
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 8)
          .toUpperCase()}-${user.id.slice(-4).toUpperCase()}`
      : 'MUDAR-0000')

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
  const inviteLink = `${origin}/login?ref=${encodeURIComponent(myCode)}`

  const loadData = async () => {
    try {
      const data = await listUserReferrals()
      setReferrals(data)
    } catch {
      toast.error('Erro ao carregar sua lista de amigos convidados.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
      toast.success('Link de convite copiado com sucesso! Compartilhe com seus amigos. 🎉')
      setTimeout(() => setCopied(false), 3000)
    } catch {
      toast.error('Não foi possível copiar o link automaticamente.')
    }
  }

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Convite para a Comunidade MudarCurso',
          text: `Vem estudar comigo no Planner 360 da Comunidade MudarCurso! Use meu código ${myCode} para começar ganhando +20 XP de boas-vindas:`,
          url: inviteLink,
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

  const totalFriendsInvited = referrals.length
  const totalXpEarned = referrals.reduce((acc, curr) => acc + (curr.xp_referrer || 30), 0)

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="PROGRAMA DE INDICAÇÃO · PLANNER 360"
        title="Convide um Amigo e Ganhe XP"
        description="Compartilhe seu link exclusivo com amigos, concurseiros e vestibulandos. Quando eles se cadastrarem, você ganha +30 XP e eles recebem +20 XP de boas-vindas!"
        action={
          <span className="soft-badge">
            <Gift className="mr-1 h-3.5 w-3.5 text-pink-500" />
            +30 XP por amigo ativo
          </span>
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

            <div className="rounded-2xl bg-black/20 p-4 border border-white/20 text-center shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-white/80 block">
                Seu Código
              </span>
              <span className="text-lg font-black tracking-widest text-amber-300 font-mono block mt-0.5">
                {myCode}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <div className="relative flex-1 w-full">
              <Input
                readOnly
                value={inviteLink}
                className="bg-white/95 text-slate-900 font-mono text-xs h-11 rounded-2xl pr-24 select-all shadow-inner border-0"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleCopyLink}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-xl bg-violet-600 text-white hover:bg-violet-700 text-xs font-black h-8 px-3"
              >
                {copied ? (
                  <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                ) : (
                  <Copy className="h-3.5 w-3.5 mr-1" />
                )}
                {copied ? 'Copiado!' : 'Copiar'}
              </Button>
            </div>

            <Button
              type="button"
              onClick={handleShare}
              className="w-full sm:w-auto rounded-2xl bg-white text-violet-700 hover:bg-white/90 text-xs font-black h-11 px-5 shadow-sm shrink-0"
            >
              <Share2 className="mr-1.5 h-4 w-4 text-violet-600" />
              Compartilhar Convite
            </Button>
          </div>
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
              XP Total Ganho
            </span>
            <div className="text-2xl font-black text-foreground mt-0.5">
              +{totalXpEarned} <small className="text-xs font-bold text-muted-foreground">XP</small>
            </div>
          </div>
        </Surface>

        <Surface className="p-5 flex items-center gap-4 border border-violet-100 dark:border-white/10">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs">
            <Gift className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[11px] font-bold text-muted-foreground uppercase">
              Bônus por Convite
            </span>
            <div className="text-2xl font-black text-foreground mt-0.5">
              +30 XP <small className="text-xs font-bold text-muted-foreground">/ amigo</small>
            </div>
          </div>
        </Surface>
      </div>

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
              const dateStr = new Intl.DateTimeFormat('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              }).format(new Date(r.created))

              return (
                <div key={r.id} className="flex items-center justify-between py-3.5 gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar user={friend || ({} as any)} />
                    <div className="min-w-0">
                      <strong className="block text-sm font-black text-foreground truncate">
                        {friendName}
                      </strong>
                      <span className="text-xs text-muted-foreground">Cadastrou em {dateStr}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                      +{r.xp_referrer || 30} XP Concedido
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Surface>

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
