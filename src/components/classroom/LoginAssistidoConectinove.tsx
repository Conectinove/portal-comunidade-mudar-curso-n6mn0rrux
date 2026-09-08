import { useState } from 'react'
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  RotateCcw,
  Sparkles,
  UserCheck,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  CONECTINOVE_LOGIN_URL,
  copyToClipboard,
  DEFAULT_CONECTINOVE_LOGIN,
  DEFAULT_CONECTINOVE_SENHA,
  getSavedConectinoveCredentials,
  openConectinoveDedicatedWindow,
  saveConectinoveCredentials,
} from '@/lib/conectinoveLogin'
import { cn } from '@/lib/utils'

interface LoginAssistidoConectinoveProps {
  className?: string
  compact?: boolean
  onSuccessOpen?: () => void
}

export function LoginAssistidoConectinove({
  className,
  compact = false,
  onSuccessOpen,
}: LoginAssistidoConectinoveProps) {
  const [creds, setCreds] = useState(() => getSavedConectinoveCredentials())
  const [showPassword, setShowPassword] = useState(false)
  const [copiedField, setCopiedField] = useState<'login' | 'senha' | null>(null)
  const [lastActionTime, setLastActionTime] = useState<number | null>(null)
  const [guideStep, setGuideStep] = useState<number>(1)

  const handleUpdateLogin = (val: string) => {
    const updated = { ...creds, login: val }
    setCreds(updated)
    saveConectinoveCredentials(updated)
  }

  const handleUpdateSenha = (val: string) => {
    const updated = { ...creds, senha: val }
    setCreds(updated)
    saveConectinoveCredentials(updated)
  }

  const handleResetDefaults = () => {
    const reset = { login: DEFAULT_CONECTINOVE_LOGIN, senha: DEFAULT_CONECTINOVE_SENHA }
    setCreds(reset)
    saveConectinoveCredentials(reset)
    toast.success('Credenciais redefinidas para o padrão (21064 / 12345).')
  }

  const handleCopy = async (field: 'login' | 'senha') => {
    const text = field === 'login' ? creds.login : creds.senha
    const ok = await copyToClipboard(text)
    if (ok) {
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2500)
      toast.success(
        field === 'login'
          ? `Login "${text}" copiado com sucesso!`
          : 'Senha copiada para a área de transferência!',
      )
    } else {
      toast.error('Não foi possível copiar. Selecione e copie manualmente.')
    }
  }

  /**
   * Fluxo principal:
   * (a) Copia a senha automaticamente (ou o login se preferir)
   * (b) Abre a janela popup própria ~90% da tela (contexto 1st party para cookies funcionarem 100%)
   * (c) Ativa o guia de 3 passos para o usuário
   */
  const handleLaunchAssistedLogin = async (mode: 'popup' | 'tab' = 'popup') => {
    // 1. Copia a senha para a área de transferência
    await copyToClipboard(creds.senha)
    setCopiedField('senha')
    setTimeout(() => setCopiedField(null), 4000)

    // 2. Abre a janela/popup ou nova aba
    let win: Window | null = null
    if (mode === 'popup') {
      win = openConectinoveDedicatedWindow(CONECTINOVE_LOGIN_URL)
    } else {
      win = window.open(CONECTINOVE_LOGIN_URL, '_blank')
    }

    // Se o popup blocker do navegador bloqueou
    if (!win || win.closed || typeof win.closed === 'undefined') {
      window.open(CONECTINOVE_LOGIN_URL, '_blank')
      toast.info('Abrindo em nova aba (o popup foi bloqueado pelo navegador).')
    } else {
      toast.success('Janela do Portal Método aberta com sucesso!')
    }

    setLastActionTime(Date.now())
    setGuideStep(2)
    onSuccessOpen?.()
  }

  return (
    <div
      className={cn(
        'rounded-3xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-white via-violet-50/40 to-pink-50/30 dark:from-slate-900 dark:via-violet-950/20 dark:to-slate-900/80 shadow-md p-4 sm:p-5 text-card-foreground transition',
        className,
      )}
    >
      {/* Cabeçalho do Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-foreground">
                Login Assistido Conectinove
              </h3>
              <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                100% Funcional
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-muted-foreground font-medium">
              Acesso em janela própria com sessão persistente (livre de bloqueios do Safari/macOS).
            </p>
          </div>
        </div>

        {(creds.login !== DEFAULT_CONECTINOVE_LOGIN ||
          creds.senha !== DEFAULT_CONECTINOVE_SENHA) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetDefaults}
            className="text-[11px] font-bold text-muted-foreground hover:text-violet-600 h-7 px-2 self-start sm:self-auto"
            title="Restaurar padrão 21064 / 12345"
          >
            <RotateCcw className="mr-1 h-3 w-3" />
            Restaurar 21064 / 12345
          </Button>
        )}
      </div>

      {/* Formulário de Credenciais Pré-preenchidas */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {/* Campo Login */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-muted-foreground flex items-center justify-between">
            <span>LOGIN / MATRÍCULA</span>
            <span className="text-[10px] text-violet-600 dark:text-violet-400 font-bold">
              Padrão: {DEFAULT_CONECTINOVE_LOGIN}
            </span>
          </label>
          <div className="flex items-center gap-1.5">
            <Input
              type="text"
              value={creds.login}
              onChange={(e) => handleUpdateLogin(e.target.value)}
              placeholder="21064"
              className="rounded-xl h-10 text-xs font-mono font-bold bg-white dark:bg-slate-950 border-violet-200 dark:border-violet-900/60"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleCopy('login')}
              className={cn(
                'rounded-xl h-10 px-3 text-xs font-bold border-violet-200 shrink-0 transition',
                copiedField === 'login'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/30',
              )}
              title="Copiar Login"
            >
              {copiedField === 'login' ? (
                <>
                  <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                  Copiado!
                </>
              ) : (
                <>
                  <Copy className="mr-1 h-3.5 w-3.5" />
                  Copiar
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Campo Senha */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-muted-foreground flex items-center justify-between">
            <span>SENHA DE ACESSO</span>
            <span className="text-[10px] text-pink-600 dark:text-pink-400 font-bold">
              Padrão: {DEFAULT_CONECTINOVE_SENHA}
            </span>
          </label>
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={creds.senha}
                onChange={(e) => handleUpdateSenha(e.target.value)}
                placeholder="12345"
                className="rounded-xl h-10 pr-9 text-xs font-mono font-bold bg-white dark:bg-slate-950 border-violet-200 dark:border-violet-900/60"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                title={showPassword ? 'Ocultar senha' : 'Ver senha'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleCopy('senha')}
              className={cn(
                'rounded-xl h-10 px-3 text-xs font-bold border-violet-200 shrink-0 transition',
                copiedField === 'senha'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : 'text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/30',
              )}
              title="Copiar Senha"
            >
              {copiedField === 'senha' ? (
                <>
                  <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" />
                  Copiada!
                </>
              ) : (
                <>
                  <Copy className="mr-1 h-3.5 w-3.5" />
                  Copiar
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Ações de Lançamento */}
      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <Button
          type="button"
          onClick={() => handleLaunchAssistedLogin('popup')}
          size="lg"
          className="gradient-button flex-1 rounded-2xl h-11 text-xs sm:text-sm font-black shadow-md border border-white/20 hover:scale-[1.01] transition-transform"
        >
          <KeyRound className="mr-2 h-4 w-4" />🔑 Entrar no Portal do Método
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => handleLaunchAssistedLogin('tab')}
          size="lg"
          className="rounded-2xl h-11 text-xs sm:text-sm font-bold border-violet-200 dark:border-white/10 hover:bg-violet-50 dark:hover:bg-white/5 text-violet-700 dark:text-violet-300"
          title="Abrir em uma aba comum do navegador"
        >
          <ExternalLink className="mr-1.5 h-4 w-4" />
          Abrir em Nova Aba
        </Button>
      </div>

      {/* Mini-guia de 3 passos (sempre claro e visível, com destaque especial após o clique) */}
      <div
        className={cn(
          'mt-4 rounded-2xl p-3 sm:p-3.5 border transition-all text-xs',
          lastActionTime
            ? 'bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-violet-500/10 border-emerald-300 dark:border-emerald-800/60'
            : 'bg-white/80 dark:bg-white/5 border-violet-100 dark:border-white/10',
        )}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5 font-black text-[11px] uppercase tracking-wider text-violet-700 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" />
            <span>Guia Rápido de Acesso (3 Passos):</span>
          </div>
          {lastActionTime && (
            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              Senha copiada para colar!
            </span>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-3 text-left">
          {/* Passo 1 */}
          <div
            className={cn(
              'rounded-xl p-2 sm:p-2.5 border transition',
              lastActionTime
                ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50'
                : 'bg-white dark:bg-slate-950 border-violet-100 dark:border-white/10',
            )}
          >
            <div className="flex items-center gap-1.5 font-black text-xs text-foreground">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-violet-600 text-white text-[10px] font-black shrink-0">
                1
              </span>
              <span>Janela do Portal</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
              Ao clicar em <strong>Entrar</strong>, uma janela própria oficial abre sem bloqueios de
              cookies.
            </p>
          </div>

          {/* Passo 2 */}
          <div
            className={cn(
              'rounded-xl p-2 sm:p-2.5 border transition',
              lastActionTime
                ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50'
                : 'bg-white dark:bg-slate-950 border-violet-100 dark:border-white/10',
            )}
          >
            <div className="flex items-center gap-1.5 font-black text-xs text-foreground">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-pink-600 text-white text-[10px] font-black shrink-0">
                2
              </span>
              <span>Cole a Senha</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
              Cole a senha no campo <strong>Senha</strong> (
              <kbd className="rounded bg-muted px-1 font-mono text-[10px]">Ctrl+V</kbd> ou{' '}
              <kbd className="rounded bg-muted px-1 font-mono text-[10px]">Cmd+V</kbd>).
            </p>
          </div>

          {/* Passo 3 */}
          <div
            className={cn(
              'rounded-xl p-2 sm:p-2.5 border transition',
              lastActionTime
                ? 'bg-violet-50/70 dark:bg-violet-950/30 border-violet-200 dark:border-violet-800/50'
                : 'bg-white dark:bg-slate-950 border-violet-100 dark:border-white/10',
            )}
          >
            <div className="flex items-center gap-1.5 font-black text-xs text-foreground">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-white text-[10px] font-black shrink-0">
                3
              </span>
              <span>Clique em Entrar</span>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
              No portal aberto, clique em <strong>Entrar</strong>. A sessão conecta instantaneamente
              e fica salva!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
