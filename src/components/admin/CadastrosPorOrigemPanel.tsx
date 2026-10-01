import React, { useEffect, useMemo, useState } from 'react'
import { TrendingUp, Users, Clock, RefreshCw, Calendar } from 'lucide-react'
import { Surface, EmptyState } from '@/components/community/CommunityUI'
import { listSignupTracking, type SignupTrackingRecord } from '@/services/community'

interface CadastrosPorOrigemPanelProps {
  /** Período de análise em dias */
  defaultDays?: number
}

interface SourceGroup {
  source: string
  count: number
  percent: number
  lastAt: string
  items: SignupTrackingRecord[]
}

export const CadastrosPorOrigemPanel: React.FC<CadastrosPorOrigemPanelProps> = ({
  defaultDays = 30,
}) => {
  const [records, setRecords] = useState<SignupTrackingRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [periodDays, setPeriodDays] = useState<number>(defaultDays)

  const load = async (days: number) => {
    try {
      setLoading(true)
      const data = await listSignupTracking(days)
      setRecords(data)
    } catch (err) {
      console.warn('Erro ao carregar cadastros por origem:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load(periodDays)
  }, [periodDays])

  const grouped: SourceGroup[] = useMemo(() => {
    const map = new Map<string, SourceGroup>()
    records.forEach((r) => {
      const key = r.source || 'Direto'
      const current = map.get(key) || {
        source: key,
        count: 0,
        percent: 0,
        lastAt: '',
        items: [],
      }
      current.count++
      if (!current.lastAt || r.created > current.lastAt) current.lastAt = r.created
      current.items.push(r)
      map.set(key, current)
    })
    const list = Array.from(map.values())
    const total = list.reduce((acc, cur) => acc + cur.count, 0) || 1
    return list
      .map((g) => ({ ...g, percent: Math.round((g.count / total) * 100) }))
      .sort((a, b) => b.count - a.count)
  }, [records])

  const totalPeriod = records.length
  const topSource = grouped[0]
  const lastSignup = records[0]

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Surface key={i} className="p-5 animate-pulse bg-muted/40 h-32">
            <div className="h-full w-full" />
          </Surface>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Filtro de Período */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-black tracking-tight">Cadastros por Origem</h3>
          <p className="text-xs text-muted-foreground">
            Canais de aquisição, campanhas UTM e páginas de referência.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={periodDays}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
          >
            <option value={7}>Últimos 7 dias</option>
            <option value={30}>Últimos 30 dias</option>
            <option value={90}>Últimos 90 dias</option>
          </select>
          <button
            type="button"
            onClick={() => void load(periodDays)}
            className="h-9 w-9 grid place-items-center rounded-xl border border-input bg-background hover:bg-violet-50 transition"
            title="Atualizar dados"
          >
            <RefreshCw className="h-4 w-4 text-violet-600" />
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Surface className="p-5 border border-violet-100 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-violet-700">
            <Users className="h-4 w-4" />
            Total de Cadastros
          </div>
          <p className="text-3xl font-black tracking-tight">{totalPeriod}</p>
          <p className="text-[11px] text-muted-foreground">No período de {periodDays} dias</p>
        </Surface>

        <Surface className="p-5 border border-emerald-100 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <TrendingUp className="h-4 w-4" />
            Top Canal de Aquisição
          </div>
          <p className="text-xl font-black tracking-tight truncate">
            {topSource ? topSource.source : '—'}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {topSource
              ? `${topSource.count} cadastros (${topSource.percent}% do total)`
              : 'Nenhum cadastro registrado'}
          </p>
        </Surface>

        <Surface className="p-5 border border-amber-100 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Clock className="h-4 w-4" />
            Último Cadastro
          </div>
          <p className="text-sm font-black tracking-tight truncate">
            {lastSignup ? lastSignup.user_name || lastSignup.user_email || 'Anônimo' : '—'}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {lastSignup
              ? `${lastSignup.source} · ${new Date(lastSignup.created).toLocaleString('pt-BR')}`
              : 'Sem registros ainda'}
          </p>
        </Surface>
      </div>

      {/* Tabela Agrupada por Source */}
      <Surface className="overflow-hidden border border-neutral-200">
        <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-neutral-800">
            Canais de Origem
          </h4>
          <span className="text-[11px] text-muted-foreground">{grouped.length} canais</span>
        </div>
        {grouped.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Nenhum cadastro no período"
              description="Assim que novos alunos se cadastrarem, a origem aparecerá aqui automaticamente."
            />
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {grouped.map((g) => (
              <div
                key={g.source}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-violet-50/40 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-violet-100 text-violet-700 grid place-items-center text-[11px] font-black shrink-0">
                    {g.source.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-black text-neutral-900 truncate">{g.source}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Último: {g.lastAt ? new Date(g.lastAt).toLocaleDateString('pt-BR') : '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-24 h-1.5 rounded-full bg-neutral-100 overflow-hidden hidden sm:block">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-600"
                      style={{ width: `${g.percent}%` }}
                    />
                  </div>
                  <span className="text-xs font-black text-neutral-900 w-8 text-right">
                    {g.count}
                  </span>
                  <span className="text-[11px] font-bold text-violet-600 w-10 text-right">
                    {g.percent}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Surface>

      {/* Lista Detalhada dos Cadastros */}
      <Surface className="overflow-hidden border border-neutral-200">
        <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-neutral-800">
            Cadastros Detalhados
          </h4>
          <span className="text-[11px] text-muted-foreground">{records.length} registros</span>
        </div>
        {records.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Sem registros detalhados"
              description="Nenhum cadastro com origem capturada nos últimos dias."
            />
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 max-h-96 overflow-y-auto">
            {records.map((r) => (
              <div
                key={r.id}
                className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-violet-50/30 transition"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-neutral-900 truncate">
                    {r.user_name || r.user_email || 'Anônimo'}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {r.user_email || '—'} · origem: {r.origin_path || '—'}
                  </p>
                  {r.referrer && (
                    <p className="text-[10px] text-neutral-400 truncate">referrer: {r.referrer}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {r.utm_campaign && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {r.utm_campaign}
                    </span>
                  )}
                  {r.utm_source && (
                    <span className="text-[10px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full border border-violet-200">
                      {r.utm_source}
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-neutral-700 bg-neutral-100 px-2 py-0.5 rounded-full">
                    {r.source}
                  </span>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1 hidden sm:flex">
                    <Calendar className="h-3 w-3" />
                    {new Date(r.created).toLocaleDateString('pt-BR')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Surface>
    </div>
  )
}

export default CadastrosPorOrigemPanel
