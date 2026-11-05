import { useState, useEffect } from 'react'
import {
  Sparkles,
  Layers,
  FileText,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Pencil,
  Save,
  RotateCcw,
  RefreshCw,
  Check,
  Settings,
  Palette,
  ShieldCheck,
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
  type CentralCustomizationConfig,
  type CentralNavTabItem,
  type CentralSectionItem,
  DEFAULT_CENTRAL_CUSTOMIZATION,
  saveCentralCustomizationConfig,
} from '@/services/centralCustomizationService'
import {
  type CommunityPermissionsConfig,
  DEFAULT_COMMUNITY_PERMISSIONS,
  getCommunityPermissions,
  saveCommunityPermissions,
} from '@/services/communityPermissionsService'

interface EdicaoAvancadaCentralModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: CentralCustomizationConfig
  onConfigSaved: (config: CentralCustomizationConfig) => void
}

export function EdicaoAvancadaCentralModal({
  open,
  onOpenChange,
  config,
  onConfigSaved,
}: EdicaoAvancadaCentralModalProps) {
  const [form, setForm] = useState<CentralCustomizationConfig>(config)
  const [permissions, setPermissions] = useState<CommunityPermissionsConfig>(
    DEFAULT_COMMUNITY_PERMISSIONS,
  )
  const [activeTab, setActiveTab] = useState<
    'abas' | 'secoes' | 'permissoes' | 'boletins' | 'boletim_avancado' | 'aparencia'
  >('abas')
  const [saving, setSaving] = useState(false)
  const [editingTabId, setEditingTabId] = useState<string | null>(null)
  const [editingTabLabel, setEditingTabLabel] = useState('')

  useEffect(() => {
    if (open) {
      setForm(JSON.parse(JSON.stringify(config)))
      setEditingTabId(null)
      setEditingTabLabel('')
      getCommunityPermissions().then((loaded) => setPermissions(loaded))
    }
  }, [open, config])

  // ===================== REORDENAR / ALTERAR ABAS =====================
  const handleMoveTab = (index: number, direction: 'up' | 'down') => {
    setForm((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.tabs.length) return prev
      const nextTabs = [...prev.tabs]
      const [moved] = nextTabs.splice(index, 1)
      nextTabs.splice(targetIndex, 0, moved)
      const reordered = nextTabs.map((t, idx) => ({ ...t, order: idx + 1 }))
      return { ...prev, tabs: reordered }
    })
  }

  const handleToggleTabVisible = (index: number) => {
    setForm((prev) => {
      const nextTabs = [...prev.tabs]
      nextTabs[index] = { ...nextTabs[index], visible: !nextTabs[index].visible }
      return { ...prev, tabs: nextTabs }
    })
  }

  const handleStartRenameTab = (tab: CentralNavTabItem) => {
    setEditingTabId(tab.id)
    setEditingTabLabel(tab.label)
  }

  const handleConfirmRenameTab = (index: number) => {
    if (editingTabLabel.trim()) {
      setForm((prev) => {
        const nextTabs = [...prev.tabs]
        nextTabs[index] = { ...nextTabs[index], label: editingTabLabel.trim() }
        return { ...prev, tabs: nextTabs }
      })
    }
    setEditingTabId(null)
    setEditingTabLabel('')
  }

  // ===================== SEÇÕES =====================
  const handleUpdateSection = (index: number, patch: Partial<CentralSectionItem>) => {
    setForm((prev) => {
      const nextSecs = [...prev.sections]
      nextSecs[index] = { ...nextSecs[index], ...patch }
      return { ...prev, sections: nextSecs }
    })
  }

  const handleToggleSectionVisible = (index: number) => {
    setForm((prev) => {
      const nextSecs = [...prev.sections]
      nextSecs[index] = { ...nextSecs[index], visible: !nextSecs[index].visible }
      return { ...prev, sections: nextSecs }
    })
  }

  // ===================== SALVAR E RESTAURAR =====================
  const handleReset = () => {
    if (
      confirm(
        'Deseja restaurar as configurações padrão da Central e permissões para todos os usuários?',
      )
    ) {
      setForm(JSON.parse(JSON.stringify(DEFAULT_CENTRAL_CUSTOMIZATION)))
      setPermissions(JSON.parse(JSON.stringify(DEFAULT_COMMUNITY_PERMISSIONS)))
      toast.info('Valores padrão restaurados na prévia. Clique em Salvar para aplicar.')
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const [resConfig, resPerms] = await Promise.all([
        saveCentralCustomizationConfig(form),
        saveCommunityPermissions(permissions),
      ])
      onConfigSaved(form)
      toast.success(
        resConfig.persistedInCloud && resPerms.persistedInCloud
          ? 'Personalização e permissões da Central salvas e sincronizadas para toda a plataforma!'
          : 'Configurações e permissões salvas com sucesso!',
      )
      onOpenChange(false)
    } catch (err) {
      console.error('Erro ao salvar personalização da Central:', err)
      toast.error('Falha ao salvar customizações da Central.')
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
                Personalização Avançada da Central
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Exclusivo para Admin Master: renomeie, oculte e reordene abas e seções, além de
                editar os textos oficiais disparados nos boletins.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
            <TabsList className="grid grid-cols-3 sm:grid-cols-6 bg-muted/60 p-1 rounded-xl mb-4 gap-1">
              <TabsTrigger value="abas" className="rounded-lg text-xs font-bold gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                Abas ({form.tabs.length})
              </TabsTrigger>
              <TabsTrigger value="secoes" className="rounded-lg text-xs font-bold gap-1.5">
                <Settings className="h-3.5 w-3.5" />
                Seções ({form.sections.length})
              </TabsTrigger>
              <TabsTrigger
                value="permissoes"
                className="rounded-lg text-xs font-bold gap-1.5 text-violet-700 dark:text-violet-300"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Permissões
              </TabsTrigger>
              <TabsTrigger value="boletins" className="rounded-lg text-xs font-bold gap-1.5">
                <FileText className="h-3.5 w-3.5" />
                Textos Oficiais
              </TabsTrigger>
              <TabsTrigger
                value="boletim_avancado"
                className="rounded-lg text-xs font-bold gap-1.5 bg-violet-100/60 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300"
              >
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                Boletim Automático
              </TabsTrigger>
              <TabsTrigger value="aparencia" className="rounded-lg text-xs font-bold gap-1.5">
                <Palette className="h-3.5 w-3.5" />
                Aparência
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: ABAS DA /CENTRAL */}
            <TabsContent value="abas" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">Ordem e Títulos das Abas</h3>
                  <p className="text-xs text-muted-foreground">
                    Reordene as abas da navegação superior da /central, altere seus nomes ou oculte
                    abas inteiras.
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-bold">
                  {form.tabs.filter((t) => t.visible).length} de {form.tabs.length} ativas
                </Badge>
              </div>

              <div className="space-y-3">
                {form.tabs.map((tab, index) => {
                  const isRenaming = editingTabId === tab.id
                  return (
                    <div
                      key={tab.id}
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        tab.visible
                          ? 'bg-card border-border shadow-xs'
                          : 'bg-muted/30 border-dashed border-muted-foreground/30 opacity-70'
                      }`}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-violet-600/10 text-violet-700 dark:text-violet-300 font-black text-xs shrink-0">
                          {index + 1}
                        </span>

                        {isRenaming ? (
                          <div className="flex items-center gap-1.5 flex-1 max-w-sm">
                            <Input
                              value={editingTabLabel}
                              onChange={(e) => setEditingTabLabel(e.target.value)}
                              className="h-8 text-xs font-bold"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleConfirmRenameTab(index)
                                if (e.key === 'Escape') setEditingTabId(null)
                              }}
                            />
                            <Button
                              size="sm"
                              onClick={() => handleConfirmRenameTab(index)}
                              className="h-8 px-2.5 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <div className="truncate">
                            <span className="text-xs font-black text-foreground block truncate">
                              {tab.label}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              id: {tab.id}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          disabled={index === 0}
                          onClick={() => handleMoveTab(index, 'up')}
                          title="Mover para cima"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          disabled={index === form.tabs.length - 1}
                          onClick={() => handleMoveTab(index, 'down')}
                          title="Mover para baixo"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          onClick={() => handleToggleTabVisible(index)}
                          title={tab.visible ? 'Ocultar aba' : 'Exibir aba'}
                        >
                          {tab.visible ? (
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg text-violet-600"
                          onClick={() => handleStartRenameTab(tab)}
                          title="Renomear"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </TabsContent>

            {/* ABA 2: TÍTULOS DE SEÇÕES */}
            <TabsContent value="secoes" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Títulos e Descrições das Seções
                </h3>
                <p className="text-xs text-muted-foreground">
                  Altere como os blocos e cabeçalhos internos de cada aba são apresentados aos
                  usuários.
                </p>
              </div>

              <div className="space-y-3">
                {form.sections.map((sec, index) => (
                  <div
                    key={sec.id}
                    className={`p-4 rounded-xl border transition-all ${
                      sec.visible
                        ? 'bg-card border-border shadow-xs'
                        : 'bg-muted/30 border-dashed border-muted-foreground/30 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="text-[10px] uppercase font-bold text-violet-600"
                        >
                          {sec.tabId}
                        </Badge>
                        <span className="text-xs font-black text-foreground">{sec.title}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 rounded-lg"
                        onClick={() => handleToggleSectionVisible(index)}
                        title={sec.visible ? 'Ocultar seção' : 'Exibir seção'}
                      >
                        {sec.visible ? (
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                        )}
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Título da Seção
                        </label>
                        <Input
                          value={sec.title}
                          onChange={(e) => handleUpdateSection(index, { title: e.target.value })}
                          className="h-8 text-xs font-semibold"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Subtítulo Explicativo
                        </label>
                        <Input
                          value={sec.subtitle || ''}
                          onChange={(e) => handleUpdateSection(index, { subtitle: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Subtítulo da seção..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA: PERMISSÕES DE ACESSO */}
            <TabsContent value="permissoes" className="space-y-5">
              <div>
                <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-violet-600" />
                  Controle de Permissões e Acessos por Papel
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure quais papéis têm acesso para criar publicações na Central, interagir no
                  Feed (criar, comentar e curtir) e visualizar seções completas da comunidade.
                </p>
              </div>

              {/* BLOCO 1: CENTRAL EDITORIAL */}
              <div className="p-4 rounded-xl border bg-card space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h4 className="text-xs font-black text-foreground">
                      Central Editorial (Criação de Posts)
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Define quem visualiza o botão "Criar Post / Nova Publicação" na Central.
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] text-violet-600 font-black">
                    Central
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border">
                    <div>
                      <p className="font-bold text-foreground">Admin Master</p>
                      <p className="text-[10px] text-muted-foreground">Acesso irrestrito sempre</p>
                    </div>
                    <Switch checked={true} disabled />
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border">
                    <div>
                      <p className="font-bold text-foreground">Professor</p>
                      <p className="text-[10px] text-muted-foreground">Pode publicar na Central</p>
                    </div>
                    <Switch
                      checked={permissions.central.canCreate.professor}
                      onCheckedChange={(val) =>
                        setPermissions((prev) => ({
                          ...prev,
                          central: {
                            ...prev.central,
                            canCreate: { ...prev.central.canCreate, professor: val },
                          },
                        }))
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 border">
                    <div>
                      <p className="font-bold text-foreground">Estudante</p>
                      <p className="text-[10px] text-muted-foreground">Permitir criar posts</p>
                    </div>
                    <Switch
                      checked={permissions.central.canCreate.estudante}
                      onCheckedChange={(val) =>
                        setPermissions((prev) => ({
                          ...prev,
                          central: {
                            ...prev.central,
                            canCreate: { ...prev.central.canCreate, estudante: val },
                          },
                        }))
                      }
                    />
                  </div>
                </div>
              </div>

              {/* BLOCO 2: FEED DA COMUNIDADE */}
              <div className="p-4 rounded-xl border bg-card space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h4 className="text-xs font-black text-foreground">
                      Feed da Comunidade (Interações)
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Controle fino de quem pode criar novos posts nativos, comentar e curtir no
                      Feed.
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] text-indigo-600 font-black">
                    Feed
                  </Badge>
                </div>

                {/* Linha Criar Posts */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide">
                    1. Criar Posts no Feed
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Admin Master</span>
                      <Switch checked={true} disabled />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Professor</span>
                      <Switch
                        checked={permissions.feed.canCreate.professor}
                        onCheckedChange={(val) =>
                          setPermissions((prev) => ({
                            ...prev,
                            feed: {
                              ...prev.feed,
                              canCreate: { ...prev.feed.canCreate, professor: val },
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Estudante</span>
                      <Switch
                        checked={permissions.feed.canCreate.estudante}
                        onCheckedChange={(val) =>
                          setPermissions((prev) => ({
                            ...prev,
                            feed: {
                              ...prev.feed,
                              canCreate: { ...prev.feed.canCreate, estudante: val },
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Linha Comentar */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide">
                    2. Comentar em Posts
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Admin Master</span>
                      <Switch checked={true} disabled />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Professor</span>
                      <Switch
                        checked={permissions.feed.canComment.professor}
                        onCheckedChange={(val) =>
                          setPermissions((prev) => ({
                            ...prev,
                            feed: {
                              ...prev.feed,
                              canComment: { ...prev.feed.canComment, professor: val },
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Estudante</span>
                      <Switch
                        checked={permissions.feed.canComment.estudante}
                        onCheckedChange={(val) =>
                          setPermissions((prev) => ({
                            ...prev,
                            feed: {
                              ...prev.feed,
                              canComment: { ...prev.feed.canComment, estudante: val },
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Linha Curtir */}
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wide">
                    3. Curtir e Reagir
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Admin Master</span>
                      <Switch checked={true} disabled />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Professor</span>
                      <Switch
                        checked={permissions.feed.canLike.professor}
                        onCheckedChange={(val) =>
                          setPermissions((prev) => ({
                            ...prev,
                            feed: {
                              ...prev.feed,
                              canLike: { ...prev.feed.canLike, professor: val },
                            },
                          }))
                        }
                      />
                    </div>
                    <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/30 border">
                      <span className="font-semibold">Estudante</span>
                      <Switch
                        checked={permissions.feed.canLike.estudante}
                        onCheckedChange={(val) =>
                          setPermissions((prev) => ({
                            ...prev,
                            feed: {
                              ...prev.feed,
                              canLike: { ...prev.feed.canLike, estudante: val },
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* BLOCO 3: SEÇÕES DA COMUNIDADE */}
              <div className="p-4 rounded-xl border bg-card space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div>
                    <h4 className="text-xs font-black text-foreground">
                      Visibilidade de Seções da Comunidade
                    </h4>
                    <p className="text-[11px] text-muted-foreground">
                      Oculte ou exiba seções inteiras do menu da comunidade para cada papel (sem
                      apagar dados).
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] text-amber-600 font-black">
                    Navegação
                  </Badge>
                </div>

                {(
                  [
                    { key: 'feed', label: 'Feed Social' },
                    { key: 'eventos', label: 'Eventos' },
                    { key: 'grupos', label: 'Grupos de Estudo' },
                    { key: 'ranking', label: 'Ranking de Alunos' },
                    { key: 'recompensas', label: 'Recompensas / Prêmios' },
                  ] as const
                ).map((sec) => (
                  <div
                    key={sec.key}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg bg-muted/20 border gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-foreground">{sec.label}</p>
                      <p className="text-[10px] text-muted-foreground">
                        Seção /{sec.key === 'feed' ? 'feed' : sec.key}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground font-semibold">
                          Prof:
                        </span>
                        <Switch
                          checked={permissions.sections[sec.key].professor}
                          onCheckedChange={(val) =>
                            setPermissions((prev) => ({
                              ...prev,
                              sections: {
                                ...prev.sections,
                                [sec.key]: { ...prev.sections[sec.key], professor: val },
                              },
                            }))
                          }
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground font-semibold">
                          Estudante:
                        </span>
                        <Switch
                          checked={permissions.sections[sec.key].estudante}
                          onCheckedChange={(val) =>
                            setPermissions((prev) => ({
                              ...prev,
                              sections: {
                                ...prev.sections,
                                [sec.key]: { ...prev.sections[sec.key], estudante: val },
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA: BOLETIM AUTOMÁTICO AVANÇADO (MODELO /ADMIN/BOLETIM) */}
            <TabsContent value="boletim_avancado" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Geração de Boletim Automático & Parâmetros Avançados
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Configure crons automáticos, destinatários, custo unitário por envio e rota
                    pública de Sócios & Investidores.
                  </p>
                </div>
                <Badge className="bg-violet-600 text-white font-bold text-[10px]">
                  Admin Master
                </Badge>
              </div>

              <div className="space-y-4 bg-muted/20 p-4 rounded-xl border text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-card rounded-xl border space-y-2">
                    <span className="font-bold text-foreground block">Cron Mensal Automático</span>
                    <p className="text-[11px] text-muted-foreground">
                      Disparado todo dia 1º para alunos ativos com o resumo do mês anterior.
                    </p>
                    <div className="text-[11px] text-violet-600 font-bold">
                      Configurável diretamente no painel interativo da Central.
                    </div>
                  </div>

                  <div className="p-3 bg-card rounded-xl border space-y-2">
                    <span className="font-bold text-foreground block">
                      Rota de Sócios & Investidores
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Disponível em <code>/resultados?k=TOKEN</code> com modo escuro e exportação de
                      ata em CSV.
                    </p>
                    <div className="text-[11px] text-emerald-600 font-bold">
                      Ativa com token auditado no backend.
                    </div>
                  </div>
                </div>

                <div className="p-3 bg-violet-50 dark:bg-violet-950/30 rounded-xl border border-violet-200 dark:border-violet-900 text-violet-800 dark:text-violet-300">
                  <p className="text-xs font-semibold">
                    💡 Dica: Toda a suíte de disparos de teste, prévia com alunos reais e histórico
                    auditado agora está integrada diretamente na aba <strong>Boletim</strong> da
                    /central e em <code>/admin/boletim</code>.
                  </p>
                </div>
              </div>
            </TabsContent>

            {/* ABA 3: TEXTOS DOS BOLETINS */}
            <TabsContent value="boletins" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Textos Globais Usados nos Disparos de Boletim
                </h3>
                <p className="text-xs text-muted-foreground">
                  Estes textos serão impressos no cabeçalho, introdução e rodapé de todos os
                  boletins enviados por e-mail e WhatsApp para os alunos.
                </p>
              </div>

              <div className="space-y-4 bg-muted/20 p-4 rounded-xl border text-xs">
                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Cabeçalho Oficial do Boletim
                  </label>
                  <Input
                    value={form.boletim_header_text}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, boletim_header_text: e.target.value }))
                    }
                    className="h-9 text-xs font-black"
                    placeholder="Boletim Escolar Oficial · Portal MudarCurso"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Mensagem de Abertura / Introdução
                  </label>
                  <Textarea
                    rows={3}
                    value={form.boletim_opening_msg}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, boletim_opening_msg: e.target.value }))
                    }
                    className="text-xs"
                    placeholder="Olá! Segue o relatório consolidado do seu desempenho..."
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-foreground block mb-1">
                    Rodapé Institucional do Boletim
                  </label>
                  <Input
                    value={form.boletim_footer_text}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, boletim_footer_text: e.target.value }))
                    }
                    className="h-9 text-xs"
                    placeholder="Portal MudarCurso · Educação que transforma e gera resultados práticos."
                  />
                </div>
              </div>
            </TabsContent>

            {/* ABA 4: APARÊNCIA (COR DE DESTAQUE & ESTILO DO HERO) */}
            <TabsContent value="aparencia" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Aparência e Cor de Destaque da Central
                </h3>
                <p className="text-xs text-muted-foreground">
                  Defina a cor primária dos botões, badges e detalhes dos cards da Central, além do
                  estilo do cabeçalho de boas-vindas.
                </p>
              </div>

              <div className="space-y-4 bg-muted/20 p-4 rounded-xl border text-xs">
                <div className="space-y-2">
                  <label className="text-[11px] font-bold text-foreground block">
                    Cor de Destaque (Accent Color)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={form.accentColor || '#6B03ED'}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, accentColor: e.target.value }))
                      }
                      className="h-10 w-14 rounded-lg cursor-pointer border border-border bg-transparent p-0"
                    />
                    <Input
                      value={form.accentColor || '#6B03ED'}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, accentColor: e.target.value }))
                      }
                      className="h-9 text-xs font-mono max-w-[140px]"
                      placeholder="#6B03ED"
                    />
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[
                        '#6B03ED',
                        '#7c3aed',
                        '#9333ea',
                        '#ec4899',
                        '#059669',
                        '#0284c7',
                        '#0f172a',
                      ].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, accentColor: col }))}
                          style={{ backgroundColor: col }}
                          className="h-6 w-6 rounded-full border border-black/20 hover:scale-110 transition shadow-2xs"
                          title={col}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-border/60">
                  <label className="text-[11px] font-bold text-foreground block">
                    Estilo do Cabeçalho (Hero)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'padrao', label: 'Padrão Editorial' },
                      { id: 'gradiente', label: 'Gradiente Suave' },
                      { id: 'minimalista', label: 'Minimalista Clean' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            heroStyle: opt.id as any,
                          }))
                        }
                        className={`p-3 rounded-xl border text-left transition font-bold text-xs ${
                          (form.heroStyle || 'padrao') === opt.id
                            ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-500 text-violet-700 dark:text-violet-300'
                            : 'bg-card border-border text-muted-foreground hover:bg-muted/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>{' '}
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
            Salvar Personalização da Central
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
