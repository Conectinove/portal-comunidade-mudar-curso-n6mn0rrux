import { Link, useNavigate } from 'react-router-dom'
import { ShieldAlert, ArrowLeft, LogIn, Sparkles, UserPlus, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions, USER_ROLES, type UserRole } from '@/lib/roles'
import { cn } from '@/lib/utils'

interface AccessDeniedProps {
  title?: string
  description?: string
  requiredRole?: string
  allowedRoles?: UserRole[]
  backUrl?: string
  backLabel?: string
  actionLabel?: string
  actionUrl?: string
  icon?: string
}

export function AccessDenied({
  title = 'Acesso Restrito ao Seu Perfil',
  description,
  requiredRole,
  allowedRoles,
  backUrl = '/comunidade',
  backLabel = 'Voltar para a Comunidade',
  actionLabel,
  actionUrl,
  icon,
}: AccessDeniedProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const perms = getUserPermissions(user)
  const currentRoleConfig = perms.config

  const defaultDescription = user
    ? `Seu perfil atual é "${currentRoleConfig.icon} ${currentRoleConfig.label}". Esta funcionalidade ou área exige permissões diferentes das atribuídas à sua conta.`
    : 'Você está navegando como visitante não autenticado. Faça login ou crie sua conta para liberar o acesso a este recurso.'

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl text-center space-y-6">
        {/* Glow & Card */}
        <div className="relative overflow-hidden rounded-3xl border border-violet-100 bg-white/80 p-8 shadow-xl backdrop-blur-md dark:border-violet-900/60 dark:bg-card/90 sm:p-10">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-48 rounded-full bg-gradient-to-tr from-violet-600/30 to-pink-500/30 blur-3xl" />

          {/* Icon Badge */}
          <div className="relative mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-lg shadow-violet-500/20">
            {icon ? (
              <span className="text-3xl">{icon}</span>
            ) : (
              <ShieldAlert className="h-10 w-10 text-white" />
            )}
          </div>

          {/* Current Role Pill */}
          {user && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200/80 bg-violet-50/70 px-3.5 py-1 text-xs font-black text-violet-800 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200 mb-2">
              <span>Seu perfil:</span>
              <span className="flex items-center gap-1 font-black">
                {currentRoleConfig.icon} {currentRoleConfig.label}
              </span>
            </div>
          )}

          <h1 className="text-2xl font-black text-foreground tracking-tight sm:text-3xl">
            {title}
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-muted-foreground max-w-md mx-auto">
            {description || defaultDescription}
          </p>

          {/* Roles permitidos se especificados */}
          {allowedRoles && allowedRoles.length > 0 && (
            <div className="mt-5 rounded-2xl bg-violet-50/50 p-4 border border-violet-100 dark:bg-white/[0.02] dark:border-violet-900/40 text-left">
              <span className="text-[11px] font-black uppercase text-muted-foreground block mb-2 text-center">
                Perfis com acesso a esta funcionalidade
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                {allowedRoles.map((r) => {
                  const cfg = USER_ROLES[r]
                  return (
                    <span
                      key={r}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold border shadow-2xs',
                        cfg.colorBadgeClass,
                        cfg.borderBadgeClass,
                      )}
                    >
                      <span>{cfg.icon}</span>
                      <span>{cfg.label}</span>
                    </span>
                  )
                })}
              </div>
            </div>
          )}

          {requiredRole && !allowedRoles && (
            <div className="mt-4 inline-block rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 border border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900">
              Perfil necessário: <span className="font-black">{requiredRole}</span>
            </div>
          )}

          {/* Ações */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => navigate(backUrl)}
              className="w-full sm:w-auto rounded-2xl text-xs font-bold"
            >
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              {backLabel}
            </Button>

            {!user ? (
              <Button
                asChild
                className="gradient-button w-full sm:w-auto rounded-2xl text-xs font-black shadow-md"
              >
                <Link to="/login?mode=signup">
                  <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                  Criar Conta Grátis
                </Link>
              </Button>
            ) : actionUrl && actionLabel ? (
              <Button
                asChild
                className="gradient-button w-full sm:w-auto rounded-2xl text-xs font-black shadow-md"
              >
                <Link to={actionUrl}>
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  {actionLabel}
                </Link>
              </Button>
            ) : perms.role === 'visitante' || perms.role === 'estudante' ? (
              <Button
                asChild
                className="gradient-button w-full sm:w-auto rounded-2xl text-xs font-black shadow-md"
              >
                <Link to="/curso/serpro">
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                  Conheça o Plano Premium
                </Link>
              </Button>
            ) : null}
          </div>

          {!user && (
            <div className="mt-4 pt-4 border-t border-violet-100 dark:border-violet-900/50">
              <Link
                to="/login?mode=login"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 hover:underline dark:text-violet-400"
              >
                <LogIn className="h-3.5 w-3.5" />
                Já possui uma conta? Entrar agora
              </Link>
            </div>
          )}
        </div>

        {/* Dica de rodapé */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          <span>Suporte MudarCurso disponível para dúvidas e solicitações de acesso.</span>
        </div>
      </div>
    </div>
  )
}
