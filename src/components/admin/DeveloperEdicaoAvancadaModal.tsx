/**
 * Modal "Edição avançada" do Portal do Desenvolvedor — edita os parâmetros do painel
 * (versão, rate limit, retry/timeout de webhooks, agentes, MCP, retenção de logs) e
 * persiste em app_settings (admin-settings/dev_portal) via saveAdminSection.
 */
import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { LoaderCircle } from 'lucide-react'
import { toast } from 'sonner'
import type { DevPortalState } from './DeveloperPortalSection'

const TEXT_FIELDS: Array<{ key: keyof DevPortalState; label: string; placeholder: string }> = [
  { key: 'version', label: 'Versão da API', placeholder: 'v1.0.0' },
  { key: 'api_rate_limit_min', label: 'Rate limit (req/min)', placeholder: '60' },
  { key: 'webhook_retry_max', label: 'Retry máx. de webhooks', placeholder: '3' },
  { key: 'webhook_timeout_s', label: 'Timeout de webhook (s)', placeholder: '10' },
  { key: 'agent_max_steps', label: 'Máx. passos por agente', placeholder: '12' },
  { key: 'agent_model', label: 'Modelo de IA padrão', placeholder: 'fast' },
  {
    key: 'mcp_tool_allowlist',
    label: 'Allowlist MCP (vazio = todas)',
    placeholder: 'listar_cursos, buscar_curso',
  },
  { key: 'log_retention_days', label: 'Retenção de logs (dias)', placeholder: '30' },
]

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: DevPortalState
  onSave: (next: DevPortalState) => Promise<boolean>
}

export function DeveloperEdicaoAvancadaModal({ open, onOpenChange, state, onSave }: Props) {
  const [draft, setDraft] = useState<DevPortalState>(state)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) setDraft(state)
  }, [open, state])

  const handleSubmit = async () => {
    setSaving(true)
    const ok = await onSave(draft)
    setSaving(false)
    if (!ok) {
      toast.error('Revise os valores e tente novamente.')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edição avançada do Portal do Desenvolvedor</DialogTitle>
          <DialogDescription>
            Parâmetros das credenciais, conexões e integrações. Permissões atuais preservadas —
            nenhuma ativação automática.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          {TEXT_FIELDS.map((f) => (
            <div key={String(f.key)} className="space-y-1.5">
              <Label htmlFor={`dv-adv-${String(f.key)}`}>{f.label}</Label>
              <Input
                id={`dv-adv-${String(f.key)}`}
                value={String(draft[f.key] ?? '')}
                placeholder={f.placeholder}
                autoComplete="off"
                onChange={(ev) => setDraft((prev) => ({ ...prev, [f.key]: ev.target.value }))}
              />
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl border p-3 sm:col-span-2">
            <div>
              <Label htmlFor="dv-adv-mcp-writes" className="font-bold">
                Escrita no MCP
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Permite que tools de escrita do proxy MCP executem (sempre com confirmação).
              </p>
            </div>
            <Switch
              id="dv-adv-mcp-writes"
              checked={draft.mcp_allow_writes === true}
              onCheckedChange={(checked) =>
                setDraft((prev) => ({ ...prev, mcp_allow_writes: checked }))
              }
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            Salvar parâmetros
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default DeveloperEdicaoAvancadaModal
