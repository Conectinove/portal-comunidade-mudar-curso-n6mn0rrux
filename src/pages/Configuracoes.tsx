import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useRef } from 'react'
import {
  BellRing,
  Camera,
  Check,
  CheckCircle2,
  Clipboard,
  Cloud,
  Copy,
  ExternalLink,
  Laptop,
  LoaderCircle,
  Mail,
  MessageSquare,
  Palette,
  Phone,
  PlugZap,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Eye,
  Type,
  Upload,
  User,
} from 'lucide-react'
import { toast } from 'sonner'

import { AdvancedIntegrationsSection } from '@/components/community/AdvancedIntegrationsSection'
import { MemberAvatar } from '@/components/community/CommunityUI'
import { SuriIntegrationSettingsPanel } from '@/components/admin/SuriIntegrationSettingsPanel'
import { AdminAssistenteWhatsAppSection } from '@/components/admin/AdminAssistenteWhatsAppSection'
import { EdicaoAvancadaPortalModal } from '@/components/admin/EdicaoAvancadaPortalModal'
import { AdvancedIntegrationsGroupSection } from '@/components/admin/AdvancedIntegrationsGroupSection'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { EdicaoAvancadaCentralModal } from '@/components/central/EdicaoAvancadaCentralModal'
import { EdicaoAvancadaPlaybookModal } from '@/components/classroom/EdicaoAvancadaPlaybookModal'
import { EdicaoAvancadaMagicAuthorModal } from '@/components/classroom/EdicaoAvancadaMagicAuthorModal'
import { EdicaoAvancadaPainelComunidadeModal } from '@/components/community/EdicaoAvancadaPainelComunidadeModal'
import { PwaInstallButton } from '@/components/pwa/PwaInstallButton'
import {
  getPlaybookPanelConfig,
  DEFAULT_PLAYBOOK_PANEL_CONFIG,
} from '@/services/playbookConfigService'
import {
  getMagicAuthorAdvancedConfig,
  DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
} from '@/services/magicAuthorConfigService'
import {
  getCommunityPanelConfig,
  saveCommunityPanelConfig,
  DEFAULT_COMMUNITY_PANEL_CONFIG,
} from '@/services/communityPanelService'
import {
  getCentralCustomizationConfig,
  DEFAULT_CENTRAL_CUSTOMIZATION,
  type CentralCustomizationConfig,
} from '@/services/centralCustomizationService'
import {
  Sliders,
  Sparkles as SparklesIcon,
  Bot,
  Layers,
  Shield,
  Palette as PaletteIcon,
  Printer,
  ChevronRight,
  BookOpen,
} from 'lucide-react'
import { ThemeCustomizer } from '@/components/common/ThemeCustomizer'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { PageHeader, Surface } from '@/components/community/CommunityUI'
import { BrandLogo } from '@/components/common/BrandLogo'
import { BRAND_SEASONAL_CONFIG, type BrandGlowTone } from '@/config/brandTheme'
import { useAuth } from '@/contexts/AuthContext'
import {
  getPushPermission,
  isPushEnabledByUser,
  isPushSupported,
  requestPushPermission,
  setPushEnabledByUser,
  showPushNotification,
} from '@/lib/pushNotifications'
import { cn } from '@/lib/utils'
import { getSettings, saveSettings, updateUserPhone } from '@/services/community'
import type { UserSettingsRecord } from '@/types/community'
import {
  COLOR_THEMES,
  FONT_SIZES,
  applyColorTheme,
  applyFontSize,
  getStoredColorTheme,
  getStoredFontSize,
  type ColorThemeKey,
  type FontSizeKey,
} from '@/lib/accessibility'
import { AccessibilityQuickControl } from '@/components/common/AccessibilityQuickControl'
import { UserNotificationSettingsCard } from '@/components/community/UserNotificationSettingsCard'

const accents: Array<{
  key: UserSettingsRecord['accent']
  label: string
  gradient: string
  from: string
  to: string
}> = [
  {
    key: 'violeta',
    label: 'Violeta',
    gradient: 'linear-gradient(135deg,#a855f7,#ec4899)',
    from: '#a855f7',
    to: '#ec4899',
  },
  {
    key: 'rosa',
    label: 'Rosa',
    gradient: 'linear-gradient(135deg,#ec4899,#fb7185)',
    from: '#ec4899',
    to: '#fb7185',
  },
  {
    key: 'oceano',
    label: 'Oceano',
    gradient: 'linear-gradient(135deg,#0ea5e9,#6366f1)',
    from: '#0ea5e9',
    to: '#6366f1',
  },
]
const integrations = [
  {
    name: 'Google Agenda',
    description: 'Organize eventos da comunidade no seu calendário.',
    icon: '📅',
  },
  { name: 'Notion', description: 'Leve suas metas e recomendações para seu espaço.', icon: '📝' },
  { name: 'Spotify', description: 'Encontre playlists para suas sessões de estudo.', icon: '🎧' },
]

export default function Configuracoes() {
  const { user } = useAuth()
  const [settings, setSettings] = useState({
    notify_feed: true,
    notify_events: true,
    notify_weekly_report: true,
    notify_event_broadcast: true,
    notify_event_reminder_24h: true,
    notify_whatsapp: false,
    accent: 'violeta' as UserSettingsRecord['accent'],
  })
  const [phoneInput, setPhoneInput] = useState('')
  const [savingPhone, setSavingPhone] = useState(false)
  const [pushEnabled, setPushEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [seasonalGlowTone, setSeasonalGlowTone] = useState<BrandGlowTone>(() => {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem('mc_brand_glow_tone')
      if (stored === 'pink' || stored === 'rosa') return 'pink'
      if (stored === 'violet') return 'violet'
    }
    return BRAND_SEASONAL_CONFIG.enabled ? BRAND_SEASONAL_CONFIG.glowTone : 'violet'
  })

  // Foto de Perfil com upload instantâneo e refreshUser
  const { refreshUser } = useAuth()
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [savingAvatar, setSavingAvatar] = useState(false)

  // Modais de Edição Avançada do Portal & Atalhos Master
  const [portalModalOpen, setPortalModalOpen] = useState(false)
  const [centralModalOpen, setCentralModalOpen] = useState(false)
  const [playbookModalOpen, setPlaybookModalOpen] = useState(false)
  const [magicAuthorModalOpen, setMagicAuthorModalOpen] = useState(false)
  const [comunidadePainelModalOpen, setComunidadePainelModalOpen] = useState(false)

  // Estados dos configs para os modais existentes
  const [centralConfig, setCentralConfig] = useState<CentralCustomizationConfig>(
    DEFAULT_CENTRAL_CUSTOMIZATION,
  )
  const [playbookConfig, setPlaybookConfig] = useState(DEFAULT_PLAYBOOK_PANEL_CONFIG)
  const [magicAuthorConfig, setMagicAuthorConfig] = useState(DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG)
  const [comunidadePainelConfig, setComunidadePainelConfig] = useState(
    DEFAULT_COMMUNITY_PANEL_CONFIG,
  )

  // Acessibilidade: Esquema de Cores e Tamanho de Fonte
  const [colorTheme, setColorTheme] = useState<ColorThemeKey>(() => getStoredColorTheme())
  const [fontSize, setFontSize] = useState<FontSizeKey>(() => getStoredFontSize())

  useEffect(() => {
    setPushEnabled(isPushEnabledByUser())
    if (user?.role === 'admin_master') {
      getPlaybookPanelConfig()
        .then(setPlaybookConfig)
        .catch(() => {})
      getMagicAuthorAdvancedConfig()
        .then(setMagicAuthorConfig)
        .catch(() => {})
      getCommunityPanelConfig()
        .then(setComunidadePainelConfig)
        .catch(() => {})
      getCentralCustomizationConfig()
        .then(setCentralConfig)
        .catch(() => {})
    }
  }, [user?.role])

  useEffect(() => {
    if (user?.phone) {
      setPhoneInput(formatBrazilianPhone(user.phone))
    }
  }, [user?.phone])

  useEffect(() => {
    getSettings()
      .then((value) => {
        if (value) {
          setSettings({
            notify_feed: value.notify_feed ?? true,
            notify_events: value.notify_events ?? true,
            notify_weekly_report: value.notify_weekly_report ?? true,
            notify_event_broadcast: value.notify_event_broadcast ?? true,
            notify_event_reminder_24h: value.notify_event_reminder_24h ?? true,
            notify_whatsapp: value.notify_whatsapp ?? false,
            accent: value.accent || 'violeta',
          })
          if (value.brand_glow_tone) {
            setSeasonalGlowTone(value.brand_glow_tone)
            if (typeof window !== 'undefined') {
              window.localStorage.setItem('mc_brand_glow_tone', value.brand_glow_tone)
            }
          }
          if (typeof value.push_enabled === 'boolean') {
            setPushEnabled(value.push_enabled)
            setPushEnabledByUser(value.push_enabled)
          }
          if (value.color_theme) {
            setColorTheme(value.color_theme as ColorThemeKey)
            applyColorTheme(value.color_theme as ColorThemeKey)
          }
          if (value.font_size) {
            setFontSize(value.font_size as FontSizeKey)
            applyFontSize(value.font_size as FontSizeKey)
          }
        }
      })
      .catch(() => toast.error('Não foi possível carregar suas preferências.'))
      .finally(() => setLoading(false))
  }, [])

  function formatBrazilianPhone(val: string) {
    const digits = val.replace(/\D/g, '')
    if (!digits) return ''
    // Retira código 55 se estiver no início para exibição amigável
    const local = digits.startsWith('55') && digits.length > 10 ? digits.slice(2) : digits
    if (local.length <= 2) return `(${local}`
    if (local.length <= 7) return `(${local.slice(0, 2)}) ${local.slice(2)}`
    if (local.length <= 11)
      return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatBrazilianPhone(e.target.value)
    setPhoneInput(formatted)
  }

  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validMimes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validMimes.includes(file.type)) {
      toast.error('Formato não suportado. Por favor, utilize uma imagem JPEG, PNG ou WebP.')
      return
    }
    const maxSizeBytes = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSizeBytes) {
      toast.error('A imagem excede o limite de 5MB.')
      return
    }

    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
    toast.info('Prévia carregada! Clique em "Salvar foto" para atualizar seu perfil.')
  }

  const handleSaveAvatar = async () => {
    if (!avatarFile) {
      toast.error('Nenhum arquivo de imagem selecionado.')
      return
    }
    setSavingAvatar(true)
    try {
      const { updateUserProfile } = await import('@/services/community')
      await updateUserProfile({ avatar: avatarFile })
      await refreshUser()
      setAvatarFile(null)
      toast.success('Foto de perfil atualizada com sucesso!')
    } catch (err: any) {
      console.error('Erro ao atualizar foto de perfil:', err)
      toast.error(err?.message || 'Não foi possível salvar a foto de perfil.')
    } finally {
      setSavingAvatar(false)
    }
  }

  const handleCancelAvatar = () => {
    setAvatarFile(null)
    setAvatarPreview(null)
    if (avatarInputRef.current) {
      avatarInputRef.current.value = ''
    }
  }

  const handleSavePhone = async () => {
    const raw = phoneInput.replace(/\D/g, '')
    if (raw && (raw.length < 10 || raw.length > 13)) {
      toast.error('Informe um número de celular válido com DDD (ex: (11) 98765-4321).')
      return
    }
    setSavingPhone(true)
    try {
      await updateUserPhone(phoneInput)
      toast.success('Número de WhatsApp salvo com sucesso!')
    } catch {
      toast.error('Não foi possível atualizar o número de celular.')
    } finally {
      setSavingPhone(false)
    }
  }
  useEffect(() => {
    const selected = accents.find((item) => item.key === settings.accent)!
    document.documentElement.style.setProperty('--accent-from', selected.from)
    document.documentElement.style.setProperty('--accent-to', selected.to)
    localStorage.setItem('comunidade-accent', settings.accent)
  }, [settings.accent])
  useEffect(() => {
    if (!location.hash) return
    window.setTimeout(
      () =>
        document
          .querySelector(location.hash)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      150,
    )
  }, [])

  const persist = async (next = settings) => {
    setSaving(true)
    try {
      await saveSettings({
        ...next,
        brand_glow_tone:
          seasonalGlowTone === 'pink' || seasonalGlowTone === 'rosa' ? 'pink' : 'violet',
        push_enabled: pushEnabled,
        color_theme: colorTheme,
        font_size: fontSize,
      })
      toast.success('Preferências salvas com sucesso!')
    } catch {
      toast.error('Não foi possível salvar suas preferências.')
    } finally {
      setSaving(false)
    }
  }
  const update = (
    key:
      | 'notify_feed'
      | 'notify_events'
      | 'notify_weekly_report'
      | 'notify_event_broadcast'
      | 'notify_event_reminder_24h'
      | 'notify_whatsapp',
    value: boolean,
  ) => {
    if (key === 'notify_whatsapp' && value && !phoneInput.trim()) {
      toast.info('Para ativar notificações por WhatsApp, cadastre seu número de celular primeiro.')
    }
    const next = { ...settings, [key]: value }
    setSettings(next)
    void persist(next)
  }

  const handleTogglePush = async (checked: boolean) => {
    if (!isPushSupported()) {
      toast.error('Seu navegador não suporta a Notifications API.')
      return
    }

    if (checked) {
      if (Notification.permission === 'denied') {
        toast.error(
          'Permissão de notificação bloqueada no navegador. Habilite nas configurações do site no seu navegador.',
        )
        return
      }
      const granted = await requestPushPermission()
      if (granted) {
        setPushEnabled(true)
        showPushNotification('Notificações no navegador ativadas! 🚀', {
          body: 'Você receberá avisos sobre menções e novos eventos em tempo real.',
        })
        try {
          await saveSettings({ push_enabled: true })
        } catch {
          /* fallback */
        }
        toast.success('Notificações push ativadas e salvas com sucesso!')
      } else {
        toast.info('Permissão para notificações não foi concedida.')
        setPushEnabled(false)
      }
    } else {
      setPushEnabledByUser(false)
      setPushEnabled(false)
      try {
        await saveSettings({ push_enabled: false })
      } catch {
        /* fallback */
      }
      toast.info('Notificações push no navegador desativadas e salvas.')
    }
  }
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/comunidade/membros?perfil=${user?.id}`,
      )
      toast.success('Link copiado!')
    } catch {
      toast.error('Não foi possível copiar o link.')
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <PageHeader
        eyebrow="DO SEU JEITO"
        title="Configurações"
        description="Ajuste notificações, cores e conexões para deixar a Comunidade MudarCurso com a sua cara."
      />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <div className="settings-grid">
          {/* SEÇÃO FOTO DE PERFIL */}
          <Surface
            id="foto-perfil"
            className="settings-card settings-wide border-violet-100 dark:border-violet-900/60 shadow-xs"
          >
            <div className="settings-title">
              <Camera className="text-violet-600 dark:text-violet-400" />
              <div>
                <h2>Foto de Perfil</h2>
                <p>Personalize seu avatar visível na comunidade, salas de aula e ranking.</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
              <div className="relative">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Pré-visualização da foto"
                    className="h-24 w-24 rounded-full object-cover ring-4 ring-violet-500 shadow-md"
                  />
                ) : (
                  <MemberAvatar user={user} size="lg" />
                )}
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-white shadow-md hover:bg-violet-700 transition"
                  title="Selecionar foto de perfil"
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2 text-center sm:text-left flex-1">
                <div>
                  <strong className="block text-sm font-black text-foreground">
                    {user?.name || user?.username || 'Aluno MudarCurso'}
                  </strong>
                  <span className="text-xs text-muted-foreground block">
                    Formatos aceitos: JPG, PNG ou WebP. Tamanho máximo: 5MB.
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => avatarInputRef.current?.click()}
                    className="rounded-xl border-violet-200 text-xs font-bold hover:bg-violet-50 dark:border-violet-800"
                  >
                    <Upload className="mr-1.5 h-3.5 w-3.5" /> Escolher nova foto
                  </Button>

                  {avatarFile && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        disabled={savingAvatar}
                        onClick={handleSaveAvatar}
                        className="rounded-xl bg-violet-600 text-white text-xs font-black hover:bg-violet-700 shadow-xs"
                      >
                        {savingAvatar ? (
                          <>
                            <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            Salvando...
                          </>
                        ) : (
                          <>
                            <Check className="mr-1.5 h-3.5 w-3.5" />
                            Salvar foto
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleCancelAvatar}
                        className="rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        Cancelar
                      </Button>
                    </>
                  )}
                </div>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarFileSelect}
                  className="hidden"
                />
              </div>
            </div>
          </Surface>

          {/* ========================================================================= */}
          {/* CATEGORIA 1: IDENTIDADE & MARCA */}
          {/* ========================================================================= */}
          <div className="settings-wide pt-2 pb-1 border-b border-border/80 flex items-center gap-2">
            <Palette className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                Identidade & Marca
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Foto de perfil, logotipo oficial, modo lançamento e opções de brilho interativo.
              </p>
            </div>
          </div>

          {/* SEÇÃO VISUAL: IDENTIDADE DA MARCA & VARIAÇÃO SAZONAL DO GLOW */}
          <Surface id="sazonalidade" className="settings-card settings-wide">
            <div className="settings-title">
              <Sparkles className="text-pink-500" />
              <div>
                <h2>Variação Sazonal da Logo (Modo Lançamento)</h2>
                <p>
                  Alterne entre o brilho/glow clássico violeta e o tom rosa sutil para períodos de
                  lançamento de novas turmas e campanhas do Planner 360.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl border border-violet-100 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/60 via-purple-50/40 to-pink-50/60 dark:from-violet-950/20 dark:to-pink-950/20">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-background border shadow-xs">
                    <BrandLogo
                      variant="horizontal"
                      size="sm"
                      interactive={true}
                      glowTone={seasonalGlowTone}
                    />
                  </div>
                  <div className="text-xs">
                    <strong className="block text-foreground font-black">
                      Prévia do Glow Interativo
                    </strong>
                    <span className="text-muted-foreground text-[11px]">
                      Passe o cursor sobre a logo para conferir o brilho em tom{' '}
                      {seasonalGlowTone === 'pink' ? 'Rosa Lançamento' : 'Violeta Padrão'}.
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={seasonalGlowTone === 'violet' ? 'default' : 'outline'}
                    onClick={async () => {
                      setSeasonalGlowTone('violet')
                      if (typeof window !== 'undefined') {
                        window.localStorage.setItem('mc_brand_glow_tone', 'violet')
                      }
                      try {
                        await saveSettings({ brand_glow_tone: 'violet' })
                        toast.success('Glow violeta padrão salvo e ativado!')
                      } catch {
                        toast.success('Glow violeta padrão ativado localmente!')
                      }
                    }}
                    className={cn(
                      'rounded-xl text-xs font-black h-8 px-3.5',
                      seasonalGlowTone === 'violet' && 'bg-violet-600 text-white shadow-xs',
                    )}
                  >
                    Violeta (Padrão)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={seasonalGlowTone === 'pink' ? 'default' : 'outline'}
                    onClick={async () => {
                      setSeasonalGlowTone('pink')
                      if (typeof window !== 'undefined') {
                        window.localStorage.setItem('mc_brand_glow_tone', 'pink')
                      }
                      try {
                        await saveSettings({ brand_glow_tone: 'pink' })
                        toast.success('Modo Lançamento (Glow Rosa) salvo e ativado!')
                      } catch {
                        toast.success('Modo Lançamento (Glow Rosa) ativado localmente!')
                      }
                    }}
                    className={cn(
                      'rounded-xl text-xs font-black h-8 px-3.5',
                      seasonalGlowTone === 'pink' &&
                        'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-xs border-0',
                    )}
                  >
                    Rosa (Lançamento) 🚀
                  </Button>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground leading-relaxed px-1">
                💡 <strong>Dica operacional:</strong> A ativação sazonal pode ser configurada de
                forma permanente ou programada por período no arquivo{' '}
                <code>src/config/brandTheme.ts</code> (variável <code>BRAND_SEASONAL_CONFIG</code>).
                Certificados e carteirinhas oficiais de alunos permanecem sempre estáticos sem glow.
              </p>
            </div>
          </Surface>

          <Surface id="preferencias" className="settings-card">
            <div className="settings-title">
              <SlidersHorizontal />
              <div>
                <h2>Preferências</h2>
                <p>Escolha quais novidades quer acompanhar.</p>
              </div>
            </div>

            <div className="p-3 my-2 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 flex items-center justify-between gap-3">
              <div className="text-xs">
                <strong className="block text-foreground font-black">
                  📬 Central de Tipos de Notificações
                </strong>
                <span className="text-muted-foreground text-[11px]">
                  Configuração detalhada por categoria (Aprendizado, Fórum, Conquistas, etc).
                </span>
              </div>
              <Button
                asChild
                size="sm"
                className="gradient-button h-8 text-xs font-black rounded-xl"
              >
                <Link to="/comunidade/notificacoes">Abrir Central</Link>
              </Button>
            </div>

            <div className="settings-rows">
              <label>
                <span>
                  <BellRing />
                  <span>
                    <strong>Atividades do Feed</strong>
                    <small>Curtidas, comentários e novas publicações.</small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_feed}
                  onCheckedChange={(value) => update('notify_feed', value)}
                />
              </label>
              <label>
                <span>
                  <Cloud />
                  <span>
                    <strong>Lembretes e alertas de eventos</strong>
                    <small>Alertas no portal para lives e workshops agendados.</small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_events}
                  onCheckedChange={(value) => update('notify_events', value)}
                />
              </label>
              <label>
                <span>
                  <Sparkles className="text-amber-500" />
                  <span>
                    <strong>Lembrete de evento 24h antes por e-mail</strong>
                    <small>
                      Receba um lembrete automático oficial 24h antes de qualquer live ou workshop
                      em que você tenha confirmado presença.
                    </small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_event_reminder_24h}
                  onCheckedChange={(value) => update('notify_event_reminder_24h', value)}
                />
              </label>
              <label>
                <span>
                  <Sparkles className="text-violet-500" />
                  <span>
                    <strong>Divulgação de eventos por e-mail</strong>
                    <small>
                      Receba convites prioritários para novas lives e workshops caso já tenha
                      participado de eventos anteriores.
                    </small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_event_broadcast}
                  onCheckedChange={(value) => update('notify_event_broadcast', value)}
                />
              </label>
              <label>
                <span>
                  <Sparkles className="text-pink-500" />
                  <span>
                    <strong>Relatório semanal de progresso por e-mail</strong>
                    <small>
                      Resumo toda segunda-feira com suas aulas concluídas, XP, ofensiva e ranking.
                    </small>
                  </span>
                </span>
                <Switch
                  checked={settings.notify_weekly_report}
                  onCheckedChange={(value) => update('notify_weekly_report', value)}
                />
              </label>
              <label>
                <span>
                  <Laptop className="text-pink-500" />
                  <span>
                    <strong>Notificações no Navegador (Web Push)</strong>
                    <small>
                      Receba alertas em tempo real para convites de amizade, duelos de XP, convites
                      de grupos privados, menções e novos eventos.
                    </small>
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={pushEnabled}
                    onCheckedChange={(value) => void handleTogglePush(value)}
                  />
                </div>
              </label>

              {/* Bloco explicativo com os 3 estados de permissão do navegador */}
              {isPushSupported() && (
                <div className="mt-2 p-3 rounded-xl border text-xs">
                  {getPushPermission() === 'default' && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-violet-50/60 dark:bg-violet-950/20 p-2.5 rounded-lg border border-violet-200/50">
                      <div className="space-y-0.5">
                        <strong className="text-[11px] text-violet-800 dark:text-violet-300 block font-bold">
                          Permissão do Navegador: Pendente
                        </strong>
                        <p className="text-[10px] text-muted-foreground">
                          Clique abaixo para solicitar autorização de envio diretamente ao seu
                          navegador.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => void handleTogglePush(true)}
                        className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold h-8 shrink-0"
                      >
                        Ativar notificações push
                      </Button>
                    </div>
                  )}

                  {getPushPermission() === 'granted' && (
                    <div className="flex items-center justify-between gap-3 bg-emerald-50/60 dark:bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-200/50">
                      <div className="space-y-0.5">
                        <strong className="text-[11px] text-emerald-800 dark:text-emerald-300 block font-bold">
                          ✓ Permissão Concedida (Navegador Autorizado)
                        </strong>
                        <p className="text-[10px] text-muted-foreground">
                          Seu navegador está configurado para receber notificações em tempo real.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleTogglePush(false)}
                        className="text-xs h-7 rounded-lg text-muted-foreground hover:text-rose-500"
                      >
                        Desativar
                      </Button>
                    </div>
                  )}

                  {getPushPermission() === 'denied' && (
                    <div className="space-y-1 bg-amber-50/60 dark:bg-amber-950/20 p-2.5 rounded-lg border border-amber-200/50">
                      <strong className="text-[11px] text-amber-900 dark:text-amber-300 block font-bold">
                        ⚠️ Permissão Bloqueada pelo Navegador
                      </strong>
                      <p className="text-[10px] text-muted-foreground leading-relaxed">
                        As notificações foram bloqueadas nas permissões deste site. Para reativar,
                        clique no cadeado ao lado do endereço do site na barra do navegador, mude a
                        permissão de &ldquo;Notificações&rdquo; para &ldquo;Permitir&rdquo; e
                        recarregue a página.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Surface>
          {/* SEÇÃO: INSTALAR APLICATIVO NO CELULAR (PWA) */}
          <div className="settings-wide">
            <PwaInstallButton variant="card" showWhenInstalled={true} />
          </div>

          {/* NOVA SEÇÃO: NOTIFICAÇÕES WHATSAPP */}
          <Surface id="whatsapp" className="settings-card settings-wide">
            <div className="settings-title">
              <MessageSquare className="text-emerald-500" />
              <div>
                <h2>Notificações por WhatsApp</h2>
                <p>Receba avisos instantâneos e lembretes direto no seu celular via WATI.</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      Opt-in Seguro e Resiliente
                    </span>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Lembretes 24h antes de eventos ao vivo, convites de grupos de estudo, conexões
                      de amigos e confirmação de matrícula no curso SERPRÓ.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <label
                      htmlFor="toggle-whatsapp"
                      className="text-xs font-black text-foreground cursor-pointer"
                    >
                      {settings.notify_whatsapp ? 'Ativado' : 'Desativado'}
                    </label>
                    <Switch
                      id="toggle-whatsapp"
                      checked={settings.notify_whatsapp}
                      onCheckedChange={(value) => update('notify_whatsapp', value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2 space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" />
                    Número do seu WhatsApp (com DDD)
                  </label>
                  <Input
                    type="tel"
                    value={phoneInput}
                    onChange={handlePhoneChange}
                    placeholder="(69) 99268-6170"
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[11px] text-muted-foreground block">
                    Utilizamos formato padrão brasileiro com DDD. Apenas notificações essenciais de
                    estudo.
                  </span>
                </div>

                <div>
                  <Button
                    onClick={() => void handleSavePhone()}
                    disabled={savingPhone}
                    variant="outline"
                    className="w-full rounded-xl text-xs font-black border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 dark:border-emerald-800 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                  >
                    {savingPhone ? (
                      <>
                        <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Salvando…
                      </>
                    ) : (
                      'Salvar Celular'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </Surface>

          {/* ========================================================================= */}
          {/* CATEGORIA 2: ACESSIBILIDADE, APARÊNCIA & COMUNICAÇÃO PESSOAL */}
          {/* ========================================================================= */}
          <div className="settings-wide pt-4 pb-1 border-b border-border/80 flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                Experiência & Comunicação Pessoal
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Preferências de alertas, tema claro/escuro, escala tipográfica e canais diretos.
              </p>
            </div>
          </div>

          {/* NOVA SEÇÃO: CONFIGURAÇÕES DE NOTIFICAÇÕES PESSOAIS (COMENTÁRIOS, CURTIDAS, RESPOSTAS) */}
          <div className="settings-wide">
            <UserNotificationSettingsCard />
          </div>

          {/* SEÇÃO PRINCIPAL DE TEMA & APARÊNCIA */}
          <Surface
            id="aparencia-tema"
            className="settings-card settings-wide border-violet-200/80 dark:border-violet-800/60 shadow-md"
          >
            <div className="settings-title">
              <Palette className="text-[#6B03ED] dark:text-violet-400" />
              <div>
                <h2>Aparência & Tema do Portal</h2>
                <p>
                  Escolha entre os modos Claro, Escuro ou Sistema (sincronizado automaticamente com
                  o seu dispositivo) e selecione a cor de destaque da sua experiência.
                </p>
              </div>
            </div>

            <div className="pt-2">
              <ThemeCustomizer variant="inline" />
            </div>
          </Surface>

          {/* SEÇÃO PRINCIPAL DE ACESSIBILIDADE */}
          <Surface
            id="acessibilidade"
            className="settings-card settings-wide border-violet-200/80 dark:border-violet-800/60 shadow-md"
          >
            <div className="settings-title">
              <Eye className="text-[#6B03ED] dark:text-violet-400" />
              <div>
                <h2>Centro de Acessibilidade & Visual</h2>
                <p>
                  Esquemas de cores, escala tipográfica e recursos avançados de acessibilidade em
                  todo o portal.
                </p>
              </div>
            </div>

            <div className="p-3 my-2 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-100 dark:border-violet-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs">
                <strong className="block text-foreground font-black">
                  ♿ Centro de Acessibilidade Avançado
                </strong>
                <span className="text-muted-foreground text-[11px]">
                  Alto contraste, redução de movimento, fonte para dislexia, filtros para
                  daltonismo, cursor ampliado e leitor de tela.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <AccessibilityQuickControl />
                <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300">
                  Abrir painel
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
              {/* 1. Cola Esquema de Cores */}
              <div className="space-y-3 p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center gap-2">
                  <Palette className="h-4 w-4 text-[#6B03ED] dark:text-violet-400" />
                  <div>
                    <strong className="block text-xs font-black text-foreground uppercase tracking-wider">
                      Esquema de Cores de Destaque
                    </strong>
                    <span className="text-[11px] text-muted-foreground">
                      Reestiliza o portal globalmente (acentos, botões, links e destaques).
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-2 gap-2.5 pt-1">
                  {COLOR_THEMES.map((theme) => {
                    const active = colorTheme === theme.key
                    return (
                      <button
                        key={theme.key}
                        type="button"
                        onClick={async () => {
                          setColorTheme(theme.key)
                          applyColorTheme(theme.key)
                          try {
                            await saveSettings({ color_theme: theme.key })
                          } catch {
                            /* fallback */
                          }
                          toast.success(
                            `Esquema de cores alterado para ${theme.name} e salvo com sucesso!`,
                          )
                        }}
                        className={cn(
                          'flex items-center gap-2.5 p-3 rounded-xl border text-left transition relative',
                          active
                            ? 'border-[#6B03ED] bg-white dark:bg-card text-foreground font-black shadow-xs ring-2 ring-[#6B03ED]/30'
                            : 'border-border bg-card/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                        )}
                      >
                        <span
                          className="h-6 w-6 rounded-lg shadow-xs shrink-0 grid place-items-center text-white"
                          style={{ background: theme.previewGradient }}
                        >
                          {active && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <strong className="block text-xs truncate">
                            {theme.name.split(' (')[0]}
                          </strong>
                          <span className="block text-[10px] text-muted-foreground truncate">
                            {theme.primaryHex}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 2. Aumento de Fonte para Acessibilidade */}
              <div className="space-y-3 p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-[#6B03ED] dark:text-violet-400" />
                  <div>
                    <strong className="block text-xs font-black text-foreground uppercase tracking-wider">
                      Aumento de Fonte para Acessibilidade
                    </strong>
                    <span className="text-[11px] text-muted-foreground">
                      Escala relativa em 3 níveis (100%, 112% e 125%) aplicada no root.
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {FONT_SIZES.map((f) => {
                    const active = fontSize === f.key
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={async () => {
                          setFontSize(f.key)
                          applyFontSize(f.key)
                          try {
                            await saveSettings({ font_size: f.key })
                          } catch {
                            /* fallback */
                          }
                          toast.success(
                            `Tamanho de texto definido para ${f.label} e salvo com sucesso!`,
                          )
                        }}
                        className={cn(
                          'flex flex-col items-center justify-center p-3 rounded-xl border text-center transition min-h-[58px]',
                          active
                            ? 'border-[#6B03ED] bg-[#6B03ED] text-white font-black shadow-md'
                            : 'border-border bg-card/60 text-muted-foreground font-bold hover:bg-muted/60 hover:text-foreground',
                        )}
                      >
                        <span className="text-xs">{f.label.split(' (')[0]}</span>
                        <span
                          className={cn(
                            'text-[11px] font-black',
                            active ? 'text-violet-100' : 'text-foreground',
                          )}
                        >
                          {f.percentage}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed pt-1">
                  👁️ O aumento da letra facilita a leitura em monitores grandes e celulares com tela
                  reduzida.
                </p>
              </div>
            </div>
          </Surface>
          {/* ========================================================================= */}
          {/* CATEGORIA 3: PAINÉIS DE GESTÃO DO ADMIN MASTER */}
          {/* ========================================================================= */}
          {user?.role === 'admin_master' && (
            <div className="settings-wide pt-4 pb-1 border-b border-purple-200 dark:border-purple-900/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-purple-900 dark:text-purple-300">
                    Painéis de Gestão Master
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Atalhos organizados com consistência visual para edição e controle de todo o
                    portal.
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-purple-600 text-white shadow-xs">
                Acesso Master Exclusivo
              </span>
            </div>
          )}

          {/* CARD DE DESTAQUE VIOLETA: EDIÇÃO AVANÇADA DO PORTAL */}
          {user?.role === 'admin_master' && (
            <Surface
              id="edicao-avancada-portal"
              className="settings-card settings-wide border-2 border-purple-500/50 bg-gradient-to-br from-purple-50/70 via-background to-violet-50/40 dark:from-purple-950/30 dark:via-background dark:to-violet-950/30 shadow-md"
            >
              <div className="settings-title">
                <Sliders className="text-purple-600 dark:text-purple-400" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-black text-foreground">
                      Edição Avançada do Portal & Personalização Master
                    </h2>
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-purple-600 text-white shadow-xs">
                      Admin Master
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Personalize as cores mestras, tipografia, estúdio de criação de logos com
                    download SVG/PNG, materiais impressos oficiais e visibilidade das seções em
                    tempo real para todo o portal.
                  </p>
                </div>
                <Button
                  onClick={() => setPortalModalOpen(true)}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1.5 shadow-sm shrink-0"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Abrir Edição Avançada do Portal
                </Button>
              </div>

              {/* Grid de recursos da Edição Avançada do Portal */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 mt-3 border-t border-purple-200/50 dark:border-purple-900/40">
                <div className="p-3 rounded-xl border bg-card/80 hover:bg-muted/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <PaletteIcon className="w-4 h-4 text-purple-600" />
                      Cores & Identidade
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Cor de destaque (#6B03ED), temas rápidos, nome de exibição e textos oficiais
                      de rodapé.
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPortalModalOpen(true)}
                    className="text-xs font-semibold text-purple-600 dark:text-purple-400 mt-2 p-0 h-auto justify-start"
                  >
                    Personalizar <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Button>
                </div>

                <div className="p-3 rounded-xl border bg-card/80 hover:bg-muted/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <SparklesIcon className="w-4 h-4 text-pink-600" />
                      Estúdio de Logos
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Criação de marcas, monogramas e tipografias oficiais. Baixe em PNG e SVG ou
                      aplique no portal.
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPortalModalOpen(true)}
                    className="text-xs font-semibold text-pink-600 dark:text-pink-400 mt-2 p-0 h-auto justify-start"
                  >
                    Criar Logo <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Button>
                </div>

                <div className="p-3 rounded-xl border bg-card/80 hover:bg-muted/40 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                      <Printer className="w-4 h-4 text-indigo-600" />
                      Materiais Impressos
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Certificados, panfletos, cartões e cartazes com a identidade gerada prontos
                      para impressão/PDF.
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setPortalModalOpen(true)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-2 p-0 h-auto justify-start"
                  >
                    Gerar Materiais <ChevronRight className="w-3 h-3 ml-0.5" />
                  </Button>
                </div>
              </div>

              {/* Grid refinado de atalhos consistentes para todos os painéis */}
              <div className="pt-4 mt-4 border-t border-purple-200/50 dark:border-purple-900/40">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2.5 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-purple-600" />
                  Atalhos de Gestão e Ferramentas Oficiais
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Card 1: Edição Avançada da Central */}
                  <button
                    type="button"
                    onClick={() => setCentralModalOpen(true)}
                    className="p-3.5 rounded-2xl border bg-card/90 hover:border-purple-500/50 hover:bg-purple-50/30 dark:hover:bg-purple-950/20 text-left transition-all shadow-2xs group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-foreground">
                        <div className="p-1.5 rounded-lg bg-pink-100 dark:bg-pink-950 text-pink-600">
                          <SparklesIcon className="w-4 h-4" />
                        </div>
                        Edição da Central
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        Newsletter institucional, posts de capa, hero e destaques editoriais.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-pink-600 dark:text-pink-400 mt-2 inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                      Abrir Modal <ChevronRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </button>

                  {/* Card 2: Painel Geral da Comunidade (/comunidade/admin) */}
                  <Link
                    to="/comunidade/admin"
                    className="p-3.5 rounded-2xl border bg-card/90 hover:border-violet-500/50 hover:bg-violet-50/30 dark:hover:bg-violet-950/20 text-left transition-all shadow-2xs group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-foreground">
                        <div className="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-600">
                          <Layers className="w-4 h-4" />
                        </div>
                        Painel /comunidade/admin
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        Matrículas presenciais, simulados, moderação e métricas da comunidade.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 mt-2 inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                      Acessar Painel <ExternalLink className="w-3 h-3 ml-1" />
                    </span>
                  </Link>

                  {/* Card 3: Nova Aba E-mail Marketing */}
                  <Link
                    to="/comunidade/admin?tab=email-marketing"
                    className="p-3.5 rounded-2xl border border-pink-200 dark:border-pink-900/50 bg-gradient-to-br from-pink-50/30 via-card to-violet-50/30 hover:border-pink-500/50 text-left transition-all shadow-2xs group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-foreground">
                        <div className="p-1.5 rounded-lg bg-gradient-to-br from-violet-600 to-pink-600 text-white">
                          <Mail className="w-4 h-4" />
                        </div>
                        E-mail Marketing
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        Disparo real para os 28 assinantes, campanhas, visualização e métricas.
                      </p>
                    </div>
                    <span className="text-[10px] font-black text-pink-600 dark:text-pink-400 mt-2 inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                      Ir para E-mail Marketing <ChevronRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </Link>

                  {/* Card 4: Edição do Playbook */}
                  <button
                    type="button"
                    onClick={() => setPlaybookModalOpen(true)}
                    className="p-3.5 rounded-2xl border bg-card/90 hover:border-indigo-500/50 hover:bg-indigo-50/30 dark:hover:bg-indigo-950/20 text-left transition-all shadow-2xs group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-foreground">
                        <div className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        Edição do Playbook
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        Diretrizes pedagógicas do Método das 5 Etapas e manuais do aluno.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 mt-2 inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                      Editar Playbook <ChevronRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </button>

                  {/* Card 5: MagicAuthor IA */}
                  <button
                    type="button"
                    onClick={() => setMagicAuthorModalOpen(true)}
                    className="p-3.5 rounded-2xl border bg-card/90 hover:border-purple-500/50 hover:bg-purple-50/30 dark:hover:bg-purple-950/20 text-left transition-all shadow-2xs group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-foreground">
                        <div className="p-1.5 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-600">
                          <Bot className="w-4 h-4" />
                        </div>
                        MagicAuthor IA
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        Motor generativo de aulas, parâmetros de temperatura e presets oficiais.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 mt-2 inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                      Ajustar IA <ChevronRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </button>

                  {/* Card 6: Blocos da Comunidade */}
                  <button
                    type="button"
                    onClick={() => setComunidadePainelModalOpen(true)}
                    className="p-3.5 rounded-2xl border bg-card/90 hover:border-violet-500/50 hover:bg-violet-50/30 dark:hover:bg-violet-950/20 text-left transition-all shadow-2xs group flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-black text-foreground">
                        <div className="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-600">
                          <Layers className="w-4 h-4" />
                        </div>
                        Layout da Comunidade
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">
                        Visibilidade de colunas laterais, cards dinâmicos e blocos da home.
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 mt-2 inline-flex items-center group-hover:translate-x-0.5 transition-transform">
                      Editar Layout <ChevronRight className="w-3 h-3 ml-0.5" />
                    </span>
                  </button>
                </div>
              </div>
            </Surface>
          )}

          {/* ========================================================================= */}
          {/* CATEGORIA 4: COMUNICAÇÃO & INTEGRAÇÕES EXTERNAS */}
          {/* ========================================================================= */}
          {(user?.role === 'admin_master' || user?.role === 'admin') && (
            <div className="settings-wide pt-4 pb-1 border-b border-border/80 flex items-center gap-2">
              <PlugZap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                  Comunicação Externa & Integrações
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  WhatsApp via Suri AI com webhook oficial e conectores avançados.
                </p>
              </div>
            </div>
          )}

          {/* Seção Única de Edição Avançada: Analytics, Ads, CRM, E-mail, Asaas e Suri (Exclusivo Admin Master) */}
          {canAccessAdvancedEdition(user) && (
            <div id="edicao-avancada-integracoes" className="settings-wide">
              <AdvancedIntegrationsGroupSection />
            </div>
          )}

          {canAccessAdvancedEdition(user) && (
            <Surface
              id="assistente-whatsapp-avancado"
              className="settings-card settings-wide border-violet-500/30"
            >
              <div className="settings-title">
                <PlugZap className="text-violet-600" />
                <div>
                  <h2 className="flex items-center gap-2">
                    Assistente IA no WhatsApp (Automação de Diálogos)
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                      Admin Master
                    </span>
                  </h2>
                  <p>Controle de rotas inteligentes de atendimento automatizado via IA.</p>
                </div>
              </div>
              <div className="pt-3">
                <AdminAssistenteWhatsAppSection />
              </div>
            </Surface>
          )}

          <div id="integracoes" className="settings-wide">
            <AdvancedIntegrationsSection />
          </div>
          <Surface id="compartilhar" className="settings-card">
            <div className="settings-title">
              <Share2 />
              <div>
                <h2>Compartilhar</h2>
                <p>Convide pessoas para acompanhar sua jornada.</p>
              </div>
            </div>
            <div className="profile-link">
              <Clipboard />
              <span>
                <small>Seu link de perfil</small>
                <strong>
                  {window.location.origin.replace(/^https?:\/\//, '')}/comunidade/membros
                </strong>
              </span>
            </div>
            <Button onClick={() => void copyLink()} className="gradient-button mt-4 w-full">
              <Copy className="mr-2 h-4 w-4" />
              Copiar link do perfil
            </Button>
          </Surface>
          <Surface id="recomendacoes" className="settings-card">
            <div className="settings-title">
              <Sparkles />
              <div>
                <h2>Recomendações</h2>
                <p>Sugestões pensadas para seu momento.</p>
              </div>
            </div>
            <div className="recommendation-list">
              <span>
                🎯<strong>Defina três prioridades para esta semana</strong>
              </span>
              <span>
                👥<strong>Conheça o grupo Foco no Enem</strong>
              </span>
              <span>
                😊<strong>Faça seu check-in de humor hoje</strong>
              </span>
            </div>
          </Surface>
        </div>
      )}
      <div className="flex justify-end">
        <Button disabled={saving} onClick={() => void persist()} className="gradient-button px-6">
          {saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}Salvar alterações
        </Button>
      </div>

      {/* MODAL 1: EDIÇÃO AVANÇADA DO PORTAL */}
      <EdicaoAvancadaPortalModal open={portalModalOpen} onOpenChange={setPortalModalOpen} />

      {/* MODAL 2: EDIÇÃO AVANÇADA DA CENTRAL */}
      <EdicaoAvancadaCentralModal
        open={centralModalOpen}
        onOpenChange={setCentralModalOpen}
        config={centralConfig}
        onConfigSaved={(c) => setCentralConfig(c)}
      />

      {/* MODAL 3: EDIÇÃO AVANÇADA DO PLAYBOOK */}
      <EdicaoAvancadaPlaybookModal
        open={playbookModalOpen}
        onOpenChange={setPlaybookModalOpen}
        config={playbookConfig}
        onConfigSaved={(c) => setPlaybookConfig(c)}
      />

      {/* MODAL 4: EDIÇÃO AVANÇADA DO MAGIC AUTHOR */}
      <EdicaoAvancadaMagicAuthorModal
        open={magicAuthorModalOpen}
        onOpenChange={setMagicAuthorModalOpen}
        config={magicAuthorConfig}
        onConfigSaved={(c) => setMagicAuthorConfig(c)}
      />

      {/* MODAL 5: EDIÇÃO AVANÇADA DO PAINEL DA COMUNIDADE */}
      <EdicaoAvancadaPainelComunidadeModal
        open={comunidadePainelModalOpen}
        onOpenChange={setComunidadePainelModalOpen}
        config={comunidadePainelConfig}
        onSave={async (c) => {
          const res = await saveCommunityPanelConfig(c)
          if (res) setComunidadePainelConfig(c)
          return res
        }}
      />
    </div>
  )
}
