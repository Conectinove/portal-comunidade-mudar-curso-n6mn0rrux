import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import {
  Copy,
  ArrowUp,
  ArrowDown,
  Trash2,
  Save,
  Loader2,
  Layers,
  Sparkles,
  Unlock,
  Lock,
  Palette,
  Compass,
} from 'lucide-react'
import { UniversalOnboardingConfig } from './UniversalOnboardingConfig'
import { createModuleTemplate } from '@/services/templatesService'
import { useAuth } from '@/contexts/AuthContext'
import {
  updateCourseModule,
  duplicateCourseModule,
  reorderCourseModules,
  getCourseModuleBlocks,
} from '@/services/community'
import type { CourseModuleRecord } from '@/types/community'

interface ModuleAdvancedEditorModalProps {
  open: boolean
  onClose: () => void
  module: CourseModuleRecord | null
  allModules?: CourseModuleRecord[]
  onSaved?: (updated: CourseModuleRecord) => void
  onDuplicated?: (newMod: CourseModuleRecord) => void
  onReordered?: () => void
  onDeleteRequested?: (mod: CourseModuleRecord) => void
}

const EMOJI_OPTIONS = [
  '💻',
  '📊',
  '📈',
  '🚀',
  '🧠',
  '💼',
  '📁',
  '🛠️',
  '🎓',
  '⭐',
  '⚡',
  '🤖',
  '📚',
  '🎯',
]

const COLOR_PRESETS = [
  { label: 'Roxo Padrão', value: '#8b5cf6', class: 'bg-violet-600' },
  { label: 'Rosa Pink', value: '#ec4899', class: 'bg-pink-600' },
  { label: 'Azul Índigo', value: '#6366f1', class: 'bg-indigo-600' },
  { label: 'Esmeralda', value: '#10b981', class: 'bg-emerald-600' },
  { label: 'Laranja Âmbar', value: '#f59e0b', class: 'bg-amber-500' },
  { label: 'Ciano Céu', value: '#0ea5e9', class: 'bg-sky-500' },
]

export function ModuleAdvancedEditorModal({
  open,
  onClose,
  module: targetModule,
  allModules = [],
  onSaved,
  onDuplicated,
  onReordered,
  onDeleteRequested,
}: ModuleAdvancedEditorModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState('💻')
  const [badgeLabel, setBadgeLabel] = useState('')
  const [order, setOrder] = useState<number>(1)
  const [status, setStatus] = useState<'publicado' | 'rascunho'>('publicado')
  const [unlockAllLessons, setUnlockAllLessons] = useState<boolean>(false)
  const [highlightColor, setHighlightColor] = useState<string>('')
  const [activeTab, setActiveTab] = useState<'geral' | 'onboarding' | 'conectinove'>('geral')

  // Textos Conectinove
  const [tecnicaText, setTecnicaText] = useState('')
  const [mercadoText, setMercadoText] = useState('')
  const [portfolioText, setPortfolioText] = useState('')

  const { user } = useAuth()
  const isAdminMaster = user?.role === 'admin_master'

  const [saving, setSaving] = useState(false)
  const [duplicating, setDuplicating] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [savingAsTemplate, setSavingAsTemplate] = useState(false)

  useEffect(() => {
    if (targetModule && open) {
      setTitle(targetModule.title || '')
      setDescription(targetModule.description || '')
      setIcon(targetModule.icon || '💻')
      setBadgeLabel(targetModule.badge_label || `Módulo ${targetModule.order}`)
      setOrder(typeof targetModule.order === 'number' ? targetModule.order : 1)
      setStatus(targetModule.status || 'publicado')
      setUnlockAllLessons(Boolean(targetModule.unlock_all_lessons))
      setHighlightColor(targetModule.highlight_color || '')
      setTecnicaText(targetModule.tecnica_text || '')
      setMercadoText(targetModule.mercado_text || '')
      setPortfolioText(targetModule.portfolio_text || '')
    }
  }, [targetModule, open])

  if (!targetModule) return null

  // Módulos ordenados
  const sorted = allModules.slice().sort((a, b) => (a.order || 0) - (b.order || 0))
  const currentIndex = sorted.findIndex((m) => m.id === targetModule.id)
  const canMoveUp = currentIndex > 0
  const canMoveDown = currentIndex >= 0 && currentIndex < sorted.length - 1

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error('Informe o título do módulo')
      return
    }

    setSaving(true)
    try {
      const updated = await updateCourseModule(targetModule.id, {
        title: title.trim(),
        description: description.trim(),
        icon: icon.trim() || '💻',
        badge_label: badgeLabel.trim() || undefined,
        order: Number(order) || targetModule.order,
        status,
        unlock_all_lessons: unlockAllLessons,
        highlight_color: highlightColor || undefined,
        tecnica_text: tecnicaText.trim() || undefined,
        mercado_text: mercadoText.trim() || undefined,
        portfolio_text: portfolioText.trim() || undefined,
      })

      toast.success('Módulo atualizado com sucesso!')
      onSaved?.(updated)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || 'Erro ao salvar módulo')
    } finally {
      setSaving(false)
    }
  }

  const handleDuplicate = async () => {
    setDuplicating(true)
    try {
      const cloned = await duplicateCourseModule(targetModule.id)
      toast.success(`Módulo "${cloned.title}" duplicado com sucesso!`)
      onDuplicated?.(cloned)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || 'Falha ao duplicar módulo')
    } finally {
      setDuplicating(false)
    }
  }

  const handleReorder = async (direction: 'up' | 'down') => {
    if (currentIndex === -1) return
    const targetIdx = direction === 'up' ? currentIndex - 1 : currentIndex + 1
    if (targetIdx < 0 || targetIdx >= sorted.length) return

    setReordering(true)
    try {
      const newSorted = [...sorted]
      const [moved] = newSorted.splice(currentIndex, 1)
      newSorted.splice(targetIdx, 0, moved)

      await reorderCourseModules(newSorted.map((m) => m.id))
      toast.success(`Ordem alterada! "${targetModule.title}" agora é posição #${targetIdx + 1}.`)
      onReordered?.()
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao reordenar módulo')
    } finally {
      setReordering(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border-violet-100 dark:border-violet-900/50 p-6 sm:p-7 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-border">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-sm text-base">
                {icon || '📚'}
              </span>
              Edição Avançada do Módulo
            </DialogTitle>
            <Badge
              variant="outline"
              className={
                status === 'publicado'
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 font-bold'
                  : 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 font-bold'
              }
            >
              {status === 'publicado' ? 'Publicado' : 'Rascunho'}
            </Badge>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Altere propriedades estruturais, ordem, visual e liberação de sequência do módulo.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v: any) => setActiveTab(v)} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-2">
            <TabsTrigger value="geral" className="text-xs font-bold">
              Propriedades & Geral
            </TabsTrigger>
            <TabsTrigger value="onboarding" className="text-xs font-bold flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-primary" />
              Onboarding do Módulo
            </TabsTrigger>
            <TabsTrigger value="conectinove" className="text-xs font-bold">
              Método Conectinove
            </TabsTrigger>
          </TabsList>

          <TabsContent value="onboarding" className="py-2">
            <UniversalOnboardingConfig
              scopeType="module"
              scopeId={targetModule.id}
              scopeTitle={title || targetModule.title}
              scopeSubtitle={description || targetModule.description}
            />
          </TabsContent>

          <TabsContent value="conectinove" className="py-2 space-y-4">
            <div className="p-4 rounded-2xl bg-card border border-border space-y-3">
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <h4 className="text-xs font-bold text-foreground">
                  Método Conectinove (Cards do Módulo na Sala de Aula)
                </h4>
              </div>
              <p className="text-xs text-muted-foreground">
                Defina os três pilares que aparecem resumidos nos cards do módulo para o aluno.
              </p>
              <div className="space-y-3 pt-2">
                <div>
                  <Label className="text-xs font-bold text-violet-700 dark:text-violet-300">
                    🥪 Técnica
                  </Label>
                  <Input
                    value={tecnicaText}
                    onChange={(e) => setTecnicaText(e.target.value)}
                    placeholder="Ex: Anatomia do PC, periféricos, conceitos fundamentais."
                    className="rounded-xl h-9 text-xs mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold text-fuchsia-700 dark:text-fuchsia-300">
                    💼 Mercado
                  </Label>
                  <Input
                    value={mercadoText}
                    onChange={(e) => setMercadoText(e.target.value)}
                    placeholder="Ex: Postura profissional no uso do computador no trabalho."
                    className="rounded-xl h-9 text-xs mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs font-bold text-pink-700 dark:text-pink-300">
                    📋 Portfólio
                  </Label>
                  <Input
                    value={portfolioText}
                    onChange={(e) => setPortfolioText(e.target.value)}
                    placeholder="Ex: Guia ilustrado de cuidados e checklist de configuração."
                    className="rounded-xl h-9 text-xs mt-1"
                  />
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="geral" className="space-y-4">
            {/* Barra de Ações Rápidas: Reordenar / Duplicar / Excluir */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-muted-foreground mr-1">Reordenar:</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canMoveUp || reordering}
                  onClick={() => handleReorder('up')}
                  className="h-8 rounded-xl text-xs gap-1 font-bold border-violet-200 dark:border-violet-800"
                  title="Mover módulo para cima"
                >
                  <ArrowUp className="h-3.5 w-3.5" /> Subir
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!canMoveDown || reordering}
                  onClick={() => handleReorder('down')}
                  className="h-8 rounded-xl text-xs gap-1 font-bold border-violet-200 dark:border-violet-800"
                  title="Mover módulo para baixo"
                >
                  <ArrowDown className="h-3.5 w-3.5" /> Descer
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={duplicating}
                  onClick={handleDuplicate}
                  className="h-8 rounded-xl text-xs gap-1.5 font-bold bg-white dark:bg-zinc-800 shadow-xs hover:bg-violet-100"
                >
                  {duplicating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-violet-600" />
                  )}
                  Duplicar Módulo
                </Button>
                {onDeleteRequested && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      onClose()
                      onDeleteRequested(targetModule)
                    }}
                    className="h-8 rounded-xl text-xs gap-1 font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Excluir
                  </Button>
                )}
              </div>
            </div>

            {/* Formulário Principal */}
            <form onSubmit={handleSave} className="space-y-4 pt-1">
              {/* Título */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">Título do Módulo *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Planilhas Básicas & Cálculos"
                  className="rounded-2xl h-11 text-sm font-semibold border-violet-100 dark:border-violet-900 focus:ring-violet-500"
                  required
                />
              </div>

              {/* Grid: Ícone, Badge e Ordem */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Ícone / Emoji</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      maxLength={4}
                      className="rounded-xl h-10 text-center text-lg font-bold w-16 border-violet-100 dark:border-violet-900"
                    />
                    <div className="flex flex-wrap gap-1 flex-1">
                      {EMOJI_OPTIONS.slice(0, 6).map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setIcon(em)}
                          className="h-7 w-7 rounded-lg text-sm hover:bg-violet-100 dark:hover:bg-violet-900/40 flex items-center justify-center transition-transform hover:scale-110"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Badge / Rótulo</Label>
                  <Input
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder="Ex: Módulo 6"
                    className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Posição no Curso</Label>
                  <Input
                    type="number"
                    min={1}
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value) || 1)}
                    className="rounded-xl h-10 text-xs border-violet-100 dark:border-violet-900"
                  />
                </div>
              </div>

              {/* Status e Destaque Visual */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground">Status do Módulo</Label>
                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant={status === 'publicado' ? 'default' : 'outline'}
                      onClick={() => setStatus('publicado')}
                      className={`rounded-xl text-xs font-bold flex-1 h-9 ${
                        status === 'publicado'
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : ''
                      }`}
                    >
                      Publicado
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={status === 'rascunho' ? 'default' : 'outline'}
                      onClick={() => setStatus('rascunho')}
                      className={`rounded-xl text-xs font-bold flex-1 h-9 ${
                        status === 'rascunho' ? 'bg-amber-600 hover:bg-amber-700 text-white' : ''
                      }`}
                    >
                      Rascunho
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Palette className="h-3.5 w-3.5 text-violet-600" />
                    <span>Cor / Destaque Visual</span>
                  </Label>
                  <div className="flex items-center gap-1.5 pt-1">
                    {COLOR_PRESETS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        title={p.label}
                        onClick={() => setHighlightColor(highlightColor === p.value ? '' : p.value)}
                        className={`h-7 w-7 rounded-full ${p.class} border-2 transition-transform hover:scale-110 flex items-center justify-center ${
                          highlightColor === p.value
                            ? 'border-foreground shadow-sm scale-110'
                            : 'border-transparent opacity-80'
                        }`}
                      >
                        {highlightColor === p.value && (
                          <span className="text-white text-[10px]">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Descrição / Resumo */}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-foreground">
                  Descrição / Resumo do Módulo
                </Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explique os objetivos e competências que o aluno irá desenvolver..."
                  rows={2}
                  className="rounded-2xl text-xs border-violet-100 dark:border-violet-900"
                />
              </div>

              {/* BLOCO NOVO: SISTEMA DE SEQUÊNCIA DE AULAS */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-500/10 via-fuchsia-500/10 to-transparent border border-violet-200/80 dark:border-violet-800/60 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white text-xs">
                      {unlockAllLessons ? (
                        <Unlock className="h-3.5 w-3.5" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div>
                      <h4 className="text-xs font-black text-foreground">
                        Sequência Trilha do Aluno
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        {unlockAllLessons
                          ? 'Todas as aulas deste módulo estão destravadas para navegação livre.'
                          : 'Aulas em sequência numérica estrita (1, 2, 3...): próxima aula trancada com cadeado até concluir anterior.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-violet-700 dark:text-violet-300">
                      {unlockAllLessons ? 'Livre' : 'Sequencial'}
                    </span>
                    <Switch checked={unlockAllLessons} onCheckedChange={setUnlockAllLessons} />
                  </div>
                </div>
                <p className="text-[10px] text-violet-800/80 dark:text-violet-300/80 font-medium">
                  💡 Dica Admin: Use o botão para liberar todas as aulas quando precisar atender uma
                  turma acelerada ou testes.
                </p>
              </div>

              {/* Bloco Método Conectinove Integrado */}
              <div className="pt-2 border-t border-border/60 space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  <span className="text-xs font-black text-foreground">
                    Método Conectinove (Cards do Módulo)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <Label className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                      🥪 Técnica
                    </Label>
                    <Input
                      value={tecnicaText}
                      onChange={(e) => setTecnicaText(e.target.value)}
                      placeholder="Ex: Prática orientada e checklist diário."
                      className="rounded-xl h-9 text-[11px] mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300">
                      💼 Mercado
                    </Label>
                    <Input
                      value={mercadoText}
                      onChange={(e) => setMercadoText(e.target.value)}
                      placeholder="Ex: Aplicação direta em demandas profissionais."
                      className="rounded-xl h-9 text-[11px] mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-[11px] font-bold text-pink-700 dark:text-pink-300">
                      📋 Portfólio
                    </Label>
                    <Input
                      value={portfolioText}
                      onChange={(e) => setPortfolioText(e.target.value)}
                      placeholder="Ex: Artefato para demonstrar ao mercado."
                      className="rounded-xl h-9 text-[11px] mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Botões do Rodapé */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-border flex-wrap">
                {isAdminMaster ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={savingAsTemplate}
                    onClick={async () => {
                      setSavingAsTemplate(true)
                      try {
                        let blocksToSave: any[] = []
                        try {
                          const blocksMap = await getCourseModuleBlocks('domine-informatica')
                          blocksToSave = blocksMap[targetModule.id] || []
                        } catch {
                          blocksToSave = []
                        }

                        const created = await createModuleTemplate({
                          name: title.trim() || targetModule.title,
                          description: description.trim() || targetModule.description || '',
                          category: 'personalizado',
                          icon: icon || targetModule.icon || '📚',
                          badge_label: badgeLabel || targetModule.badge_label || 'Módulo',
                          blocks: blocksToSave,
                          lessons: [],
                          tecnica_text: tecnicaText || targetModule.tecnica_text || '',
                          mercado_text: mercadoText || targetModule.mercado_text || '',
                          portfolio_text: portfolioText || targetModule.portfolio_text || '',
                          is_official: false,
                        })
                        toast.success(`Módulo "${created.name}" salvo como modelo na biblioteca!`)
                      } catch (err: any) {
                        console.error(err)
                        toast.error('Erro ao salvar módulo como modelo.')
                      } finally {
                        setSavingAsTemplate(false)
                      }
                    }}
                    className="rounded-xl text-xs font-bold h-9 border-amber-300 text-amber-800 bg-amber-50 hover:bg-amber-100 gap-1.5"
                    title="Salvar este módulo como modelo permanente para reuso"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                    <span>{savingAsTemplate ? 'Salvando Modelo...' : 'Salvar como Modelo'}</span>
                  </Button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={saving}
                    className="rounded-xl text-xs font-bold h-9"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white text-xs font-black shadow-xs gap-1.5 h-9"
                  >
                    {saving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Salvar Alterações
                  </Button>
                </div>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
