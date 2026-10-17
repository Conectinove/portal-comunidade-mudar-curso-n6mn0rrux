import { useState, useEffect } from 'react'
import {
  Compass,
  CheckCircle2,
  Circle,
  Sparkles,
  ExternalLink,
  ChevronRight,
  X,
  Award,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { OnboardingConfigRecord, OnboardingScopeType } from '@/types/community'
import { getOnboardingConfigByScope } from '@/services/community'

interface OnboardingExperienceCardProps {
  scopeType: OnboardingScopeType
  scopeId: string
  scopeTitle?: string
  fallbackTitle?: string
  allowDismiss?: boolean
  className?: string
}

export function OnboardingExperienceCard({
  scopeType,
  scopeId,
  scopeTitle,
  fallbackTitle,
  allowDismiss = true,
  className = '',
}: OnboardingExperienceCardProps) {
  const [config, setConfig] = useState<OnboardingConfigRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [dismissed, setDismissed] = useState(false)
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({})

  const storageKey = `onboarding_done_${scopeType}_${scopeId}`
  const dismissKey = `onboarding_dismissed_${scopeType}_${scopeId}`

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!scopeId) {
        setLoading(false)
        return
      }
      try {
        const isDismissed = localStorage.getItem(dismissKey) === 'true'
        if (isDismissed && allowDismiss) {
          setDismissed(true)
        }

        const savedSteps = localStorage.getItem(storageKey)
        if (savedSteps) {
          try {
            setCompletedSteps(JSON.parse(savedSteps))
          } catch {
            // ignore
          }
        }

        const found = await getOnboardingConfigByScope(scopeType, scopeId)
        if (cancelled) return
        if (found && found.active) {
          setConfig(found)
        } else {
          setConfig(null)
        }
      } catch (err) {
        console.warn('Erro ao carregar onboarding do aluno:', err)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [scopeType, scopeId, dismissKey, storageKey, allowDismiss])

  if (loading || !config || dismissed) return null

  const items = Array.isArray(config.checklist_items) ? config.checklist_items : []
  if (items.length === 0 && !config.welcome_message && !config.promo_banner_text) {
    return null
  }

  const totalCount = items.length
  const doneCount = items.filter((it) => completedSteps[it.id]).length
  const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 100
  const isAllDone = totalCount > 0 && doneCount === totalCount

  function toggleStep(id: string) {
    const next = { ...completedSteps, [id]: !completedSteps[id] }
    setCompletedSteps(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  function handleDismiss() {
    setDismissed(true)
    try {
      localStorage.setItem(dismissKey, 'true')
    } catch {
      // ignore
    }
  }

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/90 via-purple-50/50 to-white dark:from-indigo-950/40 dark:via-purple-950/20 dark:to-slate-900/60 p-5 shadow-sm transition-all ${className}`}
    >
      {/* Decoração sutil de fundo */}
      <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-gradient-to-br from-indigo-400/10 to-purple-400/10 blur-2xl pointer-events-none" />

      {/* Header do Card */}
      <div className="relative flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-sm shrink-0 mt-0.5">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-foreground text-base tracking-tight">
                {config.title || fallbackTitle || `Boas-vindas ao ${scopeTitle || 'Programa'}`}
              </h3>
              {config.promo_badge && (
                <Badge className="bg-gradient-to-r from-amber-500 to-rose-500 text-white text-[10px] font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3 h-3 mr-1" />
                  {config.promo_badge}
                </Badge>
              )}
            </div>
            {config.subtitle && (
              <p className="text-xs text-muted-foreground mt-0.5">{config.subtitle}</p>
            )}
          </div>
        </div>

        {allowDismiss && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleDismiss}
            className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 rounded-full"
            title="Ocultar onboarding"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>

      {/* Mensagem de Boas-vindas se houver */}
      {config.welcome_message && (
        <div className="mt-3 text-xs text-muted-foreground leading-relaxed bg-white/70 dark:bg-slate-900/50 p-3 rounded-xl border border-indigo-100/80 dark:border-indigo-900/40">
          {config.welcome_message}
        </div>
      )}

      {/* Barra de progresso dos passos */}
      {totalCount > 0 && (
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-foreground flex items-center gap-1.5">
              {isAllDone ? (
                <>
                  <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Primeiros passos concluídos!
                  </span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 text-indigo-500" />
                  Progresso do onboarding:
                </>
              )}
            </span>
            <span className="font-semibold text-muted-foreground">
              {doneCount} de {totalCount} concluídos ({progressPercent}%)
            </span>
          </div>
          <Progress value={progressPercent} className="h-2 bg-indigo-100 dark:bg-indigo-950/60" />
        </div>
      )}

      {/* Lista de Passos / Checklist */}
      {totalCount > 0 && (
        <div className="mt-3.5 space-y-2">
          {items.map((item, index) => {
            const isDone = Boolean(completedSteps[item.id])
            return (
              <div
                key={item.id || index}
                onClick={() => toggleStep(item.id)}
                className={`group flex items-start justify-between gap-3 p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isDone
                    ? 'border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-muted-foreground'
                    : 'border-border/70 bg-white/80 dark:bg-slate-900/60 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-2xs'
                }`}
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  <button
                    type="button"
                    className="mt-0.5 text-muted-foreground group-hover:text-primary transition-colors shrink-0"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Circle className="w-4 h-4" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-medium leading-tight ${
                        isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                      }`}
                    >
                      {item.title}
                    </p>
                    {item.desc && (
                      <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug truncate">
                        {item.desc}
                      </p>
                    )}
                  </div>
                </div>

                {(item.target_url || item.link) && (
                  <a
                    href={item.target_url || item.link}
                    target={
                      (item.target_url || item.link || '').startsWith('http') ? '_blank' : '_self'
                    }
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline shrink-0 p-1 rounded-md hover:bg-primary/10 transition-colors"
                  >
                    Acessar <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Banner / CTA Promocional Integrado */}
      {config.promo_banner_text && (
        <div className="mt-4 p-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-rose-500/10 to-purple-500/10 border border-amber-200/80 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <p className="text-xs font-medium text-foreground">{config.promo_banner_text}</p>
          </div>
          {config.promo_cta_text && config.promo_cta_url && (
            <Button
              asChild
              size="sm"
              className="h-7 text-xs bg-gradient-to-r from-amber-600 to-rose-600 hover:from-amber-700 hover:to-rose-700 text-white shadow-xs font-semibold"
            >
              <a
                href={config.promo_cta_url}
                target={config.promo_cta_url.startsWith('http') ? '_blank' : '_self'}
                rel="noreferrer"
              >
                {config.promo_cta_text} <ChevronRight className="w-3 h-3 ml-1" />
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
