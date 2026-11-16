/**
 * Design tokens compartilhados do portal — a MESMA escala de espaçamento,
 * raios, sombras, tipografia e transições em todas as páginas.
 * Consumidos pelos componentes de src/components/design/ e pelos refinamentos
 * de página; nada aqui substitui o tema do Tailwind (classes utilitárias continuam).
 */
import { cn } from '@/lib/utils'

/** Transição padrão (200ms) para hover/active/focus em toda a superfície. */
export const TRANSITION = 'transition-colors duration-200 ease-out'

/** Combinação utilitária padrão de cartão coeso (claro e escuro). */
export const CARD_BASE = cn(
  'rounded-2xl border border-border/70 bg-card',
  'shadow-sm shadow-black/[0.03] dark:shadow-black/20',
  TRANSITION,
)

/** Elevação sutil no hover — usada em cartões clicáveis. */
export const HOVER_LIFT = cn(
  'hover:-translate-y-0.5 hover:shadow-md hover:border-primary/30',
  'transition-[transform,box-shadow,border-color] duration-200 ease-out',
)

/** Foco visível acessível (teclado) padronizado. */
export const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'

/** Alvo de toque mínimo (44px) para elementos clicáveis. */
export const TOUCH_TARGET = 'min-h-11 min-w-11'

/** Escala de título de seção padronizada (h2 nível de página). */
export const SECTION_TITLE = 'text-base sm:text-lg font-bold tracking-tight text-foreground'

/** Escala de subtítulo/descrição padronizada. */
export const SECTION_SUB = 'text-xs sm:text-sm text-muted-foreground'
