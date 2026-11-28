import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw, Filter, TrendingUp, Users, Target, Percent } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { getUserPermissions, type UserRecord } from '@/lib/roles'

interface CrmLead {
  id: string
  name?: string
  email?: string
  status?: string
  stage?: string
  value?: number
  created: string
  expand?: {
    user?: { id: string; name?: string; email?: string }
  }
}

interface FunnelStep {
  key: string
  label: string
  desc: string
  count: number
  icon: React.ComponentType<{ className?: string }>
  barClass: string
}

const STAGE_KEYS = ['novo', 'contato', 'proposta', 'negociacao', 'ganho'] as const

const STAGE_LABELS: Record<string, string> = {
  novo: 'Novo',
  contato: 'Contato',
  proposta: 'Proposta',
  negociacao: 'Negociação',
  ganho: 'Ganho',
}

const STATUS_LABELS: Record<string, string> = {
  novo: 'Novo',
  contacted: 'Contactado',
  qualified: 'Qualificado',
  proposal: 'Proposta',
  negotiation: 'Negociação',
  won: 'Ganho',
  lost: 'Perdido',
}

const norm = (v: unknown): string =>
  String(v || '')
    .toLowerCase()
    .replace(/\s+/g, '_')

/**
 * Funil de Vendas refinado — /gestao aba `funil-conversao`.
 * Lê leads REAIS da coleção `crm_leads` (nada inventado), empilha as etapas em
 * barras proporcionais e mostra EmptyState elegante quando não há leads.
 */
export function SalesFunnelRefinedSection({ user }: { user: UserRecord | null }) {
  const perms = getUserPermissions(user)
  const canView = perms.isAdminMaster || perms.isVendedor || perms.isProfessor

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leads, setLeads] = useState<CrmLead[]>([])
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async () => {
    if (!user || !canView) return
    setLoading(true)
    setError(null)
    try {
      const list = await pb.collection('crm_leads').getFullList({
        sort: '-created',
        requestKey: null,
      })
      if (!mountedRef.current) return
      setLeads((list as unknown as CrmLead[]) || [])
    } catch (e: any) {
      if (!mountedRef.current) return
      // 404 / coleção vazia → vazio honesto, não erro fatal
      setLeads([])
      setError(null)
    }
  }, [user, canView])

  useEffect(() => {
    load()
  }, [load])

  if (!user) return null

  if (!canView) {
    return (
      <EmptyState
        icon={<Users className="h-8 w-8 text-muted-foreground" />}
        title="Acesso restrito"
        description="O funil de vendas está disponível para Admin Master e Vendedor."
      />
    )
  }

  const byStage: Record<string, number> = {}
  for (const l of leads) {
    const raw = norm(l.status) || norm(l.stage) || 'novo'
    const key = STAGE_KEYS.includes(raw as (typeof STAGE_KEYS)[number]) ? raw : normalizeStage(raw)
    byStage[key] = (byStage[key] || 0) + 1
  }

  const steps: FunnelStep[] = [
    {
      key: 'top',
      label: 'Leads totais',
      desc: 'Todos os registros de crm_leads',
      count: leads.length,
      icon: Users,
      barClass: 'from-sky-500 to-sky-400',
    },
    {
      key: 'contato',
      label: 'Em contato',
      desc: 'Contatados ou qualificados',
      count: (byStage['contato'] || 0) + (byStage['qualificado'] || 0),
      icon: Target,
      barClass: 'from-violet-500 to-violet-400',
    },
    {
      key: 'proposta',
      label: 'Proposta/Negociação',
      desc: 'Proposta enviada ou em negociação',
      count: (byStage['proposta'] || 0) + (byStage['negociacao'] || 0),
      icon: Percent,
      barClass: 'from-amber-500 to-amber-400',
    },
    {
      key: 'ganho',
      label: 'Ganhos',
      desc: 'Leads convertidos em cliente',
      count: byStage['ganho'] || 0,
      icon: TrendingUp,
      barClass: 'from-emerald-500 to-emerald-400',
    },
  ]

  const maxCount = Math.max(1, ...steps.map((s) => s.count))
  const convRate = leads.length > 0 ? Math.round(((byStage['ganho'] || 0) / leads.length) * 100) : 0

  return (
    <section
      className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-card p-5 sm:p-6 space-y-5"
      aria-label="Funil de vendas refinado"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h3 className="text-base font-black text-foreground flex items-center gap-2">
            🎯 Funil de Vendas — Etapas Empilhadas
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Leitura real de <code className="font-mono text-[10px]">crm_leads</code> — barras
            proporcionais por etapa. Nenhum número é inventado.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline min-h-[44px]"
          aria-label="Recarregar funil de vendas"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Recarregar
        </button>
      </div>

      {loading && leads.length === 0 ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
          <span className="ml-2 text-xs text-muted-foreground">Carregando leads…</span>
        </div>
      ) : leads.length === 0 ? (
        <EmptyState
          icon={<Filter className="h-8 w-8 text-muted-foreground" />}
          title="Nenhum lead no funil ainda"
          description="Quando leads forem registrados na coleção crm_leads, as etapas do funil aparecem aqui com contagens reais."
        />
      ) : (
        <div className="space-y-5">
          {/* Barras empilhadas proporcionais por etapa */}
          <div className="space-y-3">
            {steps.map((s, i) => {
              const pct = Math.round((s.count / maxCount) * 100)
              const stepConv =
                i === 0
                  ? 100
                  : steps[i - 1].count > 0
                    ? Math.round((s.count / steps[i - 1].count) * 100)
                    : 0
              const Icon = s.icon
              return (
                <div key={s.key} className="rounded-2xl border bg-background p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr ${s.barClass} text-white`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-sm font-black text-foreground block truncate">
                          {s.label}
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate block">
                          {s.desc}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="block text-xl font-black text-foreground tabular-nums">
                        {s.count}
                      </span>
                      {i > 0 && (
                        <span className="text-[10px] font-bold text-muted-foreground">
                          {stepConv}% da etapa anterior
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden" role="presentation">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${s.barClass} transition-all motion-reduce:transition-none`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Resumo */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-muted/20 p-3.5">
            <span className="text-xs font-bold text-foreground">
              Taxa de conversão do funil: <strong className="text-emerald-600">{convRate}%</strong>
            </span>
            <span className="text-[11px] text-muted-foreground">
              ({byStage['ganho'] || 0} ganhos de {leads.length} leads)
            </span>
          </div>

          {/* Distribuição crua por status — transparência dos dados reais */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Distribuição por status
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(byStage).map(([k, n]) => (
                <span
                  key={k}
                  className="rounded-full border bg-background px-2.5 py-1 text-[11px] font-bold text-foreground"
                >
                  {STATUS_LABELS[k] || k}: {n}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function normalizeStage(raw: string): string {
  if (['won', 'fechado', 'convertido', 'cliente'].includes(raw)) return 'ganho'
  if (['contacted', 'contatado'].includes(raw)) return 'contato'
  if (['qualified', 'qualificado'].includes(raw)) return 'qualificado'
  if (['proposal', 'proposta_enviada'].includes(raw)) return 'proposta'
  if (['negotiation', 'em_negociacao'].includes(raw)) return 'negociacao'
  if (['lost', 'perdido'].includes(raw)) return 'perdido'
  return 'novo'
}

export default SalesFunnelRefinedSection
