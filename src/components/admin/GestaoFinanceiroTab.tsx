import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  DollarSign,
  Clock,
  Calendar,
  Percent,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Building2,
  KeyRound,
  FileText,
  CreditCard,
  QrCode,
  Receipt,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  User,
  ArrowUpRight,
  Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { listAllCoursePayments, type CoursePaymentRecord } from '@/services/coursePayments'
import { getAsaasStatus } from '@/services/community'
import type { AsaasStatusResponse } from '@/types/community'

const PAGE_SIZE = 15

export function GestaoFinanceiroTab() {
  const { toast } = useToast()

  // Dados principais
  const [payments, setPayments] = useState<CoursePaymentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [asaasStatus, setAsaasStatus] = useState<AsaasStatusResponse | null>(null)
  const [loadingAsaas, setLoadingAsaas] = useState(false)

  // Filtros
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'confirmed' | 'pending' | 'expired' | 'refunded' | 'cancelled'
  >('all')
  const [methodFilter, setMethodFilter] = useState<'all' | 'pix' | 'cartao' | 'boleto'>('all')
  const [currentPage, setCurrentPage] = useState(1)

  // Carregar pagamentos reais
  const loadPayments = useCallback(async () => {
    try {
      setLoading(true)
      const data = await listAllCoursePayments()
      setPayments(data)
    } catch (err) {
      console.error('[GestaoFinanceiroTab] Erro ao carregar pagamentos:', err)
      toast({
        title: 'Erro ao carregar pagamentos',
        description: 'Não foi possível buscar as cobranças no banco de dados.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  // Carregar status Asaas
  const loadAsaas = useCallback(async () => {
    try {
      setLoadingAsaas(true)
      const status = await getAsaasStatus()
      setAsaasStatus(status)
    } catch (err) {
      console.warn('[GestaoFinanceiroTab] Conexão Asaas em espera ou não configurada:', err)
      setAsaasStatus({
        configured: false,
        connected: false,
        environment: 'production',
        masked_key: null,
        api_base: 'https://api.asaas.com/v3',
        error: 'Chave de API do Asaas não configurada no painel.',
      })
    } finally {
      setLoadingAsaas(false)
    }
  }, [])

  useEffect(() => {
    void loadPayments()
    void loadAsaas()
  }, [loadPayments, loadAsaas])

  // Recarregar tudo
  const handleRefresh = async () => {
    await Promise.all([loadPayments(), loadAsaas()])
    toast({
      title: 'Dados atualizados!',
      description: 'Métricas e cobranças sincronizadas com sucesso.',
    })
  }

  // 1. CÁLCULO DOS 4 KPIS
  const kpis = useMemo(() => {
    const totalCobrancas = payments.length

    // Receita Confirmada
    const confirmedPayments = payments.filter((p) => p.status === 'confirmed')
    const receitaConfirmada = confirmedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    // Pagamentos Pendentes
    const pendingPayments = payments.filter((p) => p.status === 'pending')
    const totalPendentesQtd = pendingPayments.length
    const valorPendentes = pendingPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    // Receita últimos 30 dias (confirmed)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const recentConfirmed = confirmedPayments.filter((p) => {
      const dateToCheck = p.paid_at ? new Date(p.paid_at) : new Date(p.created)
      return dateToCheck >= thirtyDaysAgo
    })
    const receita30Dias = recentConfirmed.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)

    // Taxa de conversão
    const taxaConversao =
      totalCobrancas > 0 ? Math.round((confirmedPayments.length / totalCobrancas) * 100) : 0

    return {
      receitaConfirmada,
      totalConfirmadosQtd: confirmedPayments.length,
      totalPendentesQtd,
      valorPendentes,
      receita30Dias,
      receita30DiasQtd: recentConfirmed.length,
      taxaConversao,
      totalCobrancas,
    }
  }, [payments])

  // Formatação em Real pt-BR
  const formatBrl = (val: number) => {
    return val.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }

  // Formatação de data
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  // Filtragem da tabela
  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      // Filtro status
      if (statusFilter !== 'all' && p.status !== statusFilter) {
        return false
      }

      // Filtro método
      if (methodFilter !== 'all' && p.method !== methodFilter) {
        return false
      }

      // Busca por aluno / email / curso / id
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase().trim()
        const studentName = (p.expand?.user?.name || '').toLowerCase()
        const studentEmail = (p.expand?.user?.email || '').toLowerCase()
        const courseTitle = (p.expand?.course?.title || '').toLowerCase()
        const asaasId = (p.asaas_payment_id || '').toLowerCase()
        const id = p.id.toLowerCase()

        return (
          studentName.includes(term) ||
          studentEmail.includes(term) ||
          courseTitle.includes(term) ||
          asaasId.includes(term) ||
          id.includes(term)
        )
      }

      return true
    })
  }, [payments, statusFilter, methodFilter, searchTerm])

  // Paginação
  const totalPages = Math.ceil(filteredPayments.length / PAGE_SIZE) || 1
  const paginatedPayments = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredPayments.slice(start, start + PAGE_SIZE)
  }, [filteredPayments, currentPage])

  // Resetar página quando filtros mudam
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, statusFilter, methodFilter])

  // Renderizadores de Badges
  const renderStatusBadge = (status: CoursePaymentRecord['status']) => {
    switch (status) {
      case 'confirmed':
        return (
          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-bold text-[11px] gap-1 px-2 py-0.5">
            <CheckCircle2 className="h-3 w-3" />
            Confirmado
          </Badge>
        )
      case 'pending':
        return (
          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 font-bold text-[11px] gap-1 px-2 py-0.5">
            <Clock className="h-3 w-3" />
            Pendente
          </Badge>
        )
      case 'expired':
        return (
          <Badge className="bg-muted text-muted-foreground border border-border font-bold text-[11px] gap-1 px-2 py-0.5">
            <XCircle className="h-3 w-3" />
            Expirado
          </Badge>
        )
      case 'refunded':
        return (
          <Badge className="bg-red-500/15 text-red-700 dark:text-red-400 border border-red-500/30 font-bold text-[11px] gap-1 px-2 py-0.5">
            <RotateCcw className="h-3 w-3" />
            Reembolsado
          </Badge>
        )
      case 'cancelled':
        return (
          <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 font-bold text-[11px] gap-1 px-2 py-0.5">
            <XCircle className="h-3 w-3" />
            Cancelado
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-[11px]">
            {status}
          </Badge>
        )
    }
  }

  const renderMethodBadge = (method: CoursePaymentRecord['method']) => {
    switch (method) {
      case 'pix':
        return (
          <Badge
            variant="outline"
            className="border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30 font-extrabold text-[11px] gap-1"
          >
            <QrCode className="h-3 w-3" />
            PIX
          </Badge>
        )
      case 'cartao':
        return (
          <Badge
            variant="outline"
            className="border-violet-300 dark:border-violet-800 text-violet-700 dark:text-violet-300 bg-violet-50/50 dark:bg-violet-950/30 font-extrabold text-[11px] gap-1"
          >
            <CreditCard className="h-3 w-3" />
            Cartão
          </Badge>
        )
      case 'boleto':
        return (
          <Badge
            variant="outline"
            className="border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-950/30 font-extrabold text-[11px] gap-1"
          >
            <Receipt className="h-3 w-3" />
            Boleto
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="text-[11px]">
            {method}
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* ============================================================== */}
      {/* TOPO COM TÍTULO E AÇÃO DE ATUALIZAÇÃO                           */}
      {/* ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card/80 backdrop-blur-sm shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-fuchsia-600 text-white font-black text-base shadow-sm">
              <DollarSign className="h-5 w-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
              Área Financeira & Pagamentos
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Acompanhamento consolidado de vendas dos cursos, receitas confirmadas, cobranças Asaas e
            comprovantes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || loadingAsaas}
            className="rounded-2xl font-bold border-violet-200 dark:border-violet-800 hover:bg-violet-50 dark:hover:bg-violet-950/50 text-xs h-9 gap-1.5"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', (loading || loadingAsaas) && 'animate-spin')} />
            Sincronizar
          </Button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 1. 4 KPIS GRANDES NO PADRÃO DOS DASHBOARDS DO PORTAL           */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Receita Confirmada */}
        <Card className="rounded-3xl border border-emerald-200/80 dark:border-emerald-900/50 bg-gradient-to-br from-white via-emerald-50/20 to-emerald-100/30 dark:from-card dark:via-card dark:to-emerald-950/20 shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Receita Confirmada
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300 shadow-xs">
                <DollarSign className="h-5 w-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                {formatBrl(kpis.receitaConfirmada)}
              </div>
              <p className="text-[11px] font-bold text-muted-foreground mt-1 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-500 inline" />
                {kpis.totalConfirmadosQtd}{' '}
                {kpis.totalConfirmadosQtd === 1 ? 'pagamento liquidado' : 'pagamentos liquidados'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* KPI 2: Pagamentos Pendentes */}
        <Card className="rounded-3xl border border-amber-200/80 dark:border-amber-900/50 bg-gradient-to-br from-white via-amber-50/20 to-amber-100/30 dark:from-card dark:via-card dark:to-amber-950/20 shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Pagamentos Pendentes
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-300 shadow-xs">
                <Clock className="h-5 w-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
                {kpis.totalPendentesQtd}
                <span className="text-sm font-semibold text-muted-foreground ml-2">
                  ({formatBrl(kpis.valorPendentes)})
                </span>
              </div>
              <p className="text-[11px] font-bold text-muted-foreground mt-1">
                Aguardando PIX, boleto ou compensação
              </p>
            </div>
          </CardContent>
        </Card>

        {/* KPI 3: Receita últimos 30 dias */}
        <Card className="rounded-3xl border border-violet-200/80 dark:border-violet-900/50 bg-gradient-to-br from-white via-violet-50/20 to-violet-100/30 dark:from-card dark:via-card dark:to-violet-950/20 shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Receita (Últimos 30 Dias)
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-900/60 text-violet-600 dark:text-violet-300 shadow-xs">
                <Calendar className="h-5 w-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-violet-600 dark:text-violet-400 tracking-tight">
                {formatBrl(kpis.receita30Dias)}
              </div>
              <p className="text-[11px] font-bold text-muted-foreground mt-1">
                {kpis.receita30DiasQtd}{' '}
                {kpis.receita30DiasQtd === 1
                  ? 'venda no período recente'
                  : 'vendas no período recente'}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Taxa de Conversão */}
        <Card className="rounded-3xl border border-pink-200/80 dark:border-pink-900/50 bg-gradient-to-br from-white via-pink-50/20 to-pink-100/30 dark:from-card dark:via-card dark:to-pink-950/20 shadow-xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-wider text-muted-foreground">
                Taxa de Conversão
              </span>
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-pink-100 dark:bg-pink-900/60 text-pink-600 dark:text-pink-300 shadow-xs">
                <Percent className="h-5 w-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-pink-600 dark:text-pink-400 tracking-tight">
                {kpis.taxaConversao}%
              </div>
              <p className="text-[11px] font-bold text-muted-foreground mt-1">
                {kpis.totalConfirmadosQtd} de {kpis.totalCobrancas} cobranças geradas
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ============================================================== */}
      {/* 2. CARD "MINHACONTA" (ASAAS) — ESTADO DA INTEGRAÇÃO            */}
      {/* ============================================================== */}
      <Card className="rounded-3xl border border-violet-200/80 dark:border-violet-900/50 bg-gradient-to-br from-white via-white to-violet-50/30 dark:from-card dark:to-card/80 shadow-xs overflow-hidden">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-violet-100 dark:border-violet-900/50">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-600 text-white shadow-md">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base sm:text-lg font-black text-foreground">
                    MinhaConta — Gateway de Recebimento Asaas
                  </h3>
                  {loadingAsaas ? (
                    <Badge variant="outline" className="text-[10px] animate-pulse">
                      Verificando...
                    </Badge>
                  ) : asaasStatus?.connected ? (
                    <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-black text-[10px] gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      Conta Conectada
                    </Badge>
                  ) : (
                    <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 font-black text-[10px] gap-1">
                      <Clock className="h-3 w-3" />
                      Aguardando Configuração
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Conta oficial utilizada para emissão de PIX dinâmico com QR Code, cartão de
                  crédito transparente e boletos bancários com liquidação automática.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={loadAsaas}
              disabled={loadingAsaas}
              className="rounded-2xl text-xs font-bold border-violet-200 dark:border-violet-800 gap-1.5 h-9 shrink-0"
            >
              <RefreshCw className={cn('h-3.5 w-3.5', loadingAsaas && 'animate-spin')} />
              Testar Conexão
            </Button>
          </div>

          {/* Grid de detalhes da conta Asaas */}
          <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* Ambiente */}
            <div className="p-3.5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Ambiente de Execução
              </span>
              <div className="flex items-center gap-1.5 font-black text-foreground">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    asaasStatus?.environment === 'production' ? 'bg-emerald-500' : 'bg-amber-500',
                  )}
                />
                <span className="capitalize">
                  {asaasStatus?.environment === 'production'
                    ? 'Produção (Oficial)'
                    : asaasStatus?.environment || 'Produção'}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground block truncate">
                api.asaas.com/v3
              </span>
            </div>

            {/* Chave de API */}
            <div className="p-3.5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Chave da API (Segredo)
              </span>
              <div className="flex items-center gap-1.5 font-mono font-bold text-foreground">
                <KeyRound className="h-3.5 w-3.5 text-violet-500" />
                <span className="truncate">{asaasStatus?.masked_key || 'ASAAS_API_KEY'}</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">
                {asaasStatus?.masked_key
                  ? 'Chave mascarada no servidor'
                  : 'Aguardando preenchimento no painel'}
              </span>
            </div>

            {/* Titular */}
            <div className="p-3.5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Titular da Conta Asaas
              </span>
              <strong className="block font-black text-foreground truncate">
                {asaasStatus?.account_name ||
                  (asaasStatus?.connected ? 'Conta Homologada' : 'Portal Comunidade Mudar Curso')}
              </strong>
              <span className="text-[10px] text-muted-foreground block truncate">
                {asaasStatus?.account_document || 'CNPJ / CPF do Produtor'}
              </span>
            </div>

            {/* Webhook */}
            <div className="p-3.5 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                Webhook de Confirmação
              </span>
              <div className="flex items-center gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>/backend/v1/asaas/webhook</span>
              </div>
              <span className="text-[10px] text-muted-foreground block">
                Liberação instantânea de matrícula
              </span>
            </div>
          </div>

          {/* Banner explicativo / informativo elegante quando desconectado */}
          {!asaasStatus?.connected && (
            <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-amber-50/80 to-violet-50/80 dark:from-amber-950/20 dark:to-violet-950/20 border border-amber-200/80 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-extrabold text-foreground">
                    Integração Asaas em prontidão operacional
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    Os fluxos de checkout, geração de PIX e webhooks já estão implementados no
                    código. Para ativar o envio real à sua conta Asaas em produção, basta cadastrar
                    o segredo <code>ASAAS_API_KEY</code> no painel de configurações.
                  </p>
                </div>
              </div>
              <a
                href="https://www.asaas.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 text-xs font-black text-violet-700 dark:text-violet-300 hover:underline shrink-0"
              >
                Painel Asaas <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ============================================================== */}
      {/* 3. TABELA DE COBRANÇAS / PAGAMENTOS DOS CURSOS                 */}
      {/* ============================================================== */}
      <Card className="rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card shadow-xs">
        <CardContent className="p-6 space-y-5">
          {/* Cabeçalho da tabela + filtros */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="text-base sm:text-lg font-black text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-violet-600" />
                Cobranças e Transações de Cursos
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {filteredPayments.length}{' '}
                {filteredPayments.length === 1 ? 'registro encontrado' : 'registros encontrados'} na
                base oficial de pagamentos.
              </p>
            </div>

            {/* Barra de Filtros e Busca */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Busca */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar aluno, curso ou ID..."
                  className="pl-9 h-9 text-xs rounded-2xl bg-background"
                />
              </div>

              {/* Filtro Status */}
              <Select value={statusFilter} onValueChange={(val: any) => setStatusFilter(val)}>
                <SelectTrigger className="h-9 text-xs rounded-2xl w-[130px] font-bold">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="all">Todos Status</SelectItem>
                  <SelectItem value="confirmed">Confirmados</SelectItem>
                  <SelectItem value="pending">Pendentes</SelectItem>
                  <SelectItem value="expired">Expirados</SelectItem>
                  <SelectItem value="refunded">Reembolsados</SelectItem>
                  <SelectItem value="cancelled">Cancelados</SelectItem>
                </SelectContent>
              </Select>

              {/* Filtro Método */}
              <Select value={methodFilter} onValueChange={(val: any) => setMethodFilter(val)}>
                <SelectTrigger className="h-9 text-xs rounded-2xl w-[130px] font-bold">
                  <SelectValue placeholder="Método" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl">
                  <SelectItem value="all">Todos Métodos</SelectItem>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="cartao">Cartão</SelectItem>
                  <SelectItem value="boleto">Boleto</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tabela de Dados */}
          <div className="overflow-x-auto rounded-2xl border border-violet-100 dark:border-violet-900/40">
            {loading ? (
              <div className="p-12 text-center space-y-3">
                <RefreshCw className="h-8 w-8 text-violet-600 animate-spin mx-auto" />
                <p className="text-xs font-bold text-muted-foreground">
                  Carregando pagamentos reais...
                </p>
              </div>
            ) : filteredPayments.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-violet-50 dark:bg-violet-950/40 text-violet-500 flex items-center justify-center mx-auto">
                  <Receipt className="h-6 w-6" />
                </div>
                <h4 className="text-sm font-black text-foreground">Nenhum pagamento encontrado</h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  {searchTerm || statusFilter !== 'all' || methodFilter !== 'all'
                    ? 'Nenhuma cobrança corresponde aos filtros aplicados. Tente limpar os termos de busca.'
                    : 'Ainda não há registros na coleção de pagamentos de cursos (course_payments). As cobranças geradas pelo checkout dos cursos aparecerão aqui.'}
                </p>
                {(searchTerm || statusFilter !== 'all' || methodFilter !== 'all') && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchTerm('')
                      setStatusFilter('all')
                      setMethodFilter('all')
                    }}
                    className="rounded-2xl text-xs font-bold"
                  >
                    Limpar Filtros
                  </Button>
                )}
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 px-4">Aluno</th>
                    <th className="py-3 px-4">Curso</th>
                    <th className="py-3 px-4">Valor</th>
                    <th className="py-3 px-4">Método</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Data / Horário</th>
                    <th className="py-3 px-4 text-right">Comprovante</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedPayments.map((p) => {
                    const student = p.expand?.user
                    const course = p.expand?.course
                    const receiptUrl = p.invoice_url || p.bank_slip_url

                    return (
                      <tr
                        key={p.id}
                        className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-colors"
                      >
                        {/* Aluno */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center font-black text-xs shrink-0">
                              {student?.avatar ? (
                                <img
                                  src={student.avatar}
                                  alt={student.name || 'Aluno'}
                                  className="h-full w-full rounded-full object-cover"
                                />
                              ) : (
                                <User className="h-4 w-4" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <span className="font-extrabold text-foreground block truncate max-w-[180px]">
                                {student?.name || 'Aluno Cadastrado'}
                              </span>
                              <span className="text-[10px] text-muted-foreground block truncate max-w-[180px]">
                                {student?.email || p.user}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Curso */}
                        <td className="py-3 px-4">
                          <span
                            className="font-bold text-foreground block truncate max-w-[200px]"
                            title={course?.title}
                          >
                            {course?.title || 'Curso Mudar'}
                          </span>
                          {p.asaas_payment_id && (
                            <span className="text-[10px] font-mono text-muted-foreground block truncate max-w-[150px]">
                              Asaas: {p.asaas_payment_id}
                            </span>
                          )}
                        </td>

                        {/* Valor */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-black text-foreground">
                            {formatBrl(Number(p.amount) || 497)}
                          </span>
                        </td>

                        {/* Método */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {renderMethodBadge(p.method)}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          {renderStatusBadge(p.status)}
                        </td>

                        {/* Data */}
                        <td className="py-3 px-4 whitespace-nowrap text-muted-foreground">
                          <span className="block font-semibold">
                            {formatDate(p.paid_at || p.created)}
                          </span>
                          <span className="text-[10px] text-muted-foreground block">
                            {p.paid_at ? 'Pago' : 'Gerado'}
                          </span>
                        </td>

                        {/* Comprovante */}
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          {receiptUrl ? (
                            <a
                              href={receiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-black bg-violet-100 text-violet-800 hover:bg-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:hover:bg-violet-900 transition"
                            >
                              Comprovante <ArrowUpRight className="h-3 w-3" />
                            </a>
                          ) : p.pix_qrcode_payload ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                              PIX gerado
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground italic">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Paginação */}
          {filteredPayments.length > PAGE_SIZE && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground">
                Página <strong>{currentPage}</strong> de <strong>{totalPages}</strong>
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="rounded-xl h-8 px-2.5 text-xs font-bold gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="rounded-xl h-8 px-2.5 text-xs font-bold gap-1"
                >
                  Próxima <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default GestaoFinanceiroTab
