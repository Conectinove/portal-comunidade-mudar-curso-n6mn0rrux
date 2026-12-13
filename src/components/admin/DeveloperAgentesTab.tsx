/**
 * Aba "Agentes" do Portal do Desenvolvedor — estado dos agentes de IA do portal.
 * Lê o estado persistido em app_settings (admin-settings/dev_portal); sem agente
 * nativo Skip Cloud definido, explica de forma honesta o que existe (hook seo-ai,
 * assistente Donna no frontend) em vez de fingir uma lista de agentes.
 */
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { FOCUS_RING } from '@/lib/designTokens'
import { Bot, CheckCircle2, Cpu, Sparkles } from 'lucide-react'
import type { DevPortalState } from './DeveloperPortalSection'

const AGENT_FACTS = [
  {
    name: 'Refino de SEO (admin-settings/seo-ai)',
    status: 'ativo' as const,
    detail: 'Hook server-side Skip AI Gateway: reescreve títulos e meta descriptions dos painéis.',
  },
  {
    name: 'Assistente Donna (frontend)',
    status: 'ativo' as const,
    detail: 'Widgets DonnaExplica / AssistenteMudarCurso no portal do aluno — não é agente nativo.',
  },
  {
    name: 'Agente nativo Skip Cloud ($ai.agents)',
    status: 'inativo' as const,
    detail:
      'Nenhum agente persistente com memória definido neste portal. Ative sob demanda em uma rodada futura.',
  },
]

export function DeveloperAgentesTab({ state }: { state: DevPortalState }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge className="bg-violet-600 text-[10px] font-bold text-white">
          <Cpu className="mr-1 h-3 w-3" aria-hidden="true" />
          {state.agent_model || 'fast'}
        </Badge>
        <Badge variant="outline" className="text-[10px] font-bold">
          máx. {state.agent_max_steps || '12'} passos
        </Badge>
      </div>
      {AGENT_FACTS.map((a) => (
        <div key={a.name} className="rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={cn(
                  'grid h-8 w-8 shrink-0 place-items-center rounded-lg',
                  a.status === 'ativo'
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {a.status === 'ativo' ? (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bot className="h-4 w-4" aria-hidden="true" />
                )}
              </div>
              <p className="text-sm font-bold text-foreground">{a.name}</p>
            </div>
            <Badge
              variant="outline"
              className={cn(
                'text-[10px] font-bold',
                a.status === 'ativo'
                  ? 'border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300'
                  : 'text-muted-foreground',
              )}
            >
              {a.status === 'ativo' ? 'Ativo' : 'Não definido'}
            </Badge>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{a.detail}</p>
        </div>
      ))}
      <div className="flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
        <CheckCircle2
          className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400"
          aria-hidden="true"
        />
        <p className="text-[11px] text-muted-foreground">
          Agentes persistentes com memória exigem{' '}
          <code className="font-mono">$ai.agents.define</code> em uma migração — não são criados a
          partir deste painel (sem ativação automática).
        </p>
      </div>
    </div>
  )
}

export default DeveloperAgentesTab
