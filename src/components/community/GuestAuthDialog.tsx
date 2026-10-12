import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Sparkles, UserPlus, LogIn, Heart, MessageSquare, Share2, CalendarDays } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'

export interface GuestAuthDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  actionLabel?: string
  action?: string
  feature?:
    | 'curtir'
    | 'comentar'
    | 'publicar'
    | 'compartilhar'
    | 'evento'
    | 'geral'
    | 'participar'
    | 'comunidade'
  redirectPath?: string
  customTitle?: string
  customDescription?: string
}

export function GuestAuthDialog({
  open,
  onOpenChange,
  actionLabel,
  action,
  feature = 'geral',
  redirectPath,
  customTitle,
  customDescription,
}: GuestAuthDialogProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const currentPath = redirectPath || location.pathname + location.search

  const handleSignup = () => {
    onOpenChange(false)
    navigate(`/login?mode=signup`, {
      state: { from: currentPath },
    })
  }

  const handleLogin = () => {
    onOpenChange(false)
    navigate(`/login?mode=login`, {
      state: { from: currentPath },
    })
  }

  const getFeatureIcon = () => {
    switch (feature) {
      case 'curtir':
        return <Heart className="h-6 w-6 text-pink-500 fill-pink-500" />
      case 'comentar':
        return <MessageSquare className="h-6 w-6 text-violet-500" />
      case 'compartilhar':
        return <Share2 className="h-6 w-6 text-blue-500" />
      case 'evento':
        return <CalendarDays className="h-6 w-6 text-pink-500" />
      case 'comunidade':
        return <UserPlus className="h-6 w-6 text-violet-500" />
      case 'publicar':
      default:
        return <Sparkles className="h-6 w-6 text-pink-500" />
    }
  }

  const getTitle = () => {
    if (customTitle) return customTitle
    if (actionLabel) return actionLabel
    switch (feature) {
      case 'curtir':
        return 'Gostou da publicação?'
      case 'comentar':
        return 'Participe da conversa!'
      case 'publicar':
        return 'Compartilhe sua jornada!'
      case 'compartilhar':
        return 'Convide mais amigos!'
      case 'evento':
        return 'Participe dos nossos Eventos!'
      case 'comunidade':
        return 'Crie ou participe de comunidades!'
      default:
        return 'Faça parte da nossa comunidade!'
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-3xl border-violet-100 dark:border-violet-900/60 p-6">
        <DialogHeader className="text-center sm:text-left flex flex-col items-center sm:items-start">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600/15 via-pink-500/15 to-violet-500/10 border border-violet-200/50 dark:border-violet-800/40 shadow-xs">
            {getFeatureIcon()}
          </div>
          <DialogTitle className="text-xl font-black text-foreground">{getTitle()}</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
            {customDescription ? (
              customDescription
            ) : feature === 'evento' ? (
              'A programação de eventos é pública para visualização, mas para confirmar presença, receber lembretes e participar ao vivo, você precisa de uma conta gratuita na MudarCurso.'
            ) : feature === 'comunidade' ? (
              'Crie sua conta grátis para criar novas comunidades, entrar como membro oficial e participar das conversas e duelos da plataforma.'
            ) : (
              <>
                O feed da Comunidade MudarCurso é livre para leitura, mas para{' '}
                {feature === 'curtir'
                  ? 'curtir'
                  : feature === 'comentar'
                    ? 'comentar'
                    : feature === 'publicar'
                      ? 'publicar'
                      : 'interagir'}
                , trocar experiências com outros alunos e acumular XP, você precisa de uma conta
                gratuita.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-2 rounded-2xl bg-violet-50/70 p-3.5 dark:bg-violet-950/30 border border-violet-100/80 dark:border-violet-900/40">
          <ul className="space-y-1.5 text-xs text-violet-900 dark:text-violet-200 font-medium">
            <li className="flex items-center gap-2">
              <span className="text-pink-500 font-bold">✓</span> Cadastro 100% gratuito e rápido
            </li>
            <li className="flex items-center gap-2">
              <span className="text-pink-500 font-bold">✓</span> Ganhe XP e concorra nos Duelos
              semanais
            </li>
            <li className="flex items-center gap-2">
              <span className="text-pink-500 font-bold">✓</span> Conecte-se com alunos e professores
            </li>
          </ul>
        </div>

        <div className="mt-4 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={handleLogin}
            className="rounded-2xl border-violet-200 dark:border-violet-800 font-bold"
          >
            <LogIn className="mr-2 h-4 w-4" />
            Já tenho conta (Entrar)
          </Button>

          <Button
            type="button"
            onClick={handleSignup}
            className="rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-black shadow-sm"
          >
            <UserPlus className="mr-2 h-4 w-4" />
            Criar conta grátis
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default GuestAuthDialog
