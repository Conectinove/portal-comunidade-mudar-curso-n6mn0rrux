/**
 * MDS 1.1 — "Premium Pearl UI" (MUDAR OS BRASIL 2027)
 * Tokens LITERAIS do design system do usuário — fonte única da verdade visual.
 * Outros arquivos importam daqui (nunca redeclarar os hexes).
 */

import type { CSSProperties } from 'react'

// ===== Cores =====
export const MDS = {
  purple: '#7626E8',
  pink: '#FA4D98',
  gradient: 'linear-gradient(110deg, #7626e8, #ed408e)',
  pearlLight: '#FAF9FC',
  pearlLightAlt: '#FCFBFE',
  premiumDark: '#141222',
  card: '#FFFFFF',
  text: '#19152D',
  textSecondary: '#536179',
  border: '#E9E3F2',
  shadow: '0 8px 26px #7626e809',
  shadowHover: '0 8px 24px #7626e817',
} as const

// ===== Tipografia (tabela literal do usuário) =====
export const MDS_TYPE = {
  heroPlanner: { min: 36, max: 72, weight: 900 },
  heroPortal: { min: 30, max: 52, weight: 900, tracking: '-1.6px', lineHeight: 1.05 },
  brandSide: { size: 21, weight: 900 },
  cardTitle: { size: 18, weight: 700 },
  body: { size: 16, lineHeight: 1.55 },
  nav: { size: 14, weight: 650 },
  topIdent: { size: 11, weight: 750 },
  largeFont: { size: 19 },
} as const

// ===== Formas e motion =====
export const MDS_SHAPE = {
  radiusCard: 22, // 22–24
  radiusHero: 25,
  radiusControl: 14,
  transition: 260, // 220–320ms
  enterDuration: 450, // translateY(12px) → none
  floatDuration: 5, // movimento flutuante delicado (s)
  activeScale: 0.98,
  hoverLift: -3,
} as const

/** clamp() pronto para o título hero do portal (30–52px, peso 900) */
export const mdsHeroClamp = `clamp(${MDS_TYPE.heroPortal.min}px, 6vw, ${MDS_TYPE.heroPortal.max}px)`

/** clamp() do hero do Planner (36–72px, peso 900) */
export const mdsPlannerHeroClamp = `clamp(${MDS_TYPE.heroPlanner.min}px, 8vw, ${MDS_TYPE.heroPlanner.max}px)`

/** Seta um CSS custom property com valor MDS (uso inline em componentes) */
export function mdsVar(name: string, value: string): React.CSSProperties {
  return { [`--mds-${name}` as string]: value } as CSSProperties
}
