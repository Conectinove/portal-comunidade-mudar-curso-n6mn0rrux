// src/components/student/StudentAiRecommendationsSection.tsx
import React from 'react'
import { Sparkles, ArrowRight, Zap, Target, BookOpen, AlertCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Link } from 'react-router-dom'
import { StudentAiSectionConfig } from '@/services/studentPortalConfigService'
import { EditableInlineText } from './EditableInlineText'

interface StudentAiRecommendationsSectionProps {
  config: StudentAiSectionConfig
  isEditMode: boolean
  isAdminMaster: boolean
  onUpdateTitle?: (title: string) => void
  onUpdateSubtitle?: (subtitle: string) => void
}

export const StudentAiRecommendationsSection: React.FC<StudentAiRecommendationsSectionProps> = ({
  config,
  isEditMode,
  isAdminMaster,
  onUpdateTitle,
  onUpdateSubtitle,
}) => {
  // Se não estiver publicado e não for admin, não exibe
  if (!config.visible) return null
  if (!config.publishedForStudents && !isAdminMaster) return null

  const getUrgencyIcon = (urgency: 'alta' | 'media' | 'baixa') => {
    switch (urgency) {
      case 'alta':
        return <AlertCircle className="w-4 h-4 text-rose-500" />
      case 'media':
        return <Zap className="w-4 h-4 text-amber-500" />
      default:
        return <Target className="w-4 h-4 text-emerald-500" />
    }
  }

  const getUrgencyBadgeClass = (urgency: 'alta' | 'media' | 'baixa') => {
    switch (urgency) {
      case 'alta':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
      case 'media':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
      default:
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
    }
  }

  return (
    <section className="rounded-3xl border border-violet-200/80 bg-linear-to-br from-violet-50/70 via-white to-purple-50/50 p-5 sm:p-6 shadow-xs dark:border-zinc-800 dark:from-zinc-900 dark:via-zinc-900 dark:to-zinc-950 transition">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-linear-to-tr from-violet-600 to-indigo-600 text-white shadow-sm shadow-violet-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <EditableInlineText
                value={config.title}
                isEditMode={isEditMode}
                onSave={(val) => onUpdateTitle?.(val)}
                className="font-display font-black text-lg text-zinc-900 dark:text-white"
                tag="h2"
              />
              <Badge className="bg-violet-600 text-white text-[10px] font-extrabold hover:bg-violet-700">
                IA Pedagógica
              </Badge>
              {!config.publishedForStudents && isAdminMaster && (
                <Badge
                  variant="outline"
                  className="text-amber-600 border-amber-300 text-[10px] font-bold"
                >
                  Rascunho (apenas você vê)
                </Badge>
              )}
            </div>
            <EditableInlineText
              value={config.subtitle}
              isEditMode={isEditMode}
              onSave={(val) => onUpdateSubtitle?.(val)}
              className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-0.5 block"
              tag="p"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-400 font-medium">
            Atualizado: {new Date(config.generatedAt).toLocaleDateString('pt-BR')}
          </span>
        </div>
      </div>

      {/* Grid de Recomendações */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {config.cards.map((card) => (
          <div
            key={card.id}
            className="flex flex-col justify-between rounded-2xl border border-violet-100 bg-white p-4 shadow-xs transition hover:border-violet-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-violet-700"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400 flex items-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  {card.category}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${getUrgencyBadgeClass(
                    card.urgency,
                  )}`}
                >
                  {getUrgencyIcon(card.urgency)}
                  {card.badge}
                </span>
              </div>

              <h3 className="font-display font-black text-sm text-zinc-900 dark:text-white leading-snug mb-1.5">
                {card.title}
              </h3>

              <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-3 leading-relaxed mb-3">
                {card.description}
              </p>
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
              <div className="flex items-center gap-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/40 px-2 py-1 rounded-lg">
                <Zap className="w-3 h-3 text-violet-500 shrink-0" />
                <span className="truncate">Evidência: {card.realMetricsCited}</span>
              </div>

              <Button
                asChild
                size="sm"
                className="w-full text-xs font-bold bg-violet-600 text-white hover:bg-violet-700 h-8"
              >
                <Link to={card.actionHref}>
                  {card.actionLabel}
                  <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                </Link>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
