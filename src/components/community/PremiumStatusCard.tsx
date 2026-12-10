import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Crown, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { cancelPremiumSubscription } from '@/services/premiumPayments'
import { Surface } from '@/components/community/CommunityUI'

function isUserPremium(user: Record<string, unknown> | null | undefined): boolean {
  if (!user) return false
  if (user.role === 'estudante_premium') return true
  return Boolean((user as { is_premium?: boolean }).is_premium)
}

/** Card de status da assinatura Premium exibido no topo da página de Perfil. */
export function PremiumStatusCard({ user }: { user: Record<string, unknown> | null | undefined }) {
  const premium = isUserPremium(user)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const handleCancel = async () => {
    setCancelling(true)
    try {
      const res = await cancelPremiumSubscription({})
      if (res.success) {
        toast.success(res.message || 'Assinatura cancelada com sucesso.')
        setCancelOpen(false)
        await pb
          .collection('users')
          .authRefresh()
          .catch(() => {
            window.location.reload()
          })
        window.location.reload()
      } else {
        toast.error(res.message || 'Não foi possível cancelar a assinatura agora.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao cancelar a assinatura.'
      toast.error(msg)
    } finally {
      setCancelling(false)
    }
  }

  if (premium) {
    return (
      <Surface className="rounded-[24px] border-2 border-amber-300/80 bg-gradient-to-br from-amber-50/60 via-white to-violet-50/60 p-5 sm:p-7 shadow-md dark:border-amber-600/50 dark:bg-card/90 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-amber-400 to-violet-600 text-white shadow-sm">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-foreground">Premium ativo</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Ativo
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Assinatura mensal de R$ 29,90 — cobrança recorrente via Asaas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-full text-xs font-bold">
              <Link to="/comunidade/premium">Gerenciar assinatura</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="rounded-full text-xs font-bold text-destructive hover:text-destructive"
              onClick={() => setCancelOpen(true)}
            >
              Cancelar assinatura
            </Button>
          </div>
        </div>

        {cancelOpen && (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 space-y-3">
            <p className="text-xs font-semibold text-foreground">
              Ao confirmar, sua assinatura será cancelada no Asaas e você perderá o acesso Premium
              (materiais exclusivos, certificados diferenciados e badge 👑). Essa ação não pode ser
              desfeita.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={cancelling}
                onClick={handleCancel}
              >
                {cancelling ? 'Cancelando…' : 'Sim, cancelar minha assinatura'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={cancelling}
                onClick={() => setCancelOpen(false)}
              >
                Manter assinatura
              </Button>
            </div>
            <p className="text-[11px] font-semibold text-muted-foreground">
              Precisa de ajuda antes de cancelar? Fale com o suporte — podemos ajudar a aproveitar
              melhor seu plano.
            </p>
          </div>
        )}
      </Surface>
    )
  }

  return (
    <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 text-white shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">Conheça o Premium</h2>
            <p className="text-xs text-muted-foreground">
              Materiais exclusivos, certificados diferenciados, badge 👑 e suporte prioritário por
              R$ 29,90/mês.
            </p>
          </div>
        </div>
        <Button
          asChild
          size="sm"
          className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 text-xs font-bold shadow-md hover:from-violet-700 hover:to-fuchsia-700"
        >
          <Link to="/comunidade/premium">Conhecer o Premium</Link>
        </Button>
      </div>
    </Surface>
  )
}
