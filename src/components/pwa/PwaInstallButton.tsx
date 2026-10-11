import React from 'react'
import { Button } from '@/components/ui/button'
import { Smartphone, Check, Download } from 'lucide-react'
import { usePwaInstall } from '@/hooks/usePwaInstall'
import { PwaInstallModal } from './PwaInstallModal'
import { cn } from '@/lib/utils'

interface PwaInstallButtonProps {
  variant?: 'sidebar' | 'header' | 'card' | 'ghost' | 'minimal'
  className?: string
  showWhenInstalled?: boolean
}

export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  variant = 'sidebar',
  className,
  showWhenInstalled = false,
}) => {
  const { canInstall, isInstalled, isIos, showIosGuide, setShowIosGuide, promptInstall } =
    usePwaInstall()

  // Se já estiver instalado e não configurado para exibir status
  if (isInstalled && !showWhenInstalled) {
    return null
  }

  // Se já estiver instalado e o botão estiver visível em modo informativo
  if (isInstalled) {
    if (variant === 'minimal') {
      return (
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs text-emerald-400 font-medium',
            className,
          )}
        >
          <Check className="w-3.5 h-3.5" /> App instalado
        </span>
      )
    }
    return (
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-medium',
          className,
        )}
      >
        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>App instalado no seu aparelho ✓</span>
      </div>
    )
  }

  const handleClick = async () => {
    await promptInstall()
  }

  if (variant === 'minimal') {
    return (
      <>
        <button
          onClick={handleClick}
          type="button"
          className={cn(
            'inline-flex items-center gap-1.5 text-xs text-purple-300 hover:text-white transition-colors py-1 px-2 rounded-md hover:bg-purple-800/30 font-medium',
            className,
          )}
          title="Instalar App MudarCurso"
        >
          <Smartphone className="w-3.5 h-3.5 text-purple-400" />
          <span>Instalar App</span>
        </button>

        <PwaInstallModal
          open={showIosGuide}
          onOpenChange={setShowIosGuide}
          isIos={isIos}
          canNativeInstall={canInstall && !isIos}
          onNativeInstall={handleClick}
        />
      </>
    )
  }

  if (variant === 'header') {
    return (
      <>
        <Button
          size="sm"
          variant="outline"
          onClick={handleClick}
          className={cn(
            'h-8 px-2.5 rounded-lg border-purple-500/40 bg-purple-900/30 hover:bg-purple-800/50 text-purple-200 hover:text-white text-xs font-medium gap-1.5 shadow-sm transition-all',
            className,
          )}
        >
          <Smartphone className="w-3.5 h-3.5 text-purple-300 animate-pulse" />
          <span className="hidden sm:inline">Instalar App</span>
          <span className="sm:hidden">App</span>
        </Button>

        <PwaInstallModal
          open={showIosGuide}
          onOpenChange={setShowIosGuide}
          isIos={isIos}
          canNativeInstall={canInstall && !isIos}
          onNativeInstall={handleClick}
        />
      </>
    )
  }

  if (variant === 'card') {
    return (
      <>
        <div
          className={cn(
            'relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-900/60 via-purple-950/40 to-indigo-950/60 border border-purple-500/30 p-4 sm:p-5 shadow-lg',
            className,
          )}
        >
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-purple-600/30 border border-purple-400/30 flex items-center justify-center shrink-0 shadow-inner">
                <Smartphone className="w-6 h-6 text-purple-300" />
              </div>
              <div>
                <h4 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  📲 Instalar Aplicativo MudarCurso
                  <span className="bg-purple-500/20 text-purple-300 text-[10px] font-semibold px-2 py-0.5 rounded-full border border-purple-500/30">
                    PWA
                  </span>
                </h4>
                <p className="text-xs text-purple-200/75 mt-0.5 leading-relaxed">
                  Adicione à tela inicial do seu celular para estudar com agilidade, sem barras de
                  navegação.
                </p>
              </div>
            </div>

            <Button
              onClick={handleClick}
              className="w-full sm:w-auto shrink-0 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-xs sm:text-sm px-4 py-2 rounded-xl shadow-md shadow-purple-900/50 transition-all gap-1.5"
            >
              <Download className="w-4 h-4" />
              Instalar App
            </Button>
          </div>
        </div>

        <PwaInstallModal
          open={showIosGuide}
          onOpenChange={setShowIosGuide}
          isIos={isIos}
          canNativeInstall={canInstall && !isIos}
          onNativeInstall={handleClick}
        />
      </>
    )
  }

  // Padrão: sidebar / menu lateral
  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-medium transition-all group',
          'bg-gradient-to-r from-purple-900/40 to-indigo-900/30 hover:from-purple-800/60 hover:to-indigo-800/50 text-purple-200 hover:text-white border border-purple-500/30 shadow-sm',
          className,
        )}
      >
        <div className="w-7 h-7 rounded-lg bg-purple-600/40 flex items-center justify-center text-purple-300 group-hover:text-white group-hover:bg-purple-500/50 transition-colors shrink-0">
          <Smartphone className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-white truncate flex items-center justify-between">
            <span>Instalar Aplicativo</span>
            <span className="text-[9px] uppercase tracking-wider bg-purple-500/30 text-purple-200 px-1 rounded border border-purple-400/30">
              App
            </span>
          </div>
          <p className="text-[10px] text-purple-300/70 truncate">
            {isIos ? 'Adicionar à tela de início' : 'Instalar no celular ou PC'}
          </p>
        </div>
      </button>

      <PwaInstallModal
        open={showIosGuide}
        onOpenChange={setShowIosGuide}
        isIos={isIos}
        canNativeInstall={canInstall && !isIos}
        onNativeInstall={handleClick}
      />
    </>
  )
}
