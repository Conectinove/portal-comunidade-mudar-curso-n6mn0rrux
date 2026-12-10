import React, { useEffect, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Save, RotateCcw } from 'lucide-react'
import {
  getPortalConfig,
  savePortalConfig,
  DEFAULT_PORTAL_CONFIG,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'
import { PortalModulesPanel } from '@/components/admin/PortalModulesPanel'

/**
 * Base compartilhada das abas de configuração da Edição Avançada de Portais
 * (Aparência, Módulos, Pedagógico, Integrações, SEO, Compliance e Avançado).
 * Todas persistem no app_settings key='portal_config' via portalConfigService.
 */

export interface ConfigTabFieldDef {
  key: string
  label: string
  placeholder?: string
  type?: 'text' | 'color'
  maxLength?: number
  hint?: string
}

interface PortalConfigTabProps {
  title: string
  description: string
  fields: ConfigTabFieldDef[]
  toggles?: Array<{ key: string; title: string; desc: string }>
  /** Caminho opcional dentro da config (ex: 'analytics.ga_measurement_id'). */
  selects?: Array<{
    key: string
    label: string
    options: Array<{ value: string; label: string }>
  }>
  fieldPathPrefix?: string
  renderExtras?: (
    config: PortalGlobalConfig,
    update: (patch: Partial<PortalGlobalConfig>) => void,
  ) => React.ReactNode
}

const getPath = (obj: any, path: string): any =>
  path.split('.').reduce((acc, k) => (acc == null ? undefined : acc[k]), obj)

const setPath = (obj: any, path: string, value: any): any => {
  const keys = path.split('.')
  const clone: any = Array.isArray(obj) ? [...obj] : { ...obj }
  let cur = clone
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i]
    cur[k] = cur[k] != null && typeof cur[k] === 'object' ? { ...cur[k] } : {}
    cur = cur[k]
  }
  cur[keys[keys.length - 1]] = value
  return clone
}

export const PortalConfigTab: React.FC<PortalConfigTabProps> = ({
  title,
  description,
  fields,
  toggles = [],
  selects = [],
  fieldPathPrefix,
  renderExtras,
}) => {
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

  const update = (patch: Partial<PortalGlobalConfig>) =>
    setConfig((c) => (c ? { ...c, ...patch } : c))

  const updatePath = (path: string, value: any) =>
    setConfig((c) => (c ? (setPath(c, path, value) as PortalGlobalConfig) : c))

  const handleSave = async () => {
    if (!config) return
    setIsSaving(true)
    try {
      const res = await savePortalConfig(config)
      toast({
        title: 'Configuração salva!',
        description: res.persistedInCloud
          ? 'Alterações gravadas na nuvem e aplicadas aos portais.'
          : 'Aplicado localmente — a nuvem responderu indisponível; tente novamente.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao persistir a configuração.',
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
        Carregando {title.toLowerCase()}…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{description}</p>

      {fields.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((f) => {
            const path = fieldPathPrefix ? `${fieldPathPrefix}.${f.key}` : f.key
            const value = getPath(config, path) ?? ''
            const inputId = `portalcfg-${path.replace(/\./g, '-')}`
            return (
              <div key={f.key} className="space-y-1.5">
                <Label htmlFor={inputId} className="text-xs font-bold">
                  {f.label}
                </Label>
                {f.type === 'color' ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label={f.label}
                      value={/^#[0-9a-fA-F]{6}$/.test(String(value)) ? String(value) : '#6B03ED'}
                      onChange={(e) => updatePath(path, e.target.value)}
                      className="h-10 w-12 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent cursor-pointer"
                    />
                    <Input
                      id={inputId}
                      value={String(value)}
                      onChange={(e) => updatePath(path, e.target.value)}
                      placeholder={f.placeholder || '#6B03ED'}
                      className="h-10 text-sm font-mono flex-1"
                      autoComplete="off"
                    />
                  </div>
                ) : (
                  <Input
                    id={inputId}
                    type="text"
                    value={String(value)}
                    onChange={(e) => updatePath(path, e.target.value)}
                    placeholder={f.placeholder}
                    maxLength={f.maxLength}
                    className="h-10 text-sm"
                    autoComplete="off"
                  />
                )}
                {f.hint && <p className="text-[10px] text-zinc-500">{f.hint}</p>}
              </div>
            )
          })}
        </div>
      )}

      {selects.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {selects.map((s) => {
            const path = fieldPathPrefix ? `${fieldPathPrefix}.${s.key}` : s.key
            const value = String(getPath(config, path) ?? '')
            const inputId = `portalcfg-select-${path.replace(/\./g, '-')}`
            return (
              <div key={s.key} className="space-y-1.5">
                <Label htmlFor={inputId} className="text-xs font-bold">
                  {s.label}
                </Label>
                <select
                  id={inputId}
                  value={value}
                  onChange={(e) => updatePath(path, e.target.value)}
                  className="w-full h-10 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus-visible:outline-2 focus-visible:outline-violet-500"
                >
                  {s.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            )
          })}
        </div>
      )}

      {toggles.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {toggles.map((t) => {
            const value = getPath(config, t.key) !== false
            return (
              <div
                key={t.key}
                className="flex items-start justify-between gap-3 p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/10"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t.title}</p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t.desc}</p>
                </div>
                <Switch
                  checked={value}
                  onCheckedChange={(v) => updatePath(t.key, v)}
                  aria-label={t.title}
                />
              </div>
            )
          })}
        </div>
      )}

      {renderExtras?.(config, update)}

      <div className="flex items-center gap-2.5 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfig({ ...DEFAULT_PORTAL_CONFIG })}
          className="h-10 px-5 text-xs font-bold text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900 rounded-xl gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Restaurar
        </Button>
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

export default PortalConfigTab
