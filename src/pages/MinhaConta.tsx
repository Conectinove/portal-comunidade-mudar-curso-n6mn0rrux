import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BellRing,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Cloud,
  CreditCard,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Laptop,
  LoaderCircle,
  Lock,
  MessageSquare,
  Palette,
  Phone,
  QrCode,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Upload,
  User,
  X,
  Gift,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  ConvidarAmigosModal,
  getUserReferralCode,
} from '@/components/community/ConvidarAmigosModal'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { MemberAvatar, PageHeader, Surface } from '@/components/community/CommunityUI'
import { PwaInstallButton } from '@/components/pwa/PwaInstallButton'
import { useAuth, translatedFieldErrors } from '@/contexts/AuthContext'
import {
  getPushPermission,
  isPushEnabledByUser,
  isPushSupported,
  requestPushPermission,
  setPushEnabledByUser,
  showPushNotification,
} from '@/lib/pushNotifications'
import { cn } from '@/lib/utils'
import {
  getSettings,
  listUserEnrollments,
  saveSettings,
  updateUserPassword,
  updateUserProfile,
} from '@/services/community'
import { listUserCoursePayments, type CoursePaymentRecord } from '@/services/coursePayments'
import type { EnrollmentRecord, UserSettingsRecord } from '@/types/community'

const AVAILABLE_TOPICS = [
  'Português & Interpretação',
  'Matemática & Raciocínio',
  'Redação Nota 1000',
  'Informática para Concursos',
  'Metodologia Planner 360',
  'Simulados & Desafios',
  'Gestão do Tempo',
  'Carreira Pública',
  'Produtividade & Foco',
  'Desenvolvimento Pessoal',
  'Legislação e Ética',
  'Direito Administrativo',
  'Arquitetura de Nuvem',
  'Segurança da Informação',
]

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

export default function MinhaConta() {
  const { user, refreshUser } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const activeTab = searchParams.get('secao') || 'perfil'

  // Ref para input de avatar
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 1. Estados da seção PERFIL
  const [profileName, setProfileName] = useState(user?.name || '')
  const [profileBio, setProfileBio] = useState(user?.bio || '')
  const [profilePhone, setProfilePhone] = useState(user?.phone || '')
  const [profileTopics, setProfileTopics] = useState<string[]>(
    user?.topics && Array.isArray(user.topics) && user.topics.length > 0
      ? user.topics
      : [
          'Português & Interpretação',
          'Informática para Concursos',
          'Metodologia Planner 360',
          'Carreira Pública',
        ],
  )
  const [newTopicInput, setNewTopicInput] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileErrors, setProfileErrors] = useState<Record<string, string>>({})

  // 2. Estados da seção PREFERÊNCIAS (mesma coleção user_settings)
  const [settings, setSettings] = useState({
    notify_feed: true,
    notify_events: true,
    notify_weekly_report: true,
    notify_event_broadcast: true,
    notify_event_reminder_24h: true,
    notify_whatsapp: false,
    accent: 'violeta' as UserSettingsRecord['accent'],
  })
  const [pushEnabled, setPushEnabled] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)

  // 3. Estados da seção ASSINATURA & PAGAMENTOS ASAAS
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([])
  const [coursePayments, setCoursePayments] = useState<CoursePaymentRecord[]>([])
  const [loadingEnrollments, setLoadingEnrollments] = useState(true)

  // 4. Estados da seção SEGURANÇA
  const [oldPassword, setOldPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({})

  // Sincronizar dados do usuário
  useEffect(() => {
    if (user) {
      setProfileName(user.name || '')
      setProfileBio(user.bio || '')
      setProfilePhone(formatPhone(user.phone || ''))
      if (user.topics && Array.isArray(user.topics) && user.topics.length > 0) {
        setProfileTopics(user.topics)
      }
    }
  }, [user])

  // Carregar preferências e matrículas
  useEffect(() => {
    setPushEnabled(isPushEnabledByUser())

    getSettings()
      .then((val) => {
        if (val) {
          setSettings({
            notify_feed: val.notify_feed ?? true,
            notify_events: val.notify_events ?? true,
            notify_weekly_report: val.notify_weekly_report ?? true,
            notify_event_broadcast: val.notify_event_broadcast ?? true,
            notify_event_reminder_24h: val.notify_event_reminder_24h ?? true,
            notify_whatsapp: val.notify_whatsapp ?? false,
            accent: val.accent || 'violeta',
          })
        }
      })
      .catch(() => {})

    setLoadingEnrollments(true)
    Promise.all([
      listUserEnrollments(user?.id).catch(() => [] as EnrollmentRecord[]),
      listUserCoursePayments(user?.id).catch(() => [] as CoursePaymentRecord[]),
    ])
      .then(([enrs, payments]) => {
        setEnrollments(enrs)
        setCoursePayments(payments)
      })
      .finally(() => setLoadingEnrollments(false))
  }, [user?.id])

  function formatPhone(val: string) {
    const digits = val.replace(/\D/g, '')
    if (!digits) return ''
    const local = digits.startsWith('55') && digits.length > 10 ? digits.slice(2) : digits
    if (local.length <= 2) return `(${local}`
    if (local.length <= 7) return `(${local.slice(0, 2)}) ${local.slice(2)}`
    if (local.length <= 11)
      return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
    return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7, 11)}`
  }

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const validMimes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validMimes.includes(file.type)) {
      toast.error('Formato não suportado. Por favor, utilize uma imagem JPEG, PNG ou WebP.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem excede o limite de 5MB.')
      return
    }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
    toast.success('Imagem selecionada! Clique em "Salvar alterações" para aplicar.')
  }

  const toggleTopic = (topic: string) => {
    setProfileTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    )
  }

  const handleAddCustomTopic = () => {
    const t = newTopicInput.trim()
    if (!t) return
    if (profileTopics.includes(t)) {
      toast.info('Este tópico já está selecionado.')
      return
    }
    setProfileTopics((prev) => [...prev, t])
    setNewTopicInput('')
    toast.success(`Tópico "${t}" adicionado!`)
  }

  // Salvar PERFIL
  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSavingProfile(true)
    setProfileErrors({})
    try {
      await updateUserProfile({
        name: profileName.trim(),
        bio: profileBio.trim(),
        phone: profilePhone,
        topics: profileTopics,
        avatar: avatarFile,
      })
      await refreshUser()
      setAvatarFile(null)
      toast.success('Perfil atualizado com sucesso!')
    } catch (err) {
      console.error('Erro ao atualizar perfil:', err)
      const errMap = translatedFieldErrors(err)
      setProfileErrors(errMap)
      toast.error('Não foi possível salvar o perfil. Verifique os campos.')
    } finally {
      setSavingProfile(false)
    }
  }

  // Salvar PREFERÊNCIAS
  const handleSaveSettings = async (next = settings) => {
    setSavingSettings(true)
    try {
      await saveSettings(next)
      toast.success('Preferências salvas com sucesso!')
    } catch {
      toast.error('Erro ao salvar preferências.')
    } finally {
      setSavingSettings(false)
    }
  }

  const updateSettingKey = (key: keyof typeof settings, value: any) => {
    const next = { ...settings, [key]: value }
    setSettings(next)
    void handleSaveSettings(next)
  }

  const handleTogglePush = async (checked: boolean) => {
    if (!isPushSupported()) {
      toast.error('Seu navegador não suporta notificações do sistema.')
      return
    }
    if (checked) {
      const granted = await requestPushPermission()
      if (granted) {
        setPushEnabled(true)
        showPushNotification('Notificações ativadas! 🚀', {
          body: 'Você receberá avisos sobre novas aulas e simulados.',
        })
        toast.success('Notificações no navegador ativadas!')
      } else {
        toast.error('Permissão para notificações não foi concedida.')
        setPushEnabled(false)
      }
    } else {
      setPushEnabledByUser(false)
      setPushEnabled(false)
      toast.info('Notificações desativadas nesta sessão.')
    }
  }

  // Salvar SEGURANÇA (Senha)
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordErrors({})

    if (!oldPassword) {
      setPasswordErrors({ oldPassword: 'Este campo é obrigatório.' })
      toast.error('Informe sua senha atual.')
      return
    }
    if (!password) {
      setPasswordErrors({ password: 'Este campo é obrigatório.' })
      toast.error('Informe sua nova senha.')
      return
    }
    if (password.length < 5) {
      setPasswordErrors({ password: 'A nova senha deve ter no mínimo 5 caracteres.' })
      toast.error('A senha deve ter pelo menos 5 caracteres.')
      return
    }
    if (password !== passwordConfirm) {
      setPasswordErrors({ passwordConfirm: 'As senhas não coincidem.' })
      toast.error('A confirmação da nova senha não confere.')
      return
    }

    setSavingPassword(true)
    try {
      await updateUserPassword({
        oldPassword,
        password,
        passwordConfirm,
      })
      setOldPassword('')
      setPassword('')
      setPasswordConfirm('')
      toast.success('Sua senha foi alterada com sucesso!')
    } catch (err) {
      console.error('Erro ao trocar senha:', err)
      const errMap = translatedFieldErrors(err)
      setPasswordErrors(errMap)
      toast.error('Não foi possível alterar a senha. Verifique sua senha atual.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-16">
      <PageHeader
        eyebrow="PAINEL DO ALUNO"
        title="Minha Conta"
        description="Gerencie seu perfil de estudante, tópicos de interesse, preferências de notificação, matrícula e segurança."
      />

      {/* Card PWA Instalável */}
      <PwaInstallButton variant="card" showWhenInstalled={true} />

      {/* Navegação por abas horizontais arredondadas (Planner 360) */}
      <div className="flex gap-2 overflow-x-auto pb-2 border-b border-violet-100 dark:border-violet-900/50 scrollbar-none sm:flex-wrap">
        <button
          onClick={() => setSearchParams({ secao: 'perfil' })}
          className={cn(
            'shrink-0 flex items-center gap-2 rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-black transition min-h-[40px] touch-target whitespace-nowrap',
            activeTab === 'perfil'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20'
              : 'border border-violet-100 bg-white/80 text-foreground/80 hover:border-violet-300 hover:text-violet-600 dark:border-violet-900/40 dark:bg-card/80',
          )}
        >
          <User className="h-4 w-4" />
          Perfil & Interesses
        </button>

        <button
          onClick={() => setSearchParams({ secao: 'preferencias' })}
          className={cn(
            'shrink-0 flex items-center gap-2 rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-black transition min-h-[40px] touch-target whitespace-nowrap',
            activeTab === 'preferencias'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20'
              : 'border border-violet-100 bg-white/80 text-foreground/80 hover:border-violet-300 hover:text-violet-600 dark:border-violet-900/40 dark:bg-card/80',
          )}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Canais & Alertas
        </button>

        <Link
          to="/comunidade/notificacoes"
          className="shrink-0 flex items-center gap-2 rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-black transition min-h-[40px] touch-target whitespace-nowrap border border-violet-200 bg-violet-50/70 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
        >
          <BellRing className="h-4 w-4" />📬 Tipos de Notificações
        </Link>

        <button
          onClick={() => setSearchParams({ secao: 'assinatura' })}
          className={cn(
            'shrink-0 flex items-center gap-2 rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-black transition min-h-[40px] touch-target whitespace-nowrap',
            activeTab === 'assinatura'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20'
              : 'border border-violet-100 bg-white/80 text-foreground/80 hover:border-violet-300 hover:text-violet-600 dark:border-violet-900/40 dark:bg-card/80',
          )}
        >
          <CreditCard className="h-4 w-4" />
          Assinatura & Matrícula
          {enrollments.some((e) => e.payment_status === 'paga') && (
            <span className="rounded-full bg-emerald-100 px-2 py-0.2 text-[9px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              ATIVA
            </span>
          )}
        </button>

        <button
          onClick={() => setSearchParams({ secao: 'seguranca' })}
          className={cn(
            'shrink-0 flex items-center gap-2 rounded-2xl px-3.5 sm:px-4 py-2 sm:py-2.5 text-xs font-black transition min-h-[40px] touch-target whitespace-nowrap',
            activeTab === 'seguranca'
              ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-md shadow-violet-500/20'
              : 'border border-violet-100 bg-white/80 text-foreground/80 hover:border-violet-300 hover:text-violet-600 dark:border-violet-900/40 dark:bg-card/80',
          )}
        >
          <Lock className="h-4 w-4" />
          Segurança & Senha
        </button>
      </div>

      {/* =========================================================================
          ABA 1: PERFIL DO ALUNO
          ========================================================================= */}
      {activeTab === 'perfil' && (
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <Surface className="rounded-[26px] border border-violet-100/90 bg-white/90 p-6 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <div>
                <h2 className="text-base font-black text-foreground">Perfil de Estudante</h2>
                <p className="text-xs text-muted-foreground">
                  Personalize sua foto, nome de exibição, biografia e número de WhatsApp.
                </p>
              </div>
            </div>

            {/* Bloco de Código de Convite / Indicação no Perfil */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-purple-50 to-pink-50 p-4.5 dark:border-violet-900/50 dark:bg-violet-950/20">
              <div className="flex items-center gap-3.5">
                <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-xs shrink-0">
                  <Gift className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                      Seu Código de Indicação (Planner 360)
                    </span>
                    <span className="rounded-full bg-pink-100 text-pink-700 text-[10px] font-black px-2 py-0.2 dark:bg-pink-950/50 dark:text-pink-300">
                      +20 XP para seu amigo
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-base sm:text-lg font-black tracking-wider text-foreground">
                      {getUserReferralCode(user)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <ConvidarAmigosModal
                  user={user}
                  trigger={
                    <Button
                      type="button"
                      className="gradient-button h-9 rounded-xl text-xs font-black px-4 shadow-xs flex-1 sm:flex-none"
                    >
                      <Share2 className="mr-1.5 h-3.5 w-3.5" />
                      Convidar Amigos
                    </Button>
                  }
                />
              </div>
            </div>

            {/* Foto de Avatar */}
            <div className="flex flex-col sm:flex-row items-center gap-6 rounded-2xl border border-violet-100 bg-violet-50/40 p-4 dark:border-violet-900/30 dark:bg-violet-950/20">
              <div className="relative">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Pré-visualização"
                    className="h-24 w-24 rounded-full object-cover ring-4 ring-violet-400 shadow-md"
                  />
                ) : (
                  <MemberAvatar user={user} size="lg" />
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-white shadow-md hover:bg-violet-700 transition"
                  title="Alterar avatar"
                >
                  <Upload className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1.5 text-center sm:text-left flex-1">
                <strong className="block text-sm font-black text-foreground">Foto de Perfil</strong>
                <p className="text-xs text-muted-foreground">
                  Recomendado imagem quadrada em JPG, PNG ou WebP com até 5MB.
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border-violet-200 text-xs font-bold hover:bg-violet-50 dark:border-violet-800"
                  >
                    <Upload className="mr-1.5 h-3.5 w-3.5" /> Escolher nova imagem
                  </Button>
                  {avatarPreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setAvatarFile(null)
                        setAvatarPreview(null)
                      }}
                      className="rounded-xl text-xs font-bold text-red-500 hover:bg-red-50"
                    >
                      Remover seleção
                    </Button>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>
            </div>

            {/* Campos de Nome, Bio e Celular */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground">Nome completo</label>
                <Input
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Seu nome completo"
                  className={cn(
                    'rounded-xl text-xs font-bold',
                    profileErrors.name && 'border-red-500',
                  )}
                />
                {profileErrors.name && (
                  <span className="text-[11px] font-bold text-red-500">{profileErrors.name}</span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground">
                  Celular / WhatsApp (com DDD)
                </label>
                <Input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(formatPhone(e.target.value))}
                  placeholder="(69) 99268-6170"
                  className={cn(
                    'rounded-xl text-xs font-bold',
                    profileErrors.phone && 'border-red-500',
                  )}
                />
                {profileErrors.phone && (
                  <span className="text-[11px] font-bold text-red-500">{profileErrors.phone}</span>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black text-foreground">
                  Biografia / Meta de Estudos
                </label>
                <Textarea
                  value={profileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  rows={3}
                  placeholder="Compartilhe seus objetivos de estudo, concurso almejado e motivação..."
                  className="rounded-xl text-xs font-medium"
                />
                <span className="text-[11px] text-muted-foreground block">
                  Visível para a comunidade e nos destaques do seu perfil na Central do Aluno.
                </span>
              </div>
            </div>

            {/* Tópicos de Interesse */}
            <div className="space-y-3 pt-4 border-t border-violet-100 dark:border-violet-900/40">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-foreground">Tópicos de Interesse</h3>
                  <p className="text-xs text-muted-foreground">
                    Selecione os temas que alimentam seus cards "Meus Tópicos" e recomendações de
                    IA.
                  </p>
                </div>
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  {profileTopics.length} selecionados
                </span>
              </div>

              {/* Chips clicáveis */}
              <div className="flex flex-wrap gap-2 pt-1">
                {AVAILABLE_TOPICS.map((topic) => {
                  const isSelected = profileTopics.includes(topic)
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition',
                        isSelected
                          ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm'
                          : 'border border-violet-100 bg-background/60 text-muted-foreground hover:border-violet-300 hover:text-foreground dark:border-violet-900/40',
                      )}
                    >
                      {isSelected ? <Check className="h-3 w-3" /> : <Tag className="h-3 w-3" />}
                      {topic}
                    </button>
                  )
                })}
              </div>

              {/* Adicionar tópico personalizado */}
              <div className="flex gap-2 max-w-md pt-2">
                <Input
                  value={newTopicInput}
                  onChange={(e) => setNewTopicInput(e.target.value)}
                  placeholder="Adicionar outro tópico..."
                  className="rounded-xl text-xs font-bold"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddCustomTopic()
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddCustomTopic}
                  className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                >
                  Adicionar
                </Button>
              </div>
            </div>

            {/* Botão Salvar persistente */}
            <div className="pt-4 flex justify-end">
              <Button
                type="submit"
                disabled={savingProfile}
                className="rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-xs font-black text-white shadow-md shadow-violet-500/20 hover:opacity-95"
              >
                {savingProfile ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Salvando alterações…
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Salvar alterações de perfil
                  </>
                )}
              </Button>
            </div>
          </Surface>
        </form>
      )}

      {/* =========================================================================
          ABA 2: PREFERÊNCIAS & NOTIFICAÇÕES (REUTILIZA A MESMA COLEÇÃO)
          ========================================================================= */}
      {activeTab === 'preferencias' && (
        <div className="space-y-6">
          <Surface className="rounded-[26px] border border-violet-100/90 bg-white/90 p-6 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <div>
                <h2 className="text-base font-black text-foreground">Canais de Notificação</h2>
                <p className="text-xs text-muted-foreground">
                  Escolha como e quando quer receber avisos de aulas, lembretes de eventos e
                  resumos.
                </p>
              </div>
            </div>

            <div className="divide-y divide-violet-100 dark:divide-violet-900/40">
              {/* Notificação por WhatsApp da Donna Simpática */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <strong className="text-xs font-black text-foreground">
                      WhatsApp da Donna Simpática
                    </strong>
                    <span className="rounded-full bg-emerald-100 px-2 py-0.2 text-[9px] font-black text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      WATI
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Receba lembretes diretos de aulas ao vivo, materiais liberados e dicas de estudo
                    no seu WhatsApp:{' '}
                    <strong className="text-foreground">
                      {user?.phone || 'Cadastre seu número no Perfil'}
                    </strong>
                    .
                  </p>
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <span className="text-xs font-bold text-muted-foreground">
                    {settings.notify_whatsapp ? 'Ativado' : 'Desativado'}
                  </span>
                  <Switch
                    checked={settings.notify_whatsapp}
                    onCheckedChange={(val) => {
                      if (val && !user?.phone) {
                        toast.info(
                          'Cadastre seu número de celular na aba Perfil para ativar o WhatsApp.',
                        )
                      }
                      updateSettingKey('notify_whatsapp', val)
                    }}
                  />
                </div>
              </div>

              {/* Lembrete 24h por e-mail */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    <strong className="text-xs font-black text-foreground">
                      Lembrete de evento 24h antes por e-mail
                    </strong>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Aviso automático por e-mail um dia antes de lives, mentorias ao vivo e workshops
                    com presença confirmada.
                  </p>
                </div>
                <Switch
                  checked={settings.notify_event_reminder_24h}
                  onCheckedChange={(val) => updateSettingKey('notify_event_reminder_24h', val)}
                />
              </div>

              {/* Relatório semanal por e-mail */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-pink-500" />
                    <strong className="text-xs font-black text-foreground">
                      Relatório semanal de progresso por e-mail
                    </strong>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Resumo toda segunda-feira com suas aulas concluídas, XP, sequência e metas da
                    semana.
                  </p>
                </div>
                <Switch
                  checked={settings.notify_weekly_report}
                  onCheckedChange={(val) => updateSettingKey('notify_weekly_report', val)}
                />
              </div>

              {/* Divulgação de novas turmas e eventos */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4 text-violet-500" />
                    <strong className="text-xs font-black text-foreground">
                      Divulgação prioritária de eventos
                    </strong>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Convites antecipados para novas turmas e encontros ao vivo da comunidade.
                  </p>
                </div>
                <Switch
                  checked={settings.notify_event_broadcast}
                  onCheckedChange={(val) => updateSettingKey('notify_event_broadcast', val)}
                />
              </div>

              {/* Atividades do feed */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <BellRing className="h-4 w-4 text-violet-600" />
                    <strong className="text-xs font-black text-foreground">
                      Atividades do Feed e Comunidade
                    </strong>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Notificações quando você receber comentários, curtidas ou menções no mural.
                  </p>
                </div>
                <Switch
                  checked={settings.notify_feed}
                  onCheckedChange={(val) => updateSettingKey('notify_feed', val)}
                />
              </div>

              {/* Push no navegador */}
              <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-fuchsia-500" />
                    <strong className="text-xs font-black text-foreground">
                      Notificações no Navegador (Web Push)
                    </strong>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Alertas instantâneos na tela do computador/celular sobre início de aulas ao vivo
                    e duelos de XP.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={pushEnabled}
                    onCheckedChange={(val) => void handleTogglePush(val)}
                  />
                </div>
              </div>
            </div>

            {/* Seção Cor de Destaque */}
            <div className="space-y-3 pt-4 border-t border-violet-100 dark:border-violet-900/40">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-black text-foreground">Cor de Destaque Visual</h3>
              </div>
              <div className="flex flex-wrap gap-3">
                {accents.map((acc) => (
                  <button
                    key={acc.key}
                    type="button"
                    onClick={() => updateSettingKey('accent', acc.key)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-2xl border px-4 py-2 text-xs font-bold transition',
                      settings.accent === acc.key
                        ? 'border-violet-600 bg-violet-50 text-violet-900 dark:border-violet-500 dark:bg-violet-950/40 dark:text-violet-200 shadow-sm'
                        : 'border-violet-100 bg-background/60 text-muted-foreground hover:border-violet-300 dark:border-violet-900/40',
                    )}
                  >
                    <span
                      className="h-4 w-4 rounded-full shadow-inner"
                      style={{ background: acc.gradient }}
                    />
                    {acc.label}
                    {settings.accent === acc.key && (
                      <Check className="h-3.5 w-3.5 text-violet-600" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 flex justify-end">
              <Button
                type="button"
                disabled={savingSettings}
                onClick={() => void handleSaveSettings()}
                className="rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-xs font-black text-white shadow-md shadow-violet-500/20 hover:opacity-95"
              >
                {savingSettings ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Salvando preferências…
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Salvar preferências
                  </>
                )}
              </Button>
            </div>
          </Surface>
        </div>
      )}

      {/* =========================================================================
          ABA 3: MINHA ASSINATURA & MATRÍCULAS
          ========================================================================= */}
      {activeTab === 'assinatura' && (
        <div className="space-y-6">
          <Surface className="rounded-[26px] border border-violet-100/90 bg-white/90 p-6 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                <div>
                  <h2 className="text-base font-black text-foreground">
                    Minhas Matrículas e Assinaturas
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Acompanhe o status financeiro, código de acesso e link de faturas Asaas.
                  </p>
                </div>
              </div>
              <Button
                asChild
                variant="outline"
                size="sm"
                className="rounded-xl border-violet-200 text-xs font-bold hover:bg-violet-50 dark:border-violet-800"
              >
                <Link to="/curso/serpro">
                  Conhecer outros cursos <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {loadingEnrollments ? (
              <div className="grid min-h-40 place-items-center">
                <LoaderCircle className="h-6 w-6 animate-spin text-violet-500" />
              </div>
            ) : enrollments.length === 0 ? (
              /* Estado vazio amigável */
              <div className="rounded-[22px] border border-dashed border-violet-200 p-8 text-center space-y-3 dark:border-violet-900">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <strong className="block text-sm font-black text-foreground">
                  Você ainda não possui matrículas ativas em cursos pagos.
                </strong>
                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                  Garanta sua vaga no preparatório oficial SERPRÓ com aulas ao vivo, tira-dúvidas
                  interativo e certificado.
                </p>
                <div className="pt-2">
                  <Button
                    asChild
                    className="rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-xs font-black text-white shadow-md shadow-violet-500/20"
                  >
                    <Link to="/curso/serpro">
                      Ver turma do Curso SERPRÓ (R$ 297){' '}
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              /* Seção Histórico de Pagamentos Asaas (Course Payments) */
              <div className="space-y-6">
                {coursePayments.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                        Histórico de Pagamentos de Cursos (Asaas)
                      </h3>
                      <span className="text-[11px] font-bold text-muted-foreground">
                        {coursePayments.length} registro(s)
                      </span>
                    </div>

                    <div className="space-y-3">
                      {coursePayments.map((cp) => {
                        const courseName = cp.expand?.course?.title || 'Curso MudarCurso'
                        const isConfirmed = cp.status === 'confirmed'
                        const isPending = cp.status === 'pending'
                        const methodLabel =
                          cp.method === 'pix'
                            ? 'PIX'
                            : cp.method === 'cartao'
                              ? 'Cartão de Crédito'
                              : 'Boleto Bancário'

                        return (
                          <div
                            key={cp.id}
                            className="rounded-2xl border border-violet-100 bg-violet-50/30 p-4 dark:border-violet-900/40 dark:bg-card/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <strong className="font-black text-foreground">{courseName}</strong>
                                {isConfirmed ? (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-black text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 uppercase">
                                    CONFIRMADO
                                  </span>
                                ) : isPending ? (
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black text-amber-700 dark:bg-amber-950 dark:text-amber-300 uppercase">
                                    AGUARDANDO PAGAMENTO
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-black text-muted-foreground uppercase">
                                    {cp.status}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-muted-foreground flex flex-wrap gap-2">
                                <span>Método: {methodLabel}</span>
                                <span>·</span>
                                <span>
                                  Valor: R${' '}
                                  {Number(cp.amount).toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                  })}
                                </span>
                                <span>·</span>
                                <span>
                                  Data: {new Date(cp.created).toLocaleDateString('pt-BR')}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              {isPending && (
                                <Button
                                  asChild
                                  size="sm"
                                  className="gradient-button rounded-xl text-xs font-bold"
                                >
                                  <Link
                                    to={`/matricula/serpro?curso=${encodeURIComponent(cp.course)}`}
                                  >
                                    Concluir Pagamento
                                  </Link>
                                </Button>
                              )}

                              {isConfirmed && (
                                <Button
                                  asChild
                                  size="sm"
                                  variant="outline"
                                  className="rounded-xl text-xs font-bold border-violet-200"
                                >
                                  <Link to="/comunidade/sala-de-aula">Acessar Curso</Link>
                                </Button>
                              )}

                              {cp.invoice_url && (
                                <Button
                                  asChild
                                  variant="ghost"
                                  size="sm"
                                  className="rounded-xl text-xs font-bold"
                                >
                                  <a href={cp.invoice_url} target="_blank" rel="noreferrer">
                                    Fatura <ExternalLink className="ml-1 h-3 w-3" />
                                  </a>
                                </Button>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Lista de Matrículas do Aluno */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                    Minhas Matrículas Ativas
                  </h3>
                  {enrollments.map((enrollment) => {
                    const courseTitle =
                      enrollment.expand?.course?.title ||
                      'SERPRÓ — Tecnologia, Métodos & Carreira Pública'
                    const isPaid = enrollment.payment_status === 'paga'
                    const isPending = enrollment.payment_status === 'pendente'

                    return (
                      <div
                        key={enrollment.id}
                        className="rounded-[22px] border border-violet-100 bg-white/80 p-5 shadow-sm transition hover:border-violet-300 dark:border-violet-900/40 dark:bg-card/80 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <strong className="text-sm font-black text-foreground">
                                {courseTitle}
                              </strong>
                              {isPaid ? (
                                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[9px] font-black text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 uppercase">
                                  EFETIVO / PAGA
                                </span>
                              ) : isPending ? (
                                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[9px] font-black text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 uppercase">
                                  PAGAMENTO PENDENTE
                                </span>
                              ) : (
                                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[9px] font-black text-muted-foreground uppercase">
                                  CANCELADA
                                </span>
                              )}
                            </div>
                            <span className="block text-xs text-muted-foreground">
                              Turma: {enrollment.expand?.class?.name || 'Turma 1'} · Valor: R${' '}
                              {enrollment.amount
                                ? Number(enrollment.amount).toFixed(2).replace('.', ',')
                                : '297,00'}
                            </span>
                          </div>

                          {/* Botões de Ação para a Matrícula */}
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              asChild
                              size="sm"
                              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-xs font-black text-white hover:opacity-95"
                            >
                              <Link to={`/aluno/${enrollment.access_code}`}>Portal do Aluno →</Link>
                            </Button>
                            {enrollment.asaas_invoice_url && (
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="rounded-xl border-violet-200 text-xs font-bold hover:bg-violet-50 dark:border-violet-800"
                              >
                                <a
                                  href={enrollment.asaas_invoice_url}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Fatura Asaas <ExternalLink className="ml-1 h-3 w-3" />
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Grade de Detalhes da Matrícula */}
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-xl bg-violet-50/50 p-3.5 text-xs dark:bg-violet-950/20 border border-violet-100/60 dark:border-violet-900/30">
                          <div>
                            <span className="block text-[10px] font-bold text-muted-foreground">
                              CÓDIGO DE ACESSO
                            </span>
                            <strong className="font-mono text-xs font-black text-violet-700 dark:text-violet-300">
                              {enrollment.access_code}
                            </strong>
                          </div>

                          <div>
                            <span className="block text-[10px] font-bold text-muted-foreground">
                              DATA DO PAGAMENTO
                            </span>
                            <strong className="text-foreground">
                              {enrollment.paid_at
                                ? new Date(enrollment.paid_at).toLocaleDateString('pt-BR')
                                : 'Aguardando'}
                            </strong>
                          </div>

                          <div>
                            <span className="block text-[10px] font-bold text-muted-foreground">
                              FORMA DE COBRANÇA
                            </span>
                            <strong className="text-foreground">
                              {enrollment.billing_type || 'PIX / Cartão'}
                            </strong>
                          </div>

                          <div>
                            <span className="block text-[10px] font-bold text-muted-foreground">
                              VIGÊNCIA DO CURSO
                            </span>
                            <strong className="text-emerald-600 dark:text-emerald-400">
                              12 meses de acesso
                            </strong>
                          </div>
                        </div>

                        {/* Informações adicionais caso Pix pendente */}
                        {isPending && enrollment.pix_copy_paste && (
                          <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 dark:border-amber-900/40 dark:bg-amber-950/20 space-y-2">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                              <QrCode className="h-3.5 w-3.5" /> Chave Pix Copia e Cola para
                              pagamento:
                            </span>
                            <div className="flex items-center gap-2">
                              <input
                                readOnly
                                value={enrollment.pix_copy_paste}
                                className="flex-1 rounded-lg border border-amber-200 bg-white px-2 py-1 font-mono text-[11px] text-muted-foreground dark:bg-card"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  void navigator.clipboard.writeText(
                                    enrollment.pix_copy_paste || '',
                                  )
                                  toast.success('Código Pix copiado!')
                                }}
                                className="rounded-lg text-xs font-bold"
                              >
                                Copiar
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </Surface>
        </div>
      )}

      {/* =========================================================================
          ABA 4: SEGURANÇA & ALTERAÇÃO DE SENHA
          ========================================================================= */}
      {activeTab === 'seguranca' && (
        <form onSubmit={handleSavePassword} className="space-y-6">
          <Surface className="rounded-[26px] border border-violet-100/90 bg-white/90 p-6 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-violet-600 dark:text-violet-400" />
              <div>
                <h2 className="text-base font-black text-foreground">Segurança da Conta</h2>
                <p className="text-xs text-muted-foreground">
                  Altere sua senha de acesso ao portal Comunidade MudarCurso via PocketBase.
                </p>
              </div>
            </div>

            <div className="max-w-md space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-violet-600" /> Senha atual
                </label>
                <Input
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Digite sua senha atual"
                  className={cn(
                    'rounded-xl text-xs font-bold',
                    passwordErrors.oldPassword && 'border-red-500',
                  )}
                />
                {passwordErrors.oldPassword && (
                  <span className="text-[11px] font-bold text-red-500">
                    {passwordErrors.oldPassword}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-violet-600" /> Nova senha (mínimo 5 caracteres)
                </label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nova senha segura"
                  className={cn(
                    'rounded-xl text-xs font-bold',
                    passwordErrors.password && 'border-red-500',
                  )}
                />
                {passwordErrors.password && (
                  <span className="text-[11px] font-bold text-red-500">
                    {passwordErrors.password}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-600" /> Confirme a nova senha
                </label>
                <Input
                  type="password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="Repita a nova senha"
                  className={cn(
                    'rounded-xl text-xs font-bold',
                    passwordErrors.passwordConfirm && 'border-red-500',
                  )}
                />
                {passwordErrors.passwordConfirm && (
                  <span className="text-[11px] font-bold text-red-500">
                    {passwordErrors.passwordConfirm}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-4 flex justify-start">
              <Button
                type="submit"
                disabled={savingPassword}
                className="rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-2.5 text-xs font-black text-white shadow-md shadow-violet-500/20 hover:opacity-95"
              >
                {savingPassword ? (
                  <>
                    <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                    Alterando senha…
                  </>
                ) : (
                  <>
                    <KeyRound className="mr-2 h-4 w-4" />
                    Atualizar senha
                  </>
                )}
              </Button>
            </div>
          </Surface>
        </form>
      )}
    </div>
  )
}
