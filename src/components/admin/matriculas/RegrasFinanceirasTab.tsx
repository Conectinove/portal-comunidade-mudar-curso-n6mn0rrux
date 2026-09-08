import React, { useEffect, useState } from 'react'
import {
  Save,
  CreditCard,
  Percent,
  AlertTriangle,
  DollarSign,
  ShieldCheck,
  Check,
  Sparkles,
  Info,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { getFinancialRules, saveFinancialRules } from '@/services/community'
import type { EnrollmentFinancialRulesRecord } from '@/types/community'

export function RegrasFinanceirasTab() {
  const [activeTab, setActiveTab] = useState<
    'parcelamento' | 'descontos' | 'multas' | 'taxas' | 'politicas'
  >('parcelamento')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState<EnrollmentFinancialRulesRecord>({
    rule_key: 'default_rules',
    max_installments: 12,
    min_installment_value: 50,
    enrollment_fee: 0,
    pro_rata_enabled: true,
    auto_generate_carne: true,
    send_payment_reminder: true,
    reminder_days_before: 3,
    auto_suspension_overdue: true,
    suspension_days_after_due: 30,
    max_discount_percentage: 30,
    pix_discount_percentage: 10,
    family_discount_percentage: 15,
    cash_discount_percentage: 10,
    late_fee_percentage: 2,
    monthly_interest_percentage: 1,
    grace_period_days: 3,
    exemption_policy:
      'Isenção de juros mediante comprovação médica ou acordo prévio formalizado com a coordenação financeira em até 5 dias úteis.',
    material_fee: 0,
    certificate_fee: 0,
    class_replacement_fee: 35,
    refund_policy_text:
      'O cancelamento da matrícula e reembolso integral podem ser solicitados em até 7 dias após a confirmação da compra ou início das aulas, em conformidade com o Código de Defesa do Consumidor.\n\nApós esse prazo, o reembolso é proporcional às aulas ainda não ministradas com retenção de taxa administrativa de 10%.',
    full_refund_days: 7,
    allow_course_lock: true,
    overdue_suspension_rules_text:
      'Alunos com mensalidades vencidas há mais de 30 dias terão o acesso presencial e ao ambiente EAD temporariamente suspensos até regularização do débito ou formalização de acordo no polo de ensino.',
  })

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        setLoading(true)
        const data = await getFinancialRules()
        if (mounted && data) {
          setForm({
            ...data,
            refund_policy_text: (data.refund_policy_text || '').replace(/<[^>]+>/g, '').trim(),
            overdue_suspension_rules_text: (data.overdue_suspension_rules_text || '')
              .replace(/<[^>]+>/g, '')
              .trim(),
          })
        }
      } catch (err) {
        console.error('Erro ao carregar regras financeiras:', err)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [])

  const handleSave = async () => {
    try {
      setSaving(true)
      await saveFinancialRules({
        ...form,
        rule_key: 'default_rules',
      })
      toast.success('Regras financeiras salvas com sucesso!')
    } catch (err) {
      console.error('Erro ao salvar regras financeiras:', err)
      toast.error('Não foi possível salvar as regras financeiras.')
    } finally {
      setSaving(false)
    }
  }

  const tabs = [
    { id: 'parcelamento', label: 'Parcelamento', icon: CreditCard },
    { id: 'descontos', label: '% Descontos', icon: Percent },
    { id: 'multas', label: 'Multas & Juros', icon: AlertTriangle },
    { id: 'taxas', label: '$ Taxas', icon: DollarSign },
    { id: 'politicas', label: 'Políticas', icon: ShieldCheck },
  ] as const

  return (
    <div className="space-y-6">
      {/* Top Banner / Título conforme Print 3 */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-1 rounded-full bg-violet-600 inline-block" />
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              Regras Financeiras Avançadas
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Configure parcelamento, descontos, multas, taxas e políticas de reembolso.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="gradient-button rounded-2xl text-xs sm:text-sm font-black px-6 shadow-md hover:shadow-violet-500/25 shrink-0"
        >
          {saving ? (
            'Salvando...'
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Salvar Tudo
            </>
          )}
        </Button>
      </div>

      {/* Abas Superiores estilo Print 3 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 p-1.5 bg-violet-50/60 dark:bg-violet-950/20 rounded-2xl border border-violet-100/60 dark:border-violet-900/40">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap',
                isActive
                  ? 'bg-white dark:bg-zinc-900 text-violet-700 dark:text-violet-300 shadow-xs border border-violet-100 dark:border-zinc-800 font-black'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/50 dark:hover:bg-zinc-800/50',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Conteúdo da Aba Ativa */}
      {activeTab === 'parcelamento' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Card Esquerdo: Configuração de Parcelas */}
          <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-6">
            <h3 className="text-base font-black text-foreground">Configuração de Parcelas</h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Máximo de parcelas
                </label>
                <Input
                  type="number"
                  min={1}
                  max={48}
                  value={form.max_installments}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, max_installments: Number(e.target.value) || 1 }))
                  }
                  className="w-28 text-right font-black rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Valor mínimo parcela (R$)
                </label>
                <Input
                  type="number"
                  min={0}
                  step={5}
                  value={form.min_installment_value}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, min_installment_value: Number(e.target.value) || 0 }))
                  }
                  className="w-28 text-right font-black rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Taxa de matrícula (R$)
                </label>
                <Input
                  type="number"
                  min={0}
                  step={10}
                  value={form.enrollment_fee}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, enrollment_fee: Number(e.target.value) || 0 }))
                  }
                  className="w-28 text-right font-black rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-border/60">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-foreground block">
                    Cálculo pro-rata ativado
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Calcula dias restantes do mês para o 1º vencimento
                  </span>
                </div>
                <Switch
                  checked={form.pro_rata_enabled}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, pro_rata_enabled: checked }))
                  }
                />
              </div>
            </div>
          </Surface>

          {/* Card Direito: Automações de Cobrança */}
          <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-6">
            <h3 className="text-base font-black text-foreground">Automações de Cobrança</h3>

            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Gerar carnê automaticamente
                </label>
                <Switch
                  checked={form.auto_generate_carne}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, auto_generate_carne: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Enviar lembrete de pagamento
                </label>
                <Switch
                  checked={form.send_payment_reminder}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, send_payment_reminder: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Dias antes do vencimento
                </label>
                <Input
                  type="number"
                  min={0}
                  max={30}
                  value={form.reminder_days_before}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, reminder_days_before: Number(e.target.value) || 0 }))
                  }
                  className="w-28 text-right font-black rounded-xl"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="text-xs sm:text-sm font-bold text-foreground">
                  Suspensão automática por inadimplência
                </label>
                <Switch
                  checked={form.auto_suspension_overdue}
                  onCheckedChange={(checked) =>
                    setForm((p) => ({ ...p, auto_suspension_overdue: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-4 pt-2 border-t border-border/60">
                <div>
                  <span className="text-xs sm:text-sm font-bold text-foreground block">
                    Dias para suspensão após vencimento
                  </span>
                  <span className="text-[11px] text-muted-foreground block">
                    Bloqueio do portal e presença após prazo
                  </span>
                </div>
                <Input
                  type="number"
                  min={1}
                  max={120}
                  value={form.suspension_days_after_due}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      suspension_days_after_due: Number(e.target.value) || 30,
                    }))
                  }
                  className="w-28 text-right font-black rounded-xl"
                />
              </div>
            </div>
          </Surface>
        </div>
      )}

      {/* Aba % Descontos */}
      {activeTab === 'descontos' && (
        <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-6 max-w-2xl">
          <div>
            <h3 className="text-base font-black text-foreground">Políticas e Descontos</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Defina os limites de abatimento concedidos nos canais online e balcão presencial.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Percentual máximo de desconto permitido (%)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Trava administrativa para negociadores e secretários
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.max_discount_percentage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, max_discount_percentage: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Desconto para pagamento via PIX (%)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Aplicado automaticamente na tela de pagamento
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.pix_discount_percentage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, pix_discount_percentage: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Desconto irmão / familiar (%)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Para alunos da mesma família matriculados no mesmo polo
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.family_discount_percentage}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    family_discount_percentage: Number(e.target.value) || 0,
                  }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Desconto pagamento à vista integral (%)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Para quitação do curso completo em 1 única parcela
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.cash_discount_percentage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, cash_discount_percentage: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>
          </div>
        </Surface>
      )}

      {/* Aba Multas & Juros */}
      {activeTab === 'multas' && (
        <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-6 max-w-2xl">
          <div>
            <h3 className="text-base font-black text-foreground">Multas e Juros por Atraso</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Valores calculados automaticamente na geração de 2ª via e régua de cobrança.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Multa moratória por atraso (%)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Padrão do CDC: 2,00% sobre o valor da parcela vencida
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={form.late_fee_percentage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, late_fee_percentage: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Juros de mora mensais (% ao mês)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Padrão 1,00% a.m. calculado pro-rata die
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={10}
                step={0.1}
                value={form.monthly_interest_percentage}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    monthly_interest_percentage: Number(e.target.value) || 0,
                  }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Dias de carência sem incidência
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Tolerância concedida antes de cobrar multa/juros
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={30}
                value={form.grace_period_days}
                onChange={(e) =>
                  setForm((p) => ({ ...p, grace_period_days: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <label className="text-xs sm:text-sm font-bold text-foreground block">
                Política de Isenção / Acordos
              </label>
              <Textarea
                rows={3}
                value={form.exemption_policy}
                onChange={(e) => setForm((p) => ({ ...p, exemption_policy: e.target.value }))}
                className="rounded-2xl text-xs"
                placeholder="Descreva quando um aluno pode solicitar anistia de juros e multas..."
              />
            </div>
          </div>
        </Surface>
      )}

      {/* Aba Taxas */}
      {activeTab === 'taxas' && (
        <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-6 max-w-2xl">
          <div>
            <h3 className="text-base font-black text-foreground">Taxas e Serviços Adicionais</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Valores cobrados por serviços administrativos avulsos.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Taxa de material didático (R$)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Apostilas impressas e kits presenciais
                </span>
              </div>
              <Input
                type="number"
                min={0}
                value={form.material_fee}
                onChange={(e) =>
                  setForm((p) => ({ ...p, material_fee: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Taxa de 2ª via de certificado impresso (R$)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  O certificado digital é gratuito; físico com taxa
                </span>
              </div>
              <Input
                type="number"
                min={0}
                value={form.certificate_fee}
                onChange={(e) =>
                  setForm((p) => ({ ...p, certificate_fee: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Taxa de reposição de aula presencial (R$)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Reposição de aula perdida com tutor individual
                </span>
              </div>
              <Input
                type="number"
                min={0}
                value={form.class_replacement_fee}
                onChange={(e) =>
                  setForm((p) => ({ ...p, class_replacement_fee: Number(e.target.value) || 0 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>
          </div>
        </Surface>
      )}

      {/* Aba Políticas */}
      {activeTab === 'politicas' && (
        <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-6 max-w-3xl">
          <div>
            <h3 className="text-base font-black text-foreground">
              Políticas Acadêmico-Financeiras
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Diretrizes de cancelamento, reembolso, trancamento e suspensão automática.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Prazo para reembolso integral (dias)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Direito de arrependimento e cancelamento CDC
                </span>
              </div>
              <Input
                type="number"
                min={0}
                max={90}
                value={form.full_refund_days}
                onChange={(e) =>
                  setForm((p) => ({ ...p, full_refund_days: Number(e.target.value) || 7 }))
                }
                className="w-28 text-right font-black rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs sm:text-sm font-bold text-foreground block">
                  Permitir trancamento temporário de matrícula
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Pausa de até 6 meses mediante requerimento
                </span>
              </div>
              <Switch
                checked={form.allow_course_lock}
                onCheckedChange={(checked) =>
                  setForm((p) => ({ ...p, allow_course_lock: checked }))
                }
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <label className="text-xs sm:text-sm font-bold text-foreground block">
                Texto da Política de Reembolso e Cancelamento
              </label>
              <Textarea
                rows={4}
                value={form.refund_policy_text}
                onChange={(e) => setForm((p) => ({ ...p, refund_policy_text: e.target.value }))}
                className="rounded-2xl text-xs leading-relaxed"
                placeholder="Descreva as condições de rescisão contratual..."
              />
            </div>

            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <label className="text-xs sm:text-sm font-bold text-foreground block">
                Regras de Inadimplência e Bloqueio de Acesso
              </label>
              <Textarea
                rows={4}
                value={form.overdue_suspension_rules_text}
                onChange={(e) =>
                  setForm((p) => ({ ...p, overdue_suspension_rules_text: e.target.value }))
                }
                className="rounded-2xl text-xs leading-relaxed"
                placeholder="Descreva as sanções e procedimentos em caso de falta de pagamento..."
              />
            </div>
          </div>
        </Surface>
      )}
    </div>
  )
}
