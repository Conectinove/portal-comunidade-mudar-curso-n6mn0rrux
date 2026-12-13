import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  User,
  Mail,
  Camera,
  Upload,
  Save,
  LoaderCircle,
  Tag,
  Check,
  ShieldCheck,
  Award,
  Sparkles,
  BookOpen,
  Flame,
  Info,
  Trophy,
  Sliders,
  Trash2,
  Zap,
  Phone,
  Crown,
  Lock,
  GraduationCap,
  Shirt,
  Blocks,
  ExternalLink,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth, translatedFieldErrors } from '@/contexts/AuthContext'
import { PageHeader, Surface, MemberAvatar } from '@/components/community/CommunityUI'
import { RoleBadge } from '@/components/common/RoleBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useSearchParams } from 'react-router-dom'
import { updateUserProfile } from '@/services/community'
import { getUserPermissions, USER_ROLES, type UserRole } from '@/lib/roles'
import { PortfolioEditorTab } from '@/components/community/PortfolioEditorTab'
import { shareXpToFeed } from '@/services/publicProfileService'
import { AvatarBuilderModal } from '@/components/community/AvatarBuilderModal'
import { CommunityBadgesShowcaseCard } from '@/components/community/CommunityBadgesShowcaseCard'
import { PremiumStatusCard } from '@/components/community/PremiumStatusCard'
import { StudentRecentActivitySection } from '@/components/community/StudentRecentActivitySection'
import { StudentRewardsSection } from '@/components/community/StudentRewardsSection'
import { SecondBrainSection } from '@/components/profile/SecondBrainSection'
import { ConnectorsSection } from '@/components/profile/ConnectorsSection'
import { StudentCoursesProgressSection } from '@/components/community/StudentCoursesProgressSection'
import { StudentCertificatesSection } from '@/components/community/StudentCertificatesSection'
import { PlanSubscriptionCard } from '@/components/profile/PlanSubscriptionCard'
import { PaymentHistorySection } from '@/components/profile/PaymentHistorySection'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

// Trilhas de interesse disponíveis no Portal Comunidade MudarCurso
export const TRACKS_OF_INTEREST = [
  { id: 'informatica', label: 'Informática para Concursos', track: 'Informática' },
  { id: 'portugues', label: 'Português & Interpretação', track: 'Português' },
  { id: 'redacao', label: 'Redação Nota 1000', track: 'Redação' },
  { id: 'matematica', label: 'Matemática & Raciocínio Lógico', track: 'Matemática' },
  { id: 'metodologia', label: 'Metodologia Planner 360 & Rotina', track: 'Metodologia & Rotina' },
  { id: 'concursos', label: 'Carreira Pública & Concursos Federais', track: 'Concursos' },
  { id: 'marketing', label: 'Marketing Digital & Vendas', track: 'Marketing' },
  { id: 'gestao_tempo', label: 'Produtividade & Gestão do Tempo', track: 'Produtividade' },
  { id: 'simulados', label: 'Simulados de Alta Performance', track: 'Simulados' },
]

export default function Perfil() {
  const { user, refreshUser } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const abaParam = searchParams.get('aba')
  const activeTab: 'perfil' | 'portfolio' | 'conectores' =
    abaParam === 'portfolio' || abaParam === 'conectores' ? abaParam : 'perfil'

  const perms = getUserPermissions(user)
  const isPremium = perms.isPremium
  const isAdminMaster = perms.isAdminMaster

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Estados padrão do perfil
  const [name, setName] = useState(user?.name || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [selectedTracks, setSelectedTracks] = useState<string[]>(() => {
    if (user?.topics && Array.isArray(user.topics) && user.topics.length > 0) {
      return user.topics
    }
    return [
      'Português & Interpretação',
      'Informática para Concursos',
      'Metodologia Planner 360 & Rotina',
    ]
  })
  const [customTrackInput, setCustomTrackInput] = useState('')

  // Foto de perfil
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [pendingRemoveAvatar, setPendingRemoveAvatar] = useState(false)

  // Modo Edição Avançada (exclusivo para admin_master)
  const [advancedMode, setAdvancedMode] = useState(false)
  const [adminXpTotal, setAdminXpTotal] = useState<number>(user?.xp_total || 0)
  const [adminXpMonth, setAdminXpMonth] = useState<number>(user?.xp_month || 0)
  const [adminLevel, setAdminLevel] = useState<number>(user?.level || 1)
  const [adminStreak, setAdminStreak] = useState<number>(user?.streak || 0)
  const [adminRole, setAdminRole] = useState<UserRole>(perms.role)

  // Avatar builder modal
  const [avatarBuilderOpen, setAvatarBuilderOpen] = useState(false)

  // Ranking dinâmico calculado do PocketBase
  const [rankPosition, setRankPosition] = useState<number | null>(null)
  const [loadingRank, setLoadingRank] = useState(false)

  const [saving, setSaving] = useState(false)
  const [savingAvatarQuick, setSavingAvatarQuick] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Compartilhar XP no Feed (Frente 4)
  const [sharingXp, setSharingXp] = useState(false)
  const [shareXpFeedback, setShareXpFeedback] = useState<{ ok: boolean; msg: string } | null>(null)
  const handleShareXp = async () => {
    if (!user) return
    setSharingXp(true)
    setShareXpFeedback(null)
    try {
      await shareXpToFeed({
        level: user.level || 1,
        xpTotal: user.xp_total || 0,
      })
      setShareXpFeedback({
        ok: true,
        msg: 'Post publicado no Feed com comentários habilitados! 🎉',
      })
    } catch (err) {
      console.warn('Erro ao compartilhar XP no Feed:', err)
      setShareXpFeedback({
        ok: false,
        msg: 'Não foi possível publicar o post no Feed. Tente novamente.',
      })
    } finally {
      setSharingXp(false)
    }
  }

  // Cálculo de progresso para o próximo nível (cada nível exige 200 XP na escala padrão)
  const currentLevel = user?.level || 1
  const currentXp = user?.xp_total || 0
  const xpForNextLevel = currentLevel * 200
  const xpCurrentInLevel = currentXp % 200
  const levelProgressPct = Math.min(100, Math.round((xpCurrentInLevel / 200) * 100))

  // Carrega posição real do usuário no ranking da coleção users
  useEffect(() => {
    if (!user?.id) return
    let isMounted = true
    setLoadingRank(true)

    pb.collection('users')
      .getFullList<{ id: string; xp_total?: number }>({
        sort: '-xp_total',
        fields: 'id,xp_total',
      })
      .then((items) => {
        if (!isMounted) return
        const idx = items.findIndex((u) => u.id === user.id)
        setRankPosition(idx >= 0 ? idx + 1 : 1)
      })
      .catch((err) => {
        console.warn('Erro ao carregar posição de ranking:', err)
        if (isMounted) setRankPosition(1)
      })
      .finally(() => {
        if (isMounted) setLoadingRank(false)
      })

    return () => {
      isMounted = false
    }
  }, [user?.id, user?.xp_total])

  // Sincroniza estados locais quando o usuário muda
  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setBio(user.bio || '')
      setPhone(user.phone || '')
      if (user.topics && Array.isArray(user.topics) && user.topics.length > 0) {
        setSelectedTracks(user.topics)
      }
      setAdminXpTotal(user.xp_total ?? 0)
      setAdminXpMonth(user.xp_month ?? 0)
      setAdminLevel(user.level ?? 1)
      setAdminStreak(user.streak ?? 0)
      setAdminRole(perms.role)
    }
  }, [user, perms.role])

  // Trata seleção de arquivo de imagem de perfil com validação e redimensionamento leve
  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const validMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
    if (!validMimes.includes(file.type.toLowerCase())) {
      toast.error('Formato inválido! Selecione uma imagem JPG, PNG ou WebP.')
      if (e.target) e.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem deve ter no máximo 5MB. Reduza o arquivo e tente novamente.')
      if (e.target) e.target.value = ''
      return
    }

    setAvatarFile(file)
    setPendingRemoveAvatar(false)
    setAvatarPreview(URL.createObjectURL(file))
    toast.success('Foto selecionada! Clique em "Salvar foto" ou "Salvar perfil" para confirmar.')
  }

  // Remoção rápida / confirmação de remoção da foto de perfil
  const handleRemoveAvatar = async () => {
    // Se o usuário já tinha foto salva no PocketBase e não apenas preview
    if (user?.avatar) {
      setSavingAvatarQuick(true)
      try {
        await updateUserProfile({ removeAvatar: true })
        await refreshUser()
        setAvatarFile(null)
        setAvatarPreview(null)
        setPendingRemoveAvatar(false)
        if (fileInputRef.current) fileInputRef.current.value = ''
        toast.success('Foto de perfil removida com sucesso!')
      } catch (err) {
        console.error('Erro ao remover avatar:', err)
        toast.error('Não foi possível remover a foto do PocketBase.')
      } finally {
        setSavingAvatarQuick(false)
      }
    } else {
      // Se era só preview de arquivo novo ainda não salvo
      setAvatarFile(null)
      setAvatarPreview(null)
      setPendingRemoveAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.info('Seleção de foto cancelada.')
    }
  }

  // Salvar foto de forma direta e rápida sem ter que submeter o form todo
  const handleSaveAvatarOnly = async () => {
    if (!avatarFile) return
    setSavingAvatarQuick(true)
    try {
      await updateUserProfile({ avatar: avatarFile })
      await refreshUser()
      setAvatarFile(null)
      setAvatarPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.success('Nova foto de perfil salva e sincronizada no PocketBase!')
    } catch (err) {
      console.error('Erro ao salvar foto:', err)
      toast.error('Não foi possível salvar a foto. Tente novamente.')
    } finally {
      setSavingAvatarQuick(false)
    }
  }

  const toggleTrack = (trackLabel: string) => {
    setSelectedTracks((prev) =>
      prev.includes(trackLabel) ? prev.filter((t) => t !== trackLabel) : [...prev, trackLabel],
    )
  }

  const handleAddCustomTrack = () => {
    const clean = customTrackInput.trim()
    if (!clean) return
    if (selectedTracks.includes(clean)) {
      toast.info('Esta trilha já foi adicionada.')
      return
    }
    setSelectedTracks((prev) => [...prev, clean])
    setCustomTrackInput('')
    toast.success(`Trilha "${clean}" adicionada!`)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFieldErrors({})

    if (!name.trim()) {
      setFieldErrors({ name: 'O nome não pode ficar em branco.' })
      toast.error('Informe seu nome.')
      return
    }

    setSaving(true)
    try {
      const payload: Parameters<typeof updateUserProfile>[0] = {
        name: name.trim(),
        bio: bio.trim(),
        phone: phone.trim(),
        topics: selectedTracks,
        avatar: avatarFile,
        removeAvatar: pendingRemoveAvatar,
      }

      // Se for admin_master e o modo avançado estiver ativo, envia campos executivos
      if (isAdminMaster && advancedMode) {
        payload.xp_total = Number.isFinite(adminXpTotal) ? Math.max(0, adminXpTotal) : 0
        payload.xp_month = Number.isFinite(adminXpMonth) ? Math.max(0, adminXpMonth) : 0
        payload.level = Number.isFinite(adminLevel) ? Math.max(1, adminLevel) : 1
        payload.streak = Number.isFinite(adminStreak) ? Math.max(0, adminStreak) : 0
        payload.role = adminRole
      }

      await updateUserProfile(payload)
      await refreshUser()
      setAvatarFile(null)
      setAvatarPreview(null)
      setPendingRemoveAvatar(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
      toast.success('Alterações salvas com sucesso no PocketBase!')
    } catch (err) {
      console.error('Erro ao salvar perfil:', err)
      const mapped = translatedFieldErrors(err)
      setFieldErrors(mapped)
      toast.error('Não foi possível salvar o perfil. Verifique os dados.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-20">
      {/* Cabeçalho da Página */}
      <PageHeader
        eyebrow="PORTAL DA COMUNIDADE"
        title="Perfil do Usuário"
        description="Visualize e atualize suas informações pessoais, foto de perfil, estatísticas de gamificação, trilhas de interesse e portfólio profissional por curso."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {user?.id && (
              <Button
                asChild
                variant="outline"
                className="rounded-2xl border-violet-200/80 bg-white/80 text-xs font-black text-violet-800 hover:bg-violet-100/60 dark:border-violet-800 dark:bg-card dark:text-violet-300"
              >
                <Link to={`/comunidade/aluno/${user.id}`}>
                  <ExternalLink className="mr-2 h-3.5 w-3.5" />
                  Ver meu perfil público
                </Link>
              </Button>
            )}
            {isAdminMaster ? (
              <button
                type="button"
                onClick={() => setAdvancedMode((prev) => !prev)}
                className={cn(
                  'flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all shadow-sm',
                  advancedMode
                    ? 'bg-gradient-to-r from-amber-500 via-pink-600 to-violet-600 text-white ring-2 ring-amber-300 dark:ring-amber-500/40'
                    : 'border border-violet-200/80 bg-white/80 text-violet-800 hover:bg-violet-100/60 dark:border-violet-800 dark:bg-card dark:text-violet-300',
                )}
                title="Modo de edição avançada liberado para o papel Admin Master"
              >
                <Crown
                  className={cn(
                    'h-3.5 w-3.5',
                    advancedMode ? 'text-amber-200 animate-pulse' : 'text-amber-500',
                  )}
                />
                <span>{advancedMode ? 'Edição Avançada (Ativa)' : 'Edição Avançada (Admin)'}</span>
                <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[9px] font-black uppercase">
                  Master
                </span>
              </button>
            ) : null}
          </div>
        }
      />

      {/* Banner de Aviso de Modo Avançado Ativo */}
      {isAdminMaster && advancedMode && (
        <div className="relative overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-rose-50 to-violet-50 p-4 text-amber-950 shadow-sm dark:border-amber-700/60 dark:from-amber-950/40 dark:via-rose-950/30 dark:to-violet-950/40 dark:text-amber-200 animate-in fade-in duration-300">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-tr from-amber-500 to-pink-500 text-white shadow-sm">
                <Crown className="h-5 w-5" />
              </div>
              <div className="text-xs space-y-0.5">
                <strong className="block font-black text-sm text-foreground">
                  Modo Edição Avançada — Admin Master Ativo 👑
                </strong>
                <p className="text-muted-foreground">
                  Você tem acesso executivo para ajustar XP Total, XP Mensal, Nível, Ofensiva (dias)
                  e Papel acadêmico deste perfil com gravação direta no PocketBase.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAdvancedMode(false)}
              className="rounded-xl text-xs font-bold border-amber-300 hover:bg-amber-100/60 dark:border-amber-700 shrink-0"
            >
              Fechar modo avançado
            </Button>
          </div>
        </div>
      )}

      {/* Navegação por Abas: Perfil Cadastral vs Portfólio Profissional vs Apps Conectados */}
      <div className="flex flex-wrap items-center gap-2 border-b border-violet-100 dark:border-violet-900/40 pb-2">
        <button
          type="button"
          onClick={() => setSearchParams({ aba: 'perfil' })}
          className={cn(
            'flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition',
            activeTab === 'perfil'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
          )}
        >
          <User className="h-3.5 w-3.5" />
          Perfil Geral
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ aba: 'portfolio' })}
          className={cn(
            'flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition',
            activeTab === 'portfolio'
              ? 'bg-gradient-to-r from-amber-500 to-pink-600 text-white shadow-xs'
              : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
          )}
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          Portfólio Profissional (Por Curso)
          <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[9px] font-black uppercase">
            PRO
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ aba: 'conectores' })}
          className={cn(
            'flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition',
            activeTab === 'conectores'
              ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs'
              : 'text-muted-foreground hover:bg-violet-50 hover:text-foreground dark:hover:bg-white/5',
          )}
        >
          <Blocks className="h-3.5 w-3.5" />
          Apps Conectados
        </button>
      </div>

      {/* Meu Plano — assinatura mensal + cursos inclusos (Frente 2) */}
      {activeTab === 'perfil' && <PlanSubscriptionCard />}

      {/* Histórico de pagamentos do próprio aluno (course_payments, dono-only) */}
      {activeTab === 'perfil' && <PaymentHistorySection />}

      {/* Segundo Cérebro — itens salvos no MagicAuthor (localStorage) */}
      {activeTab === 'perfil' && <SecondBrainSection />}

      {/* Conectores — cada usuário conecta a PRÓPRIA conta (Gmail, Drive…) */}
      {(activeTab === 'perfil' || activeTab === 'conectores') && <ConnectorsSection />}

      {activeTab === 'portfolio' ? (
        <PortfolioEditorTab user={user} isPremium={isPremium} isAdmin={isAdminMaster} />
      ) : activeTab === 'conectores' ? null : (
        <>
          {/* Cartão de Resumo Superior com Gradiente Violeta / Rosa Oficial */}
          <div className="relative overflow-hidden rounded-[28px] border border-violet-200/80 bg-gradient-to-r from-violet-900 via-indigo-950 to-fuchsia-950 p-6 sm:p-8 text-white shadow-xl dark:border-violet-800/60">
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
              {/* Foto de Perfil com botão de troca e prévia */}
              <div className="relative shrink-0 group">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Prévia do Avatar"
                    className="h-28 w-28 rounded-full object-cover ring-4 ring-pink-400 shadow-2xl transition group-hover:opacity-95"
                  />
                ) : (
                  <MemberAvatar
                    user={user}
                    size="xl"
                    className="h-28 w-28 ring-4 ring-violet-300/80 shadow-2xl"
                  />
                )}

                {/* Botões sobre o avatar: câmera e personalizar avatar */}
                <div className="absolute bottom-0 right-0 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setAvatarBuilderOpen(true)}
                    className="grid h-8 w-8 place-items-center rounded-full bg-violet-600 text-white shadow-lg hover:scale-105 active:scale-95 transition"
                    title="Personalizar avatar (cores, forma, emoji ou imagem)"
                  >
                    <Shirt className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-tr from-pink-500 to-violet-600 text-white shadow-lg hover:scale-105 active:scale-95 transition"
                    title="Trocar ou inserir foto de perfil"
                  >
                    <Camera className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Informações centrais do perfil */}
              <div className="flex-1 space-y-2 min-w-0">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight truncate">
                    {user?.name || 'Estudante Conectinove'}
                  </h1>
                  <RoleBadge user={user} size="sm" showIcon={true} />
                  {isPremium && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 text-amber-950 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-sm"
                      title="Aluno Premium"
                    >
                      <GraduationCap className="h-3 w-3" /> Premium
                    </span>
                  )}
                  {isAdminMaster && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 text-amber-200 border border-amber-300/40 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider backdrop-blur-xs">
                      <Crown className="h-3 w-3 text-amber-300" /> Master
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-violet-200 flex items-center justify-center sm:justify-start gap-1.5">
                  <Mail className="h-3.5 w-3.5 opacity-80" />
                  <span className="truncate">{user?.email || 'email@mudarcurso.com.br'}</span>
                  {user?.phone && (
                    <>
                      <span className="opacity-60">•</span>
                      <Phone className="h-3.5 w-3.5 opacity-80" />
                      <span>{user.phone}</span>
                    </>
                  )}
                </p>

                {user?.bio ? (
                  <p className="text-xs sm:text-sm text-violet-100/90 italic pt-1 max-w-2xl line-clamp-2">
                    "{user.bio}"
                  </p>
                ) : (
                  <p className="text-xs text-violet-300/70 italic pt-1">
                    Nenhuma biografia cadastrada ainda. Adicione abaixo para enriquecer seu perfil
                    acadêmico!
                  </p>
                )}

                {/* Botão de Personalizar Avatar em destaque */}
                <div className="pt-2 flex justify-center sm:justify-start">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setAvatarBuilderOpen(true)}
                    className="rounded-full bg-white/15 hover:bg-white/25 text-white font-extrabold text-xs h-8 px-3.5 backdrop-blur-xs gap-1.5 shadow-sm border border-white/20"
                  >
                    <Shirt className="h-3.5 w-3.5 text-pink-300" />
                    Personalizar avatar
                  </Button>
                </div>

                {/* Métricas e Estatísticas Reais da Gamificação */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-3">
                  {/* Nível */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/10 text-xs font-black backdrop-blur-xs border border-white/10">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Nível {user?.level || 1}</span>
                  </div>

                  {/* XP Total */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/10 text-xs font-black backdrop-blur-xs border border-white/10">
                    <Award className="h-3.5 w-3.5 text-pink-300" />
                    <span>{(user?.xp_total || 0).toLocaleString('pt-BR')} XP Total</span>
                  </div>

                  {/* Ofensiva */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/10 text-xs font-black backdrop-blur-xs border border-white/10">
                    <Flame className="h-3.5 w-3.5 text-orange-400" />
                    <span>{user?.streak || 0} dias de ofensiva</span>
                  </div>

                  {/* Ranking Geral Dinâmico */}
                  <Link
                    to="/comunidade/ranking"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-fuchsia-500/25 text-xs font-black backdrop-blur-xs border border-fuchsia-300/30 hover:bg-fuchsia-500/40 transition"
                    title="Ver classificação geral no mural de ranking"
                  >
                    <Trophy className="h-3.5 w-3.5 text-fuchsia-300" />
                    <span>
                      {loadingRank ? 'Carregando ranking…' : `#${rankPosition || 1} no Ranking`}
                    </span>
                  </Link>
                </div>

                {/* Barra de Progresso para o Próximo Nível */}
                <div className="pt-3 max-w-xl">
                  <div className="flex items-center justify-between text-[11px] font-black text-violet-200 pb-1">
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-amber-300" />
                      Rumo ao Nível {currentLevel + 1}
                    </span>
                    <span className="font-mono">
                      {xpCurrentInLevel} / 200 XP ({levelProgressPct}%)
                    </span>
                  </div>
                  <Progress
                    value={levelProgressPct}
                    className="h-2 rounded-full bg-black/30 [&>div]:bg-gradient-to-r [&>div]:from-amber-400 [&>div]:to-pink-400"
                  />
                </div>

                {/* Compartilhar XP no Feed (Frente 4) */}
                <div className="pt-3 max-w-xl space-y-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={sharingXp}
                    onClick={handleShareXp}
                    className="rounded-full bg-white/15 hover:bg-white/25 text-white font-extrabold text-xs h-8 px-3.5 backdrop-blur-xs gap-1.5 shadow-sm border border-white/20"
                  >
                    <Share2
                      className={cn('h-3.5 w-3.5 text-amber-300', sharingXp && 'animate-spin')}
                    />
                    {sharingXp ? 'Publicando…' : 'Compartilhar XP no Feed'}
                  </Button>
                  {shareXpFeedback && (
                    <p
                      role="status"
                      className={cn(
                        'text-[11px] font-bold',
                        shareXpFeedback.ok ? 'text-emerald-300' : 'text-pink-300',
                      )}
                    >
                      {shareXpFeedback.msg}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Efeitos visuais decorativos de fundo */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-pink-500/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-violet-600/30 blur-3xl" />
          </div>

          {/* Seção 0: Status da Assinatura Premium */}
          <PremiumStatusCard user={user} />

          {/* Seção 1: Inserção e Gestão Direta de Foto de Perfil */}
          <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-violet-100 pb-4 dark:border-violet-900/40">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white shadow-xs">
                  <Camera className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-foreground">Foto de Perfil (Avatar)</h2>
                  <p className="text-xs text-muted-foreground">
                    Exibida no seu cartão de membro, no ranking, na barra de navegação e em
                    comentários da comunidade.
                  </p>
                </div>
              </div>

              {/* Botão de Atalho para Modo Avançado se for Admin Master */}
              {isAdminMaster && (
                <button
                  type="button"
                  onClick={() => setAdvancedMode(!advancedMode)}
                  className="text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 inline-flex items-center gap-1.5"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  {advancedMode ? 'Desativar modo avançado' : 'Ativar edição avançada'}
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-5 p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-violet-50/70 via-pink-50/40 to-violet-50/70 dark:from-violet-950/30 dark:via-pink-950/20 dark:to-violet-950/30 border border-violet-100 dark:border-violet-900/40">
              <div className="flex items-center gap-4 text-center sm:text-left">
                <div className="relative shrink-0">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Prévia do Avatar"
                      className="h-16 w-16 rounded-full object-cover ring-3 ring-pink-500 shadow-md"
                    />
                  ) : (
                    <MemberAvatar
                      user={user}
                      size="lg"
                      className="h-16 w-16 ring-3 ring-violet-300 shadow-md"
                    />
                  )}
                  {avatarPreview && (
                    <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-amber-950 shadow">
                      ●
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <strong className="block text-sm font-black text-foreground">
                    {user?.avatar ? 'Foto personalizada ativa' : 'Utilizando avatar com iniciais'}
                  </strong>
                  <p className="text-xs text-muted-foreground max-w-md">
                    Formatos suportados: JPG, PNG ou WebP de até 5MB. A imagem será recortada
                    proporcionalmente em formato circular.
                  </p>
                  {avatarFile && (
                    <span className="inline-block text-[11px] font-bold text-pink-600 dark:text-pink-400">
                      Arquivo selecionado: {avatarFile.name} ({(avatarFile.size / 1024).toFixed(0)}{' '}
                      KB) — clique em "Salvar foto agora"
                    </span>
                  )}
                </div>
              </div>

              {/* Ações de Upload / Remoção / Salvar Rápido */}
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 w-full sm:w-auto">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={handleAvatarSelect}
                  className="hidden"
                />

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl text-xs font-black border-violet-200 hover:bg-violet-100/60 dark:border-violet-800"
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                  {user?.avatar || avatarPreview ? 'Trocar foto' : 'Enviar foto'}
                </Button>

                {avatarFile && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={savingAvatarQuick}
                    onClick={handleSaveAvatarOnly}
                    className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs hover:opacity-90"
                  >
                    {savingAvatarQuick ? (
                      <>
                        <LoaderCircle className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        Salvando…
                      </>
                    ) : (
                      <>
                        <Save className="mr-1.5 h-3.5 w-3.5" />
                        Salvar foto agora
                      </>
                    )}
                  </Button>
                )}

                {(user?.avatar || avatarPreview) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={savingAvatarQuick}
                    onClick={handleRemoveAvatar}
                    className="rounded-xl text-xs font-black text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    title="Remover foto de perfil e voltar ao avatar padrão"
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Remover foto
                  </Button>
                )}
              </div>
            </div>
          </Surface>

          {/* Seção 2: Painel de Edição Avançada Exclusivo para admin_master */}
          {isAdminMaster && advancedMode && (
            <Surface className="rounded-[24px] border-2 border-amber-300/80 bg-gradient-to-br from-amber-50/40 via-white to-violet-50/40 p-6 sm:p-7 shadow-md dark:border-amber-600/50 dark:bg-card/90 space-y-6 animate-in slide-in-from-top-2 duration-300">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-amber-200/80 pb-4 dark:border-amber-800/40">
                <div className="flex items-center gap-3">
                  <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white shadow-md">
                    <Crown className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-black text-foreground">
                        Edição Avançada Executiva
                      </h2>
                      <span className="rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-black text-amber-950 dark:bg-amber-950 dark:text-amber-200 uppercase">
                        Admin Master
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Ajuste direto dos parâmetros de gamificação e privilégios acadêmicos no banco
                      PocketBase.
                    </p>
                  </div>
                </div>

                <div className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 px-3 py-1 rounded-xl">
                  ID do Usuário: <code className="font-mono">{user?.id}</code>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {/* XP Total */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-pink-500" />
                    XP Total Acumulado
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={adminXpTotal}
                    onChange={(e) => setAdminXpTotal(Number(e.target.value))}
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[10px] text-muted-foreground block">
                    Define o total de pontos históricos e afeta a posição no ranking geral.
                  </span>
                </div>

                {/* XP Mensal */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-amber-500" />
                    XP do Mês
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={adminXpMonth}
                    onChange={(e) => setAdminXpMonth(Number(e.target.value))}
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[10px] text-muted-foreground block">
                    Utilizado no ranking da temporada mensal.
                  </span>
                </div>

                {/* Nível */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                    Nível Acadêmico
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={adminLevel}
                    onChange={(e) => setAdminLevel(Number(e.target.value))}
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[10px] text-muted-foreground block">
                    Exibido na estrela e no selo de nível do estudante.
                  </span>
                </div>

                {/* Ofensiva (Streak) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-orange-500" />
                    Ofensiva (Dias Consecutivos)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={adminStreak}
                    onChange={(e) => setAdminStreak(Number(e.target.value))}
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[10px] text-muted-foreground block">
                    Contador de dias de estudo sem falhar.
                  </span>
                </div>

                {/* Papel do Usuário (Role) */}
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                  <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                    <Crown className="h-3.5 w-3.5 text-amber-500" />
                    Papel Acadêmico / Permissão no Portal
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                    {(
                      [
                        'visitante',
                        'estudante',
                        'estudante_premium',
                        'professor',
                        'vendedor',
                        'admin_master',
                      ] as UserRole[]
                    ).map((r) => {
                      const cfg = USER_ROLES[r]
                      const active = adminRole === r
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setAdminRole(r)}
                          className={cn(
                            'flex flex-col items-center justify-center p-2.5 rounded-xl text-xs font-black transition border',
                            active
                              ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white border-transparent shadow-xs'
                              : 'bg-background hover:bg-violet-50 text-muted-foreground dark:hover:bg-white/5 border-violet-100 dark:border-violet-900/40',
                          )}
                        >
                          <span className="text-base mb-1">{cfg?.icon}</span>
                          <span className="text-[11px] leading-tight text-center">
                            {cfg?.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <span className="text-[11px] text-muted-foreground block">
                    Atenção: alterar o papel deste usuário atualizará imediatamente suas permissões
                    nos menus executivos e na Sala de Aula.
                  </span>
                </div>
              </div>
            </Surface>
          )}

          {/* Seção 3: Informações Cadastrais Principais */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-6 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-6">
              <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-violet-900/40">
                <div className="flex items-center gap-2.5">
                  <User className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                  <div>
                    <h2 className="text-base font-black text-foreground">Informações Cadastrais</h2>
                    <p className="text-xs text-muted-foreground">
                      Altere seus dados visíveis para a comunidade acadêmica.
                    </p>
                  </div>
                </div>

                <Link
                  to="/comunidade/minha-conta?secao=seguranca"
                  className="text-xs font-black text-violet-600 hover:text-violet-700 dark:text-violet-400 inline-flex items-center gap-1"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Alterar Senha
                </Link>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {/* Nome de Exibição */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground">Nome de Exibição</label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Seu nome completo"
                    className={cn(
                      'rounded-xl text-xs font-bold',
                      fieldErrors.name && 'border-red-500',
                    )}
                  />
                  {fieldErrors.name && (
                    <span className="text-[11px] font-bold text-red-500">{fieldErrors.name}</span>
                  )}
                </div>

                {/* E-mail (Somente Leitura) */}
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-foreground flex items-center justify-between">
                    <span>E-mail da Conta</span>
                    <span className="text-[10px] font-bold text-muted-foreground uppercase bg-muted px-2 py-0.5 rounded-full">
                      Somente Leitura
                    </span>
                  </label>
                  <div className="relative">
                    <Input
                      type="email"
                      value={user?.email || ''}
                      readOnly
                      disabled
                      className="rounded-xl text-xs font-bold bg-muted/60 text-muted-foreground cursor-not-allowed pl-9"
                    />
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  </div>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Info className="h-3 w-3 shrink-0" />
                    O endereço de e-mail é a chave de login e não pode ser alterado diretamente por
                    aqui.
                  </span>
                </div>

                {/* Telefone / WhatsApp */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-black text-foreground">
                    WhatsApp / Celular (com DDD)
                  </label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(69) 98412-9320"
                    className="rounded-xl text-xs font-bold"
                  />
                  <span className="text-[11px] text-muted-foreground block">
                    Utilizado para avisos oficiais de aulas ao vivo e sincronização com o gateway de
                    WhatsApp.
                  </span>
                </div>

                {/* Mini-biografia */}
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-xs font-black text-foreground">
                    Bio / Mini-descrição Acadêmica
                  </label>
                  <Textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    placeholder="Conte um pouco sobre seus objetivos, concurso almejado, faculdade ou motivação..."
                    className="rounded-xl text-xs font-medium"
                  />
                  <span className="text-[11px] text-muted-foreground block">
                    Aparece no seu cartão público de estudante e na listagem de membros.
                  </span>
                </div>
              </div>

              {/* Trilhas de Interesse */}
              <div className="space-y-3 pt-3 border-t border-violet-100 dark:border-violet-900/40">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      Trilhas de Interesse
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Selecione as áreas que personalizam seus cursos recomendados e o mural do
                      estudante.
                    </p>
                  </div>
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                    {selectedTracks.length} ativas
                  </span>
                </div>

                {/* Chips de seleção */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {TRACKS_OF_INTEREST.map((item) => {
                    const active = selectedTracks.includes(item.label)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleTrack(item.label)}
                        className={cn(
                          'flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition',
                          active
                            ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs'
                            : 'border border-violet-100 bg-background/70 text-muted-foreground hover:border-violet-300 hover:text-foreground dark:border-violet-900/40',
                        )}
                      >
                        {active ? <Check className="h-3 w-3" /> : <Tag className="h-3 w-3" />}
                        {item.label}
                      </button>
                    )
                  })}
                </div>

                {/* Campo para adicionar trilha personalizada */}
                <div className="flex gap-2 max-w-md pt-2">
                  <Input
                    value={customTrackInput}
                    onChange={(e) => setCustomTrackInput(e.target.value)}
                    placeholder="Outra trilha de estudo..."
                    className="rounded-xl text-xs font-bold"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        handleAddCustomTrack()
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddCustomTrack}
                    className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                  >
                    Adicionar
                  </Button>
                </div>
              </div>

              {/* Botão de Envio Principal */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-violet-100 dark:border-violet-900/40">
                <span className="text-xs text-muted-foreground">
                  {isAdminMaster && advancedMode
                    ? 'Modo Avançado ativo: dados de perfil e gamificação serão salvos no PocketBase.'
                    : 'Os dados são sincronizados no seu registro do PocketBase.'}
                </span>

                <Button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto rounded-2xl bg-gradient-to-r from-violet-600 to-pink-600 px-7 py-2.5 text-xs font-black text-white shadow-md shadow-violet-500/20 hover:opacity-95"
                >
                  {saving ? (
                    <>
                      <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                      Salvando perfil…
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Salvar perfil {isAdminMaster && advancedMode ? '(Modo Avançado)' : ''}
                    </>
                  )}
                </Button>
              </div>
            </Surface>
          </form>

          {/* Seção 4: Vitrine de Medalhas & Conquistas Desbloqueadas */}
          <CommunityBadgesShowcaseCard userId={user?.id} />

          {/* Seção 5: Cursos em Andamento com Progresso */}
          <StudentCoursesProgressSection userId={user?.id} />

          {/* Seção 6: Histórico / Atividade Recente (Posts, Comentários, Aulas) */}
          <StudentRecentActivitySection userId={user?.id} />

          {/* Seção 7: Recompensas — saldo de XP, prêmios disponíveis e histórico de resgates */}
          <StudentRewardsSection userId={user?.id} />

          {/* Seção 8: Certificados emitidos — conclusões de cursos e aulas */}
          <StudentCertificatesSection userId={user?.id} />
        </>
      )}

      {/* Modal de personalização do avatar */}
      <AvatarBuilderModal
        open={avatarBuilderOpen}
        onOpenChange={setAvatarBuilderOpen}
        user={user}
        onSaved={async () => {
          await refreshUser()
          toast.success('Avatar atualizado!')
        }}
      />
    </div>
  )
}
