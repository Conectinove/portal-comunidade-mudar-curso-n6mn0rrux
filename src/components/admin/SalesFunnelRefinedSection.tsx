import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, RefreshCw, TrendingUp, Users, Award, Lock } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { getUserPermissions, type UserRecord } from '@/lib/roles'
import { useToast } from '@/hooks/use-toast'

interface CrmLeadRecord {
  id: string
  name?: string
  email?: string
  phone?: string
  course?: string
  course_name?: string
  status?: string
  stage?: string
  source?: string
  origin?: string
  value?: number
  created?: string
  updated?: string
  [k: string]: any
}

interface FunnelStageDef {
  key: string
  label: string
  /** predicates sobre o lead cru */
  match: (l: CrmLeadRecord) => boolean
}

const FUNNEL_STAGES: FunnelStageDef[] = [
  {
    key: 'novo',
    label: 'Novos leads',
    match: (l) =>
      ['novo', 'new', 'lead', ''].includes(String(l.status || l.stage || '').toLowerCase()),
  },
  {
    key: 'contato',
    label: 'Em contato',
    match: (l) =>
      ['contato', 'contact', 'contatado', 'in_progress', 'em_andamento'].includes(
        String(l.status || l.stage || '').toLowerCase(),
      ),
  },
  {
    key: 'proposta',
    label: 'Proposta enviada',
    match: (l) =>
      ['proposta', 'proposal', 'qualificado', 'qualified'].includes(
        String(l.status || l.stage || '').toLowerCase(),
      ),
  },
  {
    key: 'fechado',
    label: 'Matrícula / Fechado',
    match: (l) =>
      ['fechado', 'won', 'matriculado', 'convertido', 'closed'].includes(
        String(l.status || l.stage || '').toLowerCase(),
      ),
  },
]

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/**
 * Funil de vendas refinado lendo leads REAIS da coleção crm_leads.
 * Sem dados inventados: sem leads reais, mostra vazio honesto.
 */
export function SalesFunnelRefinedSection({ user }: { user: UserRecord | null }) {
  const perms = getUserPermissions(user)
  const canView = perms.isAdminMaster || perms.isVendedor || perms.isProfessor
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [leads, setLeads] = useState<CrmLeadRecord[]>([])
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
      const all: CrmLeadRecord[] = []
      let page = 1
      const perPage = 200
      // paginação completa de crm_leads (dados reais)
      for (;;) {
        const res = await pb.collection('crm_leads').getList(page, perPage, {
          sort: '-created',
          requestKey: null,
        })
        all.push(...(res.items as unknown as CrmLeadRecord[]))
        if (page >= res.totalPages || res.items.length === 0) break
        page += 1
      }
      if (mountedRef.current) setLeads(all)
    } catch (e: any) {
      if (!mountedRef.current) return
      setError(e?.message || 'Erro ao carregar leads de crm_leads')
      setLeads([])
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [user, canView])

  useEffect(() => {
    load()
  }, [load])

  const stats = useMemo(() => {
    const total = leads.length
    const stageCounts = FUNNEL_STAGES.map((s) => ({
      ...s,
      count: leads.filter((l) => s.match(l)).length,
    }))
    const won = stageCounts[stageCounts.length - 1]?.count ?? 0
    const pipelineValue = leads.reduce((acc, l) => acc + (Number(l.value) || 0), 0)
    const wonValue = leads
      .filter((l) => FUNNEL_STAGES[FUNNEL_STAGES.length - 1].match(l))
      .reduce((acc, l) => acc + (Number(l.value) || 0), 0)
    const conversionRate = total > 0 ? (won / total) * 100 : 0
    return { total, stageCounts, won, pipelineValue, wonValue, conversionRate }
  }, [leads])

  const bySource = useMemo(() => {
    const map = new Map<string, number>()
    leads.forEach((l) => {
      const src = String(l.source || l.origin || 'não informado')
      map.set(src, (map.get(src) || 0) + 1)
    })
    return Array.from(map.entries())
      .map(([source, count]) => ({ source, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  }, [leads])

  if (!user) return null

  if (!canView) {
    return (
      <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/60 dark:bg-rose-950/20 p-6">
        <EmptyState
          icon={<Lock className="h-8 w-8 text-rose-500" />}
          title="Acesso restrito"
          description="O funil de vendas é restrito a Admin Master e Vendedor."
        />
      </div>
    )
  }

  const maxCount = Math.max(1, ...stats.stageCounts.map((s) => s.count))

  return (
    <section
      className="rounded-2xl border border-indigo-100 dark:border-indigo-900/40 bg-card p-5 sm:p-6 space-y-5"
      aria-label="Funil de vendas — dados reais de crm_leads"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h3 className="text-base font-black text-foreground flex items-center gap-2">
            🧲 Funil de Vendas — Leads Reais (crm_leads)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Visual refinado dos leads reais da coleção crm_leads. Sem mock: quando não há leads,
            mostra vazio honesto.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            load()
            toast({ description: 'Leads recarregados.' })
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline"
          aria-label="Recarregar leads"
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
          <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
          <span className="ml-2 text-xs text-muted-foreground">Carregando leads…</span>
        </div>
      ) : error ? (
        <EmptyState
          icon={<Lock className="h-8 w-8 text-rose-500" />}
          title="Não foi possível carregar os leads"
          description={error}
        />
      ) : stats.total === 0 ? (
        <EmptyState
          icon={<Users className="h-8 w-8 text-indigo-400" />}
          title="Nenhum lead no funil"
          description="Não há leads registrados em crm_leads ainda. Leads capturados pelo site, popups ou integrações aparecerão aqui automaticamente."
        />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border bg-gradient-to-br from-indigo-500/10 to-transparent p-4">
              <Users className="h-4 w-4 text-indigo-500 mb-2" />
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Leads totais
              </span>
              <span className="text-2xl font-black text-foreground">{stats.total}</span>
            </div>
            <div className="rounded-2xl border bg-gradient-to-br from-emerald-500/10 to-transparent p-4">
              <Award className="h-4 w-4 text-emerald-500 mb-2" />
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Matrículas (fechados)
              </span>
              <span className="text-2xl font-black text-foreground">{stats.won}</span>
            </div>
            <div className="rounded-2xl border bg-gradient-to-br from-blue-500/10 to-transparent p-4">
              <TrendingUp className="h-4 w-4 text-blue-500 mb-2" />
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Taxa de conversão
              </span>
              <span className="text-2xl font-black text-foreground">
                {stats.conversionRate.toFixed(1)}%
              </span>
            </div>
            <div className="rounded-2xl border bg-gradient-to-br from-amber-500/10 to-transparent p-4">
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground mt-5">
                Valor em pipeline
              </span>
              <span className="text-xl font-black text-foreground">
                {currency.format(stats.pipelineValue)}
              </span>
            </div>
          </div>

          {/* Barras do funil */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Estágios do funil
            </h4>
            {stats.stageCounts.map((s, i) => {
              const pct = stats.total > 0 ? (s.count / stats.total) * 100 : 0
              const widthPct = (s.count / maxCount) * 100
              const prev = i > 0 ? stats.stageCounts[i - 1].count : null
              const stepRate = prev && prev > 0 ? (s.count / prev) * 100 : null
              const colors = ['bg-sky-500', 'bg-indigo-500', 'bg-violet-500', 'bg-emerald-500']
              return (
                <div key={s.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">{s.label}</span>
                    <span className="text-muted-foreground font-mono">
                      {s.count} · {pct.toFixed(1)}%
                      {stepRate !== null && ` · ${stepRate.toFixed(0)}% da etapa anterior`}
                    </span>
                  </div>
                  <div className="h-7 rounded-xl bg-muted/40 overflow-hidden">
                    <div
                      className={`h-full rounded-xl ${colors[i % colors.length]} transition-all duration-500`}
                      style={{ width: `${Math.max(widthPct, s.count > 0 ? 4 : 0)}%` }}
                      role="presentation"
                    />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Origem */}
          {bySource.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Leads por origem
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {bySource.map((s) => (
                  <div key={s.source} className="rounded-xl border bg-background p-2.5 text-center">
                    <span className="block text-lg font-black text-foreground">{s.count}</span>
                    <span
                      className="block text-[10px] text-muted-foreground font-bold truncate"
                      title={s.source}
                    >
                      {s.source}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Últimos leads */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              Últimos leads
            </h4>
            <ul className="divide-y divide-border/60 rounded-xl border">
              {leads.slice(0, 8).map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 p-2.5 text-xs">
                  <div className="min-w-0">
                    <span className="block font-bold text-foreground truncate">
                      {l.name || l.email || l.phone || 'Lead sem identificação'}
                    </span>
                    <span className="block text-[10px] text-muted-foreground truncate">
                      {[l.email, l.phone, l.course_name || l.course].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <span className="block text-[10px] font-black uppercase text-indigo-600 dark:text-indigo-400">
                      {String(l.status || l.stage || 'novo')}
                    </span>
                    <span className="block text-[10px] text-muted-foreground font-mono">
                      {l.created ? new Date(l.created).toLocaleDateString('pt-BR') : '—'}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  )
}

export default SalesFunnelRefinedSection
