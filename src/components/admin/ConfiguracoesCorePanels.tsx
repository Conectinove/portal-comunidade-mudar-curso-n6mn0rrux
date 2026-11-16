import { useEffect, useState, type ReactNode } from 'react'
import {
  Check,
  LoaderCircle,
  Save,
  Palette,
  FileBarChart,
  Blocks,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import {
  getAdminSection,
  saveAdminSection,
  type AdminSectionState,
  type AdminSettingsKey,
} from '@/lib/adminSettingsClient'

/* ===================================================================== */
/* Base: card de seção com carregar/salvar via adminSettingsClient       */
/* ===================================================================== */

interface AdminSectionPanelProps {
  /** Chave da seção em app_settings (via hook /backend/v1/admin-settings/{key}). */
  settingsKey: AdminSettingsKey
  title: string
  description: string
  icon: LucideIcon
  children: (state: AdminSectionState, patch: (p: AdminSectionState) => void) => ReactNode
  onSaved?: (state: AdminSectionState) => void
}

export function AdminSectionPanel({
  settingsKey,
  title,
  description,
  icon: Icon,
  children,
  onSaved,
}: AdminSectionPanelProps) {
  const [state, setState] = useState<AdminSectionState>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    void getAdminSection(settingsKey).then((v) => {
      if (alive) {
        setState(v || {})
        setLoading(false)
      }
    })
    return () => {
      alive = false
    }
  }, [settingsKey])

  const patch = (p: AdminSectionState) => setState((prev) => ({ ...prev, ...p }))

  const handleSave = async () => {
    setSaving(true)
    try {
      const ok = await saveAdminSection(settingsKey, state)
      if (ok) {
        toast.success(`${title}: configurações salvas!`)
        setJustSaved(true)
        onSaved?.(state)
        window.setTimeout(() => setJustSaved(false), 2000)
      } else {
        toast.error(`${title}: não foi possível salvar. Tente novamente.`)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-2xl border border-violet-100 bg-card p-5 shadow-xs dark:border-violet-900/50">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-md">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">{title}</h2>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="h-9 shrink-0 gap-2 rounded-xl bg-violet-600 text-xs font-bold text-white hover:bg-violet-700"
        >
          {saving ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : justSaved ? (
            <Check className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {justSaved ? 'Salvo!' : 'Salvar'}
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-xs font-bold text-muted-foreground">
          <LoaderCircle className="h-4 w-4 animate-spin text-violet-500" />
          Carregando…
        </div>
      ) : (
        <div className="pt-5">{children(state, patch)}</div>
      )}
    </div>
  )
}

/* ===================================================================== */
/* Controles compartilhados                                              */
/* ===================================================================== */

export function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-violet-100 bg-violet-50/40 px-4 py-3 transition hover:border-violet-200 dark:border-violet-900/40 dark:bg-violet-950/20">
      <span className="min-w-0">
        <span className="block text-xs font-bold text-foreground">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] text-muted-foreground">{hint}</span>}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  )
}

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-foreground">{label}</label>
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-9 rounded-xl text-xs"
      />
    </div>
  )
}

export function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: Array<{ value: string; label: string }>
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-foreground">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-xl border border-input bg-transparent px-3 text-xs font-bold shadow-xs outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-300 dark:bg-card"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/* ===================================================================== */
/* 1) Aparência — tema, cores e identidade (logo)                        */
/* ===================================================================== */

const THEME_PRESETS = [
  { id: 'violet', label: 'Violeta (padrão)', from: '#7c3aed', to: '#db2777' },
  { id: 'blue', label: 'Azul institucional', from: '#2563eb', to: '#0891b2' },
  { id: 'green', label: 'Verde crescimento', from: '#059669', to: '#84cc16' },
  { id: 'amber', label: 'Âmbar energia', from: '#d97706', to: '#ef4444' },
  { id: 'slate', label: 'Grafite sóbrio', from: '#334155', to: '#0f172a' },
]

export function AparenciaPanel() {
  return (
    <AdminSectionPanel
      settingsKey="aparencia"
      title="Aparência"
      description="Tema visual, cores da identidade e logo do portal."
      icon={Palette}
    >
      {(state, patch) => (
        <div className="space-y-5">
          <SelectField
            label="Tema do portal"
            value={state.ap_theme || 'system'}
            onChange={(v) => patch({ ap_theme: v as 'system' | 'light' | 'dark' })}
            options={[
              { value: 'system', label: 'Seguir o sistema (claro/escuro)' },
              { value: 'light', label: 'Claro' },
              { value: 'dark', label: 'Escuro' },
            ]}
          />

          <div className="space-y-2">
            <span className="block text-xs font-bold text-foreground">
              Gradiente da identidade (cabeçalhos e botões)
            </span>
            <div className="flex flex-wrap gap-2">
              {THEME_PRESETS.map((p) => {
                const active = (state.ap_gradient_id || 'violet') === p.id
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => patch({ ap_gradient_id: p.id })}
                    className={cn(
                      'flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold transition',
                      active
                        ? 'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300'
                        : 'border-violet-100 text-muted-foreground hover:border-violet-300 dark:border-violet-900/40',
                    )}
                  >
                    <span
                      className="h-5 w-5 rounded-full shadow-inner"
                      style={{ background: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
                    />
                    {p.label}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="URL do logo (PNG/SVG)"
              value={state.ap_logo_url || ''}
              onChange={(v) => patch({ ap_logo_url: v })}
              placeholder="https://... ou /logo.png"
            />
            <TextField
              label="Nome exibido do portal"
              value={state.ap_portal_name || ''}
              onChange={(v) => patch({ ap_portal_name: v })}
              placeholder="Comunidade MudarCurso"
            />
          </div>

          <ToggleRow
            label="Habilitar modo compacto"
            hint="Reduz espaçamentos e tamanhos de cartão em todo o portal."
            checked={Boolean(state.ap_compact_mode)}
            onChange={(v) => patch({ ap_compact_mode: v })}
          />
        </div>
      )}
    </AdminSectionPanel>
  )
}

/* ===================================================================== */
/* 2) Boletim Automático — agendamento por turma e individual            */
/* ===================================================================== */

const BOLETIM_PERIODO_OPTS = [
  { value: 'semanal', label: 'Semanal' },
  { value: 'mensal', label: 'Mensal' },
  { value: 'bimestral', label: 'Bimestral' },
]

export function BoletimPanel() {
  return (
    <AdminSectionPanel
      settingsKey="boletim"
      title="Boletim Automático"
      description="Agendamento de boletins por turma e disparos individuais por aluno."
      icon={FileBarChart}
    >
      {(state, patch) => (
        <div className="space-y-5">
          {/* Agendamento por turma */}
          <div className="space-y-3 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 dark:border-violet-900/40 dark:bg-violet-950/20">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-foreground">Agendamento por turma</h3>
                <p className="text-[11px] text-muted-foreground">
                  Envia o boletim consolidado para todos os alunos da turma escolhida.
                </p>
              </div>
              <Switch
                checked={Boolean(state.bo_turma_enabled)}
                onCheckedChange={(v) => patch({ bo_turma_enabled: v })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <SelectField
                label="Turma alvo"
                value={state.bo_turma_alvo || 'todas'}
                onChange={(v) => patch({ bo_turma_alvo: v })}
                options={[
                  { value: 'todas', label: 'Todas as turmas' },
                  { value: 'serpro', label: 'Turma 1 — SERPRÓ' },
                  { value: 'redacao', label: 'Turma Oficial — Redação 1000' },
                  { value: 'informatica', label: 'Turma — Informática Essencial' },
                ]}
              />
              <SelectField
                label="Periodicidade"
                value={state.bo_turma_periodo || 'semanal'}
                onChange={(v) => patch({ bo_turma_periodo: v })}
                options={BOLETIM_PERIODO_OPTS}
              />
              <TextField
                label="Hora do envio"
                type="time"
                value={state.bo_turma_hora || '08:00'}
                onChange={(v) => patch({ bo_turma_hora: v })}
              />
            </div>
            <ToggleRow
              label="Incluir envio por WhatsApp"
              hint="Além do e-mail, dispara o boletim da turma via Suri AI."
              checked={Boolean(state.bo_turma_whatsapp)}
              onChange={(v) => patch({ bo_turma_whatsapp: v })}
            />
          </div>

          {/* Disparo individual */}
          <div className="space-y-3 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 dark:border-violet-900/40 dark:bg-violet-950/20">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-foreground">Boletim individual</h3>
                <p className="text-[11px] text-muted-foreground">
                  Envia o boletim apenas para o aluno informado (e-mail cadastrado).
                </p>
              </div>
              <Switch
                checked={Boolean(state.bo_individual_enabled)}
                onCheckedChange={(v) => patch({ bo_individual_enabled: v })}
              />
            </div>
            <TextField
              label="E-mail do aluno (individual)"
              type="email"
              value={state.bo_individual_email || ''}
              onChange={(v) => patch({ bo_individual_email: v })}
              placeholder="aluno@email.com"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                label="Periodicidade"
                value={state.bo_individual_periodo || 'mensal'}
                onChange={(v) => patch({ bo_individual_periodo: v })}
                options={BOLETIM_PERIODO_OPTS}
              />
              <TextField
                label="Dia do mês (1 a 28)"
                type="number"
                value={state.bo_individual_dia || '1'}
                onChange={(v) => patch({ bo_individual_dia: v })}
              />
            </div>
          </div>

          <ToggleRow
            label="Notificar administradores em caso de falha no envio"
            checked={Boolean(state.bo_alertar_falhas)}
            onChange={(v) => patch({ bo_alertar_falhas: v })}
          />
        </div>
      )}
    </AdminSectionPanel>
  )
}

/* ===================================================================== */
/* 3) Módulos — ativação e organização dos módulos do portal             */
/* ===================================================================== */

const MODULE_ITEMS: Array<{ key: string; label: string; hint: string }> = [
  { key: 'md_sala_de_aula', label: 'Sala de Aula', hint: 'Aulas, trilhas e progresso dos cursos.' },
  { key: 'md_comunidade', label: 'Comunidade', hint: 'Feed, posts e interações entre alunos.' },
  { key: 'md_boletim', label: 'Boletim', hint: 'Relatórios automáticos de desempenho.' },
  { key: 'md_carreiras', label: 'Carreiras & Vagas', hint: 'Oportunidades publicadas no portal.' },
  { key: 'md_gamificacao', label: 'Gamificação', hint: 'XP, níveis, ofensiva e recompensas.' },
  { key: 'md_certificados', label: 'Certificados', hint: 'Emissão e download de certificados.' },
]

export function ModulosPanel() {
  return (
    <AdminSectionPanel
      settingsKey="modulos"
      title="Módulos"
      description="Ativa, desativa e organiza os módulos visíveis do portal."
      icon={Blocks}
    >
      {(state, patch) => (
        <div className="space-y-3">
          <p className="text-[11px] text-muted-foreground">
            Módulos desativados continuam acessíveis pela URL, mas ficam ocultos do menu.
          </p>
          {MODULE_ITEMS.map((m) => (
            <ToggleRow
              key={m.key}
              label={m.label}
              hint={m.hint}
              checked={state[m.key as keyof AdminSectionState] !== false}
              onChange={(v) => patch({ [m.key]: v } as AdminSectionState)}
            />
          ))}
        </div>
      )}
    </AdminSectionPanel>
  )
}
