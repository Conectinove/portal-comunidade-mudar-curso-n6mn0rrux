import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/hooks/use-toast'
import { multiPlatformAdsService, MultiPlatformAdConfig } from '@/services/multiPlatformAdsService'
import { validateAdId } from '@/lib/adIdValidators'
import {
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Share2,
  Globe,
  ShieldCheck,
  HelpCircle,
} from 'lucide-react'

export const MultiPlatformAdsSettingsCard: React.FC = () => {
  const [config, setConfig] = useState<MultiPlatformAdConfig>({
    google_ads_conversion_id: '',
    facebook_pixel_id: '',
    tiktok_pixel_id: '',
    linkedin_partner_id: '',
    tiktok_conversion_token: '',
    linkedin_conversion_id: '',
    pinterest_tag_id: '',
    snapchat_pixel_id: '',
    twitter_pixel_id: '',
    bing_uet_id: '',
    enabled: true,
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let mounted = true
    multiPlatformAdsService.getConfig().then((cfg) => {
      if (mounted) {
        setConfig(cfg)
        setLoading(false)
      }
    })
    return () => {
      mounted = false
    }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await multiPlatformAdsService.saveConfig(config)
      if (res.success) {
        toast({
          title: 'Plataformas de Anúncios configuradas com sucesso!',
          description: 'Os scripts de rastreamento serão aplicados automaticamente.',
        })
      } else {
        toast({
          title: 'Aviso',
          description: 'Erro ao salvar no banco. Configurações guardadas em cache local.',
          variant: 'destructive',
        })
      }
    } catch {
      toast({
        title: 'Erro',
        description: 'Falha de conexão ao salvar configurações de anúncios.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const activeCount = [
    Boolean(config.google_ads_conversion_id?.trim()),
    Boolean(config.facebook_pixel_id?.trim()),
    Boolean(config.tiktok_pixel_id?.trim()),
    Boolean(config.linkedin_partner_id?.trim()),
    Boolean(config.pinterest_tag_id?.trim()),
    Boolean(config.google_display_id?.trim()),
    Boolean(config.snapchat_pixel_id?.trim()),
    Boolean(config.twitter_pixel_id?.trim()),
    Boolean(config.bing_uet_id?.trim()),
  ].filter(Boolean).length

  // Aviso inline de formato por plataforma (só aparece quando preenchido e inválido)
  const idWarning = (platform: 'google' | 'meta' | 'tiktok' | 'linkedin', value?: string) =>
    validateAdId(platform, value)

  const InlineWarning: React.FC<{
    platform: 'google' | 'meta' | 'tiktok' | 'linkedin'
    value?: string
  }> = ({ platform, value }) => {
    const v = idWarning(platform, value)
    if (!v.whereToGet) return null
    return (
      <>
        {!v.valid && (
          <p className="flex items-start gap-1 text-[10px] text-red-600 dark:text-red-400 font-medium pt-1">
            <AlertCircle className="h-3 w-3 shrink-0 mt-px" />
            {v.message}
          </p>
        )}
      </>
    )
  }

  const WhereHint: React.FC<{ platform: 'google' | 'meta' | 'tiktok' | 'linkedin' }> = ({
    platform,
  }) => {
    const v = validateAdId(platform, '')
    return (
      <span title={v.whereToGet} className="inline-flex items-center align-middle">
        <HelpCircle className="h-3 w-3 text-muted-foreground/70 hover:text-muted-foreground cursor-help" />
      </span>
    )
  }

  return (
    <Card className="rounded-[24px] border-border shadow-sm overflow-hidden">
      <CardHeader className="bg-gradient-to-r from-pink-500/10 via-purple-500/10 to-blue-500/10 border-b border-border/50 pb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-pink-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-base font-black flex items-center gap-2">
                Plataformas de Anúncios &amp; Conversões
                <Badge
                  variant="outline"
                  className="text-[11px] font-bold border-pink-500/30 text-pink-600 dark:text-pink-400"
                >
                  {activeCount} de 8 conectadas
                </Badge>
              </CardTitle>
              <CardDescription className="text-xs">
                Google Ads, Google Display/YouTube, Meta Pixel, TikTok, LinkedIn, Pinterest,
                Snapchat, X (Twitter) e Bing/Microsoft Ads com tolerância a campos vazios.
              </CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-xl border bg-background/80">
              <span>Status Global</span>
              <Switch
                checked={config.enabled}
                onCheckedChange={(val) => setConfig((p) => ({ ...p, enabled: val }))}
              />
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* GOOGLE ADS */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-blue-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-blue-500/10 text-blue-600 font-bold flex items-center justify-center text-xs">
                  G
                </div>
                <span className="text-xs font-black">Google Ads</span>
                <WhereHint platform="google" />
              </div>
              {config.google_ads_conversion_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">ID de Conversão (AW-XXXXXXXXX)</Label>
              <Input
                value={config.google_ads_conversion_id}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, google_ads_conversion_id: e.target.value }))
                }
                placeholder="AW-1111111111"
                className="h-9 text-xs font-mono rounded-xl"
              />
              <InlineWarning platform="google" value={config.google_ads_conversion_id} />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Dispara gtag(&apos;config&apos;) e conversões de matrícula e certificado emitido.
            </p>
          </div>

          {/* GOOGLE DISPLAY / YOUTUBE ADS */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-red-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-red-500/10 text-red-600 font-bold flex items-center justify-center text-xs">
                  YT
                </div>
                <span className="text-xs font-black">Google Display / YouTube Ads</span>
                <WhereHint platform="google" />
              </div>
              {config.google_display_id || config.google_ads_conversion_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                ID de Campanha / Display (AW ou Tag ID)
              </Label>
              <Input
                value={config.google_display_id || ''}
                onChange={(e) => setConfig((p) => ({ ...p, google_display_id: e.target.value }))}
                placeholder="Ex: AW-987654321 / YT-CAMP"
                className="h-9 text-xs font-mono rounded-xl"
              />
              <InlineWarning platform="google" value={config.google_display_id} />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                Rótulo / Evento de Conversão (Label)
              </Label>
              <Input
                value={config.google_display_conversion_label || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, google_display_conversion_label: e.target.value }))
                }
                placeholder="Ex: AbcDeFGhi123"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Rastreamento segmentado de campanhas em vídeo no YouTube e rede de display (GDN).
            </p>
          </div>

          {/* META / FACEBOOK ADS */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-indigo-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-indigo-500/10 text-indigo-600 font-bold flex items-center justify-center text-xs">
                  f
                </div>
                <span className="text-xs font-black">Meta Ads (Facebook &amp; Instagram)</span>
                <WhereHint platform="meta" />
              </div>
              {config.facebook_pixel_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Pixel ID (Apenas dígitos)</Label>
              <Input
                value={config.facebook_pixel_id}
                onChange={(e) => setConfig((p) => ({ ...p, facebook_pixel_id: e.target.value }))}
                placeholder="Ex: 184920492817291"
                className="h-9 text-xs font-mono rounded-xl"
              />
              <InlineWarning platform="meta" value={config.facebook_pixel_id} />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                Rótulo / Evento de Conversão (Label)
              </Label>
              <Input
                value={config.facebook_conversion_label || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, facebook_conversion_label: e.target.value }))
                }
                placeholder="Ex: Purchase / CompleteRegistration"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Injeta fbevents.js no cliente e sincroniza com Conversions API (CAPI).
            </p>
          </div>

          {/* TIKTOK ADS */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-black/40 dark:hover:border-white/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-black text-white dark:bg-white dark:text-black font-black flex items-center justify-center text-xs">
                  TT
                </div>
                <span className="text-xs font-black">TikTok Ads</span>
                <WhereHint platform="tiktok" />
              </div>
              {config.tiktok_pixel_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Pixel Code (CXXXXXXXXX)</Label>
              <Input
                value={config.tiktok_pixel_id}
                onChange={(e) => setConfig((p) => ({ ...p, tiktok_pixel_id: e.target.value }))}
                placeholder="Ex: C8XXXXXXXXXX"
                className="h-9 text-xs font-mono rounded-xl"
              />
              <InlineWarning platform="tiktok" value={config.tiktok_pixel_id} />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Rastreia PageViews, CompletePayment (matrículas) e CompleteRegistration.
            </p>
          </div>

          {/* LINKEDIN ADS */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-blue-700/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-blue-700 text-white font-black flex items-center justify-center text-xs">
                  in
                </div>
                <span className="text-xs font-black">LinkedIn Ads (Insight Tag)</span>
                <WhereHint platform="linkedin" />
              </div>
              {config.linkedin_partner_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Partner ID (Apenas números)</Label>
              <Input
                value={config.linkedin_partner_id}
                onChange={(e) => setConfig((p) => ({ ...p, linkedin_partner_id: e.target.value }))}
                placeholder="Ex: 5829103"
                className="h-9 text-xs font-mono rounded-xl"
              />
              <InlineWarning platform="linkedin" value={config.linkedin_partner_id} />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                Conversion ID (Opcional para matrículas)
              </Label>
              <Input
                value={config.linkedin_conversion_id || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, linkedin_conversion_id: e.target.value }))
                }
                placeholder="Ex: 129480"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Injeta insight.min.js para rastreamento de público corporativo e conversões B2B.
            </p>
          </div>

          {/* PINTEREST TAG */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-red-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-red-500/10 text-red-600 font-black flex items-center justify-center text-xs">
                  P
                </div>
                <span className="text-xs font-black">Pinterest Tag</span>
              </div>
              {config.pinterest_tag_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Tag ID (pintrk)</Label>
              <Input
                value={config.pinterest_tag_id || ''}
                onChange={(e) => setConfig((p) => ({ ...p, pinterest_tag_id: e.target.value }))}
                placeholder="Ex: 2612345678901"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                Rótulo / Evento de Conversão (Label)
              </Label>
              <Input
                value={config.pinterest_conversion_label || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, pinterest_conversion_label: e.target.value }))
                }
                placeholder="Ex: checkout / signup"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Injeta s.pinimg.com/ct/core.js e dispara eventos de page, checkout e lead.
            </p>
          </div>

          {/* SNAPCHAT PIXEL */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-yellow-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-yellow-500/10 text-yellow-600 font-black flex items-center justify-center text-xs">
                  👻
                </div>
                <span className="text-xs font-black">Snapchat Pixel</span>
              </div>
              {config.snapchat_pixel_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Pixel ID (snaptr)</Label>
              <Input
                value={config.snapchat_pixel_id || ''}
                onChange={(e) => setConfig((p) => ({ ...p, snapchat_pixel_id: e.target.value }))}
                placeholder="Ex: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Injeta sc-static.net/scevent.min.js com suporte a PAGE_VIEW, PURCHASE e SIGN_UP.
            </p>
          </div>

          {/* X / TWITTER PIXEL */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-neutral-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-black text-white dark:bg-white dark:text-black font-black flex items-center justify-center text-xs">
                  𝕏
                </div>
                <span className="text-xs font-black">X / Twitter Pixel</span>
              </div>
              {config.twitter_pixel_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Pixel ID (twq)</Label>
              <Input
                value={config.twitter_pixel_id || ''}
                onChange={(e) => setConfig((p) => ({ ...p, twitter_pixel_id: e.target.value }))}
                placeholder="Ex: o0abc"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                Rótulo / Evento de Conversão (Label)
              </Label>
              <Input
                value={config.twitter_conversion_label || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, twitter_conversion_label: e.target.value }))
                }
                placeholder="Ex: tw-lead / tw-purchase"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Injeta static.ads-twitter.com/uwt.js e dispara eventos PageView, Purchase e Lead.
            </p>
          </div>

          {/* MICROSOFT BING ADS */}
          <div className="p-4 rounded-2xl border border-border/70 bg-card hover:border-teal-500/40 transition-colors space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-teal-500/10 text-teal-600 font-bold flex items-center justify-center text-xs">
                  B
                </div>
                <span className="text-xs font-black">Bing / Microsoft Ads (UET)</span>
              </div>
              {config.bing_uet_id ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0 text-[10px]">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Ativo
                </Badge>
              ) : (
                <Badge variant="secondary" className="text-[10px]">
                  Inativo
                </Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Tag ID / Tag Id UET (uetq)</Label>
              <Input
                value={config.bing_uet_id || ''}
                onChange={(e) => setConfig((p) => ({ ...p, bing_uet_id: e.target.value }))}
                placeholder="Ex: 12345678"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">
                Rótulo / Evento de Conversão (Label)
              </Label>
              <Input
                value={config.bing_conversion_label || ''}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, bing_conversion_label: e.target.value }))
                }
                placeholder="Ex: sign_up / purchase"
                className="h-9 text-xs font-mono rounded-xl"
              />
            </div>
            <p className="text-[10px] text-muted-foreground">
              Injeta bat.bing.com/bat.js e envia eventos de pageLoad e conversão UET Microsoft.
            </p>
          </div>
        </div>

        {/* REGRAS DE DISPARO E SEGURANÇA */}
        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50 flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-bold text-foreground">Regras de Proteção e Resiliência</p>
            <p className="text-muted-foreground leading-relaxed text-[11px]">
              Se qualquer campo de ID estiver em branco, nenhum script externo correspondente será
              chamado ou injetado. Quando preenchidos, os eventos <strong>page_view</strong>,{' '}
              <strong>matrícula/purchase</strong> e <strong>certificate_issued</strong> são
              distribuídos automaticamente a todas as plataformas ativas.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl gradient-button text-white font-black text-xs h-10 px-6 shadow-sm"
          >
            {saving ? (
              <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-1.5" />
            )}
            Salvar Plataformas de Anúncios
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default MultiPlatformAdsSettingsCard
