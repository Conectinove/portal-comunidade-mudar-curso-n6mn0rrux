/**
 * Utilitários para detecção de bloqueio de cookies de terceiros em iframes cross-origin
 * e gerenciamento das credenciais do Portal Método Conectinove.
 */

export interface ConectinoveCredentials {
  login: string
  senha: string
}

const STORAGE_KEY_LOGIN = 'conectinove_portal_login'
const STORAGE_KEY_SENHA = 'conectinove_portal_senha'

export const DEFAULT_CONECTINOVE_LOGIN = '21064'
export const DEFAULT_CONECTINOVE_SENHA = '12345'
export const CONECTINOVE_LOGIN_URL = 'https://www.conectinove.com.br/metodo/login.php'

/**
 * Carrega credenciais salvas em localStorage com fallback para o padrão do usuário (21064 / 12345)
 */
export function getSavedConectinoveCredentials(): ConectinoveCredentials {
  try {
    const login = localStorage.getItem(STORAGE_KEY_LOGIN) || DEFAULT_CONECTINOVE_LOGIN
    const senha = localStorage.getItem(STORAGE_KEY_SENHA) || DEFAULT_CONECTINOVE_SENHA
    return { login, senha }
  } catch {
    return { login: DEFAULT_CONECTINOVE_LOGIN, senha: DEFAULT_CONECTINOVE_SENHA }
  }
}

/**
 * Salva credenciais personalizadas no localStorage
 */
export function saveConectinoveCredentials(creds: ConectinoveCredentials): void {
  try {
    localStorage.setItem(STORAGE_KEY_LOGIN, creds.login)
    localStorage.setItem(STORAGE_KEY_SENHA, creds.senha)
  } catch {
    // Silencioso em caso de localStorage indisponível
  }
}

/**
 * Heurística e verificação de ambiente para detectar se o navegador tende a bloquear
 * cookies de terceiros / sessões em iframes cross-origin (ex: Safari, WebKit, iOS, Brave, Firefox ITP).
 */
export async function detectThirdPartyCookieBlocking(): Promise<{
  isBlocked: boolean
  reason: 'safari' | 'storage_access_denied' | 'brave' | 'heuristic' | 'none'
  description: string
}> {
  if (typeof window === 'undefined') {
    return { isBlocked: false, reason: 'none', description: 'Ambiente seguro' }
  }

  const ua = window.navigator.userAgent || ''
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1)
  const isSafari = /^((?!chrome|android).)*safari/i.test(ua)
  const isMac = /Macintosh|Mac OS X/.test(ua)
  // Brave check
  const isBrave = !!(navigator as unknown as { brave?: { isBrave?: () => Promise<boolean> } }).brave

  // 1. Safari no macOS / iOS sempre bloqueia cookies de terceiros por padrão (ITP ativo há anos)
  if (isSafari || isIos || (isMac && !/Chrome|Chromium|Edg|OPR/.test(ua))) {
    return {
      isBlocked: true,
      reason: 'safari',
      description: 'Safari/WebKit com ITP bloqueia cookies entre sites em janelas embutidas.',
    }
  }

  // 2. Navegador Brave bloqueia shields por padrão
  if (isBrave) {
    return {
      isBlocked: true,
      reason: 'brave',
      description: 'Proteção contra rastreadores (Brave Shields) bloqueia sessão embutida.',
    }
  }

  // 3. Teste via Storage Access API se disponível
  try {
    const docWithStorageAccess = document as unknown as {
      hasStorageAccess?: () => Promise<boolean>
    }
    if (typeof docWithStorageAccess.hasStorageAccess === 'function') {
      const hasAccess = await docWithStorageAccess.hasStorageAccess()
      // Se estivesse embutido em iframe e não tivesse acesso, retornaria false
      // Se não tem acesso a storage de terceiro, consideramos bloqueado
      if (!hasAccess && (isMac || isSafari || isIos)) {
        return {
          isBlocked: true,
          reason: 'storage_access_denied',
          description: 'Acesso a armazenamento de terceiros não autorizado pelo navegador.',
        }
      }
    }
  } catch {
    // Ignora erro de API
  }

  // Padrão do Safari atual e outros navegadores com restrições modernas
  if (ua.includes('AppleWebKit') && !ua.includes('Chrome') && !ua.includes('Chromium')) {
    return {
      isBlocked: true,
      reason: 'heuristic',
      description: 'Navegador baseado em WebKit com bloqueio de cookies de terceiros.',
    }
  }

  return {
    isBlocked: false,
    reason: 'none',
    description: 'Navegador com suporte provável a cookies',
  }
}

/**
 * Abre a janela própria de login do Portal Conectinove (~90% da tela)
 * Garantindo contexto first-party para persistência de cookies (PHPSESSID)
 */
export function openConectinoveDedicatedWindow(url: string = CONECTINOVE_LOGIN_URL): Window | null {
  if (typeof window === 'undefined') return null

  const width = Math.min(1280, Math.floor(window.screen.availWidth * 0.92))
  const height = Math.min(880, Math.floor(window.screen.availHeight * 0.9))
  const left = Math.max(0, Math.floor((window.screen.availWidth - width) / 2))
  const top = Math.max(0, Math.floor((window.screen.availHeight - height) / 2))

  const features = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`
  return window.open(url, 'ConectinovePortalLogin', features)
}

/**
 * Copia texto para a área de transferência com fallback
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
    // Fallback legado
    const textArea = document.createElement('textarea')
    textArea.value = text
    textArea.style.position = 'fixed'
    textArea.style.left = '-999999px'
    textArea.style.top = '-999999px'
    document.body.appendChild(textArea)
    textArea.focus()
    textArea.select()
    const successful = document.execCommand('copy')
    document.body.removeChild(textArea)
    return successful
  } catch {
    return false
  }
}
