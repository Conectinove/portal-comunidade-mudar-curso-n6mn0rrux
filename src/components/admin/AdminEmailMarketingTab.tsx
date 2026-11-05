import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Mail,
  Send,
  Plus,
  RefreshCw,
  Sparkles,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Trash2,
  Edit3,
  Eye,
  FileText,
  Search,
  ExternalLink,
  Info,
  ShieldCheck,
  Palette,
  Check,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import {
  listMarketingCampaigns,
  saveMarketingCampaign,
  deleteMarketingCampaign,
  dispatchMarketingCampaign,
  getMarketingCampaignsKPIs,
  type MarketingBroadcast,
  type MarketingBroadcastStatus,
  type MarketingTargetAudience,
  type MarketingCampaignsKPIs,
} from '@/services/emailMarketingService'
import { getPortalConfig, type PortalGlobalConfig } from '@/services/portalConfigService'
import { useAuth } from '@/contexts/AuthContext'
import { AdminMailchimpSyncCard } from '@/components/admin/AdminMailchimpSyncCard'

export function AdminEmailMarketingTab() {
  const { user } = useAuth()
  const [campaigns, setCampaigns] = useState<MarketingBroadcast[]>([])
  const [kpis, setKpis] = useState<MarketingCampaignsKPIs>({
    totalCampaigns: 0,
    sentCampaigns: 0,
    draftCampaigns: 0,
    totalEmailsSent: 0,
    activeSubscribersCount: 28,
    lastCampaign: null,
  })
  const [portalConfig, setPortalConfig] = useState<PortalGlobalConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'todos' | MarketingBroadcastStatus>('todos')

  // Criador / Editor de Campanha Modal
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formTitle, setFormTitle] = useState('')
  const [formSubject, setFormSubject] = useState('')
  const [formHeadline, setFormHeadline] = useState('')
  const [formContentHtml, setFormContentHtml] = useState('')
  const [formTargetAudience, setFormTargetAudience] =
    useState<MarketingTargetAudience>('subscribers')
  const [isSaving, setIsSaving] = useState(false)

  // Modal de Confirmação de Disparo
  const [dispatchConfirmOpen, setDispatchConfirmOpen] = useState(false)
  const [campaignToDispatch, setCampaignToDispatch] = useState<MarketingBroadcast | null>(null)
  const [isTestDispatch, setIsTestDispatch] = useState(false)
  const [isDispatching, setIsDispatching] = useState(false)
  const [lastDispatchResult, setLastDispatchResult] = useState<{
    total: number
    sent: number
    failed: number
    isTest: boolean
  } | null>(null)

  // Modal de Exclusão
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Visualização / Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewCampaign, setPreviewCampaign] = useState<MarketingBroadcast | null>(null)

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [campList, pConfig] = await Promise.all([
        listMarketingCampaigns(),
        getPortalConfig().catch(() => null),
      ])
      setCampaigns(campList)
      setPortalConfig(pConfig)
      const calculatedKpis = await getMarketingCampaignsKPIs(campList)
      setKpis(calculatedKpis)
    } catch (err) {
      console.error('Erro ao carregar e-mail marketing:', err)
      toast.error('Erro ao carregar dados de e-mail marketing.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Filtragem da lista
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      const matchSearch =
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.subject.toLowerCase().includes(search.toLowerCase()) ||
        (c.headline || '').toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === 'todos' ? true : c.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [campaigns, search, statusFilter])

  // Identidade da marca (Edição Avançada do Portal)
  const brandPrimaryColor = portalConfig?.appearance?.accentColor || '#6B03ED'
  const brandName = portalConfig?.identity?.portalName || 'MudarCurso'
  const brandLogoUrl =
    portalConfig?.logoStudio?.customImageUrl ||
    portalConfig?.logoStudio?.dataUrl ||
    '/logo-mudarcurso.svg'

  // Abertura do modal para nova campanha
  const handleOpenCreate = () => {
    setEditingId(null)
    setFormTitle('')
    setFormSubject('')
    setFormHeadline('Boletim Especial da Comunidade')
    setFormContentHtml(
      '<p>Olá! Temos novidades imperdíveis preparadas para acelerar seus estudos e oportunidades profissionais nesta semana.</p>\n<p>Explore as novas trilhas oficiais, participe dos desafios e acompanhe as aulas ao vivo.</p>',
    )
    setFormTargetAudience('subscribers')
    setEditorOpen(true)
  }

  // Abertura para editar rascunho
  const handleOpenEdit = (c: MarketingBroadcast) => {
    setEditingId(c.id)
    setFormTitle(c.title)
    setFormSubject(c.subject)
    setFormHeadline(c.headline || '')
    setFormContentHtml(c.content_html || '')
    setFormTargetAudience(c.target_audience || 'subscribers')
    setEditorOpen(true)
  }

  // Salvar rascunho
  const handleSave = async (andDispatch = false) => {
    if (!formTitle.trim()) {
      toast.error('Informe o título interno da campanha.')
      return
    }
    if (!formSubject.trim()) {
      toast.error('Informe o assunto que aparecerá no e-mail.')
      return
    }

    setIsSaving(true)
    try {
      const saved = await saveMarketingCampaign({
        id: editingId || undefined,
        title: formTitle,
        subject: formSubject,
        headline: formHeadline,
        content_html: formContentHtml,
        target_audience: formTargetAudience,
        status: 'draft',
      })

      toast.success(
        editingId ? 'Campanha atualizada com sucesso!' : 'Campanha criada como rascunho!',
      )
      setEditorOpen(false)
      await loadData()

      if (andDispatch) {
        handlePrepareDispatch(saved, false)
      }
    } catch (err: any) {
      console.error('Erro ao salvar campanha:', err)
      toast.error(err?.message || 'Falha ao salvar a campanha.')
    } finally {
      setIsSaving(false)
    }
  }

  // Preparar disparo
  const handlePrepareDispatch = (campaign: MarketingBroadcast, isTest: boolean) => {
    setCampaignToDispatch(campaign)
    setIsTestDispatch(isTest)
    setDispatchConfirmOpen(true)
  }

  // Executar disparo real
  const handleConfirmDispatch = async () => {
    if (!campaignToDispatch) return
    setIsDispatching(true)
    try {
      const res = await dispatchMarketingCampaign({
        campaign_id: campaignToDispatch.id,
        title: campaignToDispatch.title,
        subject: campaignToDispatch.subject,
        headline: campaignToDispatch.headline,
        content_html: campaignToDispatch.content_html,
        target_audience: campaignToDispatch.target_audience,
        is_test: isTestDispatch,
      })

      setLastDispatchResult({
        total: res.total_recipients,
        sent: res.sent_count,
        failed: res.failed_count,
        isTest: res.is_test,
      })

      if (res.is_test) {
        toast.success(
          `E-mail de teste enviado com sucesso para ${user?.email || 'seu e-mail de admin'}!`,
        )
      } else {
        toast.success(
          `Disparo concluído! ${res.sent_count} de ${res.total_recipients} e-mails entregues com sucesso.`,
        )
      }

      setDispatchConfirmOpen(false)
      await loadData()
    } catch (err: any) {
      console.error('Erro no disparo:', err)
      toast.error(err?.message || 'Falha ao conectar com o serviço de envio de e-mails.')
    } finally {
      setIsDispatching(false)
    }
  }

  // Exclusão de campanha
  const handleConfirmDelete = async () => {
    if (!deletingId) return
    setIsDeleting(true)
    try {
      await deleteMarketingCampaign(deletingId)
      toast.success('Campanha excluída com sucesso.')
      setDeletingId(null)
      await loadData()
    } catch {
      toast.error('Erro ao excluir campanha.')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Integração Mailchimp Oficial com ConnectorButton e Sincronização */}
      <AdminMailchimpSyncCard />

      {/* Banner Principal de E-mail Marketing */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-pink-600 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-black uppercase tracking-wider text-pink-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Infraestrutura de E-mail Marketing MudarCurso
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            Campanhas de E-mail Marketing
          </h2>
          <p className="text-xs sm:text-sm text-violet-100 max-w-2xl leading-relaxed">
            Dispare comunicados, novidades e boletins oficiais diretamente para a base de{' '}
            <strong>{kpis.activeSubscribersCount} assinantes reais ativos</strong> do plano gratuito
            ou para todos os membros cadastrados no portal.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 flex-wrap self-start sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            disabled={loading}
            className="bg-white/10 hover:bg-white/20 text-white border-white/25 text-xs font-bold rounded-xl h-10 gap-1.5 backdrop-blur-sm"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          <Button
            size="sm"
            onClick={handleOpenCreate}
            className="bg-white text-violet-900 hover:bg-violet-50 text-xs font-black rounded-xl h-10 px-4 gap-2 shadow-md transition-transform hover:scale-[1.02]"
          >
            <Plus className="h-4 w-4 text-violet-700" />
            Nova Campanha
          </Button>
        </div>
      </div>

      {/* 5 Cards de KPIs no Topo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* KPI 1: Total de Campanhas */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Total de Campanhas</span>
              <FileText className="h-4 w-4 text-violet-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1">
              {kpis.totalCampaigns}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">
              {kpis.draftCampaigns} rascunhos criados
            </span>
          </CardContent>
        </Card>

        {/* KPI 2: Campanhas Enviadas */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Disparos Realizados</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-emerald-600 dark:text-emerald-400 mt-1">
              {kpis.sentCampaigns}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">Entregues com sucesso</span>
          </CardContent>
        </Card>

        {/* KPI 3: Assinantes Ativos (Audiência Oficial) */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Assinantes Ativos</span>
              <Users className="h-4 w-4 text-pink-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-pink-600 dark:text-pink-400 mt-1">
              {kpis.activeSubscribersCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span>Capacidade do plano:</span>
              <span className="font-bold text-foreground">
                {kpis.activeSubscribersCount} / 2.500
              </span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Total de E-mails Enviados */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>E-mails Entregues</span>
              <Send className="h-4 w-4 text-indigo-600" />
            </div>
            <CardTitle className="text-2xl font-black tracking-tight text-foreground mt-1">
              {kpis.totalEmailsSent}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground">Via PocketBase Mailer oficial</span>
          </CardContent>
        </Card>

        {/* KPI 5: Última Enviada */}
        <Card className="rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
              <span>Última Atividade</span>
              <Clock className="h-4 w-4 text-amber-600" />
            </div>
            <CardTitle
              className="text-sm font-black truncate text-foreground mt-1.5"
              title={kpis.lastCampaign?.title || 'Nenhuma'}
            >
              {kpis.lastCampaign ? kpis.lastCampaign.title : 'Nenhum disparo'}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <span className="text-[11px] text-muted-foreground block truncate">
              {kpis.lastCampaign?.sent_at
                ? new Date(kpis.lastCampaign.sent_at).toLocaleDateString('pt-BR', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : kpis.lastCampaign
                  ? 'Salvo em rascunho'
                  : 'Pronto para começar'}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Bloco Informativo de Identidade Visual Aplicada */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 text-xs text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <div
            className="w-5 h-5 rounded-md shadow-2xs shrink-0 flex items-center justify-center text-white text-[10px] font-black"
            style={{ backgroundColor: brandPrimaryColor }}
          >
            ✓
          </div>
          <div>
            <strong className="text-foreground font-black">
              Identidade Visual Conectada da Edição Avançada do Portal:
            </strong>{' '}
            Os disparos utilizam a cor mestre oficial (
            <code className="text-violet-700 dark:text-violet-300 font-bold">
              {brandPrimaryColor}
            </code>
            ), cabeçalho gradiente oficial e rodapé institucional com link para cancelamento.
          </div>
        </div>

        <Badge
          variant="outline"
          className="bg-white dark:bg-card border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 font-bold text-[10px] shrink-0"
        >
          <ShieldCheck className="h-3 w-3 mr-1 text-emerald-600" />
          Template Homologado
        </Badge>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Buscar por título, assunto ou subtítulo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-3 h-10 rounded-xl bg-background border-border text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'todos', label: `Todas (${campaigns.length})` },
              { id: 'draft', label: `Rascunhos (${kpis.draftCampaigns})` },
              { id: 'sent', label: `Enviadas (${kpis.sentCampaigns})` },
              { id: 'failed', label: 'Falhas' },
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

      {/* Tabela de Campanhas */}
      <Card className="rounded-2xl border-border bg-card shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-muted-foreground font-black uppercase text-[10px] tracking-wider">
                <th className="py-3.5 px-4">Campanha</th>
                <th className="py-3.5 px-4">Assunto do E-mail</th>
                <th className="py-3.5 px-4">Público-alvo</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center">Destinatários</th>
                <th className="py-3.5 px-4">Data</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-violet-600" />
                    Carregando histórico de campanhas...
                  </td>
                </tr>
              ) : filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground">
                    <Mail className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="font-bold text-foreground">Nenhuma campanha encontrada.</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Crie sua primeira campanha para enviar novidades aos seus 28 assinantes reais!
                    </p>
                    <Button
                      size="sm"
                      onClick={handleOpenCreate}
                      className="mt-3 bg-violet-600 hover:bg-violet-700 text-white text-xs font-black rounded-xl h-9"
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" /> Criar Primeira Campanha
                    </Button>
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((camp) => {
                  const dateStr = camp.sent_at || camp.created
                  const formattedDate = dateStr
                    ? new Date(dateStr).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '—'

                  return (
                    <tr
                      key={camp.id}
                      className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition"
                    >
                      {/* Título */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 font-bold flex items-center justify-center shrink-0">
                            <Mail className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="font-black text-foreground block max-w-[220px] truncate">
                              {camp.title}
                            </span>
                            {camp.headline && (
                              <span className="text-[11px] text-muted-foreground block max-w-[220px] truncate">
                                {camp.headline}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Assunto */}
                      <td className="py-3.5 px-4 text-foreground font-medium max-w-[200px] truncate">
                        {camp.subject}
                      </td>

                      {/* Público */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="bg-muted/50 text-[10px] font-bold border-border"
                        >
                          {camp.target_audience === 'subscribers'
                            ? 'Assinantes Newsletter'
                            : camp.target_audience === 'all_users'
                              ? 'Todos os Membros'
                              : 'Alunos'}
                        </Badge>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {camp.status === 'sent' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            Enviada
                          </span>
                        ) : camp.status === 'sending' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-black text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                            <RefreshCw className="h-2.5 w-2.5 animate-spin text-blue-600" />
                            Enviando
                          </span>
                        ) : camp.status === 'failed' ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-black text-rose-800 dark:bg-rose-950 dark:text-rose-300">
                            Falhou
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            Rascunho
                          </span>
                        )}
                      </td>

                      {/* Destinatários / Sent */}
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-foreground">
                          {camp.sent_count !== undefined && camp.sent_count > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {camp.sent_count} / {camp.recipients_count || camp.sent_count}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </td>

                      {/* Data */}
                      <td className="py-3.5 px-4 text-muted-foreground text-[11px] whitespace-nowrap">
                        {formattedDate}
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Visualizar Preview */}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Pré-visualizar e-mail"
                            onClick={() => {
                              setPreviewCampaign(camp)
                              setPreviewOpen(true)
                            }}
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>

                          {/* Enviar Teste */}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Enviar teste para meu e-mail"
                            onClick={() => handlePrepareDispatch(camp, true)}
                            className="h-8 w-8 rounded-lg text-purple-600 hover:text-purple-700 hover:bg-purple-50 dark:hover:bg-purple-950/40"
                          >
                            <Sparkles className="h-4 w-4" />
                          </Button>

                          {/* Botão Enviar aos Assinantes */}
                          <Button
                            variant="default"
                            size="sm"
                            title="Enviar para os assinantes reais"
                            onClick={() => handlePrepareDispatch(camp, false)}
                            className="h-8 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1 shadow-2xs"
                          >
                            <Send className="h-3 w-3" />
                            Enviar ({kpis.activeSubscribersCount})
                          </Button>

                          {/* Editar */}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Editar campanha"
                            onClick={() => handleOpenEdit(camp)}
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>

                          {/* Excluir */}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Excluir campanha"
                            onClick={() => setDeletingId(camp.id)}
                            className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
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

      {/* MODAL 1: CRIADOR / EDITOR DE CAMPANHA */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-black flex items-center gap-2">
              <Mail className="h-5 w-5 text-violet-600" />
              {editingId ? 'Editar Campanha de E-mail' : 'Criar Nova Campanha de E-mail Marketing'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escreva o conteúdo que será enviado via mailer oficial. A pré-visualização ao vivo
              exibe o template com o gradiente da marca e dados do portal.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
            {/* Formulário */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  Título Interno da Campanha *
                </label>
                <Input
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ex: Boletim Semanal #14 - Lançamento Redação 1000"
                  className="rounded-xl text-xs"
                />
                <span className="text-[10px] text-muted-foreground">
                  Identificador para organização interna no painel admin.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground flex items-center gap-1">
                  Assunto do E-mail (Subject Line) *
                </label>
                <Input
                  value={formSubject}
                  onChange={(e) => setFormSubject(e.target.value)}
                  placeholder="Ex: 🚀 Novidades exclusivas preparadas para sua jornada!"
                  className="rounded-xl text-xs font-bold"
                />
                <span className="text-[10px] text-muted-foreground">
                  Este é o assunto que os assinantes verão na caixa de entrada.
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground">
                  Subtítulo / Pré-visualização (Headline)
                </label>
                <Input
                  value={formHeadline}
                  onChange={(e) => setFormHeadline(e.target.value)}
                  placeholder="Ex: Tudo o que aconteceu na comunidade nesta semana."
                  className="rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground">
                  Público-Alvo do Disparo
                </label>
                <Select
                  value={formTargetAudience}
                  onValueChange={(val: any) => setFormTargetAudience(val)}
                >
                  <SelectTrigger className="rounded-xl text-xs font-bold h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="subscribers">
                      Assinantes da Newsletter ({kpis.activeSubscribersCount} reais ativos)
                    </SelectItem>
                    <SelectItem value="all_users">Todos os Membros Cadastrados</SelectItem>
                    <SelectItem value="students">Alunos das Turmas</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-foreground">
                    Corpo da Mensagem (HTML / Texto Rico)
                  </label>
                  <span className="text-[10px] text-muted-foreground">
                    Suporta tags &lt;p&gt;, &lt;strong&gt;, &lt;ul&gt;
                  </span>
                </div>
                <Textarea
                  rows={8}
                  value={formContentHtml}
                  onChange={(e) => setFormContentHtml(e.target.value)}
                  placeholder="<p>Escreva sua mensagem aqui...</p>"
                  className="rounded-xl text-xs font-mono leading-relaxed"
                />
              </div>
            </div>

            {/* Pré-visualização ao vivo */}
            <div className="flex flex-col space-y-2">
              <span className="text-xs font-black text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-violet-600" /> Pré-visualização ao Vivo do E-mail
              </span>

              <div className="border border-violet-100 dark:border-violet-900/60 rounded-2xl overflow-hidden bg-[#f7f4fc] dark:bg-black/30 p-4 flex-1 shadow-inner flex flex-col justify-start">
                <div className="max-w-md w-full mx-auto bg-white dark:bg-card rounded-2xl overflow-hidden shadow-md border border-violet-100 dark:border-violet-900/40 text-[#1e1b4b] dark:text-foreground">
                  {/* Header Gradiente MudarCurso */}
                  <div
                    className="p-5 text-center text-white"
                    style={{
                      background: `linear-gradient(135deg, ${brandPrimaryColor} 0%, #db2777 100%)`,
                    }}
                  >
                    <span className="inline-block bg-white/20 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                      ✨ Comunidade {brandName}
                    </span>
                    <h3 className="text-base font-black leading-snug">
                      {formTitle || 'Título da Campanha'}
                    </h3>
                    {formHeadline && (
                      <p className="text-xs opacity-90 mt-1 text-violet-100">{formHeadline}</p>
                    )}
                  </div>

                  {/* Conteúdo */}
                  <div className="p-5 text-xs text-foreground/80 space-y-3 leading-relaxed">
                    <p className="font-bold text-foreground">Olá, Ronaldo Silva!</p>
                    <div
                      className="space-y-2 text-foreground/90"
                      dangerouslySetInnerHTML={{
                        __html:
                          formContentHtml ||
                          '<p>Temos novidades importantes preparadas para você na nossa comunidade.</p>',
                      }}
                    />
                    <div className="text-center pt-3 pb-1">
                      <span
                        className="inline-block text-white text-xs font-black px-6 py-2.5 rounded-full shadow-sm"
                        style={{
                          background: `linear-gradient(135deg, ${brandPrimaryColor} 0%, #db2777 100%)`,
                        }}
                      >
                        Acessar a Comunidade
                      </span>
                    </div>
                  </div>

                  {/* Rodapé */}
                  <div className="bg-[#faf9fd] dark:bg-card/60 p-3 border-t border-violet-100 dark:border-violet-900/30 text-[9px] text-muted-foreground text-center leading-normal">
                    Você está recebendo este e-mail oficial porque é membro da{' '}
                    <strong>{brandName}</strong>.<br />© {new Date().getFullYear()} MudarCurso ·
                    Todos os direitos reservados.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-4 border-t border-border mt-4">
            <Button
              variant="outline"
              onClick={() => setEditorOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              variant="secondary"
              disabled={isSaving}
              onClick={() => handleSave(false)}
              className="rounded-xl text-xs font-black"
            >
              Salvar como Rascunho
            </Button>
            <Button
              disabled={isSaving}
              onClick={() => handleSave(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black gap-1.5 shadow-sm"
            >
              <Send className="h-3.5 w-3.5" /> Salvar & Avançar para Disparo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: CONFIRMAÇÃO DE DISPARO REAL COM CONTAGEM DOS 28 ASSINANTES */}
      <Dialog open={dispatchConfirmOpen} onOpenChange={setDispatchConfirmOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              {isTestDispatch ? (
                <>
                  <Sparkles className="h-5 w-5 text-purple-600" />
                  Enviar E-mail de Teste
                </>
              ) : (
                <>
                  <Send className="h-5 w-5 text-emerald-600" />
                  Confirmar Disparo para os Assinantes
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-xs pt-1">
              {isTestDispatch ? (
                <span>
                  O e-mail será enviado apenas para a sua conta de admin (
                  <strong>{user?.email || 'e-mail do administrador autenticado'}</strong>) com a tag
                  [TESTE] no assunto.
                </span>
              ) : (
                <span>
                  Você está prestes a disparar a campanha para os{' '}
                  <strong className="text-foreground">
                    {kpis.activeSubscribersCount} assinantes reais ativos
                  </strong>{' '}
                  do plano gratuito da newsletter.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          {campaignToDispatch && (
            <div className="p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-xs space-y-2 mt-2">
              <div>
                <span className="text-muted-foreground text-[10px] uppercase font-bold block">
                  Assunto do E-mail
                </span>
                <strong className="text-foreground text-xs block">
                  {isTestDispatch ? '[TESTE] ' : ''}
                  {campaignToDispatch.subject}
                </strong>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-violet-200/50 dark:border-violet-900/40 text-[11px]">
                <span className="text-muted-foreground">Destinatários estimados:</span>
                <strong className="text-violet-700 dark:text-violet-300 font-black">
                  {isTestDispatch ? '1 (Você)' : `${kpis.activeSubscribersCount} assinantes`}
                </strong>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 pt-3">
            <Button
              variant="outline"
              disabled={isDispatching}
              onClick={() => setDispatchConfirmOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              disabled={isDispatching}
              onClick={handleConfirmDispatch}
              className={
                isTestDispatch
                  ? 'bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-md'
              }
            >
              {isDispatching ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  Disparando e-mails...
                </>
              ) : isTestDispatch ? (
                'Enviar Teste Agora'
              ) : (
                `Confirmar e Enviar para ${kpis.activeSubscribersCount} Assinantes`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 3: EXCLUSÃO DE CAMPANHA */}
      <Dialog open={Boolean(deletingId)} onOpenChange={(open) => !open && setDeletingId(null)}>
        <DialogContent className="max-w-sm rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-base font-black text-rose-600 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" /> Excluir Campanha
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tem certeza que deseja excluir esta campanha de e-mail? O histórico de métricas
              associado a ela será removido.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 pt-2">
            <Button
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeletingId(null)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black"
            >
              {isDeleting ? 'Excluindo...' : 'Sim, Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 4: PREVIEW COMPLETO */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-black flex items-center gap-2">
              <Eye className="h-5 w-5 text-violet-600" />
              Pré-visualização Oficial do E-mail
            </DialogTitle>
            <DialogDescription className="text-xs">
              Este é o modelo final que os assinantes recebem na caixa de entrada.
            </DialogDescription>
          </DialogHeader>

          {previewCampaign && (
            <div className="bg-[#f7f4fc] dark:bg-black/40 p-4 rounded-2xl border border-violet-100 dark:border-violet-900/40">
              <div className="bg-white dark:bg-card rounded-2xl overflow-hidden shadow-md border border-violet-100 dark:border-violet-900/40 text-[#1e1b4b] dark:text-foreground">
                <div
                  className="p-6 text-center text-white"
                  style={{
                    background: `linear-gradient(135deg, ${brandPrimaryColor} 0%, #db2777 100%)`,
                  }}
                >
                  <span className="inline-block bg-white/20 text-white text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full mb-2">
                    ✨ Comunidade {brandName}
                  </span>
                  <h3 className="text-lg font-black leading-snug">{previewCampaign.title}</h3>
                  {previewCampaign.headline && (
                    <p className="text-xs opacity-90 mt-1 text-violet-100">
                      {previewCampaign.headline}
                    </p>
                  )}
                </div>

                <div className="p-6 text-xs text-foreground/80 space-y-3 leading-relaxed">
                  <p className="font-bold text-foreground">Olá, Assinante MudarCurso!</p>
                  <div
                    className="space-y-2 text-foreground/90"
                    dangerouslySetInnerHTML={{
                      __html:
                        previewCampaign.content_html ||
                        '<p>Temos novidades importantes preparadas para você na nossa comunidade.</p>',
                    }}
                  />
                  <div className="text-center pt-4 pb-1">
                    <span
                      className="inline-block text-white text-xs font-black px-7 py-3 rounded-full shadow-sm"
                      style={{
                        background: `linear-gradient(135deg, ${brandPrimaryColor} 0%, #db2777 100%)`,
                      }}
                    >
                      Acessar a Comunidade
                    </span>
                  </div>
                </div>

                <div className="bg-[#faf9fd] dark:bg-card/60 p-4 border-t border-violet-100 dark:border-violet-900/30 text-[10px] text-muted-foreground text-center leading-relaxed">
                  Você está recebendo este e-mail oficial porque é membro da{' '}
                  <strong>{brandName}</strong>.<br />© {new Date().getFullYear()} MudarCurso · Todos
                  os direitos reservados.
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button onClick={() => setPreviewOpen(false)} className="rounded-xl text-xs font-bold">
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default AdminEmailMarketingTab
