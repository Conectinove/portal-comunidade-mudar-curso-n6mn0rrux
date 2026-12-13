// src/components/profile/PlanSubscriptionCard.tsx
// FRENTE 2c: cartão "Meu Plano" no perfil do aluno — estado da assinatura
// (via GET /me do hook asaas_plan_subscription) + cursos inclusos no plano.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Crown, Loader2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Surface } from '@/components/community/CommunityUI'
import { SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  PLAN_PRICE_LABEL,
  getMyPlanSubscription,
  listPlanIncludedCourses,
  type PlanSubscriptionState,
} from '@/services/planSubscription'
import type { CourseRecord } from '@/types/community'

const STATUS_INFO: Record<string, { label: string; className: string }> = {
  active: { label: 'Ativa', className: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700' },
  pending: {
    label: 'Aguardando pagamento',
    className: 'border-amber-500/40 bg-amber-500/10 text-amber-700',
  },
  overdue: { label: 'Inadimplente', className: 'border-red-500/40 bg-red-500/10 text-red-700' },
  canceled: { label: 'Cancelada', className: 'border-slate-500/40 bg-slate-500/10 text-slate-600' },
}

export function PlanSubscriptionCard() {
  const { user } = useAuth()
  const [subscription, setSubscription] = useState<PlanSubscriptionState | null>(null)
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    if (!user?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    Promise.all([getMyPlanSubscription(), listPlanIncludedCourses()])
      .then(([sub, planCourses]) => {
        if (cancelled) return
        setSubscription(sub)
        setCourses(planCourses)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  if (!user?.id) return null

  if (loading) {
    return (
      <Surface className="rounded-[28px] border bg-card/80 p-6">
        <div className="mb-3 flex items-center gap-2">
          <Crown className="h-5 w-5 text-amber-500" />
          <h2 className="text-base font-black text-foreground">Meu Plano</h2>
        </div>
        <SkeletonCardRows rows={3} />
      </Surface>
    )
  }

  const statusInfo = subscription ? STATUS_INFO[subscription.status] : undefined

  return (
    <Surface className="rounded-[28px] border border-amber-300/60 bg-gradient-to-br from-amber-50/60 via-card to-violet-50/40 p-6 dark:border-amber-700/40">
      <div className="flex items-center gap-2">
        <Crown className="h-5 w-5 text-amber-500" />
        <h2 className="text-base font-black text-foreground">Meu Plano</h2>
        {subscription && statusInfo && (
          <Badge variant="outline" className={cn('text-[10px] font-black', statusInfo.className)}>
            {statusInfo.label}
          </Badge>
        )}
      </div>

      {!subscription ? (
        <div className="mt-3 space-y-3">
          <p className="text-sm text-muted-foreground">
            Você ainda não assina o plano mensal ({PLAN_PRICE_LABEL}) — ele libera todos os cursos
            marcados como inclusos, com renovação automática e cancelamento livre.
          </p>
          <Button asChild size="sm" className="rounded-full font-black">
            <Link to="/planos-e-cursos">
              Conhecer o plano <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-3 space-y-2 text-sm">
          <p className="text-muted-foreground">
            Assinatura <strong className="text-foreground">{PLAN_PRICE_LABEL}</strong> ·{' '}
            {subscription.payment_type ? subscription.payment_type : 'pagamento recorrente'}
            {subscription.coupon_code ? ` · cupom ${subscription.coupon_code}` : ''}
          </p>
          <p className="text-xs text-muted-foreground">
            Assinante desde{' '}
            {new Date(subscription.created).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
            })}
          </p>
        </div>
      )}

      {/* Cursos inclusos no plano (included_in_plan = true) */}
      {courses.length > 0 && (
        <div className="mt-5 space-y-2">
          <p className="text-xs font-black uppercase tracking-wide text-muted-foreground">
            Cursos inclusos no plano
          </p>
          <ul className="space-y-2">
            {courses.map((course) => (
              <li key={course.id}>
                <Link
                  to={`/curso/${course.id}`}
                  className="flex items-center gap-3 rounded-2xl border bg-card/80 p-2.5 transition hover:border-amber-400"
                >
                  {course.course_cover || course.module_banner_image ? (
                    <img
                      src={course.course_cover || course.module_banner_image}
                      alt=""
                      width={56}
                      height={56}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700"
                    >
                      <Crown className="h-5 w-5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-foreground">
                      {course.title}
                    </span>
                    <span className="block text-[11px] font-semibold text-emerald-600">
                      Incluso no plano
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      {loading === false && courses.length === 0 && subscription?.status === 'active' && (
        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 aria-hidden="true" className="hidden" />
          Nenhum curso foi marcado como incluso no plano ainda.
        </p>
      )}
    </Surface>
  )
}

export default PlanSubscriptionCard
