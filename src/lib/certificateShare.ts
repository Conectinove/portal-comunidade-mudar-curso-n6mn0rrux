// Compartilhamento de certificado: Web Share API → copiar link → feed da comunidade.
// Padrão do feed segue shareAchievementToFeed (src/services/publicProfileService.ts):
// posts.create com post_type 'regular', status 'publicado', visibility 'public' e
// allow_comments:true EXPLÍCITO (posts tem default allow_comments=false — 0.0.952).
import pb from '@/lib/pocketbase/client'

export interface ShareCertificateInput {
  code: string
  courseTitle: string
  studentName?: string
}

export function buildCertificatePublicUrl(code: string): string {
  const base =
    (typeof window !== 'undefined' && window.location.origin) ||
    'https://comunidade.mudarcurso.com.br'
  return base + '/verificar-certificado?codigo=' + encodeURIComponent(code)
}

export function buildCertificateShareText(input: ShareCertificateInput): string {
  const url = buildCertificatePublicUrl(input.code)
  return 'Concluí o curso "' + input.courseTitle + '"! 🎓 Veja/valide meu certificado: ' + url
}

export async function shareCertificate(
  input: ShareCertificateInput,
): Promise<
  | { mode: 'webshare'; ok: true }
  | { mode: 'copy'; ok: true }
  | { mode: 'webshare'; ok: false; error: string }
> {
  const text = buildCertificateShareText(input)
  const url = buildCertificatePublicUrl(input.code)
  const nav = typeof navigator !== 'undefined' ? navigator : undefined
  if (nav && typeof nav.share === 'function') {
    try {
      await nav.share({ title: 'Meu certificado — ' + input.courseTitle, text, url })
      return { mode: 'webshare', ok: true }
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name || ''
      if (name === 'AbortError') return { mode: 'webshare', ok: false, error: 'cancelado' }
      // qualquer outro erro cai para copiar o link
    }
  }
  try {
    await navigator.clipboard.writeText(text + ' ' + url)
    return { mode: 'copy', ok: true }
  } catch {
    return {
      mode: 'webshare',
      ok: false,
      error: 'Não foi possível compartilhar nem copiar o link.',
    }
  }
}

/** Cria um post real no feed da comunidade com o link público do certificado. */
export async function shareCertificateToCommunityFeed(
  input: ShareCertificateInput,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = pb.authStore.record?.id
    if (!userId) return { ok: false, error: 'Faça login para compartilhar no feed.' }

    await pb.collection('posts').create({
      author: userId,
      post_type: 'regular',
      status: 'publicado',
      published_at: new Date().toISOString(),
      title: 'Novo certificado: ' + input.courseTitle + ' 🎓',
      content: buildCertificateShareText(input),
      keywords: 'certificado,conclusao,curso,comunidade',
      allow_comments: true,
      visibility: 'public',
    })
    return { ok: true }
  } catch (err: unknown) {
    return { ok: false, error: String(err) }
  }
}
