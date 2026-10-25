import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  TrendingUp,
  Search,
  Filter,
  Plus,
  Mail,
  Calendar,
  Sparkles,
  Download,
  RefreshCw,
  CheckCircle2,
  Trash2,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import {
  listCentralSubscribers,
  getSubscribersMetrics,
  createSubscriber,
  updateSubscriberStatus,
  deleteSubscriber,
  type CentralSubscriber,
  type SubscribersMetrics,
} from '@/services/centralSubscribersService'

export function AdminSubscribersDashboard() {
  const [subscribers, setSubscribers] = useState<CentralSubscriber[]>([])
  const [metrics, setMetrics] = useState<SubscribersMetrics>({
    total: 0,
    ativos: 0,
    inativos: 0,
    pendentes: 0,
    novosUltimos30Dias: 0,
    growthRate: 0,
  })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | 'ativo' | 'inativo' | 'pendente'>(
    'todos',
  )

  // Modal Novo Assinante
  const [newModalOpen, setNewModalOpen] = useState(false)
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newStatus, setNewStatus] = useState<'ativo' | 'inativo' | 'pendente'>('ativo')
  const [newSource, setNewSource] = useState('Admin Interno')
  const [isSaving, setIsSaving] = useState(false)

  const loadData = async () => {
    try {
      setLoading(true)
      const [list, m] = await Promise.all([listCentralSubscribers(), getSubscribersMetrics()])
      setSubscribers(list)
      setMetrics(m)
    } catch (err) {
      console.warn('Erro ao carregar assinantes:', err)
      toast.error('Não foi possível carregar a lista de assinantes.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredSubscribers = useMemo(() => {
    return subscribers.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.email.toLowerCase().includes(search.toLowerCase()) ||
        (s.source || '').toLowerCase().includes(search.toLowerCase())

      const matchStatus = statusFilter === 'todos' ? true : s.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [subscribers, search, statusFilter])

  const handleCreate = async () => {
    if (!newName.trim() || !newEmail.trim()) {
      toast.error('Informe nome e e-mail válidos.')
      return
    }
    setIsSaving(true)
    try {
      await createSubscriber({
        name: newName.trim(),
        email: newEmail.trim(),
        status: newStatus,
        source: newSource,
      })
      toast.success('Assinante cadastrado com sucesso!')
      setNewModalOpen(false)
      setNewName('')
      setNewEmail('')
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao cadastrar assinante.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggleStatus = async (s: CentralSubscriber) => {
    const nextStatus = s.status === 'ativo' ? 'inativo' : 'ativo'
    try {
      await updateSubscriberStatus(s.id, nextStatus)
      toast.success(`Status de ${s.name} alterado para ${nextStatus}!`)
      await loadData()
    } catch {
      toast.error('Erro ao atualizar status.')
    }
  }

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Deseja remover o assinante ${name}?`)) return
    try {
      await deleteSubscriber(id)
      toast.success('Assinante removido!')
      await loadData()
    } catch {
      toast.error('Erro ao remover assinante.')
    }
  }

  const handleExportCsv = () => {
    if (subscribers.length === 0) {
      toast.info('Nenhum assinante para exportar.')
      return
    }
    const header = 'Nome,Email,Status,Origem,Data Inscricao\n'
    const rows = subscribers
      .map(
        (s) =>
          `"${s.name}","${s.email}","${s.status}","${s.source || ''}","${s.subscribed_at || s.created}"`,
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `assinantes-central-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Exportação CSV gerada!')
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho com ações */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white shadow-md">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-black uppercase tracking-wider mb-2">
            <Sparkles className="h-3 w-3 text-amber-300" />
            Central Newsletter & Broadcast
          </div>
          <h2 className="text-2xl font-black tracking-tight">Dashboard de Assinantes da Central</h2>
          <p className="text-xs text-violet-100 mt-1 max-w-xl">
            Gerenciamento oficial de inscritos da newsletter, leitores fiéis e broadcast.
            Sincronizado em tempo real com o plano do portal (Plano gratuito 28/2.500 inscritos).
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-bold rounded-xl h-9 gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs font-bold rounded-xl h-9 gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>

          <Button
            size="sm"
            onClick={() => setNewModalOpen(true)}
            className="bg-white text-violet-900 hover:bg-violet-50 text-xs font-black rounded-xl h-9 gap-1.5 shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo Assinante
          </Button>
        </div>
      </div>

      {/* 4 Cards de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total de assinantes */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs hover:border-violet-300 transition">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Total de Assinantes</span>
              <Users className="h-4 w-4 text-violet-600" />
            </div>
            <CardTitle className="text-3xl font-black tracking-tight text-foreground mt-1">
              {metrics.total}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground flex items-center justify-between">
              <span>Capacidade do plano:</span>
              <span className="font-bold text-violet-600 dark:text-violet-400">
                {metrics.total} / 2.500
              </span>
            </p>
          </CardContent>
        </Card>

        {/* Ativos vs Inativos */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs hover:border-violet-300 transition">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Ativos vs Inativos</span>
              <UserCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <CardTitle className="text-3xl font-black tracking-tight text-foreground mt-1">
              {metrics.ativos}
              <span className="text-xs font-bold text-muted-foreground ml-2">
                ({metrics.inativos} inativos)
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="inline-block h-2 flex-1 rounded-full bg-emerald-500" />
              <span className="text-[10px] font-bold text-emerald-600">
                {metrics.total > 0 ? Math.round((metrics.ativos / metrics.total) * 100) : 0}% ativos
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Novos nos últimos 30 dias */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs hover:border-violet-300 transition">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Novos (Últimos 30d)</span>
              <Clock className="h-4 w-4 text-blue-600" />
            </div>
            <CardTitle className="text-3xl font-black tracking-tight text-foreground mt-1">
              +{metrics.novosUltimos30Dias}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              Inscrições recentes via Central, Faixa e Popups
            </p>
          </CardContent>
        </Card>

        {/* Taxa de Crescimento */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs hover:border-violet-300 transition">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Taxa de Crescimento</span>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </div>
            <CardTitle className="text-3xl font-black tracking-tight text-foreground mt-1">
              +{metrics.growthRate}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
              Tendência de expansão da audiência
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Buscar por nome, e-mail ou origem..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-3 h-10 rounded-xl bg-background border-border text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'todos', label: `Todos (${subscribers.length})` },
              { id: 'ativo', label: `Ativos (${metrics.ativos})` },
              { id: 'inativo', label: `Inativos (${metrics.inativos})` },
              { id: 'pendente', label: `Pendentes (${metrics.pendentes})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                statusFilter === t.id
                  ? 'bg-violet-600 text-white shadow-2xs'
                  : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabela de Assinantes */}
      <Card className="rounded-2xl border-border bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-black uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Assinante</th>
                <th className="py-3 px-4">E-mail</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Origem</th>
                <th className="py-3 px-4">Data de Inscrição</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-violet-600" />
                    Carregando assinantes...
                  </td>
                </tr>
              ) : filteredSubscribers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Nenhum assinante encontrado com os filtros atuais.
                  </td>
                </tr>
              ) : (
                filteredSubscribers.map((sub) => {
                  const dateStr = sub.subscribed_at || sub.created
                  const formattedDate = dateStr
                    ? new Date(dateStr).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : '—'

                  return (
                    <tr
                      key={sub.id}
                      className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 font-bold flex items-center justify-center text-xs shrink-0">
                            {sub.name.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-bold text-foreground truncate max-w-[160px]">
                            {sub.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground font-mono text-[11px]">
                        {sub.email}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant="outline"
                          className={
                            sub.status === 'ativo'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 text-[10px] font-bold'
                              : sub.status === 'inativo'
                                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 text-[10px] font-bold'
                                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 text-[10px] font-bold'
                          }
                        >
                          {sub.status === 'ativo'
                            ? '● Ativo'
                            : sub.status === 'inativo'
                              ? '● Inativo'
                              : '● Pendente'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground font-medium">
                        {sub.source || 'Portal Central'}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-muted-foreground/60" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleToggleStatus(sub)}
                            className="h-7 px-2.5 text-[10px] font-bold rounded-lg"
                            title={sub.status === 'ativo' ? 'Desativar' : 'Ativar'}
                          >
                            {sub.status === 'ativo' ? 'Desativar' : 'Ativar'}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => handleDelete(sub.id, sub.name)}
                            className="h-7 w-7 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            title="Remover assinante"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Modal Novo Assinante */}
      <Dialog open={newModalOpen} onOpenChange={setNewModalOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-foreground">
              Adicionar Assinante à Newsletter
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Cadastre um novo leitor manualmente na base da Central MudarCurso.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <label className="font-bold block mb-1">Nome completo</label>
              <Input
                placeholder="Ex: Ana Clara Martins"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>
            <div>
              <label className="font-bold block mb-1">E-mail</label>
              <Input
                type="email"
                placeholder="Ex: ana.clara@email.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="h-9 rounded-xl text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold block mb-1">Status</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as any)}
                  className="w-full h-9 rounded-xl border border-border bg-background px-2 text-xs font-medium"
                >
                  <option value="ativo">Ativo</option>
                  <option value="inativo">Inativo</option>
                  <option value="pendente">Pendente</option>
                </select>
              </div>
              <div>
                <label className="font-bold block mb-1">Origem</label>
                <Input
                  placeholder="Ex: Admin Interno"
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  className="h-9 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNewModalOpen(false)}
              className="rounded-xl text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleCreate}
              disabled={isSaving}
              className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
            >
              {isSaving ? 'Salvando...' : 'Salvar Assinante'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
