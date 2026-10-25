import { useState, useEffect } from 'react'
import {
  Sparkles,
  Layers,
  Palette,
  FileText,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  Sliders,
  Check,
  Type,
  HelpCircle,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import {
  type TypingLabCustomizationConfig,
  DEFAULT_TYPING_LAB_CUSTOMIZATION,
  saveTypingLabCustomization,
} from '@/services/typingLabCustomizationService'
import type { LabPracticeMaterialRecord } from '@/services/labConfig'

interface EdicaoAvancadaTypingLabModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: TypingLabCustomizationConfig
  materials: LabPracticeMaterialRecord[]
  onConfigSaved: (config: TypingLabCustomizationConfig) => void
}

const PRESET_COLORS = [
  { id: 'violeta', label: 'Violeta Elétrico', hex: '#8b5cf6' },
  { id: 'azul', label: 'Azul Conexão', hex: '#3b82f6' },
  { id: 'verde', label: 'Verde Esmeralda', hex: '#10b981' },
  { id: 'ambar', label: 'Âmbar Dourado', hex: '#f59e0b' },
  { id: 'rosa', label: 'Rosa Pink', hex: '#ec4899' },
  { id: 'ciano', label: 'Ciano Vibrante', hex: '#06b6d4' },
]

export function EdicaoAvancadaTypingLabModal({
  open,
  onOpenChange,
  config,
  materials,
  onConfigSaved,
}: EdicaoAvancadaTypingLabModalProps) {
  const [form, setForm] = useState<TypingLabCustomizationConfig>(config)
  const [activeTab, setActiveTab] = useState<'textos' | 'licoes' | 'aparencia'>('textos')
  const [saving, setSaving] = useState(false)

  // Sincronizar lições caso ainda não existam no config.lessons_override
  useEffect(() => {
    if (open) {
      const cloned = JSON.parse(JSON.stringify(config)) as TypingLabCustomizationConfig
      if (!cloned.lessons_override || cloned.lessons_override.length === 0) {
        cloned.lessons_override = materials.map((m, idx) => ({
          id: m.id,
          title: m.title,
          category: m.category || 'Textos Inspirados',
          program_name: m.program_name || 'Manifesto & Movimento',
          level: m.level || 'iniciante',
          min_wpm: m.min_wpm || 20,
          min_accuracy: m.min_accuracy || 90,
          visible: m.active !== false,
          order: idx + 1,
        }))
      }
      setForm(cloned)
    }
  }, [open, config, materials])

  // ===================== REORDENAR E VISIBILIDADE DE LIÇÕES =====================
  const handleMoveLesson = (index: number, direction: 'up' | 'down') => {
    setForm((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.lessons_override.length) return prev
      const nextList = [...prev.lessons_override]
      const [moved] = nextList.splice(index, 1)
      nextList.splice(targetIndex, 0, moved)
      const reordered = nextList.map((item, idx) => ({ ...item, order: idx + 1 }))
      return { ...prev, lessons_override: reordered }
    })
  }

  const handleToggleLessonVisible = (index: number) => {
    setForm((prev) => {
      const nextList = [...prev.lessons_override]
      nextList[index] = { ...nextList[index], visible: !nextList[index].visible }
      return { ...prev, lessons_override: nextList }
    })
  }

  const handleUpdateLessonTitle = (index: number, title: string) => {
    setForm((prev) => {
      const nextList = [...prev.lessons_override]
      nextList[index] = { ...nextList[index], title }
      return { ...prev, lessons_override: nextList }
    })
  }

  // ===================== RESTAURAR PADRÕES =====================
  const handleResetSection = (section: 'textos' | 'licoes' | 'aparencia' | 'tudo') => {
    if (
      !confirm(
        section === 'tudo'
          ? 'Deseja restaurar todas as configurações do Typing Lab para os padrões de fábrica?'
          : `Deseja restaurar os padrões da aba "${section}"?`,
      )
    ) {
      return
    }

    if (section === 'tudo') {
      const base = JSON.parse(JSON.stringify(DEFAULT_TYPING_LAB_CUSTOMIZATION))
      base.lessons_override = materials.map((m, idx) => ({
        id: m.id,
        title: m.title,
        category: m.category || 'Textos Inspirados',
        program_name: m.program_name || 'Manifesto & Movimento',
        level: m.level || 'iniciante',
        min_wpm: m.min_wpm || 20,
        min_accuracy: m.min_accuracy || 90,
        visible: true,
        order: idx + 1,
      }))
      setForm(base)
      toast.info('Configurações completas restauradas para o padrão.')
      return
    }

    if (section === 'textos') {
      setForm((prev) => ({
        ...prev,
        hero_title: DEFAULT_TYPING_LAB_CUSTOMIZATION.hero_title,
        hero_badge: DEFAULT_TYPING_LAB_CUSTOMIZATION.hero_badge,
        hero_description: DEFAULT_TYPING_LAB_CUSTOMIZATION.hero_description,
        motivational_quote: DEFAULT_TYPING_LAB_CUSTOMIZATION.motivational_quote,
        help_card_title: DEFAULT_TYPING_LAB_CUSTOMIZATION.help_card_title,
        help_card_text: DEFAULT_TYPING_LAB_CUSTOMIZATION.help_card_text,
      }))
      toast.info('Textos da página restaurados para o padrão.')
    } else if (section === 'aparencia') {
      setForm((prev) => ({
        ...prev,
        accent_color: DEFAULT_TYPING_LAB_CUSTOMIZATION.accent_color,
        default_keyboard_layout: DEFAULT_TYPING_LAB_CUSTOMIZATION.default_keyboard_layout,
        default_session_duration: DEFAULT_TYPING_LAB_CUSTOMIZATION.default_session_duration,
        show_keyboard_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.show_keyboard_default,
        highlight_next_key_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.highlight_next_key_default,
        live_wpm_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.live_wpm_default,
        backspace_penalty_default: DEFAULT_TYPING_LAB_CUSTOMIZATION.backspace_penalty_default,
      }))
      toast.info('Aparência e comportamento restaurados para o padrão.')
    } else if (section === 'licoes') {
      setForm((prev) => ({
        ...prev,
        lessons_override: materials.map((m, idx) => ({
          id: m.id,
          title: m.title,
          category: m.category || 'Textos Inspirados',
          program_name: m.program_name || 'Manifesto & Movimento',
          level: m.level || 'iniciante',
          min_wpm: m.min_wpm || 20,
          min_accuracy: m.min_accuracy || 90,
          visible: true,
          order: idx + 1,
        })),
      }))
      toast.info('Lições e ordem restauradas para o padrão.')
    }
  }

  // ===================== SALVAR =====================
  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await saveTypingLabCustomization(form)
      onConfigSaved(form)
      toast.success(
        res.persistedInCloud
          ? 'Edição Avançada do Typing Lab salva com sucesso no PocketBase!'
          : 'Edição Avançada salva no cache!',
      )
      onOpenChange(false)
    } catch (err) {
      console.error('Erro ao salvar personalização do Typing Lab:', err)
      toast.error('Falha ao salvar customizações do Typing Lab.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden border-violet-200 dark:border-violet-900 bg-white dark:bg-neutral-900 rounded-[24px] shadow-2xl">
        <DialogHeader className="p-6 pb-3 border-b border-neutral-100 dark:border-neutral-800 bg-violet-50/50 dark:bg-violet-950/20">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-neutral-900 dark:text-white">
                Edição Avançada — Typing Lab
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 dark:text-neutral-400">
                Painel exclusivo para Admin Master: altere textos motivacionais, renomeie e oculte
                lições para alunos e defina temas e padrões do laboratório.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid grid-cols-3 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl mb-4">
              <TabsTrigger value="textos" className="rounded-lg text-xs font-bold gap-1.5">
                <Type className="h-3.5 w-3.5" />
                Textos & Identidade
              </TabsTrigger>
              <TabsTrigger value="licoes" className="rounded-lg text-xs font-bold gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                Lições & Conteúdo ({form.lessons_override.length})
              </TabsTrigger>
              <TabsTrigger value="aparencia" className="rounded-lg text-xs font-bold gap-1.5">
                <Palette className="h-3.5 w-3.5" />
                Aparência & Regras
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: TEXTOS & IDENTIDADE */}
            <TabsContent value="textos" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Textos e Mensagens Motivacionais
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Estes textos aparecem no cabeçalho superior, no rodapé e no card de suporte ao
                    aluno.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('textos')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar Textos
                </Button>
              </div>

              <div className="space-y-3 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Título Principal da Página
                    </label>
                    <Input
                      value={form.hero_title}
                      onChange={(e) => setForm((prev) => ({ ...prev, hero_title: e.target.value }))}
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Badge de Destaque
                    </label>
                    <Input
                      value={form.hero_badge}
                      onChange={(e) => setForm((prev) => ({ ...prev, hero_badge: e.target.value }))}
                      className="h-9 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Descrição do Hero (Apresentação do Laboratório)
                  </label>
                  <Textarea
                    rows={2}
                    value={form.hero_description}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, hero_description: e.target.value }))
                    }
                    className="text-xs"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                    Frase Motivacional no Rodapé
                  </label>
                  <Input
                    value={form.motivational_quote}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, motivational_quote: e.target.value }))
                    }
                    className="h-9 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Título do Card de Ajuda
                    </label>
                    <Input
                      value={form.help_card_title}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, help_card_title: e.target.value }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Conteúdo de Ajuda / Orientação Pedagógica
                    </label>
                    <Textarea
                      rows={2}
                      value={form.help_card_text}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, help_card_text: e.target.value }))
                      }
                      className="text-xs"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 2: LIÇÕES & CONTEÚDO */}
            <TabsContent value="licoes" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Lições de Prática Disponíveis para os Alunos
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Reordene, renomeie ou oculte lições para os alunos sem apagar o material.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs font-bold">
                    {form.lessons_override.filter((l) => l.visible).length} de{' '}
                    {form.lessons_override.length} visíveis
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleResetSection('licoes')}
                    className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restaurar
                  </Button>
                </div>
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                {form.lessons_override.map((lesson, idx) => (
                  <div
                    key={lesson.id || idx}
                    className={`p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                      lesson.visible
                        ? 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 shadow-xs'
                        : 'bg-neutral-100/50 dark:bg-neutral-900/50 border-dashed border-neutral-300 dark:border-neutral-700 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600/10 text-violet-700 dark:text-violet-300 font-black text-xs shrink-0">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <Input
                          value={lesson.title}
                          onChange={(e) => handleUpdateLessonTitle(idx, e.target.value)}
                          className="h-8 text-xs font-bold bg-transparent border-transparent hover:border-neutral-300 focus:border-violet-500"
                        />
                        <div className="flex items-center gap-2 text-[10px] text-neutral-400 px-3">
                          <span>{lesson.program_name}</span>
                          <span>&bull;</span>
                          <span>Min: {lesson.min_wpm} WPM</span>
                          <span>&bull;</span>
                          <span>Precisão: {lesson.min_accuracy}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        disabled={idx === 0}
                        onClick={() => handleMoveLesson(idx, 'up')}
                        title="Subir na ordem"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        disabled={idx === form.lessons_override.length - 1}
                        onClick={() => handleMoveLesson(idx, 'down')}
                        title="Descer na ordem"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        onClick={() => handleToggleLessonVisible(idx)}
                        title={lesson.visible ? 'Ocultar lição dos alunos' : 'Exibir lição'}
                      >
                        {lesson.visible ? (
                          <Eye className="h-3.5 w-3.5 text-neutral-500" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 3: APARÊNCIA & REGRAS */}
            <TabsContent value="aparencia" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-neutral-900 dark:text-white">
                    Aparência, Teclado e Regras da Sessão
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Defina o layout de teclado padrão, a duração das sessões e o tema cromático do
                    laboratório.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleResetSection('aparencia')}
                  className="text-xs text-neutral-500 hover:text-violet-600 gap-1 rounded-lg"
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar
                </Button>
              </div>

              <div className="space-y-4 bg-neutral-50 dark:bg-neutral-950/40 p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 text-xs">
                {/* Seletor de Cores */}
                <div>
                  <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-2">
                    Cor de Destaque Oficial do Lab (--lab-accent)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, accent_color: c.hex }))}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                          form.accent_color === c.hex
                            ? 'border-neutral-900 dark:border-white shadow-xs scale-105'
                            : 'border-neutral-200 dark:border-neutral-700 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <span className="w-3.5 h-3.5 rounded-full" style={{ background: c.hex }} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Layout do Teclado Padrão
                    </label>
                    <select
                      value={form.default_keyboard_layout}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          default_keyboard_layout: e.target.value as 'ABNT2' | 'US',
                        }))
                      }
                      className="w-full h-9 px-3 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-bold"
                    >
                      <option value="ABNT2">ABNT2 Brasil (com tecla Ç dedicada)</option>
                      <option value="US">ANSI Internacional (US)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 block mb-1">
                      Duração Padrão da Sessão (segundos)
                    </label>
                    <Input
                      type="number"
                      min={15}
                      max={600}
                      value={form.default_session_duration}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          default_session_duration: Number(e.target.value) || 60,
                        }))
                      }
                      className="h-9 text-xs font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Exibir Teclado Virtual por padrão</span>
                      <span className="text-[10px] text-neutral-400">
                        Teclado gráfico na parte inferior
                      </span>
                    </div>
                    <Switch
                      checked={form.show_keyboard_default}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, show_keyboard_default: c }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Destacar Próxima Tecla</span>
                      <span className="text-[10px] text-neutral-400">
                        Iluminação roxa na tecla a ser pressionada
                      </span>
                    </div>
                    <Switch
                      checked={form.highlight_next_key_default}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, highlight_next_key_default: c }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">WPM em Tempo Real</span>
                      <span className="text-[10px] text-neutral-400">
                        Atualização instantânea do velocímetro
                      </span>
                    </div>
                    <Switch
                      checked={form.live_wpm_default}
                      onCheckedChange={(c) => setForm((prev) => ({ ...prev, live_wpm_default: c }))}
                    />
                  </div>

                  <div className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div>
                      <span className="font-bold block">Penalidade de Backspace</span>
                      <span className="text-[10px] text-neutral-400">
                        Desconto proporcional na velocidade
                      </span>
                    </div>
                    <Switch
                      checked={form.backspace_penalty_default}
                      onCheckedChange={(c) =>
                        setForm((prev) => ({ ...prev, backspace_penalty_default: c }))
                      }
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="p-4 px-6 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950/20 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => handleResetSection('tudo')}
            className="text-xs text-neutral-500 hover:text-red-600 gap-1 rounded-xl"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Tudo Padrão
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white gap-1.5 shadow-md"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
