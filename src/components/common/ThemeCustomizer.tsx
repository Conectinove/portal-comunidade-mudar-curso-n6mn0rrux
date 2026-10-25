import React from 'react'
import { Sun, Moon, Laptop, Palette, Check } from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { usePortalTheme, ACCENT_COLOR_OPTIONS, type ThemeMode } from '@/contexts/ThemeContext'
import { cn } from '@/lib/utils'

interface ThemeCustomizerProps {
  className?: string
  align?: 'start' | 'center' | 'end'
  variant?: 'button' | 'dropdown' | 'inline' | 'menu-item'
}

export const ThemeCustomizer: React.FC<ThemeCustomizerProps> = ({
  className,
  align = 'end',
  variant = 'button',
}) => {
  const { themeMode, setThemeMode, isDark, accentColor, setAccentColor } = usePortalTheme()

  const currentIcon = (() => {
    if (themeMode === 'system') return <Laptop className="h-4 w-4" />
    if (themeMode === 'dark') return <Moon className="h-4 w-4" />
    return <Sun className="h-4 w-4" />
  })()

  const currentModeLabel = (() => {
    if (themeMode === 'system') return 'Sistema'
    if (themeMode === 'dark') return 'Escuro'
    return 'Claro'
  })()

  const content = (
    <div className="space-y-3.5 p-3 sm:p-4 text-xs">
      {/* Título */}
      <div className="flex items-center justify-between pb-2 border-b border-border/60">
        <div>
          <span className="font-extrabold text-foreground text-xs uppercase tracking-wider block">
            Aparência & Tema
          </span>
          <span className="text-[10px] text-muted-foreground font-medium">
            Personalize o modo e a cor de destaque
          </span>
        </div>
        <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 px-2 py-0.5 rounded-full border border-violet-200 dark:border-violet-900">
          {currentModeLabel}
        </span>
      </div>

      {/* Opções de Tema: Claro / Escuro / Sistema */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider block">
          Tema
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { mode: 'light', label: 'Claro', icon: Sun },
              { mode: 'dark', label: 'Escuro', icon: Moon },
              { mode: 'system', label: 'Sistema', icon: Laptop },
            ] as const
          ).map(({ mode, label, icon: Icon }) => {
            const active = themeMode === mode
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setThemeMode(mode)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-center transition-all',
                  active
                    ? 'border-violet-600 bg-violet-600 text-white font-extrabold shadow-xs'
                    : 'border-border bg-card/70 text-muted-foreground font-bold hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-white' : 'text-foreground')} />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Cores de Destaque */}
      <div className="space-y-1.5 pt-1">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-extrabold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Palette className="h-3 w-3 text-violet-600 dark:text-violet-400" />
            Cor de destaque
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {ACCENT_COLOR_OPTIONS.map((opt) => {
            const active = accentColor === opt.key
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setAccentColor(opt.key)}
                className={cn(
                  'flex items-center gap-2 p-2 rounded-xl border text-left transition-all',
                  active
                    ? 'border-violet-600 bg-violet-50/70 text-violet-950 font-black dark:border-violet-600 dark:bg-violet-950/40 dark:text-white ring-1 ring-violet-600/30'
                    : 'border-border bg-card/70 text-muted-foreground font-semibold hover:bg-muted/60 hover:text-foreground',
                )}
              >
                <span
                  className="h-4 w-4 rounded-full shadow-2xs shrink-0 flex items-center justify-center text-white"
                  style={{ background: opt.gradient }}
                >
                  {active && <Check className="h-2.5 w-2.5" />}
                </span>
                <span className="truncate text-[11px] leading-tight">
                  {opt.name.split(' (')[0]}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <p className="text-[10px] text-muted-foreground leading-tight pt-1">
        As escolhas são salvas no seu navegador com transição suave em todas as superfícies.
      </p>
    </div>
  )

  if (variant === 'inline') {
    return (
      <div className={cn('rounded-2xl border border-border bg-card/60', className)}>{content}</div>
    )
  }

  if (variant === 'menu-item') {
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn('popover-menu-item justify-between w-full text-left', className)}
            aria-label="Personalizar aparência e tema"
          >
            <span className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-violet-500" />
              <span>Aparência & Tema</span>
            </span>
            <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300 bg-violet-100/70 dark:bg-violet-900/60 px-2 py-0.5 rounded-full">
              {currentModeLabel}
            </span>
          </button>
        </PopoverTrigger>
        <PopoverContent
          align={align}
          className="w-[280px] sm:w-[310px] p-0 rounded-2xl border-violet-100 dark:border-violet-900 shadow-xl overflow-hidden bg-card text-card-foreground z-50"
        >
          {content}
        </PopoverContent>
      </Popover>
    )
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn('theme-button hidden xs:inline-flex', className)}
          aria-label="Abrir opções de tema e cor"
          title={`Tema: ${currentModeLabel} · Clique para opções`}
        >
          <span className="relative h-4 w-4">{currentIcon}</span>
          <span className="hidden xl:inline">Tema: {currentModeLabel}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-[280px] sm:w-[310px] p-0 rounded-2xl border-violet-100 dark:border-violet-900 shadow-xl overflow-hidden bg-card text-card-foreground z-50"
      >
        {content}
      </PopoverContent>
    </Popover>
  )
}

export default ThemeCustomizer
