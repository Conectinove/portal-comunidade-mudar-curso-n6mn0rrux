import React, { useEffect, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Loader2, Save } from 'lucide-react'
import { PortalModulesPanel } from '@/components/admin/PortalModulesPanel'
import {
  getPortalConfig,
  savePortalConfig,
  DEFAULT_PORTAL_MODULES,
  type PortalGlobalConfig,
  type PortalModulesConfig,
} from '@/services/portalConfigService'

/**
 * Aba Módulos — reaproveita o PortalModulesPanel (toggle real por módulo +
 * "Ativar Todos") e persiste em app_settings key='portal_config' (modules)
 * via portalConfigService.
 */
export const ModulosTab: React.FC = () => {
  const [config, setConfig] = useState<PortalGlobalConfig | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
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

  const updateModules = (modules: PortalModulesConfig) =>
    setConfig((c) => (c ? { ...c, modules } : c))

  const handleSave = async () => {
    if (!config) return
    setIsSaving(true)
    try {
      const merged: PortalGlobalConfig = {
        ...config,
        modules: { ...DEFAULT_PORTAL_MODULES, ...config.modules },
      }
      setConfig(merged)
      const res = await savePortalConfig(merged)
      toast({
        title: 'Módulos salvos!',
        description: res.persistedInCloud
          ? 'Os módulos ativos foram gravados na nuvem.'
          : 'Aplicado localmente — a nuvem respondeu indisponível; tente novamente.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao persistir os módulos.',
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
        Carregando módulos…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Escolha quais recursos nativos da plataforma ficam visíveis nos portais. A alteração vale
        para todos os portais após salvar.
      </p>
      <PortalModulesPanel config={config} onChange={updateModules} />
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
      </div>
    </div>
  )
}

export default ModulosTab
