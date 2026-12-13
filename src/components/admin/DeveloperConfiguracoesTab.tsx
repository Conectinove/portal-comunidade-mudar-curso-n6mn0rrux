/**
 * Aba "Configurações" do Portal do Desenvolvedor — parâmetros gerais (rate limit,
 * retry de webhooks, retenção de logs) vindos de app_settings (admin-settings/dev_portal).
 * Somente leitura aqui: a edição acontece pelo botão "Edição avançada" do cabeçalho.
 */
import { Badge } from '@/components/ui/badge'
import { SlidersHorizontal } from 'lucide-react'
import type { DevPortalState } from './DeveloperPortalSection'

const ROWS: Array<{ label: string; value: (s: DevPortalState) => string; hint: string }> = [
  {
    label: 'Rate limit da API',
    value: (s) => `${s.api_rate_limit_min || '60'} req/min`,
    hint: 'Limite por chave no header x-api-key',
  },
  {
    label: 'Retry de webhooks',
    value: (s) => `máx. ${s.webhook_retry_max || '3'} tentativas`,
    hint: 'Reentrega em caso de falha do destino',
  },
  {
    label: 'Timeout de webhook',
    value: (s) => `${s.webhook_timeout_s || '10'} s`,
    hint: 'Tempo de espera pela resposta do destino',
  },
  {
    label: 'Retenção de logs',
    value: (s) => `${s.log_retention_days || '30'} dias`,
    hint: 'Registros de entrega em crm_logs',
  },
  {
    label: 'Versão da API',
    value: (s) => s.version || 'v1.0.0',
    hint: 'Selo exibido no cabeçalho do portal',
  },
]

export function DeveloperConfiguracoesTab({ state }: { state: DevPortalState }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center gap-2">
        <SlidersHorizontal
          className="h-4 w-4 text-violet-600 dark:text-violet-400"
          aria-hidden="true"
        />
        <h4 className="text-sm font-black text-foreground">Parâmetros do portal</h4>
        <Badge variant="outline" className="ml-auto text-[10px] font-bold">
          somente leitura — use "Edição avançada"
        </Badge>
      </div>
      <dl className="divide-y divide-border">
        {ROWS.map((r) => (
          <div key={r.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt>
              <p className="text-sm font-bold text-foreground">{r.label}</p>
              <p className="text-[11px] text-muted-foreground">{r.hint}</p>
            </dt>
            <dd className="text-sm font-black text-violet-700 dark:text-violet-300">
              {r.value(state)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default DeveloperConfiguracoesTab
