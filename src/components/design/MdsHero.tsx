import React from 'react'
import { cn } from '@/lib/utils'
import { MDS_ENTER, MDS_HERO_EYEBROW, MDS_HERO_TITLE } from '@/lib/designTokens'

interface MdsHeroProps {
  /** Eyebrow em caps pequeno (ex.: "SUA CENTRAL DE PRODUTIVIDADE") */
  eyebrow?: string
  /** Título peso 900 — clamp 30–52px no portal, 36–72px com size="planner" */
  title: React.ReactNode
  /** Parágrafo de apoio (texto secundário) */
  subtitle?: React.ReactNode
  /** Botões de ação (renderizados após o parágrafo) */
  actions?: React.ReactNode
  /** Visual extra à direita (ilustração etc.) */
  media?: React.ReactNode
  /** "planner" usa clamp 36–72px; padrão usa 30–52px */
  size?: 'portal' | 'planner'
  className?: string
}

/**
 * Hero MDS 1.1 (padrão da captura do Planner 360): eyebrow caps, título peso 900
 * com letter-spacing -1.6px, parágrafo, botão primário gradiente + secundário,
 * gradiente radial suave no canto e entrada suave (translateY 12px → none).
 */
export function MdsHero({
  eyebrow,
  title,
  subtitle,
  actions,
  media,
  size = 'portal',
  className,
}: MdsHeroProps) {
  return (
    <section
      className={cn('mds-hero mds-enter', className)}
      aria-labelledby={typeof title === 'string' ? 'mds-hero-title' : undefined}
    >
      <div className={cn('flex flex-col gap-3', media && 'sm:flex-row sm:items-center')}>
        <div className="flex-1 min-w-0">
          {eyebrow && <p className={cn(MDS_HERO_EYEBROW, 'mb-2')}>{eyebrow}</p>}
          <h1
            id={typeof title === 'string' ? 'mds-hero-title' : undefined}
            className={MDS_HERO_TITLE}
            style={size === 'planner' ? { fontSize: 'var(--mds-font-hero-planner)' } : undefined}
          >
            {title}
          </h1>
          {subtitle && <p className="mds-hero-subtitle mt-2 max-w-2xl">{subtitle}</p>}
          {actions && <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {media && (
          <div className="shrink-0 self-center sm:self-end" aria-hidden={!media}>
            {media}
          </div>
        )}
      </div>
    </section>
  )
}

/** Par de botões padrão do hero: primário gradiente + secundário claro. */
export function MdsHeroActions({
  primary,
  secondary,
}: {
  primary: React.ReactNode
  secondary?: React.ReactNode
}) {
  return (
    <>
      {primary}
      {secondary}
    </>
  )
}

export default MdsHero
