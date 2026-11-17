/**
 * Experiência de aplicativo instalado (PWA):
 * - expõe o prompt nativo "Adicionar à tela de início" quando o navegador disponibiliza;
 * - o registro do service worker fica em src/lib/pwa/registerServiceWorker.ts (entry point).
 * Uso: chamar uma vez dentro de um componente topo (ex.: Layout) para habilitar o botão instalar.
 */
import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function detectIos(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  const isAppleDevice = /iPad|iPhone|iPod/.test(ua)
  // iPadOS 13+ se identifica como Mac desktop
  const isIpadOs =
    navigator.platform === 'MacIntel' &&
    (navigator as unknown as { maxTouchPoints: number }).maxTouchPoints > 1
  return isAppleDevice || isIpadOs
}

export function usePwaInstall() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(false)
  const [isIos] = useState(() => detectIos())
  const [showIosGuide, setShowIosGuide] = useState(false)

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
      setIsStandalone(standalone)
      return standalone
    }

    checkStandalone()

    const mediaQuery = window.matchMedia('(display-mode: standalone)')
    const onDisplayModeChange = () => checkStandalone()
    mediaQuery.addEventListener?.('change', onDisplayModeChange)

    // Não oferece instalação se o app já está rodando instalado (standalone)
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      if (!checkStandalone()) {
        setInstallPrompt(event as BeforeInstallPromptEvent)
      }
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', () => {
      setInstallPrompt(null)
      setIsStandalone(true)
    })
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      mediaQuery.removeEventListener?.('change', onDisplayModeChange)
    }
  }, [])

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!installPrompt) return 'unavailable'
    await installPrompt.prompt()
    const { outcome } = await installPrompt.userChoice
    if (outcome === 'accepted') setInstallPrompt(null)
    return outcome
  }

  // isInstalled = o app já roda como aplicativo instalado (standalone)
  const isInstalled = isStandalone

  return {
    canInstall: Boolean(installPrompt),
    isInstalled,
    isStandalone,
    isIos,
    showIosGuide,
    setShowIosGuide,
    promptInstall,
  }
}
