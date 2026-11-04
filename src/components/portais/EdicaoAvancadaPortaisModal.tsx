import React, { useState, useEffect } from 'react'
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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/hooks/use-toast'
import {
  Sparkles,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  Globe,
  Sliders,
  Check,
  RotateCcw,
  Wand2,
  Eye,
  Layout,
  Layers,
  Save,
  AlertCircle,
} from 'lucide-react'
import {
  type PortaisHubConfig,
  type PortalEmbedCard,
  DEFAULT_PORTAIS_HUB_CONFIG,
  sanitizeEmbedUrl,
  savePortaisHubConfig,
} from '@/services/portaisHubService'
import { IaMasterAssistantModal } from '@/components/common/IaMasterAssistantModal'

interface EdicaoAvancadaPortaisModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: PortaisHubConfig
  onSaveConfig: (updated: PortaisHubConfig) => Promise<void>
  onPreviewEmbed?: (card: PortalEmbedCard) => void
}

export const EdicaoAvancadaPortaisModal: React.FC<EdicaoAvancadaPortaisModalProps> = ({
  open,
  onOpenChange,
  config,
  onSaveConfig,
  onPreviewEmbed,
}) => {
  const [activeTab, setActiveTab] = useState<'embeds' | 'hero' | 'secoes'>('embeds')
  const [draftConfig, setDraftConfig] = useState<PortaisHubConfig>(config)
  const [isSaving, setIsSaving] = useState(false)

  // Estado para Criar / Editar Card de Embed
  const [editingCard, setEditingCard] = useState<PortalEmbedCard | null>(null)
  const [isCardModalOpen, setIsCardModalOpen] = useState(false)

  // Estado para IA Master Assistente
  const [iaTarget, setIaTarget] = useState<'hero' | 'card' | 'secoes'>('hero')
  const [isIaModalOpen, setIsIaModalOpen] = useState(false)

  useEffect(() => {
    if (open) {
      setDraftConfig(config)
    }
  }, [open, config])

  const handleOpenAddCard = () => {
    setEditingCard({
      id: `embed-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: '',
      description: '',
      category: 'externo',
      url: 'https://',
      iconName: 'Globe',
      badge: 'Embed',
      tag: 'Página Externa',
      accentColor: '#8b5cf6',
      active: true,
      order: (draftConfig.embedCards?.length || 0) + 1,
    })
    setIsCardModalOpen(true)
  }

  const handleOpenEditCard = (card: PortalEmbedCard) => {
    setEditingCard({ ...card })
    setIsCardModalOpen(true)
  }

  const handleSaveCard = () => {
    if (!editingCard) return

    if (!editingCard.title.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Informe o título do portal ou página a ser incorporada.',
        variant: 'destructive',
      })
      return
    }

    const sanitized = sanitizeEmbedUrl(editingCard.url)
    if (!sanitized.valid) {
      toast({
        title: 'URL Inválida',
        description: sanitized.error || 'A URL informada não é válida.',
        variant: 'destructive',
      })
      return
    }

    const updatedCard: PortalEmbedCard = {
      ...editingCard,
      url: sanitized.url,
      updated_at: new Date().toISOString(),
    }

    const exists = draftConfig.embedCards.some((c) => c.id === updatedCard.id)
    const newCards = exists
      ? draftConfig.embedCards.map((c) => (c.id === updatedCard.id ? updatedCard : c))
      : [...draftConfig.embedCards, updatedCard]

    setDraftConfig((prev) => ({
      ...prev,
      embedCards: newCards,
    }))

    setIsCardModalOpen(false)
    setEditingCard(null)
    toast({
      title: exists ? 'Card atualizado!' : 'Card adicionado!',
      description:
        'As alterações foram adicionadas ao rascunho. Clique em Salvar Alterações para gravar.',
    })
  }

  const handleDeleteCard = (cardId: string) => {
    setDraftConfig((prev) => ({
      ...prev,
      embedCards: prev.embedCards.filter((c) => c.id !== cardId),
    }))
    toast({
      title: 'Card removido',
      description: 'O card foi removido do rascunho.',
    })
  }

  const handleToggleCardActive = (cardId: string, active: boolean) => {
    setDraftConfig((prev) => ({
      ...prev,
      embedCards: prev.embedCards.map((c) => (c.id === cardId ? { ...c, active } : c)),
    }))
  }

  const handleSaveAll = async () => {
    setIsSaving(true)
    try {
      await onSaveConfig(draftConfig)
      toast({
        title: 'Hub de Portais salvo com sucesso!',
        description:
          'Todas as personalizações e cards incorporados foram persistidos no PocketBase.',
      })
      onOpenChange(false)
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao salvar configurações do hub de portais.',
        variant: 'destructive',
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetDefaults = () => {
    setDraftConfig(DEFAULT_PORTAIS_HUB_CONFIG)
    toast({
      title: 'Padrões restaurados no rascunho',
      description: 'Clique em Salvar para aplicar.',
    })
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[92vh] flex flex-col p-0 overflow-hidden bg-white dark:bg-zinc-950 border-violet-200 dark:border-zinc-800">
          <DialogHeader className="p-5 sm:p-6 pb-3 border-b border-zinc-100 dark:border-zinc-800 bg-gradient-to-r from-violet-50/80 via-purple-50/50 to-pink-50/40 dark:from-zinc-900 dark:to-zinc-900/60 shrink-0">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-base sm:text-lg font-black text-zinc-900 dark:text-white flex items-center gap-2">
                    Edição Avançada do Hub de Portais
                    <Badge className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[10px] font-black uppercase tracking-wider">
                      Admin Master
                    </Badge>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Incorpore páginas externas via iframe (embed), personalize títulos, seções e
                    utilize a IA Master para criar copys de alta conversão.
                  </DialogDescription>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setIaTarget('hero')
                  setIsIaModalOpen(true)
                }}
                className="bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:opacity-95 text-white font-bold text-xs h-8 px-3 rounded-xl shadow-md gap-1.5 shrink-0"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">IA Master Hub</span>
              </Button>
            </div>

            <Tabs
              value={activeTab}
              onValueChange={(val: any) => setActiveTab(val)}
              className="mt-4"
            >
              <TabsList className="bg-white/80 dark:bg-zinc-800/80 border border-violet-100 dark:border-zinc-700/60 p-1 rounded-xl h-10 w-full sm:w-auto grid grid-cols-3">
                <TabsTrigger
                  value="embeds"
                  className="text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white rounded-lg gap-1.5"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Páginas Incorporadas ({draftConfig.embedCards.length})</span>
                </TabsTrigger>
                <TabsTrigger
                  value="hero"
                  className="text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white rounded-lg gap-1.5"
                >
                  <Layout className="w-3.5 h-3.5" />
                  <span>Hero & Destaque</span>
                </TabsTrigger>
                <TabsTrigger
                  value="secoes"
                  className="text-xs font-bold data-[state=active]:bg-violet-600 data-[state=active]:text-white rounded-lg gap-1.5"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Textos das Seções</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </DialogHeader>

          {/* Conteúdo das Abas com scroll */}
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
            {/* ABA 1: PÁGINAS INCORPORADAS (EMBED) */}
            {activeTab === 'embeds' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-violet-50 via-purple-50/50 to-pink-50/30 dark:from-violet-950/20 dark:to-purple-950/10 border border-violet-100 dark:border-violet-900/30">
                  <div>
                    <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-violet-600" />
                      Páginas e Sistemas Externos (Embed)
                    </h4>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      Adicione links externos para serem exibidos dentro de um iframe integrado com
                      modal em tela cheia e fallback seguro.
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={handleOpenAddCard}
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-9 px-4 rounded-xl gap-1.5 shrink-0 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Incorporar Nova Página
                  </Button>
                </div>

                {draftConfig.embedCards.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 space-y-3">
                    <Globe className="w-8 h-8 mx-auto text-zinc-400" />
                    <div>
                      <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                        Nenhuma página incorporada adicionada
                      </p>
                      <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                        Clique no botão acima para adicionar um card de portal com URL de iframe.
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleOpenAddCard}
                      className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar Primeiro Embed
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {draftConfig.embedCards.map((card) => (
                      <div
                        key={card.id}
                        className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 hover:border-violet-300 dark:hover:border-violet-700 transition flex flex-col justify-between space-y-3 shadow-xs"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <div
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-xs shrink-0"
                                style={{ backgroundColor: card.accentColor || '#8b5cf6' }}
                              >
                                <Globe className="w-3.5 h-3.5" />
                              </div>
                              <div className="min-w-0">
                                <h5 className="text-xs font-black text-zinc-900 dark:text-zinc-100 truncate">
                                  {card.title}
                                </h5>
                                <span className="text-[10px] text-zinc-400 font-mono truncate block max-w-[220px]">
                                  {card.url}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {card.badge && (
                                <Badge className="bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 text-[10px]">
                                  {card.badge}
                                </Badge>
                              )}
                              <Switch
                                checked={card.active !== false}
                                onCheckedChange={(val) => handleToggleCardActive(card.id, val)}
                                title={card.active !== false ? 'Card ativo no hub' : 'Card oculto'}
                              />
                            </div>
                          </div>

                          <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                            {card.description || 'Sem descrição informada.'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                          <span className="text-[11px] text-zinc-400 capitalize">
                            Categoria:{' '}
                            <strong className="text-zinc-600 dark:text-zinc-300">
                              {card.category || 'externo'}
                            </strong>
                          </span>
                          <div className="flex items-center gap-1.5">
                            {onPreviewEmbed && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onPreviewEmbed(card)}
                                className="h-7 px-2 text-[11px] text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                                title="Testar embed em modal"
                              >
                                <Eye className="w-3 h-3 mr-1" /> Testar
                              </Button>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEditCard(card)}
                              className="h-7 px-2 text-[11px] font-bold text-violet-700 border-violet-200 hover:bg-violet-50 dark:text-violet-300 dark:border-violet-800"
                            >
                              <Edit2 className="w-3 h-3 mr-1" /> Editar
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteCard(card.id)}
                              className="h-7 px-2 text-[11px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              title="Excluir card"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ABA 2: HERO & DESTAQUE */}
            {activeTab === 'hero' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                    Cabeçalho Principal do Hub (/portais)
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIaTarget('hero')
                      setIsIaModalOpen(true)
                    }}
                    className="h-7 text-xs text-violet-700 border-violet-300 hover:bg-violet-50 font-bold gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-violet-600" />
                    Gerar com IA Master
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Badge de Destaque Superior:
                    </Label>
                    <Input
                      value={draftConfig.hero.badge}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, badge: e.target.value },
                        }))
                      }
                      placeholder="Ex: Hub Oficial de Acesso Rápido"
                      className="text-xs h-9 rounded-xl bg-white dark:bg-zinc-900"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Título Principal (H1):
                    </Label>
                    <Input
                      value={draftConfig.hero.title}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, title: e.target.value },
                        }))
                      }
                      placeholder="Ex: Portais & Ecossistema Mudar Curso"
                      className="text-xs h-9 font-bold rounded-xl bg-white dark:bg-zinc-900"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Subtítulo / Descrição da Área:
                    </Label>
                    <Textarea
                      value={draftConfig.hero.subtitle}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, subtitle: e.target.value },
                        }))
                      }
                      rows={3}
                      placeholder="Descrição clara e convidativa para o ecossistema..."
                      className="text-xs rounded-xl bg-white dark:bg-zinc-900"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                      Texto do Campo de Busca:
                    </Label>
                    <Input
                      value={draftConfig.hero.searchPlaceholder}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          hero: { ...prev.hero, searchPlaceholder: e.target.value },
                        }))
                      }
                      placeholder="Ex: Buscar portal por nome ou objetivo..."
                      className="text-xs h-9 rounded-xl bg-white dark:bg-zinc-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ABA 3: TEXTOS DAS SEÇÕES */}
            {activeTab === 'secoes' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-zinc-900 dark:text-zinc-100">
                    Organização das Seções da Grade
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIaTarget('secoes')
                      setIsIaModalOpen(true)
                    }}
                    className="h-7 text-xs text-violet-700 border-violet-300 hover:bg-violet-50 font-bold gap-1"
                  >
                    <Sparkles className="w-3 h-3 text-violet-600" />
                    Aprimorar com IA
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Seção Vendas */}
                  <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-2.5">
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                      Seção 1: Portais de Vendas
                    </span>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                        Título:
                      </Label>
                      <Input
                        value={draftConfig.sections.vendasTitle}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            sections: { ...prev.sections, vendasTitle: e.target.value },
                          }))
                        }
                        className="text-xs h-8 bg-white dark:bg-zinc-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                        Subtítulo:
                      </Label>
                      <Input
                        value={draftConfig.sections.vendasSubtitle}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            sections: { ...prev.sections, vendasSubtitle: e.target.value },
                          }))
                        }
                        className="text-xs h-8 bg-white dark:bg-zinc-900"
                      />
                    </div>
                  </div>

                  {/* Seção Catálogo */}
                  <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-2.5">
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                      Seção 2: Catálogo & Comunidade
                    </span>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                        Título:
                      </Label>
                      <Input
                        value={draftConfig.sections.catalogoTitle}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            sections: { ...prev.sections, catalogoTitle: e.target.value },
                          }))
                        }
                        className="text-xs h-8 bg-white dark:bg-zinc-900"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                        Subtítulo:
                      </Label>
                      <Input
                        value={draftConfig.sections.catalogoSubtitle}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            sections: { ...prev.sections, catalogoSubtitle: e.target.value },
                          }))
                        }
                        className="text-xs h-8 bg-white dark:bg-zinc-900"
                      />
                    </div>
                  </div>

                  {/* Seção Embeds */}
                  <div className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/40 space-y-2.5 sm:col-span-2">
                    <span className="text-xs font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wider">
                      Seção 3: Páginas Incorporadas (Embeds)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                          Título:
                        </Label>
                        <Input
                          value={draftConfig.sections.embedsTitle}
                          onChange={(e) =>
                            setDraftConfig((prev) => ({
                              ...prev,
                              sections: { ...prev.sections, embedsTitle: e.target.value },
                            }))
                          }
                          className="text-xs h-8 bg-white dark:bg-zinc-900"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
                          Subtítulo:
                        </Label>
                        <Input
                          value={draftConfig.sections.embedsSubtitle}
                          onChange={(e) =>
                            setDraftConfig((prev) => ({
                              ...prev,
                              sections: { ...prev.sections, embedsSubtitle: e.target.value },
                            }))
                          }
                          className="text-xs h-8 bg-white dark:bg-zinc-900"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="p-4 px-6 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 flex items-center justify-between shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleResetDefaults}
              className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
              Restaurar Padrões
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
                onClick={handleSaveAll}
                disabled={isSaving}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-4 rounded-xl shadow-md gap-1.5"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Salvando...' : 'Salvar Alterações'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL SECUNDÁRIO: CRIAR OU EDITAR CARD DE EMBED */}
      <Dialog open={isCardModalOpen} onOpenChange={setIsCardModalOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
          <DialogHeader className="p-5 pb-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/80">
            <DialogTitle className="text-base font-black text-zinc-900 dark:text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-violet-600" />
              {editingCard && draftConfig.embedCards.some((c) => c.id === editingCard.id)
                ? 'Editar Página Incorporada'
                : 'Incorporar Nova Página'}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-500">
              Informe o endereço externo para gerar um card interativo no hub com navegação por
              iframe.
            </DialogDescription>
          </DialogHeader>

          {editingCard && (
            <div className="p-5 space-y-3.5 max-h-[75vh] overflow-y-auto">
              <div className="space-y-1">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Título do Portal / Página:*
                </Label>
                <Input
                  value={editingCard.title}
                  onChange={(e) => setEditingCard({ ...editingCard, title: e.target.value })}
                  placeholder="Ex: Hub de Ferramentas / Portal Parceiro"
                  className="text-xs h-9"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  URL da Página (http:// ou https://):*
                </Label>
                <Input
                  value={editingCard.url}
                  onChange={(e) => setEditingCard({ ...editingCard, url: e.target.value })}
                  placeholder="https://exemplo.com.br"
                  className="text-xs h-9 font-mono"
                />
                <p className="text-[10px] text-zinc-500">Deve começar com http:// ou https://.</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Descrição Curta:
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setIaTarget('card')
                      setIsIaModalOpen(true)
                    }}
                    className="text-[10px] text-violet-600 hover:underline flex items-center gap-1 font-bold"
                  >
                    <Wand2 className="w-2.5 h-2.5" /> Gerar com IA
                  </button>
                </div>
                <Textarea
                  value={editingCard.description}
                  onChange={(e) => setEditingCard({ ...editingCard, description: e.target.value })}
                  placeholder="Explique o que o usuário encontrará nesta página..."
                  rows={2}
                  className="text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Badge de Destaque:
                  </Label>
                  <Input
                    value={editingCard.badge || ''}
                    onChange={(e) => setEditingCard({ ...editingCard, badge: e.target.value })}
                    placeholder="Ex: Embed / Parceiro"
                    className="text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    Tag / Categoria:
                  </Label>
                  <Input
                    value={editingCard.tag || ''}
                    onChange={(e) => setEditingCard({ ...editingCard, tag: e.target.value })}
                    placeholder="Ex: App Web / Externo"
                    className="text-xs h-8"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  Cor de Destaque (Hex):
                </Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={editingCard.accentColor || '#8b5cf6'}
                    onChange={(e) =>
                      setEditingCard({ ...editingCard, accentColor: e.target.value })
                    }
                    className="w-8 h-8 rounded-lg cursor-pointer border border-zinc-200"
                  />
                  <Input
                    value={editingCard.accentColor || '#8b5cf6'}
                    onChange={(e) =>
                      setEditingCard({ ...editingCard, accentColor: e.target.value })
                    }
                    className="text-xs h-8 font-mono flex-1"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-200 space-y-1">
                <div className="flex items-center gap-1.5 font-bold">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Compatibilidade de Incorporação:</span>
                </div>
                <p>
                  A maioria dos portais e ferramentas modernas aceita exibição em iframe. Se o site
                  externo configurar cabeçalho de bloqueio estrito (X-Frame-Options: DENY), o modal
                  exibirá automaticamente um botão para abrir em nova aba.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="p-4 px-5 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/80 flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsCardModalOpen(false)}
              className="text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSaveCard}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 px-4 rounded-xl gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Concluir Card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* IA MASTER ASSISTANT MODAL (REAPROVEITADO DO PROJETO) */}
      <IaMasterAssistantModal
        open={isIaModalOpen}
        onOpenChange={setIsIaModalOpen}
        title={
          iaTarget === 'hero'
            ? 'IA Master · Refinar Hero do Hub de Portais'
            : iaTarget === 'card'
              ? 'IA Master · Gerar Copy para Card de Portal'
              : 'IA Master · Refinar Nomes e Subtítulos das Seções'
        }
        description="Gere títulos persuasivos, slogans e descrições claras para enriquecer o hub de portais. Edite o resultado antes de aplicar."
        contextType="landing_copy"
        initialContext={
          iaTarget === 'hero'
            ? 'Hub de Portais Mudar Curso'
            : editingCard?.title || 'Novo Portal Incorporado'
        }
        currentContent={
          iaTarget === 'hero'
            ? `${draftConfig.hero.title}\n\n${draftConfig.hero.subtitle}`
            : editingCard?.description || ''
        }
        quickPrompts={
          iaTarget === 'hero'
            ? [
                'Gerar chamada persuasiva para ecossistema integrado de portais e vendas',
                'Destacar facilidade de navegação, catálogo e páginas externas em um clique',
                'Tom executivo e moderno para alunos e afiliados da comunidade',
              ]
            : [
                'Criar descrição atrativa de 2 frases destacando os benefícios do portal',
                'Explicar objetivo prático do ambiente externo incorporado',
                'Chamada curta convidando para explorar o recurso',
              ]
        }
        onApply={(refinedContent) => {
          if (iaTarget === 'hero') {
            const lines = refinedContent.split('\n').filter((l) => l.trim().length > 0)
            const newTitle = lines[0] ? lines[0].replace(/^#+\s*/, '') : draftConfig.hero.title
            const newSub = lines.slice(1).join(' ') || draftConfig.hero.subtitle
            setDraftConfig((prev) => ({
              ...prev,
              hero: {
                ...prev.hero,
                title: newTitle.substring(0, 90),
                subtitle: newSub.substring(0, 240),
              },
            }))
            toast({
              title: 'Hero atualizado!',
              description: 'O texto refinado pela IA foi inserido no rascunho.',
            })
          } else if (iaTarget === 'card' && editingCard) {
            setEditingCard({
              ...editingCard,
              description: refinedContent.substring(0, 200),
            })
            toast({
              title: 'Descrição gerada!',
              description: 'O texto do card foi preenchido com a versão refinada.',
            })
          } else if (iaTarget === 'secoes') {
            const lines = refinedContent.split('\n').filter((l) => l.trim().length > 0)
            if (lines[0]) {
              setDraftConfig((prev) => ({
                ...prev,
                sections: {
                  ...prev.sections,
                  vendasTitle: lines[0].replace(/^#+\s*/, '').substring(0, 60),
                },
              }))
            }
          }
        }}
      />
    </>
  )
}
