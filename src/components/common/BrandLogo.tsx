import React from 'react'
import { cn } from '@/lib/utils'
import { type BrandGlowTone, BRAND_GLOW_STYLES, resolveActiveBrandGlow } from '@/config/brandTheme'

// Assets oficiais salvos no projeto via save_uploaded_assets
import logoHorizontalPrimary from '@/assets/logo-mudarcurso-horizontal-refinado-v2-d2869.png'
import logoHorizontalAlt from '@/assets/logo-mudarcurso-horizontal-refinado-v3-bfbb4.png'
import logoSquareLilac from '@/assets/logo-mudarcurso-lilas-refinado-v2-bef48.png'

export const BRAND_ASSETS = {
  horizontal: '/logo-mudarcurso.svg',
  horizontalAlt: '/logo-mudarcurso.svg',
  horizontalLegacyPng: logoHorizontalPrimary,
  horizontalLegacyAltPng: logoHorizontalAlt,
  squareLilac: logoSquareLilac,
  faviconSvg: '/favicon.svg',
  vectorSvg: '/logo-mudarcurso.svg',
  vectorWhiteSvg: '/logo-mudarcurso-white.svg',
} as const

export const BRAND_INFO = {
  name: 'Portal MudarCurso.com.br',
  shortName: 'MudarCurso',
  portalDomain: 'mudarcurso.com.br',
  portalUrl: 'https://www.mudarcurso.com.br',
  supportEmail: 'oi@mudarcurso.com.br',
  contactEmail: 'oi@mudarcurso.com.br',
  phoneFormatted: '(11) 98765-4321',
  tagline: 'Foco, Rotina e Resultados',
  legalEntity: 'Portal MudarCurso.com.br · Comunidade & Plataforma Educacional',
} as const

export interface BrandLogoProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * Variante da logo:
   * - 'horizontal': logo oficial horizontal (símbolo + mudar curso .com.br)
   * - 'icon': apenas o símbolo/ícone (chevron "7" com o círculo de comunidade)
   * - 'square': formato avatar/quadrado com fundo lilás oficial
   * - 'white': versão mono branca com transparência para fundos escuros / gradiente roxo→rosa
   * - 'stacked': símbolo acima com o texto mudarcurso.com.br centralizado
   */
  variant?: 'horizontal' | 'icon' | 'square' | 'white' | 'stacked'
  /** Tamanho predefinido */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  /** Exibe também a legenda/domínio complementar abaixo quando aplicável */
  showTagline?: boolean
  /** Se deve ser clicável/link para home */
  href?: string
  /** Texto alternativo da imagem */
  alt?: string
  /** Classes extras para a imagem interna */
  imgClassName?: string
  /**
   * Ativa efeito hover profissional (scale sutil + glow roxo transparente).
   * Padrão true quando tem href ou se não for explicitamente desativado.
   * Em documentos (certificados, PDFs, impressos), desative passando interactive={false}.
   */
  interactive?: boolean
  /**
   * Efeito de entrada suave (fade-in elegante). Padrão true.
   */
  animateEntrance?: boolean
  /**
   * Tom sazonal ou personalizado do glow de hover e da animação de entrada:
   * - 'violet' (ou 'default'): Tom padrão oficial da marca (rgba(109,40,217,0.35))
   * - 'pink' (ou 'rosa'): Tom sazonal de lançamento de turmas (rgba(219,39,119,0.38))
   * Se omitido, consulta automaticamente a configuração central `BRAND_SEASONAL_CONFIG`
   * (mantendo violeta por padrão, ativando rosa quando a temporada de lançamento estiver ligada).
   */
  glowTone?: BrandGlowTone
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, { h: string; imgH: string }> = {
  xs: { h: 'h-6', imgH: 'h-6' },
  sm: { h: 'h-8', imgH: 'h-8' },
  md: { h: 'h-10', imgH: 'h-10' },
  lg: { h: 'h-12', imgH: 'h-12' },
  xl: { h: 'h-16', imgH: 'h-16' },
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal',
  size = 'md',
  showTagline = false,
  href,
  alt = BRAND_INFO.name,
  className,
  imgClassName,
  interactive,
  animateEntrance = true,
  glowTone,
  ...rest
}) => {
  const sizeClasses = SIZE_MAP[size] || SIZE_MAP.md

  // Determina o tom ativo do glow:
  // Se interactive=false (como em certificados ou carteirinhas), glow não é aplicado.
  const isInteractive = interactive !== undefined ? interactive : Boolean(href)
  const activeToneKey = resolveActiveBrandGlow(glowTone)
  const glowStyle = BRAND_GLOW_STYLES[activeToneKey]

  // Micro-interação de hover profissional conforme o tom sazonal:
  // - Violeta padrão: rgba(109,40,217,0.35)
  // - Rosa lançamento: rgba(219,39,119,0.38)
  const interactiveEffectClasses = isInteractive
    ? cn('cursor-pointer hover:scale-105 active:scale-95', glowStyle.hoverFilterClass)
    : ''

  const entranceAnimationClass = animateEntrance ? glowStyle.animateEntranceClass : ''

  const baseImageClasses = cn(
    'w-auto object-contain select-none transition-all duration-300 ease-out',
    entranceAnimationClass,
    sizeClasses.imgH,
    interactiveEffectClasses,
    imgClassName,
  )

  const content = (() => {
    // 1. SÍMBOLO PURO (ícone SVG vetorial de altíssima fidelidade baseado no logo oficial)
    if (variant === 'icon') {
      return (
        <div
          className={cn(
            'relative inline-flex items-center justify-center shrink-0 aspect-square rounded-2xl transition-all duration-300 ease-out',
            sizeClasses.h,
            isInteractive && 'hover:scale-105 active:scale-95',
          )}
        >
          <svg
            viewBox="0 0 100 100"
            className={cn(
              'w-full h-full transition-all duration-300',
              glowStyle.iconDropShadowClass,
              entranceAnimationClass,
              imgClassName,
            )}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="mcIconGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6D28D9" />
                <stop offset="100%" stopColor="#5B21E6" />
              </linearGradient>
            </defs>
            {/* Braço angular "7" arredondado */}
            <path
              d="M 24 16 L 80 25 C 88 26.5 90 35 84 41 L 62 82 C 58 89 48 90 42 85 C 38 81 39 74 43 68 L 63 41 L 24 35 C 16 33.5 16 23 24 16 Z"
              fill="url(#mcIconGrad)"
            />
            {/* Círculo de 3 pessoas com seta circular */}
            <g transform="translate(26, 48) scale(1.15)">
              <circle
                cx="12"
                cy="12"
                r="11"
                fill="none"
                stroke="#5B21E6"
                strokeWidth="2.2"
                strokeDasharray="45 8"
              />
              <path d="M 20 6 L 23 11 L 17 11 Z" fill="#5B21E6" transform="rotate(25 20 8)" />
              {/* Pessoa central */}
              <circle cx="12" cy="9.5" r="2.2" fill="#5B21E6" />
              <path
                d="M 8 16.5 C 8 13.8 9.8 12.2 12 12.2 C 14.2 12.2 16 13.8 16 16.5"
                stroke="#5B21E6"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
              />
              {/* Pessoa esquerda */}
              <circle cx="6.5" cy="11" r="1.8" fill="#5B21E6" />
              <path
                d="M 3.5 17 C 3.5 14.8 5 13.6 6.5 13.6 C 7.5 13.6 8.3 14.1 8.8 14.8"
                stroke="#5B21E6"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />
              {/* Pessoa direita */}
              <circle cx="17.5" cy="11" r="1.8" fill="#5B21E6" />
              <path
                d="M 20.5 17 C 20.5 14.8 19 13.6 17.5 13.6 C 16.5 13.6 15.7 14.1 15.2 14.8"
                stroke="#5B21E6"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </svg>
        </div>
      )
    }

    // 2. SQUARE LILÁS (avatar, favicon, cards e pino)
    if (variant === 'square') {
      return (
        <div
          className={cn(
            'relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-2xl shadow-xs border bg-[#EDE6FA] transition-all duration-300 ease-out',
            glowStyle.borderClass,
            sizeClasses.h,
            'aspect-square',
            isInteractive && cn('hover:scale-105', glowStyle.squareHoverClass),
          )}
        >
          <img
            src={BRAND_ASSETS.squareLilac}
            alt={alt}
            className={cn(
              'w-full h-full object-cover transition-transform duration-300',
              entranceAnimationClass,
              imgClassName,
            )}
            loading="eager"
          />
        </div>
      )
    }

    // 3. BRANCO/MONO (vetor 100% branco com transparência para fundos escuros / gradiente roxo→rosa)
    if (variant === 'white') {
      return (
        <div className={cn('inline-flex items-center gap-2.5 shrink-0', sizeClasses.h)}>
          <div className="relative inline-flex items-center">
            <img
              src={BRAND_ASSETS.vectorWhiteSvg}
              alt={alt}
              className={cn(
                'w-auto object-contain select-none transition-all duration-300 ease-out',
                entranceAnimationClass,
                sizeClasses.imgH,
                isInteractive &&
                  cn(
                    'cursor-pointer hover:scale-105 active:scale-95',
                    glowStyle.whiteVariantHoverClass,
                  ),
                imgClassName,
              )}
              style={{ maxHeight: '100%' }}
              loading="eager"
            />
          </div>
          {showTagline && (
            <span className="hidden sm:inline-block text-[11px] font-bold text-white/90 border-l border-white/25 pl-2.5 py-0.5 leading-none tracking-tight">
              Portal MudarCurso.com.br
            </span>
          )}
        </div>
      )
    }

    // 4. STACKED (Símbolo vertical oficial)
    if (variant === 'stacked') {
      return (
        <div className="inline-flex flex-col items-center text-center shrink-0">
          <img
            src={BRAND_ASSETS.squareLilac}
            alt={alt}
            className={cn(
              'rounded-3xl border shadow-md object-contain transition-all duration-300 ease-out',
              glowStyle.borderClass,
              sizeClasses.imgH,
              'w-auto',
              isInteractive && cn('hover:scale-105', glowStyle.stackedHoverClass),
              entranceAnimationClass,
              imgClassName,
            )}
            loading="eager"
          />
          {showTagline && (
            <span className="mt-2 text-xs font-black tracking-tight text-violet-950 dark:text-violet-100">
              Portal MudarCurso.com.br
            </span>
          )}
        </div>
      )
    }

    // 5. HORIZONTAL COMPLETO (Padrão para Topbars, cabeçalhos, checkout e landing)
    // Usa o SVG vetorial transparente oficial (/logo-mudarcurso.svg), flutuando sem caixa branca
    return (
      <div className={cn('inline-flex items-center gap-2.5 shrink-0 select-none', sizeClasses.h)}>
        <img
          src={BRAND_ASSETS.vectorSvg}
          alt={alt}
          className={baseImageClasses}
          style={{ maxHeight: '100%' }}
          loading="eager"
        />
        {showTagline && (
          <span
            className={cn(
              'hidden md:inline-flex flex-col text-left border-l pl-2.5 py-0.5 leading-none',
              glowStyle.borderClass,
            )}
          >
            <span
              className={cn(
                'text-[10px] font-black uppercase tracking-wider',
                glowStyle.badgeTextClass,
              )}
            >
              {activeToneKey === 'pink' ? 'Lançamento de Turmas' : 'Portal Oficial'}
            </span>
            <span className="text-[9px] font-semibold text-muted-foreground mt-0.5">
              oi@mudarcurso.com.br
            </span>
          </span>
        )}
      </div>
    )
  })()

  if (href) {
    return (
      <a
        {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={href}
        className={cn(
          'inline-flex items-center transition-transform focus:outline-hidden',
          className,
        )}
      >
        {content}
      </a>
    )
  }

  return (
    <div
      {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      className={cn('inline-flex items-center', className)}
    >
      {content}
    </div>
  )
}

export default BrandLogo
