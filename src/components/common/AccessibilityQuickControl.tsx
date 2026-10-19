import { useState, useEffect, useRef } from 'react'
import {
  COLOR_THEMES,
  FONT_SIZES,
  DEFAULT_ACCESSIBILITY_PREFERENCES,
  getStoredAccessibilityPreferences,
  saveUserAccessibilityPreferences,
  fetchUserAccessibilityPreferences,
  type ColorThemeKey,
  type FontSizeKey,
  type TextSpacingLevel,
  type ColorBlindMode,
  type AdvancedAccessibilityPreferences,
} from '@/lib/accessibility'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  Check,
  Eye,
  Palette,
  Type,
  Sliders,
  RotateCcw,
  Sparkles,
  Contrast,
  Volume2,
  MousePointer,
  Link2,
  AlignJustify,
  SunMoon,
  Loader2,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'

interface AccessibilityQuickControlProps {
  className?: string
  align?: 'start' | 'center' | 'end'
}

export function AccessibilityQuickControl({
  className,
  align = 'end',
}: AccessibilityQuickControlProps) {
  const [prefs, setPrefs] = useState<AdvancedAccessibilityPreferences>(() =>
    getStoredAccessibilityPreferences(),
  )
  const [isOpen, setIsOpen] = useState(false)
  const [persistedInCloud, setPersistedInCloud] = useState<boolean>(false)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [advancedOpen, setAdvancedOpen] = useState<boolean>(true)

  // Ao abrir o popover ou inicializar, sincroniza preferências
  useEffect(() => {
    let mounted = true
    const currentLocal = getStoredAccessibilityPreferences()
    setPrefs(currentLocal)

    if (pb.authStore.isValid && pb.authStore.record?.id) {
      fetchUserAccessibilityPreferences().then(({ preferences, persistedInCloud: inCloud }) => {
        if (!mounted) return
        setPrefs(preferences)
        setPersistedInCloud(inCloud)
      })
    } else {
      setPersistedInCloud(false)
    }

    return () => {
      mounted = false
    }
  }, [isOpen])

  // Listener para evento customizado de preferências caso outra tela altere
  useEffect(() => {
    const handleChanged = (e: Event) => {
      const customEvent = e as CustomEvent<AdvancedAccessibilityPreferences>
      if (customEvent.detail) {
        setPrefs(customEvent.detail)
      }
    }
    window.addEventListener('accessibilityPreferencesChanged', handleChanged)
    return () => {
      window.removeEventListener('accessibilityPreferencesChanged', handleChanged)
    }
  }, [])

  // Atualização otimista com persistência imediata
  const updatePreference = async <K extends keyof AdvancedAccessibilityPreferences>(
    key: K,
    val: AdvancedAccessibilityPreferences[K],
  ) => {
    const next: AdvancedAccessibilityPreferences = { ...prefs, [key]: val }
    setPrefs(next)
    setIsSaving(true)

    try {
      const res = await saveUserAccessibilityPreferences(next)
      setPersistedInCloud(res.persistedInCloud)
    } catch (err) {
      console.error('Erro ao salvar acessibilidade:', err)
    } finally {
      setIsSaving(false)
    }
  }

  // Restaurar padrões
  const handleResetDefaults = async () => {
    setPrefs(DEFAULT_ACCESSIBILITY_PREFERENCES)
    setIsSaving(true)
    try {
      const res = await saveUserAccessibilityPreferences(DEFAULT_ACCESSIBILITY_PREFERENCES)
      setPersistedInCloud(res.persistedInCloud)
      toast.success('Padrões de acessibilidade restaurados com sucesso!')
    } catch {
      toast.error('Erro ao restaurar padrões.')
    } finally {
      setIsSaving(false)
    }
  }

  // Atalho para pular para o conteúdo principal
  const handleSkipToMain = () => {
    const target =
      document.getElementById('main-content') ||
      document.querySelector('main') ||
      document.querySelector('.app-main')
    if (target) {
      target.focus()
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      toast.info('Foco movido para o conteúdo principal.')
      setIsOpen(false)
    } else {
      window.scrollTo({ top: 120, behavior: 'smooth' })
      setIsOpen(false)
    }
  }

  // Contagem de ajustes ativos para feedback rápido
  const activeAdvancedCount = [
    prefs.highContrast,
    prefs.reducedMotion,
    prefs.dyslexicFont,
    prefs.underlineLinks,
    prefs.textSpacing !== 'normal',
    prefs.largeCursor,
    prefs.colorBlindMode !== 'nenhum',
    prefs.monochrome,
    prefs.enhancedScreenReader,
  ].filter(Boolean).length

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            'icon-button relative transition hover:scale-105',
            activeAdvancedCount > 0 &&
              'ring-2 ring-[#6B03ED]/50 bg-violet-50 dark:bg-violet-950/60 text-[#6B03ED]',
            className,
          )}
          title="Centro de Acessibilidade: Esquema de Cores, Fontes e Recursos Avançados"
          aria-label="Abrir Centro de Acessibilidade Avançado"
        >
          <Eye className="h-4 w-4 text-[#6B03ED] dark:text-violet-300" />
          {activeAdvancedCount > 0 && (
            <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-[#6B03ED] text-[9px] font-black text-white flex items-center justify-center">
              {activeAdvancedCount}
            </span>
          )}
          <span className="sr-only">Acessibilidade</span>
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        className="w-[380px] max-w-[95vw] p-0 rounded-2xl border-violet-100 dark:border-violet-900 shadow-2xl overflow-hidden bg-card text-card-foreground"
      >
        {/* Cabeçalho do painel */}
        <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-violet-100 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/70 via-purple-50/40 to-pink-50/50 dark:from-violet-950/40 dark:to-card">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-[#6B03ED] text-white flex items-center justify-center shadow-xs">
              <Eye className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-foreground block leading-tight">
                ACESSIBILIDADE RÁPIDA
              </span>
              <span className="text-[10px] text-muted-foreground font-medium">
                Centro Avançado de Inclusão
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isSaving ? (
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground font-semibold">
                <Loader2 className="h-3 w-3 animate-spin text-[#6B03ED]" />
                Salvando...
              </span>
            ) : persistedInCloud ? (
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 dark:text-emerald-300 font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                <CheckCircle2 className="h-2.5 w-2.5" /> Salvo no portal
              </span>
            ) : (
              <span className="text-[10px] text-muted-foreground font-semibold">
                Salvo no navegador
              </span>
            )}
          </div>
        </div>

        {/* Corpo com scroll suave */}
        <div className="max-h-[75vh] overflow-y-auto p-4 space-y-4">
          {/* Seção 1: Esquema de Cores de Destaque */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-black text-foreground">
              <Palette className="h-3.5 w-3.5 text-[#6B03ED]" />
              Esquema de Cores de Destaque
            </label>
            <div className="grid grid-cols-2 gap-2">
              {COLOR_THEMES.map((theme) => {
                const active = prefs.colorTheme === theme.key
                return (
                  <button
                    key={theme.key}
                    type="button"
                    onClick={() => updatePreference('colorTheme', theme.key)}
                    className={cn(
                      'flex items-center gap-2 p-2 rounded-xl border text-xs font-bold text-left transition',
                      active
                        ? 'border-[#6B03ED] bg-violet-50/70 text-violet-950 dark:border-[#6B03ED] dark:bg-violet-950/40 dark:text-white ring-1 ring-[#6B03ED]/30'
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

          {/* Seção 2: Tamanho de Fonte Global */}
          <div className="space-y-2 border-t border-violet-100 dark:border-violet-900/40 pt-3">
            <label className="flex items-center gap-1.5 text-xs font-black text-foreground">
              <Type className="h-3.5 w-3.5 text-[#6B03ED]" />
              Tamanho de Fonte Global
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {FONT_SIZES.map((f) => {
                const active = prefs.fontSize === f.key
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => updatePreference('fontSize', f.key)}
                    className={cn(
                      'flex flex-col items-center justify-center p-2 rounded-xl border text-center transition min-h-[44px]',
                      active
                        ? 'border-[#6B03ED] bg-[#6B03ED] text-white font-black shadow-xs'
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

          {/* Seção 3: Ajustes Avançados (Colapsável/Destaque) */}
          <div className="border-t border-violet-100 dark:border-violet-900/40 pt-3 space-y-3">
            <div
              onClick={() => setAdvancedOpen((v) => !v)}
              className="flex items-center justify-between cursor-pointer select-none py-1 group"
            >
              <div className="flex items-center gap-1.5">
                <Sliders className="h-3.5 w-3.5 text-[#6B03ED]" />
                <span className="text-xs font-black text-foreground uppercase tracking-wider">
                  Ajustes Avançados
                </span>
                {activeAdvancedCount > 0 && (
                  <span className="rounded-full bg-[#6B03ED]/15 text-[#6B03ED] dark:text-violet-300 px-1.5 py-0.2 text-[9px] font-black">
                    {activeAdvancedCount} ativo{activeAdvancedCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <ChevronDown
                className={cn(
                  'h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 group-hover:text-foreground',
                  advancedOpen && 'rotate-180',
                )}
              />
            </div>

            {advancedOpen && (
              <div className="space-y-2.5 pt-1">
                {/* 1. Alto Contraste */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Contrast className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Alto contraste
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Aumenta o contraste das cores e bordas em todo o portal.
                    </p>
                  </div>
                  <Switch
                    checked={prefs.highContrast}
                    onCheckedChange={(val) => updatePreference('highContrast', val)}
                    aria-label="Ativar Alto contraste"
                  />
                </div>

                {/* 2. Reduzir Movimento */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Reduzir movimento
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Desativa animações e transições visuais dinâmicas.
                    </p>
                  </div>
                  <Switch
                    checked={prefs.reducedMotion}
                    onCheckedChange={(val) => updatePreference('reducedMotion', val)}
                    aria-label="Ativar Redução de movimento"
                  />
                </div>

                {/* 3. Fonte Amigável para Dislexia */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Type className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Fonte amigável para dislexia
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Aplica tipografia com traçado reforçado para facilitar a leitura.
                    </p>
                  </div>
                  <Switch
                    checked={prefs.dyslexicFont}
                    onCheckedChange={(val) => updatePreference('dyslexicFont', val)}
                    aria-label="Ativar Fonte para dislexia"
                  />
                </div>

                {/* 4. Sublinhar Links */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Link2 className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Sublinhar links
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Adiciona sublinhado visível a todos os links da página.
                    </p>
                  </div>
                  <Switch
                    checked={prefs.underlineLinks}
                    onCheckedChange={(val) => updatePreference('underlineLinks', val)}
                    aria-label="Ativar Sublinhar links"
                  />
                </div>

                {/* 5. Espaçamento de Texto (Segmented Control com 3 níveis) */}
                <div className="p-2.5 rounded-xl border border-border bg-card/50 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <AlignJustify className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Espaçamento de texto
                    </strong>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Expande o entrelinhas e espaçamento entre palavras.
                  </p>
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {(
                      [
                        { key: 'normal', label: 'Normal' },
                        { key: 'amplo', label: 'Amplo' },
                        { key: 'extra', label: 'Extra' },
                      ] as const
                    ).map((lvl) => {
                      const active = prefs.textSpacing === lvl.key
                      return (
                        <button
                          key={lvl.key}
                          type="button"
                          onClick={() => updatePreference('textSpacing', lvl.key)}
                          className={cn(
                            'py-1.5 px-2 rounded-lg text-[11px] font-bold border transition text-center',
                            active
                              ? 'border-[#6B03ED] bg-[#6B03ED] text-white shadow-xs'
                              : 'border-border bg-background/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                          )}
                        >
                          {lvl.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 6. Cursor Ampliado */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <MousePointer className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Cursor ampliado
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Cursor maior com cores de alto contraste para fácil localização.
                    </p>
                  </div>
                  <Switch
                    checked={prefs.largeCursor}
                    onCheckedChange={(val) => updatePreference('largeCursor', val)}
                    aria-label="Ativar Cursor ampliado"
                  />
                </div>

                {/* 7. Modo Daltônico (Segmented) */}
                <div className="p-2.5 rounded-xl border border-border bg-card/50 space-y-1.5">
                  <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5 text-[#6B03ED]" />
                    Filtro para daltonismo
                  </strong>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Ajuste espectral óptico para distinção de cores.
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {(
                      [
                        { key: 'nenhum', label: 'Desativado' },
                        { key: 'protanopia', label: 'Protanopia (Vermelho)' },
                        { key: 'deuteranopia', label: 'Deuteranopia (Verde)' },
                        { key: 'tritanopia', label: 'Tritanopia (Azul)' },
                      ] as const
                    ).map((cb) => {
                      const active = prefs.colorBlindMode === cb.key
                      return (
                        <button
                          key={cb.key}
                          type="button"
                          onClick={() => updatePreference('colorBlindMode', cb.key)}
                          className={cn(
                            'p-1.5 rounded-lg text-[10px] font-bold border transition text-left truncate',
                            active
                              ? 'border-[#6B03ED] bg-[#6B03ED] text-white shadow-xs'
                              : 'border-border bg-background/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                          )}
                          title={cb.label}
                        >
                          {cb.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 8. Monocromático / Reduzir Cores */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <SunMoon className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Monocromático (reduzir cores)
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Remove toda a saturação das cores (escala de cinza).
                    </p>
                  </div>
                  <Switch
                    checked={prefs.monochrome}
                    onCheckedChange={(val) => updatePreference('monochrome', val)}
                    aria-label="Ativar Modo Monocromático"
                  />
                </div>

                {/* 9. Leitor de Tela Aprimorado & Foco */}
                <div className="flex items-center justify-between p-2.5 rounded-xl border border-border bg-card/50 hover:bg-muted/30 transition">
                  <div className="space-y-0.5 pr-2">
                    <strong className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-[#6B03ED]" />
                      Leitor de tela aprimorado
                    </strong>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Anéis de foco reforçados e visibilidade aprimorada para navegação via teclado.
                    </p>
                  </div>
                  <Switch
                    checked={prefs.enhancedScreenReader}
                    onCheckedChange={(val) => updatePreference('enhancedScreenReader', val)}
                    aria-label="Ativar Leitor de tela aprimorado"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Pré-visualização ao vivo */}
          <div className="p-3 rounded-xl border border-violet-200/70 dark:border-violet-800/50 bg-violet-50/40 dark:bg-violet-950/20 space-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
              Pré-visualização em tempo real
            </span>
            <div className="p-2.5 rounded-lg bg-background border shadow-xs space-y-1">
              <span className="text-xs font-black text-foreground block">
                Comunidade MudarCurso — Inclusão para todos
              </span>
              <p className="text-[11px] text-muted-foreground">
                Este texto demonstra a leitura, escala e contraste aplicados no portal.{' '}
                <a href="#preview-link" className="text-[#6B03ED] font-bold">
                  Exemplo de link acessível
                </a>
                .
              </p>
            </div>
          </div>
        </div>

        {/* Rodapé com Ações: Pular Conteúdo e Restaurar */}
        <div className="p-3 border-t border-violet-100 dark:border-violet-900/60 bg-muted/20 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleSkipToMain}
            className="text-[11px] font-bold text-[#6B03ED] hover:text-[#5800c7] hover:bg-violet-50 dark:hover:bg-violet-950/40 h-8 px-2"
          >
            Pular p/ conteúdo
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            className="text-[11px] font-bold text-muted-foreground hover:text-foreground h-8 px-2.5 rounded-lg"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Restaurar padrões
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
