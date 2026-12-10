import React, { useEffect, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ArrowDown, ArrowUp, Loader2, Save } from 'lucide-react'
import {
  getPortalConfig,
  savePortalConfig,
  DEFAULT_PORTAL_NAV_ITEMS,
  type PortalGlobalConfig,
  type PortalNavItemConfig,
} from '@/services/portalConfigService'

/**
 * Aba "Abas" da Edição Avançada de Portais — reordenação (subir/descer) e
 * visibilidade da navegação do portal, persistida em app_settings
 * (key='portal_config', campo navigation) via portalConfigService.
 */

const byOrder = (a: PortalNavItemConfig, b: PortalNavItemConfig) => (a.order ?? 0) - (b.order ?? 0)

export default function AbasTab() {
  const [items, setItems] = useState<PortalNavItemConfig[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const cfg = await getPortalConfig()
        const nav =
          Array.isArray(cfg.navigation) && cfg.navigation.length
            ? cfg.navigation
            : DEFAULT_PORTAL_NAV_ITEMS
        if (active) setItems([...nav].sort(byOrder))
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const move = (index: number, dir: -1 | 1) => {
    setItems((prev) => {
      const next = [...prev]
      const target = index + dir
      if (target < 0 || target >= next.length) return prev
      const tmp = next[index]
      next[index] = next[target]
      next[target] = tmp
      return next
    })
  }

  const toggleVisible = (id: string, visible: boolean) =>
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, visible } : it)))

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const cfg: PortalGlobalConfig = await getPortalConfig()
      const navigation = items.map((it, i) => ({ ...it, order: i + 1 }))
      await savePortalConfig({ ...cfg, navigation })
      toast({
        title: 'Ordem das abas salva!',
        description: 'A nova ordem já vale para a navegação do portal.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao persistir a ordem das abas.',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="p-8 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        Carregando abas do portal…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Use as setas para reordenar as abas/seções da navegação do portal. A ordem salva vale para
        todos os visitantes e persiste na nuvem.
      </p>

      <ul className="space-y-2" aria-label="Abas do portal em ordem">
        {items.map((item, index) => (
          <li
            key={item.id}
            className="flex items-center gap-3 p-3 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-white dark:bg-zinc-900"
          >
            <span className="w-6 h-6 shrink-0 rounded-full bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 text-[11px] font-black flex items-center justify-center">
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">
                {item.label}
              </p>
              <p className="text-[11px] text-zinc-500 font-mono truncate">{item.path}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg"
                disabled={index === 0}
                onClick={() => move(index, -1)}
                aria-label={`Subir aba ${item.label}`}
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg"
                disabled={index === items.length - 1}
                onClick={() => move(index, 1)}
                aria-label={`Descer aba ${item.label}`}
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </Button>
              <Switch
                checked={item.visible !== false}
                onCheckedChange={(v) => toggleVisible(item.id, v)}
                aria-label={`${item.visible !== false ? 'Ocultar' : 'Exibir'} aba ${item.label}`}
              />
            </div>
          </li>
        ))}
      </ul>

      <div className="flex items-center gap-2.5 pt-1">
        <Button
          type="button"
          onClick={handleSave}
          disabled={isSaving}
          className="h-10 px-5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl gap-1.5"
        >
          {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Salvar ordem
        </Button>
      </div>
    </div>
  )
}
