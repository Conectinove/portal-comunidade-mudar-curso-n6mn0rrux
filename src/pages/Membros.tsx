import { useEffect, useState } from 'react'
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flame,
  LoaderCircle,
  Search,
  Swords,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { MemberAvatar, PageHeader, SearchField, Surface } from '@/components/community/CommunityUI'
import { FriendDuelComparisonCard } from '@/components/community/FriendDuelComparisonCard'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  getFriendDuelHistories,
  listBadges,
  listFriendDuels,
  listFriendships,
  listMemberPosts,
  listMembers,
  respondFriendRequest,
  sendFriendRequest,
} from '@/services/community'
import type {
  BadgeRecord,
  FriendDuelComparison,
  FriendDuelHistory,
  FriendshipRecord,
  PostRecord,
  UserRecord,
} from '@/types/community'

export default function Membros() {
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState<'directory' | 'duels' | 'requests'>(() => {
    const qAba = searchParams.get('aba')
    if (qAba === 'duelos' || qAba === 'duelo') return 'duels'
    if (qAba === 'solicitacoes' || qAba === 'convites') return 'requests'
    return 'directory'
  })
  const [members, setMembers] = useState<UserRecord[]>([])
  const [friendships, setFriendships] = useState<FriendshipRecord[]>([])
  const [duels, setDuels] = useState<FriendDuelComparison[]>([])
  const [duelHistories, setDuelHistories] = useState<Record<string, FriendDuelHistory>>({})
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingDuels, setLoadingDuels] = useState(false)
  const [sendingRequestTo, setSendingRequestTo] = useState<string | null>(null)
  const [respondingTo, setRespondingTo] = useState<string | null>(null)
  const [selected, setSelected] = useState<UserRecord | null>(null)
  const [posts, setPosts] = useState<PostRecord[]>([])
  const [badges, setBadges] = useState<BadgeRecord[]>([])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(search)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])
  const loadFriendData = async () => {
    try {
      const [fList, dList, hMap] = await Promise.all([
        listFriendships(),
        listFriendDuels(),
        getFriendDuelHistories(),
      ])
      setFriendships(fList)
      setDuels(dList)
      setDuelHistories(hMap)
    } catch {
      // Ignora erro suave
    }
  }

  useEffect(() => {
    setLoading(true)
    Promise.all([
      listMembers(page, debounced),
      listFriendships(),
      listFriendDuels(),
      getFriendDuelHistories(),
    ])
      .then(([result, fList, dList, hMap]) => {
        setMembers(result.items)
        setTotalPages(result.totalPages)
        setFriendships(fList)
        setDuels(dList)
        setDuelHistories(hMap)
      })
      .catch(() => toast.error('Não foi possível carregar os membros.'))
      .finally(() => setLoading(false))
  }, [page, debounced])
  const openProfile = async (member: UserRecord) => {
    setSelected(member)
    setPosts([])
    setBadges([])
    const [postRows, badgeRows] = await Promise.all([
      listMemberPosts(member.id),
      listBadges(member.id),
    ]).catch(() => [[], []] as [PostRecord[], BadgeRecord[]])
    setPosts(postRows.slice(0, 3))
    setBadges(badgeRows)
  }

  // Verificar status de amizade com cada membro
  const getFriendshipState = (targetId: string) => {
    if (!user || user.id === targetId) return 'self'
    const match = friendships.find(
      (f) =>
        (f.requester === user.id && f.target === targetId) ||
        (f.target === user.id && f.requester === targetId),
    )
    if (!match) return 'none'
    if (match.status === 'accepted') return 'friends'
    if (match.requester === user.id) return 'sent_pending'
    return 'received_pending'
  }

  const handleSendRequest = async (targetUser: UserRecord) => {
    setSendingRequestTo(targetUser.id)
    try {
      const created = await sendFriendRequest(targetUser.id)
      setFriendships((prev) => [...prev, created])
      toast.success(`Convite de amizade enviado para ${targetUser.name}!`)
      void loadFriendData()
    } catch {
      toast.error('Não foi possível enviar o convite de amizade.')
    } finally {
      setSendingRequestTo(null)
    }
  }

  const handleRespondRequest = async (
    friendshipId: string,
    action: 'accepted' | 'rejected',
    friendName?: string,
  ) => {
    setRespondingTo(friendshipId)
    try {
      const updated = await respondFriendRequest(friendshipId, action)
      setFriendships((prev) => prev.map((f) => (f.id === updated.id ? updated : f)))
      if (action === 'accepted') {
        toast.success(
          `Agora você e ${friendName || 'seu amigo'} são amigos! Duelo de XP liberado. ⚔️`,
        )
      } else {
        toast.info('Convite recusado.')
      }
      void loadFriendData()
    } catch {
      toast.error('Erro ao responder convite.')
    } finally {
      setRespondingTo(null)
    }
  }

  const pendingIncoming = friendships.filter((f) => f.target === user?.id && f.status === 'pending')

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PESSOAS QUE INSPIRAM"
        title="Membros & Amizades"
        description="Conheça colegas de estudo, faça amizades e acompanhe sua evolução no Duelo de XP Semanal!"
        action={
          <div className="filter-tabs flex flex-wrap gap-1">
            <button
              className={cn(tab === 'directory' && 'active')}
              onClick={() => setTab('directory')}
            >
              <Users className="mr-1.5 h-3.5 w-3.5 inline" />
              Diretório
            </button>
            <button
              className={cn(
                tab === 'duels' && 'active',
                'text-violet-600 dark:text-violet-400 font-extrabold',
              )}
              onClick={() => {
                setTab('duels')
                void loadFriendData()
              }}
            >
              <Swords className="mr-1.5 h-3.5 w-3.5 inline text-pink-500" />
              Duelo de XP ({duels.length})
            </button>
            <button
              className={cn(tab === 'requests' && 'active', 'relative')}
              onClick={() => setTab('requests')}
            >
              Solicitações
              {pendingIncoming.length > 0 && (
                <span className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-pink-500 text-[9px] font-black text-white">
                  {pendingIncoming.length}
                </span>
              )}
            </button>
          </div>
        }
      />

      {tab === 'duels' ? (
        /* ABA: DUELO DE XP SEMANAL ENTRE AMIGOS */
        <div className="space-y-4">
          <div className="rounded-3xl border border-pink-200/80 bg-gradient-to-br from-violet-600/15 via-pink-500/10 to-amber-500/15 p-5 dark:border-pink-900/40">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 text-white shadow-md">
                  <Swords className="h-6 w-6" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-pink-700 dark:bg-pink-950 dark:text-pink-300">
                      Semana Atual
                    </span>
                    <span className="text-xs font-bold text-muted-foreground">
                      Segunda a Domingo
                    </span>
                  </div>
                  <h3 className="text-base font-black text-foreground mt-0.5">
                    Duelo de XP Semanal com Amigos
                  </h3>
                </div>
              </div>
              <p className="text-xs text-muted-foreground max-w-sm sm:text-right">
                Compare seu ritmo de estudo com quem está na mesma caminhada. Cada acerto em
                simulados e aula completada conta!
              </p>
            </div>
          </div>

          {duels.length === 0 ? (
            <Surface className="p-8 text-center space-y-3">
              <Swords className="mx-auto h-9 w-9 text-pink-400" />
              <h4 className="font-bold text-sm">Você ainda não possui amigos adicionados</h4>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Vá até a aba <strong>Diretório</strong> e clique em <strong>Adicionar Amigo</strong>{' '}
                em qualquer colega para iniciar o duelo de XP semanal!
              </p>
              <Button
                onClick={() => setTab('directory')}
                className="gradient-button rounded-full text-xs font-black"
              >
                <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                Explorar Membros
              </Button>
            </Surface>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {duels.map((duel) => (
                <FriendDuelComparisonCard
                  key={duel.friendshipId}
                  duel={duel}
                  history={duelHistories[duel.friendshipId]}
                  onDuelUpdated={loadFriendData}
                />
              ))}
            </div>
          )}
        </div>
      ) : tab === 'requests' ? (
        /* ABA: SOLICITAÇÕES DE AMIZADE */
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black">Convites Recebidos</h3>
            <span className="text-xs font-bold text-muted-foreground">
              {pendingIncoming.length} pendente(s)
            </span>
          </div>

          {pendingIncoming.length === 0 ? (
            <Surface className="p-8 text-center">
              <UserCheck className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-xs font-bold text-muted-foreground">
                Nenhuma solicitação de amizade pendente no momento.
              </p>
            </Surface>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {pendingIncoming.map((req) => {
                const requesterUser = req.expand?.requester
                return (
                  <Surface
                    key={req.id}
                    className="p-4 flex items-center justify-between gap-3 border-violet-100 dark:border-violet-900/50"
                  >
                    <div className="flex items-center gap-3">
                      <MemberAvatar user={requesterUser} size="lg" />
                      <div>
                        <strong className="block text-sm font-black">
                          {requesterUser?.name || 'Membro'}
                        </strong>
                        <span className="text-xs text-muted-foreground">
                          Nível {requesterUser?.level || 1} · {requesterUser?.xp_total || 0} XP
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleRespondRequest(req.id, 'rejected', requesterUser?.name)
                        }
                        disabled={respondingTo === req.id}
                        className="h-8 w-8 p-0 rounded-full text-muted-foreground hover:text-rose-600"
                        title="Recusar"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          handleRespondRequest(req.id, 'accepted', requesterUser?.name)
                        }
                        disabled={respondingTo === req.id}
                        className="gradient-button h-8 px-3 rounded-full text-xs font-black"
                      >
                        <Check className="mr-1 h-3.5 w-3.5" />
                        Aceitar
                      </Button>
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
        </div>
      ) : (
        /* ABA: DIRETÓRIO DE MEMBROS */
        <>
          <SearchField value={search} onChange={setSearch} placeholder="Buscar membro pelo nome…" />
          {loading ? (
            <div className="grid min-h-52 place-items-center">
              <LoaderCircle className="animate-spin text-violet-500" />
            </div>
          ) : (
            <div className="member-directory">
              {members.map((member) => {
                const friendState = getFriendshipState(member.id)
                const isSelf = friendState === 'self'
                const isFriends = friendState === 'friends'
                const isSentPending = friendState === 'sent_pending'
                const isReceivedPending = friendState === 'received_pending'
                const isBusy = sendingRequestTo === member.id

                return (
                  <Surface key={member.id} className="member-directory-card card-lift">
                    <MemberAvatar user={member} size="xl" />
                    <h3>{member.name || 'Membro'}</h3>
                    <span className="soft-badge">Nível {member.level || 1}</span>
                    <p>{member.bio || 'Construindo uma nova etapa da jornada acadêmica.'}</p>
                    <div>
                      <span>
                        <Trophy />
                        {member.xp_total || 0} XP
                      </span>
                      <span>🔥 {member.streak || 0} dias</span>
                    </div>

                    <div className="mt-4 flex flex-col gap-2 w-full">
                      {!isSelf && (
                        <>
                          {isFriends ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setTab('duels')}
                              className="w-full rounded-full font-black text-xs border-pink-200 text-pink-700 hover:bg-pink-50 dark:border-pink-800 dark:text-pink-300"
                            >
                              <Swords className="mr-1.5 h-3.5 w-3.5 text-pink-500" />
                              Ver Duelo de XP
                            </Button>
                          ) : isSentPending ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled
                              className="w-full rounded-full font-black text-xs text-muted-foreground"
                            >
                              Convite enviado…
                            </Button>
                          ) : isReceivedPending ? (
                            <Button
                              size="sm"
                              onClick={() => setTab('requests')}
                              className="gradient-button w-full rounded-full font-black text-xs"
                            >
                              Responder convite
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleSendRequest(member)}
                              disabled={isBusy}
                              className="gradient-button w-full rounded-full font-black text-xs shadow-xs"
                            >
                              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                              {isBusy ? 'Enviando…' : 'Adicionar amigo'}
                            </Button>
                          )}
                        </>
                      )}

                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full rounded-full font-extrabold text-xs"
                        onClick={() => void openProfile(member)}
                      >
                        Ver perfil
                      </Button>
                    </div>
                  </Surface>
                )
              })}
            </div>
          )}
          <div className="flex items-center justify-center gap-3">
            <Button
              size="icon"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
              className="rounded-full"
            >
              <ChevronLeft />
            </Button>
            <span className="text-xs font-extrabold">
              Página {page} de {Math.max(1, totalPages)}
            </span>
            <Button
              size="icon"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-full"
            >
              <ChevronRight />
            </Button>
          </div>
        </>
      )}

      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto border-violet-100 sm:max-w-md dark:border-violet-900">
          <SheetHeader className="text-left">
            <div className="mb-3">
              <MemberAvatar user={selected} size="xl" />
            </div>
            <SheetTitle className="text-2xl font-black">{selected?.name}</SheetTitle>
            <SheetDescription>
              {selected?.bio || 'Membro da Comunidade MudarCurso.'}
            </SheetDescription>
          </SheetHeader>
          <div className="mt-6 grid grid-cols-3 gap-2">
            {[
              ['Nível', selected?.level || 1],
              ['XP', selected?.xp_total || 0],
              ['Ofensiva', `${selected?.streak || 0}d`],
            ].map(([label, value]) => (
              <span
                key={label}
                className="rounded-2xl bg-violet-50 p-3 text-center dark:bg-white/5"
              >
                <strong className="block text-lg text-violet-600">{value}</strong>
                <small className="text-[9px] font-black uppercase text-muted-foreground">
                  {label}
                </small>
              </span>
            ))}
          </div>
          <h3 className="mt-7 flex items-center gap-2 font-black">
            <Award className="h-4 w-4 text-violet-500" />
            Crachás
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {badges.length ? (
              badges.map((badge) => (
                <span className="soft-badge" key={badge.id}>
                  {badge.label}
                </span>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">Nenhum crachá público ainda.</span>
            )}
          </div>
          <h3 className="mt-7 flex items-center gap-2 font-black">
            <FileText className="h-4 w-4 text-violet-500" />
            Posts recentes
          </h3>
          <div className="mt-3 space-y-3">
            {posts.length ? (
              posts.map((post) => (
                <div
                  key={post.id}
                  className="rounded-2xl bg-violet-50/60 p-4 text-xs leading-relaxed dark:bg-white/[.035]"
                >
                  {post.content}
                </div>
              ))
            ) : (
              <span className="text-xs text-muted-foreground">Nenhuma publicação recente.</span>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
