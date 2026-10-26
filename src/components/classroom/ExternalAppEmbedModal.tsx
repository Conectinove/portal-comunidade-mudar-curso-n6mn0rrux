import React, { useState, useEffect, useRef } from 'react'
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Sparkles,
  Lock,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export interface ExternalAppConfig {
  id: 'projovem' | 'donnavende'
  title: string
  subtitle: string
  appName: string
  url: string
  badge: string
  color: string
  gradient: string
  description: string
  features: string[]
  allowFullScreen?: boolean
}

export const EXTERNAL_APPS: Record<'projovem' | 'donnavende', ExternalAppConfig> = {
  projovem: {
    id: 'projovem',
    title: 'Projovem · Primeiro Emprego',
    subtitle: 'Ambiente prático de inserção no mercado de trabalho',
    appName: 'Projovem',
    url: 'https://projovem.goskip.app/login',
    badge: 'Ambiente Prático Guiado',
    color: '#6366f1',
    gradient: 'from-indigo-600 via-blue-600 to-violet-600',
    description:
      'Acesse o Projovem para praticar rotinas de primeiro emprego, cadastrar currículo e interagir com simuladores de processos seletivos.',
    features: [
      'Login unificado ou criação de conta assistida',
      'Simulador de dinâmicas e entrevistas reais',
      'Portfólio de competências profissionais básicas',
    ],
  },
  donnavende: {
    id: 'donnavende',
    title: 'DonnaVende · Hub de Renda & Negócios',
    subtitle: 'Vendas, prestação de serviços, freelas e gestão de negócios',
    appName: 'DonnaVende',
    url: 'https://appdonnavende.goskip.app/',
    badge: 'Hub Comercial Ativo',
    color: '#ec4899',
    gradient: 'from-pink-500 via-rose-500 to-violet-600',
    description:
      'Acesse a plataforma DonnaVende para aprender a precificar, ofertar serviços, criar portfólio comercial e gerenciar clientes em tempo real.',
    features: [
      'Gestão de catálogo e esteira de vendas',
      'Precificação automática de serviços e freelas',
      'Captação e relacionamento com clientes',
    ],
  },
}

interface ExternalAppEmbedModalProps {
  app: ExternalAppConfig | null
  open: boolean
  onClose: () => void
  initialPathContext?: string
}

export const ExternalAppEmbedModal: React.FC<ExternalAppEmbedModalProps> = ({
  app,
  open,
  onClose,
  initialPathContext,
}) => {
  const [isLoading, setIsLoading] = useState(true)
  const [loadTimedOut, setLoadTimedOut] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const [iframeKey, setIframeKey] = useState(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (open && app) {
      setIsLoading(true)
      setLoadTimedOut(false)
      setHasError(false)

      // Timeout de salvaguarda de 10s: se o iframe for bloqueado por CSP ou demorar demais,
      // avisa o usuário e oferece o fallback direto sem travar o portal
      timerRef.current = setTimeout(() => {
        setLoadTimedOut(true)
      }, 10000)
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [open, app, iframeKey])

  if (!app) return null

  const handleIframeLoad = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    setIsLoading(false)
  }

  const handleReload = () => {
    setIsLoading(true)
    setLoadTimedOut(false)
    setHasError(false)
    setIframeKey((k) => k + 1)
  }

  const handleOpenExternal = () => {
    window.open(app.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className={`p-0 gap-0 overflow-hidden flex flex-col transition-all duration-300 border-violet-200/80 dark:border-violet-900/60 bg-card text-foreground ${
          isExpanded
            ? 'w-[98vw] max-w-[98vw] h-[96vh] max-h-[96vh] rounded-2xl'
            : 'w-[94vw] max-w-5xl h-[88vh] max-h-[850px] rounded-3xl'
        }`}
      >
        {/* Header Nativo do Portal MudarCurso com identidade visual */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-border/80 bg-gradient-to-r from-card via-card to-muted/40 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-md font-black text-sm"
              style={{
                background: `linear-gradient(135deg, ${app.color}, #7c3aed)`,
                boxShadow: `0 8px 16px -4px ${app.color}50`,
              }}
            >
              {app.appName.charAt(0)}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <DialogTitle className="text-sm sm:text-base font-black tracking-tight text-foreground truncate">
                  {app.title}
                </DialogTitle>
                <Badge
                  variant="outline"
                  className="text-[10px] px-2 py-0.5 font-bold uppercase tracking-wider hidden sm:inline-flex"
                  style={{
                    borderColor: `${app.color}60`,
                    color: app.color,
                  }}
                >
                  <Sparkles className="h-2.5 w-2.5 mr-1" />
                  {app.badge}
                </Badge>
              </div>

              <DialogDescription className="text-xs text-muted-foreground truncate hidden sm:block">
                {initialPathContext
                  ? `Iniciado a partir de "${initialPathContext}" · Ambiente embutido MudarCurso`
                  : app.subtitle}
              </DialogDescription>
            </div>
          </div>

          {/* Controles do Header Nativo */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleReload}
              className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground"
              title="Recarregar aplicação"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hidden sm:inline-flex"
              title={isExpanded ? 'Restaurar tamanho' : 'Maximizar'}
            >
              {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenExternal}
              className="h-8 text-xs font-bold rounded-xl gap-1.5 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
              title="Abrir em uma nova aba"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Nova Aba</span>
            </Button>
          </div>
        </div>

        {/* Faixa de Segurança e Contexto Nativo */}
        <div className="px-4 sm:px-6 py-2 bg-muted/30 border-b border-border/50 text-[11px] text-muted-foreground flex items-center justify-between gap-2 shrink-0 flex-wrap">
          <div className="flex items-center gap-2">
            <Lock className="h-3 w-3 text-emerald-500" />
            <span>
              Conexão Segura SSL · Acessando{' '}
              <strong className="text-foreground font-semibold">{app.url}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10px]">
            <span className="hidden sm:inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
              <ShieldCheck className="h-3 w-3" /> Integração Oficial
            </span>
            <span className="text-muted-foreground/70">
              Faça login ou opere diretamente no quadro abaixo
            </span>
          </div>
        </div>

        {/* Corpo do Modal: Iframe com Skeletons e Fallbacks Robustos */}
        <div className="relative flex-1 w-full bg-slate-950/5 dark:bg-black/30 overflow-hidden">
          {/* Skeleton de Carregamento Nativo */}
          {isLoading && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 bg-card/95 backdrop-blur-xs text-center space-y-4 animate-in fade-in duration-200">
              <div
                className="w-14 h-14 rounded-3xl flex items-center justify-center text-white shadow-xl animate-bounce"
                style={{
                  background: `linear-gradient(135deg, ${app.color}, #7c3aed)`,
                }}
              >
                <Loader2 className="h-7 w-7 animate-spin" />
              </div>

              <div className="space-y-1.5 max-w-md">
                <h4 className="text-base font-black text-foreground">
                  Carregando {app.appName}...
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Conectando ao ambiente prático do MudarCurso. Você poderá navegar e fazer login
                  diretamente nesta tela.
                </p>
              </div>

              {/* Skeleton Bars simulando layout nativo */}
              <div className="w-full max-w-sm space-y-2 pt-2">
                <div className="h-3 bg-muted rounded-full animate-pulse" />
                <div className="h-3 bg-muted rounded-full w-4/5 mx-auto animate-pulse" />
                <div className="h-3 bg-muted rounded-full w-2/3 mx-auto animate-pulse" />
              </div>
            </div>
          )}

          {/* Banner de Aviso de Timeout/Bloqueio de CSP com Ação Clara */}
          {loadTimedOut && (
            <div className="absolute top-3 left-3 right-3 z-30 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-foreground backdrop-blur-md shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in slide-in-from-top-3">
              <div className="flex items-start sm:items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5 sm:mt-0" />
                <div className="text-xs leading-snug">
                  <strong className="font-bold block sm:inline mr-1">
                    Carregamento demorando ou bloqueado pelo navegador?
                  </strong>
                  <span className="text-muted-foreground">
                    Se o aplicativo {app.appName} bloquear a exibição embutida (CSP/X-Frame), você
                    pode abri-lo diretamente em uma nova aba com 1 clique.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleReload}
                  className="h-8 text-xs font-bold rounded-xl"
                >
                  Tentar Novamente
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleOpenExternal}
                  className="h-8 text-xs font-black rounded-xl gradient-button text-white shadow-xs gap-1.5"
                >
                  <ExternalLink className="h-3 w-3" />
                  Abrir em Nova Aba
                </Button>
              </div>
            </div>
          )}

          {/* Se houver erro explícito capturado */}
          {hasError && (
            <div className="absolute inset-0 z-25 flex flex-col items-center justify-center p-6 bg-card text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="space-y-1 max-w-md">
                <h4 className="text-base font-black text-foreground">
                  Não foi possível embutir o {app.appName}
                </h4>
                <p className="text-xs text-muted-foreground">
                  A política de segurança da página externa impede a exibição dentro de quadros.
                  Abra diretamente no link oficial abaixo:
                </p>
              </div>
              <Button
                type="button"
                onClick={handleOpenExternal}
                className="gradient-button rounded-xl text-xs font-black gap-2"
              >
                <ExternalLink className="h-4 w-4" />
                Acessar {app.appName} Externamente
              </Button>
            </div>
          )}

          {/* Iframe Embutido Nativo com permissões completas */}
          <iframe
            key={iframeKey}
            src={app.url}
            title={app.title}
            className="w-full h-full border-0 bg-white"
            onLoad={handleIframeLoad}
            onError={() => {
              setHasError(true)
              setIsLoading(false)
            }}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; camera; microphone; forms"
            sandbox="allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts allow-top-navigation-by-user-activation"
          />
        </div>

        {/* Rodapé Informativo Rápido */}
        <div className="px-4 sm:px-6 py-2.5 border-t border-border/80 bg-card flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-muted-foreground shrink-0">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              Suas ações e cadastros no {app.appName} contam pontos na Comunidade MudarCurso.
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenExternal}
              className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
            >
              <span>Problemas com visualização? Abrir direto</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
