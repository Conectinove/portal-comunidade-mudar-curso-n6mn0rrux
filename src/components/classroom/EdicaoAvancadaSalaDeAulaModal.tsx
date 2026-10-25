import React, { useState } from 'react'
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
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Save,
  CheckCircle2,
  ExternalLink,
  BookOpen,
  GraduationCap,
  Sparkles,
  Link as LinkIcon,
  HelpCircle,
  Eye,
  EyeOff,
} from 'lucide-react'
import { toast } from 'sonner'
import type {
  ClassroomPanelConfig,
  ClassroomQuickLink,
  ClassroomProgramItem,
  ClassroomMenuTab,
} from '@/services/classroomPanelService'
import {
  DEFAULT_CLASSROOM_PANEL_CONFIG,
  saveClassroomPanelConfig,
} from '@/services/classroomPanelService'

interface EdicaoAvancadaSalaDeAulaModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: ClassroomPanelConfig
  onConfigSaved: (newConfig: ClassroomPanelConfig) => void
}

export function EdicaoAvancadaSalaDeAulaModal({
  open,
  onOpenChange,
  config,
  onConfigSaved,
}: EdicaoAvancadaSalaDeAulaModalProps) {
  const [form, setForm] = useState<ClassroomPanelConfig>(() => JSON.parse(JSON.stringify(config)))
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('programas')

  // Sincroniza sempre que abrir
  React.useEffect(() => {
    if (open) {
      setForm(JSON.parse(JSON.stringify(config)))
    }
  }, [open, config])

  // ===================== PROGRAMAS =====================
  const handleUpdateProgram = (index: number, patch: Partial<ClassroomProgramItem>) => {
    setForm((prev) => {
      const nextProgs = [...prev.programs]
      nextProgs[index] = { ...nextProgs[index], ...patch }
      return { ...prev, programs: nextProgs }
    })
  }

  const handleMoveProgram = (index: number, direction: 'up' | 'down') => {
    setForm((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.programs.length) return prev
      const nextProgs = [...prev.programs]
      const [item] = nextProgs.splice(index, 1)
      nextProgs.splice(targetIndex, 0, item)
      return { ...prev, programs: nextProgs }
    })
  }

  const handleToggleProgramVisible = (index: number) => {
    setForm((prev) => {
      const nextProgs = [...prev.programs]
      nextProgs[index] = { ...nextProgs[index], visible: !nextProgs[index].visible }
      return { ...prev, programs: nextProgs }
    })
  }

  const handleDeleteProgram = (index: number) => {
    setForm((prev) => ({
      ...prev,
      programs: prev.programs.filter((_, i) => i !== index),
    }))
  }

  const handleAddProgram = () => {
    const newItem: ClassroomProgramItem = {
      id: `prog-${Date.now()}`,
      title: 'Novo Curso / Programa',
      subtitle: 'Descrição breve dos objetivos e público-alvo',
      tag: 'Especialização',
      color: '#8b5cf6',
      href: '/comunidade/sala-de-aula',
      actionLabel: 'Acessar Curso',
      icon: 'BookOpen',
      visible: true,
      order: form.programs.length + 1,
    }
    setForm((prev) => ({
      ...prev,
      programs: [...prev.programs, newItem],
    }))
  }

  // ===================== QUICK LINKS =====================
  const handleUpdateLink = (index: number, patch: Partial<ClassroomQuickLink>) => {
    setForm((prev) => {
      const nextLinks = [...prev.quickLinks]
      nextLinks[index] = { ...nextLinks[index], ...patch }
      return { ...prev, quickLinks: nextLinks }
    })
  }

  const handleMoveLink = (index: number, direction: 'up' | 'down') => {
    setForm((prev) => {
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.quickLinks.length) return prev
      const nextLinks = [...prev.quickLinks]
      const [item] = nextLinks.splice(index, 1)
      nextLinks.splice(targetIndex, 0, item)
      return { ...prev, quickLinks: nextLinks }
    })
  }

  const handleToggleLinkVisible = (index: number) => {
    setForm((prev) => {
      const nextLinks = [...prev.quickLinks]
      nextLinks[index] = { ...nextLinks[index], visible: !nextLinks[index].visible }
      return { ...prev, quickLinks: nextLinks }
    })
  }

  const handleDeleteLink = (index: number) => {
    setForm((prev) => ({
      ...prev,
      quickLinks: prev.quickLinks.filter((_, i) => i !== index),
    }))
  }

  const handleAddLink = () => {
    const newLink: ClassroomQuickLink = {
      id: `link-${Date.now()}`,
      label: 'Novo Link de Estudo',
      href: '/comunidade',
      icon: 'ExternalLink',
      description: 'Acesse recursos adicionais e orientações',
      badge: 'Atalho',
      visible: true,
      isExternal: false,
    }
    setForm((prev) => ({
      ...prev,
      quickLinks: [...prev.quickLinks, newLink],
    }))
  }

  // ===================== ABAS / MENUS =====================
  const handleUpdateTab = (index: number, patch: Partial<ClassroomMenuTab>) => {
    setForm((prev) => {
      const nextTabs = [...prev.tabs]
      nextTabs[index] = { ...nextTabs[index], ...patch }
      return { ...prev, tabs: nextTabs }
    })
  }

  const handleToggleTabVisible = (index: number) => {
    setForm((prev) => {
      const nextTabs = [...prev.tabs]
      nextTabs[index] = { ...nextTabs[index], visible: !nextTabs[index].visible }
      return { ...prev, tabs: nextTabs }
    })
  }

  // ===================== RESTAURAR / SALVAR =====================
  const handleReset = () => {
    if (confirm('Deseja restaurar as configurações padrão da Sala de Aula para todos os alunos?')) {
      setForm(JSON.parse(JSON.stringify(DEFAULT_CLASSROOM_PANEL_CONFIG)))
      toast.info('Valores padrão restaurados na prévia. Clique em Salvar para aplicar a todos.')
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const result = await saveClassroomPanelConfig(form)
      onConfigSaved(form)
      toast.success(
        result.persistedInCloud
          ? 'Configuração da Sala de Aula salva e publicada para todos os usuários!'
          : 'Configuração salva no cache local!',
      )
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao salvar configuração da sala de aula:', err)
      toast.error('Não foi possível salvar as configurações no servidor.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col p-0 overflow-hidden border-violet-200 dark:border-violet-900 bg-card">
        <DialogHeader className="p-6 pb-3 border-b border-border/60 bg-violet-50/40 dark:bg-violet-950/20">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-xl font-black text-foreground">
                Edição Avançada da Sala de Aula
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Painel exclusivo do Admin Master: configure menus, links de apoio e programas em
                tempo real para toda a comunidade.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-4 bg-muted/60 p-1 rounded-xl mb-4">
              <TabsTrigger value="programas" className="rounded-lg text-xs font-bold gap-1.5">
                <GraduationCap className="h-3.5 w-3.5" />
                Programas ({form.programs.length})
              </TabsTrigger>
              <TabsTrigger value="links" className="rounded-lg text-xs font-bold gap-1.5">
                <LinkIcon className="h-3.5 w-3.5" />
                Links Rápidos ({form.quickLinks.length})
              </TabsTrigger>
              <TabsTrigger value="menus" className="rounded-lg text-xs font-bold gap-1.5">
                <BookOpen className="h-3.5 w-3.5" />
                Abas & Menus ({form.tabs.length})
              </TabsTrigger>
              <TabsTrigger value="cabecalho" className="rounded-lg text-xs font-bold gap-1.5">
                <HelpCircle className="h-3.5 w-3.5" />
                Textos & Dicas
              </TabsTrigger>
            </TabsList>

            {/* ABA 1: PROGRAMAS */}
            <TabsContent value="programas" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Programas & Cursos em Destaque
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Cards exibidos na grade superior para acesso direto e continuidade de estudos.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddProgram}
                  className="rounded-xl border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950 font-bold text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar Programa
                </Button>
              </div>

              <div className="space-y-3">
                {form.programs.map((prog, index) => (
                  <div
                    key={prog.id}
                    className={`p-4 rounded-xl border transition-all ${
                      prog.visible
                        ? 'bg-card border-border shadow-xs'
                        : 'bg-muted/30 border-dashed border-muted-foreground/30 opacity-75'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-3.5 w-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: prog.color || '#8b5cf6' }}
                        />
                        <span className="text-xs font-black text-muted-foreground">
                          #{index + 1}
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[10px] uppercase font-bold tracking-wider"
                        >
                          {prog.tag || 'Trilha'}
                        </Badge>
                        {!prog.visible && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400"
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
                          onClick={() => handleMoveProgram(index, 'up')}
                          title="Mover para cima"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          disabled={index === form.programs.length - 1}
                          onClick={() => handleMoveProgram(index, 'down')}
                          title="Mover para baixo"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          onClick={() => handleToggleProgramVisible(index)}
                          title={prog.visible ? 'Ocultar' : 'Exibir'}
                        >
                          {prog.visible ? (
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          onClick={() => handleDeleteProgram(index)}
                          title="Excluir programa"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Título do Programa
                        </label>
                        <Input
                          value={prog.title}
                          onChange={(e) => handleUpdateProgram(index, { title: e.target.value })}
                          className="h-8 text-xs font-semibold"
                          placeholder="Ex: Informática Essencial"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Subtítulo / Ementa Resumida
                        </label>
                        <Input
                          value={prog.subtitle}
                          onChange={(e) => handleUpdateProgram(index, { subtitle: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Ex: Word, Excel e Windows 11"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Tag / Categoria
                        </label>
                        <Input
                          value={prog.tag}
                          onChange={(e) => handleUpdateProgram(index, { tag: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Ex: Trilha Oficial"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Link de Destino (href)
                        </label>
                        <Input
                          value={prog.href}
                          onChange={(e) => handleUpdateProgram(index, { href: e.target.value })}
                          className="h-8 text-xs font-mono"
                          placeholder="/comunidade/sala-de-aula ou URL completa"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Texto do Botão
                        </label>
                        <Input
                          value={prog.actionLabel}
                          onChange={(e) =>
                            handleUpdateProgram(index, { actionLabel: e.target.value })
                          }
                          className="h-8 text-xs"
                          placeholder="Ex: Continuar Aula"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Cor de Destaque (Hexadecimal)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={prog.color}
                            onChange={(e) => handleUpdateProgram(index, { color: e.target.value })}
                            className="h-8 w-10 p-0 border rounded-lg cursor-pointer"
                          />
                          <Input
                            value={prog.color}
                            onChange={(e) => handleUpdateProgram(index, { color: e.target.value })}
                            className="h-8 text-xs font-mono"
                            placeholder="#6366f1"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {form.programs.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground text-xs border border-dashed rounded-xl">
                    Nenhum programa configurado. Clique em &ldquo;Adicionar Programa&rdquo;.
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ABA 2: LINKS RÁPIDOS */}
            <TabsContent value="links" className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">Links & Atalhos de Estudo</h3>
                  <p className="text-xs text-muted-foreground">
                    Acessos rápidos para Simulados, Materiais, Certificados, Playbook e Typing Lab.
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAddLink}
                  className="rounded-xl border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950 font-bold text-xs"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar Link
                </Button>
              </div>

              <div className="space-y-3">
                {form.quickLinks.map((link, index) => (
                  <div
                    key={link.id}
                    className={`p-4 rounded-xl border transition-all ${
                      link.visible
                        ? 'bg-card border-border shadow-xs'
                        : 'bg-muted/30 border-dashed border-muted-foreground/30 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <LinkIcon className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                        <span className="text-xs font-black text-muted-foreground">
                          #{index + 1}
                        </span>
                        <strong className="text-xs text-foreground">{link.label}</strong>
                        {link.badge && (
                          <Badge variant="secondary" className="text-[10px]">
                            {link.badge}
                          </Badge>
                        )}
                        {!link.visible && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400"
                          >
                            Oculto
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          disabled={index === 0}
                          onClick={() => handleMoveLink(index, 'up')}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          disabled={index === form.quickLinks.length - 1}
                          onClick={() => handleMoveLink(index, 'down')}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg"
                          onClick={() => handleToggleLinkVisible(index)}
                        >
                          {link.visible ? (
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          onClick={() => handleDeleteLink(index)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Rótulo / Nome
                        </label>
                        <Input
                          value={link.label}
                          onChange={(e) => handleUpdateLink(index, { label: e.target.value })}
                          className="h-8 text-xs font-semibold"
                          placeholder="Ex: Simulados & Provas"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Destino (URL ou Rota)
                        </label>
                        <Input
                          value={link.href}
                          onChange={(e) => handleUpdateLink(index, { href: e.target.value })}
                          className="h-8 text-xs font-mono"
                          placeholder="/comunidade/simulado"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Descrição Rápida
                        </label>
                        <Input
                          value={link.description || ''}
                          onChange={(e) => handleUpdateLink(index, { description: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Ex: Teste seus conhecimentos em tempo real"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                          Badge / Selo (opcional)
                        </label>
                        <Input
                          value={link.badge || ''}
                          onChange={(e) => handleUpdateLink(index, { badge: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Ex: Novo, MEC, Treino"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 3: MENUS E NAVEGAÇÃO */}
            <TabsContent value="menus" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">Abas de Navegação Principal</h3>
                <p className="text-xs text-muted-foreground">
                  Altere os rótulos e a visibilidade das abas da Sala de Aula Virtual.
                </p>
              </div>

              <div className="space-y-3">
                {form.tabs.map((tabItem, index) => (
                  <div
                    key={tabItem.id}
                    className="p-4 rounded-xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] font-mono">
                          {tabItem.viewMode}
                        </Badge>
                        <strong className="text-xs text-foreground">{tabItem.label}</strong>
                      </div>
                      <Input
                        value={tabItem.label}
                        onChange={(e) => handleUpdateTab(index, { label: e.target.value })}
                        className="h-8 text-xs max-w-sm mt-1"
                        placeholder="Nome da aba"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={tabItem.visible}
                          onCheckedChange={() => handleToggleTabVisible(index)}
                          id={`tab-vis-${tabItem.id}`}
                        />
                        <label
                          htmlFor={`tab-vis-${tabItem.id}`}
                          className="text-xs font-semibold cursor-pointer"
                        >
                          {tabItem.visible ? 'Visível' : 'Oculto'}
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* ABA 4: CABEÇALHO & DICAS */}
            <TabsContent value="cabecalho" className="space-y-4">
              <div>
                <h3 className="text-sm font-black text-foreground">
                  Título e Dica Rápida do Professor
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure o título da página e o aviso pedagógico fixo no topo.
                </p>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Cabeçalho da Página
                  </h4>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      Título Principal
                    </label>
                    <Input
                      value={form.headerTitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, headerTitle: e.target.value }))
                      }
                      className="h-9 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      Subtítulo / Descrição
                    </label>
                    <Input
                      value={form.headerSubtitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, headerSubtitle: e.target.value }))
                      }
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                      Card de Dica Pedagógica
                    </h4>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={form.quickTipVisible}
                        onCheckedChange={(checked) =>
                          setForm((prev) => ({ ...prev, quickTipVisible: checked }))
                        }
                        id="quick-tip-switch"
                      />
                      <label htmlFor="quick-tip-switch" className="text-xs font-semibold">
                        {form.quickTipVisible ? 'Exibir Card' : 'Ocultar Card'}
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      Título da Dica
                    </label>
                    <Input
                      value={form.quickTipTitle}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, quickTipTitle: e.target.value }))
                      }
                      className="h-9 text-xs font-bold"
                      placeholder="Ex: Dica do Professor"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                      Conteúdo da Orientação
                    </label>
                    <Textarea
                      value={form.quickTipContent}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, quickTipContent: e.target.value }))
                      }
                      rows={3}
                      className="text-xs resize-none"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter className="p-4 border-t border-border/60 bg-muted/20 flex flex-row items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-muted-foreground hover:text-foreground text-xs gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restaurar Padrões
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-xs gap-1.5"
            >
              {saving ? (
                <>Salvando...</>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" /> Salvar para Todos
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
