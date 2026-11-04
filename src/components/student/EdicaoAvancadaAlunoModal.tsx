// src/components/student/EdicaoAvancadaAlunoModal.tsx
import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  StudentPortalConfig,
  saveStudentPortalConfig,
  resetStudentPortalConfig,
} from '@/services/studentPortalConfigService'
import { useToast } from '@/hooks/use-toast'
import { Sliders, Type, Eye, RotateCcw, Save, CheckCircle2, Sparkles } from 'lucide-react'

interface EdicaoAvancadaAlunoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: StudentPortalConfig
  onConfigSaved: (newConfig: StudentPortalConfig) => void
  userId?: string
}

export const EdicaoAvancadaAlunoModal: React.FC<EdicaoAvancadaAlunoModalProps> = ({
  open,
  onOpenChange,
  config,
  onConfigSaved,
  userId,
}) => {
  const { toast } = useToast()
  const [form, setForm] = useState<StudentPortalConfig>(config)
  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)

  useEffect(() => {
    if (open) {
      setForm(config)
    }
  }, [open, config])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await saveStudentPortalConfig(form, userId)
      onConfigSaved(form)
      toast({
        title: 'Configurações salvas com sucesso!',
        description: res.persistedInCloud
          ? 'Alterações salvas na nuvem PocketBase.'
          : 'Alterações aplicadas localmente.',
      })
      onOpenChange(false)
    } catch {
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível persistir as configurações.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async () => {
    if (!window.confirm('Deseja restaurar todos os textos e visibilidade padrão de fábrica?')) {
      return
    }
    setResetting(true)
    try {
      const def = await resetStudentPortalConfig(userId)
      setForm(def)
      onConfigSaved(def)
      toast({
        title: 'Padrões restaurados!',
        description: 'Textos originais foram restabelecidos com sucesso.',
      })
    } finally {
      setResetting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-white dark:bg-zinc-900 border-violet-200 dark:border-zinc-800">
        <DialogHeader className="p-6 pb-3 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
                  Edição Avançada da /aluno
                  <Badge className="bg-amber-500 text-white text-[10px] font-black">
                    Admin Master
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-zinc-500 mt-0.5">
                  Personalize títulos, subtítulos, badges, visibilidade de seções e IA pedagógica.
                </DialogDescription>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={resetting}
              className="text-xs font-bold text-zinc-600 hover:text-rose-600 dark:text-zinc-400"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Restaurar Padrões
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6">
          <Tabs defaultValue="textos" className="w-full">
            <TabsList className="grid grid-cols-3 mb-6 bg-violet-50 dark:bg-zinc-800 p-1 rounded-xl">
              <TabsTrigger value="textos" className="text-xs font-bold gap-1.5">
                <Type className="w-3.5 h-3.5" /> Textos Principais
              </TabsTrigger>
              <TabsTrigger value="paineis" className="text-xs font-bold gap-1.5">
                <Sliders className="w-3.5 h-3.5" /> Painéis & Cards
              </TabsTrigger>
              <TabsTrigger value="visibilidade" className="text-xs font-bold gap-1.5">
                <Eye className="w-3.5 h-3.5" /> Seções & Visibilidade
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: TEXTOS PRINCIPAIS (HERO E PLANNER) */}
            <TabsContent value="textos" className="space-y-4 m-0">
              <div className="rounded-2xl border border-violet-100 dark:border-zinc-800 p-4 bg-violet-50/40 dark:bg-zinc-800/40 space-y-3">
                <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300">
                  Cabeçalho Hero do Aluno
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold">Prefixo de Saudação</Label>
                    <Input
                      value={form.heroGreetingPrefix}
                      onChange={(e) => setForm({ ...form, heroGreetingPrefix: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">Badge Superior</Label>
                    <Input
                      value={form.heroBadge}
                      onChange={(e) => setForm({ ...form, heroBadge: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-xs font-bold">Mensagem Institucional</Label>
                  <Textarea
                    value={form.heroCustomMessage}
                    onChange={(e) => setForm({ ...form, heroCustomMessage: e.target.value })}
                    className="text-xs mt-1"
                    rows={2}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-violet-100 dark:border-zinc-800 p-4 space-y-3">
                <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300">
                  Cards do Topo (Planner 360 & Desempenho)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-bold">Título Planner 360</Label>
                    <Input
                      value={form.plannerTitle}
                      onChange={(e) => setForm({ ...form, plannerTitle: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">Badge Planner</Label>
                    <Input
                      value={form.plannerBadge}
                      onChange={(e) => setForm({ ...form, plannerBadge: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-xs font-bold">Subtítulo Planner</Label>
                    <Input
                      value={form.plannerSubtitle}
                      onChange={(e) => setForm({ ...form, plannerSubtitle: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">Título Meu Desempenho</Label>
                    <Input
                      value={form.performanceTitle}
                      onChange={(e) => setForm({ ...form, performanceTitle: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-xs font-bold">Rótulo do Botão Relatório</Label>
                    <Input
                      value={form.reportButtonLabel}
                      onChange={(e) => setForm({ ...form, reportButtonLabel: e.target.value })}
                      className="text-xs mt-1"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 2: PAINÉIS & CARDS */}
            <TabsContent value="paineis" className="space-y-4 m-0">
              <div className="space-y-3">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <Label className="text-xs font-black text-violet-700 dark:text-violet-300">
                    Typing Lab (Laboratório de Digitação)
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    <Input
                      value={form.typingLabTitle}
                      onChange={(e) => setForm({ ...form, typingLabTitle: e.target.value })}
                      className="text-xs"
                      placeholder="Título"
                    />
                    <Input
                      value={form.typingLabSubtitle}
                      onChange={(e) => setForm({ ...form, typingLabSubtitle: e.target.value })}
                      className="text-xs"
                      placeholder="Subtítulo"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <Label className="text-xs font-black text-violet-700 dark:text-violet-300">
                    Simulados & Avaliações
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    <Input
                      value={form.simuladosTitle}
                      onChange={(e) => setForm({ ...form, simuladosTitle: e.target.value })}
                      className="text-xs"
                      placeholder="Título"
                    />
                    <Input
                      value={form.simuladosSubtitle}
                      onChange={(e) => setForm({ ...form, simuladosSubtitle: e.target.value })}
                      className="text-xs"
                      placeholder="Subtítulo"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <Label className="text-xs font-black text-violet-700 dark:text-violet-300">
                    Aulas da Turma & Presença
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    <Input
                      value={form.presencaTitle}
                      onChange={(e) => setForm({ ...form, presencaTitle: e.target.value })}
                      className="text-xs"
                      placeholder="Título"
                    />
                    <Input
                      value={form.presencaSubtitle}
                      onChange={(e) => setForm({ ...form, presencaSubtitle: e.target.value })}
                      className="text-xs"
                      placeholder="Subtítulo"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <Label className="text-xs font-black text-violet-700 dark:text-violet-300">
                    Trilhas & Certificados
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    <Input
                      value={form.trilhasTitle}
                      onChange={(e) => setForm({ ...form, trilhasTitle: e.target.value })}
                      className="text-xs"
                      placeholder="Título Trilhas"
                    />
                    <Input
                      value={form.certificadosTitle}
                      onChange={(e) => setForm({ ...form, certificadosTitle: e.target.value })}
                      className="text-xs"
                      placeholder="Título Certificados"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ABA 3: VISIBILIDADE DAS SEÇÕES */}
            <TabsContent value="visibilidade" className="space-y-3 m-0">
              <div className="rounded-2xl border border-violet-100 dark:border-zinc-800 p-4 bg-violet-50/30 dark:bg-zinc-800/30">
                <h4 className="text-xs font-black uppercase text-violet-700 dark:text-violet-300 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Ativar/Desativar Seções na Página do Aluno
                </h4>
                <p className="text-xs text-zinc-500 mb-4">
                  Controle quais blocos aparecem para todos os estudantes ou mantenha apenas seções
                  estratégicas.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { key: 'heroPlanner', label: 'Hero e Cards Planner/Desempenho' },
                    { key: 'aiRecommendations', label: 'Recomendações IA Pedagógicas' },
                    { key: 'performanceDashboard', label: 'Dashboard Consolidado (WPM, XP, etc.)' },
                    { key: 'atalhos', label: 'Bloco Meus Atalhos' },
                    { key: 'typingLab', label: 'Typing Lab & Evolução Temporal' },
                    { key: 'trilhas', label: 'Trilhas de Aprendizado' },
                    { key: 'proximas_aulas', label: 'Próximas Aulas' },
                    { key: 'certificados', label: 'Meus Certificados' },
                    { key: 'lembretes', label: 'Lembretes de Estudo' },
                    { key: 'assinatura', label: 'Bloco Plano Conectinove' },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                    >
                      <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                        {item.label}
                      </span>
                      <Switch
                        checked={(form.sectionVisibility as any)[item.key] ?? true}
                        onCheckedChange={(checked) =>
                          setForm({
                            ...form,
                            sectionVisibility: {
                              ...form.sectionVisibility,
                              [item.key]: checked,
                            },
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <div className="p-4 px-6 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-950 flex items-center justify-between">
          <span className="text-xs text-zinc-500 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Configurações persistidas em tempo real
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-black px-4 shadow-sm"
            >
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
