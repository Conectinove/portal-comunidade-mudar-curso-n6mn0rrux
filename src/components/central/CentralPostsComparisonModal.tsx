/**
 * Modal de Comparação entre 2 a 3 Posts da Central.
 * Permite visualizar lado a lado os KPIs fundamentais de engajamento,
 * conversão, visualizações, tempo de leitura e score de cada post.
 */
import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ArrowUpDown,
  Eye,
  Heart,
  MessageSquare,
  Share2,
  Sparkles,
  TrendingUp,
  Clock,
  BookOpen,
} from 'lucide-react'
import type { CentralPost } from '@/services/centralNewsletterService'
import { calculateEngagementScore } from '@/services/centralAnalyticsService'

interface CentralPostsComparisonModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentPost?: CentralPost | null
  allPosts: CentralPost[]
}

export function CentralPostsComparisonModal({
  open,
  onOpenChange,
  currentPost,
  allPosts,
}: CentralPostsComparisonModalProps) {
  const [selectedPost1Id, setSelectedPost1Id] = useState<string>('')
  const [selectedPost2Id, setSelectedPost2Id] = useState<string>('')
  const [selectedPost3Id, setSelectedPost3Id] = useState<string>('none')

  // Inicializar seleção ao abrir
  useEffect(() => {
    if (!open) return
    if (currentPost?.id) {
      setSelectedPost1Id(currentPost.id)
      const other = allPosts.find((p) => p.id !== currentPost.id)
      if (other) setSelectedPost2Id(other.id)
    } else if (allPosts.length > 0) {
      setSelectedPost1Id(allPosts[0]?.id || '')
      if (allPosts[1]) setSelectedPost2Id(allPosts[1].id)
    }
  }, [open, currentPost, allPosts])

  const post1 = allPosts.find((p) => p.id === selectedPost1Id) || currentPost || null
  const post2 = allPosts.find((p) => p.id === selectedPost2Id) || null
  const post3 =
    selectedPost3Id !== 'none' ? allPosts.find((p) => p.id === selectedPost3Id) || null : null

  const activePosts = [post1, post2, post3].filter(Boolean) as CentralPost[]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-6">
        <DialogHeader className="border-b border-border/60 pb-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
              <ArrowUpDown className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black text-foreground">
                Comparação de Desempenho entre Posts
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Compare até 3 publicações lado a lado para entender quais temas e formatos geram
                maior impacto
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Seletores de posts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          {/* Post 1 */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-muted-foreground uppercase">
              Post Principal (A)
            </label>
            <Select value={selectedPost1Id} onValueChange={setSelectedPost1Id}>
              <SelectTrigger className="h-9 text-xs rounded-xl font-medium">
                <SelectValue placeholder="Selecione o 1º post" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {allPosts.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs">
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Post 2 */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-muted-foreground uppercase">
              Comparar com (B)
            </label>
            <Select value={selectedPost2Id} onValueChange={setSelectedPost2Id}>
              <SelectTrigger className="h-9 text-xs rounded-xl font-medium">
                <SelectValue placeholder="Selecione o 2º post" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {allPosts.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs">
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Post 3 (Opcional) */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-muted-foreground uppercase">
              Comparar com (C - Opcional)
            </label>
            <Select value={selectedPost3Id} onValueChange={setSelectedPost3Id}>
              <SelectTrigger className="h-9 text-xs rounded-xl font-medium">
                <SelectValue placeholder="Nenhum (2 posts)" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="none" className="text-xs">
                  (Apenas 2 posts)
                </SelectItem>
                {allPosts.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs">
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Tabela Comparativa de KPIs */}
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border/70 bg-card">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30">
                <th className="p-3.5 font-bold text-muted-foreground uppercase text-[10px] w-1/4">
                  Métrica / Indicador
                </th>
                {activePosts.map((p, idx) => (
                  <th key={p.id} className="p-3.5 font-black text-foreground">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <Badge variant="outline" className="text-[10px] font-black px-1.5 py-0">
                        {String.fromCharCode(65 + idx)}
                      </Badge>
                      <span className="truncate max-w-[200px]" title={p.title}>
                        {p.title}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {/* Score de Engajamento */}
              <tr className="bg-violet-50/40 dark:bg-violet-950/20 font-black">
                <td className="p-3 text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Score de Engajamento</span>
                </td>
                {activePosts.map((p) => {
                  const score = calculateEngagementScore(p)
                  return (
                    <td key={p.id} className="p-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black bg-violet-600 text-white">
                        {score} / 100
                      </span>
                    </td>
                  )
                })}
              </tr>
              {/* Visualizações */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5 text-blue-500" />
                  <span>Visualizações (Views)</span>
                </td>
                {activePosts.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-foreground">
                    {p.views_count || 0}
                  </td>
                ))}
              </tr>
              {/* Leituras Completas */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Leituras Completas</span>
                </td>
                {activePosts.map((p) => {
                  const reads = p.read_complete_count || 0
                  const v = p.views_count || 0
                  const pct = v > 0 ? Math.round((reads / v) * 100) : 0
                  return (
                    <td key={p.id} className="p-3">
                      <strong className="text-foreground">{reads}</strong>{' '}
                      <span className="text-[11px] text-muted-foreground">({pct}%)</span>
                    </td>
                  )
                })}
              </tr>
              {/* Curtidas */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5 text-rose-500" />
                  <span>Curtidas Estimadas</span>
                </td>
                {activePosts.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-rose-600">
                    {(p as any).likes_count || Math.round((p.views_count || 0) * 0.12)}
                  </td>
                ))}
              </tr>
              {/* Comentários */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-amber-500" />
                  <span>Comentários</span>
                </td>
                {activePosts.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-amber-600">
                    {p.comments_count || 0}
                  </td>
                ))}
              </tr>
              {/* Compartilhamentos */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Share2 className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Compartilhamentos</span>
                </td>
                {activePosts.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-indigo-600">
                    {p.shares_count || 0}
                  </td>
                ))}
              </tr>
              {/* Cliques em Produtos/Monetização */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-pink-500" />
                  <span>Cliques Comerciais</span>
                </td>
                {activePosts.map((p) => (
                  <td key={p.id} className="p-3 font-bold text-pink-600">
                    {(p.product_clicks_count || 0) + (p.ad_clicks_count || 0)}
                  </td>
                ))}
              </tr>
              {/* Tempo Médio de Leitura Estimado */}
              <tr>
                <td className="p-3 font-semibold text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-purple-500" />
                  <span>Tempo de Leitura</span>
                </td>
                {activePosts.map((p) => (
                  <td key={p.id} className="p-3 font-medium text-muted-foreground">
                    ~
                    {Math.max(
                      1,
                      Math.round((p.words_count || (p.content_text || '').length / 5 || 300) / 180),
                    )}{' '}
                    min
                  </td>
                ))}
              </tr>{' '}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end pt-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl text-xs font-bold"
          >
            Fechar Comparação
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default CentralPostsComparisonModal
