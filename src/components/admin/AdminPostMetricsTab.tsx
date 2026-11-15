import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  BarChart3,
  RefreshCw,
  ExternalLink,
  ThumbsUp,
  MessageCircle,
  GraduationCap,
  Eye,
  Inbox,
  ArrowUpDown,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Surface } from '@/components/community/CommunityUI'
import type { PostRecord } from '@/types/community'
import type { CentralPost } from '@/services/centralNewsletterService'
import { listCentralPosts } from '@/services/centralNewsletterService'

interface PostMetricsRow {
  id: string
  title: string
  authorName: string
  date: string
  votes: number
  comments: number
  views: number | null
  courseTitle: string
  origin: 'central' | 'feed'
}

type SortKey = 'title' | 'authorName' | 'date' | 'votes' | 'comments' | 'views' | 'courseTitle'

export function AdminPostMetricsTab() {
  const [rows, setRows] = useState<PostMetricsRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [sortAsc, setSortAsc] = useState(false)

  const loadPosts = useCallback(async () => {
    setLoading(true)
    try {
      const metricsRows: PostMetricsRow[] = []

      // 1. Posts da Central Editorial (métricas de views quando existir campo)
      const centralList = await listCentralPosts().catch(() => [] as CentralPost[])
      for (const cp of centralList) {
        metricsRows.push({
          id: `central-${cp.id}`,
          title: cp.title || 'Post sem título (Central)',
          authorName: cp.author_name || 'Equipe Editorial',
          date: cp.published_at || cp.created,
          votes: cp.recipients_count || 0,
          comments: cp.comments_count || 0,
          views: typeof cp.views_count === 'number' ? cp.views_count : null,
          courseTitle: '',
          origin: 'central',
        })
      }

      // 2. Posts do Feed da Comunidade (com curso divulgado)
      const feedResult = await pb
        .collection<PostRecord>('posts')
        .getList(1, 300, {
          sort: '-created',
          expand: 'author,promoted_course',
        })
        .catch(() => null)

      for (const fp of feedResult?.items || []) {
        metricsRows.push({
          id: fp.id,
          title: fp.title || (fp.content ? fp.content.slice(0, 60) + '…' : 'Post sem título'),
          authorName: fp.expand?.author?.name || 'Membro',
          date: fp.published_at || fp.created,
          votes: fp.likes_count || 0,
          comments: fp.comments_count || 0,
          views: null,
          courseTitle: fp.expand?.promoted_course?.title || '',
          origin: 'feed',
        })
      }

      setRows(metricsRows)
    } catch (err) {
      console.error('Erro ao carregar métricas de posts:', err)
      toast.error('Erro ao carregar as métricas de posts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPosts()
  }, [loadPosts])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const base = term
      ? rows.filter(
          (r) =>
            r.title.toLowerCase().includes(term) ||
            r.authorName.toLowerCase().includes(term) ||
            r.courseTitle.toLowerCase().includes(term),
        )
      : rows

    const dir = sortAsc ? 1 : -1
    return [...base].sort((a, b) => {
      if (sortKey === 'date') {
        return (new Date(a.date).getTime() - new Date(b.date).getTime()) * dir
      }
      if (sortKey === 'votes' || sortKey === 'comments') {
        return (a[sortKey] - b[sortKey]) * dir
      }
      if (sortKey === 'views') {
        return ((a.views ?? -1) - (b.views ?? -1)) * dir
      }
      return String(a[sortKey]).localeCompare(String(b[sortKey]), 'pt-BR') * dir
    })
  }, [rows, search, sortKey, sortAsc])

  const counts = useMemo(
    () => ({
      total: rows.length,
      feed: rows.filter((r) => r.origin === 'feed').length,
      central: rows.filter((r) => r.origin === 'central').length,
      comCurso: rows.filter((r) => r.courseTitle).length,
    }),
    [rows],
  )

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev)
    } else {
      setSortKey(key)
      setSortAsc(false)
    }
  }

  const sortIcon = (key: SortKey) => (
    <ArrowUpDown
      className={`inline h-3 w-3 ml-1 ${sortKey === key ? 'text-violet-600' : 'text-muted-foreground/40'}`}
    />
  )

  return (
    <div className="space-y-4">
      {/* Cards resumo */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Surface className="p-3.5 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 border border-violet-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Total de Posts
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-foreground">{counts.total}</span>
            <BarChart3 className="h-5 w-5 text-violet-600" />
          </div>
        </Surface>

        <Surface className="p-3.5 bg-gradient-to-br from-pink-500/10 to-purple-500/5 border border-pink-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Central Editorial
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-pink-700 dark:text-pink-300">
              {counts.central}
            </span>
            <BarChart3 className="h-5 w-5 text-pink-600" />
          </div>
        </Surface>

        <Surface className="p-3.5 bg-gradient-to-br from-sky-500/10 to-blue-500/5 border border-sky-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Feed da Comunidade
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-sky-700 dark:text-sky-300">
              {counts.feed}
            </span>
            <BarChart3 className="h-5 w-5 text-sky-600" />
          </div>
        </Surface>

        <Surface className="p-3.5 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 border border-emerald-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Com curso divulgado
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
              {counts.comCurso}
            </span>
            <GraduationCap className="h-5 w-5 text-emerald-600" />
          </div>
        </Surface>
      </div>

      {/* Controles: busca + atualizar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por título, autor ou curso…"
          className="min-h-[44px] rounded-xl text-sm flex-1"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadPosts()}
          disabled={loading}
          className="min-h-[44px] min-w-[44px] rounded-xl text-xs font-black gap-1.5"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* Tabela ou estado vazio */}
      {loading && rows.length === 0 ? (
        <Surface className="p-10 text-center">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-violet-500" />
          <p className="mt-3 text-xs font-bold text-muted-foreground">Carregando métricas…</p>
        </Surface>
      ) : filtered.length === 0 ? (
        <Surface className="p-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950 dark:text-violet-300">
            <Inbox className="h-7 w-7" />
          </div>
          <h4 className="mt-3 font-black text-sm">Nenhum post encontrado</h4>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            {rows.length === 0
              ? 'Ainda não há posts publicados na Central Editorial nem no Feed da Comunidade. Crie seu primeiro post na Central para começar a acompanhar as métricas aqui.'
              : 'Nenhum post corresponde à sua busca. Tente outro termo ou limpe o campo de busca.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSearch('')}
            className="mt-4 min-h-[44px] rounded-xl text-xs font-black"
          >
            Limpar busca
          </Button>
        </Surface>
      ) : (
        <Surface className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-violet-100 bg-violet-50/50 dark:border-white/10 dark:bg-white/[0.03]">
                  {(
                    [
                      ['title', 'Título'],
                      ['authorName', 'Autor'],
                      ['date', 'Data'],
                      ['votes', 'Votos'],
                      ['comments', 'Comentários'],
                      ['views', 'Visualizações'],
                      ['courseTitle', 'Curso Divulgado'],
                    ] as [SortKey, string][]
                  ).map(([key, label]) => (
                    <th key={key} className="px-3 py-3 font-black uppercase tracking-wide">
                      <button
                        type="button"
                        onClick={() => toggleSort(key)}
                        className="min-h-[44px] flex items-center text-[10px] font-black uppercase text-muted-foreground hover:text-violet-700 dark:hover:text-violet-300"
                        title={`Ordenar por ${label}`}
                      >
                        {label}
                        {sortIcon(key)}
                      </button>
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right text-[10px] font-black uppercase text-muted-foreground">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-violet-50 last:border-0 hover:bg-violet-50/40 dark:border-white/5 dark:hover:bg-white/[0.03]"
                  >
                    <td className="max-w-[260px] truncate px-3 py-3 font-bold text-foreground">
                      {r.title}
                      <span className="ml-2 rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] font-black uppercase text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                        {r.origin === 'central' ? 'Central' : 'Feed'}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">{r.authorName}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">
                      {new Date(r.date).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-bold text-violet-700 dark:text-violet-300">
                        <ThumbsUp className="h-3 w-3" />
                        {r.votes}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-bold text-pink-700 dark:text-pink-300">
                        <MessageCircle className="h-3 w-3" />
                        {r.comments}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-muted-foreground">
                      {r.views === null ? (
                        <span className="inline-flex items-center gap-1 text-muted-foreground/50">
                          <Eye className="h-3 w-3" />—
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-bold">
                          <Eye className="h-3 w-3" />
                          {r.views}
                        </span>
                      )}
                    </td>
                    <td className="max-w-[180px] truncate px-3 py-3 text-muted-foreground">
                      {r.courseTitle ? (
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                          <GraduationCap className="h-3 w-3 shrink-0" />
                          {r.courseTitle}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <Link
                        to={`/comunidade/central/posts/${r.id.replace('central-', '')}/visualizar`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted-foreground hover:text-violet-700 dark:hover:text-violet-300"
                        title="Visualizar publicação"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Rodapé com contagem total */}
          <div className="border-t border-violet-100 px-4 py-3 text-[11px] font-bold text-muted-foreground dark:border-white/10">
            Exibindo {filtered.length} de {counts.total} posts
            {search.trim() ? ` (filtro: "${search.trim()}")` : ''}
          </div>
        </Surface>
      )}
    </div>
  )
}

export default AdminPostMetricsTab
