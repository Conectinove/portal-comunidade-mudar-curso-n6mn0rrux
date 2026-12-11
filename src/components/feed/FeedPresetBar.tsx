/**
 * Presets de filtros do feed — o usuário salva a combinação atual de filtros
 * com um nome e reaplica com 1 clique. Persistido por usuário na coleção
 * `feed_filter_presets` (via services/feedFilterPresets.ts).
 */
import { useCallback, useEffect, useState } from 'react'
import { BookmarkPlus, Loader2, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  buildPresetFilters,
  deletePreset,
  listPresets,
  savePreset,
  type FeedFilterPreset,
  type FeedPresetFilters,
} from '@/services/feedFilterPresets'
import type { PostSearchFilters } from '@/types/community'

interface FeedPresetBarProps {
  current: PostSearchFilters
  onApply: (next: PostSearchFilters) => void
  availableAuthors?: Array<{ id: string; name: string }>
}

/** Converte os filtros atuais do feed no objeto persistido do preset. */
function currentToPreset(current: PostSearchFilters, authorName?: string): FeedPresetFilters {
  return buildPresetFilters({
    searchQuery: current.query || '',
    authorId: current.authorId || '',
    authorName,
    tag: current.tag || '',
    period: (current.period || 'all') as '24h' | '7d' | '30d' | 'custom' | 'all',
    customDateStart: current.customDateStart || '',
    customDateEnd: current.customDateEnd || '',
    contentTypes: current.contentTypes || [],
  })
}

/** Converte um preset salvo de volta nos filtros do feed (zera o resto). */
function presetToFilters(p: FeedPresetFilters): PostSearchFilters {
  return {
    query: p.query || '',
    authorId: p.authorId,
    tag: p.tag,
    period: p.period || 'all',
    customDateStart: p.customDateStart,
    customDateEnd: p.customDateEnd,
    contentTypes: p.contentTypes || [],
    sort: 'recent',
    mediaOnly: false,
    typeChip: 'all',
  }
}

function presetHasFilters(f: FeedPresetFilters): boolean {
  return (
    Boolean(f.query) ||
    Boolean(f.authorId) ||
    Boolean(f.tag) ||
    Boolean(f.period && f.period !== 'all') ||
    Boolean(f.contentTypes && f.contentTypes.length > 0)
  )
}

export function FeedPresetBar({ current, onApply, availableAuthors = [] }: FeedPresetBarProps) {
  const { user } = useAuth()
  const [presets, setPresets] = useState<FeedFilterPreset[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [name, setName] = useState('')
  const [saveOpen, setSaveOpen] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    try {
      setPresets(await listPresets(user?.id || null))
    } catch {
      setPresets([])
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    reload()
  }, [reload])

  const authorName = availableAuthors.find((a) => a.id === current.authorId)?.name

  const handleSave = async () => {
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error('Dê um nome ao preset de filtros.')
      return
    }
    const filters = currentToPreset(current, authorName)
    if (!presetHasFilters(filters)) {
      toast.error('Aplique ao menos um filtro antes de salvar.')
      return
    }
    if (!user?.id) {
      toast.error('Entre na sua conta para salvar presets no seu perfil.')
      return
    }
    setSaving(true)
    try {
      await savePreset(user.id, trimmed, filters)
      toast.success(`Preset "${trimmed}" salvo.`)
      setName('')
      setSaveOpen(false)
      await reload()
    } catch {
      toast.error('Não foi possível salvar o preset. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  const handleApply = (preset: FeedFilterPreset) => {
    onApply(presetToFilters(preset.filters))
    toast.success(`Filtros do preset "${preset.name}" aplicados.`)
  }

  const handleDelete = async (preset: FeedFilterPreset) => {
    await deletePreset(user?.id || null, preset.id)
    setPresets((prev) => prev.filter((p) => p.id !== preset.id))
    toast.success(`Preset "${preset.name}" removido.`)
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      {/* Salvar combinação atual */}
      <Popover open={saveOpen} onOpenChange={setSaveOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 rounded-full border-dashed border-violet-300 text-xs font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 dark:hover:bg-violet-950/40"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
            Salvar filtro atual
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-72 rounded-2xl p-3 shadow-xl">
          <Label htmlFor="feed-preset-name" className="text-xs font-bold">
            Nome do preset
          </Label>
          <Input
            id="feed-preset-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleSave()
              }
            }}
            placeholder="Ex.: Concursos da semana"
            className="mt-1.5 h-9 rounded-xl text-xs"
            maxLength={60}
          />
          <div className="mt-2.5 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs font-bold"
              onClick={() => setSaveOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="h-8 rounded-full bg-violet-600 text-xs font-bold text-white hover:bg-violet-700"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Salvar'}
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {/* Presets salvos — 1 clique aplica */}
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
      ) : (
        presets.map((preset) => (
          <span
            key={preset.id}
            className="inline-flex items-center overflow-hidden rounded-full border border-violet-200 bg-violet-50/70 dark:border-violet-800 dark:bg-violet-950/40"
          >
            <button
              type="button"
              onClick={() => handleApply(preset)}
              title={`Aplicar filtros "${preset.name}"`}
              className="inline-flex max-w-[220px] items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-violet-800 transition hover:bg-violet-100 dark:text-violet-200 dark:hover:bg-violet-900/60"
            >
              <Star className="h-3 w-3 shrink-0 text-violet-500" aria-hidden="true" />
              <span className="truncate">{preset.name}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDelete(preset)}
              aria-label={`Remover preset ${preset.name}`}
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center text-violet-500 transition hover:bg-violet-200 dark:hover:bg-violet-900',
              )}
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))
      )}

      {!loading && presets.length === 0 && (
        <span className="text-[11px] text-muted-foreground">
          Nenhum preset salvo ainda — combine filtros e salve para reutilizar.
        </span>
      )}
    </div>
  )
}

export default FeedPresetBar
