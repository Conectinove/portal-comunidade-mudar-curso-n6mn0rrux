import { useState } from 'react'
import {
  Crown,
  Sparkles,
  Briefcase,
  CheckCircle2,
  Lock,
  ArrowRight,
  Share2,
  ExternalLink,
  PlusCircle,
} from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { RoleBadge } from '@/components/common/RoleBadge'
import type { PortfolioRecord } from '@/services/portfolio'
import { cn } from '@/lib/utils'

export interface FeedPortfolioCardProps {
  isPremium: boolean
  isAdmin: boolean
  isGuest?: boolean
  userPortfolio?: PortfolioRecord | null
  className?: string
  onActionAttempt?: (actionText: string) => void
}

export function FeedPortfolioCard({
  isPremium,
  isAdmin,
  isGuest = false,
  userPortfolio,
  className,
  onActionAttempt,
}: FeedPortfolioCardProps) {
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false)
  const navigate = useNavigate()

  const canUsePortfolio = (isPremium || isAdmin) && !isGuest
  const hasPortfolio = Boolean(userPortfolio?.username)

  const handleAction = () => {
    if (isGuest) {
      if (onActionAttempt) {
        onActionAttempt('acessar o Portfólio Profissional')
      } else {
        navigate('/login', { state: { from: '/comunidade/feed' } })
      }
      return
    }
    if (!canUsePortfolio) {
      setUpgradeModalOpen(true)
      return
    }
    navigate('/comunidade/perfil?aba=portfolio')
  }

  return (
    <>
      <div
        className={cn(
          'relative overflow-hidden rounded-2xl border p-4 transition-all shadow-xs',
          canUsePortfolio
            ? 'border-violet-200 bg-gradient-to-br from-violet-500/10 via-purple-500/5 to-pink-500/10 dark:border-violet-800/60 dark:bg-[#1E1B4B]/90'
            : 'border-amber-200/90 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-yellow-500/10 dark:border-amber-900/40 dark:bg-[#1F1928]',
          className,
        )}
      >
        <div className="flex items-center justify-between pb-2">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'grid h-8 w-8 place-items-center rounded-xl text-white shadow-xs',
                canUsePortfolio
                  ? 'bg-gradient-to-tr from-violet-600 to-pink-500'
                  : 'bg-gradient-to-tr from-amber-500 to-orange-500',
              )}
            >
              {canUsePortfolio ? <Briefcase className="h-4 w-4" /> : <Crown className="h-4 w-4" />}
            </span>
            <div>
              <span className="block text-xs font-black text-foreground">
                Portfólio Profissional
              </span>
              <span className="text-[10px] text-muted-foreground">
                {canUsePortfolio
                  ? hasPortfolio
                    ? `@${userPortfolio?.username} ativo`
                    : 'Crie sua vitrine por curso'
                  : 'Recurso Exclusivo'}
              </span>
            </div>
          </div>

          <span
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-black uppercase tracking-wider',
              canUsePortfolio
                ? 'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200'
                : 'bg-amber-100 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200',
            )}
          >
            <Crown className="h-2.5 w-2.5" />
            Premium
          </span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed pt-1">
          {canUsePortfolio
            ? hasPortfolio
              ? 'Compartilhe suas entregas, projetos e certificados organizados por cada curso em que você estuda.'
              : 'Monte seu portfólio por curso, mostre projetos reais e compartilhe com recrutadores da comunidade.'
            : 'Estudantes Premium e formandos exibem seus trabalhos organizados por curso com link público personalizado.'}
        </p>

        <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {canUsePortfolio ? (
            <>
              <Button
                size="sm"
                onClick={handleAction}
                className="flex-1 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-xs font-black text-white shadow-xs hover:opacity-95"
              >
                {hasPortfolio ? 'Editar Meu Portfólio' : 'Criar meu Portfólio'}
              </Button>
              {hasPortfolio && (
                <Button
                  size="sm"
                  variant="outline"
                  asChild
                  className="rounded-xl border-violet-200 text-xs font-extrabold text-[#7C3AED] hover:bg-violet-50 dark:border-white/10 dark:text-white"
                >
                  <Link to={`/portfolio/${userPortfolio?.username}`} target="_blank">
                    <ExternalLink className="mr-1 h-3.5 w-3.5" />
                    Ver Público
                  </Link>
                </Button>
              )}
            </>
          ) : isGuest ? (
            <Button
              size="sm"
              onClick={() => {
                if (onActionAttempt) {
                  onActionAttempt('conhecer e criar seu Portfólio Profissional')
                } else {
                  navigate('/login', { state: { from: '/comunidade/feed' } })
                }
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-xs font-black text-white shadow-xs hover:opacity-95 gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Criar conta e ativar Portfólio</span>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => setUpgradeModalOpen(true)}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-xs font-black text-white shadow-xs hover:opacity-95 gap-1.5"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Desbloquear Portfólio Premium</span>
            </Button>
          )}
        </div>
      </div>

      {/* Modal de Upgrade Premium */}
      <Dialog open={upgradeModalOpen} onOpenChange={setUpgradeModalOpen}>
        <DialogContent className="max-w-md rounded-[28px] border-amber-200 dark:border-amber-900 p-6">
          <DialogHeader className="text-center sm:text-left">
            <div className="mx-auto sm:mx-0 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md mb-2">
              <Crown className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-black text-foreground">
              Portfólio Profissional por Curso
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              Destaque suas habilidades práticas com uma página pública personalizável e link direto
              para recrutadores e clientes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-3 border-y border-amber-100 dark:border-white/5 my-2">
            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span className="text-foreground">
                <strong>Organização por Curso:</strong> Adicione seções de trabalhos, entregas e
                arquivos dos cursos em que está matriculado.
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span className="text-foreground">
                <strong>Link Público Único:</strong>{' '}
                <code className="rounded bg-violet-100 dark:bg-violet-950 px-1 font-bold text-violet-700 dark:text-violet-300">
                  /portfolio/seu_usuario
                </code>{' '}
                visível sem necessidade de login.
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span className="text-foreground">
                <strong>Personalização Completa:</strong> Escolha entre layout de navegação Lateral
                ou Topo e a paleta de cores oficial.
              </span>
            </div>
            <div className="flex items-start gap-2.5 text-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span className="text-foreground">
                <strong>Divulgação no Feed:</strong> Compartilhe suas criações nos destaques e
                histórias da comunidade MudarCurso.
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <Button
              asChild
              className="w-full rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 py-3 text-sm font-black text-white shadow-lg hover:opacity-95"
            >
              <Link to="/curso/serpro">
                <Sparkles className="mr-2 h-4 w-4" />
                Fazer Upgrade para Premium (R$ 297)
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setUpgradeModalOpen(false)}
              className="text-xs text-muted-foreground"
            >
              Talvez depois
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
