import { useState, useEffect } from 'react'
import {
  COLOR_THEMES,
  FONT_SIZES,
  applyColorTheme,
  applyFontSize,
  getStoredColorTheme,
  getStoredFontSize,
  type ColorThemeKey,
  type FontSizeKey,
} from '@/lib/accessibility'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Check, Eye, Palette, Type, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AccessibilityQuickControlProps {
  className?: string
  align?: 'start' | 'center' | 'end'
}

export function AccessibilityQuickControl({
  className,
  align = 'end',
}: AccessibilityQuickControlProps) {
  const [colorTheme, setColorTheme] = useState<ColorThemeKey>('padrao')
  const [fontSize, setFontSize] = useState<FontSizeKey>('padrao')
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    setColorTheme(getStoredColorTheme())
    setFontSize(getStoredFontSize())
  }, [isOpen])

  const handleSelectTheme = (key: ColorThemeKey) => {
    setColorTheme(key)
    applyColorTheme(key)
  }

  const handleSelectFontSize = (key: FontSizeKey) => {
    setFontSize(key)
    applyFontSize(key)
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn('icon-button relative transition hover:scale-105', className)}
          title="Acessibilidade: Esquema de Cores e Tamanho de Fonte"
          aria-label="Controle de Acessibilidade: Esquema de Cores e Aumento de Fonte"
        >
          <Eye className="h-4 w-4 text-violet-500 hover:text-violet-600 dark:text-violet-300" />
          <span className="sr-only">Acessibilidade</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-[340px] max-w-[94vw] p-4 rounded-2xl border-violet-100 dark:border-violet-900 shadow-xl space-y-4"
      >
        <div className="flex items-center justify-between border-b border-violet-100 dark:border-violet-900/60 pb-2.5">
          <div className="flex items-center gap-2">
            <Eye className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <span className="text-xs font-black uppercase tracking-wider text-foreground">
              Acessibilidade Rápida
            </span>
          </div>
          <span className="text-[10px] text-muted-foreground font-semibold">Salvo no portal</span>
        </div>

        {/* Esquema de cores */}
        <div className="space-y-2">
          <label className="flex items-center gap-1.5 text-xs font-black text-foreground">
            <Palette className="h-3.5 w-3.5 text-violet-500" />
            Esquema de Cores de Destaque
          </label>
          <div className="grid grid-cols-2 gap-2">
            {COLOR_THEMES.map((theme) => {
              const active = colorTheme === theme.key
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => handleSelectTheme(theme.key)}
                  className={cn(
                    'flex items-center gap-2 p-2 rounded-xl border text-xs font-bold text-left transition',
                    active
                      ? 'border-violet-600 bg-violet-50/70 text-violet-950 dark:border-violet-500 dark:bg-violet-950/40 dark:text-white ring-1 ring-violet-500/30'
                      : 'border-border bg-card/60 text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  <span
                    className="h-4 w-4 rounded-full shadow-xs shrink-0 flex items-center justify-center text-white"
                    style={{ background: theme.previewGradient }}
                  >
                    {active && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate text-[11px]">{theme.name.split(' (')[0]}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Tamanho de Fonte */}
        <div className="space-y-2 border-t border-violet-100 dark:border-violet-900/40 pt-3">
          <label className="flex items-center gap-1.5 text-xs font-black text-foreground">
            <Type className="h-3.5 w-3.5 text-violet-500" />
            Tamanho de Fonte Global
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {FONT_SIZES.map((f) => {
              const active = fontSize === f.key
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => handleSelectFontSize(f.key)}
                  className={cn(
                    'flex flex-col items-center justify-center p-2 rounded-xl border text-center transition min-h-[44px]',
                    active
                      ? 'border-violet-600 bg-violet-600 text-white font-black shadow-xs'
                      : 'border-border bg-card/60 text-muted-foreground font-bold hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  <span className="text-xs">{f.label.split(' (')[0]}</span>
                  <span
                    className={cn(
                      'text-[9px]',
                      active ? 'text-violet-100' : 'text-muted-foreground',
                    )}
                  >
                    {f.percentage}
                  </span>
                </button>
              )
            })}
          </div>
          <p className="text-[10px] text-muted-foreground leading-tight pt-1">
            Ajusta o dimensionamento relativo dos textos em todas as telas da comunidade.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  )
}
