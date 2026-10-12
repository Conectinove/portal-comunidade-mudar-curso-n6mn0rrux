import { useEffect, useRef, useState } from 'react'
import {
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Instagram,
  Layers,
  Layout,
  Link as LinkIcon,
  LoaderCircle,
  Lock,
  Palette,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  User,
  AlertCircle,
  Bell,
  Wand2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { generateImage } from '@/lib/proceduralImageGenerator'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  COLOR_THEMES,
  applyColorTheme,
  getStoredColorTheme,
  type ColorThemeKey,
} from '@/lib/accessibility'
import {
  applyMenuLayout,
  createPortfolioItem,
  deletePortfolioItem,
  getPortfolioByUserId,
  getPortfolioItemImageUrl,
  getPortfolioPhotoUrl,
  getStoredMenuLayout,
  listPortfolioItems,
  listUserAvailableCourses,
  savePortfolio,
  updatePortfolioItem,
  type MenuLayoutPreference,
  type PortfolioItemRecord,
  type PortfolioRecord,
} from '@/services/portfolio'
import {
  getUserNotificationPreferences,
  saveUserNotificationPreferences,
} from '@/services/notificationPreferences'
import type { UserRecord } from '@/types/community'
import { cn } from '@/lib/utils'

export interface PortfolioEditorTabProps {
  user: UserRecord | null
  isPremium: boolean
  isAdmin: boolean
}

export function PortfolioEditorTab({ user, isPremium, isAdmin }: PortfolioEditorTabProps) {
  const canUsePortfolio = isPremium || isAdmin
  const photoInputRef = useRef<HTMLInputElement>(null)
  const itemImageInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [portfolio, setPortfolio] = useState<PortfolioRecord | null>(null)
  const [items, setItems] = useState<PortfolioItemRecord[]>([])
  const [courses, setCourses] = useState<
    Array<{ id: string; title: string; slug: string; course_cover?: string; accent_color?: string }>
  >([])

  // Formulário do Portfólio
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [profession, setProfession] = useState('')
  const [company, setCompany] = useState('')
  const [instagram, setInstagram] = useState('')
  const [website, setWebsite] = useState('')
  const [shareToCommunity, setShareToCommunity] = useState(true)
  const [selectedTheme, setSelectedTheme] = useState<ColorThemeKey>(getStoredColorTheme())
  const [selectedLayout, setSelectedLayout] = useState<MenuLayoutPreference>(getStoredMenuLayout())

  // Foto de perfil
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)

  // Notificações - canais app/email/push para portfólio e comunidade
  const [notifApp, setNotifApp] = useState(true)
  const [notifEmail, setNotifEmail] = useState(true)
  const [notifPush, setNotifPush] = useState(true)

  // Modal de Item
  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<PortfolioItemRecord | null>(null)
  const [itemCourseId, setItemCourseId] = useState<string>('geral')
  const [itemCourseTitle, setItemCourseTitle] = useState('')
  const [itemTitle, setItemTitle] = useState('')
  const [itemDescription, setItemDescription] = useState('')
  const [itemLink, setItemLink] = useState('')
  const [itemPosition, setItemPosition] = useState(1)
  const [itemImageFile, setItemImageFile] = useState<File | null>(null)
  const [itemImagePreview, setItemImagePreview] = useState<string | null>(null)
  const [removeItemImage, setRemoveItemImage] = useState(false)
  const [savingItem, setSavingItem] = useState(false)
  const [generatingItemImage, setGeneratingItemImage] = useState(false)

  // Carrega dados iniciais
  useEffect(() => {
    if (!user) return

    Promise.all([
      getPortfolioByUserId(user.id),
      listUserAvailableCourses(user.id),
      getUserNotificationPreferences(),
    ])
      .then(async ([port, userCourses, notifPrefs]) => {
        setCourses(userCourses)

        // Configura preferências de canais
        setNotifApp(notifPrefs['carreira_visualizacoes_portfolio'] ?? true)
        setNotifEmail(notifPrefs['conta_atualizacoes_assinatura'] ?? true)
        setNotifPush(notifPrefs['comunidade_mencoes'] ?? true)

        if (port) {
          setPortfolio(port)
          setUsername(port.username || '')
          setDisplayName(port.display_name || user.name || '')
          setBio(port.bio || '')
          setProfession(port.profession || '')
          setCompany(port.company || '')
          setInstagram(port.instagram || '')
          setWebsite(port.website || '')
          setShareToCommunity(port.share_to_community ?? true)
          if (port.theme_color && COLOR_THEMES.some((t) => t.key === port.theme_color)) {
            setSelectedTheme(port.theme_color as ColorThemeKey)
          }
          if (port.menu_layout) {
            setSelectedLayout(port.menu_layout)
          }

          const photoUrl = getPortfolioPhotoUrl(port)
          if (photoUrl) setPhotoPreview(photoUrl)

          const portItems = await listPortfolioItems(port.id)
          setItems(portItems)
        } else {
          // Defaults baseados no usuário
          const defaultUsername = (user.name || 'aluno')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]/g, '')
            .slice(0, 20)

          setUsername(defaultUsername)
          setDisplayName(user.name || '')
          setBio(user.bio || '')
        }
      })
      .catch((err) => {
        console.error('Erro ao carregar dados do portfólio:', err)
        toast.error('Não foi possível carregar as informações do portfólio.')
      })
      .finally(() => setLoading(false))
  }, [user])

  // Foto de Perfil Upload
  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione uma imagem válida (JPG, PNG ou WebP).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB.')
      return
    }
    setPhotoFile(file)
    setRemovePhoto(false)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const handleRemovePhoto = () => {
    setPhotoFile(null)
    setPhotoPreview(null)
    setRemovePhoto(true)
    if (photoInputRef.current) photoInputRef.current.value = ''
  }

  // Mudança imediata de cor do app
  const handleThemeChange = (themeKey: ColorThemeKey) => {
    setSelectedTheme(themeKey)
    applyColorTheme(themeKey)
    toast.success(
      `Cor do app atualizada para "${COLOR_THEMES.find((t) => t.key === themeKey)?.name}"!`,
    )
  }

  // Mudança imediata de layout do menu
  const handleLayoutChange = (layout: MenuLayoutPreference) => {
    setSelectedLayout(layout)
    applyMenuLayout(layout)
    window.dispatchEvent(new Event('storage'))
    toast.success(
      layout === 'lateral'
        ? 'Menu Lateral (vertical) aplicado ao portal!'
        : 'Menu Superior (horizontal) aplicado ao portal!',
    )
  }

  // Salvar Portfólio Geral
  const handleSavePortfolio = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canUsePortfolio) {
      toast.error('Recurso exclusivo para assinantes Premium.')
      return
    }

    if (!displayName.trim()) {
      toast.error('O campo "Nome de exibição *" é obrigatório.')
      return
    }

    const cleanUsername = username
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9_-]/g, '')

    if (!cleanUsername || cleanUsername.length < 2) {
      toast.error('O nome de usuário do portfólio deve ter pelo menos 2 caracteres alfanuméricos.')
      return
    }

    setSaving(true)
    try {
      const saved = await savePortfolio(
        {
          username: cleanUsername,
          display_name: displayName.trim(),
          bio: bio.trim(),
          profession: profession.trim(),
          company: company.trim(),
          instagram: instagram.trim(),
          website: website.trim(),
          share_to_community: shareToCommunity,
          theme_color: selectedTheme,
          menu_layout: selectedLayout,
          photo: photoFile,
          removePhoto,
        },
        portfolio?.id,
      )

      setPortfolio(saved)
      setUsername(saved.username)
      setPhotoFile(null)
      setRemovePhoto(false)

      // Atualiza preferências de notificação
      await saveUserNotificationPreferences({
        carreira_visualizacoes_portfolio: notifApp,
        conta_atualizacoes_assinatura: notifEmail,
        comunidade_mencoes: notifPush,
      }).catch(() => {})

      toast.success('Portfólio profissional atualizado com sucesso!')
    } catch (err: any) {
      console.error('Erro ao salvar portfólio:', err)
      if (err?.message?.includes('unique') || err?.data?.username) {
        toast.error('Este nome de usuário já está em uso por outro membro. Escolha outro.')
      } else {
        toast.error('Erro ao salvar portfólio. Verifique os campos preenchidos.')
      }
    } finally {
      setSaving(false)
    }
  }

  // Gerenciamento de Itens por Curso
  const handleOpenNewItem = (presetCourseId?: string) => {
    setEditingItem(null)
    if (presetCourseId && presetCourseId !== 'geral') {
      setItemCourseId(presetCourseId)
      const found = courses.find((c) => c.id === presetCourseId)
      setItemCourseTitle(found?.title || '')
    } else {
      setItemCourseId('geral')
      setItemCourseTitle('Projetos Práticos Gerais')
    }
    setItemTitle('')
    setItemDescription('')
    setItemLink('')
    setItemPosition(items.length + 1)
    setItemImageFile(null)
    setItemImagePreview(null)
    setRemoveItemImage(false)
    setItemModalOpen(true)
  }

  const handleOpenEditItem = (item: PortfolioItemRecord) => {
    setEditingItem(item)
    setItemCourseId(item.course || 'geral')
    setItemCourseTitle(item.course_title || '')
    setItemTitle(item.title)
    setItemDescription(item.description || '')
    setItemLink(item.link || '')
    setItemPosition(item.position ?? 1)
    setItemImageFile(null)
    setRemoveItemImage(false)
    setItemImagePreview(getPortfolioItemImageUrl(item))
    setItemModalOpen(true)
  }

  const handleSaveItem = async () => {
    if (!portfolio) {
      toast.error('Salve primeiro as informações principais do portfólio.')
      return
    }

    if (!itemTitle.trim()) {
      toast.error('O título do trabalho/entrega é obrigatório.')
      return
    }

    setSavingItem(true)
    try {
      const courseId = itemCourseId === 'geral' ? null : itemCourseId
      const courseTitle =
        itemCourseTitle ||
        (courseId ? courses.find((c) => c.id === courseId)?.title : 'Projetos Práticos Gerais')

      if (editingItem) {
        const updated = await updatePortfolioItem(editingItem.id, {
          courseId,
          courseTitle,
          title: itemTitle,
          description: itemDescription,
          link: itemLink,
          position: itemPosition,
          image: itemImageFile,
          removeImage: removeItemImage,
        })
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
        toast.success('Trabalho atualizado no portfólio!')
      } else {
        const created = await createPortfolioItem({
          portfolioId: portfolio.id,
          courseId,
          courseTitle,
          title: itemTitle,
          description: itemDescription,
          link: itemLink,
          position: itemPosition,
          image: itemImageFile,
        })
        setItems((prev) => [...prev, created])
        toast.success('Novo trabalho adicionado ao portfólio!')
      }
      setItemModalOpen(false)
    } catch (err) {
      console.error('Erro ao salvar item:', err)
      toast.error('Não foi possível salvar o trabalho do curso.')
    } finally {
      setSavingItem(false)
    }
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Deseja realmente excluir este trabalho do portfólio?')) return
    const ok = await deletePortfolioItem(itemId)
    if (ok) {
      setItems((prev) => prev.filter((it) => it.id !== itemId))
      toast.success('Trabalho removido com sucesso.')
    } else {
      toast.error('Erro ao excluir trabalho.')
    }
  }

  // Gerar imagem do trabalho com IA procedural (mesmo gerador do feed).
  // A imagem fica como arquivo selecionado do item e é persistida no campo
  // "image" do portfolio_item ao salvar (create/update no PocketBase).
  const handleGenerateItemImage = () => {
    const theme = itemTitle.trim() || itemCourseTitle.trim() || 'Portfólio MudarCurso'
    setGeneratingItemImage(true)
    generateImage({ theme })
      .then((generated) => {
        setItemImageFile(generated.file)
        setRemoveItemImage(false)
        setItemImagePreview(generated.dataUrl)
        toast.success('Imagem gerada com IA procedural! 🎨', {
          description: 'Clique em "Salvar Trabalho" para anexar ao portfólio.',
        })
      })
      .catch((err) => {
        console.error('Erro ao gerar imagem procedural para o portfólio:', err)
        toast.error('Não foi possível gerar a imagem com IA. Tente novamente.')
      })
      .finally(() => setGeneratingItemImage(false))
  }

  // Agrupa itens por curso
  const groupedCourses = courses.map((course) => {
    const courseItems = items.filter(
      (it) => it.course === course.id || (it.course_title && it.course_title === course.title),
    )
    return {
      courseId: course.id,
      courseTitle: course.title,
      courseSlug: course.slug,
      courseCover: course.course_cover,
      accentColor: course.accent_color,
      items: courseItems,
    }
  })

  // Itens gerais/sem curso específico
  const generalItems = items.filter(
    (it) =>
      !it.course &&
      (!it.course_title ||
        it.course_title.toLowerCase().includes('geral') ||
        !courses.some((c) => c.title === it.course_title)),
  )

  const copyPublicLink = () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
    const url = `${origin}/portfolio/${username || portfolio?.username}`
    navigator.clipboard.writeText(url)
    toast.success('Link do seu portfólio copiado para a área de transferência! 📋')
  }

  if (loading) {
    return (
      <div className="grid min-h-60 place-items-center">
        <LoaderCircle className="h-8 w-8 animate-spin text-violet-500" />
      </div>
    )
  }

  // Bloqueio para usuários Free
  if (!canUsePortfolio) {
    return (
      <div className="space-y-6">
        <div className="rounded-[28px] border border-amber-200/90 bg-gradient-to-br from-amber-500/10 via-purple-500/5 to-pink-500/10 p-6 sm:p-10 text-center dark:border-amber-900/40 dark:bg-[#1E1B4B]">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-lg mb-4">
            <Lock className="h-8 w-8" />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black uppercase text-amber-900 dark:bg-amber-950 dark:text-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Recurso Exclusivo Premium
          </span>
          <h2 className="mt-3 text-2xl sm:text-3xl font-black text-foreground">
            Crie seu Portfólio Profissional por Curso
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Exiba suas entregas práticas, códigos, redações e projetos de cada curso em que você
            estuda no MudarCurso. Obtenha uma URL pública personalizada para compartilhar com
            recrutadores e empresas.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              asChild
              className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-pink-500 px-8 py-3 text-sm font-black text-white shadow-lg hover:opacity-95"
            >
              <Link to="/curso/serpro">
                <Sparkles className="mr-2 h-4 w-4" />
                Desbloquear Acesso Premium (R$ 297)
              </Link>
            </Button>
            <Button
              variant="outline"
              asChild
              className="rounded-2xl border-amber-200 text-xs font-black hover:bg-amber-50 dark:border-amber-800"
            >
              <Link to="/portfolio/ronaldo" target="_blank">
                <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                Ver Exemplo de Portfólio
              </Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Banner Superior com link público e status */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 rounded-[24px] border border-violet-100 bg-gradient-to-r from-violet-50/80 via-purple-50/40 to-pink-50/60 dark:border-violet-900/40 dark:bg-card/70">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Briefcase className="h-4 w-4" />
            </span>
            <strong className="text-sm font-black text-foreground">
              Portfólio Profissional Ativo
            </strong>
            <span className="rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300">
              PREMIUM
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Sua página pública está acessível em:{' '}
            <code className="rounded bg-white/80 dark:bg-black/30 px-1.5 py-0.5 font-bold text-violet-700 dark:text-violet-300">
              /portfolio/{username || 'seu_usuario'}
            </code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={copyPublicLink}
            className="rounded-xl border-violet-200 text-xs font-black text-violet-700 hover:bg-violet-100/60 dark:border-violet-800 dark:text-violet-300"
          >
            <Copy className="mr-1.5 h-3.5 w-3.5" />
            Copiar Link
          </Button>
          <Button
            asChild
            size="sm"
            className="rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-xs font-black text-white shadow-xs hover:opacity-95"
          >
            <Link to={`/portfolio/${username || portfolio?.username}`} target="_blank">
              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
              Abrir Página Pública
            </Link>
          </Button>
        </div>
      </div>

      {/* Formulário Principal */}
      <form onSubmit={handleSavePortfolio} className="space-y-8">
        {/* SEÇÃO 1: Dados do Perfil */}
        <div className="rounded-[24px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
          <div className="flex items-center gap-2.5 border-b border-violet-100 pb-4 dark:border-violet-900/40">
            <User className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <div>
              <h2 className="text-base font-black text-foreground">Perfil Profissional</h2>
              <p className="text-xs text-muted-foreground">
                Informações visíveis na sua página pública de portfólio.
              </p>
            </div>
          </div>

          {/* Foto de Perfil: Alterar foto / Remover */}
          <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
            <div className="relative">
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt="Prévia da foto"
                  className="h-20 w-20 rounded-2xl object-cover ring-2 ring-violet-400 shadow-md"
                />
              ) : (
                <div className="h-20 w-20 rounded-2xl bg-violet-200 dark:bg-violet-900 grid place-items-center text-violet-700 dark:text-violet-300 text-xl font-black">
                  {displayName ? displayName.charAt(0).toUpperCase() : 'P'}
                </div>
              )}
            </div>

            <div className="space-y-1.5 text-center sm:text-left flex-1">
              <strong className="block text-xs font-black text-foreground">
                Foto de Perfil do Portfólio
              </strong>
              <p className="text-[11px] text-muted-foreground">
                Selecione uma imagem de boa resolução (JPG, PNG ou WebP).
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => photoInputRef.current?.click()}
                  className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                >
                  <Camera className="mr-1.5 h-3.5 w-3.5" /> Alterar foto
                </Button>
                {photoPreview && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleRemovePhoto}
                    className="rounded-xl text-xs font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
                  >
                    Remover
                  </Button>
                )}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Nome de Exibição * */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Nome de exibição *</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Seu nome completo ou artístico"
                required
                className="rounded-xl text-xs font-bold"
              />
            </div>

            {/* Username / Slug público */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">
                Nome de Usuário (URL pública) *
              </label>
              <div className="relative">
                <Input
                  value={username}
                  onChange={(e) =>
                    setUsername(
                      e.target.value
                        .toLowerCase()
                        .replace(/\s+/g, '-')
                        .replace(/[^a-z0-9_-]/g, ''),
                    )
                  }
                  placeholder="seu_usuario"
                  required
                  className="rounded-xl text-xs font-bold pl-28"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground select-none">
                  /portfolio/
                </span>
              </div>
            </div>

            {/* Profissão */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Profissão</label>
              <Input
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                placeholder="Ex: Marketing Digital"
                className="rounded-xl text-xs font-bold"
              />
            </div>

            {/* Empresa */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Empresa</label>
              <Input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Ex: BestContent AI"
                className="rounded-xl text-xs font-bold"
              />
            </div>

            {/* Instagram com prefixo @ */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Instagram</label>
              <div className="relative">
                <Input
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value.replace(/^@/, ''))}
                  placeholder="seu_usuario"
                  className="rounded-xl text-xs font-bold pl-8"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-muted-foreground">
                  @
                </span>
              </div>
            </div>

            {/* Website */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Website</label>
              <Input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://seusite.com"
                className="rounded-xl text-xs font-bold"
              />
            </div>

            {/* Bio com contador 0/160 */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-foreground">Bio</label>
                <span
                  className={cn(
                    'text-[11px] font-bold',
                    bio.length > 160 ? 'text-red-500' : 'text-muted-foreground',
                  )}
                >
                  {bio.length}/160
                </span>
              </div>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value.slice(0, 160))}
                rows={3}
                placeholder="Conte um pouco sobre você..."
                className="rounded-xl text-xs font-medium"
              />
            </div>
          </div>
        </div>

        {/* SEÇÃO 2: Personalização do App */}
        <div className="rounded-[24px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
          <div className="flex items-center gap-2.5 border-b border-violet-100 pb-4 dark:border-violet-900/40">
            <Palette className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <div>
              <h2 className="text-base font-black text-foreground">Personalização do app</h2>
              <p className="text-xs text-muted-foreground">
                Ajuste a interface da comunidade de acordo com sua preferência de uso.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Layout do menu */}
            <div className="space-y-2">
              <strong className="block text-xs font-black text-foreground">Layout do menu</strong>
              <p className="text-xs text-muted-foreground">
                Escolha como a navegação aparece no desktop. A preferência fica salva na sua conta.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleLayoutChange('lateral')}
                  className={cn(
                    'flex items-center gap-3 p-3.5 rounded-2xl border text-left transition',
                    selectedLayout === 'lateral'
                      ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 ring-2 ring-violet-500/20'
                      : 'border-violet-100 hover:border-violet-300 dark:border-violet-900/40',
                  )}
                >
                  <div className="h-9 w-9 rounded-xl bg-violet-600 text-white grid place-items-center shrink-0">
                    <Layout className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-black text-foreground">
                      Lateral (Menu vertical)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Barra lateral fixa com navegação contínua
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleLayoutChange('topo')}
                  className={cn(
                    'flex items-center gap-3 p-3.5 rounded-2xl border text-left transition',
                    selectedLayout === 'topo'
                      ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 ring-2 ring-violet-500/20'
                      : 'border-violet-100 hover:border-violet-300 dark:border-violet-900/40',
                  )}
                >
                  <div className="h-9 w-9 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white grid place-items-center shrink-0">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="block text-xs font-black text-foreground">
                      Topo (Menu horizontal)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Barra superior em cápsulas integradas
                    </span>
                  </div>
                </button>
              </div>
            </div>

            {/* Cor do app */}
            <div className="space-y-2 pt-2 border-t border-violet-100 dark:border-violet-900/40">
              <strong className="block text-xs font-black text-foreground">Cor do app</strong>
              <p className="text-xs text-muted-foreground">
                Personalize a cor principal da interface. A mudança é aplicada na hora.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {COLOR_THEMES.map((theme) => {
                  const isSelected = selectedTheme === theme.key
                  return (
                    <button
                      key={theme.key}
                      type="button"
                      onClick={() => handleThemeChange(theme.key)}
                      className={cn(
                        'flex items-center gap-2.5 p-2.5 rounded-2xl border text-left transition',
                        isSelected
                          ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 ring-2 ring-violet-500/20'
                          : 'border-violet-100 hover:border-violet-300 dark:border-violet-900/40',
                      )}
                    >
                      <span
                        className="h-6 w-6 rounded-full shrink-0 shadow-xs"
                        style={{ background: theme.previewGradient }}
                      />
                      <span className="text-xs font-black text-foreground truncate">
                        {theme.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* SEÇÃO 3: Opções Avançadas */}
        <div className="rounded-[24px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-violet-100 pb-4 dark:border-violet-900/40">
            <Sparkles className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <div>
              <h2 className="text-base font-black text-foreground">Opções avançadas</h2>
              <p className="text-xs text-muted-foreground">
                Controle a visibilidade e destaque dos seus projetos na rede MudarCurso.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <strong className="block text-xs font-black text-foreground">
                Compartilhar criações na comunidade
              </strong>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Suas criações podem aparecer nos stories e nos assuntos em alta da MudarCurso.
              </p>
              <span className="inline-block text-[11px] font-bold text-violet-700 dark:text-violet-300 pt-1">
                💡 Manter ativo aumenta a visibilidade da sua marca/empresa para outros criadores.
              </span>
            </div>

            <Switch
              checked={shareToCommunity}
              onCheckedChange={setShareToCommunity}
              aria-label="Compartilhar criações na comunidade"
            />
          </div>
        </div>

        {/* SEÇÃO 4: Notificações (onde receber cada aviso) */}
        <div className="rounded-[24px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
          <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-violet-900/40">
            <div className="flex items-center gap-2.5">
              <Bell className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <div>
                <h2 className="text-base font-black text-foreground">Notificações</h2>
                <p className="text-xs text-muted-foreground">
                  Escolha onde receber cada tipo de aviso (app, email, push).
                </p>
              </div>
            </div>

            <Link
              to="/comunidade/notificacoes"
              className="text-xs font-black text-violet-600 hover:underline dark:text-violet-400"
            >
              Ver todas as categorias →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-foreground">🔔 App (In-app)</span>
                <span className="text-[10px] text-muted-foreground">Sino interno de avisos</span>
              </div>
              <Switch checked={notifApp} onCheckedChange={setNotifApp} />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-foreground">✉️ E-mail</span>
                <span className="text-[10px] text-muted-foreground">Resumos e propostas</span>
              </div>
              <Switch checked={notifEmail} onCheckedChange={setNotifEmail} />
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-foreground">📲 Push Navegador</span>
                <span className="text-[10px] text-muted-foreground">Alertas instantâneos</span>
              </div>
              <Switch checked={notifPush} onCheckedChange={setNotifPush} />
            </div>
          </div>
        </div>

        {/* Botão de Salvar Configurações Gerais */}
        <div className="flex items-center justify-end">
          <Button
            type="submit"
            disabled={saving}
            className="rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 px-8 py-3 text-xs font-black text-white shadow-md hover:opacity-95"
          >
            {saving ? (
              <>
                <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                Salvando portfólio…
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Salvar Informações do Portfólio
              </>
            )}
          </Button>
        </div>
      </form>

      {/* SEÇÃO 5: Portfólio de cada Curso (Possibilidade de criar seu portfólio de cada curso) */}
      <div className="rounded-[24px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-4 dark:border-violet-900/40">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <div>
              <h2 className="text-base font-black text-foreground">
                Portfólio por Curso & Entregas Práticas
              </h2>
              <p className="text-xs text-muted-foreground">
                Para cada curso em que você estuda, monte sua seção de trabalhos, entregas e
                projetos.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => handleOpenNewItem()}
            className="rounded-xl bg-violet-600 text-xs font-black text-white shadow-xs hover:bg-violet-700"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar Trabalho
          </Button>
        </div>

        {/* Listagem de seções por curso */}
        <div className="space-y-6">
          {groupedCourses
            .filter((c) => c.items.length > 0)
            .map((c) => (
              <div
                key={c.courseId}
                className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 sm:p-5 bg-violet-50/30 dark:bg-violet-950/10 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {c.courseCover && (
                      <img
                        src={c.courseCover}
                        alt={c.courseTitle}
                        className="h-10 w-16 rounded-lg object-cover shadow-xs"
                      />
                    )}
                    <div>
                      <h3 className="text-sm font-black text-foreground">{c.courseTitle}</h3>
                      <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                        {c.items.length}{' '}
                        {c.items.length === 1 ? 'projeto publicado' : 'projetos publicados'}
                      </span>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenNewItem(c.courseId)}
                    className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" /> Novo no curso
                  </Button>
                </div>

                {/* Grid de Trabalhos do Curso */}
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {c.items.map((item) => {
                    const imgUrl = getPortfolioItemImageUrl(item)
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-violet-100 bg-white p-3 shadow-2xs hover:border-violet-300 transition dark:border-white/5 dark:bg-[#1E1B4B] space-y-2"
                      >
                        {imgUrl && (
                          <img
                            src={imgUrl}
                            alt={item.title}
                            className="h-28 w-full rounded-lg object-cover"
                          />
                        )}
                        <strong className="block text-xs font-black text-foreground line-clamp-1">
                          {item.title}
                        </strong>
                        {item.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t border-violet-100/60 dark:border-white/5">
                          {item.link ? (
                            <a
                              href={item.link}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-black text-violet-600 hover:underline inline-flex items-center gap-1 dark:text-violet-400"
                            >
                              <LinkIcon className="h-3 w-3" /> Ver link
                            </a>
                          ) : (
                            <span className="text-[10px] text-muted-foreground">Sem link</span>
                          )}

                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenEditItem(item)}
                              className="h-7 px-2 text-[11px] font-bold"
                            >
                              Editar
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteItem(item.id)}
                              className="h-7 px-2 text-[11px] font-bold text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}

          {/* Seção Geral */}
          {generalItems.length > 0 && (
            <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-4 sm:p-5 bg-violet-50/30 dark:bg-violet-950/10 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">
                    Projetos Práticos & Autorais
                  </h3>
                  <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                    {generalItems.length} trabalhos
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenNewItem('geral')}
                  className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                >
                  <Plus className="mr-1 h-3.5 w-3.5" /> Adicionar Geral
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {generalItems.map((item) => {
                  const imgUrl = getPortfolioItemImageUrl(item)
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-violet-100 bg-white p-3 shadow-2xs hover:border-violet-300 transition dark:border-white/5 dark:bg-[#1E1B4B] space-y-2"
                    >
                      {imgUrl && (
                        <img
                          src={imgUrl}
                          alt={item.title}
                          className="h-28 w-full rounded-lg object-cover"
                        />
                      )}
                      <strong className="block text-xs font-black text-foreground line-clamp-1">
                        {item.title}
                      </strong>
                      {item.description && (
                        <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-2 border-t border-violet-100/60 dark:border-white/5">
                        {item.link ? (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[10px] font-black text-violet-600 hover:underline inline-flex items-center gap-1 dark:text-violet-400"
                          >
                            <LinkIcon className="h-3 w-3" /> Ver link
                          </a>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">Sem link</span>
                        )}

                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleOpenEditItem(item)}
                            className="h-7 px-2 text-[11px] font-bold"
                          >
                            Editar
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteItem(item.id)}
                            className="h-7 px-2 text-[11px] font-bold text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {items.length === 0 && (
            <div className="text-center p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-900/60 space-y-3">
              <Briefcase className="h-10 w-10 text-muted-foreground mx-auto stroke-1" />
              <strong className="block text-sm font-black text-foreground">
                Nenhum trabalho cadastrado ainda
              </strong>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Adicione seu primeiro trabalho ou entrega de curso para compor a vitrine pública do
                seu portfólio.
              </p>
              <Button
                type="button"
                onClick={() => handleOpenNewItem()}
                className="rounded-xl bg-violet-600 text-xs font-black text-white hover:bg-violet-700"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar Primeiro Trabalho
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de Criação/Edição de Trabalho do Curso */}
      <Dialog open={itemModalOpen} onOpenChange={setItemModalOpen}>
        <DialogContent className="max-w-lg rounded-[26px]">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground">
              {editingItem ? 'Editar Trabalho do Curso' : 'Novo Trabalho no Portfólio'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Vincule a entrega a um curso do seu catálogo com título, imagem e link.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Seleção do Curso */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Curso Vinculado</label>
              <Select
                value={itemCourseId}
                onValueChange={(val) => {
                  setItemCourseId(val)
                  if (val === 'geral') {
                    setItemCourseTitle('Projetos Práticos Gerais')
                  } else {
                    const c = courses.find((course) => course.id === val)
                    setItemCourseTitle(c?.title || '')
                  }
                }}
              >
                <SelectTrigger className="rounded-xl text-xs font-bold">
                  <SelectValue placeholder="Selecione o curso" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="geral">Projetos Práticos Gerais (Sem curso fixo)</SelectItem>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Título do Trabalho */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Título do Trabalho *</label>
              <Input
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="Ex: Manual de Padronização Corporativa"
                className="rounded-xl text-xs font-bold"
              />
            </div>

            {/* Descrição */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Descrição do Projeto</label>
              <Textarea
                value={itemDescription}
                onChange={(e) => setItemDescription(e.target.value)}
                rows={3}
                placeholder="Explique o objetivo, ferramentas utilizadas e os resultados obtidos..."
                className="rounded-xl text-xs font-medium"
              />
            </div>

            {/* Link Externo */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Link do Projeto / Anexo</label>
              <Input
                type="url"
                value={itemLink}
                onChange={(e) => setItemLink(e.target.value)}
                placeholder="https://github.com/..., https://figma.com/..., etc"
                className="rounded-xl text-xs font-bold"
              />
            </div>

            {/* Upload de Imagem do Trabalho */}
            <div className="space-y-1.5 pt-1">
              <label className="text-xs font-black text-foreground">
                Capa / Screenshot da Entrega
              </label>
              <div className="flex items-center gap-3">
                {itemImagePreview && (
                  <img
                    src={itemImagePreview}
                    alt="Prévia"
                    className="h-16 w-24 rounded-lg object-cover border border-violet-100"
                  />
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={generatingItemImage}
                  onClick={handleGenerateItemImage}
                  className="rounded-xl text-xs font-bold shrink-0 gap-1.5 border-fuchsia-200 text-fuchsia-600 hover:bg-fuchsia-50 hover:text-fuchsia-700 dark:border-fuchsia-900/50 dark:text-fuchsia-300"
                >
                  {generatingItemImage ? (
                    <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="h-3.5 w-3.5" />
                  )}
                  Gerar Imagem com IA
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => itemImageInputRef.current?.click()}
                  className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50"
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  {itemImagePreview ? 'Trocar imagem' : 'Enviar imagem'}
                </Button>
                {itemImagePreview && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setItemImageFile(null)
                      setItemImagePreview(null)
                      setRemoveItemImage(true)
                    }}
                    className="rounded-xl text-xs font-bold text-red-500"
                  >
                    Remover
                  </Button>
                )}
                <input
                  ref={itemImageInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) {
                      setItemImageFile(f)
                      setRemoveItemImage(false)
                      setItemImagePreview(URL.createObjectURL(f))
                    }
                  }}
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setItemModalOpen(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={savingItem}
              onClick={handleSaveItem}
              className="rounded-xl bg-violet-600 text-xs font-black text-white hover:bg-violet-700"
            >
              {savingItem ? (
                <>
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Salvando…
                </>
              ) : (
                'Salvar Trabalho'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
