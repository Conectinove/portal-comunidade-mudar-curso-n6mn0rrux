import { useState } from 'react'
import {
  Scale,
  SlidersHorizontal,
  KeyRound,
  Copy,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  HeartPulse,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AdminSectionPanel, ToggleRow, TextField } from '@/components/admin/ConfiguracoesCorePanels'
import { getAdminSection, type AdminSettingsKey } from '@/lib/adminSettingsClient'

/* ===================================================================== */
/* Compliance — termos, privacidade, LGPD e rodapé legal                 */
/* ===================================================================== */

function TextAreaField({
  label,
  hint,
  value,
  onChange,
  placeholder,
  rows = 5,
}: {
  label: string
  hint?: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  rows?: number
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-foreground">{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full resize-y rounded-xl border border-input bg-transparent px-3 py-2 text-xs leading-relaxed shadow-xs outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300 dark:bg-card"
      />
      {hint && <p className="text-[11px] leading-snug text-muted-foreground">{hint}</p>}
    </div>
  )
}

function GroupCard({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 dark:border-violet-900/40 dark:bg-violet-950/20">
      <div>
        <h3 className="text-xs font-black text-foreground">{title}</h3>
        <p className="text-[11px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  )
}

export function CompliancePanel() {
  return (
    <AdminSectionPanel
      settingsKey="compliance"
      title="Compliance"
      description="Termos, privacidade, LGPD e rodapé legal do portal."
      icon={Scale}
    >
      {(state, patch) => (
        <div className="space-y-5">
          <GroupCard
            title="Textos institucionais"
            description="Aparecem nas páginas legais do portal e no rodapé."
          >
            <TextAreaField
              label="Política de privacidade"
              value={state.cm_politica_privacidade || ''}
              onChange={(v) => patch({ cm_politica_privacidade: v })}
              placeholder="Descreva como o portal coleta, usa e protege os dados dos alunos…"
            />
            <TextAreaField
              label="Termos de uso"
              value={state.cm_termos_uso || ''}
              onChange={(v) => patch({ cm_termos_uso: v })}
              placeholder="Regras de uso da plataforma, direitos e deveres do aluno…"
            />
            <TextAreaField
              label="Aviso legal"
              value={state.cm_aviso_legal || ''}
              onChange={(v) => patch({ cm_aviso_legal: v })}
              placeholder="Limitações de responsabilidade, avisos sobre resultados…"
              rows={3}
            />
          </GroupCard>

          <GroupCard
            title="Consentimento no cadastro"
            description="Aceites obrigatórios exigidos na criação de conta."
          >
            <ToggleRow
              label="Exigir aceite dos termos de uso no cadastro"
              hint="O aluno precisa marcar 'li e aceito os termos' antes de concluir o cadastro."
              checked={Boolean(state.cm_consentimento_termos)}
              onChange={(v) => patch({ cm_consentimento_termos: v })}
            />
            <ToggleRow
              label="Exigir confirmação de idade mínima"
              hint="Confirmação de que o aluno tem a idade mínima definida abaixo."
              checked={Boolean(state.cm_consentimento_idade)}
              onChange={(v) => patch({ cm_consentimento_idade: v })}
            />
            <TextField
              label="Idade mínima (anos)"
              type="number"
              value={state.cm_idade_minima || '16'}
              onChange={(v) => patch({ cm_idade_minima: v })}
            />
          </GroupCard>

          <GroupCard title="LGPD" description="Retenção de dados e contato do encarregado (DPO).">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Período de retenção de dados (meses)"
                type="number"
                value={state.cm_lgpd_retencao_meses || '60'}
                onChange={(v) => patch({ cm_lgpd_retencao_meses: v })}
              />
              <TextField
                label="E-mail do DPO / encarregado"
                type="email"
                value={state.cm_lgpd_email_dpo || ''}
                onChange={(v) => patch({ cm_lgpd_email_dpo: v })}
                placeholder="dpo@mudarcurso.com.br"
              />
            </div>
            <ToggleRow
              label="Exibir política de cookies"
              hint="Mostra o aviso de cookies na primeira visita ao portal."
              checked={Boolean(state.cm_exibir_politica_cookies)}
              onChange={(v) => patch({ cm_exibir_politica_cookies: v })}
            />
          </GroupCard>

          <TextAreaField
            label="Rodapé legal do portal"
            hint="Texto curto exibido no rodapé de todas as páginas (ex.: razão social, CNPJ)."
            value={state.cm_rodape_legal || ''}
            onChange={(v) => patch({ cm_rodape_legal: v })}
            placeholder="Comunidade MudarCurso · CNPJ 00.000.000/0001-00 · Todos os direitos reservados."
            rows={2}
          />
        </div>
      )}
    </AdminSectionPanel>
  )
}

/* ===================================================================== */
/* Avançado — manutenção, limites, chaves de API e diagnóstico           */
/* ===================================================================== */

function generateApiKey(): string {
  const bytes = new Uint8Array(24)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function AvancadoPanel() {
  // Diagnóstico: chaves já salvas no app_settings com data da última gravação.
  const DIAG_KEYS: Array<{ key: string; label: string }> = [
    { key: 'aparencia', label: 'Aparência' },
    { key: 'boletim', label: 'Boletim Automático' },
    { key: 'modulos', label: 'Módulos' },
    { key: 'whatsapp_admin', label: 'WhatsApp (admin)' },
    { key: 'whatsapp_students', label: 'WhatsApp (alunos)' },
    { key: 'whatsapp_withdrawals', label: 'WhatsApp (saques)' },
    { key: 'personal_notifications', label: 'Preferências pessoais' },
    { key: 'seo', label: 'SEO' },
    { key: 'pedagogico', label: 'Pedagógico' },
    { key: 'carreiras', label: 'Carreiras & Vagas' },
    { key: 'compliance', label: 'Compliance' },
    { key: 'avancado', label: 'Avançado' },
  ]
  const [diag, setDiag] = useState<Record<string, string | null> | null>(null)
  const [diagLoading, setDiagLoading] = useState(false)

  const loadDiag = async () => {
    setDiagLoading(true)
    try {
      const results: Record<string, string | null> = {}
      for (const { key } of DIAG_KEYS) {
        const v = await getAdminSection(key as AdminSettingsKey)
        results[key] = v?.savedAt || null
      }
      setDiag(results)
      toast.success('Diagnóstico atualizado — últimas gravações carregadas.')
    } catch {
      toast.error('Não foi possível carregar o diagnóstico das seções.')
    } finally {
      setDiagLoading(false)
    }
  }

  return (
    <AdminSectionPanel
      settingsKey="avancado"
      title="Avançado"
      description="Manutenção, limites de sistema, chaves de API e diagnóstico."
      icon={SlidersHorizontal}
    >
      {(state, patch) => (
        <div className="space-y-5">
          <GroupCard
            title="Modo manutenção"
            description="Bloqueia o portal para alunos e mostra um aviso personalizado."
          >
            <ToggleRow
              label="Ativar modo manutenção"
              hint="Com ele ligado, alunos veem apenas a página de manutenção; administradores continuam navegando."
              checked={Boolean(state.av_modo_manutencao)}
              onChange={(v) => patch({ av_modo_manutencao: v })}
            />
            <TextField
              label="Mensagem de manutenção"
              value={state.av_manutencao_mensagem || ''}
              onChange={(v) => patch({ av_manutencao_mensagem: v })}
              placeholder="Voltamos em breve! Estamos aprimorando a plataforma."
            />
          </GroupCard>

          <GroupCard
            title="Banner global"
            description="Faixa de aviso exibida no topo de todas as páginas."
          >
            <ToggleRow
              label="Exibir banner global de aviso"
              checked={Boolean(state.av_banner_ativo)}
              onChange={(v) => patch({ av_banner_ativo: v })}
            />
            <TextField
              label="Texto do banner"
              value={state.av_banner_texto || ''}
              onChange={(v) => patch({ av_banner_texto: v })}
              placeholder="Ex.: Manutenção programada neste sábado, das 8h às 12h."
            />
          </GroupCard>

          <GroupCard
            title="Limites de sistema"
            description="Restrições técnicas aplicadas aos uploads e ao login."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Tamanho máximo de upload (MB)"
                type="number"
                value={state.av_upload_max_mb || '25'}
                onChange={(v) => patch({ av_upload_max_mb: v })}
              />
              <TextField
                label="Máximo de tentativas de login"
                type="number"
                value={state.av_max_tentativas_login || '5'}
                onChange={(v) => patch({ av_max_tentativas_login: v })}
              />
            </div>
          </GroupCard>

          <GroupCard
            title="Chave de API do portal"
            description="Token para integrações externas consumirem endpoints do portal."
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-violet-100 bg-background px-3 py-2 dark:border-violet-900/40">
                <KeyRound className="h-4 w-4 shrink-0 text-violet-500" />
                <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-foreground">
                  {state.av_api_key_portal || 'sem chave gerada'}
                </code>
              </div>
              <Button
                type="button"
                onClick={() => patch({ av_api_key_portal: generateApiKey() })}
                className="h-9 shrink-0 gap-1.5 rounded-xl bg-violet-600 text-[11px] font-bold text-white hover:bg-violet-700"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {state.av_api_key_portal ? 'Gerar nova' : 'Gerar chave'}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!state.av_api_key_portal}
                onClick={() => {
                  void navigator.clipboard
                    .writeText(state.av_api_key_portal || '')
                    .then(() => toast.success('Chave copiada para a área de transferência.'))
                    .catch(() => toast.error('Não foi possível copiar a chave.'))
                }}
                className="h-9 shrink-0 gap-1.5 rounded-xl text-[11px] font-bold"
              >
                <Copy className="h-3.5 w-3.5" /> Copiar
              </Button>
            </div>
            <p className="text-[11px] leading-snug text-muted-foreground">
              Gerar uma nova chave não invalida automaticamente quem já a usa — atualize as
              integrações externas antes de trocar.
            </p>
          </GroupCard>

          <GroupCard
            title="Observações"
            description="Anotações livres da equipe sobre configurações avançadas."
          >
            <TextAreaField
              label=""
              value={state.av_observacoes || ''}
              onChange={(v) => patch({ av_observacoes: v })}
              placeholder="Ex.: combinação de limites testada em 12/2025; contato do suporte de infra…"
              rows={3}
            />
          </GroupCard>

          <GroupCard
            title="Log / diagnóstico"
            description="Chaves já salvas na central e a data da última gravação de cada uma."
          >
            <Button
              type="button"
              disabled={diagLoading}
              onClick={() => void loadDiag()}
              className="h-8 gap-1.5 rounded-xl bg-violet-600 text-[11px] font-bold text-white hover:bg-violet-700"
            >
              <RefreshCw className={diagLoading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
              {diagLoading ? 'Carregando…' : 'Atualizar diagnóstico'}
            </Button>
            {diag && (
              <div className="space-y-1.5">
                {DIAG_KEYS.map(({ key, label }) => {
                  const savedAt = diag[key]
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-violet-100 bg-background px-3 py-2 dark:border-violet-900/40"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {savedAt ? (
                          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <HeartPulse className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <span className="min-w-0 truncate text-xs font-bold text-foreground">
                          {label}
                        </span>
                        <code className="hidden shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
                          {key}
                        </code>
                      </div>
                      {savedAt ? (
                        <Badge
                          variant="secondary"
                          className="shrink-0 bg-emerald-100 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        >
                          {new Date(savedAt).toLocaleString('pt-BR')}
                        </Badge>
                      ) : (
                        <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                          nunca salva
                        </span>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
            <p className="flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
              As chaves de sistema (Asaas, Suri AI, CRM) não aparecem aqui por segurança —
              gerencie-as na aba Integrações.
            </p>
          </GroupCard>
        </div>
      )}
    </AdminSectionPanel>
  )
}
