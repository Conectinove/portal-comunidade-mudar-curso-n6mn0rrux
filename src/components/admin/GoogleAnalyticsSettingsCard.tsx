import React, { useState } from 'react'
import {
  BarChart3,
  ExternalLink,
  ShieldCheck,
  Check,
  Sparkles,
  Activity,
  CheckCircle2,
  AlertCircle,
  Eye,
  Briefcase,
  GraduationCap,
  Award,
  HelpCircle,
  Share2,
  ShoppingCart,
  DollarSign,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type {
  PortalAnalyticsConfig,
  PortalAnalyticsEventsConfig,
} from '@/services/portalConfigService'

interface GoogleAnalyticsSettingsCardProps {
  value?: PortalAnalyticsConfig
  onChange: (config: PortalAnalyticsConfig) => void
}

interface TestResult {
  status: 'valid' | 'invalid' | 'waiting'
  title: string
  message: string
}

export function GoogleAnalyticsSettingsCard({ value, onChange }: GoogleAnalyticsSettingsCardProps) {
  const current: PortalAnalyticsConfig = value || {
    ga_measurement_id: '',
    enabled: true,
    events: {
      page_view: true,
      career_interest: true,
      course_access: true,
      lesson_complete: true,
      quiz: true,
      share: true,
      checkout_begin: true,
      purchase: true,
    },
  }

  const [testResult, setTestResult] = useState<TestResult | null>(null)

  const cleanId = (current.ga_measurement_id || '').trim().toUpperCase()
  const isIdValid = /^G-[A-Z0-9]{6,14}$/.test(cleanId)
  const isConfigured = Boolean(cleanId && isIdValid)

  // Mascaramento seguro do ID: G-•••••••• ou G-AB••••89
  const maskedId = isConfigured
    ? cleanId.length > 5
      ? `${cleanId.slice(0, 4)}••••${cleanId.slice(-2)}`
      : 'G-••••••••'
    : null

  const handleIdChange = (raw: string) => {
    let val = raw.trim().toUpperCase()
    if (val && !val.startsWith('G-')) {
      val = `G-${val}`
    }
    onChange({
      ...current,
      ga_measurement_id: val,
    })
    setTestResult(null)
  }

  const handleToggle = (enabled: boolean) => {
    onChange({
      ...current,
      enabled,
    })
    setTestResult(null)
  }

  const handleEventToggle = (key: keyof PortalAnalyticsEventsConfig, checked: boolean) => {
    onChange({
      ...current,
      events: {
        ...(current.events || {}),
        [key]: checked,
      },
    })
  }

  const handleTestConnection = () => {
    if (!cleanId) {
      setTestResult({
        status: 'invalid',
        title: 'ID ausente',
        message: 'Preencha o ID de Medição no formato G-XXXXXXXXXX antes de testar.',
      })
      return
    }

    if (!isIdValid) {
      setTestResult({
        status: 'invalid',
        title: 'Formato inválido',
        message: 'O ID deve começar com "G-" seguido de letras e números (exemplo: G-1234567890).',
      })
      return
    }

    if (!current.enabled) {
      setTestResult({
        status: 'waiting',
        title: 'ID válido, mas rastreamento desativado',
        message:
          'O formato do ID é válido, porém o interruptor do Google Analytics está desligado. Ative-o para disparar eventos.',
      })
      return
    }

    // Checa se o gtag ou dataLayer já estão no ar na página
    const win = typeof window !== 'undefined' ? (window as any) : {}
    const hasDataLayer = Boolean(win.dataLayer && Array.isArray(win.dataLayer))
    const scriptLoaded =
      typeof document !== 'undefined' && Boolean(document.getElementById('google-analytics-gtag'))

    if (scriptLoaded && hasDataLayer) {
      setTestResult({
        status: 'valid',
        title: 'Conexão ativa e tag carregada!',
        message: `Tag gtag.js injetada com o fluxo ${maskedId}. Eventos do portal estão sendo enviados ao Google Analytics.`,
      })
    } else {
      setTestResult({
        status: 'waiting',
        title: 'ID válido, aguardando primeira sessão',
        message:
          'ID salvo corretamente. O script gtag.js é injetado no carregamento da página. Navegue pelo portal para registrar os primeiros acessos em tempo real.',
      })
    }
  }

  const eventsList: Array<{
    key: keyof PortalAnalyticsEventsConfig
    label: string
    sublabel: string
    icon: React.ReactNode
    color: string
  }> = [
    {
      key: 'page_view',
      label: 'Visualização de Páginas (page_view)',
      sublabel: 'Rastreia transições entre feed, salas, fórum e central',
      icon: <Eye className="h-4 w-4" />,
      color: 'text-violet-600',
    },
    {
      key: 'career_interest',
      label: 'Interesse de Carreira & CTAs',
      sublabel: 'Cliques nos 16 filtros de profissões e buscas',
      icon: <Briefcase className="h-4 w-4" />,
      color: 'text-indigo-600',
    },
    {
      key: 'course_access',
      label: 'Acesso a Cursos & Aulas',
      sublabel: 'Visualização de catálogo e início de aula (course_view / lesson_start)',
      icon: <GraduationCap className="h-4 w-4" />,
      color: 'text-blue-600',
    },
    {
      key: 'lesson_complete',
      label: 'Aula Concluída',
      sublabel: 'Disparado ao finalizar módulos e aulas no LMS (lesson_complete)',
      icon: <Award className="h-4 w-4" />,
      color: 'text-emerald-600',
    },
    {
      key: 'quiz',
      label: 'Quiz & Simulados',
      sublabel: 'Início e conclusão de testes vocacionais e desafios (quiz_complete)',
      icon: <HelpCircle className="h-4 w-4" />,
      color: 'text-amber-600',
    },
    {
      key: 'share',
      label: 'Compartilhamentos',
      sublabel: 'Envio de links via WhatsApp, LinkedIn e cópia direta',
      icon: <Share2 className="h-4 w-4" />,
      color: 'text-pink-600',
    },
    {
      key: 'checkout_begin',
      label: 'Checkout Iniciado (begin_checkout)',
      sublabel: 'Abertura do carrinho e tela de pagamento do produto',
      icon: <ShoppingCart className="h-4 w-4" />,
      color: 'text-cyan-600',
    },
    {
      key: 'purchase',
      label: 'Compra Finalizada (purchase)',
      sublabel: 'Conversão em R$ com ID do pedido e método de pagamento',
      icon: <DollarSign className="h-4 w-4" />,
      color: 'text-emerald-700',
    },
  ]

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-violet-600 text-white shadow-sm">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-foreground">
                Google Analytics 4 (GA4)
              </h3>
              <Badge
                variant={isConfigured && current.enabled ? 'default' : 'outline'}
                className={`text-[10px] font-bold ${
                  isConfigured && current.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'text-muted-foreground'
                }`}
              >
                {isConfigured && current.enabled ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3 w-3" /> Ativo {maskedId && `(${maskedId})`}
                  </span>
                ) : (
                  'Inativo / Não configurado'
                )}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Métricas de tráfego, audiência em tempo real e eventos comportamentais da comunidade.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Label
            htmlFor="ga-enable-switch"
            className="text-xs font-bold text-muted-foreground cursor-pointer"
          >
            {current.enabled ? 'Ativado' : 'Desativado'}
          </Label>
          <Switch id="ga-enable-switch" checked={current.enabled} onCheckedChange={handleToggle} />
        </div>
      </div>

      {/* ID de Medição */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold text-foreground">
            ID de Medição do GA4 (Measurement ID)
          </Label>
          <a
            href="https://analytics.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
          >
            Abrir Google Analytics <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            value={current.ga_measurement_id || ''}
            onChange={(e) => handleIdChange(e.target.value)}
            placeholder="Ex: G-XXXXXXXXXX"
            className="font-mono text-xs uppercase rounded-xl flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleTestConnection}
            className="rounded-xl text-xs font-bold gap-1.5 h-10 sm:h-auto border-violet-200 dark:border-violet-900/50 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-violet-700 dark:text-violet-300"
          >
            <Activity className="h-3.5 w-3.5" />
            Testar conexão
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Formato: <strong className="font-mono">G-XXXXXXXXXX</strong>. Deixe em branco caso não
          utilize o Google Analytics (nenhum script externo é carregado).
        </p>

        {/* Resposta do Teste de Conexão */}
        {testResult && (
          <div
            className={`p-3 rounded-xl border text-xs space-y-1 ${
              testResult.status === 'valid'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
                : testResult.status === 'waiting'
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
            }`}
          >
            <div className="font-bold flex items-center gap-1.5">
              {testResult.status === 'valid' && (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              )}
              {testResult.status === 'waiting' && (
                <AlertCircle className="h-4 w-4 text-amber-600" />
              )}
              {testResult.status === 'invalid' && <AlertCircle className="h-4 w-4 text-rose-600" />}
              {testResult.title}
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">{testResult.message}</p>
          </div>
        )}
      </div>

      {/* Painel de Eventos Rastreados com Toggles */}
      <div className="space-y-3 pt-2 border-t border-border/60">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Eventos Rastreados pelo Portal
          </h4>
          <span className="text-[10px] text-muted-foreground">
            Ligue ou desligue categorias individuais
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {eventsList.map((item) => {
            const isEnabled = current.events?.[item.key] !== false
            return (
              <div
                key={item.key}
                className="flex items-center justify-between p-3 rounded-xl border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <div className={`p-1.5 rounded-lg bg-background border shadow-xs ${item.color}`}>
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-foreground truncate">{item.label}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{item.sublabel}</p>
                  </div>
                </div>
                <Switch
                  checked={isEnabled}
                  onCheckedChange={(checked) => handleEventToggle(item.key, checked)}
                />
              </div>
            )
          })}
        </div>
      </div>

      {/* Guia de onde pegar o ID */}
      <div className="rounded-xl border border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20 p-3.5 text-xs space-y-2">
        <div className="font-bold text-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-amber-600" />
          Onde encontrar seu ID de Medição no Google Analytics:
        </div>
        <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-[11px] pl-1 leading-relaxed">
          <li>
            Acesse o <strong className="font-mono">analytics.google.com</strong> e selecione sua
            propriedade GA4.
          </li>
          <li>
            No menu inferior esquerdo, clique em{' '}
            <strong>Administrador (ícone de engrenagem)</strong>.
          </li>
          <li>
            Na coluna de Propriedade, selecione <strong>Fluxos de dados &rarr; Web</strong>.
          </li>
          <li>
            Clique no fluxo correspondente ao domínio do portal (ex:{' '}
            <code className="font-mono">mudarcurso.com.br</code>).
          </li>
          <li>
            Copie o <strong>ID DE MEDIÇÃO</strong> (código iniciado por{' '}
            <code className="font-mono font-bold text-foreground">G-XXXXXXXXXX</code>) e cole no
            campo acima.
          </li>
        </ol>
      </div>
    </Card>
  )
}

export default GoogleAnalyticsSettingsCard
