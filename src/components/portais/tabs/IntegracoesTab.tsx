import React from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Loader2, Save, ExternalLink } from 'lucide-react'
import {
  getPortalConfig,
  savePortalConfig,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'

/**
 * Aba Integrações — endpoints/IDs externos do portal, persistidos em
 * app_settings key='portal_config' via portalConfigService.
 */
export const IntegracoesTab: React.FC = () => {
  const [config, setConfig] = React.useState<PortalGlobalConfig | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const cfg = await getPortalConfig()
        if (active) setConfig(cfg)
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const handleSave = async () => {
    if (!config) return
    setIsSaving(true)
    try {
      const res = await savePortalConfig(config)
      toast({
        title: res.persistedInCloud ? 'Integrações salvas!' : 'Aplicado localmente',
        description: res.persistedInCloud
          ? 'Webhook e IDs de integração gravados na nuvem.'
          : 'A nuvem respondeu indisponível; tente salvar novamente.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao persistir integrações.',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading || !config) {
    return (
      <div className="p-8 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        Carregando integrações…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Conecte o portal a serviços externos: webhook de LMS, Google Analytics e Google Ads.
      </p>

      <div className="space-y-1.5">
        <Label htmlFor="integra-webhook" className="text-xs font-bold">
          Webhook LMS externo
        </Label>
        <Input
          id="integra-webhook"
          type="url"
          value={config.external_lms_webhook || ''}
          onChange={(e) =>
            setConfig((c) => (c ? { ...c, external_lms_webhook: e.target.value } : c))
          }
          placeholder="https://exemplo.com.br/webhook/lms"
          className="h-10 text-sm font-mono"
          autoComplete="off"
        />
        <p className="text-[10px] text-zinc-500">
          Eventos de matrícula/conclusão são enviados para esta URL quando configurado.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="integra-ga" className="text-xs font-bold">
            Google Analytics — ID de medição
          </Label>
          <Input
            id="integra-ga"
            value={config.analytics?.ga_measurement_id || ''}
            onChange={(e) =>
              setConfig((c) =>
                c ? { ...c, analytics: { ...c.analytics!, ga_measurement_id: e.target.value } } : c,
              )
            }
            placeholder="G-XXXXXXXXXX"
            className="h-10 text-sm font-mono"
            autoComplete="off"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="integra-gads" className="text-xs font-bold">
            Google Ads — ID de conversão
          </Label>
          <Input
            id="integra-gads"
            value={config.google_ads?.ads_conversion_id || ''}
            onChange={(e) =>
              setConfig((c) =>
                c
                  ? { ...c, google_ads: { ...c.google_ads!, ads_conversion_id: e.target.value } }
                  : c,
              )
            }
            placeholder="AW-123456789"
            className="h-10 text-sm font-mono"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="h-10 px-5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-1.5"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar
        </Button>
        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 ml-1">
          <ExternalLink className="w-3 h-3" />
          GA4 e Ads são injetados automaticamente após salvar
        </span>
      </div>
    </div>
  )
}

export default IntegracoesTab
