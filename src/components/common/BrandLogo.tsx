import React from 'react'
import { cn } from '@/lib/utils'
import { type BrandGlowTone, BRAND_GLOW_STYLES, resolveActiveBrandGlow } from '@/config/brandTheme'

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
    // 1. SÍMBOLO PURO (ícone SVG vetorial com seta neon roxa + 3 pessoas da comunidade)
    if (variant === 'icon') {
      return (
        <div
          className={cn(
            'relative inline-flex items-center justify-center shrink-0 aspect-square rounded-xl transition-all duration-300 ease-out overflow-hidden',
            sizeClasses.h,
            isInteractive && 'hover:scale-105 active:scale-95',
          )}
        >
          <img
            src={BRAND_ASSETS.avatarNeon}
            alt={alt}
            className={cn(
              'w-full h-full object-cover rounded-xl transition-transform duration-300',
              glowStyle.iconDropShadowClass,
              entranceAnimationClass,
              imgClassName,
            )}
            loading="eager"
          />
        </div>
      )
    }

    // 2. SQUARE (avatar com imagem oficial neon da seta + círculo de pessoas)
    if (variant === 'square') {
      return (
        <div
          className={cn(
            'relative inline-flex items-center justify-center shrink-0 overflow-hidden rounded-2xl shadow-xs border border-[#38316c] bg-[#0F0B1F] transition-all duration-300 ease-out',
            glowStyle.borderClass,
            sizeClasses.h,
            'aspect-square',
            isInteractive && cn('hover:scale-105', glowStyle.squareHoverClass),
          )}
        >
          <img
            src={BRAND_ASSETS.avatarNeon}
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

    // 3. BRANCO/DARK BG (vetor com wordmark branco + rosa para fundos escuros oficiais #0F0B1F)
    if (variant === 'white') {
      return (
        <div className={cn('inline-flex items-center gap-2.5 shrink-0', sizeClasses.h)}>
          <div className="relative inline-flex items-center h-full">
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
            <span className="hidden sm:inline-block text-[11px] font-bold text-[#C4B5FD] border-l border-[#38316c] pl-2.5 py-0.5 leading-none tracking-tight">
              {BRAND_INFO.tagline}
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
            src={BRAND_ASSETS.avatarNeon}
            alt={alt}
            className={cn(
              'rounded-2xl border border-[#38316c] shadow-lg object-contain transition-all duration-300 ease-out',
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
            <span className="mt-2 text-xs font-black tracking-tight text-white font-display">
              MUDARCURSO
            </span>
          )}
        </div>
      )
    }

    // 5. HORIZONTAL COMPLETO (Padrão para Topbars, cabeçalhos, checkout e landing)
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
