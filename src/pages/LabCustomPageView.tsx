// src/pages/LabCustomPageView.tsx
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowLeft,
  Share2,
  Calendar,
  Globe,
  Loader2,
  AlertCircle,
  Keyboard,
  Award,
  Trophy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { getLabCustomPageBySlug, type LabCustomPageRecord } from '@/services/labCustomPagesService'
import { usePageMeta } from '@/hooks/usePageMeta'

export default function LabCustomPageView() {
  const { slug } = useParams<{ slug: string }>()
  const [page, setPage] = useState<LabCustomPageRecord | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    getLabCustomPageBySlug(slug)
      .then((data) => setPage(data))
      .catch((err) => {
        console.warn('Erro ao carregar página do lab:', err)
        setPage(null)
      })
      .finally(() => setLoading(false))
  }, [slug])

  usePageMeta({
    title: page ? `${page.title} · CtLabs` : 'Página do Laboratório · CtLabs',
    description: page?.seo_description || 'Página avançada do Laboratório Pedagógico CtLabs.',
  })

  const handleShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href)
      toast.success('Link copiado para a área de transferência!')
    }
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
        <p className="text-sm text-neutral-500 font-medium">Carregando página do laboratório...</p>
      </div>
    )
  }

  if (!page) {
    return (
      <div className="min-h-[70vh] max-w-2xl mx-auto flex flex-col items-center justify-center text-center p-6 space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-neutral-900 dark:text-white">
            Página não encontrada
          </h1>
          <p className="text-sm text-neutral-500 max-w-md">
            A rota{' '}
            <code className="font-mono text-xs bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
              /typing-lab/{slug}
            </code>{' '}
            ainda não foi criada ou está desativada no painel de Edição Avançada.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/typing-lab">
            <Button className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold gap-2">
              <Keyboard className="w-4 h-4" />
              Voltar ao Typing Lab
            </Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-neutral-50/50 dark:bg-neutral-950/40 pb-20">
      {/* Topo / Breadcrumb */}
      <div className="border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <Link
            to="/typing-lab"
            className="inline-flex items-center gap-2 text-xs font-bold text-neutral-600 dark:text-neutral-400 hover:text-violet-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar ao Lab de Digitação</span>
          </Link>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="text-xs h-8 rounded-xl gap-1.5 border-neutral-200 dark:border-neutral-700"
            >
              <Share2 className="w-3.5 h-3.5 text-neutral-500" />
              <span>Compartilhar</span>
            </Button>
            <Link to="/typing-lab">
              <Button
                size="sm"
                className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-8 rounded-xl gap-1.5"
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Praticar Agora</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Hero da Página */}
        <div className="rounded-[24px] border border-violet-100 dark:border-violet-900/40 bg-white dark:bg-neutral-900 p-6 sm:p-10 shadow-sm space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className="bg-gradient-to-r from-violet-600 to-pink-500 text-white font-black text-[11px] px-3 py-1 rounded-full uppercase tracking-wide">
              {page.hero_badge || 'CtLabs Oficial'}
            </Badge>
            <span className="text-xs font-mono text-neutral-400">/typing-lab/{page.slug}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-neutral-900 dark:text-white tracking-tight">
            {page.title}
          </h1>

          {page.seo_description && (
            <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 max-w-2xl leading-relaxed">
              {page.seo_description}
            </p>
          )}

          <div className="pt-2 flex items-center gap-4 text-xs text-neutral-400 border-t border-neutral-100 dark:border-neutral-800">
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-violet-600" />
              Página Pública Ativa
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-neutral-400" />
              CtLabs · MudarCurso
            </span>
          </div>
        </div>

        {/* Conteúdo Dinâmico / Blocos */}
        <div className="rounded-[24px] border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 sm:p-10 shadow-sm prose prose-neutral dark:prose-invert max-w-none">
          {page.content_html ? (
            <div
              className="space-y-4 text-neutral-800 dark:text-neutral-200 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: page.content_html }}
            />
          ) : (
            <div className="text-center py-12 text-neutral-400 space-y-2">
              <p className="text-sm font-semibold">
                Esta página está pronta para receber conteúdo.
              </p>
              <p className="text-xs">
                Edite esta página pelo painel de Edição Avançada do Laboratório.
              </p>
            </div>
          )}
        </div>

        {/* Banners Auxiliares do Ecossistema CtLabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            to="/ranking"
            className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-center gap-4 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Ranking Geral</h3>
              <p className="text-xs text-neutral-500">
                Veja o quadro de líderes e os maiores WPMs.
              </p>
            </div>
          </Link>

          <Link
            to="/recompensas"
            className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-center gap-4 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                Loja de Premiações
              </h3>
              <p className="text-xs text-neutral-500">Troque seus XPs conquistados por prêmios.</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}
