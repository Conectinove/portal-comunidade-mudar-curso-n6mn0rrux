import React, { useState, useEffect } from 'react'
import {
  Webhook,
  CheckCircle2,
  AlertCircle,
  Send,
  Plus,
  Trash2,
  RefreshCw,
  Sliders,
  ExternalLink,
  ShieldCheck,
  Check,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useToast } from '@/hooks/use-toast'
import {
  listCrmIntegrations,
  saveCrmIntegration,
  deleteCrmIntegration,
  sendTestLeadToCrm,
  type CrmIntegration,
} from '@/services/crmIntegrationService'

const AVAILABLE_EVENTS = [
  { key: 'lead_novo', label: 'Novo Lead', desc: 'Disparado ao captar qualquer lead' },
  {
    key: 'lead_qualificado',
    label: 'Lead Qualificado (Score ≥ 70)',
    desc: 'Leads quentes ou muito quentes',
  },
  { key: 'venda', label: 'Venda Iniciada', desc: 'Ao abrir checkout ou gerar pedido' },
  { key: 'matricula', label: 'Matrícula Paga', desc: 'Ao confirmar pagamento do curso (R$ 497)' },
]

export const CrmIntegrationCard: React.FC = () => {
  const { toast } = useToast()
  const [integrations, setIntegrations] = useState<CrmIntegration[]>([])
  const [loading, setLoading] = useState(true)
  const [testingId, setTestingId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Formulário do modal
  const [form, setForm] = useState<Partial<CrmIntegration>>({
    name: '',
    provider: 'webhook',
    endpoint_url: '',
    api_key_hint: '',
    auth_header_name: 'Authorization',
    auth_header_prefix: 'Bearer',
    active: true,
    events_enabled: ['lead_novo', 'lead_qualificado', 'venda', 'matricula'],
    mask_phone: false,
  })
  const [testApiKey, setTestApiKey] = useState('')

  const loadIntegrations = async () => {
    setLoading(true)
    try {
      const data = await listCrmIntegrations()
      setIntegrations(data)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar integrações CRM',
        description: err?.message || 'Falha de conexão',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadIntegrations()
  }, [])

  const handleOpenEdit = (item?: CrmIntegration) => {
    if (item) {
      setForm({
        ...item,
        events_enabled: Array.isArray(item.events_enabled) ? item.events_enabled : [],
      })
    } else {
      setForm({
        name: 'Webhook CRM Comercial',
        provider: 'webhook',
        endpoint_url: '',
        api_key_hint: '',
        auth_header_name: 'Authorization',
        auth_header_prefix: 'Bearer',
        active: true,
        events_enabled: ['lead_novo', 'lead_qualificado', 'venda', 'matricula'],
        mask_phone: false,
      })
    }
    setTestApiKey('')
    setModalOpen(true)
  }

  const handleSave = async () => {
    if (!form.name || !form.endpoint_url) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Nome e URL do Webhook são obrigatórios.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      await saveCrmIntegration(form)
      toast({
        title: 'Integração CRM salva com sucesso!',
        description: 'Os eventos configurados serão enviados para o webhook.',
      })
      setModalOpen(false)
      loadIntegrations()
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar integração',
        description: err?.message || 'Falha ao salvar no banco',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente remover esta integração de CRM?')) return
    try {
      await deleteCrmIntegration(id)
      toast({ title: 'Integração removida' })
      loadIntegrations()
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message,
        variant: 'destructive',
      })
    }
  }

  const handleToggleActive = async (item: CrmIntegration, active: boolean) => {
    try {
      await saveCrmIntegration({ ...item, active })
      setIntegrations((prev) => prev.map((i) => (i.id === item.id ? { ...i, active } : i)))
      toast({
        title: active ? 'Integração ativada' : 'Integração desativada',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao alterar status',
        description: err?.message,
        variant: 'destructive',
      })
    }
  }

  const handleSendTestLead = async (item: CrmIntegration) => {
    setTestingId(item.id)
    try {
      const res = await sendTestLeadToCrm(item.id)
      const firstRes = res.results?.[0]
      if (firstRes?.success) {
        toast({
          title: 'Lead de teste enviado com sucesso! 🚀',
          description: `O CRM em ${item.endpoint_url} respondeu com código HTTP ${firstRes.status_code}.`,
        })
      } else {
        toast({
          title: 'CRM respondeu com erro ou rejeitou',
          description: firstRes?.error || 'Verifique o endpoint e os cabeçalhos de autenticação.',
          variant: 'destructive',
        })
      }
      loadIntegrations()
    } catch (err: any) {
      toast({
        title: 'Falha ao enviar lead de teste',
        description: err?.message || 'Erro de rede',
        variant: 'destructive',
      })
    } finally {
      setTestingId(null)
    }
  }

  const toggleEventInForm = (eventKey: string) => {
    const current = form.events_enabled || []
    if (current.includes(eventKey)) {
      setForm({ ...form, events_enabled: current.filter((k) => k !== eventKey) })
    } else {
      setForm({ ...form, events_enabled: [...current, eventKey] })
    }
  }

  return (
    <Card className="border-violet-200 dark:border-violet-900 shadow-sm">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-violet-600 text-white shadow-sm">
              <Webhook className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-black tracking-tight">
                Integração CRM Externo (Webhooks Universais)
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Conecte o Portal Comunidade MudarCurso com qualquer CRM que aceite Webhooks (RD
                Station, HubSpot, Pipedrive, ActiveCampaign e ferramentas próprias).
              </CardDescription>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={loadIntegrations}
            disabled={loading}
            className="text-xs gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Button
            size="sm"
            onClick={() => handleOpenEdit()}
            className="gradient-button text-xs font-bold gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Nova Conexão CRM
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        {integrations.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-dashed border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20">
            <Webhook className="w-10 h-10 mx-auto text-violet-400 mb-2" />
            <h4 className="font-bold text-sm text-foreground">Nenhum CRM conectado ainda</h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4">
              Configure a URL do Webhook do seu CRM para que novos leads, leads quentes e matrículas
              sejam sincronizados automaticamente.
            </p>
            <Button
              size="sm"
              onClick={() => handleOpenEdit()}
              className="gradient-button text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Configurar Primeiro CRM
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {integrations.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 rounded-2xl border border-violet-100 dark:border-violet-900 bg-card hover:border-violet-300 dark:hover:border-violet-700 transition-all shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-sm text-foreground">{item.name}</span>
                      <Badge
                        variant={item.active ? 'default' : 'secondary'}
                        className={`text-[10px] font-bold ${
                          item.active
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {item.active ? '● Conectado' : '○ Desconectado'}
                      </Badge>
                      {item.mask_phone && (
                        <Badge
                          variant="outline"
                          className="text-[10px] text-amber-700 dark:text-amber-300 border-amber-300"
                        >
                          WhatsApp Mascarado
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs font-mono text-muted-foreground break-all flex items-center gap-1.5">
                      <ExternalLink className="w-3 h-3 shrink-0 text-violet-500" />
                      <span>{item.endpoint_url}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-2 mr-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.active ? 'Ativo' : 'Pausado'}
                      </span>
                      <Switch
                        checked={item.active}
                        onCheckedChange={(checked) => handleToggleActive(item, checked)}
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={testingId === item.id}
                      onClick={() => handleSendTestLead(item)}
                      className="text-xs font-bold gap-1.5 border-violet-200 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                    >
                      <Send
                        className={`w-3.5 h-3.5 ${testingId === item.id ? 'animate-bounce' : ''}`}
                      />
                      Enviar lead de teste
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleOpenEdit(item)}
                      className="text-xs h-8 px-2"
                      title="Editar parâmetros"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(item.id)}
                      className="text-xs h-8 px-2 text-destructive hover:bg-destructive/10"
                      title="Remover integração"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs">
                  <div>
                    <span className="text-[11px] text-muted-foreground block font-medium">
                      Eventos Ativos
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {item.events_enabled.map((ev) => (
                        <span
                          key={ev}
                          className="px-1.5 py-0.5 rounded bg-violet-100/70 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[10px] font-bold"
                        >
                          {ev.replace('_', ' ')}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] text-muted-foreground block font-medium">
                      Estatísticas de Disparo
                    </span>
                    <div className="flex items-center gap-3 mt-1 font-mono text-xs">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {item.success_count || 0} sucessos
                      </span>
                      <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> {item.error_count || 0} falhas
                      </span>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] text-muted-foreground block font-medium">
                      Última Sincronização
                    </span>
                    <div className="mt-1 text-[11px] text-foreground">
                      {item.last_sync_at ? (
                        <span>
                          {new Date(item.last_sync_at).toLocaleString('pt-BR')} ·{' '}
                          <strong
                            className={
                              item.last_sync_status === 'success'
                                ? 'text-emerald-600'
                                : 'text-rose-600'
                            }
                          >
                            {item.last_sync_status === 'success' ? 'Sucesso' : 'Falha'}
                          </strong>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Ainda não sincronizado</span>
                      )}
                      {item.last_sync_message && (
                        <p className="text-[10px] text-muted-foreground truncate mt-0.5 font-mono">
                          {item.last_sync_message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Modal de Configuração de Conexão */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Webhook className="w-5 h-5 text-violet-600" />
              {form.id ? 'Editar Integração CRM' : 'Nova Conexão com CRM'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Nome da Integração</Label>
              <Input
                placeholder="Ex: RD Station Marketing, HubSpot Leads ou Webhook Zapier"
                value={form.name || ''}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">URL do Webhook do CRM</Label>
              <Input
                placeholder="https://api.crm.com/v1/leads/webhook"
                value={form.endpoint_url || ''}
                onChange={(e) => setForm({ ...form, endpoint_url: e.target.value })}
                className="h-9 text-xs font-mono"
              />
              <p className="text-[11px] text-muted-foreground">
                Cole a URL pública onde seu CRM recebe requisições HTTP POST.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Header de Autenticação (opcional)</Label>
                <Input
                  placeholder="Authorization"
                  value={form.auth_header_name || ''}
                  onChange={(e) => setForm({ ...form, auth_header_name: e.target.value })}
                  className="h-9 text-xs font-mono"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Prefixo do Token (opcional)</Label>
                <Input
                  placeholder="Bearer, Token ou vazio"
                  value={form.auth_header_prefix || ''}
                  onChange={(e) => setForm({ ...form, auth_header_prefix: e.target.value })}
                  className="h-9 text-xs font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold">Dica da Chave / Secret Hint</Label>
              <Input
                placeholder="Ex: ****9a4b (a chave real fica em segurança no backend)"
                value={form.api_key_hint || ''}
                onChange={(e) => setForm({ ...form, api_key_hint: e.target.value })}
                className="h-9 text-xs font-mono"
              />
              <p className="text-[10px] text-muted-foreground">
                Por segurança, o token real do webhook pode ser configurado na variável de ambiente{' '}
                <code className="text-violet-600 font-mono">CRM_API_KEY</code>.
              </p>
            </div>

            <div className="space-y-2 pt-1 border-t">
              <Label className="text-xs font-bold">Eventos que acionam o envio ao CRM:</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {AVAILABLE_EVENTS.map((ev) => {
                  const isChecked = (form.events_enabled || []).includes(ev.key)
                  return (
                    <div
                      key={ev.key}
                      onClick={() => toggleEventInForm(ev.key)}
                      className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2 ${
                        isChecked
                          ? 'border-violet-500 bg-violet-50/60 dark:bg-violet-950/30'
                          : 'border-border bg-card opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border text-white ${
                          isChecked ? 'bg-violet-600 border-violet-600' : 'border-muted-foreground'
                        }`}
                      >
                        {isChecked && <Check className="w-3 h-3" />}
                      </div>
                      <div className="space-y-0.5">
                        <strong className="block text-xs font-bold text-foreground">
                          {ev.label}
                        </strong>
                        <span className="text-[10px] text-muted-foreground block leading-tight">
                          {ev.desc}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border bg-muted/20">
              <div className="space-y-0.5">
                <strong className="text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-violet-600" />
                  Privacidade: Mascarar WhatsApp no payload
                </strong>
                <p className="text-[10px] text-muted-foreground">
                  Quando ativo, envia o formato (XX) 9****-**12 no webhook em vez do número
                  completo.
                </p>
              </div>
              <Switch
                checked={form.mask_phone || false}
                onCheckedChange={(mask_phone) => setForm({ ...form, mask_phone })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setModalOpen(false)}
              disabled={saving}
              className="text-xs"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="gradient-button text-xs font-bold"
            >
              {saving ? 'Salvando...' : 'Salvar Integração'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export default CrmIntegrationCard
