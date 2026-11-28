// src/services/labCanvasFormatsGrid.tsx — GRADE "FORMATOS DE CRIAÇÃO RÁPIDA"
// 17 formatos com filtros Tudo/Social/Web/Vídeo/Print/Educacional que filtram de verdade.

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { CANVAS_FORMATS, type CanvasFormat, type FormatCategory } from './labCanvasFormats'
import {
  Instagram,
  Facebook,
  Linkedin,
  Monitor,
  LayoutTemplate,
  PieChart,
  Mail,
  Youtube,
  Video,
  FileText,
  Presentation,
  CalendarDays,
  BookOpen,
  Award,
  PenTool,
  Square,
  Smartphone,
} from 'lucide-react'

const FILTERS: { id: 'all' | FormatCategory; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'social', label: 'Social' },
  { id: 'web', label: 'Web' },
  { id: 'video', label: 'Vídeo' },
  { id: 'print', label: 'Print' },
  { id: 'educational', label: 'Educacional' },
]

const ICONS: Record<string, React.ReactNode> = {
  instagram: <Instagram className="h-6 w-6" aria-hidden />,
  smartphone: <Smartphone className="h-6 w-6" aria-hidden />,
  facebook: <Facebook className="h-6 w-6" aria-hidden />,
  linkedin: <Linkedin className="h-6 w-6" aria-hidden />,
  monitor: <Monitor className="h-6 w-6" aria-hidden />,
  layout_template: <LayoutTemplate className="h-6 w-6" aria-hidden />,
  pie_chart: <PieChart className="h-6 w-6" aria-hidden />,
  mail: <Mail className="h-6 w-6" aria-hidden />,
  youtube: <Youtube className="h-6 w-6" aria-hidden />,
  video: <Video className="h-6 w-6" aria-hidden />,
  file_text: <FileText className="h-6 w-6" aria-hidden />,
  presentation: <Presentation className="h-6 w-6" aria-hidden />,
  calendar: <CalendarDays className="h-6 w-6" aria-hidden />,
  book_open: <BookOpen className="h-6 w-6" aria-hidden />,
  award: <Award className="h-6 w-6" aria-hidden />,
  pen_tool: <PenTool className="h-6 w-6" aria-hidden />,
  square: <Square className="h-6 w-6" aria-hidden />,
}

interface FormatGridProps {
  onPick: (format: CanvasFormat) => void
}

export default function LabCanvasFormatGrid({ onPick }: FormatGridProps) {
  const [filter, setFilter] = useState<'all' | FormatCategory>('all')
  const filtered =
    filter === 'all' ? CANVAS_FORMATS : CANVAS_FORMATS.filter((f) => f.category === filter)

  return (
    <section aria-labelledby="formatos-titulo" className="rounded-2xl border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="formatos-titulo" className="text-lg font-bold tracking-tight">
            🎯 Formatos de Criação Rápida
          </h2>
          <p className="text-sm text-muted-foreground">
            Selecione as dimensões ideais com resolução profissional configurada automaticamente.
          </p>
        </div>
        <div
          role="group"
          aria-label="Filtrar formatos por categoria"
          className="flex flex-wrap gap-1"
        >
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                'min-h-11 rounded-full px-4 text-sm font-semibold transition-colors',
                filter === f.id
                  ? 'bg-primary/10 text-primary ring-1 ring-primary/40'
                  : 'text-muted-foreground hover:bg-muted',
                FOCUS_RING,
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {filtered.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onPick(f)}
            aria-label={`Criar ${f.label} ${f.width}×${f.height}`}
            className={cn(
              'group flex flex-col items-center gap-1.5 rounded-2xl border bg-background p-4 text-center transition-all',
              'hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md',
              FOCUS_RING,
            )}
          >
            <span
              className={cn(
                'grid h-12 w-12 place-items-center rounded-xl',
                f.iconBg ?? 'bg-violet-100 text-violet-600',
              )}
            >
              {ICONS[f.icon] ?? <Square className="h-6 w-6" aria-hidden />}
            </span>
            <span className="text-sm font-bold text-foreground">{f.label}</span>
            <span className="text-xs text-muted-foreground">{f.subtitle}</span>
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
              {f.width}×{f.height}
            </span>
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Nenhum formato nesta categoria.
        </p>
      )}
    </section>
  )
}
