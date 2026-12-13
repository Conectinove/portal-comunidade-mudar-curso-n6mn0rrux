/**
 * Design tokens compartilhados do portal — a MESMA escala de espaçamento,
 * raios, sombras, tipografia e transições em todas as páginas.
 * Consumidos pelos componentes de src/components/design/ e pelos refinamentos
 * de página; nada aqui substitui o tema do Tailwind (classes utilitárias continuam).
 */
import { cn } from '@/lib/utils'
import { MDS } from '@/lib/mdsTokens'

/** MDS 1.1 (Premium Pearl UI) — cores do design system do usuário, reexportadas
 * para não criar um sistema paralelo: sempre importar daqui nos componentes. */
export const MDS_COLORS = MDS

/** Gradiente oficial MDS 1.1 (roxo → rosa). */
export const MDS_GRADIENT_BG = 'bg-[linear-gradient(110deg,var(--mds-purple),var(--mds-pink))]'
/** Cartão MDS: raio 22px, borda e sombra oficiais. */
export const MDS_CARD = cn(
  'rounded-[var(--mds-radius-card)] border border-[var(--mds-border)] bg-[var(--mds-card)]',
  'shadow-[var(--mds-shadow)]',
)
/** Hero MDS: raio 25px + gradiente radial suave no canto (classe .mds-hero no CSS). */
export const MDS_HERO_CLASS = 'mds-hero mds-enter'
/** Título hero MDS: clamp 30–52px, peso 900, letter-spacing -1.6px, line-height 1.05. */
export const MDS_HERO_TITLE = 'mds-hero-title'
/** Eyebrow do hero: caps pequeno. */
export const MDS_HERO_EYEBROW = 'mds-hero-eyebrow'
/** Botão primário gradiente MDS. */
export const MDS_BTN_PRIMARY = 'mds-btn mds-btn-primary'
/** Botão secundário claro MDS. */
export const MDS_BTN_SECONDARY = 'mds-btn mds-btn-secondary'
/** Item de navegação em pílula MDS (ativo = contorno roxo + fundo lilás). */
export const MDS_NAV_ITEM = 'mds-nav-item'
/** Texto padrão MDS (16px, line-height 1.55). */
export const MDS_BODY = 'text-[16px] leading-[1.55]'
/** Título de card MDS (18px/700). */
export const MDS_CARD_TITLE = 'text-[18px] font-bold leading-snug'
/** Nav 14px/650. */
export const MDS_NAV_TEXT = 'text-[14px] font-[650]'
/** Identificação superior 11px/750 (eyebrow/labels). */
export const MDS_TOP_IDENT = 'text-[11px] font-[750] uppercase tracking-wider'
/** Marca lateral 21px/900. */
export const MDS_BRAND_SIDE = 'text-[21px] font-black tracking-tight'
/** Texto secundário MDS. */
export const MDS_TEXT_SECONDARY = 'text-[var(--mds-text-secondary)]'
/** Transição MDS padrão (260ms). */
export const MDS_TRANSITION =
  'transition-[background-color,color,border-color,box-shadow,transform] duration-[260ms] ease-out'
/** Cartão MDS com hover lift (translateY(-3px) + sombra hover). */
export const MDS_CARD_HOVER = 'mds-surface mds-surface-hover'
/** Entrada suave MDS (translateY 12px → none, 450ms). */
export const MDS_ENTER = 'mds-enter'
/** Movimento flutuante delicado 5s. */
export const MDS_FLOAT = 'mds-float'
/** Botão MDS com :active scale(.98). */
export const MDS_BTN = 'mds-btn'
/** Raio de controles MDS (14px). */
export const MDS_RADIUS_CONTROL = 'rounded-[var(--mds-radius-control)]'
/** Raio de cartão MDS (22px). */
export const MDS_RADIUS_CARD = 'rounded-[var(--mds-radius-card)]'
/** Raio de hero MDS (25px). */
export const MDS_RADIUS_HERO = 'rounded-[var(--mds-radius-hero)]'
/** Sombra MDS padrão. */
export const MDS_SHADOW = 'shadow-[var(--mds-shadow)]'
/** Sombra MDS de hover. */
export const MDS_SHADOW_HOVER = 'shadow-[var(--mds-shadow-hover)]'
/** Borde MDS. */
export const MDS_BORDER = 'border-[var(--mds-border)]'
/** Superfície MDS (card branco pérola). */
export const MDS_SURFACE = 'bg-[var(--mds-card)]'
/** Fundo MDS claro (pérola) / escuro (premium). */
export const MDS_BG = 'bg-[var(--mds-bg)]'
/** Texto principal MDS. */
export const MDS_TEXT = 'text-[var(--mds-text)]'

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
