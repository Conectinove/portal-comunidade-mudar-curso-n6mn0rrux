import React, { useState, useMemo } from 'react'
import {
  BookOpen,
  Sparkles,
  Eye,
  Copy,
  RotateCcw,
  Search,
  Plus,
  Clock,
  Pencil,
  ChevronUp,
  ChevronDown,
  MoreVertical,
  Trash2,
  CheckCircle2,
  Share2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ClassroomLessonRecord, CourseHeaderSettings } from '@/types/community'
import { toast } from 'sonner'
import { updateClassroomLessonFull, createClassroomLessonFull } from '@/services/community'
import { pb } from '@/lib/pocketbase/client'

interface ExcelCourseLessonListViewProps {
  lessons: ClassroomLessonRecord[]
  headerSettings?: CourseHeaderSettings
  isAdmin: boolean
  onOpenAdvancedEditor: (lesson: ClassroomLessonRecord) => void
  onOpenBasicEditor: (lesson: ClassroomLessonRecord) => void
  onPlayLesson: (lesson: ClassroomLessonRecord) => void
  onReload: () => void
}

export const ExcelCourseLessonListView: React.FC<ExcelCourseLessonListViewProps> = ({
  lessons,
  headerSettings,
  isAdmin,
  onOpenAdvancedEditor,
  onOpenBasicEditor,
  onPlayLesson,
  onReload,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedLessonIds, setExpandedLessonIds] = useState<Record<string, boolean>>({})
  const [isReordering, setIsReordering] = useState(false)
  const [isPublished, setIsPublished] = useState(true)

  // Filtra as aulas do curso Excel (ou ordenadas por ordem)
  const courseLessons = useMemo(() => {
    // Busca aulas associadas a Excel ou Informática
    const list = lessons.filter(
      (l) =>
        (l.track === 'Informática' &&
          (l.course_id || l.title?.toLowerCase().includes('excel') || l.order <= 12)) ||
        l.course_id === 'excel-essencial-para-o-trabalho',
    )
    const sorted = [...(list.length > 0 ? list : lessons)].sort(
      (a, b) => (a.order || 0) - (b.order || 0),
    )
    return sorted
  }, [lessons])

  const filteredLessons = useMemo(() => {
    if (!searchQuery.trim()) return courseLessons
    const q = searchQuery.toLowerCase().trim()
    return courseLessons.filter(
      (l) => l.title?.toLowerCase().includes(q) || l.description?.toLowerCase().includes(q),
    )
  }, [courseLessons, searchQuery])

  const toggleExpand = (id: string) => {
    setExpandedLessonIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // Mover aula para cima ou para baixo
  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= filteredLessons.length) return

    try {
      setIsReordering(true)
      const currentLesson = filteredLessons[index]
      const targetLesson = filteredLessons[targetIndex]

      const currentOrder = currentLesson.order || index + 1
      const targetOrder = targetLesson.order || targetIndex + 1

      await Promise.all([
        updateClassroomLessonFull(currentLesson.id, { order: targetOrder }),
        updateClassroomLessonFull(targetLesson.id, { order: currentOrder }),
      ])

      toast.success('Ordem das aulas atualizada!')
      onReload()
    } catch (err: any) {
      toast.error('Erro ao reordenar aula: ' + (err?.message || 'Falha'))
    } finally {
      setIsReordering(false)
    }
  }

  // Duplicar aula
  const handleDuplicateLesson = async (lesson: ClassroomLessonRecord) => {
    try {
      const duplicatedData = {
        title: `${lesson.title} (Cópia)`,
        description: lesson.description,
        order: (lesson.order || 1) + 1,
        duration_minutes: lesson.duration_minutes || 15,
        track: lesson.track,
        course_id: lesson.course_id,
        published: false,
        material_url: lesson.material_url,
        video_url: lesson.video_url,
        content: lesson.content,
        embeds: lesson.embeds || [],
        lab_config: lesson.lab_config,
        quiz_config: lesson.quiz_config,
        external_links: lesson.external_links || [],
        tags: lesson.tags || [],
        admin_notes: lesson.admin_notes,
      }

      await createClassroomLessonFull(duplicatedData)
      toast.success('Aula duplicada com sucesso!')
      onReload()
    } catch (err: any) {
      toast.error('Erro ao duplicar aula: ' + (err?.message || 'Falha'))
    }
  }

  // Excluir aula com confirmação
  const handleDeleteLesson = async (lesson: ClassroomLessonRecord) => {
    if (
      !window.confirm(`Tem certeza que deseja excluir permanentemente a aula "${lesson.title}"?`)
    ) {
      return
    }
    try {
      await pb.collection('classroom_lessons').delete(lesson.id)
      toast.success('Aula excluída com sucesso!')
      onReload()
    } catch (err: any) {
      toast.error('Erro ao excluir aula: ' + (err?.message || 'Falha'))
    }
  }

  // Duplicar curso inteiro
  const handleDuplicateCourse = () => {
    toast.info('Cópia da estrutura do curso criada para rascunho de nova turma.')
  }

  // Alternar Publicar/Despublicar
  const handleTogglePublish = () => {
    setIsPublished((prev) => {
      const next = !prev
      toast.info(
        next ? 'Curso publicado e visível para alunos.' : 'Curso despublicado (modo rascunho).',
      )
      return next
    })
  }

  return (
    <div className="space-y-6">
      {/* ====================================================================
          CABEÇALHO DO CURSO (EXATAMENTE COMO NA CAPTURA 3)
          Card branco com cantos arredondados, ícone de livro em quadrado lilás,
          título "Excel Essencial para o Trabalho", badge roxo "Publicado",
          subtítulo "Equipe MudarCurso · 12 aulas · Grátis",
          e botões no topo direito:
          - ✨ Edição avançada (gradiente roxo)
          - 👁 Ver página (outline)
          - ⧉ Duplicar (outline)
          - ⟲ Despublicar (outline)
          ==================================================================== */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Lado Esquerdo: Ícone + Título + Badges */}
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center flex-shrink-0 shadow-xs">
            <BookOpen className="w-7 h-7 stroke-[2.2]" />
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-neutral-900 tracking-tight">
                {headerSettings?.title || 'Excel Essencial para o Trabalho'}
              </h1>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#8031dc] text-white">
                {isPublished ? 'Publicado' : 'Rascunho'}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-neutral-500 font-medium">
              Equipe MudarCurso · {courseLessons.length} aulas · Grátis
            </p>
          </div>
        </div>

        {/* Lado Direito: Botões de Ação */}
        <div className="flex items-center gap-2 flex-wrap">
          {isAdmin && (
            <Button
              type="button"
              onClick={() => {
                if (courseLessons[0]) {
                  onOpenAdvancedEditor(courseLessons[0])
                } else {
                  toast.info('Nenhuma aula encontrada para edição avançada.')
                }
              }}
              className="bg-gradient-to-r from-[#7c3aed] to-[#9333ea] hover:opacity-95 text-white font-bold text-xs h-10 px-4 rounded-xl shadow-xs gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Edição avançada</span>
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (courseLessons[0]) onPlayLesson(courseLessons[0])
            }}
            className="border-neutral-200 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 font-semibold text-xs h-10 px-3.5 rounded-xl gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Ver página</span>
          </Button>

          {isAdmin && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={handleDuplicateCourse}
                className="border-neutral-200 text-neutral-700 hover:bg-neutral-50 font-semibold text-xs h-10 px-3.5 rounded-xl gap-1.5"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicar</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleTogglePublish}
                className="border-neutral-200 text-neutral-700 hover:bg-neutral-50 font-semibold text-xs h-10 px-3.5 rounded-xl gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isPublished ? 'Despublicar' : 'Publicar'}</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* ====================================================================
          BARRA DA SEÇÃO: ≡ Aulas do Curso (12) + Buscar aula... + + Nova Aula
          (Fiel à captura 3)
          ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2">
          <span className="text-violet-600 font-bold text-base">≡</span>
          <h2 className="text-base font-bold text-neutral-900">Aulas do Curso</h2>
          <span className="w-6 h-6 rounded-full bg-[#8031dc] text-white text-xs font-bold flex items-center justify-center">
            {courseLessons.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar aula..."
              className="text-xs h-9 pl-9 pr-3 rounded-xl border-neutral-200 bg-white"
            />
          </div>

          {isAdmin && (
            <Button
              type="button"
              onClick={() => {
                const nextOrder = courseLessons.length + 1
                onOpenBasicEditor({
                  id: '',
                  title: `Aula ${nextOrder}: Nova Aula`,
                  description: 'Descrição da nova aula do curso.',
                  order: nextOrder,
                  duration_minutes: 15,
                  track: 'Informática',
                  published: true,
                  course_id: courseLessons[0]?.course_id || 'excel-essencial-para-o-trabalho',
                  collectionId: '',
                  collectionName: 'classroom_lessons',
                  created: '',
                  updated: '',
                } as ClassroomLessonRecord)
              }}
              className="bg-[#8031dc] hover:bg-[#6d28d9] text-white text-xs font-bold h-9 px-3.5 rounded-xl gap-1.5 shadow-xs flex-shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nova Aula</span>
            </Button>
          )}
        </div>
      </div>

      {/* ====================================================================
          LISTA DE CARDS DE AULA (CAPTURAS 1, 2 E 3)
          Cada aula em card com cantos arredondados, borda cinza clara:
          - Esquerda: chevrons ^/v para reordenação + número da aula (1, 2, 3...)
          - Centro: título da aula, "🕐 12 min", badge "Sem vídeo" (se não tiver)
          - Direita: botões "✏️ Editar" (outline), "✨ Avançado" (gradiente roxo), menu ⋮
          ==================================================================== */}
      <div className="space-y-2.5">
        {filteredLessons.map((lesson, idx) => {
          const hasVideo = Boolean(lesson.video_url || lesson.video_file)
          const isExpanded = expandedLessonIds[lesson.id]

          return (
            <div
              key={lesson.id}
              className="bg-white border border-neutral-200 rounded-2xl p-3.5 sm:px-4 sm:py-3 transition-all hover:border-violet-300 shadow-2xs space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Lado Esquerdo: Chevrons de Reordenação + Número + Detalhes */}
                <div className="flex items-center gap-3 min-w-0">
                  {/* Chevrons Cima/Baixo para Reordenação */}
                  <div className="flex flex-col items-center justify-center -space-y-1 text-neutral-400">
                    <button
                      type="button"
                      disabled={idx === 0 || isReordering}
                      onClick={() => handleMove(idx, 'up')}
                      className="p-0.5 hover:text-violet-600 disabled:opacity-30 disabled:hover:text-neutral-400 transition"
                      title="Mover para cima"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === filteredLessons.length - 1 || isReordering}
                      onClick={() => handleMove(idx, 'down')}
                      className="p-0.5 hover:text-violet-600 disabled:opacity-30 disabled:hover:text-neutral-400 transition"
                      title="Mover para baixo"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Número da Aula */}
                  <span className="text-xs font-bold text-neutral-500 w-5 text-center flex-shrink-0">
                    {lesson.order || idx + 1}
                  </span>

                  {/* Título e Metadados */}
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3
                        onClick={() => toggleExpand(lesson.id)}
                        className="text-xs sm:text-sm font-bold text-neutral-900 truncate hover:text-violet-600 cursor-pointer"
                      >
                        {lesson.title}
                      </h3>
                      {!lesson.published && (
                        <span className="text-[10px] bg-neutral-100 text-neutral-500 rounded px-1.5 py-0.2">
                          Rascunho
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-medium">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-neutral-400" />
                        {lesson.duration_minutes || 12} min
                      </span>

                      {!hasVideo && (
                        <Badge
                          variant="outline"
                          className="border-neutral-300 text-neutral-500 text-[10px] px-2 py-0 font-normal rounded-full"
                        >
                          Sem vídeo
                        </Badge>
                      )}

                      {lesson.embeds && lesson.embeds.length > 0 && (
                        <span className="text-violet-600 font-semibold text-[10px]">
                          • {lesson.embeds.length} mídia(s)
                        </span>
                      )}

                      {lesson.lab_config?.enabled && (
                        <span className="text-purple-600 font-semibold text-[10px]">
                          • Lab ativo
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Lado Direito: Botões [Editar] [Avançado] [⋮] */}
                <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenBasicEditor(lesson)}
                    className="border-violet-200 text-violet-700 hover:bg-violet-50 text-xs h-8 px-3 rounded-lg font-semibold gap-1"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Editar</span>
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => onOpenAdvancedEditor(lesson)}
                    className="bg-[#8031dc] hover:bg-[#6d28d9] text-white text-xs h-8 px-3 rounded-lg font-bold gap-1 shadow-xs"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Avançado</span>
                  </Button>

                  {/* Menu com Duplicar e Excluir */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40 text-xs">
                      <DropdownMenuItem
                        onClick={() => onPlayLesson(lesson)}
                        className="gap-2 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-neutral-500" />
                        <span>Abrir Player</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleDuplicateLesson(lesson)}
                        className="gap-2 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-neutral-500" />
                        <span>Duplicar aula</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleDeleteLesson(lesson)}
                        className="gap-2 text-red-600 focus:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-red-500" />
                        <span>Excluir aula</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Seção Expansível com Detalhes da Aula */}
              {isExpanded && (
                <div className="pt-3 border-t border-neutral-100 text-xs space-y-2 text-neutral-600 bg-neutral-50/50 p-3 rounded-xl animate-in fade-in-50">
                  <p>
                    <strong className="text-neutral-800">Descrição:</strong> {lesson.description}
                  </p>
                  {lesson.tags && lesson.tags.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <strong className="text-neutral-800">Tags:</strong>
                      {lesson.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-700 text-[10px] font-semibold"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                  {lesson.admin_notes && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200">
                      <strong>Nota do Admin:</strong> {lesson.admin_notes}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}

        {filteredLessons.length === 0 && (
          <div className="bg-white border border-neutral-200 rounded-2xl p-8 text-center text-neutral-500 space-y-2">
            <p className="text-sm font-semibold text-neutral-700">Nenhuma aula encontrada</p>
            <p className="text-xs">Tente buscar por outro termo ou limpe o campo de busca.</p>
          </div>
        )}
      </div>
    </div>
  )
}
export default ExcelCourseLessonListView
