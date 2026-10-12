import { useEffect, useRef, useState } from 'react'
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
  Calendar,
  Flame,
  ArrowRight,
  Info,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth, translatedFieldErrors } from '@/contexts/AuthContext'
import { PageHeader, Surface, MemberAvatar } from '@/components/community/CommunityUI'
import { RoleBadge } from '@/components/common/RoleBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useSearchParams } from 'react-router-dom'
import { updateUserProfile } from '@/services/community'
import { getUserPermissions } from '@/lib/roles'
import { PortfolioEditorTab } from '@/components/community/PortfolioEditorTab'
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
  const activeTab = searchParams.get('aba') === 'portfolio' ? 'portfolio' : 'perfil'

  const perms = getUserPermissions(user)
  const isPremium = perms.isPremium
  const isAdmin = perms.isAdminMaster

  const fileInputRef = useRef<HTMLInputElement>(null)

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
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (user) {
      setName(user.name || '')
      setBio(user.bio || '')
      setPhone(user.phone || '')
      if (user.topics && Array.isArray(user.topics) && user.topics.length > 0) {
        setSelectedTracks(user.topics)
      }
    }
  }, [user])

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast.error('Selecione uma imagem válida (JPG, PNG ou WebP).')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('A imagem de perfil deve ter no máximo 5MB.')
      return
    }
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
    toast.success('Foto selecionada! Clique em "Salvar perfil" para confirmar.')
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
      await updateUserProfile({
        name: name.trim(),
        bio: bio.trim(),
        phone: phone.trim(),
        topics: selectedTracks,
        avatar: avatarFile,
      })
      await refreshUser()
      setAvatarFile(null)
      toast.success('Perfil atualizado com sucesso no PocketBase!')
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
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      <PageHeader
        eyebrow="MINHA JORNADA"
        title="Perfil do Usuário"
        description="Visualize e atualize suas informações pessoais, foto de perfil, mini-biografia, trilhas de interesse e portfólio profissional por curso."
      />

      {/* Navegação por Abas: Perfil Cadastral vs Portfólio Profissional */}
      <div className="flex items-center gap-2 border-b border-violet-100 dark:border-violet-900/40 pb-2">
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
      </div>

      {activeTab === 'portfolio' ? (
        <PortfolioEditorTab user={user} isPremium={isPremium} isAdmin={isAdmin} />
      ) : (
        <>
          {/* Cartão de Resumo Superior com Gradiente Roxo Oficial */}
          <div className="relative overflow-hidden rounded-[26px] border border-violet-200/80 bg-gradient-to-r from-violet-900 via-indigo-900 to-purple-900 p-6 sm:p-8 text-white shadow-xl dark:border-violet-800/60">
            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
              {/* Avatar com badge */}
              <div className="relative shrink-0">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Prévia do Avatar"
                    className="h-28 w-28 rounded-full object-cover ring-4 ring-pink-400 shadow-xl"
                  />
                ) : (
                  <MemberAvatar
                    user={user}
                    size="lg"
                    className="h-28 w-28 ring-4 ring-violet-300 shadow-xl"
                  />
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full bg-pink-500 text-white shadow-lg hover:bg-pink-600 transition"
                  title="Trocar foto de perfil"
                >
                  <Camera className="h-4 w-4" />
                </button>
              </div>

              {/* Dados do Header */}
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                    {user?.name || 'Estudante'}
                  </h1>
                  <RoleBadge user={user} size="sm" />
                </div>

                <p className="text-xs sm:text-sm text-violet-200 flex items-center justify-center sm:justify-start gap-1.5">
                  <Mail className="h-3.5 w-3.5 opacity-80" />
                  <span>{user?.email || 'email@mudarcurso.com.br'}</span>
                </p>

                {user?.bio && (
                  <p className="text-xs sm:text-sm text-violet-100/90 italic pt-1 max-w-xl">
                    "{user.bio}"
                  </p>
                )}

                {/* Badges de Gamificação & Status */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-xs font-black backdrop-blur-xs">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Nível {user?.level || 1}
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-xs font-black backdrop-blur-xs">
                    <Award className="h-3.5 w-3.5 text-pink-300" />
                    {user?.xp_total || 0} XP Total
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/15 text-xs font-black backdrop-blur-xs">
                    <Flame className="h-3.5 w-3.5 text-orange-400" />
                    {user?.streak || 0} dias de ofensiva
                  </span>
                </div>
              </div>
            </div>

            {/* Efeito decorativo de fundo */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-pink-500/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-violet-500/20 blur-3xl" />
          </div>

          {/* Formulário de Edição de Perfil */}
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

              {/* Upload de Foto (Avatar) */}
              <div className="pt-2 border-t border-violet-100 dark:border-violet-900/40">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-violet-100 dark:bg-violet-900/60 grid place-items-center text-violet-600 dark:text-violet-300 shrink-0">
                      <Upload className="h-5 w-5" />
                    </div>
                    <div>
                      <strong className="block text-xs font-black text-foreground">
                        Foto de Perfil (Avatar)
                      </strong>
                      <span className="text-[11px] text-muted-foreground">
                        Selecione uma imagem quadrada (JPG, PNG ou WebP até 5MB).
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
                    >
                      <Upload className="mr-1.5 h-3.5 w-3.5" /> Escolher nova foto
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
                        Remover
                      </Button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarSelect}
                      className="hidden"
                    />
                  </div>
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

              {/* Botão de Envio */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-violet-100 dark:border-violet-900/40">
                <span className="text-xs text-muted-foreground">
                  Os dados são sincronizados no seu registro do PocketBase.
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
                      Salvar perfil
                    </>
                  )}
                </Button>
              </div>
            </Surface>
          </form>
        </>
      )}
    </div>
  )
}
