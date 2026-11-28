import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw, Lock } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { getPortalConfig } from '@/services/portalConfigService'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { getUserPermissions, type UserRecord } from '@/lib/roles'
import { useToast } from '@/hooks/use-toast'

interface MetaAdsPortalConfig {
  enabled?: boolean
  ad_account_id?: string
  account_id?: string
  campaign_id?: string
  pixel_id?: string
  campaigns?: Array<{ id?: string; name?: string }>
}

interface MetaAdsSnapshot {
  generated_at: string
  portal_config: {
    ad_account_id: string
    campaign_id: string
    pixel_id: string
    enabled: boolean
  }
  tracked_events: Array<{ event: string; created_at: string }>
}

/**
 * Estrutura de dados de Facebook/Meta Ads no tracker da gestão, espelhando o
 * Google Ads Tracker: mesmo gate por perfil (admin_master/vendedor/professor),
 * campos de ID da conta/campanha e métricas (impressions, clicks, spend,
 * conversions) — SEM mock: quando não há dados reais, mostra vazio honesto.
 */
export function FacebookAdsTrackerSection({ user }: { user: UserRecord | null }) {
  const perms = getUserPermissions(user)
  const canViewAds = perms.isAdminMaster || perms.isVendedor || perms.isProfessor
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [snapshot, setSnapshot] = useState<MetaAdsSnapshot | null>(null)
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
      // 1) Config real do portal — chaves usadas pelas integrações Meta/Facebook
      let metaConfig: MetaAdsPortalConfig | null = null
      try {
        const portal = await getPortalConfig()
        metaConfig =
          ((portal as any).meta_ads as MetaAdsPortalConfig | undefined) ??
          ((portal as any).facebook_ads as MetaAdsPortalConfig | undefined) ??
          null
      } catch {
        metaConfig = null
      }

      // 2) Eventos reais de conversão Meta (coleção central_post_events) — vazio honesto
      let trackedEvents: Array<{ event: string; created_at: string }> = []
      try {
        const list = await pb.collection('central_post_events').getList(1, 25, {
          filter: `event_type='meta_ads_conversion'`,
          sort: '-created',
          requestKey: null,
        })
        trackedEvents = list.items.map((it: any) => ({
          event: String(it?.label || it?.event_type || 'meta_ads_conversion'),
          created_at: String(it?.created || ''),
        }))
      } catch {
        trackedEvents = []
      }

      const adAccountId = String(metaConfig?.ad_account_id || metaConfig?.account_id || '')
      const campaignId = String(metaConfig?.campaign_id || '')
      const pixelId = String(metaConfig?.pixel_id || '')
      const enabled = Boolean(metaConfig?.enabled && (adAccountId || pixelId))

      setSnapshot({
        generated_at: new Date().toISOString(),
        portal_config: {
          ad_account_id: adAccountId,
          campaign_id: campaignId,
          pixel_id: pixelId,
          enabled,
        },
        tracked_events: trackedEvents,
      })
    } catch (e: any) {
      if (!mountedRef.current) return
      setError(e?.message || 'Erro ao carregar dados de Facebook/Meta Ads')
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
          description="O painel de Facebook/Meta Ads do tracker está disponível apenas para Admin Master e Vendedor."
        />
      </div>
    )
  }

  const pc = snapshot?.portal_config
  const isConfigured = Boolean(pc && (pc.ad_account_id || pc.pixel_id))

  const metrics: Array<{ key: string; label: string; value: number | null }> = [
    { key: 'impressions', label: 'Impressions', value: null },
    { key: 'clicks', label: 'Clicks', value: null },
    { key: 'spend', label: 'Spend (R$)', value: null },
    { key: 'conversions', label: 'Conversions', value: null },
  ]

  return (
    <section
      className="rounded-2xl border border-sky-100 dark:border-sky-900/40 bg-card p-5 sm:p-6 space-y-5"
      aria-label="Facebook/Meta Ads — tracker de campanhas"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h3 className="text-base font-black text-foreground flex items-center gap-2">
            📣 Facebook/Meta Ads — Tracker de Campanhas
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Estrutura de dados Meta Ads espelhando o tracker de Google Ads, gated por perfil. Sem
            dados mock: métricas só aparecem com dados reais da conta.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            load()
            toast({ description: 'Dados de Facebook/Meta Ads atualizados.' })
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:underline"
          aria-label="Recarregar dados de Facebook Ads"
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
          <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
          <span className="ml-2 text-xs text-muted-foreground">Carregando dados do tracker…</span>
        </div>
      ) : error && !snapshot ? (
        <EmptyState
          icon={<Lock className="h-8 w-8 text-rose-500" />}
          title="Não foi possível carregar"
          description={error}
        />
      ) : !isConfigured ? (
        <EmptyState
          icon={<Lock className="h-8 w-8 text-muted-foreground" />}
          title="Facebook/Meta Ads não configurado"
          description="Defina o ID da conta de anúncios e o Pixel nas configurações de integrações Meta Ads do portal para ativar o rastreamento real."
        />
      ) : (
        <div className="space-y-5">
          {/* Config atual */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border bg-muted/20 p-3.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                ID da conta
              </span>
              <span className="text-sm font-mono font-bold text-foreground break-all">
                {pc?.ad_account_id || '—'}
              </span>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                ID da campanha
              </span>
              <span className="text-sm font-mono font-bold text-foreground break-all">
                {pc?.campaign_id || '—'}
              </span>
            </div>
            <div className="rounded-xl border bg-muted/20 p-3.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Pixel
              </span>
              <span className="text-sm font-mono font-bold text-foreground break-all">
                {pc?.pixel_id || '—'}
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
          </div>

          {/* Métricas — vazio honesto até existirem dados reais da API Meta */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Métricas da campanha (impressions · clicks · spend · conversions)
            </h4>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {metrics.map((m) => (
                <div
                  key={m.key}
                  className="rounded-2xl border border-dashed bg-sky-500/5 p-4 text-center"
                >
                  <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    {m.label}
                  </span>
                  <span className="block text-xl font-black text-muted-foreground/60">—</span>
                  <span className="block text-[10px] text-muted-foreground">
                    Sem dados reais ainda
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              As métricas reais (impressions, clicks, spend, conversions) aparecem aqui quando a
              integração com a Meta Marketing API estiver conectada e sincronizando dados. Nenhum
              número é inventado neste painel.
            </p>
          </div>

          {/* Eventos de conversão reais */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Conversões recentes (central_post_events)
            </h4>
            {snapshot && snapshot.tracked_events.length === 0 ? (
              <EmptyState
                icon={<Lock className="h-6 w-6 text-muted-foreground" />}
                title="Sem conversões registradas ainda"
                description="Quando eventos de conversão do Meta Ads forem registrados, aparecem aqui."
              />
            ) : (
              <ul className="space-y-1.5">
                {snapshot?.tracked_events.map((c, i) => (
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

export default FacebookAdsTrackerSection
