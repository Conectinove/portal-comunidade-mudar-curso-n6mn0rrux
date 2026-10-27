import React, { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Video,
  CheckSquare,
  Sparkles,
  Target,
  Hammer,
  Layers,
  Map as MapIcon,
  SlidersHorizontal,
  ChevronLeft,
  ExternalLink,
  Download,
  BookOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { updateLessonProgress } from '@/services/community'
import type {
  ClassroomLessonRecord,
  LessonStructureConfig,
  CourseModuleRecord,
} from '@/types/community'
import { toast } from 'sonner'

export interface StructuredLessonPlayerViewProps {
  lesson: ClassroomLessonRecord
  courseTitle?: string
  courseModules?: CourseModuleRecord[]
  allLessons?: ClassroomLessonRecord[]
  onClose?: () => void
  onSelectLesson?: (lesson: ClassroomLessonRecord) => void
  onProgressUpdated?: () => void
  onOpenAdvancedEditor?: (lesson: ClassroomLessonRecord) => void
}

export function StructuredLessonPlayerView({
  lesson,
  courseTitle = 'Illustrator Profissional',
  courseModules = [],
  allLessons = [],
  onClose,
  onSelectLesson,
  onProgressUpdated,
  onOpenAdvancedEditor,
}: StructuredLessonPlayerViewProps) {
  const { user } = useAuth()
  const canEditAdvanced = canAccessAdvancedEdition(user)

  const structure: LessonStructureConfig = lesson.lesson_structure || {}

  // Determina número e total da lição
  const currentIndex = structure.lesson_index || lesson.order || 1
  const totalCount = structure.total_lessons || (allLessons.length > 0 ? allLessons.length : 31)

  // Abas superiores de visualização
  const [topTab, setTopTab] = useState<'esboco' | 'mapa' | 'edicao'>('esboco')
  // Abas de conteúdo pedagógico estruturado
  const [contentTab, setContentTab] = useState<'tecnica' | 'mercado' | 'portfolio'>('tecnica')

  // Checklist local interativo de entrega
  const [completedChecklist, setCompletedChecklist] = useState<Record<number, boolean>>({})
  const [isUpdatingProgress, setIsUpdatingProgress] = useState(false)

  // Objetivos padrão ou configurados
  const objectives =
    structure.objectives && structure.objectives.length > 0
      ? structure.objectives
      : [
          'Revisar conceitos-chave da ferramenta e atalhos essenciais',
          'Completar avaliação final e checklist prático',
          'Obter certificado e publicar ativo no portfólio',
        ]

  // Encontrar lição anterior e próxima na lista ordenada
  const sortedLessons = [...allLessons].sort((a, b) => (a.order || 0) - (b.order || 0))
  const currentPos = sortedLessons.findIndex((l) => l.id === lesson.id)
  const previousLesson = currentPos > 0 ? sortedLessons[currentPos - 1] : null
  const nextLesson =
    currentPos >= 0 && currentPos < sortedLessons.length - 1 ? sortedLessons[currentPos + 1] : null

  // Cálculo de progresso do módulo ou curso
  const completedCount = allLessons.filter(
    (l) => (l as any).status === 'concluida' || l.id === lesson.id,
  ).length
  const progressPercent =
    totalCount > 0 ? Math.min(100, Math.round((completedCount / totalCount) * 100)) : 20

  const handleToggleChecklistItem = (idx: number) => {
    setCompletedChecklist((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  const handleCompleteAndAdvance = async () => {
    setIsUpdatingProgress(true)
    try {
      await updateLessonProgress(lesson.id, 'concluida')
      toast.success('Lição concluída com sucesso! Parabéns!')

      // Disparar evento de conclusão de aula na coleção engagement_events
      try {
        const uid = user?.id || pb.authStore.model?.id
        if (uid) {
          pb.collection('engagement_events')
            .create({
              user: uid,
              event_type: 'lesson_completed',
              entity_id: lesson.id,
              entity_name: lesson.title,
              metadata: {
                course_title: courseTitle,
                track: lesson.track,
                lesson_order: lesson.order,
                timestamp: new Date().toISOString(),
              },
            })
            .catch((err: any) =>
              console.warn('[StructuredLesson] Erro ao gravar lesson_completed:', err),
            )
        }
      } catch (evtErr) {
        console.warn('[StructuredLesson] Erro ao registrar conclusão:', evtErr)
      }

      if (onProgressUpdated) onProgressUpdated()
      if (nextLesson && onSelectLesson) {
        onSelectLesson(nextLesson)
      } else if (onClose) {
        onClose()
      }
    } catch (err) {
      console.error('Erro ao concluir lição estruturada:', err)
      toast.error('Erro ao atualizar progresso da lição')
    } finally {
      setIsUpdatingProgress(false)
    }
  }

  const handlePrevious = () => {
    if (previousLesson && onSelectLesson) {
      onSelectLesson(previousLesson)
    }
  }

  const handleNext = () => {
    if (nextLesson && onSelectLesson) {
      onSelectLesson(nextLesson)
    }
  }

  return (
    <div className="flex flex-col h-full min-h-[640px] max-h-[92vh] bg-background text-foreground rounded-2xl overflow-hidden border border-border">
      {/* 1. HEADER DO PORTAL DE AULAS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-border bg-muted/30">
        <div className="flex items-center gap-3">
          {onClose && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="h-8 px-2.5 rounded-lg text-xs font-bold gap-1 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Voltar</span>
            </Button>
          )}

          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                ✒️ {courseTitle}
              </span>
              <span className="text-muted-foreground text-xs">•</span>
              <span className="text-xs font-medium text-muted-foreground">
                {structure.module_name || '5 módulos · 31 lições'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground flex items-center gap-1.5">
              <span>🚀 {lesson.title}</span>
              <span className="text-xs font-medium text-muted-foreground">
                · Lição {currentIndex} de {totalCount}
              </span>
            </h2>
          </div>
        </div>

        {/* Abas Superiores: "Esboço", "Mapa", "Edição Avançada" */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Tabs
            value={topTab}
            onValueChange={(val) => {
              if (val === 'edicao') {
                if (canEditAdvanced && onOpenAdvancedEditor) {
                  onOpenAdvancedEditor(lesson)
                }
              } else {
                setTopTab(val as any)
              }
            }}
            className="w-auto"
          >
            <TabsList className="bg-muted p-1 h-8 rounded-lg gap-1">
              <TabsTrigger
                value="esboco"
                className="text-xs font-bold px-3 py-1 rounded-md data-[state=active]:bg-background data-[state=active]:text-foreground shadow-none"
              >
                <FileText className="w-3.5 h-3.5 mr-1" />
                Esboço
              </TabsTrigger>
              <TabsTrigger
                value="mapa"
                className="text-xs font-bold px-3 py-1 rounded-md data-[state=active]:bg-background data-[state=active]:text-foreground shadow-none"
              >
                <MapIcon className="w-3.5 h-3.5 mr-1" />
                Mapa
              </TabsTrigger>
              {canEditAdvanced && (
                <TabsTrigger
                  value="edicao"
                  className="text-xs font-bold px-3 py-1 rounded-md data-[state=active]:bg-violet-600 data-[state=active]:text-white shadow-none"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 mr-1" />
                  Edição Avançada
                </TabsTrigger>
              )}
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* 2. CORPO: SIDEBAR + CONTEÚDO PRINCIPAL */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Sidebar com progresso % e lista de lições */}
        <div className="w-full md:w-64 lg:w-72 border-r border-border bg-muted/10 p-4 flex flex-col gap-4 overflow-y-auto shrink-0">
          <div className="p-3.5 rounded-xl bg-card border border-border/80 shadow-2xs space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-muted-foreground">Progresso do Curso</span>
              <span className="text-violet-600 dark:text-violet-400">{progressPercent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-violet-600 transition-all duration-300 rounded-full"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              {completedCount} de {totalCount} lições concluídas
            </p>
          </div>

          <div className="space-y-1">
            <div className="text-[11px] font-black uppercase tracking-wider text-muted-foreground px-1 mb-2">
              Grade de Lições
            </div>
            <div className="space-y-1 max-h-[380px] overflow-y-auto pr-1">
              {sortedLessons.length > 0 ? (
                sortedLessons.map((l, idx) => {
                  const isCurrent = l.id === lesson.id
                  const isDone = (l as any).status === 'concluida'
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => onSelectLesson && onSelectLesson(l)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-medium transition flex items-center justify-between gap-2 ${
                        isCurrent
                          ? 'bg-violet-600 text-white font-bold shadow-xs'
                          : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                            isCurrent
                              ? 'bg-white/20 text-white font-black'
                              : isDone
                                ? 'bg-emerald-500 text-white'
                                : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate">{l.title}</span>
                      </div>
                      {isDone && !isCurrent && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      )}
                    </button>
                  )
                })
              ) : (
                <div className="text-xs text-muted-foreground p-2">
                  Lição {currentIndex} de {totalCount}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ÁREA CENTRAL PRINCIPAL */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {topTab === 'mapa' ? (
            /* VISÃO DO MAPA MENTAL DA LIÇÃO */
            <div className="p-6 rounded-2xl bg-card border border-border space-y-4">
              <div className="flex items-center gap-2">
                <MapIcon className="w-5 h-5 text-violet-600" />
                <h3 className="text-base font-bold text-foreground">Mapa Mental: {lesson.title}</h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Visão esquemática das etapas e conceitos abordados nesta aula de {courseTitle}.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20 space-y-2">
                  <div className="text-xs font-bold text-violet-600 dark:text-violet-400">
                    Etapa 1 · Fundamentos
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Conceitos essenciais, painéis e atalhos vetoriais de precisão.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 space-y-2">
                  <div className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    Etapa 2 · Execução Prática
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Criação de traçados, tipografia e composição com grid balanceado.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Etapa 3 · Entrega de Valor
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Exportação otimizada, mockup realista e ativo de portfólio.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* VISÃO ESBOÇO PADRÃO */
            <>
              {/* CARD DE PARABÉNS & OBJETIVOS */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-violet-600/10 via-indigo-600/10 to-pink-600/10 border border-violet-200 dark:border-violet-900/50 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0" />
                  <h3 className="text-base sm:text-lg font-black text-foreground">
                    Parabéns por chegar até aqui!
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Confira os objetivos desta etapa para dominar com precisão os recursos do
                  Illustrator:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {objectives.map((obj, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-card border border-border/70 flex items-start gap-2.5 shadow-2xs"
                    >
                      <span className="w-5 h-5 rounded-full bg-violet-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <span className="text-xs font-medium text-foreground leading-snug">
                        {obj}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* DICA PROFISSIONAL & META DA LIÇÃO */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-black text-amber-900 dark:text-amber-300">
                    <span>✨ Dica profissional:</span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-200/90 leading-relaxed">
                    {structure.pro_tip ||
                      'Use a ferramenta Shape Builder (Shift+M) com a tecla Alt pressionada para subtrair formas vetoriais com velocidade 3x superior ao Pathfinder tradicional.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/40 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-black text-indigo-900 dark:text-indigo-300">
                    <Target className="w-3.5 h-3.5" />
                    <span>🎯 Meta desta lição:</span>
                  </div>
                  <p className="text-xs text-indigo-800 dark:text-indigo-200/90 leading-relaxed">
                    {structure.lesson_goal ||
                      'Dominar a criação vetorial, proporção áurea e exportação sem distorção para publicação profissional em redes sociais.'}
                  </p>
                </div>
              </div>

              {/* ABAS "Prática Técnica", "Aplicação no Mercado", "Ativo de Portfólio" */}
              <div className="p-5 rounded-2xl bg-card border border-border space-y-4">
                <Tabs
                  value={contentTab}
                  onValueChange={(val) => setContentTab(val as any)}
                  className="w-full"
                >
                  <TabsList className="grid grid-cols-3 bg-muted p-1 rounded-xl h-9">
                    <TabsTrigger
                      value="tecnica"
                      className="text-xs font-bold rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground shadow-none"
                    >
                      🧠 Prática Técnica
                    </TabsTrigger>
                    <TabsTrigger
                      value="mercado"
                      className="text-xs font-bold rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground shadow-none"
                    >
                      💼 Aplicação no Mercado
                    </TabsTrigger>
                    <TabsTrigger
                      value="portfolio"
                      className="text-xs font-bold rounded-lg data-[state=active]:bg-background data-[state=active]:text-foreground shadow-none"
                    >
                      📂 Ativo de Portfólio
                    </TabsTrigger>
                  </TabsList>

                  <div className="pt-3">
                    <TabsContent value="tecnica" className="mt-0 space-y-2">
                      <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
                        {structure.tabs?.technical_practice ||
                          'Prática guiada passo a passo no software: configuração do espaço de cores RGB/CMYK, alinhamento magnético ao pixel, atalhos de seleção direta e camadas bem organizadas.'}
                      </p>
                    </TabsContent>

                    <TabsContent value="mercado" className="mt-0 space-y-2">
                      <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
                        {structure.tabs?.market_application ||
                          'Como este conhecimento é contratado no mercado: criação de identidades visuais para clientes locais, posts patrocinados para agências e templates vendáveis em marketplaces criativos.'}
                      </p>
                    </TabsContent>

                    <TabsContent value="portfolio" className="mt-0 space-y-2">
                      <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
                        {structure.tabs?.portfolio_asset ||
                          'Criar post final para redes sociais com mockup real.'}
                      </p>
                    </TabsContent>
                  </div>
                </Tabs>
              </div>

              {/* EXERCÍCIO APLICADO */}
              <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-foreground">
                  <Hammer className="w-3.5 h-3.5 text-violet-600" />
                  <span>🔨 Exercício aplicado:</span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {structure.applied_exercise ||
                    'Abra o arquivo modelo fornecido, recrie a composição seguindo a grade de 1080x1080px e aplique o mockup para submissão na comunidade.'}
                </p>
              </div>

              {/* RECURSOS DESTA LIÇÃO (3 CARDS OBRIGATÓRIOS) */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-violet-600" />
                  Recursos desta lição
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Card 1: Tutorial prático em vídeo */}
                  <div className="p-4 rounded-xl bg-card border border-border hover:border-violet-300 transition-all flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="w-8 h-8 rounded-lg bg-violet-600/10 text-violet-600 flex items-center justify-center">
                        <Video className="w-4 h-4" />
                      </div>
                      <h5 className="text-xs font-bold text-foreground">
                        📹 Tutorial prático em vídeo
                      </h5>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        Acompanhe o passo a passo de {lesson.title} direto no software
                      </p>
                    </div>
                    {structure.resources?.video_tutorial?.url ? (
                      <a
                        href={structure.resources.video_tutorial.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:underline pt-2 border-t border-border"
                      >
                        <span>Assistir vídeo</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] font-medium text-violet-600 pt-2 border-t border-border">
                        {structure.resources?.video_tutorial?.duration || '15 min de aula prática'}
                      </span>
                    )}
                  </div>

                  {/* Card 2: Arquivo modelo */}
                  <div className="p-4 rounded-xl bg-card border border-border hover:border-violet-300 transition-all flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-600 flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <h5 className="text-xs font-bold text-foreground">📁 Arquivo modelo</h5>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        Template pronto para você adaptar e praticar
                      </p>
                    </div>
                    {structure.resources?.model_file?.url ? (
                      <a
                        href={structure.resources.model_file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline pt-2 border-t border-border"
                      >
                        <Download className="w-3 h-3" />
                        <span>Baixar template</span>
                      </a>
                    ) : (
                      <span className="text-[11px] font-medium text-indigo-600 pt-2 border-t border-border">
                        {structure.resources?.model_file?.size || 'Arquivo .AI e mockup inclusos'}
                      </span>
                    )}
                  </div>

                  {/* Card 3: Checklist de entrega */}
                  <div className="p-4 rounded-xl bg-card border border-border hover:border-violet-300 transition-all flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center">
                        <CheckSquare className="w-4 h-4" />
                      </div>
                      <h5 className="text-xs font-bold text-foreground">✅ Checklist de entrega</h5>
                      <p className="text-[11px] text-muted-foreground leading-snug">
                        Confira se completou todos os passos antes de avançar
                      </p>
                    </div>
                    <div className="pt-2 border-t border-border space-y-1.5">
                      {(
                        structure.resources?.delivery_checklist?.items || [
                          'Traçados convertidos em curvas',
                          'Cores conferidas no padrão RGB',
                          'Mockup final renderizado em PNG',
                        ]
                      ).map((item, i) => (
                        <label
                          key={i}
                          className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer hover:text-foreground"
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(completedChecklist[i])}
                            onChange={() => handleToggleChecklistItem(i)}
                            className="rounded border-border text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                          />
                          <span
                            className={
                              completedChecklist[i] ? 'line-through text-muted-foreground/60' : ''
                            }
                          >
                            {item}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 3. RODAPÉ DE NAVEGAÇÃO: "Anterior" | "Concluir e Avançar" | "Próxima" */}
      <div className="flex items-center justify-between px-5 py-3 border-t border-border bg-muted/40">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!previousLesson}
          onClick={handlePrevious}
          className="h-9 px-4 rounded-xl text-xs font-bold gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Anterior</span>
        </Button>

        <Button
          type="button"
          size="sm"
          disabled={isUpdatingProgress}
          onClick={handleCompleteAndAdvance}
          className="h-9 px-6 rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{isUpdatingProgress ? 'Salvando...' : 'Concluir e Avançar'}</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!nextLesson}
          onClick={handleNext}
          className="h-9 px-4 rounded-xl text-xs font-bold gap-1.5"
        >
          <span>Próxima</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  )
}
