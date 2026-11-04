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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Image as ImageIcon,
  Link as LinkIcon,
  Upload,
  Plus,
  Trash2,
  GripVertical,
  Check,
  Shield,
  Palette,
  Sparkles,
  Loader2,
  FileText,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import type { CommunityRecord, CommunityRuleItem } from '@/types/community'
import { updateCommunity, getCommunityAvatarUrl, getCommunityBannerUrl } from '@/services/community'

export interface EditCommunityModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  community: CommunityRecord
  onCommunityUpdated: (updated: CommunityRecord) => void
}

export function EditCommunityModal({
  open,
  onOpenChange,
  community,
  onCommunityUpdated,
}: EditCommunityModalProps) {
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState<'visual' | 'regras'>('visual')

  // Visual state
  const [displayName, setDisplayName] = useState('')
  const [description, setDescription] = useState('')
  const [themeColor, setThemeColor] = useState('#0d9488')
  const [avatarMode, setAvatarMode] = useState<'upload' | 'url'>('url')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState('')

  const [bannerMode, setBannerMode] = useState<'upload' | 'url'>('url')
  const [bannerUrl, setBannerUrl] = useState('')
  const [bannerFile, setBannerFile] = useState<File | null>(null)
  const [bannerPreview, setBannerPreview] = useState('')

  // Rules state
  const [rules, setRules] = useState<CommunityRuleItem[]>([])
  const [newRuleTitle, setNewRuleTitle] = useState('')
  const [newRuleDesc, setNewRuleDesc] = useState('')

  const [saving, setSaving] = useState(false)

  // Initialize from community
  useEffect(() => {
    if (!community) return
    setDisplayName(community.display_name || community.name || '')
    setDescription(community.description || '')
    setThemeColor(community.theme_color || '#0d9488')

    const currentAvatar = getCommunityAvatarUrl(community)
    setAvatarUrl(currentAvatar || '')
    setAvatarPreview(currentAvatar || '')
    setAvatarFile(null)

    const currentBanner = getCommunityBannerUrl(community)
    setBannerUrl(currentBanner || '')
    setBannerPreview(currentBanner || '')
    setBannerFile(null)

    // Regras
    if (Array.isArray(community.rules) && community.rules.length > 0) {
      setRules(community.rules)
    } else {
      setRules([
        {
          id: 'rule-1',
          title: 'Respeito mútuo e empatia',
          description:
            'Mantenha um ambiente saudável, construtivo e acolhedor para todos os membros.',
        },
        {
          id: 'rule-2',
          title: 'Conteúdo focado no tema da comunidade',
          description:
            'Publicações devem agregar valor aos estudos, mercado de trabalho e capacitação profissional.',
        },
        {
          id: 'rule-3',
          title: 'Sem spam ou autopromoção',
          description: 'Não publique propaganda não solicitada ou links repetitivos.',
        },
      ])
    }
  }, [community, open])

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast({
        title: 'Formato não suportado',
        description: 'Selecione uma imagem JPG, PNG, WEBP ou GIF.',
        variant: 'destructive',
      })
      return
    }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleBannerFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast({
        title: 'Formato não suportado',
        description: 'Selecione uma imagem JPG, PNG, WEBP ou GIF.',
        variant: 'destructive',
      })
      return
    }
    setBannerFile(file)
    setBannerPreview(URL.createObjectURL(file))
  }

  // Regras
  const handleAddRule = () => {
    if (!newRuleTitle.trim()) {
      toast({
        title: 'Título obrigatório',
        description: 'Informe o título da regra.',
        variant: 'destructive',
      })
      return
    }
    const newRule: CommunityRuleItem = {
      id: `rule-${Date.now()}`,
      title: newRuleTitle.trim(),
      description: newRuleDesc.trim(),
    }
    setRules((prev) => [...prev, newRule])
    setNewRuleTitle('')
    setNewRuleDesc('')
  }

  const handleRemoveRule = (index: number) => {
    setRules((prev) => prev.filter((_, i) => i !== index))
  }

  const handleMoveRule = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === rules.length - 1) return
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    const next = [...rules]
    const temp = next[index]
    next[index] = next[targetIndex]
    next[targetIndex] = temp
    setRules(next)
  }

  const handleUpdateRule = (index: number, field: 'title' | 'description', value: string) => {
    setRules((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  }

  const handleSave = async () => {
    if (!community?.id) return
    setSaving(true)
    try {
      const payload: Parameters<typeof updateCommunity>[1] = {
        display_name: displayName.trim() || community.name,
        description: description.trim(),
        theme_color: themeColor,
        rules: rules.filter((r) => r.title.trim().length > 0),
      }

      if (avatarMode === 'upload' && avatarFile) {
        payload.avatarFile = avatarFile
      } else if (avatarMode === 'url') {
        payload.icon_url = avatarUrl.trim()
      }

      if (bannerMode === 'upload' && bannerFile) {
        payload.bannerFile = bannerFile
      } else if (bannerMode === 'url') {
        payload.cover_url = bannerUrl.trim()
      }

      const updated = await updateCommunity(community.id, payload)
      onCommunityUpdated(updated)
      toast({
        title: 'Comunidade atualizada!',
        description: 'As alterações de avatar, banner e regras foram salvas com sucesso.',
      })
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao atualizar comunidade:', err)
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Não foi possível salvar as alterações.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const colorPresets = [
    { name: 'Teal Reddit', color: '#0d9488' },
    { name: 'Violeta MudarCurso', color: '#7c3aed' },
    { name: 'Azul Concursos', color: '#0284c7' },
    { name: 'Laranja Redação', color: '#ea580c' },
    { name: 'Rosa Marketing', color: '#db2777' },
    { name: 'Esmeralda', color: '#059669' },
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-border bg-card p-6">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400">
              <Shield className="h-5 w-5" />
            </span>
            <div>
              <DialogTitle className="text-lg font-black text-foreground">
                Personalizar r/{community?.slug || 'comunidade'}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Ajuste o avatar, banner de capa, tema e as regras exibidas na lateral do feed.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="mt-2">
          <TabsList className="grid grid-cols-2 rounded-2xl bg-muted/50 p-1">
            <TabsTrigger
              value="visual"
              className="rounded-xl text-xs font-bold data-[state=active]:bg-card data-[state=active]:shadow-xs gap-1.5"
            >
              <Palette className="w-3.5 h-3.5" />
              Identidade Visual
            </TabsTrigger>
            <TabsTrigger
              value="regras"
              className="rounded-xl text-xs font-bold data-[state=active]:bg-card data-[state=active]:shadow-xs gap-1.5"
            >
              <FileText className="w-3.5 h-3.5" />
              Regras ({rules.length})
            </TabsTrigger>
          </TabsList>

          {/* ABA: IDENTIDADE VISUAL (AVATAR + BANNER + CORES) */}
          <TabsContent value="visual" className="space-y-4 pt-3">
            {/* Nome de Exibição & Descrição */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Nome da Comunidade</label>
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="ex: r/mudarcurso"
                  className="rounded-xl text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Cor do Tema</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-xl border border-border bg-transparent p-1"
                  />
                  <Input
                    value={themeColor}
                    onChange={(e) => setThemeColor(e.target.value)}
                    className="rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-foreground">Descrição curta</label>
              <Textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Sobre o que é esta comunidade..."
                className="rounded-xl text-xs resize-none"
              />
            </div>

            {/* Presets de Cor */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1">Paletas:</span>
              {colorPresets.map((p) => (
                <button
                  key={p.color}
                  type="button"
                  onClick={() => setThemeColor(p.color)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border border-border hover:bg-muted transition"
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>

            {/* PERSONALIZAR AVATAR */}
            <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-500" />
                    Avatar da Comunidade
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Exibido no cabeçalho do feed, na busca e nos cards de explorar.
                  </p>
                </div>

                <div className="flex rounded-full border bg-background p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAvatarMode('url')}
                    className={`px-2.5 py-1 rounded-full font-bold transition ${
                      avatarMode === 'url'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    URL Externa
                  </button>
                  <button
                    type="button"
                    onClick={() => setAvatarMode('upload')}
                    className={`px-2.5 py-1 rounded-full font-bold transition ${
                      avatarMode === 'upload'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Upload Arquivo
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {/* Preview circular */}
                <div
                  className="w-16 h-16 rounded-full border-2 border-border shadow-md flex items-center justify-center overflow-hidden shrink-0"
                  style={{ backgroundColor: themeColor }}
                >
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Avatar preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white font-black text-lg">
                      {displayName?.slice(0, 2).toUpperCase() || 'MC'}
                    </span>
                  )}
                </div>

                <div className="flex-1 space-y-2">
                  {avatarMode === 'url' ? (
                    <div className="space-y-1">
                      <Input
                        value={avatarUrl}
                        onChange={(e) => {
                          setAvatarUrl(e.target.value)
                          setAvatarPreview(e.target.value)
                        }}
                        placeholder="https://... ou URL de imagem direta"
                        className="rounded-xl text-xs"
                      />
                      <p className="text-[10px] text-muted-foreground">
                        Cole uma URL de avatar público ou use uma foto do CDN MudarCurso.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label className="flex items-center justify-center gap-2 w-full h-10 px-3 border border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50 transition text-xs font-semibold text-foreground">
                        <Upload className="w-4 h-4 text-primary" />
                        <span>
                          {avatarFile ? avatarFile.name : 'Escolher imagem local (JPG, PNG)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarFileChange}
                          className="hidden"
                        />
                      </label>
                      <p className="text-[10px] text-muted-foreground">
                        Upload direto salvo nos arquivos do PocketBase (máx. 5MB).
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* PERSONALIZAR BANNER / CAPA */}
            <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-teal-500" />
                    Banner de Capa
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Faixa de fundo estilo Reddit no topo do feed.
                  </p>
                </div>

                <div className="flex rounded-full border bg-background p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setBannerMode('url')}
                    className={`px-2.5 py-1 rounded-full font-bold transition ${
                      bannerMode === 'url'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    URL / Gradiente
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerMode('upload')}
                    className={`px-2.5 py-1 rounded-full font-bold transition ${
                      bannerMode === 'upload'
                        ? 'bg-primary text-primary-foreground shadow-2xs'
                        : 'text-muted-foreground'
                    }`}
                  >
                    Upload Arquivo
                  </button>
                </div>
              </div>

              {/* Banner Preview */}
              <div
                className="w-full h-20 rounded-xl border border-border overflow-hidden flex items-center justify-center text-xs font-bold text-white shadow-xs"
                style={{
                  background: bannerPreview
                    ? bannerPreview.startsWith('http') || bannerPreview.startsWith('blob:')
                      ? `url(${bannerPreview}) center/cover no-repeat`
                      : bannerPreview
                    : `linear-gradient(110deg, ${themeColor} 0%, #0f766e 100%)`,
                }}
              >
                <span>{displayName || 'r/comunidade'}</span>
              </div>

              {bannerMode === 'url' ? (
                <div className="space-y-1">
                  <Input
                    value={bannerUrl}
                    onChange={(e) => {
                      setBannerUrl(e.target.value)
                      setBannerPreview(e.target.value)
                    }}
                    placeholder="URL de imagem ou CSS gradient (linear-gradient(...))"
                    className="rounded-xl text-xs"
                  />
                  <div className="flex gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const grad =
                          'linear-gradient(110deg, #14b8a6 0%, #0d9488 40%, #2dd4bf 70%, #0f766e 100%)'
                        setBannerUrl(grad)
                        setBannerPreview(grad)
                      }}
                      className="text-[10px] text-primary hover:underline font-semibold"
                    >
                      Padrão Teal Reddit
                    </button>
                    <span className="text-muted-foreground text-[10px]">•</span>
                    <button
                      type="button"
                      onClick={() => {
                        const grad =
                          'linear-gradient(110deg, #7c3aed 0%, #6366f1 40%, #a855f7 70%, #4f46e5 100%)'
                        setBannerUrl(grad)
                        setBannerPreview(grad)
                      }}
                      className="text-[10px] text-primary hover:underline font-semibold"
                    >
                      Violeta MudarCurso
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="flex items-center justify-center gap-2 w-full h-10 px-3 border border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50 transition text-xs font-semibold text-foreground">
                    <Upload className="w-4 h-4 text-primary" />
                    <span>{bannerFile ? bannerFile.name : 'Escolher banner local (JPG, PNG)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerFileChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[10px] text-muted-foreground">
                    Recomendado: 1200x300px para nitidez em desktops e celulares.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ABA: REGRAS DA COMUNIDADE */}
          <TabsContent value="regras" className="space-y-4 pt-3">
            <div className="rounded-2xl border border-border/80 bg-muted/20 p-4 space-y-3">
              <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-teal-500" />
                Adicionar Nova Regra
              </h4>
              <div className="space-y-2">
                <Input
                  value={newRuleTitle}
                  onChange={(e) => setNewRuleTitle(e.target.value)}
                  placeholder="Título da regra (ex: Respeito mútuo e cordialidade)"
                  className="rounded-xl text-xs"
                />
                <Textarea
                  rows={2}
                  value={newRuleDesc}
                  onChange={(e) => setNewRuleDesc(e.target.value)}
                  placeholder="Descrição da regra (ex: Não toleramos ofensas, preconceito ou assédio...)"
                  className="rounded-xl text-xs resize-none"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddRule}
                  className="rounded-full text-xs font-bold gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Incluir Regra
                </Button>
              </div>
            </div>

            {/* Lista de regras atuais */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  Regras Ativas ({rules.length})
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Aparecem numeradas na barra lateral do feed
                </span>
              </div>

              {rules.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                  Nenhuma regra cadastrada. Adicione regras para orientar a comunidade.
                </div>
              ) : (
                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {rules.map((rule, idx) => (
                    <div
                      key={rule.id || idx}
                      className="rounded-2xl border border-border bg-card p-3 space-y-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary/10 text-primary font-black text-[11px] shrink-0">
                            {idx + 1}
                          </span>
                          <Input
                            value={rule.title}
                            onChange={(e) => handleUpdateRule(idx, 'title', e.target.value)}
                            className="h-8 rounded-lg text-xs font-bold flex-1"
                            placeholder="Título da regra"
                          />
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveRule(idx, 'up')}
                            disabled={idx === 0}
                            title="Mover para cima"
                            className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveRule(idx, 'down')}
                            disabled={idx === rules.length - 1}
                            title="Mover para baixo"
                            className="p-1 rounded text-muted-foreground hover:text-foreground disabled:opacity-30"
                          >
                            ▼
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveRule(idx)}
                            title="Remover regra"
                            className="p-1 rounded text-muted-foreground hover:text-destructive transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <Textarea
                        rows={2}
                        value={rule.description}
                        onChange={(e) => handleUpdateRule(idx, 'description', e.target.value)}
                        placeholder="Explicação e detalhes da regra..."
                        className="rounded-xl text-xs resize-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Rodapé com Ações */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border mt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-full text-xs font-bold"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="rounded-full text-xs font-bold gap-1.5"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Salvando...
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5" />
                Salvar Alterações
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
