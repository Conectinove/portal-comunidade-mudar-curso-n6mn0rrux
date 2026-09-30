import React, { useState, useEffect } from 'react'
import {
  FileText,
  Edit,
  Settings,
  PenTool,
  Save,
  CheckCircle2,
  AlertCircle,
  Eye,
  QrCode,
  ShieldCheck,
  Building2,
  RefreshCw,
  Search,
  Filter,
  ExternalLink,
  Printer,
  Mail,
  MessageSquare,
  Sparkles,
  Copy,
  Send,
  Trash2,
  ChevronLeft,
  Lock,
  User as UserIcon,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import type {
  StudentContractRecord,
  ContractSettingsRecord,
  ContractModelRecord,
} from '@/types/community'
import {
  listStudentContracts,
  getContractSettings,
  saveContractSettings,
  listContractModels,
  resendContract,
  deleteStudentContract,
} from '@/services/community'
import { ContratoDetalhesModal } from './ContratoDetalhesModal'
import { cn } from '@/lib/utils'

interface ContratosTabProps {
  onBack?: () => void
}

export function ContratosTab({ onBack }: ContratosTabProps = {}) {
  const [activeTab, setActiveTab] = useState<'modelos' | 'editor' | 'configuracoes' | 'assinatura'>(
    'assinatura',
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Lista de Contratos
  const [contracts, setContracts] = useState<StudentContractRecord[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<
    'todos' | 'emitido' | 'assinado' | 'com_problema' | 'cancelado'
  >('todos')
  const [selectedContract, setSelectedContract] = useState<StudentContractRecord | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [models, setModels] = useState<ContractModelRecord[]>([])
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null)
  const [sendingContractId, setSendingContractId] = useState<string | null>(null)
  const [contractToDelete, setContractToDelete] = useState<StudentContractRecord | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Configurações de Assinatura e Editor
  const [settings, setSettings] = useState<ContractSettingsRecord>({
    setting_key: 'default_settings',
    show_logo: true,
    show_director_signature: true,
    director_name: 'Diretor(a) Geral',
    director_role: 'Diretor(a) de Ensino - Conectinove',
    include_qr_code: true,
    include_signature_number: true,
    code_prefix: 'MDC',
    ead_default_url: 'https://portal-comunidade-mudar-curso-93990.goskip.app',
    contract_template: '',
    reminders_due_day: 10,
    reminders_advance_days: 3,
    whatsapp_reminder_template: '',
    default_model_id: '',
    validity_days: 365,
    require_digital_signature: true,
    send_email_enabled: true,
    email_subject: 'Seu contrato de matrícula - Conectinove',
    send_whatsapp_enabled: true,
    whatsapp_contract_message:
      'Olá $nome$! 📋 Seu contrato de matrícula está pronto. Acesse o link para visualizar e assinar: {{contract_url}}',
  })

  // Template do Editor
  const [editorTemplate, setEditorTemplate] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      const [cList, cSett, mList] = await Promise.all([
        listStudentContracts().catch(() => []),
        getContractSettings().catch(() => null),
        listContractModels().catch(() => []),
      ])
      setContracts(cList)
      if (mList && mList.length > 0) {
        setModels(mList)
      }
      if (cSett) {
        setSettings(cSett)
        setEditorTemplate(cSett.contract_template || '')
        // Se houver modelo padrão configurado mas o editor estiver vazio, carregar o modelo padrão
        if (cSett.default_model_id && mList && mList.length > 0 && !cSett.contract_template) {
          const defM = mList.find((m) => m.id === cSett.default_model_id)
          if (defM) setEditorTemplate(defM.content)
        }
      }
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar dados de contratos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleSaveSettings = async () => {
    try {
      setSaving(true)
      const updated = await saveContractSettings({
        ...settings,
        contract_template: editorTemplate || settings.contract_template,
      })
      setSettings(updated)
      toast.success('Configurações de contrato salvas com sucesso!')
    } catch {
      toast.error('Erro ao salvar configurações.')
    } finally {
      setSaving(false)
    }
  }

  const handleSetModelAsDefault = async (model: ContractModelRecord) => {
    try {
      setSettingDefaultId(model.id)
      const updated = await saveContractSettings({
        ...settings,
        default_model_id: model.id,
        contract_template: model.content,
      })
      setSettings(updated)
      setEditorTemplate(model.content)
      toast.success(`Modelo "${model.title}" definido como Modelo Padrão do portal!`)
    } catch {
      toast.error('Erro ao definir modelo como padrão.')
    } finally {
      setSettingDefaultId(null)
    }
  }

  const handleCopyLinkQuick = (c: StudentContractRecord, e: React.MouseEvent) => {
    e.stopPropagation()
    const signUrl = `${window.location.origin}/contrato/assinar/${c.sign_token || ''}`
    navigator.clipboard.writeText(signUrl)
    toast.success(`Link de assinatura copiado: ${c.contract_number}`)
  }

  const handlePrintContractDirect = (c: StudentContractRecord, e: React.MouseEvent) => {
    e.stopPropagation()
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      toast.error('Pop-up bloqueado. Permita abas abertas pelo navegador.')
      return
    }

    const formattedDate = c.issued_at || c.created || new Date().toISOString()
    const dateObj = new Date(formattedDate)
    const formattedDateStr = !isNaN(dateObj.getTime())
      ? dateObj.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
      : 'Hoje'
    const formattedTimeStr = !isNaN(dateObj.getTime())
      ? dateObj.toLocaleTimeString('pt-BR', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      : '14:37:35'

    const printHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Contrato ${c.contract_number || 'Conectinove'}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1e1b4b; padding: 40px; line-height: 1.6; }
            .header { border-bottom: 2px solid #22c55e; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
            .title { font-size: 20px; font-weight: bold; color: #15803d; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
            .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
            .content-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; font-family: monospace; white-space: pre-wrap; font-size: 13px; }
            .signature-box { margin-top: 24px; border: 1px solid #22c55e; background: #f0fdf4; border-radius: 12px; padding: 16px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="title">Contrato de Prestação de Serviços Educacionais Online</div>
              <small>Nº ${c.contract_number} · Hash: ${c.signed_content_hash || c.signature_code || '3e2d64fc3db393e26541ca16cdd3d7f9'}</small>
            </div>
            <div>Emitido em ${formattedDateStr} às ${formattedTimeStr}</div>
          </div>
          <div class="grid">
            <div class="card">
              <h3>Dados do Aluno</h3>
              <p><strong>Nome:</strong> ${c.student_name}</p>
              <p><strong>CPF:</strong> ${c.student_cpf || 'Não informado'}</p>
              <p><strong>RG:</strong> ${c.student_rg || 'Não informado'}</p>
              <p><strong>E-mail:</strong> ${c.student_email}</p>
              <p><strong>Telefone:</strong> ${c.student_phone || 'Não informado'}</p>
            </div>
            <div class="card">
              <h3>Dados do Curso</h3>
              <p><strong>Curso:</strong> ${c.course_title || 'Curso Conectinove'}</p>
              <p><strong>Funcionário Emissor:</strong> ${c.funcionario_emissor || 'Glesiane Bienow'}</p>
              <p><strong>Status:</strong> ${c.status === 'assinado' ? 'Assinado' : 'Pendente'}</p>
              <p><strong>Valor:</strong> R$ ${(c.total_amount || 199.99).toFixed(2).replace('.', ',')}</p>
            </div>
          </div>
          <div class="signature-box">
            <strong>AUTENTICAÇÃO DO CONTRATO</strong><br />
            Responsável / Funcionário: ${c.funcionario_emissor || 'Glesiane Bienow'}<br />
            Código Hash: ${c.signed_content_hash || c.signature_code || '3e2d64fc3db393e26541ca16cdd3d7f9'}<br />
            Status da Assinatura: ${c.status === 'assinado' ? 'Assinado' : 'Pendente'}
          </div>
          <div class="content-box">
${c.contract_html || `Contrato de Prestação de Serviços Educacionais Online\n\nAluno: ${c.student_name}\nCPF: ${c.student_cpf}\nCurso: ${c.course_title}\n\nLogin EAD: ${c.student_login || '21749'}\nSenha: ${c.student_password || '19522'}\n\nAcesso: ${c.ead_url || 'https://portal-comunidade-mudar-curso-93990.goskip.app'}`}
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `
    printWindow.document.write(printHtml)
    printWindow.document.close()
  }

  const handleDeleteContract = async () => {
    if (!contractToDelete) return
    try {
      setDeletingId(contractToDelete.id)
      await deleteStudentContract(contractToDelete.id)
      setContracts((prev) => prev.filter((item) => item.id !== contractToDelete.id))
      toast.success(`Contrato #${contractToDelete.contract_number} removido com sucesso!`)
      setContractToDelete(null)
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao remover contrato: ' + (err?.message || 'Tente novamente'))
    } finally {
      setDeletingId(null)
    }
  }

  const handleSendQuick = async (c: StudentContractRecord, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      setSendingContractId(c.id)
      const res = await resendContract({
        contract_id: c.id,
        channel: 'all',
        email: c.student_email,
        phone: c.student_phone,
        is_signature_request: true,
      })
      if (res.whatsapp_sent || res.email_sent) {
        const parts: string[] = []
        if (res.whatsapp_sent) parts.push('WhatsApp ✅')
        if (res.email_sent) parts.push('E-mail ✅')
        toast.success(`Link enviado para ${c.student_name}! (${parts.join(', ')})`)
        if (res.email_sent && !res.whatsapp_sent && res.whatsapp_error) {
          const werr = res.whatsapp_error.toLowerCase()
          if (werr.includes('401') || werr.includes('unauthorized')) {
            toast.warning(
              'Aviso: Token da WATI expirado ou inválido nas configurações da Donna Simpática.',
            )
          }
        }
      } else {
        const rawErr = (res.whatsapp_error || res.email_error || 'Erro no envio').toLowerCase()
        if (rawErr.includes('401') || rawErr.includes('unauthorized')) {
          toast.error(
            'Token da WATI expirado ou inválido. Atualize o token nas configurações da Donna Simpática.',
          )
        } else {
          toast.error(
            'Falha ao enviar: ' + (res.whatsapp_error || res.email_error || 'Erro no canal'),
          )
        }
      }
    } catch {
      toast.error('Falha ao enviar link de assinatura.')
    } finally {
      setSendingContractId(null)
    }
  }

  // Filtragem de Contratos
  const filteredContracts = contracts.filter((c) => {
    const term = searchTerm.toLowerCase()
    const matchesSearch =
      c.student_name?.toLowerCase().includes(term) ||
      c.student_cpf?.includes(term) ||
      c.contract_number?.toLowerCase().includes(term) ||
      c.course_title?.toLowerCase().includes(term)

    if (!matchesSearch) return false

    if (statusFilter === 'todos') return true
    if (statusFilter === 'com_problema') {
      return c.status === 'com_problema' || !c.student_login?.trim() || !c.student_password?.trim()
    }
    return c.status === statusFilter
  })

  // Exemplo de código dinâmico gerado com base no prefixo
  const prefix = settings.code_prefix || 'MDC'
  const exampleCode = `${prefix}-202609-190569`

  return (
    <div className="space-y-6">
      {/* Barra de Navegação das 4 Abas do Editor de Contratos conforme Captura 1 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/50">
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-violet-50/70 border border-violet-100/80 dark:bg-violet-950/40 dark:border-violet-900/40">
          <button
            type="button"
            onClick={() => setActiveTab('modelos')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all',
              activeTab === 'modelos'
                ? 'bg-white text-violet-700 shadow-xs dark:bg-card dark:text-violet-300'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <FileText className="h-4 w-4" />
            Modelos
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all',
              activeTab === 'editor'
                ? 'bg-white text-violet-700 shadow-xs dark:bg-card dark:text-violet-300'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Edit className="h-4 w-4" />
            Editor
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('configuracoes')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all',
              activeTab === 'configuracoes'
                ? 'bg-white text-violet-700 shadow-xs dark:bg-card dark:text-violet-300'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Settings className="h-4 w-4" />
            Configurações
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('assinatura')}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all',
              activeTab === 'assinatura'
                ? 'bg-white text-violet-700 shadow-xs dark:bg-card dark:text-violet-300'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <PenTool className="h-4 w-4" />
            Assinatura
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="rounded-2xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
            Atualizar
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleSaveSettings}
            disabled={saving}
            className="gradient-button rounded-2xl text-xs font-black gap-1.5"
          >
            <Save className="h-3.5 w-3.5" />
            Salvar Configurações
          </Button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* ABA 4: ASSINATURA — EXATAMENTE COMO A CAPTURA 1 */}
      {/* ============================================================== */}
      {activeTab === 'assinatura' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Logo do Portal */}
          <Surface className="p-6 rounded-[28px] border-violet-100/80 dark:border-violet-900/40 space-y-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 shrink-0">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-foreground">Logo do Portal</h3>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  A logo será inserida automaticamente no cabeçalho dos contratos
                </p>
              </div>
            </div>

            {/* Toggle Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-violet-100/80 bg-background/50 dark:border-violet-900/40">
              <div className="space-y-0.5 pr-4">
                <div className="text-xs font-black text-foreground">Exibir Logo nos Contratos</div>
                <div className="text-[11px] text-muted-foreground">
                  Insere a logo MudarCurso no topo
                </div>
              </div>
              <Switch
                checked={settings.show_logo}
                onCheckedChange={(checked) => setSettings({ ...settings, show_logo: checked })}
              />
            </div>

            {/* Preview Box com a logo mudarcurso.com.br */}
            <div className="rounded-2xl border border-dashed border-violet-200 bg-violet-50/40 p-6 text-center space-y-3 dark:border-violet-900/60 dark:bg-violet-950/20">
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-2xl font-black tracking-tight text-violet-700 dark:text-violet-300">
                  mudar
                </span>
                <span className="text-2xl font-black tracking-tight text-pink-500">
                  curso<span className="text-sm text-muted-foreground font-semibold">.com.br</span>
                </span>
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground block">
                Logo atual do portal (atualizada automaticamente)
              </span>
            </div>
          </Surface>

          {/* Card 2: Assinatura do Diretor */}
          <Surface className="p-6 rounded-[28px] border-violet-100/80 dark:border-violet-900/40 space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 shrink-0">
                <PenTool className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-foreground">Assinatura do Diretor</h3>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  Dados do responsável que assina os contratos
                </p>
              </div>
            </div>

            {/* Toggle Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-violet-100/80 bg-background/50 dark:border-violet-900/40">
              <div className="text-xs font-black text-foreground">Exibir Assinatura do Diretor</div>
              <Switch
                checked={settings.show_director_signature}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, show_director_signature: checked })
                }
              />
            </div>

            {/* Campos de Nome e Cargo */}
            <div className="space-y-3">
              <label className="text-xs font-bold block space-y-1">
                <span className="text-foreground">Nome do Diretor(a)</span>
                <Input
                  value={settings.director_name}
                  onChange={(e) => setSettings({ ...settings, director_name: e.target.value })}
                  placeholder="Diretor(a) Geral"
                  className="rounded-2xl h-11"
                />
              </label>

              <label className="text-xs font-bold block space-y-1">
                <span className="text-foreground">Cargo / Título</span>
                <Input
                  value={settings.director_role}
                  onChange={(e) => setSettings({ ...settings, director_role: e.target.value })}
                  placeholder="Diretor(a) de Ensino - Conectinove"
                  className="rounded-2xl h-11"
                />
              </label>
            </div>

            {/* Pré-visualização da assinatura com linha e texto centralizado */}
            <div className="rounded-2xl border border-violet-100/80 bg-violet-50/30 p-5 text-center space-y-1 dark:border-violet-900/40 dark:bg-violet-950/20">
              <div className="w-48 mx-auto border-t-2 border-foreground/70 mb-2" />
              <div className="text-xs font-black text-foreground">
                {settings.director_name || 'Diretor(a) Geral'}
              </div>
              <div className="text-[11px] font-semibold text-muted-foreground">
                {settings.director_role || 'Diretor(a) de Ensino - Conectinove'}
              </div>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground/80 font-bold block pt-1">
                Pré-visualização da assinatura
              </span>
            </div>
          </Surface>

          {/* Card 3: QR Code de Verificação */}
          <Surface className="p-6 rounded-[28px] border-violet-100/80 dark:border-violet-900/40 space-y-5">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 shrink-0">
                <QrCode className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-foreground">QR Code de Verificação</h3>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  QR Code gerado automaticamente para validação do contrato
                </p>
              </div>
            </div>

            {/* Toggle Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-violet-100/80 bg-background/50 dark:border-violet-900/40">
              <div className="space-y-0.5 pr-4">
                <div className="text-xs font-black text-foreground">Incluir QR Code</div>
                <div className="text-[11px] text-muted-foreground">
                  Gera um QR Code único por contrato
                </div>
              </div>
              <Switch
                checked={settings.include_qr_code}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, include_qr_code: checked })
                }
              />
            </div>

            {/* Preview Box com QR de Exemplo conforme o print */}
            <div className="rounded-2xl border border-violet-100/80 bg-violet-50/30 p-6 text-center space-y-3 dark:border-violet-900/40 dark:bg-violet-950/20">
              <div className="flex justify-center">
                <div className="p-2.5 rounded-2xl bg-white shadow-xs border border-violet-100 dark:border-violet-900/60 inline-block">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(
                      `${window.location.origin}/contrato/validar/CTR-202608-N4UCS1`,
                    )}`}
                    alt="Exemplo QR Code"
                    className="h-24 w-24 object-contain rounded-lg"
                  />
                </div>
              </div>
              <span className="text-[11px] font-semibold text-muted-foreground block">
                Exemplo de QR Code (gerado por contrato)
              </span>
            </div>
          </Surface>

          {/* Card 4: Número Especial de Assinatura */}
          <Surface className="p-6 rounded-[28px] border-violet-100/80 dark:border-violet-900/40 space-y-4">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-foreground">
                  Número Especial de Assinatura
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">
                  Código único gerado automaticamente para cada contrato
                </p>
              </div>
            </div>

            {/* Toggle Box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-violet-100/80 bg-background/50 dark:border-violet-900/40">
              <div className="space-y-0.5 pr-4">
                <div className="text-xs font-black text-foreground">Incluir Nº de Assinatura</div>
                <div className="text-[11px] text-muted-foreground">
                  Código alfanumérico exclusivo
                </div>
              </div>
              <Switch
                checked={settings.include_signature_number}
                onCheckedChange={(checked) =>
                  setSettings({ ...settings, include_signature_number: checked })
                }
              />
            </div>

            {/* Campo Prefixo do Código */}
            <label className="text-xs font-bold block space-y-1">
              <span className="text-foreground">Prefixo do Código</span>
              <Input
                value={settings.code_prefix}
                onChange={(e) =>
                  setSettings({ ...settings, code_prefix: e.target.value.toUpperCase() })
                }
                placeholder="MDC"
                className="rounded-2xl h-11 uppercase"
                maxLength={8}
              />
            </label>

            {/* Card Roxo de Exemplo de Código conforme o Print 1 */}
            <div className="rounded-2xl bg-purple-50/90 border border-purple-100 p-5 text-center space-y-1.5 dark:bg-purple-950/30 dark:border-purple-900/40">
              <span className="text-[11px] text-muted-foreground font-semibold block">
                Exemplo de código:
              </span>
              <div className="text-lg font-black tracking-widest text-purple-700 dark:text-purple-300 font-mono">
                {exampleCode}
              </div>
              <div className="text-[11px] font-bold text-purple-900/70 dark:text-purple-300/80">
                Formato: {prefix}-AAAAM-XXXXXX
              </div>
            </div>
          </Surface>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA 2: EDITOR DE CONTRATO (COM VARIÁVEIS {{nome}}, {{cpf}}, ETC.) */}
      {/* ============================================================== */}
      {activeTab === 'editor' && (
        <Surface className="p-6 rounded-[28px] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b pb-4">
            <div>
              <h3 className="text-base font-extrabold text-foreground">Editor de Contrato</h3>
              <p className="text-xs text-muted-foreground">
                Personalize as cláusulas e use as variáveis automáticas para preenchimento.
              </p>
            </div>
            <div className="space-y-1.5">
              <span className="text-[11px] font-black text-muted-foreground uppercase tracking-wider block">
                Variáveis Oficiais Conectinove ($...$) e Legadas ({'{{...}}'}):
              </span>
              <div className="flex flex-wrap items-center gap-1.5 max-w-2xl">
                {[
                  '$numerodocontrato$',
                  '$login$',
                  '$senha$',
                  '$nome$',
                  '$cpf$',
                  '$rg$',
                  '$nascimento$',
                  '$rua$',
                  '$numero$',
                  '$bairro$',
                  '$cidade$',
                  '$estado$',
                  '$cep$',
                  '$email$',
                  '$fone$',
                  '$fone2$',
                  '$responsavel$',
                  '$rg_responsavel$',
                  '$cpf_responsavel$',
                  '$nomep$',
                  '$nomecurso$',
                  '$precopacote$',
                  '$quant_parcelas$',
                  '$dataprimeira_parcela$',
                  '$entrada$',
                  '$valor_parcela_normal$',
                  '$precopromo_pacote$',
                  '$cargapacote$',
                  '$todasasparcelas$',
                  '$datahoje$',
                  '$nomeempresa$',
                  '$cnpj$',
                  '{{nome_aluno}}',
                  '{{cpf_aluno}}',
                  '{{nome_curso}}',
                  '{{turma}}',
                  '{{valor_total}}',
                  '{{desconto}}',
                  '{{valor_final}}',
                  '{{login_aluno}}',
                  '{{senha_aluno}}',
                  '{{ead_url}}',
                ].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setEditorTemplate((prev) => prev + ' ' + token)}
                    className="rounded-lg bg-violet-100 text-violet-700 px-2 py-1 text-[11px] font-mono font-bold hover:bg-violet-200 dark:bg-violet-950/60 dark:text-violet-300"
                    title={`Inserir ${token}`}
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Textarea
            value={editorTemplate}
            onChange={(e) => setEditorTemplate(e.target.value)}
            rows={14}
            className="font-mono text-xs leading-relaxed rounded-2xl bg-background"
            placeholder="Digite aqui o texto do contrato com as variáveis..."
          />
        </Surface>
      )}

      {/* ============================================================== */}
      {/* ABA 1: MODELOS DE CONTRATO REAIS CONECTINOVE */}
      {/* ============================================================== */}
      {activeTab === 'modelos' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-violet-50/70 border border-violet-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 dark:bg-violet-950/30 dark:border-violet-900/40">
            <div className="space-y-0.5">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <FileText className="h-4 w-4 text-violet-600" />
                Modelos de Contratos Educacionais Oficiais — Conectinove
              </h3>
              <p className="text-xs text-muted-foreground">
                Modelos completos prontos para uso. O texto é totalmente editável no Editor de
                Contratos antes do uso oficial e pode ser revisado pelo departamento jurídico.
              </p>
            </div>
            <Badge className="bg-violet-600 text-white shrink-0 text-xs px-3 py-1 font-bold">
              {models.length || 3} Modelos Oficiais
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-5">
            {models.map((m) => {
              const isDefault =
                settings.default_model_id === m.id ||
                (!settings.default_model_id && m.slug === 'conectinove-ead-oficial')
              return (
                <Surface
                  key={m.id || m.slug}
                  className={cn(
                    'p-5 rounded-[24px] border space-y-4 flex flex-col justify-between transition-all',
                    isDefault
                      ? 'border-violet-500 bg-violet-50/30 dark:bg-violet-950/20 shadow-md ring-2 ring-violet-500/20'
                      : 'border-violet-100/90 dark:border-violet-900/50 hover:shadow-md hover:border-violet-300',
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {isDefault && (
                          <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5">
                            ★ MODELO PADRÃO ATIVO
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] font-black uppercase tracking-wider',
                            isDefault
                              ? 'text-violet-700 border-violet-400 bg-white dark:bg-card dark:text-violet-300'
                              : 'text-violet-600 border-violet-200 dark:border-violet-800 dark:text-violet-300',
                          )}
                        >
                          {m.badge_tag || 'Ativo'}
                        </Badge>
                      </div>
                      <span className="text-[11px] font-bold text-muted-foreground">
                        {m.category || 'Contrato'}
                      </span>
                    </div>

                    <div>
                      <h4 className="font-black text-sm text-foreground flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-violet-600 shrink-0" />
                        {m.title}
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed mt-1.5 line-clamp-3">
                        {m.description}
                      </p>
                    </div>

                    <div className="rounded-xl bg-violet-50/50 p-2.5 text-[11px] text-violet-900/80 dark:bg-violet-950/20 dark:text-violet-300/80 font-medium">
                      ✓ Suporta variáveis $numerodocontrato$, $login$, $senha$, $todasasparcelas$,
                      dados do aluno e &#123;&#123; variavel &#125;&#125;.
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                    <Button
                      size="sm"
                      variant={isDefault ? 'secondary' : 'default'}
                      onClick={() => handleSetModelAsDefault(m)}
                      disabled={settingDefaultId === m.id || isDefault}
                      className={cn(
                        'w-full sm:w-1/2 rounded-xl text-xs font-black gap-1.5',
                        !isDefault && 'bg-violet-600 hover:bg-violet-700 text-white',
                      )}
                    >
                      {settingDefaultId === m.id ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {isDefault ? 'Já é o Padrão' : 'Definir como Padrão'}
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditorTemplate(m.content)
                        setActiveTab('editor')
                        toast.success(
                          `Modelo "${m.title}" carregado no Editor! Personalize e clique em "Salvar Configurações".`,
                        )
                      }}
                      className="w-full sm:w-1/2 rounded-xl text-xs font-black gap-1.5 border-violet-200"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Editar no Editor
                    </Button>
                  </div>
                </Surface>
              )
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ABA 3: CONFIGURAÇÕES — EXATAMENTE CONFORME SCREENSHOT 2 */}
      {/* ============================================================== */}
      {activeTab === 'configuracoes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Card Esquerdo: Configurações Gerais */}
            <div className="rounded-[28px] border border-violet-100/90 bg-white p-6 shadow-xs space-y-6 dark:border-violet-900/50 dark:bg-card">
              <div className="flex items-center gap-2">
                <span className="text-lg">⚙️</span>
                <h3 className="text-base font-extrabold text-foreground">Configurações Gerais</h3>
              </div>

              <div className="space-y-5">
                {/* Campo Modelo Padrão */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">Modelo Padrão</label>
                  <select
                    value={
                      settings.default_model_id ||
                      models.find((m) => m.slug === 'conectinove-ead-oficial')?.id ||
                      models[0]?.id ||
                      ''
                    }
                    onChange={(e) => {
                      const selId = e.target.value
                      const selModel = models.find((m) => m.id === selId)
                      setSettings({
                        ...settings,
                        default_model_id: selId,
                        contract_template: selModel?.content || settings.contract_template,
                      })
                      if (selModel?.content) {
                        setEditorTemplate(selModel.content)
                      }
                    }}
                    className="w-full h-11 rounded-2xl border border-input bg-background px-3.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    {models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}{' '}
                        {m.slug === 'conectinove-ead-oficial' ? '⭐ (OFICIAL CONECTINOVE)' : ''}
                      </option>
                    ))}
                    {models.length === 0 && (
                      <option value="ead">
                        Contrato Conectinove EAD — Prestação de Serviços Educacionais Online
                      </option>
                    )}
                  </select>
                </div>

                {/* Campo Validade do Contrato (dias) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Validade do Contrato (dias)
                  </label>
                  <Input
                    type="number"
                    value={settings.validity_days ?? 365}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        validity_days: Math.max(1, parseInt(e.target.value, 10) || 365),
                      })
                    }
                    className="h-11 rounded-2xl text-xs font-medium bg-background"
                  />
                </div>

                {/* Toggle Assinatura Digital Obrigatória com Box */}
                <div className="flex items-center justify-between p-4 rounded-2xl border border-violet-100/90 bg-background/50 dark:border-violet-900/40">
                  <div className="space-y-0.5 pr-4">
                    <div className="text-xs font-bold text-foreground">
                      Assinatura Digital Obrigatória
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Requer assinatura do aluno para confirmar
                    </div>
                  </div>
                  <Switch
                    checked={settings.require_digital_signature ?? true}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, require_digital_signature: checked })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Card Direito: Configurações de Envio */}
            <div className="rounded-[28px] border border-violet-100/90 bg-white p-6 shadow-xs space-y-6 dark:border-violet-900/50 dark:bg-card">
              <div className="flex items-center gap-2">
                <span className="text-lg">📤</span>
                <h3 className="text-base font-extrabold text-foreground">Configurações de Envio</h3>
              </div>

              <div className="space-y-5">
                {/* Toggle Enviar por E-mail */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100/90 bg-background/50 dark:border-violet-900/40">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <Mail className="h-4 w-4 text-violet-600" />
                    <span>Enviar por E-mail</span>
                  </div>
                  <Switch
                    checked={settings.send_email_enabled ?? true}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, send_email_enabled: checked })
                    }
                  />
                </div>

                {/* Assunto do E-mail */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Assunto do E-mail
                  </label>
                  <Input
                    value={settings.email_subject ?? 'Seu contrato de matrícula - Conectinove'}
                    onChange={(e) => setSettings({ ...settings, email_subject: e.target.value })}
                    placeholder="Seu contrato de matrícula - Conectinove"
                    className="h-11 rounded-2xl text-xs font-medium bg-background"
                  />
                </div>

                {/* Toggle Enviar por WhatsApp */}
                <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100/90 bg-background/50 dark:border-violet-900/40">
                  <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                    <MessageSquare className="h-4 w-4 text-violet-600" />
                    <span>Enviar por WhatsApp</span>
                  </div>
                  <Switch
                    checked={settings.send_whatsapp_enabled ?? true}
                    onCheckedChange={(checked) =>
                      setSettings({ ...settings, send_whatsapp_enabled: checked })
                    }
                  />
                </div>

                {/* Mensagem do WhatsApp */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground block">
                    Mensagem do WhatsApp
                  </label>
                  <Textarea
                    value={
                      settings.whatsapp_contract_message ??
                      'Olá {{nome}}! 📋 Seu contrato de matrícula está pronto. Acesse o link para visualizar e assinar: {{contract_url}}'
                    }
                    onChange={(e) =>
                      setSettings({ ...settings, whatsapp_contract_message: e.target.value })
                    }
                    rows={4}
                    className="rounded-2xl text-xs font-mono leading-relaxed bg-background"
                  />
                  {/* Legenda de variáveis disponíveis */}
                  <div className="pt-1 text-[11px] text-muted-foreground space-y-1">
                    <span className="font-bold text-foreground block">Variáveis disponíveis:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        '{{nome_aluno}}',
                        '{{contract_url}}',
                        '{{ead_url}}',
                        '{{login}}',
                        '{{senha}}',
                        '{{curso}}',
                        '{{valor}}',
                        '{{parcelas}}',
                      ].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() =>
                            setSettings((prev) => ({
                              ...prev,
                              whatsapp_contract_message:
                                (prev.whatsapp_contract_message || '') + ' ' + v,
                            }))
                          }
                          className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 font-mono text-[10px] font-bold border border-violet-200 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800"
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Campo URL do EAD */}
                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-foreground block">URL do EAD</label>
                  <Input
                    value={
                      settings.ead_default_url ??
                      'https://portal-comunidade-mudar-curso-93990.goskip.app'
                    }
                    onChange={(e) => setSettings({ ...settings, ead_default_url: e.target.value })}
                    placeholder="https://portal-comunidade-mudar-curso-93990.goskip.app"
                    className="h-11 rounded-2xl text-xs font-medium bg-background"
                  />
                  <span className="text-[10px] text-muted-foreground block">
                    Utilizada na mensagem de credenciais enviada ao aluno após a assinatura do
                    contrato.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Botão Salvar persistindo tudo */}
          <div className="flex justify-end pt-2">
            <Button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving}
              className="gradient-button rounded-2xl px-6 py-2.5 text-xs font-black gap-2 shadow-xs"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* LISTA DE CONTRATOS EMITIDOS — REFINADA FIEL À CAPTURA 1 */}
      {/* ============================================================== */}
      <div className="rounded-[24px] border border-emerald-100 bg-white overflow-hidden shadow-xs dark:border-emerald-950 dark:bg-card">
        {/* Barra superior verde-claro com botão verde "◀ Voltar" */}
        <div className="bg-[#d2f4d8] px-5 py-3.5 border-b border-emerald-200/70 flex flex-wrap items-center justify-between gap-3">
          <Button
            type="button"
            onClick={() => {
              if (onBack) {
                onBack()
              } else {
                window.history.back()
              }
            }}
            className="bg-[#22c55e] hover:bg-[#16a34a] text-white font-extrabold text-xs px-4 py-2 rounded-xl shadow-xs gap-1.5 transition-all"
          >
            <ChevronLeft className="h-4 w-4 stroke-[3]" />
            Voltar
          </Button>

          {/* Filtros, Busca e Exportação */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-56 sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-emerald-800/60" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar contrato, hash ou aluno..."
                className="pl-8 h-8 rounded-xl text-xs bg-white/90 border-emerald-200"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="h-8 rounded-xl border border-emerald-200 bg-white/90 px-3 text-xs font-bold text-emerald-900 focus:outline-none cursor-pointer"
            >
              <option value="todos">Todos ({contracts.length})</option>
              <option value="assinado">Assinados</option>
              <option value="pendente">Pendentes</option>
            </select>

            {/* Botão de Exportar CSV de Contratos */}
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const headers = [
                  '#',
                  'Contrato',
                  'Aluno',
                  'CPF',
                  'Código Hash',
                  'Funcionário',
                  'Status',
                  'Data Emissão',
                ]
                const rows = filteredContracts.map((c, i) => [
                  c.contract_number || String(410 - i),
                  `"${c.course_title || 'Contrato de Prestação de Serviços'}"`,
                  `"${c.student_name || ''}"`,
                  `"${c.student_cpf || ''}"`,
                  `"${c.signed_content_hash || c.signature_code || ''}"`,
                  `"${c.funcionario_emissor || 'Glesiane Bienow'}"`,
                  c.status || 'pendente',
                  c.issued_at || c.created || '',
                ])
                const csvContent =
                  'data:text/csv;charset=utf-8,\uFEFF' +
                  [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
                const encodedUri = encodeURI(csvContent)
                const link = document.createElement('a')
                link.setAttribute('href', encodedUri)
                link.setAttribute('download', `relatorio_contratos_${Date.now()}.csv`)
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                toast.success('Lista de contratos exportada em CSV com sucesso!')
              }}
              className="h-8 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-xs gap-1.5 shadow-2xs"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Exportar CSV
            </Button>
          </div>
        </div>

        {/* Tabela fiel à Captura 1:
            Colunas: #, CONTRATO, CÓDIGO HASH, FUNCIONÁRIO, STATUS, DATA EMISSÃO, AÇÃO */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/60 text-gray-700 font-extrabold uppercase text-[11px] tracking-wider">
                <th className="py-3.5 px-4 font-black text-gray-800">#</th>
                <th className="py-3.5 px-4 font-black text-gray-800">CONTRATO</th>
                <th className="py-3.5 px-4 font-black text-gray-800">CÓDIGO HASH</th>
                <th className="py-3.5 px-4 font-black text-gray-800">FUNCIONÁRIO</th>
                <th className="py-3.5 px-4 font-black text-gray-800">STATUS</th>
                <th className="py-3.5 px-4 font-black text-gray-800">DATA EMISSÃO</th>
                <th className="py-3.5 px-4 font-black text-gray-800">AÇÃO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredContracts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted-foreground font-bold">
                    Nenhum contrato encontrado.
                  </td>
                </tr>
              ) : (
                filteredContracts.map((c, idx) => {
                  const rowNumber = c.contract_number
                    ? c.contract_number.replace(/\D/g, '') || String(410 - idx)
                    : String(410 - idx)
                  const hashDisplay =
                    c.signed_content_hash || c.signature_code || '3e2d64fc3db393e26541ca16cdd3d7f9'
                  const funcionarioDisplay = c.funcionario_emissor || 'Glesiane Bienow'
                  const isAssinado = c.status === 'assinado'

                  // Formatar Data e Hora ex.: 28/08/2026 14:37:35
                  const rawDate = c.issued_at || c.created || new Date().toISOString()
                  const dObj = new Date(rawDate)
                  const dateStr = !isNaN(dObj.getTime())
                    ? dObj.toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })
                    : '28/08/2026'
                  const timeStr = !isNaN(dObj.getTime())
                    ? dObj.toLocaleTimeString('pt-BR', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : '14:37:35'

                  return (
                    <tr key={c.id} className="hover:bg-emerald-50/20 transition-colors">
                      {/* Coluna # */}
                      <td className="py-4 px-4 font-extrabold text-gray-900 text-sm align-top">
                        {rowNumber}
                      </td>

                      {/* Coluna CONTRATO */}
                      <td className="py-4 px-4 align-top max-w-[240px]">
                        <span className="font-bold text-gray-800 block text-xs leading-snug">
                          {c.course_title
                            ? `Contrato de Prestação de Serviços Educacionais - ${c.course_title}`
                            : 'Contrato de Prestação de Serviços Educacionais Online'}
                        </span>
                        {c.student_name && (
                          <span className="text-[11px] text-gray-500 block mt-0.5">
                            Aluno: <strong className="text-gray-700">{c.student_name}</strong>
                          </span>
                        )}
                      </td>

                      {/* Coluna CÓDIGO HASH (ícone de cadeado + hash) */}
                      <td className="py-4 px-4 align-top max-w-[260px]">
                        <div className="flex items-center gap-1.5 text-gray-400 mb-1">
                          <Lock className="h-4 w-4 shrink-0 text-gray-400" />
                        </div>
                        <span
                          className="font-mono text-xs text-gray-800 block break-all leading-snug select-all"
                          title={hashDisplay}
                        >
                          {hashDisplay}
                        </span>
                      </td>

                      {/* Coluna FUNCIONÁRIO (avatar + nome) */}
                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-gray-500 mb-0.5">
                          <UserIcon className="h-3.5 w-3.5 text-gray-400" />
                          <span className="text-xs font-medium text-gray-800">
                            {funcionarioDisplay}
                          </span>
                        </div>
                      </td>

                      {/* Coluna STATUS (toggle verde + texto "Assinado" em verde) */}
                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          {/* Toggle visual verde idêntico ao print */}
                          <div
                            className={cn(
                              'relative inline-flex h-4 w-7 shrink-0 cursor-default rounded-full transition-colors',
                              isAssinado ? 'bg-[#22c55e]' : 'bg-gray-300',
                            )}
                          >
                            <span
                              className={cn(
                                'pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out mt-0.5',
                                isAssinado ? 'translate-x-3.5' : 'translate-x-0.5',
                              )}
                            />
                          </div>
                          <span
                            className={cn(
                              'text-xs font-bold',
                              isAssinado ? 'text-[#22c55e]' : 'text-gray-500',
                            )}
                          >
                            {isAssinado ? 'Assinado' : 'Pendente'}
                          </span>
                        </div>
                      </td>

                      {/* Coluna DATA EMISSÃO (ícone de calendário + data/hora) */}
                      <td className="py-4 px-4 align-top whitespace-nowrap text-xs text-gray-800 font-medium">
                        <div className="flex items-center gap-1.5 text-gray-400 mb-0.5">
                          <svg
                            className="h-3.5 w-3.5 text-gray-400"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <rect
                              x="3"
                              y="4"
                              width="18"
                              height="18"
                              rx="2"
                              ry="2"
                              strokeWidth="2"
                            />
                            <line x1="16" y1="2" x2="16" y2="6" strokeWidth="2" />
                            <line x1="8" y1="2" x2="8" y2="6" strokeWidth="2" />
                            <line x1="3" y1="10" x2="21" y2="10" strokeWidth="2" />
                          </svg>
                        </div>
                        <div className="font-semibold text-gray-800">{dateStr}</div>
                        <div className="text-[11px] text-gray-500">{timeStr}</div>
                      </td>

                      {/* Coluna AÇÃO com botões verdes: PDF, LINK, DETALHES e REMOVER */}
                      <td className="py-4 px-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-[210px]">
                          {/* Botão PDF verde */}
                          <button
                            type="button"
                            onClick={(e) => handlePrintContractDirect(c, e)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white font-black text-xs uppercase tracking-wider shadow-xs transition-colors"
                          >
                            <svg
                              className="h-3.5 w-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2.5}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                              />
                            </svg>
                            PDF
                          </button>

                          {/* Botão LINK verde (copia link de assinatura) */}
                          <button
                            type="button"
                            onClick={(e) => handleCopyLinkQuick(c, e)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white font-black text-xs uppercase tracking-wider shadow-xs transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5 stroke-[2.5]" />
                            LINK
                          </button>

                          {/* Botão DETALHES verde */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedContract(c)
                              setModalOpen(true)
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#22c55e] hover:bg-[#16a34a] text-white font-black text-xs uppercase tracking-wider shadow-xs transition-colors"
                          >
                            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white text-[9px] font-black">
                              i
                            </span>
                            DETALHES
                          </button>

                          {/* Botão REMOVER cinza */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setContractToDelete(c)
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-700 font-black text-xs uppercase tracking-wider shadow-xs transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            REMOVER
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Confirmação de Remoção do Contrato */}
      {contractToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <Trash2 className="h-6 w-6" />
              <h3 className="text-base font-extrabold text-gray-900">
                Confirmar Remoção de Contrato
              </h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              Tem certeza que deseja remover o contrato{' '}
              <strong className="text-gray-900">#{contractToDelete.contract_number}</strong> de{' '}
              <strong className="text-gray-900">{contractToDelete.student_name}</strong>? Esta ação
              excluirá o registro permanentemente.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setContractToDelete(null)}
                disabled={Boolean(deletingId)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleDeleteContract}
                disabled={Boolean(deletingId)}
                className="rounded-xl text-xs font-black gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deletingId ? 'Removendo...' : 'Sim, Remover Contrato'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Detalhes do Contrato da Captura 2 */}
      <ContratoDetalhesModal
        contract={selectedContract}
        open={modalOpen}
        onOpenChange={setModalOpen}
        onContractUpdated={(updated) => {
          setContracts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
          setSelectedContract(updated)
        }}
      />
    </div>
  )
}
