// Componentes compartilhados de exibição de estrelas/nota média (frentes 1-3).
// Estrelas: preenchidas pela nota média; meia estrela via gradiente.
// Importe de cá em /avaliacoes, /planos-e-cursos e home pública.

import { Star } from 'lucide-react'

export function StarsDisplay({ value, size = 'h-3.5 w-3.5' }: { value: number; size?: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => {
        const full = value >= i + 1
        const partial = !full && value > i
        return (
          <span key={i} className="relative inline-flex">
            <Star className={`${size} text-slate-300`} />
            {partial && (
              <Star
                className={`${size} absolute inset-0 fill-amber-400 text-amber-400`}
                style={{ clipPath: `inset(0 ${(1 - (value - i)) * 100}% 0 0)` }}
              />
            )}
            {full && <Star className={`${size} absolute inset-0 fill-amber-400 text-amber-400`} />}
          </span>
        )
      })}
    </span>
  )
}

export function RatingBadge({
  average,
  count,
  size = 'sm',
}: {
  average: number
  count: number
  size?: 'sm' | 'md'
}) {
  if (count <= 0 && average <= 0) return null
  const textSize = size === 'md' ? 'text-sm' : 'text-xs'
  return (
    <span className={`inline-flex items-center gap-1 ${textSize} font-bold`}>
      <StarsDisplay value={average} size={size === 'md' ? 'h-4 w-4' : 'h-3 w-3'} />
      <span className="text-amber-600">{average > 0 ? average.toFixed(1) : '—'}</span>
      {count > 0 && <span className="text-muted-foreground font-medium">({count})</span>}
    </span>
  )
}
