import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  MessageSquare,
  MessageCircle,
  GraduationCap,
  Clock,
  Sparkles,
  ChevronRight,
  Calendar,
  Flame,
  Award,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Surface } from '@/components/community/CommunityUI'
import { Badge } from '@/components/ui/badge'

export interface StudentActivityItem {
  id: string
  type: 'post' | 'comment' | 'lesson'
  title: string
  subtitle?: string
  date: string
  xp?: number
  url?: string
}

interface StudentRecentActivitySectionProps {
  userId?: string
}

export const StudentRecentActivitySection: React.FC<StudentRecentActivitySectionProps> = ({
  userId,
}) => {
  const [activities, setActivities] = useState<StudentActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const uid = userId || pb.authStore.record?.id
    if (!uid) {
      setLoading(false)
      return
    }

    let isMounted = true

    async function loadActivities() {
      setLoading(true)
      const list: StudentActivityItem[] = []

      // 1. Posts do usuário
      try {
        const postsRes = await pb.collection('posts').getList(1, 5, {
          filter: `author = "${uid}"`,
          sort: '-created',
          requestKey: null,
        })
        for (const p of postsRes.items) {
          list.push({
            id: `post-${p.id}`,
            type: 'post',
            title: p.title || 'Publicou um novo post no feed',
            subtitle: p.content ? p.content.slice(0, 100) + '...' : undefined,
            date: p.created,
            xp: 25,
            url: `/comunidade/feed?post=${p.id}`,
          })
        }
      } catch {
        /* ignore */
      }

      // 2. Comentários do usuário
      try {
        const commentsRes = await pb.collection('post_comments').getList(1, 5, {
          filter: `author = "${uid}"`,
          sort: '-created',
          requestKey: null,
        })
        for (const c of commentsRes.items) {
          list.push({
            id: `comment-${c.id}`,
            type: 'comment',
            title: 'Comentou em um post da comunidade',
            subtitle: c.content ? c.content.slice(0, 90) + '...' : undefined,
            date: c.created,
            xp: 10,
            url: c.post ? `/comunidade/feed?post=${c.post}` : undefined,
          })
        }
      } catch {
        /* ignore */
      }

      // 3. Aulas concluídas (lesson_progress)
      try {
        const lessonsRes = await pb.collection('lesson_progress').getList(1, 5, {
          filter: `user = "${uid}" && completed = true`,
          sort: '-updated',
          expand: 'lesson',
          requestKey: null,
        })
        for (const lp of lessonsRes.items) {
          const lesson = (lp as any)?.expand?.lesson
          list.push({
            id: `lesson-${lp.id}`,
            type: 'lesson',
            title: lesson?.title
              ? `Concluiu a aula: ${lesson.title}`
              : 'Concluiu uma aula na Sala de Aula',
            subtitle: lesson?.module_name || 'Módulo acadêmico MudarCurso',
            date: lp.updated || lp.created,
            xp: 50,
            url: '/comunidade/sala-de-aula',
          })
        }
      } catch {
        /* ignore */
      }

      // Ordena por data decrescente
      list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

      if (isMounted) {
        setActivities(list.slice(0, 8))
        setLoading(false)
      }
    }

    loadActivities()

    return () => {
      isMounted = false
    }
  }, [userId])

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  const getIcon = (type: StudentActivityItem['type']) => {
    switch (type) {
      case 'post':
        return <MessageSquare className="h-4 w-4 text-violet-500" />
      case 'comment':
        return <MessageCircle className="h-4 w-4 text-sky-500" />
      case 'lesson':
        return <GraduationCap className="h-4 w-4 text-emerald-500" />
    }
  }

  const getBadge = (type: StudentActivityItem['type']) => {
    switch (type) {
      case 'post':
        return (
          <Badge
            variant="outline"
            className="text-[10px] bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800"
          >
            Post no Feed
          </Badge>
        )
      case 'comment':
        return (
          <Badge
            variant="outline"
            className="text-[10px] bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800"
          >
            Comentário
          </Badge>
        )
      case 'lesson':
        return (
          <Badge
            variant="outline"
            className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
          >
            Aula Concluída
          </Badge>
        )
    }
  }

  return (
    <Surface className="rounded-[24px] border border-violet-100/90 bg-white/90 p-5 sm:p-7 shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-4">
      <div className="flex items-center justify-between border-b border-violet-100 pb-4 dark:border-violet-900/40">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-xs">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-foreground">Histórico & Atividade Recente</h2>
            <p className="text-xs text-muted-foreground">
              Acompanhe suas interações na comunidade, publicações e aulas finalizadas.
            </p>
          </div>
        </div>

        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
          {activities.length} registros
        </span>
      </div>

      {loading ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          Carregando histórico de atividades…
        </div>
      ) : activities.length === 0 ? (
        <div className="py-8 text-center space-y-2">
          <p className="text-xs text-muted-foreground">
            Nenhuma atividade recente registrada ainda. Participe da comunidade ou inicie uma aula
            para ver seu histórico aqui!
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link
              to="/comunidade/feed"
              className="text-xs font-bold text-violet-600 hover:underline inline-flex items-center gap-1"
            >
              Publicar no Feed <ChevronRight className="h-3 w-3" />
            </Link>
            <span className="text-muted-foreground">•</span>
            <Link
              to="/comunidade/sala-de-aula"
              className="text-xs font-bold text-violet-600 hover:underline inline-flex items-center gap-1"
            >
              Ir para Sala de Aula <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-violet-100/60 dark:divide-violet-900/40">
          {activities.map((item) => (
            <div
              key={item.id}
              className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 hover:bg-violet-50/40 dark:hover:bg-violet-950/20 px-2 rounded-xl transition"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-100/80 dark:bg-violet-900/40">
                  {getIcon(item.type)}
                </div>
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getBadge(item.type)}
                    <span className="text-xs font-bold text-foreground truncate max-w-md">
                      {item.title}
                    </span>
                  </div>
                  {item.subtitle && (
                    <p className="text-[11px] text-muted-foreground line-clamp-1">
                      {item.subtitle}
                    </p>
                  )}
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" /> {formatDate(item.date)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                {item.xp && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/50 px-2 py-0.5 rounded-lg border border-violet-200 dark:border-violet-800">
                    <Sparkles className="h-3 w-3 text-amber-500" /> +{item.xp} XP
                  </span>
                )}
                {item.url && (
                  <Link
                    to={item.url}
                    className="text-xs font-bold text-violet-600 hover:text-violet-800 dark:text-violet-400 inline-flex items-center gap-0.5 hover:underline"
                  >
                    Ver <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Surface>
  )
}
