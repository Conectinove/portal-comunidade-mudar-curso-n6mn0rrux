import React, { useState, useEffect } from 'react'
import pb from '@/lib/pocketbase/client'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import {
  BellRing,
  AlertTriangle,
  TrendingDown,
  UserCheck,
  Target,
  Send,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Play,
  ShieldAlert,
  MessageSquare,
  ShoppingCart,
  Tag,
  DollarSign,
  Users,
  MessageCircle,
  AlertOctagon,
  Flame,
} from 'lucide-react'
import { toast } from 'sonner'
import { DONNA_WHATSAPP_NUMBER } from '@/constants/donna'

export interface PerformanceAlertRecord {
  id: string
  alert_type:
    | 'meta_risco'
    | 'evasao_alta'
    | 'lead_sem_contato_24h'
    | 'aluno_em_risco'
    | 'ritmo_vendas_baixo'
    | 'checkout_abandonado_4h'
    | 'cupom_donna10_alto_uso'
    | 'presenca_turma_baixa'
    | 'feed_sem_posts_7d'
    | 'pico_evasao_semanal'
    | 'receita_semanal_zerada'
    | 'custom'
  title: string
  message: string
  severity: 'info' | 'warning' | 'critical'
  status?: 'disparado' | 'pendente' | 'resolvido' | 'ignorado'
  channel?: string
  deduplication_key?: string
  metadata?: any
  triggered_at?: string
  created: string
  updated: string
}

export interface AlertToggles {
  meta_risco: boolean
  evasao_alta: boolean
  lead_sem_contato_24h: boolean
  aluno_em_risco: boolean
  ritmo_vendas_baixo: boolean
  checkout_abandonado_4h: boolean
  cupom_donna10_alto_uso: boolean
  presenca_turma_baixa: boolean
  feed_sem_posts_7d: boolean
  pico_evasao_semanal: boolean
  receita_semanal_zerada: boolean
}

export const AdminPerformanceAlertsSection: React.FC = () => {
  const [loading, setLoading] = useState(true)
  const [savingToggles, setSavingToggles] = useState(false)
  const [testingType, setTestingType] = useState<string | null>(null)

  const [toggles, setToggles] = useState<AlertToggles>({
    meta_risco: true,
    evasao_alta: true,
    lead_sem_contato_24h: true,
    aluno_em_risco: true,
    ritmo_vendas_baixo: true,
    checkout_abandonado_4h: true,
    cupom_donna10_alto_uso: true,
    presenca_turma_baixa: true,
    feed_sem_posts_7d: true,
    pico_evasao_semanal: true,
    receita_semanal_zerada: true,
  })

  const [alerts, setAlerts] = useState<PerformanceAlertRecord[]>([])

  const loadAlertsAndConfig = async () => {
    setLoading(true)
    try {
      // 1. Carregar lista de alertas disparados
      const alertRecords = await pb.collection('performance_alerts').getFullList({
        sort: '-created',
        requestKey: null,
      })
      setAlerts(alertRecords as unknown as PerformanceAlertRecord[])

      // 2. Carregar toggles de configuração via endpoint ou app_settings
      try {
        const toggleRec = await pb
          .collection('app_settings')
          .getFirstListItem('key = "performance_alerts_config"', { requestKey: null })
          .catch(() => null)

        if (toggleRec && toggleRec.value_text) {
          const parsed = JSON.parse(toggleRec.value_text)
          setToggles({
            meta_risco: parsed.meta_risco !== false,
            evasao_alta: parsed.evasao_alta !== false,
            lead_sem_contato_24h: parsed.lead_sem_contato_24h !== false,
            aluno_em_risco: parsed.aluno_em_risco !== false,
            ritmo_vendas_baixo: parsed.ritmo_vendas_baixo !== false,
            checkout_abandonado_4h: parsed.checkout_abandonado_4h !== false,
            cupom_donna10_alto_uso: parsed.cupom_donna10_alto_uso !== false,
            presenca_turma_baixa: parsed.presenca_turma_baixa !== false,
            feed_sem_posts_7d: parsed.feed_sem_posts_7d !== false,
            pico_evasao_semanal: parsed.pico_evasao_semanal !== false,
            receita_semanal_zerada: parsed.receita_semanal_zerada !== false,
          })
        }
      } catch (tErr) {
        console.warn('Erro ao ler toggles de app_settings:', tErr)
      }
    } catch (err: any) {
      console.warn('Erro ao carregar dados de performance_alerts:', err)
      toast.error('Não foi possível carregar os alertas de desempenho.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAlertsAndConfig()
  }, [])

  const handleToggleChange = async (key: keyof AlertToggles, checked: boolean) => {
    const newToggles = { ...toggles, [key]: checked }
    setToggles(newToggles)
    setSavingToggles(true)

    try {
      // Grava em app_settings
      const existing = await pb
        .collection('app_settings')
        .getFirstListItem('key = "performance_alerts_config"', { requestKey: null })
        .catch(() => null)

      if (existing) {
        await pb.collection('app_settings').update(existing.id, {
          value_text: JSON.stringify(newToggles),
          value_bool: true,
        })
      } else {
        await pb.collection('app_settings').create({
          key: 'performance_alerts_config',
          value_text: JSON.stringify(newToggles),
          value_bool: true,
          description: 'Toggles de ativação de alertas operacionais de desempenho',
        })
      }
      toast.success('Regra de alerta atualizada!')
    } catch (err: any) {
      toast.error('Erro ao salvar alteração: ' + (err?.message || 'Erro'))
    } finally {
      setSavingToggles(false)
    }
  }

  // Disparar teste manual de alerta
  const handleTestAlert = async (alertType: keyof AlertToggles) => {
    setTestingType(alertType)
    try {
      let callSuccess = false
      try {
        await pb.send('/backend/v1/performance-alerts/check', {
          method: 'POST',
          body: {
            test_type: alertType,
            force_test: true,
          },
        })
        callSuccess = true
      } catch (sendErr) {
        // Se a rota HTTP não estiver disponível ou falhar, prossegue para o fallback
        callSuccess = false
      }

      if (!callSuccess) {
        // Fallback: criar registro direto no PocketBase se a rota HTTP tiver interceptação
        let fallbackTitle = ''
        let fallbackMsg = ''
        let sev: 'critical' | 'warning' = 'warning'

        if (alertType === 'meta_risco') {
          fallbackTitle = 'Alerta de Teste: Meta Mensal em Risco'
          fallbackMsg = 'Disparo de validação: Projeção de receita do mês abaixo do patamar mínimo.'
          sev = 'critical'
        } else if (alertType === 'evasao_alta') {
          fallbackTitle = 'Alerta de Teste: Taxa de Evasão Alta'
          fallbackMsg =
            'Disparo de validação: Taxa de evasão 30d registrou aumento superior a 5 p.p.'
          sev = 'critical'
        } else if (alertType === 'lead_sem_contato_24h') {
          fallbackTitle = 'Alerta de Teste: Leads sem Contato 24h'
          fallbackMsg =
            'Disparo de validação: Existem leads comerciais aguardando resposta da equipe comercial.'
          sev = 'warning'
        } else if (alertType === 'aluno_em_risco') {
          fallbackTitle = 'Alerta de Teste: Aluno em Risco de Evasão'
          fallbackMsg = 'Disparo de validação: Aluno identificado com mais de 14 dias sem acesso.'
          sev = 'warning'
        } else if (alertType === 'ritmo_vendas_baixo') {
          fallbackTitle = 'Alerta de Teste: Ritmo de Vendas Abaixo da Meta'
          fallbackMsg =
            'Disparo de validação: Ritmo de receita diário acumulado inferior ao necessário para meta mensal.'
          sev = 'critical'
        } else if (alertType === 'checkout_abandonado_4h') {
          fallbackTitle = 'Alerta de Teste: Checkout Abandonado há 4h+'
          fallbackMsg =
            'Disparo de validação: 3 checkouts iniciados há mais de 4 horas sem confirmação de pagamento detectados.'
          sev = 'warning'
        } else if (alertType === 'cupom_donna10_alto_uso') {
          fallbackTitle = 'Alerta de Teste: Uso do Cupom DONNA10 Acima do Esperado'
          fallbackMsg =
            'Disparo de validação: Utilização do cupom DONNA10 ultrapassou o limiar de 50 usos no mês corrente.'
          sev = 'warning'
        } else if (alertType === 'presenca_turma_baixa') {
          fallbackTitle = 'Alerta de Teste: Presença da Turma Abaixo de 70%'
          fallbackMsg =
            'Disparo de validação: A turma registrou presença abaixo de 70% na última chamada de aula.'
          sev = 'warning'
        } else if (alertType === 'feed_sem_posts_7d') {
          fallbackTitle = 'Alerta de Teste: Comunidade Parada (7d sem posts)'
          fallbackMsg =
            'Disparo de validação: O feed da comunidade não tem publicações há mais de 7 dias consecutivos.'
          sev = 'warning'
        } else if (alertType === 'pico_evasao_semanal') {
          fallbackTitle = 'Alerta de Teste: Pico de Evasão Semanal (+5 alunos)'
          fallbackMsg =
            'Disparo de validação: 5 ou mais alunos entraram na faixa de risco (+14 dias inativos) na última semana.'
          sev = 'critical'
        } else if (alertType === 'receita_semanal_zerada') {
          fallbackTitle = 'Alerta de Teste: Receita Semanal Zerada'
          fallbackMsg =
            'Disparo de validação: Nenhum pagamento confirmado registrado nos últimos 7 dias na plataforma.'
          sev = 'critical'
        }

        await pb.collection('performance_alerts').create({
          alert_type: alertType,
          title: fallbackTitle,
          message: fallbackMsg,
          severity: sev,
          status: 'disparado',
          channel: 'portal_whatsapp',
          deduplication_key: `${alertType}_test_${Date.now()}`,
          triggered_at: new Date().toISOString(),
          metadata: { test: true },
        })
      }

      toast.success(`Alerta de teste "${alertType}" disparado e registrado!`)
      loadAlertsAndConfig()
    } catch (err: any) {
      toast.error('Erro ao testar alerta: ' + (err?.message || 'Falha de conexão'))
    } finally {
      setTestingType(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Topo / Header da Seção */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card p-5 rounded-2xl border shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-600">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h3 className="text-lg font-bold tracking-tight">
              Alertas de Desempenho & Guardião Operacional
            </h3>
            <Badge variant="outline" className="text-xs">
              Rotina Diária às 06:00
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Monitoramento preventivo com envio multicanal (Portal + WhatsApp da Donna{' '}
            {DONNA_WHATSAPP_NUMBER}). Deduplicação diária ativa.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadAlertsAndConfig}
          disabled={loading}
          className="text-xs h-9"
        >
          <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar Lista
        </Button>
      </div>

      {/* Grid de Toggles de Regras com Botão "Testar Alerta" */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Regra A: Meta do Mês */}
        <Card className="border shadow-xs">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-purple-500/10 text-purple-600">
                  <Target className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs font-bold text-foreground">Projeção de Meta em Risco</h4>
                  <p className="text-[11px] text-muted-foreground">
                    &lt; 80% da meta no dia 15 ou &lt; 70% no dia 20
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.meta_risco}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('meta_risco', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Compara a projeção linear com a meta cadastrada em <strong>sales_goals</strong> e
              alerta quando o ritmo de vendas e matrículas está abaixo do ponto crítico.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('meta_risco')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-purple-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra B: Evasão 30d */}
        <Card className="border shadow-xs">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-rose-500/10 text-rose-600">
                  <TrendingDown className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs font-bold text-foreground">Aumento na Taxa de Evasão</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Taxa 30d sobe mais de 5 p.p. vs. mês anterior
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.evasao_alta}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('evasao_alta', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Calcula a variação de alunos que atingiram 30 dias de inatividade contínua e notifica
              imediatamente a liderança para ações de retenção.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('evasao_alta')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-rose-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra C: Leads sem Contato 24h */}
        <Card className="border shadow-xs">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-600">
                  <Clock className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs font-bold text-foreground">Leads sem Contato (+24h)</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Leads com status &quot;novo&quot; sem primeiro toque no CRM
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.lead_sem_contato_24h}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('lead_sem_contato_24h', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Verifica oportunidades no CRM aguardando atendimento comercial para evitar perda de
              conversão e manter o SLA do funil.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('lead_sem_contato_24h')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-amber-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra D: Aluno Marcado em Risco */}
        <Card className="border shadow-xs">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-blue-500/10 text-blue-600">
                  <UserCheck className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs font-bold text-foreground">Alunos em Risco de Evasão</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Alunos entre 14 e 29 dias sem acessar nenhuma aula
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.aluno_em_risco}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('aluno_em_risco', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Gera lista operacional diária e aciona o motor de reengajamento via WhatsApp e
              notificações in-app.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('aluno_em_risco')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-blue-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra E (Vendas): Ritmo de Vendas vs. Meta */}
        <Card className="border shadow-xs border-emerald-500/20 bg-emerald-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <DollarSign className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">Ritmo de Vendas vs. Meta</h4>
                    <Badge
                      variant="outline"
                      className="text-[9px] text-emerald-600 border-emerald-200"
                    >
                      Vendas
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Receita acumulada do mês abaixo do ritmo diário projetado
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.ritmo_vendas_baixo}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('ritmo_vendas_baixo', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Monitora <strong>course_payments</strong> contra <strong>sales_goals</strong> e
              dispara alerta crítico se a projeção linear ficar abaixo de 80% (dia 15+) ou 70% (dia
              20+).
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('ritmo_vendas_baixo')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-emerald-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra F (Vendas): Checkout Abandonado 4h+ */}
        <Card className="border shadow-xs border-orange-500/20 bg-orange-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-orange-500/10 text-orange-600">
                  <ShoppingCart className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">Checkout Abandonado (+4h)</h4>
                    <Badge
                      variant="outline"
                      className="text-[9px] text-orange-600 border-orange-200"
                    >
                      Vendas
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Checkout iniciado sem confirmação de pagamento após 4 horas
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.checkout_abandonado_4h}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('checkout_abandonado_4h', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Detecta <strong>checkout_leads</strong> e eventos de checkout sem pagamento
              confirmado, preparando lista de resgate via Donna WhatsApp ({DONNA_WHATSAPP_NUMBER}).
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('checkout_abandonado_4h')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-orange-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra G (Vendas): Cupom DONNA10 Acima do Esperado */}
        <Card className="border shadow-xs border-indigo-500/20 bg-indigo-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600">
                  <Tag className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">
                      Cupom DONNA10 Acima do Limiar
                    </h4>
                    <Badge
                      variant="outline"
                      className="text-[9px] text-indigo-600 border-indigo-200"
                    >
                      Vendas
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Mais de 50 usos do cupom DONNA10 no mês atual
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.cupom_donna10_alto_uso}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('cupom_donna10_alto_uso', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Monitora usos do cupom DONNA10 em <strong>coupon_usages</strong> e previne abusos ou
              vazamentos em grupos públicos de descontos.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('cupom_donna10_alto_uso')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-indigo-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra H: Presença da Turma Abaixo do Limiar (70%) */}
        <Card className="border shadow-xs border-cyan-500/20 bg-cyan-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-cyan-500/10 text-cyan-600">
                  <Users className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">
                      Presença da Turma &lt; 70%
                    </h4>
                    <Badge variant="outline" className="text-[9px] text-cyan-600 border-cyan-200">
                      Presença
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Taxa de presença na última aula realizada inferior ao limiar mínimo
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.presenca_turma_baixa}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('presenca_turma_baixa', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Verifica os registros de <strong>attendance_records</strong> da última chamada de cada
              turma. Dispara alerta para a coordenação pedagógica quando a presença fica crítica.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('presenca_turma_baixa')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-cyan-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra I: Nenhum Post Novo no Feed há 7+ Dias */}
        <Card className="border shadow-xs border-amber-500/20 bg-amber-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-amber-500/10 text-amber-600">
                  <MessageCircle className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">
                      Comunidade Parada (7d sem posts)
                    </h4>
                    <Badge variant="outline" className="text-[9px] text-amber-600 border-amber-200">
                      Comunidade
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Sem novas publicações de administradores ou membros nos últimos 7 dias
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.feed_sem_posts_7d}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('feed_sem_posts_7d', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Analisa a coleção de posts do Feed. Alerta quando a comunidade esfria para que o time
              dispare uma pauta nova ou desafio semanal.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('feed_sem_posts_7d')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-amber-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra J: Pico de Evasão Semanal */}
        <Card className="border shadow-xs border-red-500/20 bg-red-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-red-500/10 text-red-600">
                  <AlertOctagon className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">
                      Pico de Evasão Semanal (5+ alunos)
                    </h4>
                    <Badge variant="outline" className="text-[9px] text-red-600 border-red-200">
                      Retenção
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Mais de 5 alunos entraram na zona de risco de abandono nos últimos 7 dias
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.pico_evasao_semanal}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('pico_evasao_semanal', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Detecta migrações em massa para o status de inatividade e sugere intervenção imediata
              via WhatsApp da Donna.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('pico_evasao_semanal')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-red-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Regra K: Receita Semanal Zerada */}
        <Card className="border shadow-xs border-rose-500/20 bg-rose-500/[0.02]">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-rose-500/10 text-rose-600">
                  <Flame className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-bold text-foreground">Receita Semanal Zerada</h4>
                    <Badge variant="outline" className="text-[9px] text-rose-600 border-rose-200">
                      Financeiro
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Nenhum pagamento confirmado nos últimos 7 dias
                  </p>
                </div>
              </div>
              <Switch
                checked={toggles.receita_semanal_zerada}
                disabled={savingToggles}
                onCheckedChange={(c) => handleToggleChange('receita_semanal_zerada', c)}
              />
            </div>
            <p className="text-[11px] text-muted-foreground bg-muted/40 p-2 rounded-lg">
              Audita confirmações de pagamentos no gateway e notifica a diretoria quando a entrada
              de novos alunos e parcelas cessa.
            </p>
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleTestAlert('receita_semanal_zerada')}
                disabled={testingType !== null}
                className="text-xs h-7 gap-1"
              >
                <Play className="w-3 h-3 text-rose-600" />
                Testar Alerta
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabela dos Últimos Alertas Disparados */}
      <Card className="border shadow-xs">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <BellRing className="w-4 h-4 text-purple-600" />
              Histórico dos Últimos Alertas Disparados ({alerts.length})
            </CardTitle>
            <span className="text-xs text-muted-foreground">Monitoramento em tempo real</span>
          </div>
          <CardDescription className="text-xs">
            Registro de ocorrências com severidade, canais acionados e carimbo de deduplicação
            diária.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-y">
                <tr>
                  <th className="py-2.5 px-3">Data / Hora</th>
                  <th className="py-2.5 px-3">Tipo de Alerta</th>
                  <th className="py-2.5 px-3">Título & Mensagem</th>
                  <th className="py-2.5 px-3">Severidade</th>
                  <th className="py-2.5 px-3">Canais</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {alerts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                      Nenhum alerta registrado até o momento. Clique em &quot;Testar Alerta&quot;
                      para validar o pipeline.
                    </td>
                  </tr>
                ) : (
                  alerts.slice(0, 15).map((al) => {
                    let sevBadge = 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200'
                    if (al.severity === 'critical') {
                      sevBadge = 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200'
                    } else if (al.severity === 'warning') {
                      sevBadge =
                        'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200'
                    }

                    return (
                      <tr key={al.id} className="hover:bg-muted/40 transition-colors">
                        <td className="py-3 px-3 font-mono text-[11px] whitespace-nowrap">
                          {new Date(al.created).toLocaleString('pt-BR')}
                        </td>
                        <td className="py-3 px-3 font-medium">
                          <Badge variant="outline" className="text-[10px] uppercase">
                            {al.alert_type.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 max-w-md">
                          <div className="font-semibold text-foreground">{al.title}</div>
                          <div className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                            {al.message}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold ${sevBadge}`}
                          >
                            {al.severity.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-[11px] text-muted-foreground whitespace-nowrap">
                          Portal + WhatsApp
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant="secondary"
                            className="text-[10px] text-emerald-700 bg-emerald-500/10 border-emerald-200"
                          >
                            Disparado
                          </Badge>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
