import { useEffect, useState } from 'react'
import { Loader2, Save, Palette, Eye, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'

/** Layout personalizado do certificado por curso (courses.custom_layout). */
export interface CertificateCustomLayout {
  title_text?: string
  signature_text?: string
  primary_color?: string
  secondary_color?: string
  logo_url?: string
  border_style?: 'classic' | 'double' | 'solid' | 'none'
}

export const DEFAULT_CERT_LAYOUT: Required<
  Pick<
    CertificateCustomLayout,
    'title_text' | 'signature_text' | 'primary_color' | 'secondary_color' | 'border_style'
  >
> = {
  title_text: 'Certificado de Conclusão',
  signature_text: '',
  primary_color: '#6d28d9',
  secondary_color: '#d97706',
  border_style: 'double',
}

export function normalizeCertLayout(raw: unknown): CertificateCustomLayout | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const out: CertificateCustomLayout = {}
  if (typeof r.title_text === 'string') out.title_text = r.title_text
  if (typeof r.signature_text === 'string') out.signature_text = r.signature_text
  if (typeof r.primary_color === 'string') out.primary_color = r.primary_color
  if (typeof r.secondary_color === 'string') out.secondary_color = r.secondary_color
  if (typeof r.logo_url === 'string') out.logo_url = r.logo_url
  if (
    r.border_style === 'classic' ||
    r.border_style === 'double' ||
    r.border_style === 'solid' ||
    r.border_style === 'none'
  ) {
    out.border_style = r.border_style
  }
  return out
}

interface CourseCertificateLayoutEditorModalProps {
  open: boolean
  courseId: string
  courseTitle: string
  studentName?: string
  onClose: () => void
  onSaved?: (layout: CertificateCustomLayout | null) => void
}

/**
 * Editor de layout do certificado por curso (admin master).
 * Carrega via GET /backend/v1/certificates/layout?course_id=... e salva via PUT,
 * gravando JSON em courses.custom_layout. Tem preview ao vivo ao lado dos campos.
 */
export function CourseCertificateLayoutEditorModal({
  open,
  courseId,
  courseTitle,
  studentName,
  onClose,
  onSaved,
}: CourseCertificateLayoutEditorModalProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [titleText, setTitleText] = useState(DEFAULT_CERT_LAYOUT.title_text)
  const [signatureText, setSignatureText] = useState('')
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_CERT_LAYOUT.primary_color)
  const [secondaryColor, setSecondaryColor] = useState(DEFAULT_CERT_LAYOUT.secondary_color)
  const [logoUrl, setLogoUrl] = useState('')
  const [borderStyle, setBorderStyle] = useState<CertificateCustomLayout['border_style']>('double')

  useEffect(() => {
    if (!open || !courseId) return
    let cancelled = false
    setIsLoading(true)
    pb.send<{ success: boolean; custom_layout: unknown }>(
      `/backend/v1/certificates/layout?course_id=${encodeURIComponent(courseId)}`,
      { method: 'GET' },
    )
      .then((res) => {
        if (cancelled) return
        const layout = normalizeCertLayout(res?.custom_layout)
        setTitleText(layout?.title_text ?? DEFAULT_CERT_LAYOUT.title_text)
        setSignatureText(layout?.signature_text ?? '')
        setPrimaryColor(layout?.primary_color ?? DEFAULT_CERT_LAYOUT.primary_color)
        setSecondaryColor(layout?.secondary_color ?? DEFAULT_CERT_LAYOUT.secondary_color)
        setLogoUrl(layout?.logo_url ?? '')
        setBorderStyle(layout?.border_style ?? 'double')
      })
      .catch((err: unknown) => {
        console.error('[CertLayoutEditor] Erro ao carregar layout:', err)
        toast.error('Não foi possível carregar o layout atual do certificado.')
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, courseId])

  const buildLayout = (): CertificateCustomLayout => ({
    title_text: titleText.trim(),
    signature_text: signatureText.trim(),
    primary_color: primaryColor,
    secondary_color: secondaryColor,
    logo_url: logoUrl.trim(),
    border_style: borderStyle,
  })

  const handleSave = async () => {
    if (!courseId || isSaving) return
    setIsSaving(true)
    try {
      const res = await pb.send<{ success: boolean }>('/backend/v1/certificates/layout', {
        method: 'PUT',
        body: { course_id: courseId, custom_layout: buildLayout() },
      })
      if (res?.success) {
        toast.success('Layout do certificado salvo para este curso.')
        onSaved?.(buildLayout())
        onClose()
      } else {
        toast.error('O servidor não confirmou o salvamento do layout.')
      }
    } catch (err: unknown) {
      console.error('[CertLayoutEditor] Erro ao salvar layout:', err)
      toast.error(err instanceof Error ? err.message : 'Erro ao salvar o layout do certificado.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetDefaults = () => {
    setTitleText(DEFAULT_CERT_LAYOUT.title_text)
    setSignatureText('')
    setPrimaryColor(DEFAULT_CERT_LAYOUT.primary_color)
    setSecondaryColor(DEFAULT_CERT_LAYOUT.secondary_color)
    setLogoUrl('')
    setBorderStyle('double')
  }

  const borderClass =
    borderStyle === 'double'
      ? 'border-4 border-double'
      : borderStyle === 'solid'
        ? 'border-4'
        : borderStyle === 'classic'
          ? 'border-2'
          : 'border'

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? onClose() : undefined)}>
      <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Palette className="h-4 w-4 text-violet-600" aria-hidden="true" />
            Layout do certificado — {courseTitle || 'curso'}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Personalize cores, textos e borda do certificado deste curso. O preview ao lado mostra o
            resultado; ao salvar, vale para o certificado do aluno e para a verificação pública.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Carregando layout atual…
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-[1fr_1.1fr]">
            {/* Campos */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="cert-layout-title" className="text-xs font-bold">
                  Título do certificado
                </Label>
                <Input
                  id="cert-layout-title"
                  value={titleText}
                  onChange={(e) => setTitleText(e.target.value)}
                  placeholder="Certificado de Conclusão"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cert-layout-signature" className="text-xs font-bold">
                  Texto de assinatura / mensagem
                </Label>
                <Textarea
                  id="cert-layout-signature"
                  value={signatureText}
                  onChange={(e) => setSignatureText(e.target.value)}
                  placeholder="Ex.: Coordenação Pedagógica — Comunidade Mudar Curso"
                  className="min-h-[64px] text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cert-layout-primary" className="text-xs font-bold">
                    Cor principal
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="cert-layout-primary"
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border border-input bg-background"
                      aria-label="Cor principal do certificado"
                    />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {primaryColor}
                    </span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cert-layout-secondary" className="text-xs font-bold">
                    Cor de destaque
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      id="cert-layout-secondary"
                      type="color"
                      value={secondaryColor}
                      onChange={(e) => setSecondaryColor(e.target.value)}
                      className="h-8 w-10 cursor-pointer rounded border border-input bg-background"
                      aria-label="Cor de destaque do certificado"
                    />
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {secondaryColor}
                    </span>
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cert-layout-logo" className="text-xs font-bold">
                  URL do logotipo (opcional)
                </Label>
                <Input
                  id="cert-layout-logo"
                  type="url"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  placeholder="https://…/logo.png"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold" htmlFor="cert-layout-border">
                  Estilo da borda
                </Label>
                <Select
                  value={borderStyle || 'double'}
                  onValueChange={(v) =>
                    setBorderStyle(v as CertificateCustomLayout['border_style'])
                  }
                >
                  <SelectTrigger id="cert-layout-border" className="h-8 text-xs">
                    <SelectValue placeholder="Estilo da borda" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="double">Dupla (clássica de diploma)</SelectItem>
                    <SelectItem value="solid">Simples grossa</SelectItem>
                    <SelectItem value="classic">Fina</SelectItem>
                    <SelectItem value="none">Sem borda</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-[11px] font-bold"
                onClick={handleResetDefaults}
              >
                <RotateCcw className="mr-1 h-3 w-3" aria-hidden="true" /> Restaurar padrão
              </Button>
            </div>

            {/* Preview */}
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Preview
              </p>
              <div
                className={`${borderClass} rounded-xl p-4 text-center`}
                style={{
                  borderColor: secondaryColor,
                  background: `linear-gradient(135deg, ${primaryColor}14, #ffffff 55%, ${secondaryColor}14)`,
                }}
                aria-label="Pré-visualização do certificado"
              >
                <div className="flex items-center justify-center gap-2">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logotipo do certificado"
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded object-contain"
                    />
                  ) : (
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-full text-white"
                      style={{ backgroundColor: primaryColor }}
                      aria-hidden="true"
                    >
                      ★
                    </span>
                  )}
                  <p className="text-sm font-black" style={{ color: primaryColor }}>
                    Mudar Curso
                  </p>
                </div>
                <p
                  className="mt-3 text-[10px] font-bold uppercase tracking-[0.3em]"
                  style={{ color: secondaryColor }}
                >
                  {titleText || 'Certificado de Conclusão'}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">Certificamos que</p>
                <p className="text-base font-black" style={{ color: primaryColor }}>
                  {studentName || 'Nome do Aluno'}
                </p>
                <p className="text-[11px] text-muted-foreground">concluiu integralmente o curso</p>
                <p className="text-xs font-black text-foreground">{courseTitle || 'Curso'}</p>
                <Separator className="mx-auto my-2 max-w-[120px]" />
                {signatureText ? (
                  <p className="text-[10px] italic text-muted-foreground">{signatureText}</p>
                ) : null}
                <p className="mt-1 font-mono text-[9px] text-muted-foreground">
                  Código: MUDAR-XXXX-XXXX
                </p>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            className="font-black"
            onClick={() => void handleSave()}
            disabled={isSaving || isLoading || !courseId}
          >
            {isSaving ? (
              <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Save className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isSaving ? 'Salvando…' : 'Salvar layout'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default CourseCertificateLayoutEditorModal
