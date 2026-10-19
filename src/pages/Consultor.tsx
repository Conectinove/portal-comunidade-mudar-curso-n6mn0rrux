import React, { useState, useEffect } from 'react'
import {
  Briefcase,
  TrendingUp,
  DollarSign,
  Target,
  Users,
  PhoneCall,
  PlusCircle,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  Filter,
  Search,
  MessageSquare,
  Award,
  Sparkles,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import {
  listCrmLeads,
  updateCrmLead,
  createCrmLead,
  listCrmSales,
  createCrmSale,
  listCrmGoals,
  type CrmLead,
  type CrmSale,
  type CrmGoal,
} from '@/services/crmService'

type PipelineStage = 'novo' | 'contatado' | 'negociacao' | 'ganho' | 'perdido'

const PIPELINE_STAGES: Array<{ id: PipelineStage; label: string; color: string; bg: string }> = [
  {
    id: 'novo',
    label: 'Novos Oportunidades',
    color: 'text-violet-600',
    bg: 'bg-violet-50 dark:bg-violet-950/20',
  },
  {
    id: 'contatado',
    label: 'Primeiro Contato Feito',
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-950/20',
  },
  {
    id: 'negociacao',
    label: 'Em Negociação / Checkout',
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-950/20',
  },
  {
    id: 'ganho',
    label: 'Matrículas Fechadas',
    color: 'text-emerald-600',
    bg: 'bg-emerald-50 dark:bg-emerald-950/20',
  },
  {
    id: 'perdido',
    label: 'Perdidos / Desistências',
    color: 'text-rose-600',
    bg: 'bg-rose-50 dark:bg-rose-950/20',
  },
]

export default function Consultor() {
  const { user } = useAuth()
  const [leads, setLeads] = useState<CrmLead[]>([])
  const [sales, setSales] = useState<CrmSale[]>([])
  const [goal, setGoal] = useState<CrmGoal | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchFilter, setSearchFilter] = useState('')
  const [leadModalOpen, setLeadModalOpen] = useState(false)
  const [selectedLead, setSelectedLead] = useState<CrmLead | null>(null)

  // Formulário de Novo Lead
  const [newNome, setNewNome] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newTelefone, setNewTelefone] = useState('')
  const [newCurso, setNewCurso] = useState('Curso Web Design')
  const [newValor, setNewValor] = useState('497')
  const [savingLead, setSavingLead] = useState(false)

  // Carregar dados do consultor
  const loadData = async () => {
    try {
      setLoading(true)
      const [leadsList, salesList, goalsList] = await Promise.all([
        listCrmLeads(),
        listCrmSales(),
        listCrmGoals(),
      ])

      // Se o usuário logado for vendedor/consultor, prioriza os seus
      setLeads(leadsList)
      setSales(salesList)
      if (goalsList.length > 0) {
        setGoal(goalsList[0])
      }
    } catch (e) {
      console.warn('Erro ao carregar dados do consultor:', e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  // Mover lead entre estágios do pipeline
  const handleMoveStage = async (leadId: string, newStage: PipelineStage) => {
    try {
      // Atualização otimista
      setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: newStage } : l)))
      await updateCrmLead(leadId, { status: newStage })

      // Se moveu para ganho, sugere registrar venda
      if (newStage === 'ganho') {
        const lead = leads.find((l) => l.id === leadId)
        if (lead) {
          await createCrmSale({
            aluno_nome: lead.nome,
            aluno_email: lead.email,
            aluno_telefone: lead.telefone,
            curso_nome: lead.curso_interesse || 'Curso Geral',
            valor: lead.valor_estimado || 497,
            forma_pagamento: 'PIX',
            status: 'pago',
            vendedor: user?.id,
            vendedor_nome: user?.name || 'Consultor Comercial',
            comissao_valor: Math.round((lead.valor_estimado || 497) * 0.1),
            lead_origem: lead.origem_canal || 'Consultor Pipeline',
          })
          toast.success(`Parabéns! Lead convertido em matrícula com comissão creditada.`)
          loadData()
          return
        }
      }

      toast.success(`Estágio do lead atualizado para ${newStage.toUpperCase()}!`)
    } catch {
      toast.error('Não foi possível mover o lead')
      loadData()
    }
  }

  // Criar lead pelo consultor
  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newNome.trim()) {
      toast.error('Informe o nome do interessado')
      return
    }
    try {
      setSavingLead(true)
      await createCrmLead({
        nome: newNome,
        email: newEmail,
        telefone: newTelefone,
        curso_interesse: newCurso,
        valor_estimado: Number(newValor) || 497,
        origem_canal: 'WhatsApp',
        status: 'novo',
        atendente: user?.id,
        atendente_nome: user?.name || 'Consultor Comercial',
        polo: 'Polo São Paulo - Centro',
        tentativas_ligacao: 0,
      })
      toast.success('Novo lead adicionado ao seu pipeline!')
      setNewNome('')
      setNewEmail('')
      setNewTelefone('')
      setLeadModalOpen(false)
      loadData()
    } catch (e: any) {
      toast.error('Erro ao salvar lead: ' + (e?.message || 'falha'))
    } finally {
      setSavingLead(false)
    }
  }

  // Métricas do consultor
  const leadsFiltrados = leads.filter(
    (l) =>
      l.nome.toLowerCase().includes(searchFilter.toLowerCase()) ||
      (l.email && l.email.toLowerCase().includes(searchFilter.toLowerCase())) ||
      (l.curso_interesse && l.curso_interesse.toLowerCase().includes(searchFilter.toLowerCase())),
  )

  const totalVendasFechadas = sales.filter((s) => s.status === 'pago')
  const totalReceitaGerada = totalVendasFechadas.reduce(
    (acc, curr) => acc + (Number(curr.valor) || 0),
    0,
  )
  const totalComissoes = totalVendasFechadas.reduce(
    (acc, curr) => acc + (Number(curr.comissao_valor) || Math.round(Number(curr.valor) * 0.1)),
    0,
  )

  const metaIndividual = 15000
  const progressoMeta = Math.min(100, Math.round((totalReceitaGerada / metaIndividual) * 100))

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 py-6">
      {/* ============================================================== */}
      {/* 1) CABEÇALHO DO CONSULTOR */}
      {/* ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground mb-1">
            <span>Admin</span>
            <span>&gt;</span>
            <span>Comercial</span>
            <span>&gt;</span>
            <span className="text-violet-600 dark:text-violet-400 font-bold">
              Painel do Consultor
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-purple-600 text-white shadow-md">
              <Briefcase className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-black text-foreground tracking-tight">
                Painel do Consultor Comercial
              </h1>
              <p className="text-xs text-muted-foreground">
                Gerencie seus leads atribuídos, pipeline de negociação e comissões do mês.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => setLeadModalOpen(true)}
            className="gradient-button rounded-2xl text-xs font-black shadow-md h-10 px-4"
          >
            <PlusCircle className="h-4 w-4 mr-1.5" /> Adicionar Lead
          </Button>
          <Button
            variant="outline"
            onClick={() => (window.location.href = '/gestao')}
            className="rounded-2xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 h-10"
          >
            Voltar ao /gestao
          </Button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2) CARDS DE DESEMPENHO E COMISSÃO */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Leads Ativos */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <Users className="h-4 w-4 text-violet-600" /> Leads Ativos
            </span>
            <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-black text-[10px]">
              Pipeline
            </Badge>
          </div>
          <strong className="text-3xl font-black text-foreground mt-2 block">{leads.length}</strong>
          <span className="text-[11px] text-muted-foreground font-semibold">
            {leads.filter((l) => l.status === 'negociacao').length} em fase final
          </span>
        </Surface>

        {/* Vendas Fechadas */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Matrículas Fechadas
            </span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-black text-[10px]">
              +12% mês
            </Badge>
          </div>
          <strong className="text-3xl font-black text-emerald-600 mt-2 block">
            {totalVendasFechadas.length}
          </strong>
          <span className="text-[11px] text-muted-foreground font-semibold">
            R$ {totalReceitaGerada.toLocaleString('pt-BR')} em receita
          </span>
        </Surface>

        {/* Comissão Estimada */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-pink-600" /> Comissões a Receber
            </span>
            <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300 font-black text-[10px]">
              10% Média
            </Badge>
          </div>
          <strong className="text-3xl font-black text-pink-600 mt-2 block">
            R$ {totalComissoes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </strong>
          <span className="text-[11px] text-muted-foreground font-semibold">
            Disponível no fechamento do mês
          </span>
        </Surface>

        {/* Meta Pessoal */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <Target className="h-4 w-4 text-purple-600" /> Meta do Consultor
            </span>
            <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300 font-black text-[10px]">
              {progressoMeta}%
            </Badge>
          </div>
          <strong className="text-2xl font-black text-foreground mt-2 block">
            R$ {totalReceitaGerada.toLocaleString('pt-BR')} / R${' '}
            {metaIndividual.toLocaleString('pt-BR')}
          </strong>
          <Progress value={progressoMeta} className="h-1.5 bg-muted mt-2 [&>div]:bg-purple-600" />
        </Surface>
      </div>

      {/* ============================================================== */}
      {/* 3) BARRA DE BUSCA E FILTROS DO PIPELINE */}
      {/* ============================================================== */}
      <Surface className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Filtrar por nome, e-mail ou curso..."
            className="pl-9 rounded-2xl text-xs h-10"
          />
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs font-bold py-1.5 px-3">
            Total: {leadsFiltrados.length} oportunidades
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            onClick={loadData}
            className="text-xs font-bold text-violet-600"
          >
            Atualizar
          </Button>
        </div>
      </Surface>

      {/* ============================================================== */}
      {/* 4) PIPELINE KANBAN (Novo → Contatado → Negociação → Ganho → Perdido) */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stage) => {
          const stageLeads = leadsFiltrados.filter((l) => (l.status || 'novo') === stage.id)
          const stageValor = stageLeads.reduce(
            (acc, curr) => acc + (Number(curr.valor_estimado) || 497),
            0,
          )

          return (
            <div
              key={stage.id}
              className={cn(
                'rounded-3xl border p-4 flex flex-col min-w-[240px] space-y-3',
                stage.bg,
              )}
            >
              {/* Cabeçalho da Coluna */}
              <div className="flex items-center justify-between border-b pb-2">
                <div>
                  <h3 className={cn('text-xs font-black uppercase tracking-wider', stage.color)}>
                    {stage.label}
                  </h3>
                  <span className="text-[10px] text-muted-foreground font-semibold">
                    R$ {stageValor.toLocaleString('pt-BR')} ({stageLeads.length})
                  </span>
                </div>
                <Badge className="bg-white/80 dark:bg-card text-foreground font-black text-xs shadow-xs">
                  {stageLeads.length}
                </Badge>
              </div>

              {/* Cards de Leads nesta Etapa */}
              <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[600px] pr-1 scrollbar-thin">
                {stageLeads.length === 0 ? (
                  <div className="p-4 rounded-2xl border border-dashed border-muted-foreground/30 text-center text-xs text-muted-foreground italic">
                    Nenhum lead nesta etapa
                  </div>
                ) : (
                  stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      className="p-3.5 rounded-2xl bg-white dark:bg-card border shadow-xs hover:border-violet-300 dark:hover:border-violet-700 transition-all space-y-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <strong className="text-xs font-black text-foreground line-clamp-1">
                          {lead.nome}
                        </strong>
                        <span className="text-[10px] font-black text-violet-600 dark:text-violet-400 shrink-0">
                          R$ {lead.valor_estimado || 497}
                        </span>
                      </div>

                      <p className="text-[11px] text-muted-foreground line-clamp-1 font-medium">
                        {lead.curso_interesse || 'Curso Geral'}
                      </p>

                      <div className="flex items-center justify-between text-[10px] text-muted-foreground font-semibold pt-1 border-t">
                        <span>{lead.origem_canal || 'WhatsApp'}</span>
                        <span>{lead.telefone ? lead.telefone : 'Sem tel'}</span>
                      </div>

                      {/* Ações de Transição Rápida */}
                      <div className="flex items-center justify-between gap-1 pt-1">
                        {lead.telefone && (
                          <a
                            href={`https://wa.me/55${lead.telefone.replace(/\D/g, '')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-1"
                          >
                            <PhoneCall className="h-3 w-3" /> Falar
                          </a>
                        )}

                        <div className="flex items-center gap-1 ml-auto">
                          {stage.id !== 'novo' && (
                            <button
                              type="button"
                              onClick={() => {
                                const prevIdx =
                                  PIPELINE_STAGES.findIndex((s) => s.id === stage.id) - 1
                                if (prevIdx >= 0)
                                  handleMoveStage(lead.id, PIPELINE_STAGES[prevIdx].id)
                              }}
                              className="text-[10px] text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded border"
                              title="Voltar etapa"
                            >
                              ←
                            </button>
                          )}
                          {stage.id !== 'ganho' && stage.id !== 'perdido' && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextIdx =
                                  PIPELINE_STAGES.findIndex((s) => s.id === stage.id) + 1
                                if (nextIdx < PIPELINE_STAGES.length) {
                                  handleMoveStage(lead.id, PIPELINE_STAGES[nextIdx].id)
                                }
                              }}
                              className="text-[10px] font-bold bg-violet-600 text-white px-2 py-0.5 rounded shadow-xs hover:bg-violet-700 transition-all flex items-center gap-0.5"
                              title="Avançar etapa"
                            >
                              Avançar →
                            </button>
                          )}
                          {stage.id !== 'ganho' && (
                            <button
                              type="button"
                              onClick={() => handleMoveStage(lead.id, 'ganho')}
                              className="text-[10px] font-black bg-emerald-600 text-white px-1.5 py-0.5 rounded hover:bg-emerald-700"
                              title="Fechar Venda"
                            >
                              ✓
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* ============================================================== */}
      {/* 5) HISTÓRICO RECENTE DE VENDAS DO CONSULTOR */}
      {/* ============================================================== */}
      <Surface className="p-6 space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-violet-600" />
            <h3 className="text-base font-black text-foreground">
              Minhas Vendas Recentes & Comissões
            </h3>
          </div>
          <Badge className="bg-emerald-600 text-white font-bold text-xs">
            {sales.length} Vendas Registradas
          </Badge>
        </div>

        <div className="divide-y border rounded-2xl overflow-hidden text-xs">
          {sales.map((sale) => (
            <div
              key={sale.id}
              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-all"
            >
              <div>
                <div className="flex items-center gap-2">
                  <strong className="text-sm font-black text-foreground">{sale.aluno_nome}</strong>
                  <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-bold text-[10px]">
                    {sale.status.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-muted-foreground mt-0.5">
                  Curso: <span className="font-bold text-violet-600">{sale.curso_nome}</span> ·
                  Pagamento: {sale.forma_pagamento || 'PIX'}
                </p>
              </div>

              <div className="text-right">
                <strong className="text-sm font-black text-foreground block">
                  R$ {sale.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </strong>
                <span className="text-[11px] font-bold text-pink-600 block">
                  Comissão: R${' '}
                  {(sale.comissao_valor || sale.valor * 0.1).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Surface>

      {/* ============================================================== */}
      {/* 6) MODAL DE ADICIONAR LEAD NO PIPELINE DO CONSULTOR */}
      {/* ============================================================== */}
      <Dialog open={leadModalOpen} onOpenChange={setLeadModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-violet-600" />
              Adicionar Lead no Meu Pipeline
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleCreateLead} className="space-y-4 py-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Nome do Interessado
              </label>
              <Input
                value={newNome}
                onChange={(e) => setNewNome(e.target.value)}
                placeholder="Ex: Gabriel Oliveira"
                className="rounded-2xl"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">E-mail</label>
                <Input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="gabriel@email.com"
                  className="rounded-2xl"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  WhatsApp
                </label>
                <Input
                  value={newTelefone}
                  onChange={(e) => setNewTelefone(e.target.value)}
                  placeholder="(11) 99999-0000"
                  className="rounded-2xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Curso de Interesse
                </label>
                <select
                  value={newCurso}
                  onChange={(e) => setNewCurso(e.target.value)}
                  className="h-10 w-full rounded-2xl border bg-background px-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-violet-500"
                >
                  <option value="Curso Web Design">Curso Web Design</option>
                  <option value="Formação SERPRÓ 360">Formação SERPRÓ 360</option>
                  <option value="Informática Essencial">Informática Essencial</option>
                  <option value="Redação Nota 1000">Redação Nota 1000</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-muted-foreground block mb-1">
                  Valor Estimado (R$)
                </label>
                <Input
                  type="number"
                  value={newValor}
                  onChange={(e) => setNewValor(e.target.value)}
                  placeholder="497"
                  className="rounded-2xl font-bold"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLeadModalOpen(false)}
                className="rounded-2xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={savingLead}
                className="gradient-button rounded-2xl text-xs font-black shadow-md"
              >
                {savingLead ? 'Salvando...' : 'Cadastrar no Pipeline'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
