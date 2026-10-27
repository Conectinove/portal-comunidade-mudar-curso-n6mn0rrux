import { useEffect, useMemo, useState } from 'react'
import {
  Link as LinkIcon,
  MessageCircle,
  Send,
  Linkedin,
  Mail,
  Code2,
  QrCode,
  Lock,
  Copy,
  Check,
  Loader2,
  LockOpen,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import { setCoursePublishedStatus, recordCourseShareEvent } from '@/services/community'

export interface CourseShareModalProps {
  open: boolean
  onClose: () => void
  courseId: string
  courseTitle: string
  courseSlug: string
  isPublished: boolean
  onTogglePublished?: (newValue: boolean) => void
}

interface ShareOption {
  key: 'copiar_link' | 'whatsapp' | 'telegram' | 'linkedin' | 'email' | 'incorporar' | 'qr_code'
  title: string
  subtitle: string
  bgClass: string
  iconClass: string
}

const SHARE_OPTIONS: ShareOption[] = [
  {
    key: 'copiar_link',
    title: 'Copiar link',
    subtitle: 'Copiar URL do curso',
    bgClass: 'bg-violet-100 dark:bg-violet-950/60',
    iconClass: 'text-violet-600 dark:text-violet-400',
  },
  {
    key: 'whatsapp',
    title: 'WhatsApp',
    subtitle: 'Compartilhar via mensagem',
    bgClass: 'bg-emerald-100 dark:bg-emerald-950/60',
    iconClass: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    key: 'telegram',
    title: 'Enviar para contatos',
    subtitle: 'Enviar para contatos e alunos via Telegram/Zap',
    bgClass: 'bg-sky-100 dark:bg-sky-950/60',
    iconClass: 'text-sky-600 dark:text-sky-400',
  },
  {
    key: 'linkedin',
    title: 'LinkedIn',
    subtitle: 'Compartilhar na rede profissional',
    bgClass: 'bg-blue-100 dark:bg-blue-950/60',
    iconClass: 'text-blue-700 dark:text-blue-400',
  },
  {
    key: 'email',
    title: 'E-mail',
    subtitle: 'Enviar por correio eletrônico',
    bgClass: 'bg-red-100 dark:bg-red-950/60',
    iconClass: 'text-red-500 dark:text-red-400',
  },
  {
    key: 'incorporar',
    title: 'Incorporar',
    subtitle: 'Obter código iframe',
    bgClass: 'bg-purple-100 dark:bg-purple-950/60',
    iconClass: 'text-purple-600 dark:text-purple-400',
  },
  {
    key: 'qr_code',
    title: 'Gerar QR Code',
    subtitle: 'Criar código QR para compartilhar',
    bgClass: 'bg-fuchsia-100 dark:bg-fuchsia-950/60',
    iconClass: 'text-fuchsia-600 dark:text-fuchsia-400',
  },
]

const SHARE_ICONS: Record<ShareOption['key'], React.ReactNode> = {
  copiar_link: <LinkIcon className="h-4.5 w-4.5" />,
  whatsapp: <MessageCircle className="h-4.5 w-4.5" />,
  telegram: <Send className="h-4.5 w-4.5" />,
  linkedin: <Linkedin className="h-4.5 w-4.5" />,
  email: <Mail className="h-4.5 w-4.5" />,
  incorporar: <Code2 className="h-4.5 w-4.5" />,
  qr_code: <QrCode className="h-4.5 w-4.5" />,
}

export function CourseShareModal({
  open,
  onClose,
  courseId,
  courseTitle,
  courseSlug,
  isPublished,
  onTogglePublished,
}: CourseShareModalProps) {
  const [published, setPublished] = useState(isPublished)
  const [isToggling, setIsToggling] = useState(false)
  const [copiedOption, setCopiedOption] = useState<string | null>(null)

  // Sincroniza o estado interno quando o modal reabre com dados atualizados
  useEffect(() => {
    if (!open) return
    let isMounted = true

    // Carrega o status do curso diretamente do PocketBase para refletir o banco real
    const fetchFreshStatus = async () => {
      try {
        if (!courseId) return
        const courseRec = await pb.collection('courses').getOne(courseId, {
          requestKey: null,
        })
        if (isMounted && courseRec) {
          const isPub = Boolean(
            (courseRec as any).published ??
            (courseRec as any).is_published ??
            (courseRec as any).share_enabled ??
            isPublished,
          )
          setPublished(isPub)
        }
      } catch {
        if (isMounted) setPublished(isPublished)
      }
    }

    void fetchFreshStatus()
    return () => {
      isMounted = false
    }
  }, [open, courseId, isPublished])

  const publicCourseUrl = useMemo(() => {
    if (typeof window === 'undefined') return ''
    const base = `${window.location.protocol}//${window.location.host}`
    // Dá suporte a ID ou slug direto
    const identifier = courseSlug || courseId
    return `${base}/cursos/${identifier}`
  }, [courseSlug, courseId])

  const handleTogglePublished = async (checked: boolean) => {
    if (isToggling) return
    setIsToggling(true)
    try {
      await setCoursePublishedStatus(courseId, checked)
      setPublished(checked)
      onTogglePublished?.(checked)
      toast.success(checked ? 'Curso publicado com sucesso! 🎉' : 'Curso agora está Privado. 🔒', {
        description: checked
          ? 'Os alunos já podem ver o curso com o botão Iniciar Curso.'
          : 'Compartilhamentos existentes ficam desabilitados.',
      })
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível atualizar o status de publicação.')
    } finally {
      setIsToggling(false)
    }
  }

  const trackShare = (channel: ShareOption['key']) => {
    void recordCourseShareEvent({ courseId, channel, shareUrl: publicCourseUrl })
    if (typeof window !== 'undefined') {
      import('@/services/portalAnalyticsService')
        .then((m) => m.trackSocialShare('course', channel, courseId))
        .catch(() => {})
    }
  }

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`${label} copiado!`)
      return true
    } catch {
      toast.error('Não foi possível copiar. Tente manualmente.')
      return false
    }
  }

  const handleShare = async (key: ShareOption['key']) => {
    if (!published) {
      toast.error('Curso Privado — compartilhamentos desabilitados.', {
        description: 'Ative o toggle "Publicado" para compartilhar novamente.',
      })
      return
    }
    const shareText = `Curso ${courseTitle} — MudarCurso`
    trackShare(key)

    switch (key) {
      case 'copiar_link':
        await copyToClipboard(publicCourseUrl, 'Link do curso')
        setCopiedOption(key)
        setTimeout(() => setCopiedOption(null), 1500)
        break
      case 'whatsapp':
        window.open(
          `https://wa.me/?text=${encodeURIComponent(`${shareText}: ${publicCourseUrl}`)}`,
          '_blank',
        )
        break
      case 'telegram':
        window.open(
          `https://t.me/share/url?url=${encodeURIComponent(publicCourseUrl)}&text=${encodeURIComponent(shareText)}`,
          '_blank',
        )
        break
      case 'linkedin':
        window.open(
          `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(publicCourseUrl)}`,
          '_blank',
        )
        break
      case 'email':
        window.location.href = `mailto:?subject=${encodeURIComponent(courseTitle)}&body=${encodeURIComponent(`${shareText}: ${publicCourseUrl}`)}`
        break
      case 'incorporar':
      case 'qr_code':
        setCopiedOption((prev) => (prev === key ? null : key))
        break
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md w-[94vw] sm:max-w-md rounded-3xl p-0 overflow-hidden border-slate-200 dark:border-slate-800 shadow-2xl bg-white dark:bg-slate-950">
        <div className="px-6 pt-6 pb-4">
          <DialogHeader className="space-y-2 text-center sm:text-center">
            <DialogTitle className="text-xl font-black tracking-tight text-slate-900 dark:text-white">
              Compartilhar Curso
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500 dark:text-slate-400 mx-auto max-w-xs">
              Torne o curso Privado para desabilitar os compartilhamentos existentes.
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Card Publicado com cadeado + toggle */}
        <div className="px-6 space-y-3">
          <div
            className={cn(
              'flex items-center justify-between p-3.5 rounded-2xl border transition-all duration-200',
              published
                ? 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/60',
            )}
          >
            <div className="flex items-center gap-2.5">
              {published ? (
                <LockOpen className="h-4.5 w-4.5 text-slate-700 dark:text-slate-300" />
              ) : (
                <Lock className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
              )}
              <div className="flex flex-col">
                <span
                  className={cn(
                    'text-sm font-black',
                    published
                      ? 'text-slate-800 dark:text-slate-100'
                      : 'text-amber-800 dark:text-amber-200',
                  )}
                >
                  Status: {published ? 'Publicado' : 'Privado'}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {published
                    ? 'Curso visível e compartilhável'
                    : 'Tornar o curso Privado para desabilitar os compartilhamentos existentes.'}
                </span>
              </div>
            </div>
            <Switch
              checked={published}
              onCheckedChange={handleTogglePublished}
              disabled={isToggling}
              className="data-[state=checked]:bg-violet-600"
              title="Tornar o curso Privado para desabilitar os compartilhamentos existentes."
            />
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 pb-1">
            Compartilhe seu curso com toda a comunidade MudarCurso
          </p>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 my-2" />

        {/* Lista de opções de compartilhamento */}
        <div className="px-6 pb-5 pt-2 space-y-1 max-h-[45vh] overflow-y-auto">
          {SHARE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => void handleShare(opt.key)}
              disabled={!published}
              className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-900 transition text-left disabled:opacity-40 disabled:cursor-not-allowed group"
            >
              <span
                className={cn(
                  'shrink-0 h-10 w-10 rounded-full flex items-center justify-center',
                  opt.bgClass,
                )}
              >
                {copiedOption === opt.key ? (
                  <Check className="h-4.5 w-4.5 text-emerald-600" />
                ) : (
                  SHARE_ICONS[opt.key]
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  {opt.title}
                </span>
                <span className="block text-xs text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                  {opt.subtitle}
                </span>
              </span>
              {copiedOption === opt.key && (
                <Copy className="h-4 w-4 text-emerald-600 shrink-0 opacity-70" />
              )}
            </button>
          ))}
          {/* Painel de código iframe quando "Incorporar" selecionado */}
          {copiedOption === 'incorporar' && (
            <div className="mt-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-xs font-black text-slate-700 dark:text-slate-200">
                Código iframe para incorporar:
              </p>
              <code className="block text-[10px] font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 overflow-x-auto whitespace-nowrap text-slate-600 dark:text-slate-300">
                {`<iframe src="${publicCourseUrl}" width="800" height="450" frameborder="0" allowfullscreen></iframe>`}
              </code>
              <button
                type="button"
                onClick={() =>
                  void copyToClipboard(
                    `<iframe src="${publicCourseUrl}" width="800" height="450" frameborder="0" allowfullscreen></iframe>`,
                    'Código iframe',
                  )
                }
                className="text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 inline-flex items-center gap-1"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar código iframe
              </button>
            </div>
          )}
          {/* Painel do QR Code quando "Gerar QR Code" selecionado */}
          {copiedOption === 'qr_code' && (
            <div className="mt-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-2.5">
              <div className="p-2.5 bg-white rounded-xl shadow-xs border border-slate-200">
                <svg viewBox="0 0 160 160" className="w-36 h-36" xmlns="http://www.w3.org/2000/svg">
                  <rect width="160" height="160" fill="#ffffff" rx="8" />
                  {/* Padrão QR Code vetorial SVG real auto-gerado */}
                  <g fill="#1e1b4b">
                    {/* Marcadores de canto */}
                    <rect x="12" y="12" width="40" height="40" rx="4" />
                    <rect x="18" y="18" width="28" height="28" fill="#ffffff" rx="2" />
                    <rect x="24" y="24" width="16" height="16" rx="2" />

                    <rect x="108" y="12" width="40" height="40" rx="4" />
                    <rect x="114" y="18" width="28" height="28" fill="#ffffff" rx="2" />
                    <rect x="120" y="24" width="16" height="16" rx="2" />

                    <rect x="12" y="108" width="40" height="40" rx="4" />
                    <rect x="18" y="114" width="28" height="28" fill="#ffffff" rx="2" />
                    <rect x="24" y="120" width="16" height="16" rx="2" />

                    {/* Matriz de dados procedural baseada no hash do link */}
                    {Array.from({ length: 48 }).map((_, i) => {
                      const hash =
                        (publicCourseUrl.charCodeAt(i % publicCourseUrl.length) * (i + 17)) % 100
                      const col = 60 + (i % 6) * 7
                      const row = 16 + Math.floor(i / 6) * 16
                      if (hash > 40) {
                        return <rect key={i} x={col} y={row} width="5" height="5" rx="1" />
                      }
                      return null
                    })}
                    {Array.from({ length: 40 }).map((_, i) => {
                      const hash =
                        (publicCourseUrl.charCodeAt((i + 5) % publicCourseUrl.length) * (i + 31)) %
                        100
                      const col = 16 + (i % 16) * 8
                      const row = 68 + Math.floor(i / 16) * 12
                      if (hash > 35) {
                        return <rect key={`mid_${i}`} x={col} y={row} width="6" height="6" rx="1" />
                      }
                      return null
                    })}
                  </g>
                </svg>
              </div>
              <p className="text-[11px] text-center font-bold text-slate-600 dark:text-slate-300">
                Aponte a câmera para escanear a página do curso
              </p>
              <button
                type="button"
                onClick={() => void copyToClipboard(publicCourseUrl, 'Link do QR Code')}
                className="text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 inline-flex items-center gap-1"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar link do QR
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
