// Frente 2 — Seção de depoimentos em destaque na home pública.
// Mostra SOMENTE avaliações reais aprovadas (coleção course_reviews, leitura
// pública — moderação por exclusão: o que existe na coleção está aprovado).
// Sem avaliações no banco: a seção NÃO renderiza nada (decisão da frente 2:
// "ou simplesmente não renderiza" — evita depoimento inventado).

import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Star, Quote } from 'lucide-react'
import { usePublicCourseReviews } from '@/services/publicCourseReviews'

function initialsOf(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'MC'
  )
}

function formatDate(iso?: string) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })
  } catch {
    return ''
  }
}

export function FeaturedTestimonialsSection() {
  const { reviews, loading } = usePublicCourseReviews()

  if (loading) return null

  const withComment = reviews.filter((r) => r.comment && r.comment.trim().length > 0)
  if (withComment.length === 0) return null

  // Destaque: melhores notas primeiro, depois mais recentes; máximo 3.
  const featured = [...withComment]
    .sort((a, b) => b.rating - a.rating || (b.created || '').localeCompare(a.created || ''))
    .slice(0, 3)

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6" aria-label="Depoimentos de alunos">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-xs font-black uppercase tracking-wider text-violet-600">
          Depoimentos Reais
        </span>
        <h2 className="text-2xl sm:text-4xl font-black text-violet-950 tracking-tight mt-1">
          O que nossos alunos dizem
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-muted-foreground">
          Avaliações reais publicadas por alunos matriculados na MudarCurso.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {featured.map((r) => (
          <Card
            key={r.id}
            className="rounded-3xl border border-violet-100 bg-white shadow-sm hover:shadow-md transition hover:border-violet-300"
          >
            <CardContent className="p-6 flex flex-col gap-4 h-full">
              <div className="flex items-start justify-between">
                <span className="flex items-center gap-0.5" aria-label={`Nota ${r.rating} de 5`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < r.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }`}
                    />
                  ))}
                </span>
                <Quote className="h-5 w-5 text-violet-200" aria-hidden="true" />
              </div>

              <p className="text-sm text-slate-700 leading-relaxed italic flex-1">“{r.comment}”</p>

              <div className="mt-auto flex items-center gap-3 pt-4 border-t border-violet-100">
                <Avatar className="h-10 w-10 ring-2 ring-violet-200">
                  <AvatarFallback className="bg-gradient-to-tr from-violet-600 to-purple-600 text-white text-xs font-black">
                    {initialsOf(r.user_name || 'Aluno')}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <strong className="block text-xs font-black text-violet-950 truncate">
                    {r.user_name || 'Aluno'}
                  </strong>
                  <span className="block text-[11px] text-muted-foreground">
                    {formatDate(r.created)}
                  </span>
                </div>
              </div>

              {r.instructor_reply && (
                <div className="rounded-2xl bg-violet-50 border border-violet-100 p-3">
                  <span className="text-[10px] font-black uppercase tracking-wide text-violet-700">
                    Resposta do instrutor
                  </span>
                  <p className="text-xs text-slate-700 mt-1 leading-relaxed line-clamp-3">
                    {r.instructor_reply}
                  </p>
                </div>
              )}

              <Badge
                variant="outline"
                className="w-fit rounded-full text-[10px] font-bold text-violet-700 border-violet-200"
              >
                Avaliação verificada
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="text-center mt-8">
        <Link to="/avaliacoes">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-violet-200 text-xs font-bold text-violet-700 hover:bg-violet-50 gap-1"
          >
            Ver todas as avaliações
          </Button>
        </Link>
      </div>
    </section>
  )
}
