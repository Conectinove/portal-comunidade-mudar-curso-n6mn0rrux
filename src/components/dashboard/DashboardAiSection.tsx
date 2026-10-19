import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Sparkles,
  RefreshCw,
  Edit3,
  Plus,
  Trash2,
  Check,
  X,
  ExternalLink,
  ShieldCheck,
  Wand2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  DashboardAiCard,
  DashboardAiConfig,
  generateDashboardAiRecommendations,
  saveDashboardAiConfig,
} from '@/services/dashboardAiService'

interface DashboardAiSectionProps {
  isAdminMaster: boolean
  config: DashboardAiConfig
  onConfigChange: (newConfig: DashboardAiConfig) => void
  onRefreshRotate?: () => void
  isRefreshing?: boolean
}

export function DashboardAiSection({
  isAdminMaster,
  config,
  onConfigChange,
  onRefreshRotate,
  isRefreshing = false,
}: DashboardAiSectionProps) {
  // Modal de Edição Avançada Admin Master
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingConfig, setEditingConfig] = useState<DashboardAiConfig>(config)
  const [saving, setSaving] = useState(false)

  // Modal / Ação de Gerar com IA
  const [generatorModalOpen, setGeneratorModalOpen] = useState(false)
  const [focusPrompt, setFocusPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  // Edição inline rápida de título/subtítulo quando admin_master
  const [inlineEditingTitle, setInlineEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState(config.section_title)
  const [subtitleDraft, setSubtitleDraft] = useState(config.section_subtitle)

  // Abrir modal de edição com clone limpo
  const handleOpenEditModal = () => {
    setEditingConfig(JSON.parse(JSON.stringify(config)))
    setEditModalOpen(true)
  }

  // Salvar Edição Avançada
  const handleSaveModal = async () => {
    try {
      setSaving(true)
      const saved = await saveDashboardAiConfig(editingConfig)
      onConfigChange(saved)
      toast.success('Conteúdo de IA do dashboard atualizado com sucesso!')
      setEditModalOpen(false)
    } catch (err) {
      console.error(err)
      toast.error('Não foi possível salvar o conteúdo do dashboard.')
    } finally {
      setSaving(false)
    }
  }

  // Salvar título/subtítulo inline
  const handleSaveInlineHeader = async () => {
    try {
      const updated: DashboardAiConfig = {
        ...config,
        section_title: titleDraft.trim() || 'Recomendado pela IA',
        section_subtitle: subtitleDraft.trim(),
      }
      const saved = await saveDashboardAiConfig(updated)
      onConfigChange(saved)
      setInlineEditingTitle(false)
      toast.success('Título do bloco atualizado com sucesso!')
    } catch {
      toast.error('Erro ao atualizar título.')
    }
  }

  // Gerar com IA pelo backend e salvar
  const handleRunAiGeneration = async () => {
    try {
      setIsGenerating(true)
      const result = await generateDashboardAiRecommendations({
        focusPrompt: focusPrompt.trim() || config.ai_prompt_hint || '',
        count: 3,
        saveAsGlobal: isAdminMaster,
      })

      onConfigChange(result)
      toast.success(
        isAdminMaster
          ? 'Novas recomendações geradas por IA e salvas para o portal!'
          : 'Novas sugestões de IA geradas para você!',
      )
      setGeneratorModalOpen(false)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao gerar recomendações com IA.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Atualizar campo em card no modal
  const handleUpdateCard = (idx: number, patch: Partial<DashboardAiCard>) => {
    setEditingConfig((prev) => {
      const copy = [...prev.cards]
      copy[idx] = { ...copy[idx], ...patch }
      return { ...prev, cards: copy }
    })
  }

  // Adicionar novo card
  const handleAddCard = () => {
    const newCard: DashboardAiCard = {
      id: `rec-${Date.now()}`,
      title: 'Novo Módulo Recomendado',
      category: 'Geral',
      match: 92,
      description: 'Descrição concisa do conteúdo sugerido pela inteligência artificial.',
      link: '/comunidade/sala-de-aula',
    }
    setEditingConfig((prev) => ({
      ...prev,
      cards: [...prev.cards, newCard],
    }))
  }

  // Remover card
  const handleRemoveCard = (idx: number) => {
    if (editingConfig.cards.length <= 1) {
      toast.info('Mantenha ao menos 1 recomendação visível.')
      return
    }
    setEditingConfig((prev) => ({
      ...prev,
      cards: prev.cards.filter((_, i) => i !== idx),
    }))
  }

  const cardsToShow = config.cards && config.cards.length > 0 ? config.cards : []

  return (
    <div className="space-y-3 lg:col-span-8">
      {/* Cabeçalho da Seção */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
            <Sparkles className="h-4 w-4" />
          </div>

          {inlineEditingTitle && isAdminMaster ? (
            <div className="flex flex-1 items-center gap-2 max-w-xl">
              <div className="flex-1 space-y-1">
                <Input
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  placeholder="Título da seção"
                  className="h-8 text-xs font-black"
                />
                <Input
                  value={subtitleDraft}
                  onChange={(e) => setSubtitleDraft(e.target.value)}
                  placeholder="Subtítulo da seção"
                  className="h-7 text-[11px]"
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleSaveInlineHeader}
                className="h-8 rounded-xl bg-violet-600 text-white text-xs font-bold"
              >
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setTitleDraft(config.section_title)
                  setSubtitleDraft(config.section_subtitle)
                  setInlineEditingTitle(false)
                }}
                className="h-8 rounded-xl text-xs"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground truncate">
                  {config.section_title || 'Recomendado pela IA'}
                </h2>
                {isAdminMaster && (
                  <span className="rounded-full bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                    Editável Master
                  </span>
                )}
              </div>
              {config.section_subtitle && (
                <p className="text-[11px] text-muted-foreground truncate hidden sm:block">
                  {config.section_subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Ações à direita */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Botão Gerar com IA */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setGeneratorModalOpen(true)}
            className="rounded-full border-purple-300 dark:border-purple-800 bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-xs font-bold h-8 px-3 gap-1.5 shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Gerar com IA</span>
            <span className="sm:hidden">IA</span>
          </Button>

          {/* Botão Edição do Master */}
          {isAdminMaster && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenEditModal}
              className="rounded-full border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 text-xs font-bold h-8 px-3 gap-1"
              title="Editar textos e cards das recomendações"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Editar Conteúdo</span>
            </Button>
          )}

          {/* Botão Girar / Reordenar Recomendações */}
          {onRefreshRotate && (
            <button
              type="button"
              onClick={onRefreshRotate}
              className="grid h-8 w-8 place-items-center rounded-full border border-violet-100 bg-white/80 text-muted-foreground transition hover:border-violet-300 hover:text-violet-600 dark:border-violet-900/40 dark:bg-card/80"
              title="Alternar sugestões"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-violet-600' : ''}`}
              />
            </button>
          )}
        </div>
      </div>

      {/* Grid de Cards de IA */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cardsToShow.map((rec) => (
          <div
            key={rec.id}
            className="group relative flex flex-col justify-between rounded-2xl border border-violet-100/90 bg-white/90 p-4 shadow-xs transition hover:border-violet-300 hover:shadow-md dark:border-violet-900/40 dark:bg-card/90"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  {rec.match}% afinidade
                </span>
                <span className="text-[10px] font-bold text-muted-foreground truncate max-w-[120px]">
                  {rec.category}
                </span>
              </div>

              <strong className="mt-2 block text-xs font-black text-foreground group-hover:text-violet-600 transition">
                {rec.title}
              </strong>
              <p className="mt-1 text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                {rec.description}
              </p>
            </div>

            <div className="pt-3 mt-2 border-t border-violet-100/70 dark:border-violet-900/30 flex items-center justify-between">
              <Link
                to={rec.link || '/comunidade/sala-de-aula'}
                className="inline-flex items-center gap-1 text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 group-hover:translate-x-0.5 transition"
              >
                <span>Acessar Trilha</span>
                <ArrowRight className="h-3 w-3" />
              </Link>

              {isAdminMaster && (
                <button
                  type="button"
                  onClick={handleOpenEditModal}
                  className="text-[10px] text-muted-foreground hover:text-violet-600 opacity-60 hover:opacity-100 transition"
                  title="Editar este card"
                >
                  <Edit3 className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* MODAL 1: GERAR COM IA */}
      <Dialog open={generatorModalOpen} onOpenChange={setGeneratorModalOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl p-6 border-purple-100 dark:border-purple-950/60 shadow-2xl">
          <DialogHeader className="text-left space-y-1 pb-2">
            <DialogTitle className="flex items-center gap-2 text-lg font-black text-slate-900 dark:text-slate-50">
              <Sparkles className="w-5 h-5 text-purple-600" />
              <span>Gerar Recomendações com IA</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              A inteligência artificial analisa as trilhas do portal e cria 3 sugestões
              personalizadas com porcentagem de afinidade.
              {isAdminMaster && ' O resultado será salvo globalmente na Central do Aluno.'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-foreground">
                Foco ou Tema Desejado (opcional)
              </label>
              <Input
                value={focusPrompt}
                onChange={(e) => setFocusPrompt(e.target.value)}
                placeholder="Ex.: Redação para Concursos, Excel Avançado, Transição em TI..."
                className="h-10 text-xs rounded-xl"
              />
              <p className="text-[10px] text-muted-foreground">
                Deixe em branco para uma curadoria geral balanceada com base nos pilares da
                comunidade.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setGeneratorModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={isGenerating}
              onClick={handleRunAiGeneration}
              className="rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black shadow-md gap-1.5"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Gerando com IA...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>Gerar e Aplicar</span>
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: EDIÇÃO COMPLETA ADMIN MASTER */}
      {isAdminMaster && (
        <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
          <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-6 border-violet-200 dark:border-violet-900 shadow-2xl">
            <DialogHeader className="text-left space-y-1 pb-3 border-b border-violet-100 dark:border-violet-900/60">
              <DialogTitle className="flex items-center gap-2 text-lg font-black text-foreground">
                <ShieldCheck className="w-5 h-5 text-violet-600" />
                <span>Edição Master: Bloco de Recomendações IA</span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Personalize os títulos, porcentagens e links que aparecem para todos os alunos no
                /comunidade/dashboard.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              {/* Cabeçalho da Seção */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Título da Seção</label>
                  <Input
                    value={editingConfig.section_title}
                    onChange={(e) =>
                      setEditingConfig((prev) => ({ ...prev, section_title: e.target.value }))
                    }
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Subtítulo</label>
                  <Input
                    value={editingConfig.section_subtitle}
                    onChange={(e) =>
                      setEditingConfig((prev) => ({ ...prev, section_subtitle: e.target.value }))
                    }
                    className="h-9 text-xs rounded-xl"
                  />
                </div>
              </div>

              {/* Lista de Cards */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Cards Recomendados ({editingConfig.cards.length})
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddCard}
                    className="h-7 text-xs rounded-lg gap-1 border-violet-200 text-violet-700 hover:bg-violet-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar Card
                  </Button>
                </div>

                <div className="space-y-3">
                  {editingConfig.cards.map((c, idx) => (
                    <div
                      key={c.id || idx}
                      className="rounded-2xl border border-violet-100 dark:border-violet-900/60 p-3.5 bg-background/50 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-violet-600">Card #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveCard(idx)}
                          className="text-muted-foreground hover:text-rose-600 p-1"
                          title="Remover card"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Título
                          </label>
                          <Input
                            value={c.title}
                            onChange={(e) => handleUpdateCard(idx, { title: e.target.value })}
                            className="h-8 text-xs rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Afinidade (%)
                          </label>
                          <Input
                            type="number"
                            min={50}
                            max={100}
                            value={c.match}
                            onChange={(e) =>
                              handleUpdateCard(idx, { match: Number(e.target.value) || 90 })
                            }
                            className="h-8 text-xs rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Categoria
                          </label>
                          <Input
                            value={c.category}
                            onChange={(e) => handleUpdateCard(idx, { category: e.target.value })}
                            className="h-8 text-xs rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Link interno
                          </label>
                          <Input
                            value={c.link}
                            onChange={(e) => handleUpdateCard(idx, { link: e.target.value })}
                            className="h-8 text-xs rounded-lg font-mono text-[11px]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Descrição / Justificativa
                        </label>
                        <Textarea
                          rows={2}
                          value={c.description}
                          onChange={(e) => handleUpdateCard(idx, { description: e.target.value })}
                          className="text-xs rounded-lg resize-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-violet-100 dark:border-violet-900/60">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditModalOpen(false)}
                className="rounded-xl text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                disabled={saving}
                onClick={handleSaveModal}
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-md gap-1.5"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Salvar Alterações</span>
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
