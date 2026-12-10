import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { Check, Copy, Facebook, Share2 } from 'lucide-react'
import { WhatsAppIcon } from '@/components/common/CertificateShareButtons.icons'

interface CertificateShareButtonsProps {
  courseTitle: string
  courseId: string
  className?: string
  /** Variante compacta para uso dentro de cards de lista */
  compact?: boolean
}

export function buildCertificateLink(courseId: string): string {
  if (typeof window === 'undefined') return `/certificado/conclusao/${courseId}`
  return `${window.location.origin}/certificado/conclusao/${courseId}`
}

export function buildCertificateShareText(courseTitle: string, link: string): string {
  return `Concluí o curso ${courseTitle} na Mudar Curso! 🎓 Veja meu certificado: ${link}`
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch (_) {
    // cai para o fallback abaixo
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch (_) {
    return false
  }
}

/**
 * Botões de compartilhamento de certificado: Web Share API (quando disponível),
 * copiar link, WhatsApp, X/Twitter e Facebook — com feedback em PT-BR.
 */
export function CertificateShareButtons({
  courseTitle,
  courseId,
  className = '',
  compact = false,
}: CertificateShareButtonsProps) {
  const { toast } = useToast()
  const [copied, setCopied] = useState(false)

  const link = buildCertificateLink(courseId)
  const shareText = buildCertificateShareText(courseTitle, link)

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  async function handleNativeShare() {
    try {
      await navigator.share({
        title: 'Meu certificado — Mudar Curso',
        text: `Concluí o curso ${courseTitle} na Mudar Curso! 🎓`,
        url: link,
      })
    } catch (err: unknown) {
      // AbortError = usuário fechou o sheet; não avisar como erro
      if ((err as DOMException)?.name === 'AbortError') return
      toast({
        title: 'Não foi possível compartilhar',
        description: 'Use um dos botões abaixo para copiar o link ou enviar pelo WhatsApp.',
        variant: 'destructive',
      })
    }
  }

  async function handleCopy() {
    const ok = await copyToClipboard(link)
    setCopied(ok)
    if (ok) {
      toast({
        title: 'Link copiado!',
        description: 'O link público do certificado está na área de transferência.',
      })
      window.setTimeout(() => setCopied(false), 2500)
    } else {
      toast({
        title: 'Não foi possível copiar',
        description: `Copie manualmente: ${link}`,
        variant: 'destructive',
      })
    }
  }

  function openUrl(url: string, label: string) {
    const win = window.open(url, '_blank', 'noopener,noreferrer')
    if (win) {
      toast({
        title: `${label} aberto em uma nova aba`,
        description: 'Compartilhe seu certificado com seus contatos!',
      })
    }
  }

  const size = compact ? 'sm' : 'default'

  return (
    <div
      className={`flex flex-wrap items-center gap-2 ${className}`}
      aria-label="Compartilhar certificado"
    >
      {canNativeShare && (
        <Button type="button" size={size} onClick={handleNativeShare}>
          <Share2 className="h-4 w-4" aria-hidden="true" /> Compartilhar
        </Button>
      )}
      <Button type="button" size={size} variant="outline" onClick={handleCopy}>
        {copied ? (
          <Check className="h-4 w-4 text-green-600" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {copied ? 'Copiado!' : 'Copiar link'}
      </Button>
      <Button
        type="button"
        size={size}
        variant="outline"
        onClick={() => openUrl(`https://wa.me/?text=${encodeURIComponent(shareText)}`, 'WhatsApp')}
      >
        <WhatsAppIcon className="h-4 w-4" aria-hidden="true" /> WhatsApp
      </Button>
      {!compact && (
        <>
          <Button
            type="button"
            size={size}
            variant="outline"
            aria-label="Compartilhar no X (Twitter)"
            onClick={() =>
              openUrl(
                `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`,
                'X (Twitter)',
              )
            }
          >
            <XLabel />
          </Button>
          <Button
            type="button"
            size={size}
            variant="outline"
            aria-label="Compartilhar no Facebook"
            onClick={() =>
              openUrl(
                `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`,
                'Facebook',
              )
            }
          >
            <Facebook className="h-4 w-4" aria-hidden="true" /> Facebook
          </Button>
        </>
      )}
    </div>
  )
}

/** Rótulo do X — a marca usa tipografia, não um ícone de pássaro. */
function XLabel() {
  return (
    <span aria-hidden="true" className="text-sm font-bold leading-none">
      𝕏
    </span>
  )
}
