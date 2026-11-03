import React from 'react'
import { Star, Sparkles, ExternalLink } from 'lucide-react'
import { Progress } from '@/components/ui/progress'

interface CourseReviewsSectionProps {
  instructorName?: string
  instructorId?: string
}

export const CourseReviewsSection: React.FC<CourseReviewsSectionProps> = ({
  instructorName = 'Instrutor MudarCurso',
}) => {
  const rating = 0.0
  const totalReviews = 0

  const starsBreakdown = [
    { stars: 5, pct: 0, count: 0 },
    { stars: 4, pct: 0, count: 0 },
    { stars: 3, pct: 0, count: 0 },
    { stars: 2, pct: 0, count: 0 },
    { stars: 1, pct: 0, count: 0 },
  ]

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-1.5 border-b border-indigo-950 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-800 text-indigo-300 text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Avaliações dos Alunos</span>
        </div>
        <h3 className="text-xl sm:text-2xl font-black text-white">
          Experiência e Satisfação da Turma
        </h3>
        <p className="text-xs text-neutral-400">
          Opiniões reais registradas por alunos matriculados que concluíram os laboratórios.
        </p>
      </div>

      {/* Grid: Nota média + Barras de 5★ a 1★ */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 sm:p-8 rounded-3xl bg-[#1E1B4B]/30 border border-indigo-950 items-center">
        {/* Bloco Nota Média */}
        <div className="md:col-span-4 flex flex-col items-center justify-center text-center md:border-r border-indigo-950 md:pr-6">
          <span className="text-5xl sm:text-6xl font-black text-white tracking-tight">
            {rating.toFixed(1)}
          </span>
          <div className="flex items-center gap-1 my-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="w-5 h-5 text-neutral-600" />
            ))}
          </div>
          <span className="text-xs font-bold text-neutral-400">
            {totalReviews} avaliações registradas
          </span>
        </div>

        {/* Barras 5★ a 1★ */}
        <div className="md:col-span-8 space-y-2.5">
          {starsBreakdown.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-10 font-bold text-neutral-300 flex items-center gap-1">
                <span>{row.stars}</span>
                <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline" />
              </span>
              <div className="flex-1">
                <Progress value={row.pct} className="h-2 bg-indigo-950" />
              </div>
              <span className="w-12 text-right text-neutral-500 font-mono text-[11px]">
                {row.count} ({row.pct}%)
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Mensagem: Curso recém-lançado */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-[#1E1B4B]/30 to-indigo-950/40 border border-indigo-900/60 text-center space-y-2">
        <p className="text-sm font-bold text-white">
          Curso recém-lançado — Seja um dos primeiros alunos a avaliar esta formação!
        </p>
        <p className="text-xs text-neutral-400 max-w-xl mx-auto">
          Assim que você concluir sua primeira aula prática e executar as tarefas do laboratório,
          seu espaço de depoimento será desbloqueado com selo de aluno verificado.
        </p>

        <div className="pt-3">
          <a
            href="#avaliacoes-instrutor"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300 transition underline underline-offset-4"
          >
            <span>Ver avaliações de {instructorName}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
export default CourseReviewsSection
