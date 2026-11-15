import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  Pin,
  RefreshCw,
  ExternalLink,
  ThumbsUp,
  MessageCircle,
  GraduationCap,
  PinOff,
  Info,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Surface } from '@/components/community/CommunityUI'
import type { PostRecord } from '@/types/community'
import { fileUrl } from '@/services/community'

interface PinnedPostRow {
  id: string
  title: string
  authorName: string
  createdAt: string
  pinOrder: number
  votes: number
  comments: number
  courseTitle: string
  coursePrice: number | null
  courseCover?: string
}

export function AdminPinnedPostsReportTab() {
  const [rows, setRows] = useState<PinnedPostRow[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [unpinningId, setUnpinningId] = useState<string | null>(null)

  const loadPinned = useCallback(async () => {
    setLoading(true)
    try {
      const result = await pb.collection<PostRecord>('posts').getList(1, 200, {
        filter: 'pin_to_top = true',
        sort: 'pin_order,-created',
        expand: 'author,promoted_course',
      })
      setRows(
        result.items.map((p) => ({
          id: p.id,
          title: p.title || (p.content ? p.content.slice(0, 70) + '…' : 'Post sem título'),
          authorName: p.expand?.author?.name || 'Membro',
          createdAt: p.created,
          pinOrder: typeof p.pin_order === 'number' ? p.pin_order : 0,
          votes: p.likes_count || 0,
          comments: p.comments_count || 0,
          courseTitle: p.expand?.promoted_course?.title || '',
          coursePrice: p.expand?.promoted_course?.price ?? null,
          courseCover: p.expand?.promoted_course?.course_cover
            ? fileUrl(p.expand.promoted_course as never, p.expand.promoted_course.course_cover)
            : undefined,
        })),
      )
    } catch (err) {
      console.error('Erro ao carregar posts fixados:', err)
      toast.error('Erro ao carregar os posts fixados.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPinned()
  }, [loadPinned])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter(
      (r) => r.title.toLowerCase().includes(term) || r.authorName.toLowerCase().includes(term),
    )
  }, [rows, search])

  const handleUnpin = async (postId: string) => {
    setUnpinningId(postId)
    try {
      await pb.collection('posts').update(postId, { pin_to_top: false, pin_order: 0 })
      toast.success('Post desafixado com sucesso.')
      await loadPinned()
    } catch (err) {
      console.error('Erro ao desafixar:', err)
      toast.error('Falha ao desafixar o post.')
    } finally {
      setUnpinningId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* Cabeçalho do relatório */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Surface className="p-3.5 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 border border-violet-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Posts fixados no feed
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-foreground">{rows.length}</span>
            <Pin className="h-5 w-5 text-violet-600" />
          </div>
        </Surface>

        <Surface className="p-3.5 bg-gradient-to-br from-pink-500/10 to-purple-500/5 border border-pink-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Com curso divulgado
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-pink-700 dark:text-pink-300">
              {rows.filter((r) => r.courseTitle).length}
            </span>
            <GraduationCap className="h-5 w-5 text-pink-600" />
          </div>
        </Surface>

        <Surface className="p-3.5 bg-gradient-to-br from-sky-500/10 to-blue-500/5 border border-sky-100 dark:border-white/10">
          <span className="text-[11px] font-bold text-muted-foreground uppercase">
            Ordem entre fixados (pin_order)
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-sky-700 dark:text-sky-300">
              {rows.length > 0 ? `1 → ${Math.max(...rows.map((r) => r.pinOrder))}` : '—'}
            </span>
            <Pin className="h-5 w-5 rotate-45 text-sky-600" />
          </div>
        </Surface>
      </div>

      {/* Busca e atualizar */}
      <Surface className="p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por título ou autor..."
            className="h-10 flex-1 rounded-xl text-xs"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadPinned()}
            disabled={loading}
            className="h-10 rounded-xl text-xs font-bold gap-1 px-3"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Ordenados por pin_order (ordem entre fixados no feed), do menor para o maior.
        </p>
      </Surface>

      {/* Tabela de posts fixados */}
      <Surface className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-violet-50/70 dark:bg-white/5 border-b border-violet-100 dark:border-white/10 text-muted-foreground font-black uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-4 py-3">Post</th>
                <th className="px-3 py-3">Autor</th>
                <th className="px-3 py-3">Data de fixação/criação</th>
                <th className="px-3 py-3 text-center">pin_order</th>
                <th className="px-3 py-3 text-center">Votos</th>
                <th className="px-3 py-3 text-center">Comentários</th>
                <th className="px-3 py-3">Curso divulgado</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-violet-100/70 dark:divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-muted-foreground">
                    <RefreshCw className="mx-auto h-6 w-6 animate-spin text-violet-600 mb-2" />
                    Carregando posts fixados...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center">
                    <Pin className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                    <p className="text-sm font-black text-foreground">
                      {rows.length === 0
                        ? 'Nenhum post fixado'
                        : 'Nenhum resultado para a busca atual'}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
                      {rows.length === 0
                        ? 'Nenhum post fixado — fixe pelo menu do post no feed.'
                        : 'Ajuste a busca por título ou autor.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-violet-50/40 dark:hover:bg-white/[0.02] transition"
                  >
                    <td className="px-4 py-3 font-black text-foreground max-w-[260px]">
                      <Link
                        to={`/comunidade/feed?post=${r.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-violet-700 dark:hover:text-violet-300 transition truncate block"
                        title={r.title}
                      >
                        {r.title}
                      </Link>
                    </td>
                    <td className="px-3 py-3 font-semibold text-muted-foreground whitespace-nowrap">
                      {r.authorName}
                    </td>
                    <td className="px-3 py-3 text-muted-foreground whitespace-nowrap text-[11px]">
                      {new Date(r.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-flex items-center justify-center rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                        {r.pinOrder}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                        <ThumbsUp className="h-3 w-3 text-pink-500" />
                        {r.votes}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                        <MessageCircle className="h-3 w-3 text-violet-500" />
                        {r.comments}
                      </span>
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap max-w-[220px]">
                      {r.courseTitle ? (
                        <div className="flex items-center gap-1.5">
                          {r.courseCover && (
                            <img
                              src={r.courseCover}
                              alt={r.courseTitle}
                              className="h-6 w-6 rounded object-cover shrink-0"
                              loading="lazy"
                            />
                          )}
                          <span className="truncate text-[11px] font-bold text-violet-700 dark:text-violet-300">
                            {r.courseTitle}
                            {typeof r.coursePrice === 'number' && r.coursePrice > 0
                              ? ` · R$ ${r.coursePrice.toFixed(2).replace('.', ',')}`
                              : ''}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          asChild
                          className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                          title="Ver no feed"
                        >
                          <Link
                            to={`/comunidade/feed?post=${r.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={unpinningId === r.id}
                          onClick={() => void handleUnpin(r.id)}
                          className="h-7 w-7 rounded-lg text-rose-600 hover:text-rose-800 hover:bg-rose-50 dark:text-rose-400"
                          title="Desfixar"
                        >
                          <PinOff className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Surface>

      {/* Rodapé instrutivo */}
      <Surface className="p-3.5 flex items-start gap-2.5 bg-violet-50/40 dark:bg-white/[0.02]">
        <Info className="h-4 w-4 mt-0.5 text-violet-600 shrink-0" />
        <p className="text-[11px] text-muted-foreground">
          Este relatório lista somente os posts atualmente fixados (pin_to_top) no feed da
          comunidade, na ordem definida em pin_order. Para fixar ou reordenar, use o menu do post no
          feed (Fixar/Desfixar) — a ordem entre fixados é gravada automaticamente.
        </p>
      </Surface>
    </div>
  )
}

export default AdminPinnedPostsReportTab
