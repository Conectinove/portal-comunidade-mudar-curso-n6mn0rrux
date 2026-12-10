import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  Share2,
  Award,
  Flame,
  Zap,
  BookOpen,
  Gift,
  ExternalLink,
  GraduationCap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useToast } from '@/hooks/use-toast'
import {
  getPublicStudentProfile,
  levelFromXp,
  shareAchievementToFeed,
  type PublicProfileBadge,
} from '@/services/publicProfileService'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'

export default function PublicStudentProfile() {
  const { id = '' } = useParams()
  const { user: me } = useAuth()
  const { toast } = useToast()
  const [sharingId, setSharingId] = useState<string | null>(null)

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['public-student-profile', id],
    queryFn: () => getPublicStudentProfile(id),
    enabled: !!id,
    retry: 1,
  })

  // Compartilhar conquista — somente no próprio perfil (outros usuários: somente leitura)
  const isOwn = !!me?.id && me.id === id

  const handleShare = async (badge: PublicProfileBadge) => {
    setSharingId(badge.id)
    try {
      await shareAchievementToFeed({ badgeId: badge.id, badgeName: badge.name })
      toast({
        title: 'Conquista compartilhada!',
        description: `"${badge.name}" foi publicada no feed da comunidade.`,
      })
    } catch (err) {
      toast({
        title: 'Não foi possível compartilhar',
        description: err instanceof Error ? err.message : 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setSharingId(null)
    }
  }

  const xp = data?.profile.xp_total ?? 0
  const { level } = levelFromXp(xp, (data?.profile as { level?: number } | undefined)?.level)

  if (isError) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl px-4 py-10">
          <EmptyState
            icon={<Award className="h-8 w-8" />}
            title="Perfil não encontrado"
            desc="Este perfil não existe ou não está mais disponível."
            action={
              <Button asChild variant="outline">
                <Link to="/comunidade">
                  <ArrowLeft className="mr-2 h-4 w-4" /> Voltar para a comunidade
                </Link>
              </Button>
            }
          />
        </div>
      </div>
    )
  }

  const profile = data?.profile
  const avatarUrl =
    profile?.avatar && profile.collectionId
      ? pb.files.getURL({ id: profile.collectionId } as never, profile.avatar)
      : ''

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        <Button asChild variant="ghost" size="sm">
          <Link to="/comunidade">
            <ArrowLeft className="mr-2 h-4 w-4" /> Comunidade
          </Link>
        </Button>

        {isLoading || !profile ? (
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <Skeleton className="h-20 w-20 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <Avatar className="h-20 w-20">
                  {avatarUrl ? (
                    <AvatarImage src={avatarUrl} alt={`Avatar de ${profile.name}`} />
                  ) : null}
                  <AvatarFallback className="text-xl font-semibold">
                    {(profile.name || '?').charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-center sm:text-left">
                  <h1 className="text-2xl font-bold">{profile.name || 'Aluno'}</h1>
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <Badge className="gap-1" variant="secondary">
                      <Zap className="h-3.5 w-3.5" /> Nível {level}
                    </Badge>
                    <Badge className="gap-1" variant="secondary">
                      <Award className="h-3.5 w-3.5" /> {xp.toLocaleString('pt-BR')} XP
                    </Badge>
                    {profile.streak > 0 && (
                      <Badge className="gap-1" variant="secondary">
                        <Flame className="h-3.5 w-3.5" /> {profile.streak}{' '}
                        {profile.streak === 1 ? 'dia' : 'dias'} de ofensiva
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Conquistas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="h-5 w-5 text-primary" /> Conquistas
              {data?.badges?.length ? (
                <span className="ml-auto text-sm font-normal text-muted-foreground">
                  {data.badges.length} {data.badges.length === 1 ? 'conquista' : 'conquistas'}
                </span>
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : !data?.badges?.length ? (
              <EmptyState
                icon={<Award className="h-8 w-8" />}
                title="Nenhuma conquista ainda"
                desc="Conquistas aparecem aqui conforme o aluno avança na jornada."
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {data.badges.map((badge) => (
                  <li
                    key={badge.id}
                    className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-accent/40"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-lg">
                      {badge.icon || '🏅'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{badge.name}</p>
                      {badge.description ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {badge.description}
                        </p>
                      ) : null}
                    </div>
                    {isOwn && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleShare(badge)}
                        disabled={sharingId === badge.id}
                        aria-label={`Compartilhar a conquista ${badge.name} no feed`}
                      >
                        <Share2 className="mr-1.5 h-3.5 w-3.5" />
                        {sharingId === badge.id ? 'Compartilhando…' : 'Compartilhar'}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Materiais publicados */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-5 w-5 text-primary" /> Materiais publicados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : !data?.materials?.length ? (
              <EmptyState
                icon={<BookOpen className="h-8 w-8" />}
                title="Nenhum material publicado"
                desc="Os materiais publicados por este aluno aparecerão aqui."
              />
            ) : (
              <ul className="divide-y rounded-xl border">
                {data.materials.map((material) => (
                  <li key={material.id} className="flex items-center gap-3 p-3">
                    <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{material.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {[material.track, material.type].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    {material.external_url ? (
                      <Button asChild size="sm" variant="ghost">
                        <a href={material.external_url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span className="sr-only">Abrir material</span>
                        </a>
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Cursos matriculados */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <GraduationCap className="h-5 w-5 text-primary" /> Cursos
              {data?.courses?.length ? (
                <span className="ml-auto text-sm font-normal text-muted-foreground">
                  {data.courses.length} {data.courses.length === 1 ? 'matrícula' : 'matrículas'}
                </span>
              ) : null}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : !data?.courses?.length ? (
              <EmptyState
                icon={<GraduationCap className="h-8 w-8" />}
                title="Nenhum curso matriculado"
                desc="As matrículas em cursos do portal aparecem aqui."
              />
            ) : (
              <ul className="divide-y rounded-xl border">
                {data.courses.map((course) => (
                  <li key={course.id} className="flex items-center gap-3 p-3">
                    <GraduationCap className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/curso/${course.course_id}`}
                        className="truncate text-sm font-medium hover:underline"
                      >
                        {course.title}
                      </Link>
                    </div>
                    <Badge
                      variant={course.payment_status === 'paga' ? 'default' : 'secondary'}
                      className={
                        course.payment_status === 'cancelada'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200'
                          : course.payment_status === 'pendente'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                            : ''
                      }
                    >
                      {course.payment_status === 'paga'
                        ? 'Pagamento ok'
                        : course.payment_status === 'cancelada'
                          ? 'Cancelada'
                          : 'Pagamento pendente'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recompensas / resgates recentes */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Gift className="h-5 w-5 text-primary" /> Recompensas recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full rounded-xl" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            ) : !data?.redemptions?.length ? (
              <EmptyState
                icon={<Gift className="h-8 w-8" />}
                title="Nenhum resgate ainda"
                desc="Os resgates na loja de recompensas aparecem aqui."
              />
            ) : (
              <ul className="divide-y rounded-xl border">
                {data.redemptions.map((redemption) => (
                  <li key={redemption.id} className="flex items-center gap-3 p-3">
                    <Gift className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{redemption.reward_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {redemption.created
                          ? new Date(redemption.created).toLocaleDateString('pt-BR')
                          : ''}
                      </p>
                    </div>
                    <Badge
                      variant={redemption.status === 'concluido' ? 'default' : 'secondary'}
                      className="capitalize"
                    >
                      {redemption.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
