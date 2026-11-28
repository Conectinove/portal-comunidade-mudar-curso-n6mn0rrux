import React from 'react'
import { Layers, Power, CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  PORTAL_MODULES_META,
  DEFAULT_PORTAL_MODULES,
  type PortalGlobalConfig,
  type PortalModuleId,
  type PortalModulesConfig,
} from '@/services/portalConfigService'

interface PortalModulesPanelProps {
  config: PortalGlobalConfig
  onChange: (modules: PortalModulesConfig) => void
}

/**
 * Painel "Habilitar ou desabilitar recursos nativos da plataforma" —
 * um toggle real por módulo + "Ativar Todos". Estado vem de config.modules
 * e é persistido pelo handleSaveAll do modal (app_settings → portal_config).
 */
export const PortalModulesPanel: React.FC<PortalModulesPanelProps> = ({ config, onChange }) => {
  const modules: PortalModulesConfig = { ...DEFAULT_PORTAL_MODULES, ...(config.modules || {}) }
  const enabledCount = PORTAL_MODULES_META.filter((m) => modules[m.id]).length
  const allEnabled = enabledCount === PORTAL_MODULES_META.length

  const toggle = (id: PortalModuleId, value: boolean) => {
    onChange({ ...modules, [id]: value })
  }

  const enableAll = () => {
    const all = { ...modules }
    for (const m of PORTAL_MODULES_META) {
      all[m.id] = true
    }
    onChange(all)
  }

  return (
    <div className="space-y-4 animate-in fade-in-50 duration-200">
      <div className="rounded-xl border p-4 bg-muted/20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-sm">
              <Layers className="w-4.5 h-4.5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold">Módulos Ativos do Portal</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                Habilitar ou desabilitar recursos nativos da plataforma. Módulo desligado deixa de
                aparecer para os alunos.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="text-xs border-violet-500/30 text-violet-600 bg-violet-500/10"
            >
              {enabledCount} de {PORTAL_MODULES_META.length} ativos
            </Badge>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={enableAll}
              disabled={allEnabled}
              className="text-xs h-8"
            >
              <CheckCheck className="w-3.5 h-3.5 mr-1" />
              Ativar Todos
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PORTAL_MODULES_META.map((m) => {
            const on = modules[m.id]
            return (
              <div
                key={m.id}
                className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-colors ${
                  on
                    ? 'border-violet-200 bg-card dark:border-violet-900/50'
                    : 'border-muted bg-muted/30 opacity-80'
                }`}
              >
                <div className="min-w-0">
                  <Label
                    className="text-xs font-semibold cursor-pointer"
                    htmlFor={`module-${m.id}`}
                  >
                    {m.label}
                  </Label>
                  <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                    {m.description}
                  </p>
                </div>
                <Switch
                  id={`module-${m.id}`}
                  checked={on}
                  onCheckedChange={(v) => toggle(m.id, v)}
                  aria-label={`${on ? 'Desativar' : 'Ativar'} módulo ${m.label}`}
                />
              </div>
            )
          })}
        </div>

        {!allEnabled && (
          <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Power className="w-3 h-3" />
            Módulos desligados mostram um aviso ao aluno; o Admin Master pode reativá-los direto na
            tela bloqueada.
          </p>
        )}
      </div>
    </div>
  )
}

export default PortalModulesPanel
