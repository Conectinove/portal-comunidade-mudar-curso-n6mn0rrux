import { useEffect, useState, type ReactNode } from 'react'
import {
  ClipboardCheck,
  CircleDollarSign,
  ArrowDownToLine,
  Send,
  GraduationCap,
  FileSignature,
  Receipt,
  BookOpenCheck,
  Award,
  Wallet,
  WalletCards,
  CheckCircle2,
  XCircle,
  Banknote,
  Mail,
  BellRing,
  Smartphone,
  Newspaper,
  CalendarClock,
  Tag,
  UserPlus,
  CreditCard,
  Rocket,
  Siren,
  Moon,
  LoaderCircle,
} from 'lucide-react'

import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  PanelHeader,
  ToggleRow,
  WhatsAppTestLab,
  SaveButton,
  formatBrazilianPhone,
} from '@/components/admin/ConfiguracoesShared'
import {
  getAdminSection,
  saveAdminSection,
  type AdminSectionState,
} from '@/lib/adminSettingsClient'

/* ======================= 2) Notificações via WhatsApp (Admin) ======================= */
export function WhatsappAdminPanel() {
  const [state, setState] = useState<AdminSectionState>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [phone, setPhone] = useState('')

  useEffect(() => {
    getAdminSection('whatsapp_admin').then((v) => {
      if (v) setState(v)
      setLoading(false)
    })
  }, [])

  const save = async () => {
    setSaving(true)
    const ok = await saveAdminSection('whatsapp_admin', state)
    setSaving(false)
    if (ok) toast.success('Notificações via WhatsApp salvas!')
    else toast.error('Não foi possível salvar as notificações de WhatsApp.')
  }

  if (loading) return <LoadingBlock />

  return (
    <div className="space-y-4">
      <PanelHeader
        icon={<Send className="h-5 w-5" />}
        title="Notificações via WhatsApp"
        badges={['Wascript API', 'Ambiente: Produção']}
        description="Disparos transacionais em tempo real para alunos, afiliados e administradores do portal."
        note="Falhas de envio não interrompem o fluxo do portal"
        iconBg="bg-gradient-to-br from-violet-600 to-purple-700"
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ToggleRow
          icon={<ClipboardCheck className="h-4 w-4" />}
          title="Contrato Ativado / Boas-vindas"
          description="Envia mensagem de boas-vindas com link do portal ao aluno assim que o contrato é ativado."
          checked={state.wa_contrato_ativado ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, wa_contrato_ativado: v }))}
        />
        <ToggleRow
          icon={<CircleDollarSign className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-emerald-500 to-teal-600"
          title="Pagamento Confirmado"
          description="Notifica o cliente com o valor quitado e a liberação das matrículas nos cursos."
          checked={state.wa_pagamento_confirmado ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, wa_pagamento_confirmado: v }))}
        />
        <ToggleRow
          icon={<ArrowDownToLine className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-amber-400 to-orange-500"
          title="Saque Solicitado (Alerta ao Admin)"
          description="Alerta o WhatsApp do administrador sobre novas solicitações de saque de afiliados com chave PIX."
          checked={state.wa_saque_solicitado_admin ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, wa_saque_solicitado_admin: v }))}
        />
        <ToggleRow
          icon={<Send className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-pink-500 to-rose-500"
          title="Saque Pago (Aviso ao Afiliado)"
          description="Avisa o afiliado que a transferência foi concluída para sua chave PIX com sucesso."
          checked={state.wa_saque_pago_afiliado ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, wa_saque_pago_afiliado: v }))}
        />
      </div>

      <WhatsAppTestLab
        title="Laboratório de Teste — Notificações Administrativas"
        badge="1 Clique"
        description="Dispare uma mensagem de teste real com 1 clique para auditar a integração waScript sem precisar fabricar vendas ou saques reais."
        phone={phone}
        onPhoneChange={setPhone}
      />

      <SaveButton saving={saving} onClick={() => void save()} />
    </div>
  )
}

/* ======================= 3) Notificações para Alunos ======================= */
export function WhatsappStudentsPanel() {
  const [state, setState] = useState<AdminSectionState>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [phone, setPhone] = useState('')

  useEffect(() => {
    getAdminSection('whatsapp_students').then((v) => {
      if (v) setState(v)
      setLoading(false)
    })
  }, [])

  const save = async () => {
    setSaving(true)
    const ok = await saveAdminSection('whatsapp_students', state)
    setSaving(false)
    if (ok) toast.success('Notificações de alunos salvas!')
    else toast.error('Não foi possível salvar as notificações de alunos.')
  }

  if (loading) return <LoadingBlock />

  return (
    <div className="space-y-4">
      <PanelHeader
        icon={<GraduationCap className="h-5 w-5" />}
        title="Notificações para Alunos"
        description="Eventos que avisam o aluno diretamente no WhatsApp durante a jornada do curso."
        iconBg="bg-gradient-to-br from-blue-500 to-indigo-600"
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ToggleRow
          icon={<BookOpenCheck className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-sky-500 to-blue-600"
          title="Matrícula Liberada"
          description="Avisa o aluno assim que a matrícula no curso for ativada no sistema com link do curso."
          checked={state.st_matricula_liberada ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, st_matricula_liberada: v }))}
        />
        <ToggleRow
          icon={<FileSignature className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-violet-500 to-purple-600"
          title="Contrato Formalizado / Ativado"
          description="Envia boas-vindas e confirmação de formalização do contrato ao WhatsApp do aluno."
          checked={state.st_contrato_formalizado ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, st_contrato_formalizado: v }))}
        />
        <ToggleRow
          icon={<Receipt className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-emerald-500 to-teal-600"
          title="Pagamento Confirmado"
          description="Comprovante e aviso de quitação automática para acesso imediato às aulas."
          checked={state.st_pagamento_confirmado ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, st_pagamento_confirmado: v }))}
        />
        <ToggleRow
          icon={<BellRing className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-amber-400 to-orange-500"
          title="Aula Nova Publicada"
          description="Notifica os alunos matriculados no curso quando uma nova aula ou conteúdo for liberado."
          checked={state.st_aula_nova_publicada ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, st_aula_nova_publicada: v }))}
        />
        <ToggleRow
          icon={<Award className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-pink-500 to-rose-500"
          title="Certificado Emitido"
          description="Parabeniza o aluno pela conclusão de 100% do curso e envia o código autenticador do certificado."
          checked={state.st_certificado_emitido ?? false}
          onCheckedChange={(v) => setState((s) => ({ ...s, st_certificado_emitido: v }))}
        />
      </div>

      <WhatsAppTestLab
        title="Laboratório de Teste — Notificações de Alunos"
        description="Envie um disparo de teste imediato simulando eventos de alunos (matrícula, novas aulas e certificados) diretamente para o WhatsApp desejado."
        phone={phone}
        onPhoneChange={setPhone}
      />

      <SaveButton saving={saving} onClick={() => void save()} />
    </div>
  )
}

/* ======================= 4) Notificações de Saque (Afiliados) ======================= */
export function WhatsappWithdrawalsPanel() {
  const [state, setState] = useState<AdminSectionState>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getAdminSection('whatsapp_withdrawals').then((v) => {
      if (v) setState(v)
      setLoading(false)
    })
  }, [])

  const save = async () => {
    setSaving(true)
    const ok = await saveAdminSection('whatsapp_withdrawals', state)
    setSaving(false)
    if (ok) toast.success('Notificações de saque salvas!')
    else toast.error('Não foi possível salvar as notificações de saque.')
  }

  if (loading) return <LoadingBlock />

  return (
    <div className="space-y-4">
      <PanelHeader
        icon={<Wallet className="h-5 w-5" />}
        title="Notificações de Saque (Afiliados)"
        badges={['Padrão: ligado quando não configurado']}
        description="Eventos da carteira de comissões do afiliado — solicitado, aprovado, pago e falhou — com e-mail no padrão do portal e WhatsApp pelo gateway oficial."
        note="E-mail + WhatsApp ao afiliado"
        iconBg="bg-gradient-to-br from-amber-500 to-orange-600"
      />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <ToggleRow
          icon={<WalletCards className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-amber-400 to-orange-500"
          title="Saque Solicitado"
          description="Avisa o afiliado assim que a solicitação de saque de comissões é registrada."
          checked={state.wd_saque_solicitado ?? true}
          onCheckedChange={(v) => setState((s) => ({ ...s, wd_saque_solicitado: v }))}
        />
        <ToggleRow
          icon={<CheckCircle2 className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-emerald-500 to-teal-600"
          title="Saque Aprovado"
          description="Confirma ao afiliado que a solicitação foi aprovada e entrou na fila de pagamento."
          checked={state.wd_saque_aprovado ?? true}
          onCheckedChange={(v) => setState((s) => ({ ...s, wd_saque_aprovado: v }))}
        />
        <ToggleRow
          icon={<Banknote className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-sky-500 to-blue-600"
          title="Saque Pago"
          description="Avisa o afiliado quando a transferência PIX é concluída, com comprovante no extrato."
          checked={state.wd_saque_pago ?? true}
          onCheckedChange={(v) => setState((s) => ({ ...s, wd_saque_pago: v }))}
        />
        <ToggleRow
          icon={<XCircle className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-rose-500 to-red-600"
          title="Saque Falhou"
          description="Alerta o afiliado quando o pagamento não pôde ser concluído (chave PIX inválida etc.)."
          checked={state.wd_saque_falhou ?? true}
          onCheckedChange={(v) => setState((s) => ({ ...s, wd_saque_falhou: v }))}
        />
      </div>

      <SaveButton saving={saving} onClick={() => void save()} />
    </div>
  )
}

/* ======================= 5) Preferências pessoais ======================= */
export function PersonalNotificationsPanel() {
  const [state, setState] = useState<AdminSectionState>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    getAdminSection('personal_notifications').then((v) => {
      if (v) setState(v)
      setLoading(false)
    })
  }, [])

  const save = async () => {
    setSaving(true)
    const ok = await saveAdminSection('personal_notifications', state)
    setSaving(false)
    if (ok) toast.success('Notificações & WhatsApp salvos!')
    else toast.error('Não foi possível salvar suas preferências.')
  }

  const set = (k: keyof AdminSectionState, v: boolean | string) =>
    setState((s) => ({ ...s, [k]: v }))

  if (loading) return <LoadingBlock />

  return (
    <div className="space-y-4">
      <PanelHeader
        icon={<Smartphone className="h-5 w-5" />}
        title="Preferências pessoais"
        description="Escolha como e quando você quer ser avisado pelo portal."
        iconBg="bg-gradient-to-br from-violet-600 to-purple-700"
      />

      {/* Canais de Entrega */}
      <SectionBlock title="Canais de Entrega" description="Escolha como receber notificações.">
        <ToggleRow
          icon={<Mail className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-sky-500 to-blue-600"
          title="Email"
          description="Receba avisos por e-mail no padrão do portal."
          checked={state.pref_canal_email ?? true}
          onCheckedChange={(v) => set('pref_canal_email', v)}
        />
        <ToggleRow
          icon={<BellRing className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-violet-500 to-purple-600"
          title="Browser Push"
          description="Alertas instantâneos no navegador, mesmo com o portal fechado."
          checked={state.pref_canal_push ?? false}
          onCheckedChange={(v) => set('pref_canal_push', v)}
        />
        <ToggleRow
          icon={<Smartphone className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-emerald-500 to-teal-600"
          title="SMS-WhatsApp"
          description="Mensagens direto no seu celular via WhatsApp."
          checked={state.pref_canal_whatsapp ?? false}
          onCheckedChange={(v) => set('pref_canal_whatsapp', v)}
        />
      </SectionBlock>

      {/* Categorias */}
      <SectionBlock title="Categorias" description="Selecione o que deseja acompanhar.">
        <CategoryGrid
          items={[
            {
              key: 'pref_cat_noticias_cursos',
              label: 'Notícias de Cursos',
              icon: <Newspaper className="h-3.5 w-3.5" />,
            },
            {
              key: 'pref_cat_resumo_semanal',
              label: 'Resumo Semanal',
              icon: <CalendarClock className="h-3.5 w-3.5" />,
            },
            { key: 'pref_cat_ofertas', label: 'Ofertas', icon: <Tag className="h-3.5 w-3.5" /> },
            {
              key: 'pref_cat_novas_matriculas',
              label: 'Novas Matrículas',
              icon: <UserPlus className="h-3.5 w-3.5" />,
            },
            {
              key: 'pref_cat_pagamentos',
              label: 'Pagamentos / Faturamento',
              icon: <CreditCard className="h-3.5 w-3.5" />,
            },
            {
              key: 'pref_cat_atualizacoes_plataforma',
              label: 'Atualizações da Plataforma',
              icon: <Rocket className="h-3.5 w-3.5" />,
            },
            {
              key: 'pref_cat_eventos_criticos',
              label: 'Eventos Críticos',
              icon: <Siren className="h-3.5 w-3.5" />,
            },
          ]}
          state={state}
          onToggle={set}
        />
      </SectionBlock>

      {/* Eventos Críticos */}
      <SectionBlock
        title="Eventos Críticos"
        description="Notificações imediatas para eventos críticos do sistema (falhas de pagamento, erros de integração, etc)."
      >
        <ToggleRow
          icon={<Siren className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-rose-500 to-red-600"
          title="Notificação Imediata"
          description="Receber alertas instantâneos para eventos críticos, ignorando o modo silencioso."
          checked={state.pref_eventos_criticos_imediato ?? true}
          onCheckedChange={(v) => set('pref_eventos_criticos_imediato', v)}
        />
      </SectionBlock>

      {/* Frequência & Horário */}
      <SectionBlock title="Frequência & Horário">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-violet-100 bg-card p-4 dark:border-violet-900/50">
            <div className="flex items-center justify-between gap-3">
              <div>
                <strong className="block text-sm font-black text-foreground">
                  Resumo (Digest)
                </strong>
                <p className="text-xs text-muted-foreground">Frequência do resumo de atividades.</p>
              </div>
              <Switch
                checked={state.pref_digest_semanal ?? true}
                onCheckedChange={(v) => set('pref_digest_semanal', v)}
              />
            </div>
            <Badge
              variant="secondary"
              className="mt-3 bg-violet-100 text-[10px] font-extrabold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
            >
              Digest Semanal
            </Badge>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-card p-4 dark:border-violet-900/50">
            <div className="flex items-center justify-between gap-3">
              <div>
                <strong className="block text-sm font-black text-foreground">
                  Período Preferido
                </strong>
                <p className="text-xs text-muted-foreground">Janela de envio das notificações.</p>
              </div>
              <Switch
                checked={state.pref_periodo_manha ?? true}
                onCheckedChange={(v) => set('pref_periodo_manha', v)}
              />
            </div>
            <Badge
              variant="secondary"
              className="mt-3 bg-amber-100 text-[10px] font-extrabold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
            >
              Manhã (08:00 - 12:00)
            </Badge>
          </div>
        </div>
      </SectionBlock>

      {/* Modo Silencioso */}
      <SectionBlock
        title="Modo Silencioso"
        description="Silenciar todas as notificações não críticas."
      >
        <ToggleRow
          icon={<Moon className="h-4 w-4" />}
          iconBg="bg-gradient-to-br from-slate-500 to-slate-700"
          title="Ativar Modo Silencioso"
          description="Silencia todas as notificações não críticas até você reativar."
          checked={state.pref_modo_silencioso ?? false}
          onCheckedChange={(v) => set('pref_modo_silencioso', v)}
        />
      </SectionBlock>

      <SaveButton
        saving={saving}
        onClick={() => void save()}
        label="Salvar Notificações & WhatsApp"
      />
    </div>
  )
}

/* ---------- helpers internos deste arquivo ---------- */

function SectionBlock({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <div className="rounded-2xl border border-violet-100 bg-muted/20 p-4 dark:border-violet-900/50">
      <h3 className="text-sm font-black text-foreground">{title}</h3>
      {description && <p className="mb-3 mt-0.5 text-xs text-muted-foreground">{description}</p>}
      <div className={description ? 'space-y-3' : 'mt-3 space-y-3'}>{children}</div>
    </div>
  )
}

function CategoryGrid({
  items,
  state,
  onToggle,
}: {
  items: Array<{ key: string; label: string; icon: ReactNode }>
  state: AdminSectionState
  onToggle: (k: keyof AdminSectionState, v: boolean) => void
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {items.map((item) => {
        const checked = (state[item.key as keyof AdminSectionState] as boolean | undefined) ?? false
        return (
          <Label key={item.key} className={cnLabel(checked)}>
            <span className="flex items-center gap-2 text-xs font-bold text-foreground">
              {item.icon}
              {item.label}
            </span>
            <Switch
              checked={checked}
              onCheckedChange={(v) => onToggle(item.key as keyof AdminSectionState, v)}
            />
          </Label>
        )
      })}
    </div>
  )
}

function cnLabel(checked: boolean) {
  return [
    'flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 transition',
    checked
      ? 'border-violet-400 bg-violet-50/70 dark:border-violet-700 dark:bg-violet-950/30'
      : 'border-border bg-card hover:bg-muted/40',
  ].join(' ')
}

function LoadingBlock() {
  return (
    <div className="grid min-h-52 place-items-center rounded-2xl border border-violet-100 bg-card/50 dark:border-violet-900/50">
      <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
        <LoaderIcon />
        Carregando seção…
      </div>
    </div>
  )
}

function LoaderIcon() {
  return <LoaderCircle className="h-4 w-4 animate-spin text-violet-500" />
}

export { formatBrazilianPhone } from '@/components/admin/ConfiguracoesShared'
