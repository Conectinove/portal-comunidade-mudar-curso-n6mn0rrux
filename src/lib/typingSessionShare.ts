// src/lib/typingSessionShare.ts
// Compartilhamento do resultado da sessão de digitação.
// Padrão replicado de src/lib/certificateShare.ts: Web Share API → fallback clipboard.

export interface TypingShareData {
  licao: string
  wpm: number
  accuracy: number
  durationSeconds: number
  isPersonalBest?: boolean
}

/** Monta o texto do resultado em português (mesma mensagem p/ Web Share e clipboard). */
export function buildTypingResultMessage(data: TypingShareData): string {
  const m = Math.floor(data.durationSeconds / 60)
  const s = data.durationSeconds % 60
  const duracao = `${m}m${s < 10 ? '0' : ''}${s}s`
  const pb = data.isPersonalBest ? ' 🏅 Novo recorde pessoal!' : ''
  return (
    `Acabei de treinar digitação no Portal Comunidade Mudar Curso! 🎯\n` +
    `📚 Lição: ${data.licao || 'Exercício livre'}\n` +
    `⚡ ${data.wpm} PPM · ✅ ${data.accuracy}% de precisão · ⏱ ${duracao}` +
    `${pb}\n` +
    `#Digitação #ComunidadeMudarCurso`
  )
}

export type ShareOutcome = 'shared' | 'copied' | 'failed'

/**
 * Compartilha o resultado: usa a Web Share API quando disponível (mobile);
 * caso contrário copia o texto para a área de transferência.
 */
export async function shareTypingResult(data: TypingShareData): Promise<ShareOutcome> {
  const message = buildTypingResultMessage(data)

  if (
    typeof navigator !== 'undefined' &&
    navigator.share &&
    typeof window !== 'undefined' &&
    window.isSecureContext
  ) {
    try {
      await navigator.share({ title: 'Meu resultado no Lab de Digitação', text: message })
      return 'shared'
    } catch (err) {
      // Usuário cancelou o menu nativo → não trata como falha nem cai no clipboard.
      if (err instanceof Error && err.name === 'AbortError') return 'failed'
    }
  }

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(message)
      return 'copied'
    }
  } catch {
    /* cai no fallback abaixo */
  }

  // Último recurso: textarea temporária (navegadores sem Clipboard API)
  try {
    const ta = document.createElement('textarea')
    ta.value = message
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok ? 'copied' : 'failed'
  } catch {
    return 'failed'
  }
}
