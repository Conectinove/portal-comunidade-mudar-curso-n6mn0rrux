import React from 'react'
import { Target, ExternalLink, ShieldCheck, Check, Sparkles } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import type { GoogleAdsPortalConfig } from '@/services/portalConfigService'

interface GoogleAdsSettingsCardProps {
  value?: GoogleAdsPortalConfig
  onChange: (config: GoogleAdsPortalConfig) => void
}

export function GoogleAdsSettingsCard({ value, onChange }: GoogleAdsSettingsCardProps) {
  const current: GoogleAdsPortalConfig = value || {
    ads_conversion_id: '',
    enabled: false,
    labels: {
      purchase: '',
      lead_creative: '',
      company_partner: '',
      user_signup: '',
    },
  }

  const isConfigured = Boolean(
    current.ads_conversion_id && current.ads_conversion_id.trim().length > 0,
  )

  const handleIdChange = (id: string) => {
    let clean = id.trim().toUpperCase()
    if (clean && !clean.startsWith('AW-') && !clean.startsWith('G-')) {
      clean = `AW-${clean}`
    }
    onChange({
      ...current,
      ads_conversion_id: clean,
    })
  }

  const handleToggle = (enabled: boolean) => {
    onChange({
      ...current,
      enabled,
    })
  }

  const handleLabelChange = (
    key:
      | 'purchase'
      | 'lead_creative'
      | 'company_partner'
      | 'user_signup'
      | 'certificate_issued'
      | 'course_enrollment'
      | 'lesson_completed'
      | 'course_completed'
      | 'track_challenge_claimed',
    val: string,
  ) => {
    onChange({
      ...current,
      labels: {
        ...(current.labels || {}),
        [key]: val.trim(),
      },
    })
  }

  return (
    <Card className="p-5 sm:p-6 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-sm">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-foreground">
                Google Ads — Rastreamento de Conversões
              </h3>
              <Badge
                variant={isConfigured && current.enabled ? 'default' : 'outline'}
                className={`text-[10px] font-bold ${
                  isConfigured && current.enabled
                    ? 'bg-emerald-600 text-white'
                    : 'text-muted-foreground'
                }`}
              >
                {isConfigured && current.enabled ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3 w-3" /> Ativo
                  </span>
                ) : (
                  'Não configurado'
                )}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Dispara eventos de conversão reais para otimização de campanhas de tráfego pago no
              Google.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Label
            htmlFor="ads-enable-switch"
            className="text-xs font-bold text-muted-foreground cursor-pointer"
          >
            {current.enabled ? 'Ativado' : 'Desativado'}
          </Label>
          <Switch id="ads-enable-switch" checked={current.enabled} onCheckedChange={handleToggle} />
        </div>
      </div>

      {/* ID de conversão principal */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-bold text-foreground">
            ID de Conversão do Google Ads (Conversion ID)
          </Label>
          <a
            href="https://ads.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
          >
            Abrir Google Ads <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <Input
          value={current.ads_conversion_id || ''}
          onChange={(e) => handleIdChange(e.target.value)}
          placeholder="Ex: AW-123456789"
          className="font-mono text-xs uppercase rounded-xl"
        />
        <p className="text-[11px] text-muted-foreground">
          Formato: <strong className="font-mono">AW-XXXXXXXXX</strong>. Deixe em branco se não
          estiver rodando campanhas do Google Ads (nenhum script será carregado).
        </p>
      </div>

      {/* Labels de Conversão Customizáveis */}
      <div className="space-y-3 pt-2 border-t border-border/60">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" /> Rótulos (Labels) de Ação de Conversão
          </h4>
          <span className="text-[10px] text-muted-foreground">
            Opcionais, mas altamente recomendados
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>🛒 Compra Finalizada (Checkout)</span>
              <span className="text-[10px] text-emerald-600 font-extrabold">com valor em R$</span>
            </Label>
            <Input
              value={current.labels?.purchase || ''}
              onChange={(e) => handleLabelChange('purchase', e.target.value)}
              placeholder="Ex: aBcDeFgHiJkLmNoP"
              className="font-mono text-xs h-8 rounded-lg"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado no pagamento com o valor real da transação e ID do pedido.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>🎯 Lead Capturado (Carreiras)</span>
              <span className="text-[10px] text-violet-600 font-extrabold">creative_leads</span>
            </Label>
            <Input
              value={current.labels?.lead_creative || ''}
              onChange={(e) => handleLabelChange('lead_creative', e.target.value)}
              placeholder="Ex: xYz1234AbCdEfGh"
              className="font-mono text-xs h-8 rounded-lg"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado quando o visitante envia formulário de material ou contato em Carreiras.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>🏢 Cadastro Empresa / B2B</span>
              <span className="text-[10px] text-pink-600 font-extrabold">
                company_registrations
              </span>
            </Label>
            <Input
              value={current.labels?.company_partner || ''}
              onChange={(e) => handleLabelChange('company_partner', e.target.value)}
              placeholder="Ex: pQrStUvWxYz123"
              className="font-mono text-xs h-8 rounded-lg"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado no cadastro de parcerias corporativas e contratação de talentos.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>👤 Cadastro de Aluno / Conta</span>
              <span className="text-[10px] text-indigo-600 font-extrabold">sign_up</span>
            </Label>
            <Input
              value={current.labels?.user_signup || ''}
              onChange={(e) => handleLabelChange('user_signup', e.target.value)}
              placeholder="Ex: 987654321AbCdEf"
              className="font-mono text-xs h-8 rounded-lg"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado quando um novo membro cria conta na comunidade ou LMS.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>🎓 Emissão de Certificado</span>
              <span className="text-[10px] text-amber-600 font-extrabold">certificate_issued</span>
            </Label>
            <Input
              value={current.labels?.certificate_issued || ''}
              onChange={(e) => handleLabelChange('certificate_issued', e.target.value)}
              placeholder="Ex: CerT1f1caT3LaB3l"
              className="font-mono text-xs h-8 rounded-lg bg-background"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado quando um aluno emite ou visualiza seu certificado oficial de conclusão.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>📝 Matrícula em Curso</span>
              <span className="text-[10px] text-blue-600 font-extrabold">course_enrollment</span>
            </Label>
            <Input
              value={current.labels?.course_enrollment || ''}
              onChange={(e) => handleLabelChange('course_enrollment', e.target.value)}
              placeholder="Ex: Enr0llM3ntLaB3l"
              className="font-mono text-xs h-8 rounded-lg bg-background"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado quando o aluno se matricula em uma nova formação ou curso.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>▶️ Conclusão de Aula</span>
              <span className="text-[10px] text-teal-600 font-extrabold">lesson_completed</span>
            </Label>
            <Input
              value={current.labels?.lesson_completed || ''}
              onChange={(e) => handleLabelChange('lesson_completed', e.target.value)}
              placeholder="Ex: L3ss0nC0mpl3t3"
              className="font-mono text-xs h-8 rounded-lg bg-background"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado no progresso pedagógico ao marcar uma aula como finalizada.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border bg-muted/20">
            <Label className="text-xs font-bold flex items-center justify-between">
              <span>🏆 Conclusão de Curso</span>
              <span className="text-[10px] text-emerald-600 font-extrabold">course_completed</span>
            </Label>
            <Input
              value={current.labels?.course_completed || ''}
              onChange={(e) => handleLabelChange('course_completed', e.target.value)}
              placeholder="Ex: C0urs3D0n3LaB"
              className="font-mono text-xs h-8 rounded-lg bg-background"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado ao completar 100% das aulas de um curso.
            </p>
          </div>

          <div className="space-y-1.5 p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 md:col-span-2">
            <Label className="text-xs font-bold flex items-center justify-between text-amber-700 dark:text-amber-300">
              <span className="flex items-center gap-1.5">
                ⚡ Resgate de Desafio / Marco da Trilha
              </span>
              <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400">
                track_challenge_claimed
              </span>
            </Label>
            <Input
              value={current.labels?.track_challenge_claimed || ''}
              onChange={(e) => handleLabelChange('track_challenge_claimed', e.target.value)}
              placeholder="Ex: Ch4ll3ng3Cl41m"
              className="font-mono text-xs h-8 rounded-lg bg-background"
            />
            <p className="text-[10px] text-muted-foreground">
              Disparado ao resgatar XP e insígnias em desafios de trilhas de aprendizado.
            </p>
          </div>
        </div>
      </div>

      {/* Tutorial Passo a Passo no Google Ads */}
      <div className="rounded-xl border border-blue-100 bg-blue-50/50 dark:border-blue-900/40 dark:bg-blue-950/20 p-3.5 text-xs space-y-2">
        <div className="font-bold text-foreground flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          Como obter o ID de Conversão e os Rótulos no Google Ads:
        </div>
        <ol className="list-decimal list-inside space-y-1 text-muted-foreground text-[11px] pl-1 leading-relaxed">
          <li>
            No Google Ads (<code className="font-mono">ads.google.com</code>), acesse{' '}
            <strong>Metas &rarr; Conversões &rarr; Resumo</strong>.
          </li>
          <li>
            Clique em <strong>+ Nova ação de conversão &rarr; Site</strong> e informe a URL do
            portal (<code className="font-mono">mudarcurso.com.br</code>).
          </li>
          <li>
            Crie a conversão desejada (ex: Compra, Lead, Cadastro) e escolha{' '}
            <strong>Instalar a tag por conta própria</strong>.
          </li>
          <li>
            Copie o <strong>ID de Conversão</strong> (ex:{' '}
            <code className="font-mono font-bold">AW-123456789</code>) e o{' '}
            <strong>Rótulo de Conversão</strong> (label alfanumérico após a barra{' '}
            <code className="font-mono">AW-XXXXX/AbCdEf</code>).
          </li>
          <li>
            Cole nos campos correspondentes acima e salve. Sem dados configurados, nada é executado.
          </li>
        </ol>
      </div>
    </Card>
  )
}

export default GoogleAdsSettingsCard
