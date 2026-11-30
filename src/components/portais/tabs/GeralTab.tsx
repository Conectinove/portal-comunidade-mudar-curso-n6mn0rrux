import React, { useEffect, useMemo, useState } from 'react'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Loader2, Save, RotateCcw, Globe } from 'lucide-react'
import { pocketbase } from '@/lib/pocketbase/client'

/**
 * Aba Geral da Edição Avançada de Portais — configuração global do hub,
 * persistida na coleção portal_hub_config (registro único).
 */

interface HubConfigState {
  default_portal: string
  hero_title: string
  hero_subtitle: string
  show_stats_row: boolean
  show_custom_pages: boolean
  announcements_enabled: boolean
}

const DEFAULTS: HubConfigState = {
  default_portal: 'portais',
  hero_title: '',
  hero_subtitle: '',
  show_stats_row: true,
  show_custom_pages: true,
  announcements_enabled: false,
}

export default function GeralTab() {
  const [state, setState] = useState<HubConfigState>(DEFAULTS)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const rec = await pocketbase
          .collection('portal_hub_config')
          .getList(1, 1, { sort: '-updated' })
        const item = rec.items[0]
        if (item && active) {
          setState({
            default_portal: (item.default_portal as string) || 'portais',
            hero_title: (item.hero_title as string) || '',
            hero_subtitle: (item.hero_subtitle as string) || '',
            show_stats_row: item.show_stats_row !== false,
            show_custom_pages: item.show_custom_pages !== false,
            announcements_enabled: item.announcements_enabled === true,
          })
        }
      } catch {
        // coleção/registro ausente: mantém defaults, salvamento cria o registro
      } finally {
        if (active) setIsLoading(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const handleSave = async () => {
    setIsSaving(true)
    try {
      const rec = await pocketbase.collection('portal_hub_config').getList(1, 1)
      const existing = rec.items[0]
      if (existing) {
        await pocketbase.collection('portal_hub_config').update(existing.id, state)
      } else {
        await pocketbase.collection('portal_hub_config').create(state)
      }
      toast({ title: 'Configuração geral salva!' })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao persistir a configuração do hub.',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = () => {
    setState(DEFAULTS)
    toast({ title: 'Valores restaurados para o padrão' })
  }

  const toggles = useMemo(
    () => [
      {
        key: 'show_stats_row' as const,
        title: 'Exibir linha de estatísticas',
        desc: 'Mostrar cards de números no topo do hub de portais',
      },
      {
        key: 'show_custom_pages' as const,
        title: 'Listar páginas personalizadas',
        desc: 'Incluir páginas importadas na navegação e na busca do portal',
      },
      {
        key: 'announcements_enabled' as const,
        title: 'Avisos do portal',
        desc: 'Habilitar faixa de comunicados na home dos portais',
      },
    ],
    [],
  )

  if (isLoading) {
    return (
      <div className="p-8 text-center text-xs text-zinc-500 flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        Carregando configuração geral…
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="hub-portal-default" className="text-xs font-bold">
            Portal padrão
          </Label>
          <select
            id="hub-portal-default"
            value={state.default_portal}
            onChange={(e) => setState((s) => ({ ...s, default_portal: e.target.value }))}
            className="w-full h-10 rounded-xl text-xs font-bold px-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 focus-visible:outline-2 focus-visible:outline-violet-500"
          >
            <option value="portais">Hub de Portais (/portais)</option>
            <option value="vendas">Portais de Vendas</option>
            <option value="catalogo">Catálogo</option>
            <option value="comunidade">Comunidade</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="hub-hero-title" className="text-xs font-bold">
            Título do hero
          </Label>
          <Input
            id="hub-hero-title"
            value={state.hero_title}
            onChange={(e) => setState((s) => ({ ...s, hero_title: e.target.value }))}
            maxLength={90}
            className="h-10 text-sm"
            autoComplete="off"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="hub-hero-subtitle" className="text-xs font-bold">
          Subtítulo do hero
        </Label>
        <Textarea
          id="hub-hero-subtitle"
          value={state.hero_subtitle}
          onChange={(e) => setState((s) => ({ ...s, hero_subtitle: e.target.value }))}
          maxLength={240}
          rows={2}
          className="text-xs"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {toggles.map((t) => (
          <div
            key={t.key}
            className="flex items-start justify-between gap-3 p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/10"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t.title}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{t.desc}</p>
            </div>
            <Switch
              checked={state[t.key]}
              onCheckedChange={(v) => setState((s) => ({ ...s, [t.key]: v }))}
              aria-label={t.title}
            />
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2.5 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={handleReset}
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
        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 ml-1">
          <Globe className="w-3 h-3" />
          Aplicado a todos os portais
        </span>
      </div>
    </div>
  )
}
