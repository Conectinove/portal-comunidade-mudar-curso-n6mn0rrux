// src/services/labCanvasTemplatesModal.tsx — BIBLIOTECA DE TEMPLATES
// Aplica o template escolhido NO canvas (não só fecha o modal).

import { useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FOCUS_RING, TOUCH_TARGET } from '@/lib/designTokens'
import { CANVAS_TEMPLATES, type CanvasTemplate } from './labCanvasTemplates'

interface TemplatesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: (template: CanvasTemplate) => void
}

const CATEGORIES = [
  'Todos',
  'Redes Sociais',
  'Educacional',
  'Marketing',
  'Apresentação',
  'Dados',
  'E-mail',
  'Documento',
] as const

export default function LabCanvasTemplatesModal({
  open,
  onOpenChange,
  onApply,
}: TemplatesModalProps) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<string>('Todos')
  const [sort, setSort] = useState<'name' | 'recent'>('name')

  const counts = useMemo(() => {
    const map: Record<string, number> = { Todos: CANVAS_TEMPLATES.length }
    for (const c of CATEGORIES.slice(1))
      map[c] = CANVAS_TEMPLATES.filter((t) => t.category === c).length
    return map
  }, [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = CANVAS_TEMPLATES.filter((t) => {
      const inCat = category === 'Todos' || t.category === category
      const inQuery =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
      return inCat && inQuery
    })
    if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    return list
  }, [query, category, sort])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[min(96vw,1100px)] max-w-none overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold tracking-tight">
            Biblioteca de Templates
          </DialogTitle>
          <DialogDescription>
            {CANVAS_TEMPLATES.length} templates profissionais para educação
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nome, tag ou subcategoria..."
              aria-label="Buscar templates"
              className="pl-9"
            />
          </div>
          <Select value={sort} onValueChange={(v) => setSort(v as 'name' | 'recent')}>
            <SelectTrigger className={cn('w-full sm:w-44', TOUCH_TARGET)} aria-label="Ordenação">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Nome A-Z</SelectItem>
              <SelectItem value="recent">Mais recentes</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categorias de template">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                'flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors',
                category === c
                  ? 'border-violet-500 bg-violet-50 text-violet-700'
                  : 'hover:bg-muted',
                FOCUS_RING,
              )}
            >
              {c}
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-bold text-muted-foreground">
                {counts[c] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <p className="text-sm text-muted-foreground">{filtered.length} resultado(s)</p>

        {filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed py-10 text-center text-sm text-muted-foreground">
            Nenhum template encontrado para esta busca.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  onApply(t)
                  onOpenChange(false)
                }}
                className={cn(
                  'group flex flex-col overflow-hidden rounded-2xl border bg-card text-left transition-[box-shadow,border-color] hover:border-violet-400 hover:shadow-md',
                  FOCUS_RING,
                )}
              >
                <span
                  aria-hidden
                  className="grid aspect-[4/3] place-items-center"
                  style={{ background: t.background || '#F1F5F9' }}
                >
                  <span
                    className="grid max-h-[70%] w-[60%] place-items-center rounded-xl border bg-white/90 text-xs font-bold text-violet-700 shadow-sm"
                    style={{ aspectRatio: `${t.width} / ${t.height}` }}
                  >
                    {t.width}×{t.height}
                  </span>
                </span>
                <span className="flex flex-1 flex-col gap-2 p-4">
                  <span className="text-sm font-bold leading-snug text-foreground">{t.name}</span>
                  <span className="mt-auto inline-flex w-fit rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                    {t.category}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
