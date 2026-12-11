import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Share2, Copy, Users, Loader2, Check, AlertCircle } from 'lucide-react'
import {
  shareCertificate,
  shareCertificateToCommunityFeed,
  buildCertificatePublicUrl,
} from '@/lib/certificateShare'
import { cn } from '@/lib/utils'

interface CertificateShareActionsProps {
  code: string
  courseTitle: string
  studentName?: string
  isAuthenticated?: boolean
  className?: string
}

type Feedback = { kind: 'ok' | 'error'; text: string } | null

/**
 * Ações de compartilhamento do certificado: redes sociais (Web Share API),
 * copiar link público e post no feed da comunidade.
 */
export function CertificateShareActions({
  code,
  courseTitle,
  studentName,
  isAuthenticated,
  className,
}: CertificateShareActionsProps) {
  const [busy, setBusy] = useState<'share' | 'copy' | 'feed' | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)

  const handleShare = async () => {
    setBusy('share')
    setFeedback(null)
    const res = await shareCertificate({ code, courseTitle, studentName })
    setBusy(null)
    if (res.ok) {
      setFeedback({
        kind: 'ok',
        text: res.mode === 'copy' ? 'Link copiado para a área de transferência!' : 'Compartilhado!',
      })
    } else if (res.error !== 'cancelado') {
      setFeedback({ kind: 'error', text: res.error })
    }
  }

  const handleCopy = async () => {
    setBusy('copy')
    setFeedback(null)
    try {
      await navigator.clipboard.writeText(buildCertificatePublicUrl(code))
      setFeedback({ kind: 'ok', text: 'Link público copiado!' })
    } catch {
      setFeedback({ kind: 'error', text: 'Não foi possível copiar o link.' })
    }
    setBusy(null)
  }

  const handleFeed = async () => {
    setBusy('feed')
    setFeedback(null)
    const res = await shareCertificateToCommunityFeed({ code, courseTitle, studentName })
    setBusy(null)
    if (res.ok) {
      setFeedback({ kind: 'ok', text: 'Publicado no feed da comunidade!' })
    } else {
      setFeedback({ kind: 'error', text: res.error || 'Falha ao publicar no feed.' })
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" onClick={handleShare} disabled={busy !== null}>
          {busy === 'share' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Compartilhar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCopy}
          disabled={busy !== null}
        >
          {busy === 'copy' ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          Copiar link
        </Button>
        {isAuthenticated !== false && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleFeed}
            disabled={busy !== null}
          >
            {busy === 'feed' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Users className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            Compartilhar no feed
          </Button>
        )}
      </div>

      {feedback && (
        <p
          role="status"
          className={cn(
            'flex items-center gap-1.5 text-xs',
            feedback.kind === 'ok' ? 'text-emerald-600' : 'text-destructive',
          )}
        >
          {feedback.kind === 'ok' ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {feedback.text}
        </p>
      )}

      <div className="space-y-1">
        <Label htmlFor={`cert-link-${code}`} className="text-xs text-muted-foreground">
          Link público de verificação
        </Label>
        <Input
          id={`cert-link-${code}`}
          readOnly
          value={buildCertificatePublicUrl(code)}
          onFocus={(ev) => ev.currentTarget.select()}
          className="h-8 font-mono text-xs"
        />
      </div>
    </div>
  )
}

export default CertificateShareActions
