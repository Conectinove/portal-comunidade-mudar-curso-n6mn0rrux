// Importar texto de uma URL para o modal de texto personalizado do Lab de
// Digitação (FRENTE 1). O fetch é feito SERVER-SIDE (hook
// typing_fetch_url.js → POST /backend/v1/typing/fetch-url, $http.send),
// porque o navegador sofre CORS na maioria dos sites. Requer sessão ativa.
import pb from '@/lib/pocketbase/client'

export interface TypingUrlImportResult {
  /** Texto extraído da página (já limitado a CUSTOM_TEXT_MAX_CHARS). */
  text: string
  /** Título da página (<title>), para pré-preencher o nome do treino. */
  title: string
  /** true quando o texto da página passou do teto e foi cortado. */
  truncated: boolean
  /** Tamanho TOTAL do texto extraído antes do corte. */
  totalLength: number
}

/**
 * Busca o texto principal de uma página via rota server-side do lab
 * (POST /backend/v1/typing/fetch-url, autenticado). Erros chegam com a
 * mensagem amigável do próprio hook no campo `error`.
 */
export async function fetchTypingTextFromUrl(url: string): Promise<TypingUrlImportResult> {
  const clean = String(url || '').trim()
  if (!clean) {
    throw new Error('Cole a URL da página primeiro.')
  }
  if (!pb.authStore.isValid) {
    throw new Error('Entre com sua conta para importar textos de URL.')
  }

  try {
    const res = await pb.send('/backend/v1/typing/fetch-url', {
      method: 'POST',
      body: { url: clean },
    })
    const text = typeof res?.text === 'string' ? res.text : ''
    if (!text) {
      throw new Error('Não encontramos texto legível nessa página. Cole o texto manualmente.')
    }
    return {
      text,
      title: typeof res?.title === 'string' ? res.title : '',
      truncated: !!res?.truncated,
      totalLength: typeof res?.totalLength === 'number' ? res.totalLength : text.length,
    }
  } catch (err: any) {
    // PocketBase ClientResponseError: message já é o `error` do hook
    const msg =
      err?.response?.error ||
      err?.response?.message ||
      err?.message ||
      'Não foi possível importar o texto dessa URL.'
    throw new Error(msg)
  }
}
