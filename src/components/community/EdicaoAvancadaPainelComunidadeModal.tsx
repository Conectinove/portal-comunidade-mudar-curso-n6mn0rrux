import { useState, useEffect } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  CircleCheck,
  Compass,
  Flame,
  Gift,
  GripVertical,
  HeartHandshake,
  LayoutGrid,
  Medal,
  PartyPopper,
  Pencil,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UsersRound,
} from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  CommunityPanelBlockConfig,
  CommunityPanelColumn,
  CommunityPanelConfig,
  DEFAULT_COMMUNITY_PANEL_CONFIG,
} from '@/services/communityPanelService'
import { cn } from '@/lib/utils'

const ICON_MAP: Record<string, any> = {
  Trophy,
  Award,
  Flame,
  Target,
  Sparkles,
  CircleCheck,
  Bot,
  UsersRound,
  BookOpen,
  Compass,
  BarChart3,
  TrendingUp,
  Gift,
  CalendarDays,
  PartyPopper,
  HeartHandshake,
  Medal,
}

const COLUMN_LABELS: Record<CommunityPanelColumn, { label: string; desc: string }> = {
  left: {
    label: 'Rail Esquerdo (Gamificação)',
    desc: 'Ranking, Nível, Ofensiva e Missões',
  },
  center: {
    label: 'Coluna Central',
    desc: 'Feed, Onboarding, IA, Membros, Aula, Explorar e Estatísticas',
  },
  right: {
    label: 'Rail Direito (Rotina & Apoio)',
    desc: 'Mais Baixados, Recompensas, Próximas Datas, Dica e Humor',
  },
}

interface EdicaoAvancadaPainelComunidadeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: CommunityPanelConfig
  onSave: (newConfig: CommunityPanelConfig) => Promise<boolean>
}

export function EdicaoAvancadaPainelComunidadeModal({
  open,
  onOpenChange,
  config,
  onSave,
}: EdicaoAvancadaPainelComunidadeModalProps) {
  const [modalTitle, setModalTitle] = useState('')
  const [modalSubtitle, setModalSubtitle] = useState('')
  const [quickTipText, setQuickTipText] = useState('')
  const [quickTipTag, setQuickTipTag] = useState('')
  const [blocks, setBlocks] = useState<CommunityPanelBlockConfig[]>([])
  const [selectedColumn, setSelectedColumn] = useState<CommunityPanelColumn | 'all'>('all')
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setModalTitle(config.title || DEFAULT_COMMUNITY_PANEL_CONFIG.title)
      setModalSubtitle(config.subtitle || DEFAULT_COMMUNITY_PANEL_CONFIG.subtitle)
      setQuickTipText(config.quickTipText || DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipText || '')
      setQuickTipTag(config.quickTipTag || DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipTag || '')
      setBlocks(JSON.parse(JSON.stringify(config.blocks || DEFAULT_COMMUNITY_PANEL_CONFIG.blocks)))
      setEditingBlockId(null)
      setEditingTitle('')
    }
  }, [open, config])

  const handleToggleVisibility = (id: string) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b)))
  }

  const handleStartRename = (block: CommunityPanelBlockConfig) => {
    setEditingBlockId(block.id)
    setEditingTitle(block.title)
  }

  const handleConfirmRename = (id: string) => {
    if (editingTitle.trim()) {
      setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, title: editingTitle.trim() } : b)))
    }
    setEditingBlockId(null)
    setEditingTitle('')
  }

  const handleMoveBlock = (
    blockId: string,
    direction: 'up' | 'down',
    column: CommunityPanelColumn,
  ) => {
    // Filtramos os blocos daquela coluna específica para respeitar a ordem dentro dela
    const colBlocks = blocks.filter((b) => b.column === column).sort((a, b) => a.order - b.order)
    const currentIdx = colBlocks.findIndex((b) => b.id === blockId)
    if (currentIdx === -1) return

    const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1
    if (targetIdx < 0 || targetIdx >= colBlocks.length) return

    const targetBlock = colBlocks[targetIdx]

    // Invertemos a ordem no array principal
    setBlocks((prev) => {
      return prev.map((b) => {
        if (b.id === blockId) {
          return { ...b, order: targetBlock.order }
        }
        if (b.id === targetBlock.id) {
          return { ...b, order: colBlocks[currentIdx].order }
        }
        return b
      })
    })
  }

  const handleRestoreDefault = () => {
    setModalTitle(DEFAULT_COMMUNITY_PANEL_CONFIG.title)
    setModalSubtitle(DEFAULT_COMMUNITY_PANEL_CONFIG.subtitle)
    setQuickTipText(DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipText || '')
    setQuickTipTag(DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipTag || '')
    setBlocks(JSON.parse(JSON.stringify(DEFAULT_COMMUNITY_PANEL_CONFIG.blocks)))
    setEditingBlockId(null)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const updatedConfig: CommunityPanelConfig = {
        title: modalTitle.trim() || DEFAULT_COMMUNITY_PANEL_CONFIG.title,
        subtitle: modalSubtitle.trim() || DEFAULT_COMMUNITY_PANEL_CONFIG.subtitle,
        quickTipText: quickTipText.trim() || DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipText,
        quickTipTag: quickTipTag.trim() || DEFAULT_COMMUNITY_PANEL_CONFIG.quickTipTag,
        blocks,
      }
      const success = await onSave(updatedConfig)
      if (success) {
        onOpenChange(false)
      }
    } finally {
      setSaving(false)
    }
  }

  const filteredBlocks = blocks.filter((b) => {
    if (selectedColumn === 'all') return true
    return b.column === selectedColumn
  })

  // Agrupamento por coluna para exibição clara
  const columnsToRender: CommunityPanelColumn[] =
    selectedColumn === 'all' ? ['left', 'center', 'right'] : [selectedColumn]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto rounded-[24px] p-6 space-y-4">
        <DialogHeader className="space-y-1">
          <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
            <Sliders className="h-5 w-5" />
            <DialogTitle className="text-xl font-black">
              Edição Avançada do Painel da Comunidade
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Personalize títulos, reordene os blocos de cada coluna e ative/desative a visibilidade
            de qualquer seção da página /comunidade. As alterações persistem no banco de dados.
          </DialogDescription>
        </DialogHeader>

        {/* Título e Subtítulo Gerais do Painel */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Título Principal do Painel</Label>
            <Input
              value={modalTitle}
              onChange={(e) => setModalTitle(e.target.value)}
              placeholder="Ex: Comunidade MudarCurso"
              className="h-10 rounded-xl text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">Subtítulo / Descrição</Label>
            <Input
              value={modalSubtitle}
              onChange={(e) => setModalSubtitle(e.target.value)}
              placeholder="Ex: Dashboard geral de aprendizado e gamificação"
              className="h-10 rounded-xl text-xs"
            />
          </div>
        </div>

        {/* Edição da Dica Rápida do Rail Direito */}
        <div className="rounded-2xl border border-violet-100 bg-violet-50/50 dark:border-violet-900/40 dark:bg-violet-950/20 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-violet-950 dark:text-violet-200 flex items-center gap-1.5">
              <PartyPopper className="h-4 w-4 text-pink-500" />
              Conteúdo da "Dica Rápida"
            </span>
            <span className="text-[10px] text-muted-foreground">Exibida no Rail Direito</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="sm:col-span-1 space-y-1">
              <Label className="text-[11px] font-bold">Tag / Selo</Label>
              <Input
                value={quickTipTag}
                onChange={(e) => setQuickTipTag(e.target.value)}
                placeholder="Ex: ★ Planner 360"
                className="h-9 rounded-xl text-xs"
              />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <Label className="text-[11px] font-bold">Texto da Dica</Label>
              <Input
                value={quickTipText}
                onChange={(e) => setQuickTipText(e.target.value)}
                placeholder="Ex: Mostre bastidores: autenticidade gera confiança..."
                className="h-9 rounded-xl text-xs"
              />
            </div>
          </div>
        </div>

        {/* Filtro por Colunas */}
        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <h4 className="text-sm font-black text-foreground">Gerenciar Blocos por Coluna</h4>
          </div>

          <Tabs
            value={selectedColumn}
            onValueChange={(val) => setSelectedColumn(val as CommunityPanelColumn | 'all')}
          >
            <TabsList className="h-9 p-1 rounded-xl bg-muted/60">
              <TabsTrigger value="all" className="text-xs rounded-lg px-2.5 h-7 font-bold">
                Todas ({blocks.length})
              </TabsTrigger>
              <TabsTrigger value="left" className="text-xs rounded-lg px-2.5 h-7 font-bold">
                Esquerda ({blocks.filter((b) => b.column === 'left').length})
              </TabsTrigger>
              <TabsTrigger value="center" className="text-xs rounded-lg px-2.5 h-7 font-bold">
                Centro ({blocks.filter((b) => b.column === 'center').length})
              </TabsTrigger>
              <TabsTrigger value="right" className="text-xs rounded-lg px-2.5 h-7 font-bold">
                Direita ({blocks.filter((b) => b.column === 'right').length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Lista de Blocos organizados */}
        <div className="space-y-5 max-h-[420px] overflow-y-auto pr-1">
          {columnsToRender.map((colKey) => {
            const colBlocks = filteredBlocks
              .filter((b) => b.column === colKey)
              .sort((a, b) => a.order - b.order)
            if (colBlocks.length === 0) return null

            const colMeta = COLUMN_LABELS[colKey]

            return (
              <div key={colKey} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className="text-[11px] font-black uppercase tracking-wider bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 border-violet-200 dark:border-violet-900"
                    >
                      {colMeta.label}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground hidden sm:inline">
                      {colMeta.desc}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    {colBlocks.filter((b) => b.visible).length}/{colBlocks.length} ativos
                  </span>
                </div>

                <div className="space-y-2">
                  {colBlocks.map((block, idx) => {
                    const BlockIcon = ICON_MAP[block.icon] || Sparkles
                    const isEditing = editingBlockId === block.id

                    return (
                      <div
                        key={block.id}
                        className={cn(
                          'flex items-center justify-between gap-2.5 rounded-[16px] border bg-card p-3 shadow-xs transition-all duration-200',
                          block.visible
                            ? 'border-border hover:border-violet-300 dark:hover:border-violet-800'
                            : 'border-dashed border-border/70 bg-muted/20 opacity-70',
                        )}
                      >
                        {/* Grip + Ícone + Título + Status */}
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <div className="text-muted-foreground/50 p-1 shrink-0">
                            <GripVertical className="h-4 w-4" />
                          </div>

                          <div
                            className={cn(
                              'h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                              block.visible
                                ? 'bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400'
                                : 'bg-muted text-muted-foreground',
                            )}
                          >
                            <BlockIcon className="h-4 w-4" />
                          </div>

                          {isEditing ? (
                            <div className="flex items-center gap-1.5 flex-1 max-w-sm">
                              <Input
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                className="h-8 text-xs font-bold"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleConfirmRename(block.id)
                                  if (e.key === 'Escape') setEditingBlockId(null)
                                }}
                              />
                              <Button
                                size="sm"
                                onClick={() => handleConfirmRename(block.id)}
                                className="h-8 px-2.5 rounded-lg text-xs font-bold"
                              >
                                OK
                              </Button>
                            </div>
                          ) : (
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-black text-foreground truncate">
                                  {block.title}
                                </span>
                                <span className="rounded-md bg-muted px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground shrink-0">
                                  #{block.order}
                                </span>
                              </div>
                              {block.description && (
                                <p className="text-[11px] text-muted-foreground truncate">
                                  {block.description}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Setas Reordenar + Switch Visibilidade + Botão Renomear */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={idx === 0}
                            onClick={() => handleMoveBlock(block.id, 'up', colKey)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                            title="Mover para cima"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={idx === colBlocks.length - 1}
                            onClick={() => handleMoveBlock(block.id, 'down', colKey)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                            title="Mover para baixo"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStartRename(block)}
                            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                            title="Renomear bloco"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>

                          <div className="pl-1 pr-1 flex items-center gap-1.5">
                            <Switch
                              checked={block.visible}
                              onCheckedChange={() => handleToggleVisibility(block.id)}
                            />
                            <span className="text-[10px] font-bold text-muted-foreground w-7">
                              {block.visible ? 'Visível' : 'Oculto'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>

        {/* Rodapé com "Restaurar Padrão" e "Salvar" */}
        <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRestoreDefault}
            className="rounded-xl text-xs font-bold gap-1 min-h-[44px]"
          >
            <RotateCcw className="h-3.5 w-3.5 mr-1" />
            Restaurar Padrão
          </Button>

          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-xl gradient-button text-white font-black text-xs gap-1.5 h-10 px-5 shadow-sm min-h-[44px]"
          >
            {saving ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Salvar Configurações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
