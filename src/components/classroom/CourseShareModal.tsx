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
    title: 'Telegram',
    subtitle: 'Enviar para contatos',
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
    if (open) setPublished(isPublished)
  }, [open, isPublished])

  const publicCourseUrl = useMemo(() => {
    if (typeof window === 'undefined') return ''
    const base = `${window.location.protocol}//${window.location.host}`
    return `${base}/cursos/${courseSlug || courseId}`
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
        // Painéis abaixo já abertos mostram o código/QR
        break
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="max-w-md w-[94vw] sm:max-w-md rounded-3xl p-0 overflow-hidden border-slate-200 dark:border-slate-800 shadow-2xl bg-white dark:bg-slate-950"
        hideClose={false}
      >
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
              <span
                className={cn(
                  'text-sm font-black',
                  published
                    ? 'text-slate-800 dark:text-slate-100'
                    : 'text-amber-800 dark:text-amber-200',
                )}
              >
                {published ? 'Publicado' : 'Privado'}
              </span>
            </div>
            <Switch
              checked={published}
              onCheckedChange={handleTogglePublished}
              disabled={isToggling}
              className="data-[state=checked]:bg-violet-600"
            />
          </div>

          {published ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 pb-2">
              Compartilhe seu curso com toda a comunidade MudarCurso
            </p>
          ) : (
            <p className="text-xs text-amber-700 dark:text-amber-300 pb-2 font-semibold">
              Compartilhamentos desabilitados — o curso está Privado.
            </p>
          )}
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
            <div className="mt-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(publicCourseUrl)}`}
                alt="QR Code do Curso"
                className="h-40 w-40 rounded-xl shadow-sm"
                loading="lazy"
              />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
