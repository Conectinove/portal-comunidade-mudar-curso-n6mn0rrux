import { useState, useEffect, useCallback } from 'react'

// Interface do BeforeInstallPromptEvent
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed'
    platform: string
  }>
  prompt(): Promise<void>
}

const STORAGE_KEY_DISMISSED = 'mc_pwa_install_dismissed_until'

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState<boolean>(false)
  const [isIos, setIsIos] = useState<boolean>(false)
  const [isInstalled, setIsInstalled] = useState<boolean>(false)
  const [showIosGuide, setShowIosGuide] = useState<boolean>(false)
  const [canInstall, setCanInstall] = useState<boolean>(false)

  useEffect(() => {
    // 1. Detectar se já está rodando em modo standalone (PWA instalado)
    const checkStandalone = () => {
      const isStandaloneMode =
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
        document.referrer.includes('android-app://')

      setIsStandalone(Boolean(isStandaloneMode))
      if (isStandaloneMode) {
        setIsInstalled(true)
      }
    }

    checkStandalone()

    // 2. Detectar iOS (Safari/WebKit)
    const ua = window.navigator.userAgent.toLowerCase()
    const isIosDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)

    setIsIos(isIosDevice)

    // 3. Ouvir evento beforeinstallprompt (Chrome / Android / Chromium / Edge)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      const promptEvent = e as BeforeInstallPromptEvent
      setDeferredPrompt(promptEvent)
      setCanInstall(true)
    }

    // 4. Ouvir evento appinstalled
    const handleAppInstalled = () => {
      setIsInstalled(true)
      setDeferredPrompt(null)
      setCanInstall(false)
      localStorage.removeItem(STORAGE_KEY_DISMISSED)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  // Determinar se o botão ou banner deve ser exibido
  const shouldShowPrompt = useCallback(() => {
    if (isInstalled || isStandalone) return false

    // Verificar se usuário dispensou recentemente (ex: 3 dias)
    try {
      const dismissedUntil = localStorage.getItem(STORAGE_KEY_DISMISSED)
      if (dismissedUntil && Number(dismissedUntil) > Date.now()) {
        return false
      }
    } catch {
      // Ignorar erros de localStorage
    }

    return true
  }, [isInstalled, isStandalone])

  // Disparar ação de instalação
  const promptInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'ios' | 'unavailable'
  > => {
    if (isInstalled || isStandalone) {
      return 'unavailable'
    }

    // Se estiver no iOS, abrir instruções modais dedicadas
    if (isIos) {
      setShowIosGuide(true)
      return 'ios'
    }

    // Se houver prompt capturado nativo
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt()
        const choice = await deferredPrompt.userChoice
        if (choice.outcome === 'accepted') {
          setIsInstalled(true)
          setDeferredPrompt(null)
          setCanInstall(false)
          return 'accepted'
        } else {
          // Dispensado: guardar lembrete leve de 3 dias no localStorage
          try {
            const threeDays = Date.now() + 3 * 24 * 60 * 60 * 1000
            localStorage.setItem(STORAGE_KEY_DISMISSED, String(threeDays))
          } catch {
            // No-op
          }
          return 'dismissed'
        }
      } catch (err) {
        console.warn('[PWA] Erro ao disparar prompt:', err)
      }
    }

    // Fallback: mostrar modal informativo
    setShowIosGuide(true)
    return 'unavailable'
  }, [deferredPrompt, isInstalled, isIos, isStandalone])

  const dismissPrompt = useCallback((days: number = 3) => {
    try {
      const expiry = Date.now() + days * 24 * 60 * 60 * 1000
      localStorage.setItem(STORAGE_KEY_DISMISSED, String(expiry))
    } catch {
      // No-op
    }
  }, [])

  return {
    canInstall: canInstall || isIos,
    isInstalled: isInstalled || isStandalone,
    isStandalone,
    isIos,
    showIosGuide,
    setShowIosGuide,
    promptInstall,
    dismissPrompt,
    shouldShowPrompt,
  }
}
