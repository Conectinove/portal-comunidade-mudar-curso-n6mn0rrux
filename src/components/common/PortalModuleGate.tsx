import React, { useState } from 'react'
import { Power, ShieldOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { usePortalConfig, setCachedPortalConfig } from '@/hooks/usePortalConfig'
import { useAuth } from '@/contexts/AuthContext'
import { isMasterAdmin } from '@/lib/roles'
import { useToast } from '@/hooks/use-toast'
import {
  PORTAL_MODULES_META,
  DEFAULT_PORTAL_MODULES,
  isPortalModuleEnabled,
  savePortalConfig,
  type PortalGlobalConfig,
  type PortalModuleId,
} from '@/services/portalConfigService'

/** Mapa de rotas → módulo do portal (usado para gate de rotas e cards). */
const PATH_MODULE_MAP: Array<[RegExp, PortalModuleId]> = [
  [/^\/typing-lab/, 'ctlabs'],
  [/^\/comunidade\/simulado/, 'quizzes'],
  [/^\/comunidade\/certificados/, 'certificados'],
  [/^\/comunidade\/(gamificacao|ranking|conquistas|recompensas)/, 'gamificacao'],
  [/^\/comunidade\/(feed|grupos|membros|humor|chat|explorar)/, 'comunidade'],
  [/^\/comunidade\/?$/, 'comunidade'],
  [/^\/comunidade\/forum/, 'forum'],
  [/^\/(gestao|comunidade\/gestao)/, 'crm'],
  [/^\/comunidade\/indicacoes/, 'afiliados'],
  [/^\/comunidade\/webinars/, 'video_studio'],
  [/^\/comunidade\/central/, 'relatorios'],
]

export function getPortalModuleForPath(path: string): PortalModuleId | null {
  const clean = (path || '/').replace(/\/+$/, '') || '/'
  for (const [re, id] of PATH_MODULE_MAP) {
    if (re.test(clean)) return id
  }
  return null
}

/** Fallback seguro: rota sem módulo mapeado (ou config ausente) ⇒ habilitado. */
export function isPathModuleEnabled(
  path: string,
  config: PortalGlobalConfig | null | undefined,
): boolean {
  const moduleId = getPortalModuleForPath(path)
  if (!moduleId) return true
  return isPortalModuleEnabled(config, moduleId)
}

interface PortalModuleGateProps {
  module: PortalModuleId
  children: React.ReactNode
}

/**
 * Gate visual dos Módulos Ativos do Portal.
 * Módulo ligado   → renderiza o conteúdo normalmente.
 * Módulo desligado → Admin Master: selo "Módulo desativado" + botão Reativar.
 *                    Aluno: EmptyState padrão do portal.
 */
export const PortalModuleGate: React.FC<PortalModuleGateProps> = ({ module, children }) => {
  const { config } = usePortalConfig()
  const { user } = useAuth()
  const { toast } = useToast()
  const [busy, setBusy] = useState(false)

  if (isPortalModuleEnabled(config, module)) {
    return <>{children}</>
  }

  const meta = PORTAL_MODULES_META.find((m) => m.id === module)
  const isMaster = isMasterAdmin(user)

  const reactivate = async () => {
    setBusy(true)
    try {
      const updated: PortalGlobalConfig = {
        ...config,
        modules: { ...DEFAULT_PORTAL_MODULES, ...(config.modules || {}), [module]: true },
      }
      await savePortalConfig(updated)
      setCachedPortalConfig(updated)
      toast({
        title: 'Módulo reativado',
        description: `${meta?.label || 'Módulo'} está ativo novamente para todos os usuários.`,
      })
    } catch {
      toast({
        title: 'Erro ao reativar módulo',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md flex flex-col items-center gap-4 text-center">
        <Badge
          variant="outline"
          className="border-amber-300 text-amber-700 dark:text-amber-400 bg-amber-500/10"
        >
          Módulo desativado
        </Badge>
        <EmptyState
          icon={<ShieldOff className="h-5 w-5" />}
          title={`${meta?.label || 'Módulo'} desativado`}
          description={
            meta?.description
              ? `O recurso "${meta.label}" (${meta.description}) está desativado pelo administrador do portal.`
              : 'Este recurso foi desativado pelo administrador do portal.'
          }
          action={
            isMaster ? (
              <Button onClick={reactivate} disabled={busy} size="sm" className="text-xs h-8">
                <Power className="w-3.5 h-3.5 mr-1" />
                {busy ? 'Reativando...' : 'Reativar módulo'}
              </Button>
            ) : undefined
          }
        />
      </div>
    </div>
  )
}

export default PortalModuleGate
