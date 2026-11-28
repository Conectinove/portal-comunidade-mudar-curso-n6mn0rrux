import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, RefreshCw, Lock } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { getUserPermissions, type UserRecord } from '@/lib/roles'
import { useToast } from '@/hooks/use-toast'

interface AdsPortalConfig {
  ads_conversion_id?: string
  enabled?: boolean
  labels?: Record<string, string>
}

interface GoogleAdsTrackerSnapshot {
  generated_at: string
  portal_config: {
    ads_conversion_id: string
    enabled: boolean
    labels_configured: number
  }
  script_injection: {
    active: boolean
    loader_name: string
  }
  tracked_events: Array<{
    label: string
    event: string
    fired_by: string
  }>
  recent_conversions: Array<{
    event: string
    created_at: string
  }>
}

/**
 * Estrutura de dados de Google Ads no tracker/analytics da gestão.
 * - Gate por permissão: admin_master vê tudo; professor/vendedor autenticado
 *   vê painel de leitura; demais perfis veem bloqueio.
 * - Sem mock: dados vêm da config real do portal (portal_config) e da coleção
 *   central_post_events quando existir registros de conversão.
 */
export function GoogleAdsTrackerSection({ user }: { user: UserRecord | null }) {
  const perms = getUserPermissions(user)
  const canViewAds = perms.isAdminMaster || perms.isVendedor || perms.isProfessor
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [config, setConfig] = useState<AdsPortalConfig | null>(null)
  const [snapshot, setSnapshot] = useState<GoogleAdsTrackerSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async () => {
    if (!user || !canViewAds) return
    setLoading(true)
    setError(null)
    try {
      // 1) Config real do portal (mesma fonte do AnalyticsScriptInjector)
      let adsConfig: AdsPortalConfig | null = null
      try {
        const res = await pb.send<AdsPortalConfig | { google_ads?: AdsPortalConfig }>(
          '/api/v1/portais/config-analytics',
          { method: 'GET' },
        )
        const payload = res as { google_ads?: AdsPortalConfig } & Partial<AdsPortalConfig>
        adsConfig = (payload.google_ads ?? payload) as AdsPortalConfig
      } catch {
        adsConfig = null
      }

      // 2) Conversões recentes reais (coleção central_post_events) — vazio honesto
      let recentConversions: Array<{ event: string; created_at: string }> = []
      try {
        const list = await pb.collection('central_post_events').getList(1, 25, {
          filter: `event_type='ads_conversion'`,
          sort: '-created',
          requestKey: null,
        })
        recentConversions = list.items.map((it: any) => ({
          event: String(it?.label || it?.event_type || 'ads_conversion'),
          created_at: String(it?.created || ''),
        }))
      } catch {
        recentConversions = []
      }

      const adsConversionId = String(adsConfig?.ads_conversion_id || '')
      const adsEnabled = Boolean(adsConfig?.enabled && adsConversionId)
      const labels = adsConfig?.labels || {}
      const labelsConfigured = Object.values(labels).filter((v) =>
        Boolean(v && String(v).trim()),
      ).length

      const snap: GoogleAdsTrackerSnapshot = {
        generated_at: new Date().toISOString(),
        portal_config: {
          ads_conversion_id: adsConversionId,
          enabled: adsEnabled,
          labels_configured: labelsConfigured,
        },
        script_injection: {
          active: adsEnabled,
          loader_name: 'AnalyticsScriptInjector',
        },
        tracked_events: Object.entries(labels)
          .filter(([, v]) => Boolean(v && String(v).trim()))
          .map(([k, v]) => ({ label: String(v), event: k, fired_by: 'gtag' })),
        recent_conversions: recentConversions,
      }

      setConfig(adsConfig)
      setSnapshot(snap)
    } catch (e: any) {
      if (!mountedRef.current) return
      setError(e?.message || 'Erro ao carregar dados de Google Ads')
      setSnapshot(null)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [user, canViewAds])

  useEffect(() => {
    load()
  }, [load])

  if (!user) return null

  if (!canViewAds) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-6">
        <EmptyState
          icon={<Lock className="h-8 w-8 text-amber-500" />}
          title="Acesso restrito"
          desc="O painel de Google Ads do tracker está disponível apenas para Admin Master e Vendedor."
        />
      </div>
    )
  }

  const pc = snapshot?.portal_config
  const isConfigured = Boolean(pc?.ads_conversion_id)

  return (
    <section
      className="rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-card p-5 sm:p-6 space-y-5"
      aria-label="Google Ads — tracker de conversões"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h3 className="text-base font-black text-foreground flex items-center gap-2">
            🎯 Google Ads — Tracker de Conversões
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Estrutura de dados de conversões Google Ads no analytics existente, gated por perfil.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            load()
            toast({ description: 'Dados de Google Ads atualizados.' })
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
          aria-label="Recarregar dados de Google Ads"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Recarregar
        </button>
      </div>

      {loading && !snapshot ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
          <span className="ml-2 text-xs text-muted-foreground">Carregando dados do tracker…</span>
        </div>
      ) : error && !snapshot ? (
        <EmptyState
          icon={<Lock className="h-8 w-8 text-rose-500" />}
          title="Não foi possível carregar"
          desc={error}
        />
      ) : !isConfigured ? (
        <EmptyState
          icon={<Lock className="h-8 w-8 text-muted-foreground" />}
          title="Google Ads não configurado"
          desc="Defina o ID de Conversão (AW-XXXXX) e os rótulos nas Configurações do Portal para ativar o rastreamento real."
        />
      ) : (
        <div className="space-y-5">
          {/* Config atual */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border bg-muted/20 p-3.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                ID de Conversão
              </span>
              <span className="text-sm font-mono font-bold text-foreground break-all">
                {pc?.ads_conversion_id || '—'}
              </span>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Status
              </span>
              <span
                className={`text-sm font-black ${
                  pc?.enabled ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {pc?.enabled ? 'Ativo' : 'Inativo'}
              </span>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Rótulos configurados
              </span>
              <span className="text-sm font-black text-foreground">
                {snapshot?.portal_config.labels_configured ?? 0}
              </span>
            </div>
          </div>

          {/* Eventos rastreados */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Eventos de conversão configurados
            </h4>
            {snapshot?.tracked_events.length === 0 ? (
              <EmptyState
                icon={<Lock className="h-6 w-6 text-muted-foreground" />}
                title="Nenhum rótulo de conversão"
                desc="Configure os rótulos de conversão (purchase, sign_up, etc.) no painel de Google Ads."
              />
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {snapshot?.tracked_events.map((ev) => (
                  <li
                    key={`${ev.event}-${ev.label}`}
                    className="rounded-xl border bg-background p-2.5 text-xs space-y-0.5"
                  >
                    <span className="block font-bold text-foreground">{ev.event}</span>
                    <span className="block font-mono text-[10px] text-muted-foreground break-all">
                      {ev.label}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Conversões recentes reais */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-blue-700 dark:text-blue-300">
              Conversões recentes (central_post_events)
            </h4>
            {snapshot?.recent_conversions.length === 0 ? (
              <EmptyState
                icon={<Lock className="h-6 w-6 text-muted-foreground" />}
                title="Sem conversões registradas ainda"
                desc="Quando eventos de conversão do Google Ads forem registrados, aparecem aqui."
              />
            ) : (
              <ul className="space-y-1.5">
                {snapshot?.recent_conversions.map((c, i) => (
                  <li
                    key={`${c.created_at}-${i}`}
                    className="flex items-center justify-between rounded-xl border bg-background p-2.5 text-xs"
                  >
                    <span className="font-bold text-foreground">{c.event}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {c.created_at}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  )
}

export default GoogleAdsTrackerSection
