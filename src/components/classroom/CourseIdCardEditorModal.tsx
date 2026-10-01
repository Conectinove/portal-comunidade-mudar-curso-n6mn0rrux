import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CourseIdCardTemplate } from '@/types/community'
import { getCourseIdCardTemplate, saveCourseIdCardTemplate } from '@/services/community'
import { toast } from 'sonner'
import { CreditCard, QrCode, Sparkles, Settings, Eye, CheckCircle2, User } from 'lucide-react'

interface CourseIdCardEditorModalProps {
  open: boolean
  onClose: () => void
  courseSlug?: string
  studentName?: string
  studentLevel?: number
  onTemplateSaved?: (tpl: CourseIdCardTemplate) => void
}

const COLOR_PRESETS = [
  {
    id: 'roxo-rosa',
    name: 'Roxo → Rosa (Planner 360)',
    gradient: 'from-[#6b21a8] via-[#8b5cf6] to-[#ec4899]',
  },
  {
    id: 'violeta',
    name: 'Violeta Profundo',
    gradient: 'from-[#3b0764] via-[#581c87] to-[#7e22ce]',
  },
  {
    id: 'dourado',
    name: 'Dourado Aluno VIP',
    gradient: 'from-[#78350f] via-[#d97706] to-[#f59e0b]',
  },
  { id: 'azul', name: 'Azul Corporativo', gradient: 'from-[#1e1b4b] via-[#2563eb] to-[#38bdf8]' },
] as const

export function CourseIdCardEditorModal({
  open,
  onClose,
  courseSlug = 'domine-informatica',
  studentName = 'Estudante Oficial',
  studentLevel = 5,
  onTemplateSaved,
}: CourseIdCardEditorModalProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'editor'>('preview')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)

  const [template, setTemplate] = useState<CourseIdCardTemplate>({
    programName: 'Comunidade MudarCurso',
    instituteSubtitle: 'Planner 360 · Aluno Oficial',
    validityText: 'Dezembro / 2027',
    colorPreset: 'roxo-rosa',
    showQrCode: true,
    showMatricula: true,
    showTurma: true,
    showLevel: true,
    matriculaPrefix: 'MC-INF',
    turmaName: 'Turma 2026.2 - Presencial & EAD',
    layoutStyle: 'vertical-cracha',
  })

  useEffect(() => {
    if (open) {
      void loadTemplate()
    }
  }, [open, courseSlug])

  const loadTemplate = async () => {
    setLoading(true)
    try {
      const tpl = await getCourseIdCardTemplate(courseSlug)
      setTemplate(tpl)
    } catch {
      toast.error('Erro ao carregar configurações da carteirinha')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await saveCourseIdCardTemplate(template, courseSlug)
      toast.success('Configurações da carteirinha digital salvas com sucesso!')
      onTemplateSaved?.(template)
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar carteirinha')
    } finally {
      setSaving(false)
    }
  }

  const activeGradient =
    COLOR_PRESETS.find((c) => c.id === template.colorPreset)?.gradient ||
    'from-[#6b21a8] via-[#8b5cf6] to-[#ec4899]'

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[94vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 text-card-foreground shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <CreditCard className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>🪪 Edição Avançada da Carteirinha Digital</span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Configure a identidade estudantil digital do aluno em formato de crachá vertical
            oficial, com validação por QR Code, turma, validade e matrícula.
          </p>
        </DialogHeader>

        {/* Abas */}
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-violet-100/60 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-900/40 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'preview'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Prévia do Crachá Digital</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('editor')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'editor'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Editar Campos & Validade</span>
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-xs text-muted-foreground font-bold">
            Carregando carteirinha...
          </div>
        ) : activeTab === 'preview' ? (
          /* ========================================================
             ABA 1: PRÉVIA AO VIVO DA CARTEIRINHA EM FORMATO CRACHÁ
             ======================================================== */
          <div className="space-y-4 pt-2 flex flex-col items-center">
            {/* Cartão Proporção Vertical de Crachá */}
            <div className="w-full max-w-sm rounded-3xl p-1 bg-gradient-to-b from-white/30 to-white/10 dark:from-white/10 dark:to-transparent shadow-2xl">
              <div
                className={`w-full rounded-[22px] bg-gradient-to-br ${activeGradient} p-6 text-white shadow-xl relative overflow-hidden flex flex-col justify-between min-h-[440px]`}
              >
                {/* Elementos Decorativos de Fundo */}
                <div className="absolute -top-12 -right-12 h-36 w-36 rounded-full bg-white/10 blur-xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-black/20 blur-xl pointer-events-none" />

                {/* Topo do Crachá com furo de fita simulado */}
                <div className="relative z-10 flex flex-col items-center">
                  <div className="h-3 w-14 rounded-full bg-black/30 border border-white/20 mb-3" />
                  <span className="text-[10px] font-black tracking-widest uppercase text-white/80">
                    {template.programName}
                  </span>
                  <span className="text-[9px] font-semibold text-white/70">
                    {template.instituteSubtitle}
                  </span>
                </div>

                {/* Foto / Avatar do Aluno */}
                <div className="relative z-10 my-4 flex flex-col items-center text-center">
                  <div className="h-20 w-20 rounded-2xl bg-white/20 p-1 border-2 border-white/40 shadow-inner flex items-center justify-center">
                    <User className="h-10 w-10 text-white" />
                  </div>
                  <h3 className="mt-3 text-base font-black tracking-tight text-white drop-shadow-sm">
                    {studentName}
                  </h3>
                  {template.showLevel && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-black backdrop-blur-md border border-white/25">
                      <Sparkles className="h-2.5 w-2.5 text-amber-300" />
                      Nível {studentLevel} · Aluno Oficial
                    </span>
                  )}
                </div>

                {/* Dados da Matrícula e Turma */}
                <div className="relative z-10 space-y-1.5 p-3 rounded-2xl bg-black/20 backdrop-blur-md border border-white/15 text-[11px]">
                  {template.showMatricula && (
                    <div className="flex justify-between items-center">
                      <span className="text-white/70 font-semibold">Matrícula:</span>
                      <strong className="font-mono text-white">
                        {template.matriculaPrefix}-2026-8842
                      </strong>
                    </div>
                  )}

                  {template.showTurma && (
                    <div className="flex justify-between items-center">
                      <span className="text-white/70 font-semibold">Turma:</span>
                      <strong className="text-white truncate max-w-[170px]">
                        {template.turmaName}
                      </strong>
                    </div>
                  )}

                  <div className="flex justify-between items-center">
                    <span className="text-white/70 font-semibold">Validade:</span>
                    <strong className="text-amber-300 font-bold">{template.validityText}</strong>
                  </div>
                </div>

                {/* QR Code de Validação no Rodapé */}
                {template.showQrCode && (
                  <div className="relative z-10 mt-3 pt-3 border-t border-white/20 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-11 w-11 rounded-xl bg-white p-1 flex items-center justify-center text-slate-900 shadow-md shrink-0">
                        <QrCode className="h-9 w-9" />
                      </div>
                      <div className="text-[9px] leading-tight text-white/80">
                        <strong className="block text-white font-bold">Autenticação Digital</strong>
                        Escaneie para validar status ativo do aluno
                      </div>
                    </div>
                    <CheckCircle2 className="h-5 w-5 text-emerald-300 shrink-0" />
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================
             ABA 2: FORMULÁRIO DE EDIÇÃO DA CARTEIRINHA
             ======================================================== */
          <div className="space-y-4 pt-2">
            {/* Preset de Cores */}
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">Paleta do Crachá</Label>
              <div className="grid grid-cols-2 gap-2">
                {COLOR_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setTemplate({ ...template, colorPreset: p.id as any })}
                    className={`p-2.5 rounded-xl border text-left text-xs font-bold transition-all ${
                      template.colorPreset === p.id
                        ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/50 shadow-xs'
                        : 'border-violet-200 dark:border-violet-900/40 bg-card hover:border-violet-400'
                    }`}
                  >
                    <div className={`h-4 rounded-md bg-gradient-to-r ${p.gradient} mb-1.5`} />
                    <span className="block text-[11px] truncate text-foreground">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Nome do Programa e Subtítulo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Nome do Programa</Label>
                <Input
                  value={template.programName}
                  onChange={(e) => setTemplate({ ...template, programName: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Subtítulo / Instituto</Label>
                <Input
                  value={template.instituteSubtitle}
                  onChange={(e) => setTemplate({ ...template, instituteSubtitle: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            {/* Turma, Matrícula e Validade */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Nome da Turma</Label>
                <Input
                  value={template.turmaName}
                  onChange={(e) => setTemplate({ ...template, turmaName: e.target.value })}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Prefixo Matrícula</Label>
                <Input
                  value={template.matriculaPrefix}
                  onChange={(e) => setTemplate({ ...template, matriculaPrefix: e.target.value })}
                  className="h-10 rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Texto de Validade</Label>
                <Input
                  value={template.validityText}
                  onChange={(e) => setTemplate({ ...template, validityText: e.target.value })}
                  className="h-10 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            {/* Toggles dos Campos Visíveis */}
            <div className="space-y-2 p-3.5 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
              <span className="text-xs font-black text-foreground block">
                Campos Visíveis no Crachá
              </span>

              <div className="grid grid-cols-2 gap-2 text-xs font-medium">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showQrCode}
                    onChange={(e) => setTemplate({ ...template, showQrCode: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>QR Code de Autenticação</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showMatricula}
                    onChange={(e) => setTemplate({ ...template, showMatricula: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>Matrícula Oficial</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showTurma}
                    onChange={(e) => setTemplate({ ...template, showTurma: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>Nome da Turma</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={template.showLevel}
                    onChange={(e) => setTemplate({ ...template, showLevel: e.target.checked })}
                    className="rounded text-violet-600 focus:ring-violet-500"
                  />
                  <span>Nível e XP do Aluno</span>
                </label>
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="pt-4 border-t border-violet-100 dark:border-violet-900/50 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-xl h-10 text-xs font-bold"
          >
            Fechar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="gradient-button rounded-xl h-10 text-xs font-black shadow-md px-5"
          >
            {saving ? 'Salvando...' : 'Salvar Carteirinha'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
