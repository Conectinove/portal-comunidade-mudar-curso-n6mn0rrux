import React, { useEffect, useState, useMemo } from 'react'
import {
  Download,
  Filter,
  Layers,
  LayoutTemplate,
  Mail,
  MessageSquare,
  MousePointerClick,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  Eye,
  Sliders,
  CheckCircle2,
  Calendar,
} from 'lucide-react'
import { Surface, EmptyState } from '@/components/community/CommunityUI'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  getLeadCaptureSettings,
  saveLeadCaptureSettings,
  listNewsletterLeads,
  deleteNewsletterLead,
  getAllNewsletterLeadsForExport,
  DEFAULT_LEAD_CAPTURE_SETTINGS,
} from '@/services/leadCapture'
import {
  AVAILABLE_PUBLIC_ROUTES,
  type LeadCaptureSettingsRecord,
  type NewsletterLeadRecord,
  type PopupTriggerType,
  type PopupFrequencyType,
} from '@/types/leadCapture'
import { toast } from '@/hooks/use-toast'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'

export const AdminLeadCapturePanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'leads' | 'config' | 'preview'>('leads')

  // Configurações
  const [settings, setSettings] = useState<LeadCaptureSettingsRecord>(DEFAULT_LEAD_CAPTURE_SETTINGS)
  const [savingSettings, setSavingSettings] = useState(false)
  const [loadingSettings, setLoadingSettings] = useState(true)

  // Leads
  const [leads, setLeads] = useState<NewsletterLeadRecord[]>([])
  const [totalLeads, setTotalLeads] = useState(0)
  const [loadingLeads, setLoadingLeads] = useState(true)
  const [leadSearch, setLeadSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState<'todos' | 'faixa' | 'popup'>('todos')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Previews interativas
  const [previewBand, setPreviewBand] = useState(false)
  const [previewPopup, setPreviewPopup] = useState(false)

  // Carregar configurações e leads
  const loadData = async () => {
    try {
      setLoadingSettings(true)
      const s = await getLeadCaptureSettings()
      setSettings(s)
    } catch (err) {
      console.warn('Erro ao carregar configurações de captura:', err)
    } finally {
      setLoadingSettings(false)
    }

    try {
      setLoadingLeads(true)
      const res = await listNewsletterLeads({
        search: leadSearch,
        source: sourceFilter,
      })
      setLeads(res.items)
      setTotalLeads(res.totalItems)
    } catch (err) {
      console.warn('Erro ao listar leads:', err)
    } finally {
      setLoadingLeads(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Recarregar leads ao mudar filtros
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        setLoadingLeads(true)
        const res = await listNewsletterLeads({
          search: leadSearch,
          source: sourceFilter,
        })
        setLeads(res.items)
        setTotalLeads(res.totalItems)
      } catch (err) {
        console.warn('Erro ao filtrar leads:', err)
      } finally {
        setLoadingLeads(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [leadSearch, sourceFilter])

  // Salvar alterações de configurações
  const handleSaveSettings = async () => {
    setSavingSettings(true)
    try {
      const saved = await saveLeadCaptureSettings(settings)
      setSettings(saved)
      toast({
        title: 'Configurações salvas!',
        description: 'Os formatos de captura de leads e rotas foram atualizados com sucesso.',
      })
    } catch (err) {
      console.error('Falha ao salvar configurações:', err)
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível salvar as configurações no banco de dados.',
        variant: 'destructive',
      })
    } finally {
      setSavingSettings(false)
    }
  }

  // Toggle de rotas na Faixa
  const toggleBandRoute = (path: string) => {
    const current = settings.band_routes || []
    const updated = current.includes(path) ? current.filter((p) => p !== path) : [...current, path]
    setSettings({ ...settings, band_routes: updated })
  }

  // Toggle de rotas no Popup
  const togglePopupRoute = (path: string) => {
    const current = settings.popup_routes || []
    const updated = current.includes(path) ? current.filter((p) => p !== path) : [...current, path]
    setSettings({ ...settings, popup_routes: updated })
  }

  // Excluir lead
  const handleDeleteLead = async (id: string) => {
    if (!confirm('Deseja realmente remover este lead da lista?')) return
    setDeletingId(id)
    try {
      await deleteNewsletterLead(id)
      setLeads((prev) => prev.filter((l) => l.id !== id))
      setTotalLeads((prev) => Math.max(0, prev - 1))
      toast({ title: 'Lead removido com sucesso.' })
    } catch (err) {
      toast({
        title: 'Erro ao remover',
        description: 'Não foi possível deletar o registro.',
        variant: 'destructive',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const [exportingCsv, setExportingCsv] = useState(false)

  // Exportar para CSV com BOM UTF-8 e colunas em português
  const handleExportCsv = async () => {
    setExportingCsv(true)
    try {
      // Busca a totalidade dos leads correspondentes aos filtros atuais (sem teto de paginação)
      const allMatchingLeads = await getAllNewsletterLeadsForExport({
        search: leadSearch,
        source: sourceFilter,
      })

      if (allMatchingLeads.length === 0) {
        toast({
          title: 'Sem dados para exportar',
          description: 'Não há leads capturados correspondentes aos filtros ativos.',
        })
        return
      }

      // Colunas em português solicitadas pelo usuário:
      // Nome, E-mail, WhatsApp, Área de Interesse, Origem, Página, Referrer, UTM Source, UTM Medium, UTM Campaign, UTM Content, UTM Term, Data
      const headers = [
        'Nome',
        'E-mail',
        'WhatsApp',
        'Área de Interesse',
        'Origem',
        'Página',
        'Referrer',
        'UTM Source',
        'UTM Medium',
        'UTM Campaign',
        'UTM Content',
        'UTM Term',
        'Data',
      ]

      const escapeCsvCell = (val: string | null | undefined) => {
        if (!val) return '""'
        const clean = String(val).replace(/"/g, '""')
        return `"${clean}"`
      }

      const rows = allMatchingLeads.map((l) => [
        escapeCsvCell(l.name),
        escapeCsvCell(l.email),
        escapeCsvCell(l.whatsapp),
        escapeCsvCell(l.area_interesse),
        escapeCsvCell(
          l.source === 'faixa'
            ? 'Faixa Newsletter'
            : l.source === 'popup'
              ? 'Popup Modal'
              : l.source,
        ),
        escapeCsvCell(l.page),
        escapeCsvCell(l.referrer),
        escapeCsvCell(l.utm_source),
        escapeCsvCell(l.utm_medium),
        escapeCsvCell(l.utm_campaign),
        escapeCsvCell(l.utm_content),
        escapeCsvCell(l.utm_term),
        escapeCsvCell(new Date(l.created).toLocaleString('pt-BR')),
      ])

      // BOM UTF-8 (\uFEFF) para abrir com acentuação correta no Microsoft Excel
      const csvContent =
        '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n')
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.setAttribute('href', url)
      link.setAttribute('download', `leads-mudarcurso-${new Date().toISOString().slice(0, 10)}.csv`)
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      toast({
        title: '🎉 Exportação CSV concluída!',
        description: `${allMatchingLeads.length} leads baixados com sucesso (formato UTF-8 com separador e acentos corretos para Excel/Sheets).`,
      })
    } catch (err: any) {
      console.error('Erro ao exportar CSV:', err)
      toast({
        title: 'Erro na exportação',
        description: 'Não foi possível gerar o arquivo CSV dos leads.',
        variant: 'destructive',
      })
    } finally {
      setExportingCsv(false)
    }
  }

  // Estatísticas calculadas
  const stats = useMemo(() => {
    let faixaCount = 0
    let popupCount = 0
    let withWaCount = 0
    leads.forEach((l) => {
      if (l.source === 'faixa') faixaCount++
      if (l.source === 'popup') popupCount++
      if (l.whatsapp) withWaCount++
    })
    return { faixaCount, popupCount, withWaCount }
  }, [leads])

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Seção */}
      <Surface className="p-5 sm:p-6 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent border border-violet-200/80 dark:border-violet-900/50 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-md">
              <LayoutTemplate className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg sm:text-xl font-black tracking-tight text-foreground">
                  Popups & Captura de Leads
                </h2>
                <Badge className="bg-violet-600 text-white text-[10px] font-black uppercase">
                  Admin Master
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Configure a Faixa de Newsletter e o Popup de Saída, defina páginas de exibição e
                acompanhe a base capturada.
              </p>
            </div>
          </div>

          {/* Abas Superiores */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-violet-100/60 dark:bg-white/5 border border-violet-200/70 dark:border-violet-900 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('leads')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'leads'
                  ? 'bg-white dark:bg-card text-violet-700 dark:text-violet-300 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Leads Capturados ({totalLeads})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('config')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'config'
                  ? 'bg-white dark:bg-card text-violet-700 dark:text-violet-300 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Configurações & Rotas</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('preview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-white dark:bg-card text-violet-700 dark:text-violet-300 shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Visualizar Formatos</span>
            </button>
          </div>
        </div>

        {/* 3 KPIs Rápidos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-violet-100 dark:border-violet-900/50">
          <div className="rounded-xl bg-white/70 dark:bg-card/70 p-3 border border-violet-100 dark:border-violet-900/40">
            <span className="text-[11px] font-bold text-muted-foreground block">Total na Base</span>
            <span className="text-2xl font-black text-violet-700 dark:text-violet-300 block mt-0.5">
              {totalLeads}
            </span>
          </div>
          <div className="rounded-xl bg-white/70 dark:bg-card/70 p-3 border border-violet-100 dark:border-violet-900/40">
            <span className="text-[11px] font-bold text-muted-foreground block">
              Por Origem (Faixa vs Popup)
            </span>
            <span className="text-sm font-extrabold text-foreground block mt-1">
              🟣 Faixa: <strong>{stats.faixaCount}</strong> · 🎁 Popup:{' '}
              <strong>{stats.popupCount}</strong>
            </span>
          </div>
          <div className="rounded-xl bg-white/70 dark:bg-card/70 p-3 border border-violet-100 dark:border-violet-900/40">
            <span className="text-[11px] font-bold text-muted-foreground block">
              Contatos com WhatsApp
            </span>
            <span className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400 block mt-1">
              📞 {stats.withWaCount} números capturados
            </span>
          </div>
        </div>
      </Surface>

      {/* =========================================================
          ABA 1: TABELA DE LEADS CAPTURADOS COM EXPORTAÇÃO CSV
          ========================================================= */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          <Surface className="p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Barra de Busca */}
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder="Buscar por nome, e-mail, telefone..."
                  className="pl-9 text-xs rounded-xl"
                />
              </div>

              {/* Filtros e Ações */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 p-0.5 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-violet-900">
                  <button
                    type="button"
                    onClick={() => setSourceFilter('todos')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      sourceFilter === 'todos'
                        ? 'bg-white dark:bg-card text-violet-700 shadow-xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Todos ({totalLeads})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceFilter('faixa')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      sourceFilter === 'faixa'
                        ? 'bg-white dark:bg-card text-violet-700 shadow-xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Faixa
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceFilter('popup')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      sourceFilter === 'popup'
                        ? 'bg-white dark:bg-card text-violet-700 shadow-xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Popup
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void loadData()}
                  className="rounded-xl text-xs font-bold"
                  title="Atualizar"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingLeads ? 'animate-spin' : ''}`} />
                </Button>

                <Button
                  size="sm"
                  disabled={exportingCsv || loadingLeads}
                  onClick={handleExportCsv}
                  className="gradient-button rounded-xl text-xs font-black gap-1.5 shadow-sm"
                >
                  {exportingCsv ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  <span>{exportingCsv ? 'Exportando...' : 'Exportar CSV'}</span>
                </Button>
              </div>
            </div>

            {/* Tabela de Leads */}
            {loadingLeads ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                <RefreshCw className="mx-auto h-5 w-5 animate-spin text-violet-600 mb-2" />
                Carregando leads capturados...
              </div>
            ) : leads.length === 0 ? (
              <div className="py-8">
                <EmptyState
                  title="Nenhum lead capturado ainda"
                  description="Assim que os visitantes preencherem a Faixa de Newsletter ou o Popup de Saída, os registros aparecerão aqui instantaneamente."
                />
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-violet-100 dark:border-violet-900/40">
                <table className="w-full text-left text-xs">
                  <thead className="bg-violet-50/70 dark:bg-white/5 border-b border-violet-100 dark:border-violet-900/40 text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Lead / Contato</th>
                      <th className="py-3 px-3">Origem</th>
                      <th className="py-3 px-3">Área de Interesse</th>
                      <th className="py-3 px-3">Página / URL</th>
                      <th className="py-3 px-3">UTM / Campanha</th>
                      <th className="py-3 px-3">Data</th>
                      <th className="py-3 px-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-violet-100/60 dark:divide-violet-900/30">
                    {leads.map((lead) => (
                      <tr
                        key={lead.id}
                        className="hover:bg-violet-50/30 dark:hover:bg-white/[0.02] transition"
                      >
                        <td className="py-3 px-4">
                          <div className="space-y-0.5">
                            <span className="font-extrabold text-foreground block">
                              {lead.name || 'Visitante sem nome'}
                            </span>
                            <span className="text-[11px] text-violet-700 dark:text-violet-300 font-mono block">
                              {lead.email}
                            </span>
                            {lead.whatsapp && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block flex items-center gap-1">
                                📞 {lead.whatsapp}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-black uppercase tracking-wider ${
                              lead.source === 'faixa'
                                ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300'
                                : 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/40 dark:text-pink-300'
                            }`}
                          >
                            {lead.source === 'faixa' ? '🟣 Faixa' : '🎁 Popup'}
                          </Badge>
                          {lead.channel && (
                            <span className="block text-[9px] text-muted-foreground mt-0.5 capitalize">
                              Canal: {lead.channel}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3">
                          <span className="font-bold text-foreground">
                            {lead.area_interesse || '—'}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[140px] block">
                            {lead.page || '—'}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="space-y-0.5">
                            {lead.utm_source ? (
                              <span className="text-[10px] font-bold text-violet-700 bg-violet-50 dark:bg-violet-950 px-1.5 py-0.2 rounded block truncate max-w-[120px]">
                                {lead.utm_source}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                            {lead.utm_campaign && (
                              <span className="text-[9px] text-muted-foreground block truncate max-w-[120px]">
                                {lead.utm_campaign}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-muted-foreground text-[11px] whitespace-nowrap">
                          {new Date(lead.created).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>

                        <td className="py-3 px-3 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            disabled={deletingId === lead.id}
                            onClick={() => void handleDeleteLead(lead.id)}
                            className="h-8 w-8 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl"
                            title="Remover lead"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Surface>
        </div>
      )}

      {/* =========================================================
          ABA 2: CONFIGURAÇÕES COMPLETAS DE AMBOS OS FORMATOS
          ========================================================= */}
      {activeTab === 'config' && (
        <div className="space-y-6">
          {/* FORMATO 1: FAIXA DE NEWSLETTER */}
          <Surface className="p-5 sm:p-6 space-y-5 border border-violet-200/80 dark:border-violet-900/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-xl bg-[#a855f7] text-white flex items-center justify-center font-black shadow-sm">
                  1
                </span>
                <div>
                  <h3 className="text-base font-black text-foreground">
                    Formato 1: Faixa / Seção de Newsletter
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Faixa full-width roxa (#a855f7) com chamada à esquerda e formulário à direita.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-muted-foreground">
                  {settings.band_enabled ? 'Ativada no portal' : 'Desativada'}
                </span>
                <Switch
                  checked={settings.band_enabled}
                  onCheckedChange={(val) => setSettings({ ...settings, band_enabled: val })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Título Principal da Faixa
                </label>
                <Input
                  value={settings.band_title}
                  onChange={(e) => setSettings({ ...settings, band_title: e.target.value })}
                  placeholder="Receba os melhores conteúdos sobre Carreiras e Tecnologia."
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Texto do Botão
                </label>
                <Input
                  value={settings.band_button_text}
                  onChange={(e) => setSettings({ ...settings, band_button_text: e.target.value })}
                  placeholder="INSCREVA–SE"
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            {/* Multi-seleção de Rotas onde a Faixa Aparece */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-foreground block">
                Páginas onde a Faixa de Newsletter deve aparecer:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {AVAILABLE_PUBLIC_ROUTES.map((route) => {
                  const isChecked = (settings.band_routes || []).includes(route.path)
                  return (
                    <label
                      key={route.path}
                      onClick={() => toggleBandRoute(route.path)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition select-none ${
                        isChecked
                          ? 'border-violet-500 bg-violet-50/60 dark:bg-violet-950/30 text-violet-900 dark:text-violet-200'
                          : 'border-gray-200 dark:border-violet-900/40 text-muted-foreground hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="rounded text-violet-600 focus:ring-violet-500"
                      />
                      <span className="truncate">{route.label}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          </Surface>

          {/* FORMATO 2: POPUP MODAL (EXIT INTENT / TIMER / SCROLL) */}
          <Surface className="p-5 sm:p-6 space-y-5 border border-violet-200/80 dark:border-violet-900/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white flex items-center justify-center font-black shadow-sm">
                  2
                </span>
                <div>
                  <h3 className="text-base font-black text-foreground">
                    Formato 2: Popup Modal de Saída & Conversão
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Modal centralizado com badge Exclusive, card lilás, abas E-mail/WhatsApp e
                    máscara de telefone.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-bold text-muted-foreground">
                  {settings.popup_enabled ? 'Ativado no portal' : 'Desativado'}
                </span>
                <Switch
                  checked={settings.popup_enabled}
                  onCheckedChange={(val) => setSettings({ ...settings, popup_enabled: val })}
                />
              </div>
            </div>

            {/* Configuração de Gatilho e Frequência */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-violet-50/50 dark:bg-white/5 border border-violet-100 dark:border-violet-900/40">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Gatilho de Disparo
                </label>
                <select
                  value={settings.popup_trigger}
                  onChange={(e) =>
                    setSettings({ ...settings, popup_trigger: e.target.value as PopupTriggerType })
                  }
                  className="w-full h-9 rounded-xl border border-violet-200 bg-background px-3 text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800"
                >
                  <option value="exit_intent">Ao tentar sair da página (Exit Intent)</option>
                  <option value="delay">Após X segundos na página</option>
                  <option value="scroll">Ao rolar X% da página</option>
                </select>
              </div>

              {settings.popup_trigger === 'delay' && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">
                    Tempo de Espera (segundos)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.popup_delay_seconds || 15}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        popup_delay_seconds: Number(e.target.value) || 15,
                      })
                    }
                    className="rounded-xl text-xs h-9"
                  />
                </div>
              )}

              {settings.popup_trigger === 'scroll' && (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">
                    Rolar até (% da página)
                  </label>
                  <Input
                    type="number"
                    min={10}
                    max={95}
                    value={settings.popup_scroll_percent || 50}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        popup_scroll_percent: Number(e.target.value) || 50,
                      })
                    }
                    className="rounded-xl text-xs h-9"
                  />
                </div>
              )}

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Frequência de Exibição
                </label>
                <select
                  value={settings.popup_frequency}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      popup_frequency: e.target.value as PopupFrequencyType,
                    })
                  }
                  className="w-full h-9 rounded-xl border border-violet-200 bg-background px-3 text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-violet-400 dark:border-violet-800"
                >
                  <option value="once_per_visitor">1x por visitante (localStorage)</option>
                  <option value="every_visit">Toda visita / sessão</option>
                </select>
              </div>
            </div>

            {/* Textos Editáveis do Popup */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Badge Superior (Pílula)
                </label>
                <Input
                  value={settings.popup_badge}
                  onChange={(e) => setSettings({ ...settings, popup_badge: e.target.value })}
                  placeholder="🎁 📚 Conteúdo Exclusive"
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Título do Popup
                </label>
                <Input
                  value={settings.popup_title}
                  onChange={(e) => setSettings({ ...settings, popup_title: e.target.value })}
                  placeholder="Não vá embora ainda!"
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Subtítulo do Popup
                </label>
                <Input
                  value={settings.popup_subtitle}
                  onChange={(e) => setSettings({ ...settings, popup_subtitle: e.target.value })}
                  placeholder="Cadastre-se e receba conteúdos exclusivos sobre carreira..."
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Label do Card Interno Lilás
                </label>
                <Input
                  value={settings.popup_card_label}
                  onChange={(e) => setSettings({ ...settings, popup_card_label: e.target.value })}
                  placeholder="MATERIAL EXCLUSIVE"
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Título do Material (Card Lilás)
                </label>
                <Input
                  value={settings.popup_card_title}
                  onChange={(e) => setSettings({ ...settings, popup_card_title: e.target.value })}
                  placeholder="Guia de Carreiras Criativas + Newsletter Semanal"
                  className="rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Texto do Botão
                </label>
                <Input
                  value={settings.popup_button_text}
                  onChange={(e) => setSettings({ ...settings, popup_button_text: e.target.value })}
                  placeholder="Quero Receber →"
                  className="rounded-xl text-xs"
                />
              </div>
            </div>

            {/* Multi-seleção de Rotas onde o Popup Aparece */}
            <div className="space-y-2 pt-2">
              <label className="text-xs font-bold text-foreground block">
                Páginas onde o Popup deve ser acionado:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {AVAILABLE_PUBLIC_ROUTES.map((route) => {
                  const isChecked = (settings.popup_routes || []).includes(route.path)
                  return (
                    <label
                      key={route.path}
                      onClick={() => togglePopupRoute(route.path)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs font-medium cursor-pointer transition select-none ${
                        isChecked
                          ? 'border-pink-500 bg-pink-50/60 dark:bg-pink-950/30 text-pink-900 dark:text-pink-200'
                          : 'border-gray-200 dark:border-violet-900/40 text-muted-foreground hover:bg-gray-50'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}}
                        className="rounded text-pink-600 focus:ring-pink-500"
                      />
                      <span className="truncate">{route.label}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          </Surface>

          {/* Botão Flutuante/Fixo de Salvar */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              size="lg"
              disabled={savingSettings}
              onClick={handleSaveSettings}
              className="gradient-button rounded-2xl text-xs sm:text-sm font-black px-8 shadow-md"
            >
              {savingSettings ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Salvando Alterações...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Salvar Configurações Globais
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* =========================================================
          ABA 3: VISUALIZAR OS FORMATOS EM TEMPO REAL
          ========================================================= */}
      {activeTab === 'preview' && (
        <div className="space-y-6">
          <Surface className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">
                  Visualização do Formato 1: Faixa de Newsletter
                </h3>
                <p className="text-xs text-muted-foreground">
                  Abaixo está a renderização real de como ela aparece nas páginas configuradas.
                </p>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border border-violet-200">
              <NewsletterBand forceShow />
            </div>
          </Surface>

          <Surface className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black">Visualização do Formato 2: Popup Modal</h3>
                <p className="text-xs text-muted-foreground">
                  Clique no botão abaixo para abrir a prévia interativa do popup com os dados
                  atuais.
                </p>
              </div>
              <Button
                onClick={() => setPreviewPopup(true)}
                className="gradient-button rounded-xl text-xs font-black shadow-sm"
              >
                Abrir Popup de Teste
              </Button>
            </div>
            {previewPopup && <ExitIntentPopup forceShow onClose={() => setPreviewPopup(false)} />}
          </Surface>
        </div>
      )}
    </div>
  )
}

export default AdminLeadCapturePanel
