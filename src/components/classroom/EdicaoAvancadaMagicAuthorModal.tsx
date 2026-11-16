import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import {
  Sparkles,
  Bot,
  Palette,
  SlidersHorizontal,
  RotateCcw,
  Plus,
  Trash2,
  Check,
  Wand2,
  Type,
  Layers,
  Video,
  FileCheck,
} from 'lucide-react'
import {
  type MagicAuthorAdvancedConfig,
  type MagicAuthorAiPreset,
  DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
  saveMagicAuthorAdvancedConfig,
} from '@/services/magicAuthorConfigService'

interface EdicaoAvancadaMagicAuthorModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: MagicAuthorAdvancedConfig
  onConfigSaved: (saved: MagicAuthorAdvancedConfig) => void
}

const COLOR_PALETTES = [
  { name: 'Violeta Oficial (#6B03ED)', color: '#6B03ED' },
  { name: 'Púrpura Neon (#8b5cf6)', color: '#8b5cf6' },
  { name: 'Rosa Vibrante (#ec4899)', color: '#ec4899' },
  { name: 'Índigo Profundo (#6366f1)', color: '#6366f1' },
  { name: 'Ciano Moderno (#0ea5e9)', color: '#0ea5e9' },
  { name: 'Esmeralda (#10b981)', color: '#10b981' },
  { name: 'Âmbar Premium (#f59e0b)', color: '#f59e0b' },
]

export function EdicaoAvancadaMagicAuthorModal({
  open,
  onOpenChange,
  config,
  onConfigSaved,
}: EdicaoAvancadaMagicAuthorModalProps) {
  const [form, setForm] = useState<MagicAuthorAdvancedConfig>(config)
  const [activeTab, setActiveTab] = useState<'ia' | 'aparencia' | 'ferramentas' | 'presets'>('ia')
  const [saving, setSaving] = useState(false)

  // Novo preset temporário
  const [newPresetTitle, setNewPresetTitle] = useState('')
  const [newPresetPrompt, setNewPresetPrompt] = useState('')
  const [newPresetType, setNewPresetType] = useState<'text' | 'topics'>('text')
  const [newPresetDesc, setNewPresetDesc] = useState('')

  useEffect(() => {
    if (open) {
      setForm(JSON.parse(JSON.stringify(config)))
      setNewPresetTitle('')
      setNewPresetPrompt('')
      setNewPresetDesc('')
    }
  }, [open, config])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await saveMagicAuthorAdvancedConfig(form)
      onConfigSaved(form)
      toast.success(
        res.persistedInCloud
          ? 'Configurações avançadas do MagicAuthor salvas para toda a comunidade!'
          : 'Configurações salvas localmente!',
      )
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar configurações do MagicAuthor.')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    if (confirm('Deseja restaurar as configurações padrão de IA e ferramentas do MagicAuthor?')) {
      setForm(JSON.parse(JSON.stringify(DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG)))
      toast.info('Valores padrão restaurados na prévia. Clique em Salvar para aplicar a todos.')
    }
  }

  const handleAddPreset = () => {
    if (!newPresetTitle.trim() || !newPresetPrompt.trim()) {
      toast.error('Informe título e instrução para o preset.')
      return
    }
    const newPreset: MagicAuthorAiPreset = {
      id: `preset-${Date.now()}`,
      title: newPresetTitle.trim(),
      prompt: newPresetPrompt.trim(),
      type: newPresetType,
      description: newPresetDesc.trim() || undefined,
    }
    setForm((prev) => ({
      ...prev,
      aiPresets: [...prev.aiPresets, newPreset],
    }))
    setNewPresetTitle('')
    setNewPresetPrompt('')
    setNewPresetDesc('')
    toast.success('Novo preset de IA adicionado!')
  }

  const handleRemovePreset = (id: string) => {
    setForm((prev) => ({
      ...prev,
      aiPresets: prev.aiPresets.filter((p) => p.id !== id),
    }))
    toast.info('Preset removido.')
  }

  const activeColor = form.accentColor || '#6B03ED'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="dialog-fullscreen-mobile max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden border-violet-200 dark:border-violet-900 bg-card rounded-[24px]">
        {/* Cabeçalho */}
        <DialogHeader className="p-6 pb-3 border-b border-border/60 bg-violet-50/50 dark:bg-violet-950/20">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs"
              style={{ backgroundColor: activeColor }}
            >
              <Bot className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-black text-foreground">
                Edição Avançada do MagicAuthor · Admin Master
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Configure os parâmetros do motor de IA, tom pedagógico, visibilidade de ferramentas
                e aparência oficial para todos os usuários.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Corpo com abas */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid grid-cols-4 bg-muted/60 p-1 rounded-xl mb-4">
              <TabsTrigger value="ia" className="rounded-lg text-xs font-bold gap-1.5">
                <Wand2 className="h-3.5 w-3.5 text-violet-500" />
                Motor de IA
              </TabsTrigger>
              <TabsTrigger value="presets" className="rounded-lg text-xs font-bold gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-pink-500" />
                Presets IA ({form.aiPresets?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="ferramentas" className="rounded-lg text-xs font-bold gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-indigo-500" />
                Ferramentas
              </TabsTrigger>
              <TabsTrigger value="aparencia" className="rounded-lg text-xs font-bold gap-1.5">
                <Palette className="h-3.5 w-3.5 text-amber-500" />
                Aparência
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: MOTOR DE IA */}
            <TabsContent value="ia" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Parâmetros de Geração do Conteúdo IA
                </h3>
                <p className="text-xs text-muted-foreground">
                  Ajuste como a IA do MagicAuthor elabora explicações, roteiros e tópicos para os
                  alunos e professores.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-muted/20 p-4 rounded-xl border text-xs">
                {/* Tom */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground block">
                    Tom Pedagógico da IA
                  </label>
                  <select
                    value={form.aiTone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, aiTone: e.target.value as any }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border bg-background text-xs font-medium"
                  >
                    <option value="didatico">Didático & Prático (Padrão Conectinove)</option>
                    <option value="direto">Direto ao Ponto (Objetivo e Sintético)</option>
                    <option value="inspirador">
                      Inspirador & Motivador (Desenvolvimento Pessoal)
                    </option>
                    <option value="tecnico">Técnico & Preciso (Avançado/TI)</option>
                    <option value="descontraido">Descontraído & Leve</option>
                  </select>
                </div>

                {/* Nível do Público */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground block">
                    Nível do Público-Alvo
                  </label>
                  <select
                    value={form.aiAudienceLevel}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, aiAudienceLevel: e.target.value as any }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border bg-background text-xs font-medium"
                  >
                    <option value="iniciante">Iniciante (Do Zero, sem jargões complexos)</option>
                    <option value="intermediario">
                      Intermediário (Já possui noções fundamentais)
                    </option>
                    <option value="avancado">Avançado (Profissional experiente)</option>
                    <option value="todos">Misto / Todos os níveis</option>
                  </select>
                </div>

                {/* Tamanho / Profundidade */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground block">
                    Extensão do Conteúdo Gerado
                  </label>
                  <select
                    value={form.aiContentLength}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, aiContentLength: e.target.value as any }))
                    }
                    className="w-full h-9 px-2.5 rounded-lg border bg-background text-xs font-medium"
                  >
                    <option value="curto">Sintético / Rápido (1 a 2 parágrafos)</option>
                    <option value="medio">Equilibrado (3 a 4 seções com checklist)</option>
                    <option value="detalhado">Aprofundado / Completo (Guia passo a passo)</option>
                  </select>
                </div>

                {/* Idioma */}
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-foreground block">
                    Idioma Principal de Resposta
                  </label>
                  <Input
                    value={form.aiLanguage}
                    onChange={(e) => setForm((prev) => ({ ...prev, aiLanguage: e.target.value }))}
                    className="h-9 text-xs"
                    placeholder="pt-BR"
                  />
                </div>
              </div>

              {/* Instruções de Sistema / Prompt Base */}
              <div className="space-y-1.5 bg-muted/20 p-4 rounded-xl border text-xs">
                <label className="text-[11px] font-bold text-foreground block">
                  Instruções de Sistema da IA (System Prompt Oficial)
                </label>
                <p className="text-[10px] text-muted-foreground mb-1">
                  Diretrizes globais injetadas em todas as requisições do MagicAuthor no portal.
                </p>
                <Textarea
                  rows={4}
                  value={form.aiSystemInstructions}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, aiSystemInstructions: e.target.value }))
                  }
                  className="text-xs resize-none"
                  placeholder="Instruções oficiais de pedagogia e tom..."
                />
              </div>

              {/* Placeholder do campo */}
              <div className="space-y-1.5 bg-muted/20 p-4 rounded-xl border text-xs">
                <label className="text-[11px] font-bold text-foreground block">
                  Exemplo de Placeholder do Campo IA
                </label>
                <Input
                  value={form.aiDefaultPromptPlaceholder}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, aiDefaultPromptPlaceholder: e.target.value }))
                  }
                  className="h-9 text-xs"
                />
              </div>
            </TabsContent>

            {/* ABA 2: PRESETS DE IA */}
            <TabsContent value="presets" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Atalhos & Modelos Rápidos de Geração de IA
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Botões de 1 clique disponíveis para professores e criadores gerarem conteúdo
                    pré-formatado.
                  </p>
                </div>
              </div>

              {/* Adicionar Novo Preset */}
              <div className="p-3.5 rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/40 dark:bg-violet-950/20 space-y-2.5">
                <span className="text-[11px] font-black uppercase text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <Plus className="h-3.5 w-3.5" /> Adicionar Novo Preset de IA
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Input
                    placeholder="Título (ex: Checklist de Fixação)"
                    value={newPresetTitle}
                    onChange={(e) => setNewPresetTitle(e.target.value)}
                    className="h-8 text-xs font-semibold bg-background"
                  />
                  <select
                    value={newPresetType}
                    onChange={(e) => setNewPresetType(e.target.value as any)}
                    className="h-8 px-2 rounded-lg border bg-background text-xs"
                  >
                    <option value="text">Modo Texto Didático</option>
                    <option value="topics">Modo Tópicos / Roteiro</option>
                  </select>
                  <Input
                    placeholder="Descrição curta de apoio"
                    value={newPresetDesc}
                    onChange={(e) => setNewPresetDesc(e.target.value)}
                    className="h-8 text-xs bg-background"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Instrução do prompt que será injetado..."
                    value={newPresetPrompt}
                    onChange={(e) => setNewPresetPrompt(e.target.value)}
                    className="h-8 text-xs bg-background flex-1"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleAddPreset}
                    className="h-8 px-3 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shrink-0 gap-1"
                  >
                    <Plus className="h-3.5 w-3.5" /> Adicionar
                  </Button>
                </div>
              </div>

              {/* Lista de Presets */}
              <div className="space-y-2">
                {form.aiPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className="p-3 rounded-xl border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <strong className="text-xs font-bold text-foreground">
                          {preset.title}
                        </strong>
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.2 rounded bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          {preset.type === 'topics' ? 'Tópicos' : 'Texto'}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">
                        {preset.prompt}
                      </p>
                      {preset.description && (
                        <span className="text-[10px] text-slate-400 block">
                          {preset.description}
                        </span>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemovePreset(preset.id)}
                      className="h-7 w-7 p-0 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg self-end sm:self-center"
                      title="Remover preset"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 3: FERRAMENTAS / VISIBILIDADE */}
            <TabsContent value="ferramentas" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Visibilidade das Ferramentas da Barra Inferior
                </h3>
                <p className="text-xs text-muted-foreground">
                  Ative ou desative ferramentas do estúdio do MagicAuthor para simplificar ou
                  expandir os recursos da equipe.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {[
                  {
                    key: 'ai' as const,
                    title: 'Assistente de IA (AI/IA)',
                    desc: 'Menu de geração textual e tópicos com motor Turbo IA',
                    icon: Wand2,
                  },
                  {
                    key: 'text' as const,
                    title: 'Blocos de Texto',
                    desc: 'Parágrafos, títulos, citações e listas',
                    icon: Type,
                  },
                  {
                    key: 'dividers' as const,
                    title: 'Divisores e Espaçadores',
                    desc: 'Linhas gradientes, simples e quebras de seção',
                    icon: Layers,
                  },
                  {
                    key: 'medias' as const,
                    title: 'Mídias e Vídeos',
                    desc: 'Upload de imagens, vídeos e MagicVideo',
                    icon: Video,
                  },
                  {
                    key: 'interactions' as const,
                    title: 'Blocos Interativos & Assignments',
                    desc: 'Tarefas práticas, enquetes e checklists',
                    icon: FileCheck,
                  },
                  {
                    key: 'evaluations' as const,
                    title: 'Avaliações e Quizzes',
                    desc: 'Inserção de provas e testes interativos',
                    icon: Sparkles,
                  },
                  {
                    key: 'documentImport' as const,
                    title: 'Importação de Documentos',
                    desc: 'Leitura de PDF/DOCX via $documents e injeção em blocos',
                    icon: Layers,
                  },
                  {
                    key: 'turboCourseHome' as const,
                    title: 'Criar/Atualizar Home do Curso',
                    desc: 'Botão de consolidação da experiência moderna na barra superior',
                    icon: Bot,
                  },
                ].map((item) => {
                  const Icon = item.icon
                  const isChecked = form.visibleTools[item.key] ?? true
                  return (
                    <div
                      key={item.key}
                      className="p-3 rounded-xl border bg-card flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="p-2 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-violet-600 shrink-0">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <strong className="text-xs font-bold text-foreground block truncate">
                            {item.title}
                          </strong>
                          <span className="text-[10px] text-muted-foreground line-clamp-1">
                            {item.desc}
                          </span>
                        </div>
                      </div>
                      <Switch
                        checked={isChecked}
                        onCheckedChange={(val) =>
                          setForm((prev) => ({
                            ...prev,
                            visibleTools: {
                              ...prev.visibleTools,
                              [item.key]: val,
                            },
                          }))
                        }
                      />
                    </div>
                  )
                })}
              </div>
            </TabsContent>

            {/* ABA 4: APARÊNCIA */}
            <TabsContent value="aparencia" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Aparência & Textos Oficiais do Cabeçalho
                </h3>
                <p className="text-xs text-muted-foreground">
                  Customização da cor de destaque e rótulos oficiais exibidos a todos os criadores
                  de conteúdo.
                </p>
              </div>

              <div className="space-y-3 bg-muted/20 p-4 rounded-xl border text-xs">
                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Título Principal do Estúdio
                  </label>
                  <Input
                    value={form.headerTitle}
                    onChange={(e) => setForm((prev) => ({ ...prev, headerTitle: e.target.value }))}
                    className="h-9 text-xs font-bold"
                    placeholder="MagicAuthor"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Subtítulo do Cabeçalho
                  </label>
                  <Input
                    value={form.headerSubtitle}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, headerSubtitle: e.target.value }))
                    }
                    className="h-9 text-xs"
                    placeholder="Editor imersivo de cursos e trilhas de aprendizagem"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Rótulo do Badge de Status
                  </label>
                  <Input
                    value={form.badgeLabel}
                    onChange={(e) => setForm((prev) => ({ ...prev, badgeLabel: e.target.value }))}
                    className="h-9 text-xs"
                    placeholder="Estúdio Visual"
                  />
                </div>

                {/* Paleta de Cores */}
                <div className="pt-2 border-t border-border/40 space-y-2">
                  <label className="text-[11px] font-bold text-foreground block">
                    Cor de Destaque Oficial
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {COLOR_PALETTES.map((palette) => {
                      const isSelected = form.accentColor === palette.color
                      return (
                        <button
                          key={palette.color}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, accentColor: palette.color }))
                          }
                          className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                            isSelected
                              ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 ring-2 ring-violet-500/20'
                              : 'hover:bg-muted/40'
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded-full shrink-0 shadow-2xs border"
                            style={{ backgroundColor: palette.color }}
                          />
                          <span className="text-[10px] font-semibold text-foreground truncate">
                            {palette.name.split(' (')[0]}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Rodapé de Ações */}
        <div className="p-4 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-xs font-bold text-muted-foreground hover:text-foreground gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar Padrão
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={handleSave}
              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5 shadow-sm"
              style={{ backgroundColor: activeColor }}
            >
              <Check className="h-3.5 w-3.5" />
              {saving ? 'Salvando...' : 'Salvar e Publicar para Todos'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
