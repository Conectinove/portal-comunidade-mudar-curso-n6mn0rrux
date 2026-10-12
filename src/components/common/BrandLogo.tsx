import React from 'react'
import { cn } from '@/lib/utils'
import { type BrandGlowTone, BRAND_GLOW_STYLES, resolveActiveBrandGlow } from '@/config/brandTheme'
import { usePortalLogo } from '@/hooks/usePortalLogo'

// Assets oficiais salvos no projeto via save_uploaded_assets (Nova Marca Neon 2026)
import logoAvatarNeon from '@/assets/mudarcurso-avatar-neon-2026-3-02e31.jpg'
import logoAvatarAlt from '@/assets/mudarcurso-avatar-2026-1-24119.jpg'

export const BRAND_ASSETS = {
  horizontal: '/logo-mudarcurso.svg',
  horizontalAlt: '/logo-mudarcurso-white.svg',
  horizontalLegacyPng: logoAvatarNeon,
  horizontalLegacyAltPng: logoAvatarAlt,
  squareLilac: logoAvatarNeon,
  avatarNeon: logoAvatarNeon,
  avatarAlt: logoAvatarAlt,
  faviconSvg: '/favicon.svg',
  vectorSvg: '/logo-mudarcurso.svg',
  vectorWhiteSvg: '/logo-mudarcurso-white.svg',
} as const

export const BRAND_INFO = {
  name: 'MudarCurso',
  shortName: 'MudarCurso',
  portalDomain: 'mudarcurso.com.br',
  portalUrl: 'https://www.mudarcurso.com.br',
  supportEmail: 'oi@mudarcurso.com.br',
  contactEmail: 'oi@mudarcurso.com.br',
  phoneFormatted: '(11) 98765-4321',
  tagline: 'Descubra maneiras criativas de gerar renda.',
  taglineUpper: 'DESCUBRA MANEIRAS CRIATIVAS DE GERAR RENDA.',
  legalEntity: 'MudarCurso · Comunidade & Plataforma Educacional',
} as const

/**
 * Componente vetorial inline do Símbolo da Marca (Seta neon + pessoas)
 * Renderizado de forma vetorial cristalina com proporção 1:1 e viewBox calibrado.
 */
export const BrandSymbolIcon: React.FC<{
  className?: string
  glow?: boolean
}> = ({ className, glow = true }) => {
  return (
    <svg
      viewBox="0 0 100 100"
      className={cn('aspect-square shrink-0 select-none overflow-visible', className)}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bsArrowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9333EA" />
          <stop offset="50%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        {glow && (
          <filter id="bsNeonGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        )}
      </defs>

      {/* Seta Chevron Neon */}
      <path
        d="M 20 12 L 52 12 L 90 50 L 52 88 L 20 88 L 58 50 Z"
        fill="url(#bsArrowGrad)"
        filter={glow ? 'url(#bsNeonGlow)' : undefined}
        stroke="#C4B5FD"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Círculo com pessoas da comunidade */}
      <g transform="translate(34, 50)">
        <circle cx="0" cy="0" r="24" fill="#0F0B1F" stroke="#C4B5FD" strokeWidth="2.6" />
        {/* Pessoa central */}
        <circle cx="0" cy="-5" r="5.2" fill="#FFFFFF" />
        <path d="M -8.5 10.5 C -8.5 5.5 -4.2 3 0 3 C 4.2 3 8.5 5.5 8.5 10.5 Z" fill="#FFFFFF" />
        {/* Pessoa esquerda */}
        <circle cx="-10.5" cy="-2.5" r="3.6" fill="#C4B5FD" />
        <path
          d="M -15.5 10.5 C -15.5 7 -13 5 -10.5 5 C -8.8 5 -7.2 5.8 -6.3 7 C -7.5 8 -8.3 9.2 -8.6 10.5 Z"
          fill="#C4B5FD"
        />
        {/* Pessoa direita */}
        <circle cx="10.5" cy="-2.5" r="3.6" fill="#C4B5FD" />
        <path
          d="M 15.5 10.5 C 15.5 7 13 5 10.5 5 C 8.8 5 7.2 5.8 6.3 7 C 7.5 8 8.3 9.2 8.6 10.5 Z"
          fill="#C4B5FD"
        />
      </g>
    </svg>
  )
}

export interface BrandLogoProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * Variante da logo:
   * - 'horizontal': logo oficial horizontal (símbolo + mudar curso .com.br)
   * - 'icon': apenas o símbolo/ícone vetorial da seta neon + círculo
   * - 'responsive': mostra o símbolo no mobile (<640px) e a logo completa no desktop (ou wordmark compacto)
   * - 'square': formato avatar/quadrado com fundo escuro oficial #0F0B1F
   * - 'white': versão mono branca com transparência para fundos escuros / gradiente roxo→rosa
   * - 'stacked': símbolo acima com o texto mudarcurso.com.br centralizado
   */
  variant?: 'horizontal' | 'icon' | 'responsive' | 'square' | 'white' | 'stacked'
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
   */
  glowTone?: BrandGlowTone
}

const SIZE_MAP: Record<
  NonNullable<BrandLogoProps['size']>,
  { h: string; imgH: string; iconH: string }
> = {
  xs: { h: 'h-6', imgH: 'h-6', iconH: 'h-6 w-6' },
  sm: { h: 'h-7 sm:h-8', imgH: 'h-7 sm:h-8', iconH: 'h-7 w-7' },
  md: { h: 'h-8 sm:h-9 md:h-10', imgH: 'h-8 sm:h-9 md:h-10', iconH: 'h-8 w-8 sm:h-9 sm:w-9' },
  lg: { h: 'h-10 sm:h-12', imgH: 'h-10 sm:h-12', iconH: 'h-10 w-10 sm:h-12 sm:w-12' },
  xl: { h: 'h-12 sm:h-16', imgH: 'h-12 sm:h-16', iconH: 'h-12 w-12 sm:h-16 sm:w-16' },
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
  const interactiveEffectClasses = isInteractive
    ? cn('cursor-pointer hover:scale-[1.02] active:scale-[0.98]', glowStyle.hoverFilterClass)
    : ''

  const entranceAnimationClass = animateEntrance ? glowStyle.animateEntranceClass : ''
  const { logo: customLogo } = usePortalLogo()
  const customLogoUrl = customLogo?.url?.trim()

  const baseImageClasses = cn(
    'w-auto max-w-none object-contain select-none transition-all duration-300 ease-out',
    entranceAnimationClass,
    sizeClasses.imgH,
    interactiveEffectClasses,
    imgClassName,
  )

  // Se houver logo customizada definida pelo admin_master e não for variante de símbolo puro
  const renderCustomLogo = () => {
    if (!customLogoUrl || variant === 'icon') return null
    return (
      <div className={cn('inline-flex items-center gap-2.5 shrink-0 select-none', sizeClasses.h)}>
        <img
          src={customLogoUrl}
          alt={customLogo.alt || alt}
          className={cn(baseImageClasses)}
          style={{ maxHeight: '100%', maxWidth: '240px' }}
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
              {BRAND_INFO.tagline}
            </span>
          </span>
        )}
      </div>
    )
  }

  const customLogoNode = renderCustomLogo()

  const content = (() => {
    if (customLogoNode) {
      return customLogoNode
    }

    // 1. SÍMBOLO PURO (ícone SVG vetorial cristalino com seta neon roxa + pessoas da comunidade)
    if (variant === 'icon') {
      return (
        <div
          className={cn(
            'relative inline-flex items-center justify-center shrink-0 aspect-square transition-all duration-300 ease-out',
            sizeClasses.iconH,
            isInteractive && 'hover:scale-105 active:scale-95',
          )}
        >
          <BrandSymbolIcon className={cn('w-full h-full', entranceAnimationClass, imgClassName)} />
        </div>
      )
    }

    // 2. SQUARE (avatar com borda neon e fundo escuro oficial #0F0B1F)
    if (variant === 'square') {
      return (
        <div
          className={cn(
            'relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-2xl shadow-xs border border-[#38316c] bg-[#0F0B1F] p-1.5 transition-all duration-300 ease-out',
            glowStyle.borderClass,
            sizeClasses.h,
            'aspect-square',
            isInteractive && cn('hover:scale-105', glowStyle.squareHoverClass),
          )}
        >
          <BrandSymbolIcon className={cn('w-full h-full', entranceAnimationClass, imgClassName)} />
        </div>
      )
    }

    // 3. RESPONSIVO: Ícone puro em telas ultra-compactas (<480px) ou Wordmark completo acima
    if (variant === 'responsive') {
      return (
        <div className={cn('inline-flex items-center gap-2 shrink-0 select-none', sizeClasses.h)}>
          {/* Versão Mobile Compacta (<540px): Símbolo vetorial nítido + wordmark estilizado ultra-legível */}
          <div className="flex xs:hidden items-center gap-2">
            <div className="relative inline-flex items-center justify-center h-8 w-8 shrink-0">
              <BrandSymbolIcon className="w-full h-full" />
            </div>
            <div className="flex items-baseline font-display text-[15px] font-black tracking-tight leading-none">
              <span className="text-[#6D28D9] dark:text-white">MUDAR</span>
              <span className="text-[#DB2777] dark:text-[#F472B6]">CURSO</span>
            </div>
          </div>

          {/* Versão normal para telas >= 480px / desktop */}
          <div className="hidden xs:inline-flex items-center gap-2">
            <img
              src={BRAND_ASSETS.vectorSvg}
              alt={alt}
              className={cn(baseImageClasses, 'dark:hidden')}
              style={{ maxHeight: '100%' }}
              loading="eager"
            />
            <img
              src={BRAND_ASSETS.vectorWhiteSvg}
              alt={alt}
              className={cn(baseImageClasses, 'hidden dark:inline-block')}
              style={{ maxHeight: '100%' }}
              loading="eager"
            />
          </div>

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
                {BRAND_INFO.tagline}
              </span>
            </span>
          )}
        </div>
      )
    }

    // 4. BRANCO/DARK BG (vetor com wordmark branco + rosa para fundos escuros oficiais #0F0B1F)
    if (variant === 'white') {
      return (
        <div className={cn('inline-flex items-center gap-2.5 shrink-0', sizeClasses.h)}>
          <div className="relative inline-flex items-center h-full">
            <img
              src={BRAND_ASSETS.vectorWhiteSvg}
              alt={alt}
              className={cn(
                'w-auto max-w-none object-contain select-none transition-all duration-300 ease-out',
                entranceAnimationClass,
                sizeClasses.imgH,
                isInteractive &&
                  cn(
                    'cursor-pointer hover:scale-[1.02] active:scale-[0.98]',
                    glowStyle.whiteVariantHoverClass,
                  ),
                imgClassName,
              )}
              style={{ maxHeight: '100%' }}
              loading="eager"
            />
          </div>
          {showTagline && (
            <span className="hidden sm:inline-block text-[11px] font-bold text-[#C4B5FD] border-l border-[#38316c] pl-2.5 py-0.5 leading-none tracking-tight">
              {BRAND_INFO.tagline}
            </span>
          )}
        </div>
      )
    }

    // 5. STACKED (Símbolo vertical oficial)
    if (variant === 'stacked') {
      return (
        <div className="inline-flex flex-col items-center text-center shrink-0">
          <div
            className={cn(
              'rounded-2xl border border-[#38316c] bg-[#0F0B1F] p-3 shadow-lg transition-all duration-300 ease-out',
              glowStyle.borderClass,
              sizeClasses.iconH,
              isInteractive && cn('hover:scale-105', glowStyle.stackedHoverClass),
              entranceAnimationClass,
              imgClassName,
            )}
          >
            <BrandSymbolIcon className="w-full h-full" />
          </div>
          {showTagline && (
            <span className="mt-2 text-xs font-black tracking-tight text-white font-display">
              MUDARCURSO
            </span>
          )}
        </div>
      )
    }

    // 6. HORIZONTAL COMPLETO (Padrão para Topbars, cabeçalhos, checkout e landing)
    // Usa o SVG vetorial oficial (/logo-mudarcurso.svg ou /logo-mudarcurso-white.svg no dark mode)
    return (
      <div className={cn('inline-flex items-center gap-2.5 shrink-0 select-none', sizeClasses.h)}>
        {/* Renderiza o logo horizontal com versão clara/neon para dark mode */}
        <img
          src={BRAND_ASSETS.vectorSvg}
          alt={alt}
          className={cn(baseImageClasses, 'dark:hidden')}
          style={{ maxHeight: '100%' }}
          loading="eager"
        />
        <img
          src={BRAND_ASSETS.vectorWhiteSvg}
          alt={alt}
          className={cn(baseImageClasses, 'hidden dark:inline-block')}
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
              {BRAND_INFO.tagline}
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
