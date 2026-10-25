import { useState, useEffect } from 'react'
import {
  Sparkles,
  SlidersHorizontal,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Pencil,
  Save,
  RotateCcw,
  BookOpen,
  Layers,
  HelpCircle,
  Check,
  RefreshCw,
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
  type PlaybookPanelConfig,
  type PlaybookSectionBlockConfig,
  type PlaybookStepConfig,
  DEFAULT_PLAYBOOK_PANEL_CONFIG,
  savePlaybookPanelConfig,
} from '@/services/playbookConfigService'

interface EdicaoAvancadaPlaybookModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: PlaybookPanelConfig
  onConfigSaved: (config: PlaybookPanelConfig) => void
}

export function EdicaoAvancadaPlaybookModal({
  open,
  onOpenChange,
  config,
  onConfigSaved,
}: EdicaoAvancadaPlaybookModalProps) {
  const [form, setForm] = useState<PlaybookPanelConfig>(config)
  const [activeTab, setActiveTab] = useState<'secoes' | 'etapas' | 'textos'>('secoes')
  const [saving, setSaving] = useState(false)
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null)
  const [editingTitleValue, setEditingTitleValue] = useState('')

  useEffect(() => {
    if (open) {
      setForm(JSON.parse(JSON.stringify(config)))
      setEditingSectionId(null)
      setEditingTitleValue('')
    }
  }, [open, config])

  // ===================== SEÇÕES / BLOCOS =====================
  const handleUpdateSection = (index: number, patch: Partial<PlaybookSectionBlockConfig>) => {
    setForm((prev) => {
      const nextSecs = [...prev.sections]
      nextSecs[index] = { ...nextSecs[index], ...patch }
      return { ...prev, sections: nextSecs }
    })
  }

  const handleMoveSection = (index: number, direction: 'up' | 'down') => {
    setForm((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.sections.length) return prev
      const nextSecs = [...prev.sections]
      const [item] = nextSecs.splice(index, 1)
      nextSecs.splice(targetIndex, 0, item)
      // Reatribuir order sequencial
      const reordered = nextSecs.map((s, idx) => ({ ...s, order: idx + 1 }))
      return { ...prev, sections: reordered }
    })
  }

  const handleToggleSectionVisible = (index: number) => {
    setForm((prev) => {
      const nextSecs = [...prev.sections]
      nextSecs[index] = { ...nextSecs[index], visible: !nextSecs[index].visible }
      return { ...prev, sections: nextSecs }
    })
  }

  const handleStartRenameSection = (sec: PlaybookSectionBlockConfig) => {
    setEditingSectionId(sec.id)
    setEditingTitleValue(sec.title)
  }

  const handleConfirmRenameSection = (index: number) => {
    if (editingTitleValue.trim()) {
      handleUpdateSection(index, { title: editingTitleValue.trim() })
    }
    setEditingSectionId(null)
    setEditingTitleValue('')
  }

  // ===================== ETAPAS (1 a 5) =====================
  const handleUpdateStep = (index: number, patch: Partial<PlaybookStepConfig>) => {
    setForm((prev) => {
      const nextSteps = [...prev.steps]
      nextSteps[index] = { ...nextSteps[index], ...patch }
      return { ...prev, steps: nextSteps }
    })
  }

  const handleToggleStepVisible = (index: number) => {
    setForm((prev) => {
      const nextSteps = [...prev.steps]
      nextSteps[index] = { ...nextSteps[index], visible: !nextSteps[index].visible }
      return { ...prev, steps: nextSteps }
    })
  }

  // ===================== RESTAURAR / SALVAR =====================
  const handleReset = () => {
    if (confirm('Deseja restaurar as configurações padrão do Playbook para todos os alunos?')) {
      setForm(JSON.parse(JSON.stringify(DEFAULT_PLAYBOOK_PANEL_CONFIG)))
      toast.info('Valores padrão restaurados na prévia. Clique em Salvar para aplicar a todos.')
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const result = await savePlaybookPanelConfig(form)
      onConfigSaved(form)
      toast.success(
        result.persistedInCloud
          ? 'Configurações do Playbook salvas e publicadas para toda a comunidade!'
          : 'Configurações salvas no cache local!',
      )
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao salvar configuração do Playbook:', err)
      toast.error('Não foi possível salvar as configurações no servidor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden border-violet-200 dark:border-violet-900 bg-card rounded-[24px]">
        <DialogHeader className="p-6 pb-3 border-b border-border/60 bg-violet-50/50 dark:bg-violet-950/20">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-foreground">
                Edição Avançada do Playbook
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Painel exclusivo do Admin Master: reordene seções, renomeie blocos, oculte etapas e
                configure textos da metodologia para todos os alunos.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid grid-cols-3 bg-muted/60 p-1 rounded-xl mb-4">
              <TabsTrigger value="secoes" className="rounded-lg text-xs font-bold gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                Seções do Playbook ({form.sections.length})
              </TabsTrigger>
              <TabsTrigger value="etapas" className="rounded-lg text-xs font-bold gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />5 Etapas MUDAR ({form.steps.length})
              </TabsTrigger>
              <TabsTrigger value="textos" className="rounded-lg text-xs font-bold gap-1.5">
                <HelpCircle className="h-3.5 w-3.5" />
                Textos Fixos & Metodologia
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: SEÇÕES / BLOCOS */}
            <TabsContent value="secoes" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Ordem e Visibilidade das Seções
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Altere os títulos, descrições e a ordem dos acordeões do Playbook do aluno.
                    Blocos ocultos não aparecem para os alunos.
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-bold">
                  {form.sections.filter((s) => s.visible).length} de {form.sections.length} visíveis
                </Badge>
              </div>

              <div className="space-y-3">
                {form.sections.map((sec, index) => {
                  const isRenaming = editingSectionId === sec.id

                  return (
                    <div
                      key={sec.id}
                      className={`p-4 rounded-xl border transition-all ${
                        sec.visible
                          ? 'bg-card border-border shadow-xs'
                          : 'bg-muted/30 border-dashed border-muted-foreground/30 opacity-75'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="h-3.5 w-3.5 rounded-full bg-violet-600 shrink-0" />
                          <span className="text-xs font-black text-muted-foreground">
                            #{index + 1}
                          </span>
                          {!sec.visible && (
                            <Badge
                              variant="secondary"
                              className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold"
                            >
                              Oculto para Alunos
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-lg"
                            disabled={index === 0}
                            onClick={() => handleMoveSection(index, 'up')}
                            title="Mover para cima"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-lg"
                            disabled={index === form.sections.length - 1}
                            onClick={() => handleMoveSection(index, 'down')}
                            title="Mover para baixo"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-lg"
                            onClick={() => handleToggleSectionVisible(index)}
                            title={sec.visible ? 'Ocultar do aluno' : 'Exibir para aluno'}
                          >
                            {sec.visible ? (
                              <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 rounded-lg text-violet-600"
                            onClick={() => handleStartRenameSection(sec)}
                            title="Renomear título"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                            Título da Seção
                          </label>
                          {isRenaming ? (
                            <div className="flex items-center gap-1.5">
                              <Input
                                value={editingTitleValue}
                                onChange={(e) => setEditingTitleValue(e.target.value)}
                                className="h-8 text-xs font-semibold"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleConfirmRenameSection(index)
                                  if (e.key === 'Escape') setEditingSectionId(null)
                                }}
                              />
                              <Button
                                size="sm"
                                onClick={() => handleConfirmRenameSection(index)}
                                className="h-8 px-2 text-xs font-bold"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <Input
                              value={sec.title}
                              onChange={(e) =>
                                handleUpdateSection(index, { title: e.target.value })
                              }
                              className="h-8 text-xs font-semibold"
                            />
                          )}
                        </div>

                        <div>
                          <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                            Descrição Resumida
                          </label>
                          <Input
                            value={sec.description || ''}
                            onChange={(e) =>
                              handleUpdateSection(index, { description: e.target.value })
                            }
                            className="h-8 text-xs"
                            placeholder="Breve explicação da seção..."
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                            Texto / Conteúdo de Orientação do Bloco
                          </label>
                          <Textarea
                            rows={2}
                            value={sec.content || ''}
                            onChange={(e) =>
                              handleUpdateSection(index, { content: e.target.value })
                            }
                            className="text-xs"
                            placeholder="Texto orientador visível no bloco..."
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                            Vídeo da Seção (YouTube ou link direto .mp4/vídeo)
                          </label>
                          <Input
                            value={sec.videoUrl || ''}
                            onChange={(e) =>
                              handleUpdateSection(index, { videoUrl: e.target.value })
                            }
                            className="h-8 text-xs font-mono"
                            placeholder="https://www.youtube.com/watch?v=... ou https://.../video.mp4"
                          />
                          <p className="text-[10px] text-muted-foreground mt-1">
                            Cole o link do YouTube (watch, embed ou shorts) ou URL direta para vídeo
                            MP4. O player responsivo será exibido no topo da seção.
                          </p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </TabsContent>

            {/* ABA 2: 5 ETAPAS DO MÉTODO */}
            <TabsContent value="etapas" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Configuração dos Botões das 5 Etapas (Método MUDAR)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Altere os rótulos, títulos e explicações das 5 abas numeradas na barra do
                  Playbook.
                </p>
              </div>

              <div className="space-y-3">
                {form.steps.map((st, index) => (
                  <div
                    key={st.num}
                    className={`p-4 rounded-xl border transition-all ${
                      st.visible
                        ? 'bg-card border-border shadow-xs'
                        : 'bg-muted/30 border-dashed border-muted-foreground/30 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600 text-white font-black text-xs">
                          {st.num}
                        </span>
                        <strong className="text-xs font-black text-foreground">{st.label}</strong>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {st.visible ? 'Visível' : 'Oculto'}
                        </span>
                        <Switch
                          checked={st.visible}
                          onCheckedChange={() => handleToggleStepVisible(index)}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Rótulo do Botão
                        </label>
                        <Input
                          value={st.label}
                          onChange={(e) => handleUpdateStep(index, { label: e.target.value })}
                          className="h-8 text-xs font-bold"
                          placeholder="Ex: 1 Mapear"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Título Completo da Etapa
                        </label>
                        <Input
                          value={st.title}
                          onChange={(e) => handleUpdateStep(index, { title: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Ex: Mapear o Território e Oportunidades"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Descrição / Propósito da Etapa
                        </label>
                        <Input
                          value={st.description}
                          onChange={(e) => handleUpdateStep(index, { description: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Ex: Diagnosticar a situação atual..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 3: TEXTOS FIXOS E METODOLOGIA */}
            <TabsContent value="textos" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Textos Globais da Página do Playbook
                </h3>
                <p className="text-xs text-muted-foreground">
                  Defina o título principal do Playbook, subtítulo institucional e a explicação
                  oficial da Metodologia das 5 Etapas.
                </p>
              </div>

              <div className="space-y-3 bg-muted/20 p-4 rounded-xl border text-xs">
                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Título Principal da Página
                  </label>
                  <Input
                    value={form.pageTitle}
                    onChange={(e) => setForm((prev) => ({ ...prev, pageTitle: e.target.value }))}
                    className="h-9 text-xs font-black"
                    placeholder="Playbook · Método MUDAR"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Subtítulo da Página
                  </label>
                  <Input
                    value={form.pageSubtitle}
                    onChange={(e) => setForm((prev) => ({ ...prev, pageSubtitle: e.target.value }))}
                    className="h-9 text-xs"
                    placeholder="Meu plano, minhas práticas e meus próximos passos."
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Título do Banner da Metodologia
                  </label>
                  <Input
                    value={form.methodologyTitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, methodologyTitle: e.target.value }))
                    }
                    className="h-9 text-xs font-bold"
                    placeholder="Metodologia das 5 Etapas (MUDAR)"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Descrição da Metodologia
                  </label>
                  <Textarea
                    rows={3}
                    value={form.methodologyDescription}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, methodologyDescription: e.target.value }))
                    }
                    className="text-xs"
                    placeholder="Explicação dos princípios..."
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 border-t p-4 bg-muted/20">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="rounded-xl text-xs font-bold gap-1 min-h-[44px]"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Restaurar Padrão
          </Button>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs gap-1.5 h-10 px-5 shadow-sm min-h-[44px]"
          >
            {saving ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Salvar Configurações do Playbook
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
