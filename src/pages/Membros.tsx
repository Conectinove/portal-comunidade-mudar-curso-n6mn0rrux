import { useEffect, useState } from 'react'
import {
  Award,
  ChevronLeft,
  ChevronRight,
  FileText,
  LoaderCircle,
  Search,
  Trophy,
} from 'lucide-react'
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
import { listBadges, listMemberPosts, listMembers } from '@/services/community'
import type { BadgeRecord, PostRecord, UserRecord } from '@/types/community'

export default function Membros() {
  const [members, setMembers] = useState<UserRecord[]>([])
  const [search, setSearch] = useState('')
  const [debounced, setDebounced] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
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
  useEffect(() => {
    setLoading(true)
    listMembers(page, debounced)
      .then((result) => {
        setMembers(result.items)
        setTotalPages(result.totalPages)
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

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="PESSOAS QUE INSPIRAM"
        title="Membros da Comunidade"
        description="Conheça outras trajetórias, encontre afinidades e fortaleça sua rede de apoio."
        action={
          <span className="soft-badge">
            <Search className="mr-1 h-3 w-3" />
            Diretório
          </span>
        }
      />
      <SearchField value={search} onChange={setSearch} placeholder="Buscar membro pelo nome…" />
      {loading ? (
        <div className="grid min-h-52 place-items-center">
          <LoaderCircle className="animate-spin text-violet-500" />
        </div>
      ) : (
        <div className="member-directory">
          {members.map((member) => (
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
              <Button
                variant="outline"
                className="mt-4 w-full rounded-full font-extrabold"
                onClick={() => void openProfile(member)}
              >
                Ver perfil
              </Button>
            </Surface>
          ))}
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
