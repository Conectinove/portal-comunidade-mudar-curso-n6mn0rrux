import React, { useEffect, useRef, useState } from 'react'
import {
  Briefcase,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Flame,
  Globe,
  Grid,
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
  Store,
  Tag,
  Trash2,
  Upload,
  User,
  Wand2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  COLOR_THEMES,
  applyColorTheme,
  getStoredColorTheme,
  type ColorThemeKey,
} from '@/lib/accessibility'
import {
  applyMenuLayout,
  deletePortfolioItem,
  getPortfolioByUserId,
  getPortfolioPhotoUrl,
  getStoredMenuLayout,
  listPortfolioItems,
  listUserAvailableCourses,
  resolveCourseTrackIdentity,
  savePortfolio,
  type MenuLayoutPreference,
  type PortfolioItemRecord,
  type PortfolioRecord,
  type TrackVisualIdentity,
} from '@/services/portfolio'
import {
  getUserNotificationPreferences,
  saveUserNotificationPreferences,
} from '@/services/notificationPreferences'
import type { UserRecord } from '@/types/community'
import { cn } from '@/lib/utils'
import {
  PortfolioItemStoreCard,
  PortfolioItemDetailsModal,
} from '@/components/community/PortfolioItemStoreCard'
import { PortfolioItemEditorModal } from '@/components/community/PortfolioItemEditorModal'

export interface PortfolioEditorTabProps {
  user: UserRecord | null
  isPremium: boolean
  isAdmin: boolean
}

export function PortfolioEditorTab({ user, isPremium, isAdmin }: PortfolioEditorTabProps) {
  const canUsePortfolio = isPremium || isAdmin
  const photoInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [portfolio, setPortfolio] = useState<PortfolioRecord | null>(null)
  const [items, setItems] = useState<PortfolioItemRecord[]>([])
  const [courses, setCourses] = useState<
    Array<{ id: string; title: string; slug: string; course_cover?: string; accent_color?: string }>
  >([])

  // Visualização ativa: 'cursos' (organizado por curso com identidade visual) ou 'vitrine' (modo loja completo)
  const [viewMode, setViewMode] = useState<'cursos' | 'vitrine'>('cursos')

  // Curso selecionado na aba de cursos ('todos', 'geral' ou ID do curso)
  const [selectedCourseTab, setSelectedCourseTab] = useState<string>('todos')

  // Filtro de tag no modo vitrine
  const [activeTagFilter, setActiveTagFilter] = useState<string>('todas')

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

  // Modais de Criação / Edição Avançada e Visualização
  const [editorModalOpen, setEditorModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<PortfolioItemRecord | null>(null)
  const [presetCourseId, setPresetCourseId] = useState<string | undefined>(undefined)

  const [detailsModalOpen, setDetailsModalOpen] = useState(false)
  const [selectedItemForDetails, setSelectedItemForDetails] = useState<PortfolioItemRecord | null>(
    null,
  )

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

  const handleThemeChange = (themeKey: ColorThemeKey) => {
    setSelectedTheme(themeKey)
    applyColorTheme(themeKey)
    toast.success(
      `Cor do app atualizada para "${COLOR_THEMES.find((t) => t.key === themeKey)?.name}"!`,
    )
  }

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

  // Abertura dos modais
  const handleOpenNewItem = (presetCourse?: string) => {
    setEditingItem(null)
    setPresetCourseId(presetCourse)
    setEditorModalOpen(true)
  }

  const handleOpenEditItem = (item: PortfolioItemRecord) => {
    setEditingItem(item)
    setPresetCourseId(item.course || undefined)
    setEditorModalOpen(true)
  }

  const handleOpenDetails = (item: PortfolioItemRecord) => {
    setSelectedItemForDetails(item)
    setDetailsModalOpen(true)
  }

  const handleSavedItem = (saved: PortfolioItemRecord, isNew: boolean) => {
    if (isNew) {
      setItems((prev) => [saved, ...prev])
    } else {
      setItems((prev) => prev.map((it) => (it.id === saved.id ? saved : it)))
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

  const copyPublicLink = () => {
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'https://www.mudarcurso.com.br'
    const url = `${origin}/portfolio/${username || portfolio?.username}`
    navigator.clipboard.writeText(url)
    toast.success('Link do seu portfólio copiado para a área de transferência! 📋')
  }

  // Agrupamento por curso com resolução da identidade da trilha
  const groupedCourses = courses.map((course) => {
    const track = resolveCourseTrackIdentity(course.title, course.slug, course.accent_color)
    const courseItems = items.filter(
      (it) => it.course === course.id || (it.course_title && it.course_title === course.title),
    )
    return {
      courseId: course.id,
      courseTitle: course.title,
      courseSlug: course.slug,
      courseCover: course.course_cover,
      accentColor: course.accent_color,
      track,
      items: courseItems,
    }
  })

  // Itens gerais/sem curso
  const generalTrack = resolveCourseTrackIdentity('Geral', '', '#8b5cf6')
  const generalItems = items.filter(
    (it) =>
      !it.course &&
      (!it.course_title ||
        it.course_title.toLowerCase().includes('geral') ||
        !courses.some((c) => c.title === it.course_title)),
  )

  // Cursos filtrados pela aba de cursos
  const displayedCourses =
    selectedCourseTab === 'todos'
      ? groupedCourses
      : groupedCourses.filter((c) => c.courseId === selectedCourseTab)

  // Todas as tags disponíveis no portfólio
  const allTags = Array.from(
    new Set(items.flatMap((it) => (Array.isArray(it.tags) ? it.tags : [])).filter(Boolean)),
  )

  // Itens da vitrine filtrados por tag
  const filteredStoreItems = items.filter((it) => {
    if (activeTagFilter === 'todas') return true
    return Array.isArray(it.tags) && it.tags.includes(activeTagFilter)
  })

  // Quantidade de itens em destaque
  const featuredCount = items.filter((it) => it.is_featured).length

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
            Crie seu Portfólio Profissional por Curso & Vitrine Loja
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Exiba suas entregas práticas organizadas por curso com as cores de cada trilha ou monte
            sua vitrine no estilo loja profissional com preços, PDFs, anexos e embeds sanitizados.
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
              Portfólio Profissional & Vitrine Ativos
            </strong>
            <span className="rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[10px] font-black text-violet-700 dark:text-violet-300">
              PREMIUM
            </span>
            {featuredCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 px-2 py-0.5 text-[10px] font-black text-amber-800 dark:text-amber-300">
                <Flame className="h-2.5 w-2.5 fill-current text-amber-500" />
                {featuredCount} {featuredCount === 1 ? 'destaque' : 'destaques'}
              </span>
            )}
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

      {/* SEÇÃO PRINCIPAL DE PORTFÓLIO & VITRINE */}
      <div className="rounded-[26px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
        {/* Topo com Alternância de Modo (Por Curso vs Vitrine Tipo Loja) + Botão de Adicionar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-violet-100 pb-5 dark:border-violet-900/40">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Layers className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <h2 className="text-lg font-black text-foreground">
                Portfólio Profissional & Vitrine Loja
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Organize seus trabalhos pelas trilhas dos cursos matriculados ou exiba em formato de
              vitrine de produtos/serviços com capas, preços e embeds interativos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Seletor de Modo: Por Curso vs Vitrine Loja */}
            <div className="inline-flex items-center rounded-2xl bg-violet-100/60 p-1 dark:bg-violet-950/40 border border-violet-200/60 dark:border-violet-900/50">
              <button
                type="button"
                onClick={() => setViewMode('cursos')}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition',
                  viewMode === 'cursos'
                    ? 'bg-white text-violet-900 shadow-xs dark:bg-card dark:text-violet-200'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Layers className="h-3.5 w-3.5" />
                Por Curso
              </button>
              <button
                type="button"
                onClick={() => setViewMode('vitrine')}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition',
                  viewMode === 'vitrine'
                    ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Store className="h-3.5 w-3.5" />
                Modo Loja / Vitrine
              </button>
            </div>

            <Button
              type="button"
              onClick={() => handleOpenNewItem()}
              className="rounded-2xl bg-violet-600 text-xs font-black text-white shadow-sm hover:bg-violet-700"
            >
              <Plus className="mr-1.5 h-4 w-4" /> Novo Item no Portfólio
            </Button>
          </div>
        </div>

        {/* 1) MODO POR CURSO: com abas e identidade visual por trilha */}
        {viewMode === 'cursos' && (
          <div className="space-y-6">
            {/* Abas de Navegação Rápida entre os Cursos Matriculados */}
            <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-violet-100/60 dark:border-white/5">
              <button
                type="button"
                onClick={() => setSelectedCourseTab('todos')}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-xs font-black transition',
                  selectedCourseTab === 'todos'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300',
                )}
              >
                Todos os Cursos ({items.length})
              </button>

              {courses.map((course) => {
                const track = resolveCourseTrackIdentity(
                  course.title,
                  course.slug,
                  course.accent_color,
                )
                const count = items.filter(
                  (it) => it.course === course.id || it.course_title === course.title,
                ).length
                const isSelected = selectedCourseTab === course.id
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => setSelectedCourseTab(course.id)}
                    className={cn(
                      'flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-black transition border',
                      isSelected
                        ? 'text-white shadow-xs'
                        : 'border-transparent bg-violet-50/60 text-muted-foreground hover:text-foreground dark:bg-white/5',
                    )}
                    style={{
                      fontFamily: track.fontFamily,
                      borderColor: track.accentColor,
                      backgroundColor: isSelected ? track.accentColor : undefined,
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: track.accentColor }}
                    />
                    <span className="truncate max-w-[180px]">{course.title}</span>
                    <span className="rounded-full bg-black/15 px-1.5 py-0.2 text-[10px]">
                      {count}
                    </span>
                  </button>
                )
              })}

              {generalItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedCourseTab('geral')}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-black transition',
                    selectedCourseTab === 'geral'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300',
                  )}
                >
                  Projetos Gerais ({generalItems.length})
                </button>
              )}
            </div>

            {/* Listagem das Seções de Cursos com a Identidade Visual da Trilha */}
            <div className="space-y-6">
              {displayedCourses.map((c) => {
                const track = c.track
                return (
                  <div
                    key={c.courseId}
                    className="rounded-2xl border p-5 space-y-4 transition shadow-xs"
                    style={{
                      fontFamily: track.fontFamily,
                      borderColor: `${track.accentColor}40`,
                      background: `linear-gradient(135deg, ${track.accentColor}08 0%, transparent 60%)`,
                    }}
                  >
                    {/* Cabeçalho do Curso com Identidade Visual */}
                    <div
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3.5"
                      style={{ borderColor: `${track.accentColor}25` }}
                    >
                      <div className="flex items-center gap-3">
                        {c.courseCover ? (
                          <img
                            src={c.courseCover}
                            alt={c.courseTitle}
                            className="h-11 w-16 rounded-xl object-cover shadow-xs border"
                            style={{ borderColor: track.accentColor }}
                          />
                        ) : (
                          <div
                            className="h-11 w-11 rounded-xl flex items-center justify-center text-white shadow-xs font-black"
                            style={{ backgroundColor: track.accentColor }}
                          >
                            {c.courseTitle.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm sm:text-base font-black text-foreground">
                              {c.courseTitle}
                            </h3>
                            <Badge
                              variant="outline"
                              className={cn('text-[10px] font-black', track.badgeBg)}
                              style={{ borderColor: track.accentColor }}
                            >
                              Trilha {track.name}
                            </Badge>
                          </div>
                          <span
                            className="text-[11px] font-bold block pt-0.5"
                            style={{ color: track.accentColor }}
                          >
                            {c.items.length}{' '}
                            {c.items.length === 1 ? 'item publicado' : 'itens publicados'}
                          </span>
                        </div>
                      </div>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenNewItem(c.courseId)}
                        className="rounded-xl text-xs font-bold shrink-0"
                        style={{ borderColor: `${track.accentColor}60` }}
                      >
                        <Plus className="mr-1 h-3.5 w-3.5" style={{ color: track.accentColor }} />
                        Novo no curso
                      </Button>
                    </div>

                    {/* Grade de Trabalhos do Curso (Estilo Card de Vitrine) */}
                    {c.items.length > 0 ? (
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {c.items.map((item) => (
                          <PortfolioItemStoreCard
                            key={item.id}
                            item={item}
                            track={track}
                            canEdit={true}
                            onEdit={handleOpenEditItem}
                            onDelete={handleDeleteItem}
                            onSelect={handleOpenDetails}
                          />
                        ))}
                      </div>
                    ) : (
                      <div
                        className="rounded-xl border border-dashed p-6 text-center text-muted-foreground text-xs"
                        style={{ borderColor: `${track.accentColor}40` }}
                      >
                        Nenhum trabalho adicionado ainda neste curso.{' '}
                        <button
                          type="button"
                          onClick={() => handleOpenNewItem(c.courseId)}
                          className="font-black underline ml-1"
                          style={{ color: track.accentColor }}
                        >
                          Adicionar primeira entrega
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Seção Geral (se selecionada ou 'todos') */}
              {(selectedCourseTab === 'todos' || selectedCourseTab === 'geral') &&
                generalItems.length > 0 && (
                  <div className="rounded-2xl border border-violet-100 dark:border-violet-900/40 p-5 bg-violet-50/30 dark:bg-violet-950/10 space-y-4">
                    <div className="flex items-center justify-between border-b border-violet-100 pb-3 dark:border-white/5">
                      <div>
                        <h3 className="text-sm font-black text-foreground">
                          Projetos Práticos Gerais & Autorais
                        </h3>
                        <span className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
                          {generalItems.length} trabalhos sem curso específico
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

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {generalItems.map((item) => (
                        <PortfolioItemStoreCard
                          key={item.id}
                          item={item}
                          track={generalTrack}
                          canEdit={true}
                          onEdit={handleOpenEditItem}
                          onDelete={handleDeleteItem}
                          onSelect={handleOpenDetails}
                        />
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </div>
        )}

        {/* 2) MODO VITRINE / LOJA (Grade unificada com filtros, tags, preços e capas) */}
        {viewMode === 'vitrine' && (
          <div className="space-y-6">
            {/* Banner de Apresentação da Vitrine */}
            <div className="rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-pink-600 p-5 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Store className="h-5 w-5 text-pink-200" />
                  <strong className="text-base font-black">
                    Sua Vitrine Comercial & Portfólio Profissional
                  </strong>
                </div>
                <p className="text-xs text-violet-100/90 leading-relaxed max-w-xl">
                  Aqui todos os seus trabalhos aparecem unificados como produtos e serviços da sua
                  loja. Você pode definir preços para contratação direta, adicionar PDFs e
                  incorporar protótipos interativos (Figma/Canva/YouTube).
                </p>
              </div>

              <Button
                type="button"
                onClick={() => handleOpenNewItem()}
                className="rounded-xl bg-white text-violet-900 font-black text-xs hover:bg-violet-50 shadow-sm shrink-0"
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar à Loja
              </Button>
            </div>

            {/* Filtros de Tags da Vitrine */}
            {allTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pb-2">
                <span className="text-xs font-bold text-muted-foreground mr-1 flex items-center gap-1">
                  <Tag className="h-3 w-3" /> Filtrar por:
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTagFilter('todas')}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                    activeTagFilter === 'todas'
                      ? 'bg-violet-600 text-white'
                      : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950 dark:text-violet-300',
                  )}
                >
                  Todas ({items.length})
                </button>
                {allTags.map((tag) => {
                  const count = items.filter(
                    (it) => Array.isArray(it.tags) && it.tags.includes(tag),
                  ).length
                  const isSelected = activeTagFilter === tag
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setActiveTagFilter(tag)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-bold transition',
                        isSelected
                          ? 'bg-violet-600 text-white'
                          : 'bg-violet-50 text-violet-700 hover:bg-violet-100 dark:bg-violet-950 dark:text-violet-300',
                      )}
                    >
                      #{tag} ({count})
                    </button>
                  )
                })}
              </div>
            )}

            {/* Grade de Cards da Loja */}
            {filteredStoreItems.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredStoreItems.map((item) => {
                  const track = resolveCourseTrackIdentity(item.course_title)
                  return (
                    <PortfolioItemStoreCard
                      key={item.id}
                      item={item}
                      track={track}
                      canEdit={true}
                      onEdit={handleOpenEditItem}
                      onDelete={handleDeleteItem}
                      onSelect={handleOpenDetails}
                    />
                  )
                })}
              </div>
            ) : (
              <div className="text-center p-10 rounded-2xl border border-dashed border-violet-200 dark:border-violet-900/60 space-y-3">
                <Store className="h-10 w-10 text-muted-foreground mx-auto stroke-1" />
                <strong className="block text-sm font-black text-foreground">
                  Nenhum item encontrado na vitrine
                </strong>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  {activeTagFilter !== 'todas'
                    ? `Nenhum item com a tag "${activeTagFilter}".`
                    : 'Adicione seu primeiro trabalho ou produto/serviço para compor a sua vitrine profissional.'}
                </p>
                <Button
                  type="button"
                  onClick={() => handleOpenNewItem()}
                  className="rounded-xl bg-violet-600 text-xs font-black text-white hover:bg-violet-700"
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Adicionar Primeiro Item
                </Button>
              </div>
            )}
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

      {/* Formulário Principal de Configurações do Perfil Profissional */}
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

        {/* SEÇÃO 3: Opções Avançadas de Visibilidade */}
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

      {/* Modal de Criação / Edição de Item da Vitrine (Suporte a Embed, PDF, Anexos, Post) */}
      {portfolio && (
        <PortfolioItemEditorModal
          open={editorModalOpen}
          onOpenChange={setEditorModalOpen}
          portfolioId={portfolio.id}
          courses={courses}
          editingItem={editingItem}
          presetCourseId={presetCourseId}
          onSaved={handleSavedItem}
        />
      )}

      {/* Modal de Visualização Completa de Item da Vitrine / Loja */}
      <PortfolioItemDetailsModal
        item={selectedItemForDetails}
        open={detailsModalOpen}
        onOpenChange={setDetailsModalOpen}
        track={
          selectedItemForDetails
            ? resolveCourseTrackIdentity(selectedItemForDetails.course_title)
            : undefined
        }
        canEdit={true}
        onEdit={(it) => {
          setDetailsModalOpen(false)
          handleOpenEditItem(it)
        }}
      />
    </div>
  )
}
