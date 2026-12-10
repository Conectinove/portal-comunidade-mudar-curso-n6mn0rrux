import React, { useEffect, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Save, Info } from 'lucide-react'
import {
  getPortalConfig,
  savePortalConfig,
  type PortalGlobalConfig,
} from '@/services/portalConfigService'

const SUBDOMAIN_RE = /^[a-z0-9][a-z0-9-]*$/

const PORTALS = [
  { value: 'portais', label: 'Hub de Portais' },
  { value: 'vendas', label: 'Portais de Vendas' },
  { value: 'catalogo', label: 'Catálogo' },
  { value: 'comunidade', label: 'Comunidade' },
]

/**
 * Aba Subdomínio — subdomínio por portal salvo em portal_config.subdomains,
 * com validação regex e aviso de que não há provisionamento automático de DNS.
 */
export const SubdominioTab: React.FC = () => {
  const [config, setConfig] = useState<PortalGlobalConfig | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [invalid, setInvalid] = useState<Record<string, boolean>>({})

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

  const setValue = (portal: string, value: string) =>
    setConfig((c) => (c ? { ...c, subdomains: { ...c.subdomains, [portal]: value } } : c))

  const handleSave = async () => {
    if (!config) return
    const subdomains = config.subdomains || {}
    const nextInvalid: Record<string, boolean> = {}
    Object.entries(subdomains).forEach(([k, v]) => {
      if (v && !SUBDOMAIN_RE.test(v)) nextInvalid[k] = true
    })
    setInvalid(nextInvalid)
    if (Object.keys(nextInvalid).length > 0) {
      toast({
        title: 'Subdomínio inválido',
        description:
          'Use apenas letras minúsculas, números e hífens (começando por letra ou número).',
        variant: 'destructive',
      })
      return
    }
    setIsSaving(true)
    try {
      const res = await savePortalConfig(config)
      toast({
        title: 'Subdomínios salvos!',
        description: res.persistedInCloud
          ? 'Configuração gravada na nuvem e recarregada na próxima visita.'
          : 'Aplicado localmente — a nuvem respondeu indisponível; tente novamente.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao persistir subdomínios.',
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
        Carregando subdomínios…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Defina um subdomínio para cada portal (ex: <code className="font-mono">cursos</code> →{' '}
        <code className="font-mono">cursos.seudominio.com.br</code>). A configuração é salva por
        portal e recarregada automaticamente.
      </p>

      <div className="space-y-4">
        {PORTALS.map((p) => {
          const value = config.subdomains?.[p.value] || ''
          const inputId = `subdominio-${p.value}`
          return (
            <div key={p.value} className="space-y-1.5">
              <Label htmlFor={inputId} className="text-xs font-bold">
                {p.label}
              </Label>
              <Input
                id={inputId}
                value={value}
                onChange={(e) => {
                  setValue(p.value, e.target.value.toLowerCase())
                  setInvalid((s) => ({ ...s, [p.value]: false }))
                }}
                placeholder="ex: cursos"
                maxLength={40}
                className="h-10 text-sm font-mono"
                autoComplete="off"
                aria-invalid={invalid[p.value] || undefined}
              />
              {invalid[p.value] && (
                <p className="text-[10px] text-rose-600 font-bold">
                  Use apenas letras minúsculas, números e hífens (começando por letra ou número).
                </p>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex items-start gap-2 p-3 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-[11px] text-amber-800 dark:text-amber-200">
          Não há provisionamento automático de DNS: após salvar, aponte manualmente o registro CNAME
          do subdomínio para o domínio deste portal junto ao seu provedor de DNS.
        </p>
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
      </div>
    </div>
  )
}

export default SubdominioTab
