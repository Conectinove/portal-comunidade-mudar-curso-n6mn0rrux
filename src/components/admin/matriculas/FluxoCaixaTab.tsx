import React, { useState, useEffect, useMemo } from 'react'
import {
  Briefcase,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Plus,
  Filter,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
} from 'lucide-react'
import { Surface, LoadingState, EmptyState } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import {
  listCashFlowRecords,
  createCashFlowRecord,
  deleteCashFlowRecord,
} from '@/services/community'
import type {
  CashFlowRecord,
  CashFlowType,
  CashFlowCategory,
  CashFlowPaymentMethod,
} from '@/types/community'

const CATEGORY_LABELS: Record<CashFlowCategory, string> = {
  matricula: 'Matrícula Presencial/Online',
  mensalidade: 'Mensalidade / Parcela',
  material: 'Material Didático & Apostilas',
  servicos: 'Serviços & Mentorias',
  salarios_professores: 'Instrutores & Professores',
  infraestrutura_polo: 'Infraestrutura & Polo Presencial',
  marketing_trafego: 'Marketing & Tráfego Pago',
  tecnologia_software: 'Tecnologia & Softwares',
  impostos_taxas: 'Impostos & Taxas Bancárias',
  outros: 'Outros Lançamentos',
}

const PAYMENT_LABELS: Record<CashFlowPaymentMethod, string> = {
  PIX: 'PIX Instantâneo',
  CARTAO: 'Cartão de Crédito',
  BOLETO: 'Boleto Bancário',
  DINHEIRO: 'Dinheiro (Em Mãos)',
  TRANSFERENCIA: 'Transferência / TED',
  OUTRO: 'Outro Método',
}

export function FluxoCaixaTab() {
  const [loading, setLoading] = useState(true)
  const [records, setRecords] = useState<CashFlowRecord[]>([])

  // Filtros
  const [typeFilter, setTypeFilter] = useState<'todos' | 'entrada' | 'saida'>('todos')
  const [categoryFilter, setCategoryFilter] = useState<string>('todas')
  const [methodFilter, setMethodFilter] = useState<string>('todas')
  const [searchTerm, setSearchTerm] = useState('')
  const [periodPreset, setPeriodPreset] = useState<'mes_atual' | '30d' | '90d' | 'todos'>(
    'mes_atual',
  )

  // Modal Novo Lançamento
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [newType, setNewType] = useState<CashFlowType>('saida')
  const [newCategory, setNewCategory] = useState<CashFlowCategory>('infraestrutura_polo')
  const [newDescription, setNewDescription] = useState('')
  const [newAmount, setNewAmount] = useState<string>('')
  const [newEntryDate, setNewEntryDate] = useState<string>(() => {
    return new Date().toISOString().slice(0, 10)
  })
  const [newPaymentMethod, setNewPaymentMethod] = useState<CashFlowPaymentMethod>('PIX')
  const [newNotes, setNewNotes] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      const list = await listCashFlowRecords()
      setRecords(list)
    } catch {
      toast.error('Erro ao carregar lançamentos do fluxo de caixa.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()

    // Realtime do cash_flow
    let unsubCleanup: (() => Promise<void>) | null = null
    let active = true

    pb.collection('cash_flow')
      .subscribe('*', (e) => {
        if (!active) return
        const item = e.record as unknown as CashFlowRecord
        if (e.action === 'create') {
          setRecords((prev) => [item, ...prev.filter((r) => r.id !== item.id)])
        } else if (e.action === 'update') {
          setRecords((prev) => prev.map((r) => (r.id === item.id ? { ...r, ...item } : r)))
        } else if (e.action === 'delete') {
          setRecords((prev) => prev.filter((r) => r.id !== item.id))
        }
      })
      .then((cleanup) => {
        if (!active) {
          if (typeof cleanup === 'function') cleanup().catch(() => {})
        } else {
          unsubCleanup = typeof cleanup === 'function' ? cleanup : null
        }
      })
      .catch((err) => {
        console.warn('[FluxoCaixaTab] Realtime indisponível:', err)
      })

    return () => {
      active = false
      if (unsubCleanup) {
        unsubCleanup().catch(() => {})
      }
    }
  }, [])

  // Filtragem dos registros
  const filteredRecords = useMemo(() => {
    const now = new Date()
    return records.filter((r) => {
      // Tipo
      if (typeFilter !== 'todos' && r.type !== typeFilter) return false
      // Categoria
      if (categoryFilter !== 'todas' && r.category !== categoryFilter) return false
      // Pagamento
      if (methodFilter !== 'todas' && r.payment_method !== methodFilter) return false
      // Texto de busca
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase()
        const desc = (r.description || '').toLowerCase()
        const cat = (r.category || '').toLowerCase()
        const method = (r.payment_method || '').toLowerCase()
        if (!desc.includes(q) && !cat.includes(q) && !method.includes(q)) return false
      }
      // Período
      if (periodPreset === 'mes_atual') {
        const rDate = new Date(r.entry_date)
        if (rDate.getMonth() !== now.getMonth() || rDate.getFullYear() !== now.getFullYear()) {
          return false
        }
      } else if (periodPreset === '30d') {
        const diffDays = (now.getTime() - new Date(r.entry_date).getTime()) / (1000 * 3600 * 24)
        if (diffDays > 30 || diffDays < -1) return false
      } else if (periodPreset === '90d') {
        const diffDays = (now.getTime() - new Date(r.entry_date).getTime()) / (1000 * 3600 * 24)
        if (diffDays > 90 || diffDays < -1) return false
      }
      return true
    })
  }, [records, typeFilter, categoryFilter, methodFilter, searchTerm, periodPreset])

  // Métricas Consolidadas do Período Filtrado
  const metrics = useMemo(() => {
    let entradas = 0
    let saidas = 0
    let previstas = 0

    for (const r of filteredRecords) {
      const val = Number(r.amount) || 0
      if (r.status === 'cancelado') continue

      if (r.type === 'entrada') {
        if (r.status === 'previsto') {
          previstas += val
        } else {
          entradas += val
        }
      } else if (r.type === 'saida') {
        saidas += val
      }
    }

    const saldo = entradas - saidas
    return {
      entradas,
      saidas,
      saldo,
      previstas,
      totalLancamentos: filteredRecords.length,
    }
  }, [filteredRecords])

  // Criar Novo Lançamento
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsedAmount = parseFloat(newAmount.replace(',', '.'))
    if (!newDescription.trim()) {
      toast.error('Informe a descrição do lançamento.')
      return
    }
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Informe um valor numérico válido maior que zero.')
      return
    }

    setSubmitting(true)
    try {
      await createCashFlowRecord({
        type: newType,
        category: newCategory,
        description: newDescription.trim(),
        amount: parsedAmount,
        entry_date: new Date(newEntryDate + 'T12:00:00.000Z').toISOString(),
        payment_method: newPaymentMethod,
        status: 'realizado',
        notes: newNotes.trim() || undefined,
      })

      toast.success(
        `${newType === 'entrada' ? 'Receita' : 'Despesa'} de R$ ${parsedAmount.toFixed(2)} cadastrada com sucesso!`,
      )
      setIsModalOpen(false)
      // Limpar formulário
      setNewDescription('')
      setNewAmount('')
      setNewNotes('')
      void loadData()
    } catch {
      toast.error('Erro ao registrar lançamento no fluxo de caixa.')
    } finally {
      setSubmitting(false)
    }
  }

  // Excluir Lançamento
  const handleDelete = async (id: string, desc: string) => {
    if (!window.confirm(`Deseja realmente remover o lançamento "${desc}"?`)) return
    try {
      await deleteCashFlowRecord(id)
      setRecords((prev) => prev.filter((r) => r.id !== id))
      toast.success('Lançamento removido do fluxo de caixa.')
    } catch {
      toast.error('Erro ao excluir lançamento.')
    }
  }

  // Exportar Relatório CSV
  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      toast.error('Nenhum lançamento no período filtrado para exportar.')
      return
    }

    const headers = [
      'Data',
      'Tipo',
      'Categoria',
      'Descricao',
      'Valor (R$)',
      'Forma Pagamento',
      'Status',
      'Observacoes',
    ]

    const rows = filteredRecords.map((r) => [
      new Date(r.entry_date).toLocaleDateString('pt-BR'),
      r.type.toUpperCase(),
      CATEGORY_LABELS[r.category] || r.category,
      `"${(r.description || '').replace(/"/g, '""')}"`,
      r.amount.toFixed(2),
      r.payment_method || '',
      r.status || 'realizado',
      `"${(r.notes || '').replace(/"/g, '""')}"`,
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `fluxo_de_caixa_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório CSV de fluxo de caixa exportado!')
  }

  return (
    <div className="space-y-6">
      {/* Top Banner com Gradiente e Estatísticas */}
      <div className="rounded-3xl border border-violet-100/80 bg-white/70 p-6 shadow-xs backdrop-blur-md dark:border-violet-900/40 dark:bg-card/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-md">
              <Briefcase className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight text-foreground">
                  Fluxo de Caixa & Gestão Financeira
                </h2>
                <Badge className="bg-emerald-600 text-white font-extrabold text-[10px]">
                  Realtime
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-medium mt-0.5">
                Controle integral de receitas escolares, despesas operacionais do polo e baixas
                automáticas Asaas.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="rounded-xl text-xs font-bold gap-1.5 h-10 border-violet-200 dark:border-violet-800"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </Button>

            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-button rounded-xl text-xs font-black gap-1.5 h-10 shadow-sm">
                  <Plus className="h-4 w-4" />
                  Novo Lançamento
                </Button>
              </DialogTrigger>

              <DialogContent className="rounded-[28px] max-w-lg border-violet-100 dark:border-violet-900">
                <DialogHeader>
                  <DialogTitle className="text-lg font-black flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-violet-600" />
                    Novo Lançamento Financeiro
                  </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleCreate} className="space-y-4 pt-2 text-xs">
                  {/* Tipo de Operação */}
                  <div>
                    <label className="text-[11px] font-black uppercase text-muted-foreground block mb-1.5">
                      Tipo de Operação
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setNewType('entrada')
                          setNewCategory('matricula')
                        }}
                        className={cn(
                          'flex items-center justify-center gap-2 py-2.5 rounded-2xl border font-black transition-all',
                          newType === 'entrada'
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                            : 'border-border text-muted-foreground hover:bg-muted/30',
                        )}
                      >
                        <ArrowUpRight className="h-4 w-4 text-emerald-600" />
                        Receita (Entrada)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setNewType('saida')
                          setNewCategory('infraestrutura_polo')
                        }}
                        className={cn(
                          'flex items-center justify-center gap-2 py-2.5 rounded-2xl border font-black transition-all',
                          newType === 'saida'
                            ? 'border-rose-500 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 ring-2 ring-rose-500/20'
                            : 'border-border text-muted-foreground hover:bg-muted/30',
                        )}
                      >
                        <ArrowDownRight className="h-4 w-4 text-rose-600" />
                        Despesa (Saída)
                      </button>
                    </div>
                  </div>

                  {/* Descrição */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-foreground">
                      Descrição / Identificador <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder={
                        newType === 'entrada'
                          ? 'Ex: Matrícula Turma Noite - Aluno João'
                          : 'Ex: Conta de energia polo central ou compra de papel sulfite'
                      }
                      className="rounded-2xl text-xs h-10 font-bold"
                    />
                  </div>

                  {/* Valor e Data */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-foreground">
                        Valor (R$) <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={newAmount}
                        onChange={(e) => setNewAmount(e.target.value)}
                        placeholder="0,00"
                        className="rounded-2xl text-xs h-10 font-black text-foreground"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-foreground">
                        Data de Lançamento <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="date"
                        value={newEntryDate}
                        onChange={(e) => setNewEntryDate(e.target.value)}
                        className="rounded-2xl text-xs h-10 font-bold"
                      />
                    </div>
                  </div>

                  {/* Categoria e Forma de Pagamento */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-foreground">Categoria</label>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as CashFlowCategory)}
                        className="w-full rounded-2xl border border-input bg-background px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-foreground">
                        Forma de Pagamento
                      </label>
                      <select
                        value={newPaymentMethod}
                        onChange={(e) =>
                          setNewPaymentMethod(e.target.value as CashFlowPaymentMethod)
                        }
                        className="w-full rounded-2xl border border-input bg-background px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        {Object.entries(PAYMENT_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Observações */}
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-foreground">
                      Observações / Comprovante
                    </label>
                    <Input
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      placeholder="Nota fiscal, número de recibo ou detalhe do centro de custo..."
                      className="rounded-2xl text-xs h-10"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-3 border-t">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsModalOpen(false)}
                      className="rounded-xl text-xs font-bold"
                    >
                      Cancelar
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="gradient-button rounded-xl text-xs font-black px-6"
                    >
                      {submitting ? 'Salvando...' : 'Confirmar Lançamento'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      {/* Cards de Resumo do Período */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Entradas */}
        <Surface className="p-5 flex items-center justify-between border-emerald-100 bg-white/80 dark:border-emerald-950/40 dark:bg-card/80">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
              <ArrowUpRight className="h-3.5 w-3.5" /> Total Entradas
            </span>
            <strong className="text-2xl font-black text-emerald-600 dark:text-emerald-400 block">
              R$ {metrics.entradas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </strong>
            <span className="text-[10px] text-muted-foreground font-semibold">
              Receitas liquidadas e matrículas
            </span>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center">
            <TrendingUp className="h-5 w-5" />
          </div>
        </Surface>

        {/* Saídas */}
        <Surface className="p-5 flex items-center justify-between border-rose-100 bg-white/80 dark:border-rose-950/40 dark:bg-card/80">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-400 flex items-center gap-1">
              <ArrowDownRight className="h-3.5 w-3.5" /> Total Saídas
            </span>
            <strong className="text-2xl font-black text-rose-600 dark:text-rose-400 block">
              R$ {metrics.saidas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </strong>
            <span className="text-[10px] text-muted-foreground font-semibold">
              Custos operacionais e despesas
            </span>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 flex items-center justify-center">
            <TrendingDown className="h-5 w-5" />
          </div>
        </Surface>

        {/* Saldo Líquido */}
        <Surface className="p-5 flex items-center justify-between border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1">
              <DollarSign className="h-3.5 w-3.5" /> Saldo Acumulado
            </span>
            <strong
              className={cn(
                'text-2xl font-black block',
                metrics.saldo >= 0 ? 'text-violet-700 dark:text-violet-300' : 'text-rose-600',
              )}
            >
              R$ {metrics.saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </strong>
            <span className="text-[10px] text-muted-foreground font-semibold">
              Resultado operacional do período
            </span>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center">
            <DollarSign className="h-5 w-5" />
          </div>
        </Surface>

        {/* Lançamentos Totais */}
        <Surface className="p-5 flex items-center justify-between border-purple-100 bg-white/80 dark:border-purple-950/40 dark:bg-card/80">
          <div className="space-y-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-purple-700 dark:text-purple-300 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Movimentações
            </span>
            <strong className="text-2xl font-black text-foreground block">
              {metrics.totalLancamentos} registros
            </strong>
            <span className="text-[10px] text-muted-foreground font-semibold">
              No filtro selecionado
            </span>
          </div>
          <div className="h-11 w-11 rounded-2xl bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 flex items-center justify-center">
            <Briefcase className="h-5 w-5" />
          </div>
        </Surface>
      </div>

      {/* Barra de Filtros Avançados */}
      <Surface className="p-5 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          {/* Busca por texto */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por descrição, categoria ou forma de pagamento..."
              className="rounded-2xl pl-9 text-xs h-10"
            />
          </div>

          {/* Preset Período */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {[
              { id: 'mes_atual', label: 'Mês Atual' },
              { id: '30d', label: 'Últimos 30 dias' },
              { id: '90d', label: 'Últimos 90 dias' },
              { id: 'todos', label: 'Todo Período' },
            ].map((p) => (
              <Button
                key={p.id}
                type="button"
                size="sm"
                variant={periodPreset === p.id ? 'default' : 'outline'}
                onClick={() => setPeriodPreset(p.id as any)}
                className={cn(
                  'rounded-xl text-xs font-bold whitespace-nowrap h-9',
                  periodPreset === p.id
                    ? 'gradient-button text-white border-transparent'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {p.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Dropdowns Categoria / Forma / Tipo */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t">
          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">
              Tipo de Movimento
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full rounded-2xl border border-input bg-background px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-violet-500"
            >
              <option value="todos">Todos os Tipos (Entradas e Saídas)</option>
              <option value="entrada">Apenas Receitas (Entradas)</option>
              <option value="saida">Apenas Despesas (Saídas)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">
              Categoria
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-2xl border border-input bg-background px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-violet-500"
            >
              <option value="todas">Todas as Categorias</option>
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black uppercase text-muted-foreground block mb-1">
              Forma de Pagamento
            </label>
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="w-full rounded-2xl border border-input bg-background px-3 py-2 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-violet-500"
            >
              <option value="todas">Todas as Formas</option>
              {Object.entries(PAYMENT_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Surface>

      {/* Tabela de Lançamentos */}
      <Surface className="p-0 overflow-hidden border border-violet-100 dark:border-violet-900/40">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="py-16">
              <LoadingState />
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="Nenhum lançamento encontrado"
                description="Não há movimentações financeiras para os filtros selecionados. Crie um novo lançamento ou ajuste o período."
              />
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-muted/30 text-[11px] uppercase tracking-wider text-muted-foreground font-black">
                  <th className="py-3.5 px-4">Data</th>
                  <th className="py-3.5 px-4">Tipo</th>
                  <th className="py-3.5 px-4">Descrição & Categoria</th>
                  <th className="py-3.5 px-4">Forma</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Valor</th>
                  <th className="py-3.5 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredRecords.map((r) => {
                  const isEntrada = r.type === 'entrada'
                  const catLabel = CATEGORY_LABELS[r.category] || r.category
                  const dateStr = new Date(r.entry_date).toLocaleDateString('pt-BR')

                  return (
                    <tr key={r.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-muted-foreground whitespace-nowrap">
                        {dateStr}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          className={cn(
                            'text-[10px] font-black uppercase py-0.5 px-2 gap-1',
                            isEntrada
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-rose-600 hover:bg-rose-700 text-white',
                          )}
                        >
                          {isEntrada ? (
                            <>
                              <ArrowUpRight className="h-3 w-3" /> Entrada
                            </>
                          ) : (
                            <>
                              <ArrowDownRight className="h-3 w-3" /> Saída
                            </>
                          )}
                        </Badge>
                      </td>

                      <td className="py-3.5 px-4 min-w-[220px]">
                        <strong className="block text-foreground font-black text-xs leading-snug">
                          {r.description}
                        </strong>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] font-bold text-violet-700 dark:text-violet-300">
                            {catLabel}
                          </span>
                          {r.asaas_payment_id && (
                            <span className="text-[9px] font-mono text-muted-foreground bg-muted/60 px-1.5 py-0.2 rounded">
                              Asaas: {r.asaas_payment_id}
                            </span>
                          )}
                        </div>
                        {r.notes && (
                          <p className="text-[10px] text-muted-foreground italic mt-0.5">
                            {r.notes}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-bold text-foreground">
                        {r.payment_method || 'PIX'}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-[10px] font-black rounded-full px-2 py-0.5',
                            r.status === 'realizado'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : r.status === 'previsto'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
                          )}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {r.status || 'realizado'}
                        </span>
                      </td>

                      <td
                        className={cn(
                          'py-3.5 px-4 text-right font-black text-sm whitespace-nowrap',
                          isEntrada
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400',
                        )}
                      >
                        {isEntrada ? '+' : '-'} R${' '}
                        {r.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(r.id, r.description)}
                          className="h-8 w-8 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="Excluir lançamento"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </Surface>
    </div>
  )
}
