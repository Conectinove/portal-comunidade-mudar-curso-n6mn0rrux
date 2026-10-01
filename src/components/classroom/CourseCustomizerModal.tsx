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
import { CourseHeaderSettings, CourseModuleRecord } from '@/types/community'
import { saveCourseHeaderSettings, updateCourseModule } from '@/services/community'
import { toast } from 'sonner'
import {
  Palette,
  ArrowUpDown,
  MessageSquare,
  Lock,
  ChevronUp,
  ChevronDown,
  Sparkles,
} from 'lucide-react'

interface CourseCustomizerModalProps {
  open: boolean
  onClose: () => void
  currentSettings: CourseHeaderSettings
  modules: CourseModuleRecord[]
  onSaved: (updatedSettings: CourseHeaderSettings) => void
  onModulesReordered?: () => void
}

const COLOR_PRESETS = [
  {
    id: 'roxo-rosa',
    name: 'Planner 360 (Roxo → Rosa)',
    gradientClass: 'from-[#6b21a8] via-[#8b5cf6] to-[#ec4899]',
    preview: 'bg-gradient-to-r from-purple-700 via-violet-500 to-pink-500',
    description: 'Padrão oficial da Comunidade MudarCurso',
  },
  {
    id: 'violeta-deep',
    name: 'Violeta Profundo',
    gradientClass: 'from-[#3b0764] via-[#581c87] to-[#7e22ce]',
    preview: 'bg-gradient-to-r from-purple-950 via-purple-900 to-purple-700',
    description: 'Tom escuro sofisticado e foco absoluto',
  },
  {
    id: 'rosa-pink',
    name: 'Rosa Neon Vibrante',
    gradientClass: 'from-[#831843] via-[#db2777] to-[#f472b6]',
    preview: 'bg-gradient-to-r from-pink-900 via-pink-600 to-pink-400',
    description: 'Energia alta para trilhas de criação e design',
  },
  {
    id: 'indigo-azul',
    name: 'Índigo Noturno',
    gradientClass: 'from-[#1e1b4b] via-[#3730a3] to-[#6366f1]',
    preview: 'bg-gradient-to-r from-indigo-950 via-indigo-800 to-indigo-500',
    description: 'Equilíbrio e clareza para rotinas corporativas',
  },
] as const

export function CourseCustomizerModal({
  open,
  onClose,
  currentSettings,
  modules,
  onSaved,
  onModulesReordered,
}: CourseCustomizerModalProps) {
  const [activeTab, setActiveTab] = useState<'visual' | 'ordem' | 'boasvindas' | 'liberacao'>(
    'visual',
  )
  const [saving, setSaving] = useState(false)

  // Estados locais do formulário
  const [colorPreset, setColorPreset] = useState<
    'roxo-rosa' | 'violeta-deep' | 'rosa-pink' | 'indigo-azul'
  >(currentSettings.colorPreset || 'roxo-rosa')
  const [welcomeMessage, setWelcomeMessage] = useState(
    currentSettings.welcomeMessage ||
      'Boas-vindas à Sala de Aula! Siga os módulos com constância para conquistar seu certificado.',
  )
  const [requireSequential, setRequireSequential] = useState<boolean>(
    currentSettings.requireSequentialProgress ?? true,
  )
  const [passingScore, setPassingScore] = useState<number>(
    currentSettings.sequentialPassingScore ?? 80,
  )

  // Lista reordenável de módulos
  const [orderedModules, setOrderedModules] = useState<CourseModuleRecord[]>([])

  useEffect(() => {
    if (open) {
      setColorPreset(currentSettings.colorPreset || 'roxo-rosa')
      setWelcomeMessage(
        currentSettings.welcomeMessage ||
          'Boas-vindas à Sala de Aula! Siga os módulos com constância para conquistar seu certificado.',
      )
      setRequireSequential(currentSettings.requireSequentialProgress ?? true)
      setPassingScore(currentSettings.sequentialPassingScore ?? 80)
      setOrderedModules([...modules].sort((a, b) => a.order - b.order))
    }
  }, [open, currentSettings, modules])

  const moveModule = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1
    if (targetIdx < 0 || targetIdx >= orderedModules.length) return
    const updated = [...orderedModules]
    const temp = updated[index]
    updated[index] = updated[targetIdx]
    updated[targetIdx] = temp
    setOrderedModules(updated)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      // 1. Salvar configurações gerais do curso
      const updatedSettings: CourseHeaderSettings = {
        ...currentSettings,
        colorPreset,
        welcomeMessage,
        requireSequentialProgress: requireSequential,
        sequentialPassingScore: passingScore,
      }
      await saveCourseHeaderSettings(updatedSettings)

      // 2. Se houve reordenação de módulos, persistir as novas ordens no banco
      const orderChanged = orderedModules.some((m, idx) => m.order !== idx + 1)
      if (orderChanged) {
        await Promise.all(
          orderedModules.map((m, idx) => updateCourseModule(m.id, { order: idx + 1 })),
        )
        onModulesReordered?.()
      }

      onSaved(updatedSettings)
      toast.success('Personalização do curso salva com sucesso!')
      onClose()
    } catch (err: any) {
      toast.error(err.message || 'Erro ao salvar personalização do curso')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 text-card-foreground shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
              <span>🎯 Personalizar Experiência do Curso</span>
            </DialogTitle>
          </div>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            Ajuste a paleta do curso (gradiente Planner 360), a ordem dos módulos, mensagem de
            boas-vindas do player e regra de desbloqueio sequencial para os alunos.
          </p>
        </DialogHeader>

        {/* Abas Superiores */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-violet-100/60 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-900/40 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('visual')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'visual'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Palette className="h-3.5 w-3.5" />
            <span>Paleta & Estilo</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ordem')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'ordem'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>Ordem dos Módulos</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('boasvindas')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'boasvindas'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Boas-vindas</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('liberacao')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl transition-all ${
              activeTab === 'liberacao'
                ? 'bg-card text-foreground shadow-xs font-black'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Liberação</span>
          </button>
        </div>

        {/* Conteúdo da Aba 1: Paleta de Cores */}
        {activeTab === 'visual' && (
          <div className="space-y-4 pt-2">
            <Label className="text-xs font-bold text-foreground block">
              Gradiente do Cabeçalho e Destaques (Paleta Oficial Planner 360)
            </Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {COLOR_PRESETS.map((preset) => {
                const isSelected = colorPreset === preset.id
                return (
                  <div
                    key={preset.id}
                    onClick={() => setColorPreset(preset.id as any)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-xs'
                        : 'border-violet-200 dark:border-violet-900/40 bg-card hover:border-violet-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-foreground">{preset.name}</span>
                      {isSelected && (
                        <span className="text-[10px] bg-violet-600 text-white font-black px-2 py-0.5 rounded-full">
                          Ativo
                        </span>
                      )}
                    </div>
                    <div className={`h-8 rounded-xl shadow-inner ${preset.preview}`} />
                    <p className="text-[11px] text-muted-foreground leading-tight">
                      {preset.description}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Conteúdo da Aba 2: Ordem dos Módulos */}
        {activeTab === 'ordem' && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold text-foreground">
                Reordenar Módulos do Curso ({orderedModules.length} módulos)
              </Label>
              <span className="text-[10px] text-muted-foreground">
                Use as setas para ajustar a sequência pedagógica
              </span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {orderedModules.map((mod, idx) => (
                <div
                  key={mod.id}
                  className="flex items-center justify-between p-3 rounded-2xl border border-violet-200 dark:border-violet-900/40 bg-card hover:bg-violet-50/30 dark:hover:bg-violet-950/20 transition-all text-xs"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <span className="h-7 w-7 rounded-xl bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center font-black text-violet-700 dark:text-violet-300 text-xs shrink-0">
                      {idx + 1}
                    </span>
                    <span className="text-base shrink-0">{mod.icon || '📚'}</span>
                    <div className="truncate">
                      <strong className="block text-foreground truncate">{mod.title}</strong>
                      <span className="text-[10px] text-muted-foreground">
                        {mod.badge_label || `Módulo ${idx + 1}`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveModule(idx, 'up')}
                      disabled={idx === 0}
                      className="h-8 w-8 p-0 rounded-lg"
                    >
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveModule(idx, 'down')}
                      disabled={idx === orderedModules.length - 1}
                      className="h-8 w-8 p-0 rounded-lg"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Conteúdo da Aba 3: Mensagem de Boas-vindas */}
        {activeTab === 'boasvindas' && (
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-foreground">
                Mensagem de Boas-vindas para o Aluno
              </Label>
              <textarea
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                rows={4}
                className="w-full rounded-2xl border border-violet-200/80 bg-background p-3 text-xs font-medium text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-violet-500 dark:border-violet-800/80"
                placeholder="Ex: Boas-vindas à Sala de Aula! Assista a cada aula e faça os exercícios para emitir seu certificado oficial."
              />
              <span className="text-[11px] text-muted-foreground block">
                Esta mensagem aparece em destaque para os alunos no topo da sala de aula e no player
                das aulas.
              </span>
            </div>

            {/* Prévia ao vivo da mensagem */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-500/10 via-fuchsia-500/10 to-pink-500/10 border border-violet-200/60 dark:border-violet-800/50 space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                Prévia de Exibição
              </span>
              <p className="text-xs font-medium text-foreground">
                {welcomeMessage || 'Nenhuma mensagem configurada.'}
              </p>
            </div>
          </div>
        )}

        {/* Conteúdo da Aba 4: Liberação Sequencial */}
        {activeTab === 'liberacao' && (
          <div className="space-y-4 pt-2">
            <div className="p-4 rounded-2xl border border-violet-200 dark:border-violet-900/40 bg-card space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-foreground">
                    Exigir Progresso Sequencial de Módulos
                  </h4>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Quando ativo, o aluno só desbloqueia o módulo seguinte ao concluir a meta mínima
                    do anterior.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={requireSequential}
                  onChange={(e) => setRequireSequential(e.target.checked)}
                  className="h-5 w-5 rounded border-violet-300 text-violet-600 focus:ring-violet-500 cursor-pointer"
                />
              </div>

              {requireSequential && (
                <div className="pt-3 border-t border-violet-100 dark:border-violet-900/40 space-y-2">
                  <Label className="text-xs font-bold text-foreground">
                    Percentual mínimo para desbloqueio (%)
                  </Label>
                  <div className="flex items-center gap-3">
                    <Input
                      type="number"
                      min={50}
                      max={100}
                      value={passingScore}
                      onChange={(e) => setPassingScore(Number(e.target.value) || 80)}
                      className="h-10 w-28 rounded-xl font-bold"
                    />
                    <span className="text-xs text-muted-foreground font-semibold">
                      (Padrão unificado do portal: <strong>80%</strong>)
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-300/40 dark:border-amber-700/40 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <Lock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
              <span>
                Administradores e coordenadores sempre têm acesso irrestrito para visualizar e
                testar qualquer aula sem bloqueio.
              </span>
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
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="gradient-button rounded-xl h-10 text-xs font-black shadow-md px-5"
          >
            {saving ? 'Salvando...' : 'Salvar Personalização'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
