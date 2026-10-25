import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  BookOpen,
  CheckCircle,
  FileText,
  Video,
  HelpCircle,
  Layers,
  Wand2,
  Check,
  X,
  Undo2,
  Redo2,
  Image as ImageIcon,
  Quote,
  AlignLeft,
  Heading as HeadingIcon,
  List,
  ListOrdered,
  Music,
  Maximize2,
  Minimize2,
  BarChart2,
  AlertCircle,
  ArrowRight,
  FileCheck,
  Loader2,
  RotateCcw,
  Link as LinkIcon,
  Eye,
  Tag,
  ExternalLink,
  PlayCircle,
  Share2,
  SlidersHorizontal,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type {
  CourseRecord,
  CourseModuleRecord,
  ClassroomLessonRecord,
  MagicAuthorBlock,
  QuizRecord,
  CourseHeaderSettings,
  CourseEnabledBlocksConfig,
} from '@/types/community'
import { MagicAuthorBlockItem } from '@/components/classroom/MagicAuthorBlockItem'
import { MagicAuthorPlayerBlock } from '@/components/classroom/MagicAuthorPlayerBlock'
import { MagicVideoModal } from '@/components/classroom/MagicVideoModal'
import { MagicEmbedModal } from '@/components/classroom/MagicEmbedModal'
import { MagicCarouselModal } from '@/components/classroom/MagicCarouselModal'
import { MagicAuthorPreviewModal } from '@/components/classroom/MagicAuthorPreviewModal'
import { TemplateGalleryModal } from '@/components/classroom/TemplateGalleryModal'
import { LabDocumentImportModal } from '@/components/classroom/LabDocumentImportModal'
import { LabSkeleton } from '@/components/classroom/LabSkeleton'
import type { ExtractedLessonContent } from '@/lib/documentTextExtractor'
import type { ModuleTemplateRecord } from '@/services/templatesService'
import {
  getCourseModuleBlocks,
  saveCourseModuleBlocks,
  getCourseEnabledBlocks,
  createCourseModule,
  updateClassroomLessonFull,
  createClassroomLessonForModule,
  saveCourseHeaderSettings,
  getCourseHeaderSettings,
  generateTurboLessonContent,
  listQuizzes,
  listQuizQuestions,
  setCoursePublishedStatus,
} from '@/services/community'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import { MagicAuthorNewCourseModal } from '@/components/classroom/MagicAuthorNewCourseModal'
import { CourseSettingsModal } from '@/components/classroom/CourseSettingsModal'
import { DonnaExplicaWidget } from '@/components/classroom/DonnaExplicaWidget'
import { CourseShareModal } from '@/components/classroom/CourseShareModal'
import { EdicaoAvancadaMagicAuthorModal } from '@/components/classroom/EdicaoAvancadaMagicAuthorModal'
import {
  type MagicAuthorAdvancedConfig,
  DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
  getMagicAuthorAdvancedConfig,
} from '@/services/magicAuthorConfigService'

export interface MagicAuthorProps {
  open: boolean
  onClose: () => void
  modules: CourseModuleRecord[]
  lessons: ClassroomLessonRecord[]
  initialModuleIndex?: number
  courseSlug?: string
  onSave?: (savedPayload?: {
    lessonId?: string
    contentHtml?: string
    title?: string
    description?: string
    labConfig?: any
    quizConfig?: any
  }) => void
  onOpenRealPlayer?: (lesson: ClassroomLessonRecord) => void
  enabledBlocksConfig?: CourseEnabledBlocksConfig
  /**
   * Aula de contexto quando aberto via Editor Avançado de Aula
   */
  targetLesson?: ClassroomLessonRecord | null
  /** Callback quando um novo curso for criado via MagicAuthor */
  onCourseCreated?: (course: CourseRecord) => void
  /** Redireciona a Sala de Aula para a Home do Curso recarregando os dados */
  onNavigateToCourseHome?: () => void
  /** Callback para salvar e consolidar configurações de cabeçalho da Home */
  onSaveCourseHome?: (settings?: any) => void
}

// Gera ID único estável
function generateBlockId(): string {
  return `block_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
}

/**
 * Componente do Divisor Sutil entre Blocos que expande um botão "+" no hover
 * e abre Popover com seletor completo de tipos agrupados.
 */
interface InsertBetweenBlockDividerProps {
  index: number
  onInsertBlock: (blockTemplate: Omit<MagicAuthorBlock, 'id'>) => void
  enabledBlocks?: CourseEnabledBlocksConfig
}

function InsertBetweenBlockDivider({
  index,
  onInsertBlock,
  enabledBlocks,
}: InsertBetweenBlockDividerProps) {
  const isEnabled = (key: keyof CourseEnabledBlocksConfig) => {
    if (!enabledBlocks) return true
    return enabledBlocks[key] !== false
  }
  const [open, setOpen] = useState(false)

  const handleSelect = (tpl: Omit<MagicAuthorBlock, 'id'>, label: string) => {
    onInsertBlock(tpl)
    setOpen(false)
    toast.success(`${label} inserido!`)
  }

  return (
    <div className="relative group/divider py-1.5 flex items-center justify-center transition-all">
      {/* Linha sutil de fundo que acende no hover ou quando o popover está aberto */}
      <div
        className={cn(
          'w-full h-px transition-all duration-200',
          open ? 'bg-violet-500/80' : 'bg-transparent group-hover/divider:bg-violet-500/40',
        )}
      />

      {/* Botão "+" centralizado */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={cn(
              'absolute z-10 flex items-center justify-center rounded-full border transition-all duration-200 shadow-md',
              open
                ? 'h-6 px-2.5 bg-violet-600 border-violet-400 text-white scale-100 opacity-100 ring-2 ring-violet-500/40 text-[10px] font-black'
                : 'h-5 w-5 bg-slate-900 border-violet-700/60 text-violet-300 opacity-0 group-hover/divider:opacity-100 hover:scale-110 hover:bg-violet-600 hover:text-white hover:border-violet-400',
            )}
            title="Inserir bloco aqui"
          >
            <Plus className="h-3 w-3 stroke-[3]" />
            {open && <span className="ml-1 text-[10px]">Adicionar Bloco</span>}
          </button>
        </PopoverTrigger>

        <PopoverContent
          side="top"
          sideOffset={8}
          align="center"
          collisionPadding={16}
          className="w-84 sm:w-96 max-h-[80vh] overflow-y-auto p-3.5 rounded-2xl bg-slate-900/98 backdrop-blur-xl border border-violet-700/80 text-white shadow-2xl z-50 space-y-3"
        >
          <div className="flex items-center justify-between pb-2 border-b border-violet-900/50">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-lg bg-violet-950 text-violet-300">
                <Plus className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-xs font-black text-white">
                  Inserir Bloco na Posição #{index + 1}
                </p>
                <p className="text-[10px] text-slate-400">Escolha o tipo de elemento didático</p>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            {/* Grupo 1: Texto */}
            {(isEnabled('paragraph') || isEnabled('heading') || isEnabled('quote')) && (
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-violet-400 px-1">
                  Texto
                </span>
                <div className="grid grid-cols-1 gap-1">
                  {isEnabled('paragraph') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'paragraph',
                            content:
                              'Clique para editar este parágrafo com as orientações do módulo...',
                          },
                          'Parágrafo',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <AlignLeft className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                      <span className="font-semibold flex-1">Parágrafo</span>
                      <span className="text-[10px] text-slate-400">Texto corrido</span>
                    </button>
                  )}

                  {isEnabled('heading') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'heading',
                            level: 2,
                            title: 'Título da Seção',
                            subtitle: 'Subtítulo explicativo com objetivo prático',
                          },
                          'Título / Subtítulo',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <HeadingIcon className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                      <span className="font-semibold flex-1">Título / Subtítulo</span>
                      <span className="text-[10px] text-slate-400">Cabeçalho H1-H3</span>
                    </button>
                  )}

                  {isEnabled('quote') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'quote',
                            content:
                              'O conhecimento prático transforma rotinas e acelera carreiras.',
                            quoteAuthor: 'Metodologia Conectinove 360',
                          },
                          'Citação em Destaque',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <Quote className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      <span className="font-semibold flex-1">Citação</span>
                      <span className="text-[10px] text-slate-400">Blockquote com autor</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Grupo 2: Estrutura */}
            {isEnabled('list') && (
              <div className="space-y-1 pt-1 border-t border-violet-900/30">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 px-1">
                  Estrutura
                </span>
                <div className="grid grid-cols-1 gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleSelect(
                        {
                          type: 'list',
                          listType: 'bullet',
                          listItems: [
                            'Compreender os conceitos principais',
                            'Executar a prática orientada no software',
                            'Revisar o checklist final de entrega',
                          ],
                        },
                        'Lista com Marcadores',
                      )
                    }
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                  >
                    <List className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span className="font-semibold flex-1">Lista com Marcadores</span>
                    <span className="text-[10px] text-slate-400">Bullets</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      handleSelect(
                        {
                          type: 'list',
                          listType: 'ordered',
                          listItems: [
                            'Passo 1: Preparação do ambiente de trabalho',
                            'Passo 2: Execução dos comandos principais',
                            'Passo 3: Validação do resultado final',
                          ],
                        },
                        'Lista Numerada',
                      )
                    }
                    className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                  >
                    <ListOrdered className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                    <span className="font-semibold flex-1">Lista Numerada</span>
                    <span className="text-[10px] text-slate-400">Passo a passo 1, 2, 3</span>
                  </button>
                </div>
              </div>
            )}

            {/* Grupo 3: Divisores */}
            {(isEnabled('divider') || isEnabled('spacer') || isEnabled('divider_title')) && (
              <div className="space-y-1 pt-1 border-t border-violet-900/30">
                <span className="text-[10px] font-black uppercase tracking-wider text-purple-400 px-1">
                  Divisores
                </span>
                <div className="grid grid-cols-1 gap-1">
                  {isEnabled('divider') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'divider',
                            dividerVariant: 'simple',
                          },
                          'Linha Simples',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <span className="w-3.5 border-t border-slate-400" />
                      <span className="font-semibold flex-1">Linha Simples</span>
                      <span className="text-[10px] text-slate-400">Separador clássico</span>
                    </button>
                  )}

                  {isEnabled('spacer') && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          handleSelect(
                            {
                              type: 'spacer',
                              dividerVariant: 'gradient',
                            },
                            'Linha Gradiente',
                          )
                        }
                        className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                      >
                        <span className="w-3.5 h-1 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                        <span className="font-semibold flex-1 text-pink-300">Linha Gradiente</span>
                        <span className="text-[10px] text-slate-400">Roxo → Rosa</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleSelect(
                            {
                              type: 'spacer',
                              dividerVariant: 'spacer',
                              spacerHeight: 'md',
                            },
                            'Espaço em branco',
                          )
                        }
                        className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                      >
                        <span className="w-3.5 h-2 rounded border border-dashed border-slate-400" />
                        <span className="font-semibold flex-1">Espaço em branco</span>
                        <span className="text-[10px] text-slate-400">Respiro vertical</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Grupo 4: Mídias */}
            {(isEnabled('image') ||
              isEnabled('video') ||
              isEnabled('audio') ||
              isEnabled('embed') ||
              isEnabled('carousel') ||
              isEnabled('magicvideo')) && (
              <div className="space-y-1 pt-1 border-t border-violet-900/30">
                <span className="text-[10px] font-black uppercase tracking-wider text-pink-400 px-1">
                  Mídias
                </span>
                <div className="grid grid-cols-1 gap-1">
                  {isEnabled('image') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'image',
                            url: 'https://img.usecurling.com/p/800/450?q=study',
                            caption: 'Infográfico ou material de apoio do módulo',
                          },
                          'Imagem',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <ImageIcon className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                      <span className="font-semibold flex-1">Imagem por URL</span>
                      <span className="text-[10px] text-slate-400">Foto ou infográfico</span>
                    </button>
                  )}

                  {isEnabled('video') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'video',
                            url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                            caption: 'Assista à explicação antes de realizar o exercício',
                          },
                          'Vídeo / Embed',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <Video className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                      <span className="font-semibold flex-1">Vídeo / Embed</span>
                      <span className="text-[10px] text-slate-400">YouTube / Vimeo</span>
                    </button>
                  )}

                  {isEnabled('audio') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'audio',
                            url: '',
                            caption: 'Podcast ou narração complementar',
                          },
                          'Áudio',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <Music className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                      <span className="font-semibold flex-1">Áudio / Podcast</span>
                      <span className="text-[10px] text-slate-400">MP3 ou streaming</span>
                    </button>
                  )}

                  {isEnabled('embed') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'embed',
                            title: 'Conteúdo Integrado',
                            embedCode:
                              "<iframe src='https://www.youtube.com/embed/dQw4w9WgXcQ' width='100%' height='400'></iframe>",
                            embedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
                            embedHeight: '400px',
                          },
                          'Conteúdo Embed',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <span className="font-mono text-violet-400 font-bold">&lt;/&gt;</span>
                      <span className="font-semibold flex-1">Conteúdo Embed</span>
                      <span className="text-[10px] text-slate-400">SlideShare / Spotify</span>
                    </button>
                  )}

                  {isEnabled('carousel') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'carousel',
                            carouselStyle: 'full_overlay',
                            carouselSlides: [
                              {
                                id: `cs_${Date.now()}_1`,
                                imageUrl: 'https://img.usecurling.com/p/1200/675?q=education',
                                caption: 'Slide 1: Introdução',
                                text: 'Visão geral e metas da aula.',
                              },
                              {
                                id: `cs_${Date.now()}_2`,
                                imageUrl: 'https://img.usecurling.com/p/1200/675?q=technology',
                                caption: 'Slide 2: Prática',
                                text: 'Passo a passo com melhores práticas.',
                              },
                            ],
                          },
                          'Carrossel',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <Layers className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                      <span className="font-semibold flex-1">Carrossel</span>
                      <span className="text-[10px] text-slate-400">Slides & imagens</span>
                    </button>
                  )}

                  {isEnabled('magicvideo') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'magicvideo',
                            title: 'Videoaula com Apresentador Virtual',
                            magicVideoScript: 'Olá e seja muito bem-vindo a esta aula prática!',
                            magicVideoTitle: 'Videoaula Prática',
                            magicVideoAvatar: {
                              id: 'avatar-clarice',
                              name: 'Clarice Mendes',
                              gender: 'female',
                              role: 'Instrutora de Negócios e Marketing',
                              avatarUrl:
                                'https://img.usecurling.com/ppl/medium?gender=female&seed=42',
                            },
                            magicVideoStyle: 'professional',
                            magicVideoSlides: [
                              {
                                title: 'Objetivos da Aula',
                                content: 'Compreensão prática e execução no mercado.',
                              },
                            ],
                          },
                          'MagicVideo',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <Video className="h-3.5 w-3.5 text-fuchsia-400 shrink-0" />
                      <span className="font-semibold flex-1 text-fuchsia-300">MagicVideo</span>
                      <span className="text-[10px] text-fuchsia-400">Avatar & TTS</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Grupo 5: Interações & Avaliações */}
            {(isEnabled('poll') ||
              isEnabled('callout') ||
              isEnabled('cta') ||
              isEnabled('quiz') ||
              isEnabled('assignment')) && (
              <div className="space-y-1 pt-1 border-t border-violet-900/30">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 px-1">
                  Interações & Avaliações
                </span>
                <div className="grid grid-cols-1 gap-1">
                  {isEnabled('poll') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'poll',
                            pollQuestion: 'Qual conceito foi mais relevante para você até aqui?',
                            pollOptions: [
                              { id: 'opt_1', text: 'Entendi o raciocínio e a lógica prática' },
                              { id: 'opt_2', text: 'Gostei dos atalhos e dicas de produtividade' },
                              { id: 'opt_3', text: 'Preciso praticar mais os exercícios' },
                            ],
                          },
                          'Enquete',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <BarChart2 className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                      <span className="font-semibold flex-1">Enquete</span>
                      <span className="text-[10px] text-slate-400">2 a 4 alternativas</span>
                    </button>
                  )}

                  {isEnabled('callout') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'callout',
                            calloutVariant: 'info',
                            calloutTitle: 'Dica do Professor Conectinove',
                            calloutText:
                              'Antes de prosseguir, certifique-se de salvar sua planilha ou arquivo de aula na pasta correspondente.',
                          },
                          'Callout / Aviso',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <AlertCircle className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                      <span className="font-semibold flex-1">Callout / Aviso</span>
                      <span className="text-[10px] text-slate-400">Destaque visual</span>
                    </button>
                  )}

                  {isEnabled('cta') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'cta',
                            ctaLabel: 'Baixar Arquivo da Aula',
                            ctaUrl: 'https://',
                            ctaDescription: 'Material complementar em formato digital',
                          },
                          'Botão / CTA',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <ArrowRight className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                      <span className="font-semibold flex-1 text-pink-300">Botão / CTA</span>
                      <span className="text-[10px] text-slate-400">Ação com link</span>
                    </button>
                  )}

                  {isEnabled('quiz') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'quiz',
                            quizTitle: 'Quiz Interativo da Aula',
                            quizXpReward: 20,
                            quizQuestions: [
                              {
                                id: `q_${Date.now()}_1`,
                                statement:
                                  'Qual das alternativas representa a melhor prática abordada neste módulo?',
                                options: [
                                  {
                                    id: 'a',
                                    text: 'Planejar antes de executar e conferir os resultados',
                                  },
                                  { id: 'b', text: 'Executar sem salvar cópia de segurança' },
                                  { id: 'c', text: 'Ignorar os atalhos e formatações' },
                                  { id: 'd', text: 'Pular a etapa de revisão' },
                                ],
                                correct_option: 'a',
                                explanation:
                                  'A preparação orientada e o checklist de validação garantem alta precisão profissional.',
                              },
                            ],
                          },
                          'Quiz Interativo',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-pink-400 shrink-0" />
                      <span className="font-semibold flex-1">Quiz Interativo</span>
                      <span className="text-[10px] text-amber-300 font-bold">+20 XP</span>
                    </button>
                  )}

                  {isEnabled('assignment') && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSelect(
                          {
                            type: 'assignment',
                            assignmentTitle: 'Entrega Prática do Módulo',
                            assignmentInstructions:
                              'Aplique as orientações deste módulo e cole no campo abaixo o resumo da sua entrega ou o link do seu arquivo.',
                            assignmentPlaceholder:
                              'Escreva aqui sua resposta ou cole o link do Google Drive/One Drive...',
                            assignmentMaxScore: 100,
                          },
                          'Tarefa Prática',
                        )
                      }
                      className="w-full text-left p-2 rounded-xl hover:bg-violet-900/40 flex items-center gap-2 text-slate-200 transition-colors"
                    >
                      <FileCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <span className="font-semibold flex-1">Tarefa Prática</span>
                      <span className="text-[10px] text-emerald-400">Envio de trabalho</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}

// Blocos padrões para um módulo novo caso ainda não existam blocos
function createDefaultBlocksForModule(
  moduleTitle: string,
  moduleDesc?: string,
): MagicAuthorBlock[] {
  return [
    {
      id: generateBlockId(),
      type: 'heading',
      level: 1,
      title: moduleTitle || 'Objetivos de Aprendizagem',
      subtitle: moduleDesc || 'Metas e competências desenvolvidas nesta etapa.',
    },
    {
      id: generateBlockId(),
      type: 'paragraph',
      content:
        'Bem-vindo a este módulo! Aqui você encontra os fundamentos práticos, técnicas e exercícios do curso. Edite ou adicione novos blocos utilizando a barra de ferramentas inferior.',
    },
    {
      id: generateBlockId(),
      type: 'spacer',
      dividerVariant: 'gradient',
    },
  ]
}

export function MagicAuthorModal({
  open,
  onClose,
  modules = [],
  lessons = [],
  initialModuleIndex = 0,
  courseSlug = 'domine-informatica',
  onSave,
  enabledBlocksConfig,
  targetLesson = null,
  onCourseCreated,
  onNavigateToCourseHome,
  onSaveCourseHome,
}: MagicAuthorProps) {
  const { user } = useAuth()
  const perms = getUserPermissions(user)
  // Criação de cursos restrita a admin_master ou professor
  const canCreateNewCourse = perms.isAdminMaster || perms.isProfessor || perms.canCreateContent

  // Configuração avançada do MagicAuthor (persistência real em app_settings)
  const [advancedConfig, setAdvancedConfig] = useState<MagicAuthorAdvancedConfig>(
    DEFAULT_MAGIC_AUTHOR_ADVANCED_CONFIG,
  )
  const [edicaoAvancadaModalOpen, setEdicaoAvancadaModalOpen] = useState(false)

  // Carrega configuração avançada ao abrir ou montar
  useEffect(() => {
    let isMounted = true
    const loadAdvConfig = async () => {
      try {
        const cfg = await getMagicAuthorAdvancedConfig()
        if (isMounted) setAdvancedConfig(cfg)
      } catch (err) {
        console.warn('Erro ao carregar configurações avançadas do MagicAuthor:', err)
      }
    }
    if (open) {
      void loadAdvConfig()
    }
    const handleUpdated = (e: any) => {
      if (e?.detail) setAdvancedConfig(e.detail)
    }
    window.addEventListener('magicAuthorAdvancedConfigUpdated', handleUpdated)
    return () => {
      isMounted = false
      window.removeEventListener('magicAuthorAdvancedConfigUpdated', handleUpdated)
    }
  }, [open])

  // Modais de Curso (Novo Curso, Configurar Curso e Compartilhar Curso)
  const [newCourseModalOpen, setNewCourseModalOpen] = useState(false)
  const [courseSettingsModalOpen, setCourseSettingsModalOpen] = useState(false)
  const [shareCourseModalOpen, setShareCourseModalOpen] = useState(false)
  const [courseIsPublished, setCourseIsPublished] = useState(true)
  const [currentCourseSlug, setCurrentCourseSlug] = useState<string>(
    courseSlug || 'domine-informatica',
  )
  const [currentCourseTitle, setCurrentCourseTitle] = useState<string>('')

  // Lista local de módulos permitindo adicionar novo módulo dinamicamente
  const [localModules, setLocalModules] = useState<CourseModuleRecord[]>(modules)

  // Sincroniza sempre que a prop externa de modules mudar
  useEffect(() => {
    if (modules && modules.length > 0) {
      setLocalModules(modules)
    }
  }, [modules])

  useEffect(() => {
    if (courseSlug) {
      setCurrentCourseSlug(courseSlug)
    }
  }, [courseSlug])

  const [activeModuleIndex, setActiveModuleIndex] = useState(initialModuleIndex)
  const [copied, setCopied] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoadingBlocks, setIsLoadingBlocks] = useState(true)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [courseBlocksConfig, setCourseBlocksConfig] = useState<
    CourseEnabledBlocksConfig | undefined
  >(enabledBlocksConfig)

  // Controle de importação de documentos por bloco ou módulo
  const [documentImportModalOpen, setDocumentImportModalOpen] = useState(false)
  const [importTargetBlockId, setImportTargetBlockId] = useState<string | null>(null)

  // Mapa de blocos por id de módulo
  const [moduleBlocksMap, setModuleBlocksMap] = useState<Record<string, MagicAuthorBlock[]>>({})

  // Pilha de histórico de Desfazer (undo) e Refazer (redo) para o módulo ativo
  const [undoStack, setUndoStack] = useState<MagicAuthorBlock[][]>([])
  const [redoStack, setRedoStack] = useState<MagicAuthorBlock[][]>([])

  // Bloco selecionado para indicar ponto de inserção (fallback: final)
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null)

  // Controle de abertura dos 3 modais solicitados nas capturas
  const [magicVideoModalOpen, setMagicVideoModalOpen] = useState(false)
  const [embedModalOpen, setEmbedModalOpen] = useState(false)
  const [carouselModalOpen, setCarouselModalOpen] = useState(false)
  const [moduleTemplateGalleryOpen, setModuleTemplateGalleryOpen] = useState(false)
  const [addModuleMenuOpen, setAddModuleMenuOpen] = useState(false)

  // Controle de abertura dos popovers
  const [textPopoverOpen, setTextPopoverOpen] = useState(false)
  const [dividersPopoverOpen, setDividersPopoverOpen] = useState(false)
  const [mediasPopoverOpen, setMediasPopoverOpen] = useState(false)
  const [aiPopoverOpen, setAiPopoverOpen] = useState(false)
  const [interactionsPopoverOpen, setInteractionsPopoverOpen] = useState(false)
  const [evaluationsPopoverOpen, setEvaluationsPopoverOpen] = useState(false)

  // Estados do Assistente IA (Popover "IA")
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiGeneratingMode, setAiGeneratingMode] = useState<'text' | 'topics' | null>(null)
  const [aiError, setAiError] = useState<string | null>(null)

  // Estados de Avaliações / Quizzes existentes
  const [availableQuizzes, setAvailableQuizzes] = useState<QuizRecord[]>([])
  const [loadingQuizzes, setLoadingQuizzes] = useState(false)

  const effectiveModules = localModules.length > 0 ? localModules : modules
  const activeModule = effectiveModules[activeModuleIndex] || {
    id: 'mock-1',
    title: 'Módulo 1: Introdução ao Ambiente Digital & Ferramentas Modernas',
    description:
      'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior.',
    icon: '💻',
    order: 1,
  }

  const activeModuleId = activeModule.id || `mod-${activeModule.order || activeModuleIndex + 1}`

  // Carregar configurações de blocos habilitados do curso
  useEffect(() => {
    if (!open) return
    if (enabledBlocksConfig) {
      setCourseBlocksConfig(enabledBlocksConfig)
      return
    }
    let isMounted = true
    const loadConfig = async () => {
      try {
        const config = await getCourseEnabledBlocks(currentCourseSlug || 'domine-informatica')
        if (isMounted && config) {
          setCourseBlocksConfig(config)
        }
      } catch (err) {
        console.warn('Erro ao carregar blocos habilitados do curso:', err)
      }
    }
    void loadConfig()
    return () => {
      isMounted = false
    }
  }, [open, courseSlug, enabledBlocksConfig])

  // Helper para verificar se um tipo de bloco está habilitado
  const isBlockTypeEnabled = (key: keyof CourseEnabledBlocksConfig) => {
    if (!courseBlocksConfig) return true
    return courseBlocksConfig[key] !== false
  }

  // Carregar blocos persistidos ao abrir o modal
  useEffect(() => {
    if (!open) return
    let isMounted = true

    const loadBlocks = async () => {
      setIsLoadingBlocks(true)
      try {
        const stored = await getCourseModuleBlocks(currentCourseSlug || 'domine-informatica')
        if (!isMounted) return

        const initialMap: Record<string, MagicAuthorBlock[]> = { ...stored }

        // Inicializar módulos que não têm blocos cadastrados
        effectiveModules.forEach((mod) => {
          const modKey = mod.id || `mod-${mod.order}`
          if (!initialMap[modKey] || initialMap[modKey].length === 0) {
            // Se houver targetLesson e pertencer a este módulo, prioriza o conteúdo da targetLesson
            const isTargetInMod =
              targetLesson &&
              ((targetLesson as any).module_id === mod.id ||
                targetLesson.id === (mod as any).lesson_id)

            const lessonForContent = isTargetInMod
              ? targetLesson
              : lessons.find((l) => l.course_id === mod.course || (l as any).module_id === mod.id)

            if (lessonForContent && lessonForContent.content) {
              initialMap[modKey] = [
                {
                  id: generateBlockId(),
                  type: 'heading',
                  level: 1,
                  title: lessonForContent.title || mod.title,
                  subtitle: lessonForContent.description || mod.description,
                },
                {
                  id: generateBlockId(),
                  type: 'paragraph',
                  content:
                    lessonForContent.content.replace(/<[^>]*>?/gm, '').trim() ||
                    lessonForContent.content,
                },
              ]
            } else {
              initialMap[modKey] = createDefaultBlocksForModule(
                isTargetInMod && targetLesson?.title ? targetLesson.title : mod.title,
                isTargetInMod && targetLesson?.description
                  ? targetLesson.description
                  : mod.description,
              )
            }
          }
        })

        // Se o targetLesson foi passado mas o activeModuleIndex não foi alinhado, seleciona o módulo correspondente
        if (targetLesson) {
          const matchIdx = effectiveModules.findIndex(
            (m) => m.id === (targetLesson as any).module_id,
          )
          if (matchIdx !== -1) {
            setActiveModuleIndex(matchIdx)
          }
        }

        setModuleBlocksMap(initialMap)
      } catch (err) {
        console.warn('Erro ao carregar blocos:', err)
      } finally {
        if (isMounted) {
          setIsLoadingBlocks(false)
        }
      }
    }

    void loadBlocks()

    return () => {
      isMounted = false
    }
  }, [open, modules, lessons])

  // Resetar histórico ao trocar de módulo
  useEffect(() => {
    setUndoStack([])
    setRedoStack([])
    setSelectedBlockId(null)
  }, [activeModuleIndex])

  // Tratar criação de um novo curso direto no MagicAuthor
  const handleCourseCreated = (newCourse: CourseRecord) => {
    setCurrentCourseSlug(newCourse.slug)
    setCurrentCourseTitle(newCourse.title)

    // Cria um primeiro módulo inicial em branco para o curso recém-criado
    const initialBlankModule: CourseModuleRecord = {
      id: `mod_${newCourse.id || Date.now()}_1`,
      course: newCourse.id,
      title: 'Módulo 1: Primeiros Passos & Fundamentos',
      description:
        newCourse.description || 'Grade inicial pronta para receber aulas e tarefas práticas.',
      order: 1,
      icon: '🚀',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
    }

    setLocalModules([initialBlankModule])
    setActiveModuleIndex(0)
    setModuleBlocksMap({
      [initialBlankModule.id]: createDefaultBlocksForModule(
        initialBlankModule.title,
        initialBlankModule.description,
      ),
    })

    if (onCourseCreated) {
      onCourseCreated(newCourse)
    }
  }

  // Carregar lista de quizzes para vinculação rápida na aba Avaliações
  useEffect(() => {
    if (!open) return
    let isMounted = true
    const loadQuizList = async () => {
      setLoadingQuizzes(true)
      try {
        const qList = await listQuizzes(true)
        if (isMounted) {
          setAvailableQuizzes(qList)
        }
      } catch (err) {
        console.warn('Erro ao carregar quizzes existentes:', err)
      } finally {
        if (isMounted) setLoadingQuizzes(false)
      }
    }
    void loadQuizList()
    return () => {
      isMounted = false
    }
  }, [open])

  // Blocos do módulo atual
  const currentBlocks: MagicAuthorBlock[] = moduleBlocksMap[activeModuleId] || []

  // Atualiza blocos do módulo ativo salvando snapshot no histórico
  const updateCurrentBlocks = useCallback(
    (
      newBlocks: MagicAuthorBlock[] | ((prev: MagicAuthorBlock[]) => MagicAuthorBlock[]),
      recordUndo = true,
    ) => {
      setModuleBlocksMap((prevMap) => {
        const prevBlocks = prevMap[activeModuleId] || []
        const resolved = typeof newBlocks === 'function' ? newBlocks(prevBlocks) : newBlocks

        if (recordUndo) {
          setUndoStack((u) => [...u.slice(-20), prevBlocks])
          setRedoStack([]) // Limpa redo quando nova ação é feita
        }

        return {
          ...prevMap,
          [activeModuleId]: resolved,
        }
      })
    },
    [activeModuleId],
  )

  // Desfazer (Undo)
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) {
      toast.info('Nada para desfazer')
      return
    }
    const previous = undoStack[undoStack.length - 1]
    const nextUndoStack = undoStack.slice(0, undoStack.length - 1)

    setRedoStack((r) => [...r, currentBlocks])
    setUndoStack(nextUndoStack)

    setModuleBlocksMap((prev) => ({
      ...prev,
      [activeModuleId]: previous,
    }))
    toast.info('Ação desfeita ↶')
  }, [undoStack, currentBlocks, activeModuleId])

  // Refazer (Redo)
  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) {
      toast.info('Nada para refazer')
      return
    }
    const nextState = redoStack[redoStack.length - 1]
    const nextRedoStack = redoStack.slice(0, redoStack.length - 1)

    setUndoStack((u) => [...u, currentBlocks])
    setRedoStack(nextRedoStack)

    setModuleBlocksMap((prev) => ({
      ...prev,
      [activeModuleId]: nextState,
    }))
    toast.info('Ação refeita ↷')
  }, [redoStack, currentBlocks, activeModuleId])

  // Atalhos de teclado (Ctrl+Z / Ctrl+Shift+Z / Cmd+Z)
  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey

      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        if (e.shiftKey) {
          e.preventDefault()
          handleRedo()
        } else {
          e.preventDefault()
          handleUndo()
        }
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault()
        handleRedo()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, handleUndo, handleRedo])

  // Inserção de um bloco no ponto de inserção selecionado ou ao final
  const insertBlock = (newBlockData: Omit<MagicAuthorBlock, 'id'>) => {
    const newBlock: MagicAuthorBlock = {
      id: generateBlockId(),
      ...newBlockData,
    }

    updateCurrentBlocks((prev) => {
      if (!selectedBlockId) {
        return [...prev, newBlock]
      }
      const selIdx = prev.findIndex((b) => b.id === selectedBlockId)
      if (selIdx === -1) {
        return [...prev, newBlock]
      }
      // Insere logo após o bloco selecionado
      const copy = [...prev]
      copy.splice(selIdx + 1, 0, newBlock)
      return copy
    })

    setSelectedBlockId(newBlock.id)
  }

  // Inserção de bloco em um índice arbitrário exato (para o divisor entre blocos)
  const insertBlockAt = (index: number, newBlockData: Omit<MagicAuthorBlock, 'id'>) => {
    const newBlock: MagicAuthorBlock = {
      id: generateBlockId(),
      ...newBlockData,
    }

    updateCurrentBlocks((prev) => {
      const copy = [...prev]
      const safeIndex = Math.max(0, Math.min(index, copy.length))
      copy.splice(safeIndex, 0, newBlock)
      return copy
    })

    setSelectedBlockId(newBlock.id)
  }

  // Modificar um bloco existente inline
  const handleUpdateBlock = (blockId: string, updatedFields: Partial<MagicAuthorBlock>) => {
    updateCurrentBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, ...updatedFields } : b)),
    )
  }

  // Remover bloco
  const handleDeleteBlock = (blockId: string) => {
    updateCurrentBlocks((prev) => prev.filter((b) => b.id !== blockId))
    if (selectedBlockId === blockId) {
      setSelectedBlockId(null)
    }
    toast.info('Bloco removido')
  }

  // Mover bloco para cima
  const handleMoveBlockUp = (index: number) => {
    if (index <= 0) return
    updateCurrentBlocks((prev) => {
      const copy = [...prev]
      const temp = copy[index - 1]
      copy[index - 1] = copy[index]
      copy[index] = temp
      return copy
    })
  }

  // Mover bloco para baixo
  const handleMoveBlockDown = (index: number) => {
    updateCurrentBlocks((prev) => {
      if (index >= prev.length - 1) return prev
      const copy = [...prev]
      const temp = copy[index + 1]
      copy[index + 1] = copy[index]
      copy[index] = temp
      return copy
    })
  }

  // Alternar status desativado de um bloco (toggle disabled)
  const handleToggleBlockDisabled = (blockId: string) => {
    updateCurrentBlocks((prev) =>
      prev.map((b) => (b.id === blockId ? { ...b, disabled: !b.disabled } : b)),
    )
  }

  // Abrir modal de importação de documento direcionado a um bloco específico ou módulo
  const handleOpenDocumentImport = (blockId?: string) => {
    setImportTargetBlockId(blockId || null)
    setDocumentImportModalOpen(true)
  }

  // Colar conteúdo da área de transferência em um bloco
  const handlePasteIntoBlock = async (blockId: string) => {
    try {
      const text = await navigator.clipboard?.readText?.()
      if (!text || !text.trim()) {
        toast.warning('A área de transferência está vazia ou sem texto legível.')
        return
      }
      const trimmed = text.trim()
      updateCurrentBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== blockId) return b
          if (b.type === 'paragraph' || b.type === 'quote') {
            return { ...b, content: b.content ? `${b.content}\n\n${trimmed}` : trimmed }
          }
          if (b.type === 'heading') {
            const lines = trimmed.split('\n').filter(Boolean)
            return {
              ...b,
              title: lines[0] || trimmed,
              subtitle: lines.slice(1).join(' ') || b.subtitle,
            }
          }
          if (b.type === 'list') {
            const newItems = trimmed
              .split('\n')
              .map((l) => l.replace(/^[•\-*0-9.]+\s*/, '').trim())
              .filter(Boolean)
            return { ...b, listItems: [...(b.listItems || []), ...newItems] }
          }
          if (b.type === 'callout') {
            return {
              ...b,
              calloutText: b.calloutText ? `${b.calloutText}\n${trimmed}` : trimmed,
            }
          }
          if (b.type === 'assignment') {
            return {
              ...b,
              assignmentInstructions: b.assignmentInstructions
                ? `${b.assignmentInstructions}\n${trimmed}`
                : trimmed,
            }
          }
          if (b.type === 'video' || b.type === 'image' || b.type === 'audio') {
            if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
              return { ...b, url: trimmed }
            }
            return { ...b, caption: trimmed }
          }
          return { ...b, content: trimmed }
        }),
      )
      toast.success('Conteúdo colado no bloco com sucesso!')
    } catch (err) {
      console.warn('Erro ao acessar área de transferência:', err)
      toast.info('Utilize Ctrl+V / Cmd+V dentro do campo para colar seu texto.')
    }
  }

  // Concluir importação de documento no bloco ou módulo
  const handleApplyExtractedDocument = (data: ExtractedLessonContent) => {
    if (importTargetBlockId) {
      // Importa para dentro do bloco selecionado
      updateCurrentBlocks((prev) =>
        prev.map((b) => {
          if (b.id !== importTargetBlockId) return b
          const text = data.contentHtml ? data.contentHtml.replace(/<[^>]*>?/gm, '').trim() : ''
          if (b.type === 'heading') {
            return {
              ...b,
              title: data.title || b.title,
              subtitle: data.description || b.subtitle,
            }
          }
          if (b.type === 'paragraph' || b.type === 'quote') {
            return { ...b, content: text || b.content }
          }
          if (b.type === 'list') {
            const items = text
              .split('\n')
              .map((l) => l.replace(/^[•\-*0-9.]+\s*/, '').trim())
              .filter(Boolean)
            return { ...b, listItems: items.length > 0 ? items : b.listItems }
          }
          return { ...b, content: text || b.content }
        }),
      )
      toast.success(`Conteúdo de "${data.sourceFileName || 'documento'}" importado para o bloco!`)
    } else {
      // Importa para o módulo: cria título e parágrafo/blocos
      if (data.title) {
        insertBlock({
          type: 'heading',
          level: 2,
          title: data.title,
          subtitle: data.description || 'Importado de arquivo externo',
        })
      }
      if (data.contentHtml) {
        const text = data.contentHtml.replace(/<[^>]*>?/gm, '').trim()
        if (text) {
          insertBlock({
            type: 'paragraph',
            content: text,
          })
        }
      }
      toast.success(
        `Documento "${data.sourceFileName || 'externo'}" importado com sucesso para o módulo!`,
      )
    }
    setDocumentImportModalOpen(false)
    setImportTargetBlockId(null)
  }

  // Converte blocos do MagicAuthor em HTML consolidado legível
  const buildBlocksHtml = (blocks: MagicAuthorBlock[]): string => {
    return blocks
      .filter((b) => !b.disabled)
      .map((b) => {
        if (b.type === 'heading') return `<h2>${b.title || ''}</h2><p>${b.subtitle || ''}</p>`
        if (b.type === 'paragraph') return `<p>${b.content || ''}</p>`
        if (b.type === 'quote')
          return `<blockquote>${b.content || ''} — ${b.quoteAuthor || ''}</blockquote>`
        if (b.type === 'list') {
          const items = (b.listItems || []).map((i) => `<li>${i}</li>`).join('')
          return b.listType === 'ordered' ? `<ol>${items}</ol>` : `<ul>${items}</ul>`
        }
        if (b.type === 'video' && b.url) return `<p><a href="${b.url}">Vídeo da Aula</a></p>`
        if (b.type === 'image' && b.url) return `<img src="${b.url}" alt="${b.caption || ''}" />`
        if (b.type === 'quiz' && b.quizTitle) return `<p><strong>Quiz:</strong> ${b.quizTitle}</p>`
        if (b.type === 'assignment' && b.assignmentTitle)
          return `<p><strong>Atividade Prática:</strong> ${b.assignmentTitle}</p>`
        if (b.type === 'poll' && b.pollQuestion)
          return `<p><strong>Enquete:</strong> ${b.pollQuestion}</p>`
        return ''
      })
      .filter(Boolean)
      .join('\n')
  }

  // Estima duração em minutos a partir da quantidade e tipos de blocos
  const estimateBlocksDuration = (blocks: MagicAuthorBlock[]): number => {
    if (!blocks || blocks.length === 0) return 15
    let mins = 5
    for (const b of blocks) {
      if (b.type === 'video' || b.type === 'magicvideo') mins += 10
      else if (b.type === 'quiz' || b.type === 'assignment') mins += 8
      else if (b.type === 'paragraph' || b.type === 'heading') mins += 2
      else mins += 1
    }
    return Math.min(Math.max(mins, 10), 60)
  }

  // Ação de Criar / Atualizar Home do Curso consolidada
  const [isCreatingCourseHome, setIsCreatingCourseHome] = useState(false)

  const handleCreateOrUpdateCourseHome = async () => {
    setIsCreatingCourseHome(true)
    try {
      // 1. Salva todos os blocos e aulas primeiro
      await handleSaveAll(false)

      // 2. Busca ou monta a configuração da Home
      const currentHeader = await getCourseHeaderSettings(
        'course_informatica_header',
        currentCourseSlug || 'domine-informatica',
      )

      const realModulesCount = effectiveModules.length
      const realLessonsCount = Math.max(lessons.length, realModulesCount * 2)

      const consolidatedHomePayload: CourseHeaderSettings = {
        ...currentHeader,
        title:
          currentCourseTitle ||
          currentHeader?.title ||
          activeModule?.title ||
          'Informática Essencial',
        subtitle:
          currentHeader?.subtitle ||
          'Formação completa, prática e modular com metodologia do básico ao avançado.',
        badge_text: currentHeader?.badge_text || 'Formação Completa',
        modulesCount: realModulesCount,
        lessonsCount: realLessonsCount,
        hoursCount: currentHeader?.hoursCount || Math.max(40, realModulesCount * 4),
        xpReward: currentHeader?.xpReward || realModulesCount * 50,
        layout_conf: {
          show_hero: true,
          show_stats: true,
          show_interactive_chips: true,
          hero_primary_action: 'iniciar_curso',
          hero_chips: ['podcaste', 'mapa_mente', 'magic_video'],
          modules_numbered_grid: true,
          palette_preset: 'violet_pink',
          border_radius: 'rounded-[24px]',
          ...(currentHeader?.layout_conf || {}),
        },
      }

      await saveCourseHeaderSettings(
        consolidatedHomePayload,
        'course_informatica_header',
        currentCourseSlug || 'domine-informatica',
      )

      onSaveCourseHome?.(consolidatedHomePayload)
      toast.success('Home do Curso criada e consolidada com sucesso no padrão moderno!')

      // Fecha o editor e redireciona para a Sala de Aula no modo moderno
      onClose()
      if (onNavigateToCourseHome) {
        onNavigateToCourseHome()
      }
    } catch (err) {
      console.error('Erro ao criar/atualizar Home do Curso:', err)
      toast.error('Erro ao consolidar Home do Curso. Tente novamente.')
    } finally {
      setIsCreatingCourseHome(false)
    }
  }

  // Salvar no backend (Persistência real em course_customizations + classroom_lessons vinculadas + contadores reais)
  const handleSaveAll = async (closeOnComplete = true) => {
    setIsSaving(true)
    let targetLessonSavedPayload: any = null

    try {
      // 1. Persistir o mapa de blocos dos módulos em course_customizations
      await saveCourseModuleBlocks(moduleBlocksMap, 'domine-informatica')

      // Extrair blocos do módulo ativo ou da targetLesson
      const currentActiveBlocks = moduleBlocksMap[activeModuleId] || []
      const currentActiveHtml = buildBlocksHtml(currentActiveBlocks)

      // Extrair possíveis tarefas de atividades/laboratório e questões de quiz inseridas nos blocos
      const quizBlocks = currentActiveBlocks.filter((b) => b.type === 'quiz')
      const assignmentBlocks = currentActiveBlocks.filter((b) => b.type === 'assignment')

      let extractedQuizConfig: any = null
      if (quizBlocks.length > 0) {
        const questions: any[] = []
        quizBlocks.forEach((qb) => {
          if (Array.isArray(qb.quizQuestions)) {
            qb.quizQuestions.forEach((q) => questions.push(q))
          }
        })
        if (questions.length > 0) {
          extractedQuizConfig = {
            enabled: true,
            passing_score_percent: 80,
            questions,
          }
        }
      }

      let extractedLabConfig: any = null
      if (assignmentBlocks.length > 0) {
        const tasks = assignmentBlocks.map((ab, idx) => ({
          id: `task_ma_${idx + 1}`,
          title: ab.assignmentTitle || `Tarefa ${idx + 1}`,
          instruction: ab.assignmentInstructions || (ab as any).assignmentDescription || '',
          expected_result: 'Conclusão validada pelo MagicAuthor',
          points: Math.round(100 / assignmentBlocks.length),
        }))

        extractedLabConfig = {
          enabled: true,
          title: assignmentBlocks[0].assignmentTitle || 'Laboratório Prático MagicAuthor',
          description:
            assignmentBlocks[0].assignmentInstructions ||
            (assignmentBlocks[0] as any).assignmentDescription ||
            '',
          instructions: 'Execute os passos práticos descritos no laboratório do MagicAuthor.',
          estimated_minutes: 25,
          tasks,
        }
      }

      // Se foi aberto com targetLesson específico, salva diretamente na aula alvo primeiro
      if (targetLesson && targetLesson.id) {
        try {
          const updateData: any = {
            content: currentActiveHtml || targetLesson.content || '',
          }
          if (extractedLabConfig) {
            updateData.lab_config = extractedLabConfig
          }
          if (extractedQuizConfig) {
            updateData.quiz_config = extractedQuizConfig
          }

          // Se a aula não tiver tags ou para registrar a procedência MagicAuthor
          const existingTags = Array.isArray(targetLesson.tags) ? [...targetLesson.tags] : []
          if (!existingTags.includes('MagicAuthor')) {
            existingTags.push('MagicAuthor')
            updateData.tags = existingTags
          }

          await updateClassroomLessonFull(targetLesson.id, updateData)

          targetLessonSavedPayload = {
            lessonId: targetLesson.id,
            contentHtml: updateData.content,
            labConfig: extractedLabConfig || targetLesson.lab_config,
            quizConfig: extractedQuizConfig || targetLesson.quiz_config,
            title: targetLesson.title,
            description: targetLesson.description,
          }
        } catch (targetSaveErr) {
          console.warn('Aviso ao sincronizar aula alvo no MagicAuthor:', targetSaveErr)
        }
      }

      // 2. PARA CADA módulo com blocos: garantir aula em classroom_lessons vinculada por module_id
      const defaultCourseId =
        (effectiveModules[0] as any)?.course ||
        (effectiveModules[0] as any)?.course_id ||
        'rquat03qlyrt9pz'

      for (const mod of effectiveModules) {
        const modKey = mod.id || `mod-${mod.order}`
        const modBlocks = moduleBlocksMap[modKey] || []
        if (modBlocks.length === 0) continue

        const consolidatedHtml = buildBlocksHtml(modBlocks)
        const estimatedDur = estimateBlocksDuration(modBlocks)

        // Derivar título da aula do primeiro bloco de heading ou do próprio módulo
        const firstHeading = modBlocks.find((b) => b.type === 'heading' && b.title?.trim())
        const derivedTitle =
          firstHeading?.title?.trim() ||
          mod.title?.replace(/^M\d+:\s*/, '').trim() ||
          `Aula Prática - ${mod.title}`

        const derivedDesc =
          firstHeading?.subtitle?.trim() ||
          mod.description?.trim() ||
          'Conteúdo didático estruturado no MagicAuthor.'

        // Localizar se já existe aula vinculada a este módulo
        const existingLesson =
          (targetLesson && (targetLesson as any).module_id === mod.id ? targetLesson : null) ||
          lessons.find(
            (l) =>
              (l as any).module_id === mod.id ||
              ((mod as any).order &&
                l.track === 'Informática' &&
                ((mod.order <= 10 &&
                  (l.order === (mod.order - 1) * 2 + 1 || l.order === (mod.order - 1) * 2 + 2)) ||
                  (mod.order === 11 && l.order >= 21 && l.order <= 24))),
          )

        if (existingLesson) {
          // Atualiza conteúdo consolidado, module_id garantido e duração
          try {
            const currentTags = Array.isArray(existingLesson.tags) ? [...existingLesson.tags] : []
            if (!currentTags.includes('MagicAuthor')) {
              currentTags.push('MagicAuthor')
            }
            await updateClassroomLessonFull(existingLesson.id, {
              content: consolidatedHtml || existingLesson.content || '',
              module_id: mod.id,
              duration_minutes: existingLesson.duration_minutes || estimatedDur,
              tags: currentTags,
            })
          } catch (upErr) {
            console.warn(`Aviso ao atualizar aula existente ${existingLesson.id}:`, upErr)
          }
        } else {
          // Criar nova aula correspondente em classroom_lessons vinculada ao módulo
          try {
            const newCreated = await createClassroomLessonForModule({
              title: derivedTitle,
              description: derivedDesc,
              duration_minutes: estimatedDur,
              track: 'Informática',
              course_id: (mod as any).course || defaultCourseId,
              module_id: mod.id,
              content: consolidatedHtml,
            })
            if (newCreated && newCreated.id) {
              await updateClassroomLessonFull(newCreated.id, { tags: ['MagicAuthor'] }).catch(
                () => {},
              )
            }
          } catch (crErr) {
            console.warn(`Aviso ao criar aula para o módulo ${mod.id}:`, crErr)
          }
        }
      }

      // 3. Atualizar modulesCount e lessonsCount do header (course_settings) com as contagens REAIS pós-salvamento
      try {
        const currentHeader = await getCourseHeaderSettings(
          'course_informatica_header',
          'domine-informatica',
        )
        const realModulesCount = effectiveModules.length
        // Contagem real estimada: aulas existentes + novos módulos que ganharam aulas
        const realLessonsCount = Math.max(lessons.length, realModulesCount * 2)

        await saveCourseHeaderSettings(
          {
            ...currentHeader,
            modulesCount: realModulesCount,
            lessonsCount: realLessonsCount,
          },
          'course_informatica_header',
          'domine-informatica',
        )
      } catch (headerErr) {
        console.warn('Aviso ao sincronizar contadores reais no cabeçalho:', headerErr)
      }

      // 4. Marca o curso como "Publicado" ao concluir a personalização/finalizar edição
      try {
        const primaryCourseId =
          (activeModule as any).course || (activeModule as any).course_id || defaultCourseId
        if (primaryCourseId) {
          await setCoursePublishedStatus(primaryCourseId, true)
        }
      } catch (pubErr) {
        console.warn('Aviso ao marcar curso publicado no MagicAuthor:', pubErr)
      }

      toast.success('Curso publicado e alterações salvas com sucesso! 🎉', {
        description: 'O curso agora está visível para os alunos com o botão Iniciar Curso.',
      })
      onSave?.(targetLessonSavedPayload)
      if (closeOnComplete) {
        onClose()
      }
    } catch (err) {
      console.error('Erro ao salvar blocos do MagicAuthor:', err)
      toast.error('Erro ao salvar alterações no servidor. Tente novamente.')
    } finally {
      setIsSaving(false)
    }
  }

  const hasNextModule = activeModuleIndex < effectiveModules.length - 1
  const hasPrevModule = activeModuleIndex > 0

  const handleNextModule = async () => {
    // Salva silenciosamente o módulo antes de avançar
    await handleSaveAll(false)
    if (hasNextModule) {
      setActiveModuleIndex((prev) => prev + 1)
      toast.info(`Navegando para o Módulo ${activeModuleIndex + 2}`)
    } else {
      toast.success('Você concluiu a edição de todos os módulos!')
      onClose()
    }
  }

  const handlePrevModule = async () => {
    await handleSaveAll(false)
    if (hasPrevModule) {
      setActiveModuleIndex((prev) => prev - 1)
    }
  }

  const handleCopyBlocks = () => {
    setCopied(true)
    const blocksText = currentBlocks
      .map((b, idx) => {
        if (b.type === 'heading') return `# ${b.title || ''}\n${b.subtitle || ''}`
        if (b.type === 'paragraph') return b.content || ''
        if (b.type === 'quote') return `> "${b.content || ''}" — ${b.quoteAuthor || ''}`
        if (b.type === 'list') {
          return (b.listItems || [])
            .map((li, i) => (b.listType === 'ordered' ? `${i + 1}. ${li}` : `• ${li}`))
            .join('\n')
        }
        if (b.type === 'divider') return '---'
        if (b.type === 'divider-title') return `--- ${b.dividerTitle || ''} ---`
        if (b.type === 'video') return `[Vídeo: ${b.url || ''}]`
        if (b.type === 'image') return `[Imagem: ${b.url || ''}]`
        if (b.type === 'audio') return `[Áudio: ${b.url || ''}]`
        return ''
      })
      .filter(Boolean)
      .join('\n\n')

    const payload = `${activeModule.title}\n\n${blocksText}`
    navigator.clipboard?.writeText?.(payload)
    toast.success('Copiado!', {
      description: 'Texto do módulo copiado para a área de transferência.',
    })
    setTimeout(() => setCopied(false), 2000)
  }

  // GERAÇÃO COM IA (Motor turbo_ai_generator / generateAILessonContent com parâmetros da Edição Avançada)
  const handleGenerateWithAI = async (mode: 'text' | 'topics', customPrompt?: string) => {
    if (aiGeneratingMode) return // Bloqueia cliques rápidos duplicados
    const promptText = (customPrompt || aiPrompt).trim()
    if (!promptText) {
      toast.warning('Digite uma instrução para a IA gerar o conteúdo.')
      return
    }

    setAiGeneratingMode(mode)
    setAiError(null)

    try {
      // Parâmetros avançados configurados pelo admin_master
      const toneMap: Record<string, string> = {
        didatico: 'Didático & Prático (com analogias e exemplos da rotina)',
        direto: 'Direto ao ponto, objetivo e sem rodeios',
        inspirador: 'Inspirador e motivador para aceleração profissional',
        tecnico: 'Técnico e preciso com terminologia profissional correta',
        descontraido: 'Descontraído, acessível e conversacional',
      }
      const lengthMap: Record<string, string> = {
        curto: 'curto (1 a 2 parágrafos objetivos)',
        medio: 'médio (3 a 4 seções com checklist prático)',
        detalhado: 'detalhado e aprofundado (guia completo passo a passo)',
      }

      const advPromptContext = [
        advancedConfig.aiSystemInstructions
          ? `Diretriz Oficial: ${advancedConfig.aiSystemInstructions}`
          : '',
        `Tom: ${toneMap[advancedConfig.aiTone] || advancedConfig.aiTone}`,
        `Público-Alvo: ${advancedConfig.aiAudienceLevel}`,
        `Idioma: ${advancedConfig.aiLanguage || 'pt-BR'}`,
        `Extensão desejada: ${lengthMap[advancedConfig.aiContentLength] || advancedConfig.aiContentLength}`,
        `Instrução de criação: ${promptText}`,
        `Formato: ${mode === 'topics' ? 'Tópicos didáticos com títulos e passos práticos' : 'Texto didático corrido e explicativo'}`,
      ]
        .filter(Boolean)
        .join('. ')

      const result = await generateTurboLessonContent({
        lesson_title: `${activeModule.title} - ${promptText}`,
        content_type: mode === 'topics' ? 'roteiro' : 'resumo',
        additional_context: advPromptContext,
      })

      const rawContent = result.content || ''

      // Inserir os blocos gerados no ponto de inserção
      if (mode === 'topics') {
        // Divide o texto por tópicos se houver separação por linhas numeradas ou títulos (# / número)
        const parts = rawContent
          .split(/\n(?=(?:[0-9]+\.|#{1,3}\s))/g)
          .map((p) => p.trim())
          .filter(Boolean)

        if (parts.length > 1) {
          parts.forEach((part, pIdx) => {
            const lines = part.split('\n').filter(Boolean)
            const topicTitle = (lines[0] || `Tópico ${pIdx + 1}`).replace(/^[#0-9.\-:\s]+/, '')
            const topicBody = lines.slice(1).join('\n') || part

            insertBlock({
              type: 'heading',
              level: 2,
              title: topicTitle || `Tópico ${pIdx + 1}`,
              subtitle: `Orientações práticas de ${activeModule.title}`,
            })
            insertBlock({
              type: 'paragraph',
              content: topicBody,
            })
          })
        } else {
          // Fallback estruturado
          insertBlock({
            type: 'heading',
            level: 2,
            title: `Tópico: ${promptText}`,
            subtitle: `Diretrizes essenciais do módulo ${activeModule.title}`,
          })
          insertBlock({
            type: 'paragraph',
            content: rawContent || 'Explicação prática gerada pelo motor Turbo IA.',
          })
        }
        toast.success('Tópicos gerados com IA inseridos com sucesso!')
      } else {
        // Texto explicativo corrido
        insertBlock({
          type: 'heading',
          level: 2,
          title: promptText,
          subtitle: 'Conteúdo didático gerado com inteligência artificial',
        })
        insertBlock({
          type: 'paragraph',
          content: rawContent || 'Explicação didática detalhada gerada pela IA.',
        })
        toast.success('Texto gerado por IA inserido!')
      }

      setAiPrompt('')
      setAiPopoverOpen(false)
    } catch (err: any) {
      console.error('Falha na geração de conteúdo por IA:', err)
      const msg = err?.message || 'Falha na comunicação com o motor de IA. Verifique sua conexão.'
      setAiError(msg)
      toast.error('Erro ao gerar conteúdo por IA.')
    } finally {
      setAiGeneratingMode(null)
    }
  }

  // Adicionar Módulo a partir de Modelo ou em Branco
  const handleCreateModuleFromTemplate = async (template?: ModuleTemplateRecord) => {
    try {
      const nextOrder = effectiveModules.length + 1
      const defaultTitle = template?.name || `Novo Módulo ${nextOrder}`
      const defaultDesc =
        template?.description ||
        'Defina o objetivo pedagógico e adicione blocos didáticos nesta aula.'

      const courseId =
        (activeModule as any).course || (activeModule as any).course_id || 'rquat03qlyrt9pz'
      let newModRecord: CourseModuleRecord | null = null

      try {
        newModRecord = await createCourseModule({
          course: courseId,
          title: defaultTitle,
          description: defaultDesc,
          order: nextOrder,
          icon: template?.icon || '✨',
          badge_label: template?.badge_label || `Módulo ${nextOrder}`,
          tecnica_text: template?.tecnica_text || '',
          mercado_text: template?.mercado_text || '',
          portfolio_text: template?.portfolio_text || '',
        })
      } catch (backendErr) {
        console.warn('Fallback local ao criar módulo no backend:', backendErr)
        newModRecord = {
          id: `mod-local-${Date.now()}`,
          course: courseId,
          title: defaultTitle,
          slug: `modulo-${Date.now()}`,
          description: defaultDesc,
          icon: template?.icon || '✨',
          badge_label: template?.badge_label || `Módulo ${nextOrder}`,
          tecnica_text: template?.tecnica_text || '',
          mercado_text: template?.mercado_text || '',
          portfolio_text: template?.portfolio_text || '',
          order: nextOrder,
          created: new Date().toISOString(),
          updated: new Date().toISOString(),
        } as CourseModuleRecord
      }

      if (newModRecord) {
        const modKey = newModRecord.id || `mod-${nextOrder}`
        setLocalModules((prev) => [...prev, newModRecord!])

        // Injeta os blocos do template ou blocos padrão
        const injectedBlocks: MagicAuthorBlock[] =
          template && Array.isArray(template.blocks) && template.blocks.length > 0
            ? template.blocks.map((b) => ({
                ...b,
                id: generateBlockId(),
              }))
            : [
                {
                  id: generateBlockId(),
                  type: 'heading',
                  level: 1,
                  title: newModRecord.title,
                  subtitle: newModRecord.description,
                },
                {
                  id: generateBlockId(),
                  type: 'paragraph',
                  content:
                    'Escreva aqui o conteúdo inicial desta nova aula ou utilize os menus da barra inferior.',
                },
              ]

        setModuleBlocksMap((prev) => ({
          ...prev,
          [modKey]: injectedBlocks,
        }))

        // Seleciona o novo módulo ativo
        setActiveModuleIndex(effectiveModules.length)
        setAddModuleMenuOpen(false)
        setModuleTemplateGalleryOpen(false)
        toast.success(
          template
            ? `Módulo "${defaultTitle}" criado a partir do modelo com ${injectedBlocks.length} blocos!`
            : `Módulo "${defaultTitle}" criado com sucesso!`,
        )
      }
    } catch (err: any) {
      console.error('Erro ao adicionar módulo:', err)
      toast.error('Erro ao adicionar novo módulo.')
    }
  }

  // Fluxo em branco legado mantido
  const handleAddNewModule = () => handleCreateModuleFromTemplate()

  // Vincular Quiz existente ao módulo
  const handleLinkExistingQuiz = async (quiz: QuizRecord) => {
    try {
      const qQuestions = await listQuizQuestions(quiz.id)
      const mappedQuestions = qQuestions.map((q) => ({
        id: q.id,
        statement: q.statement,
        options: q.options || [],
        correct_option: q.correct_option,
        explanation: q.explanation || '',
      }))

      insertBlock({
        type: 'quiz',
        quizId: quiz.id,
        quizTitle: quiz.title,
        quizXpReward: quiz.xp_reward || 25,
        quizQuestions:
          mappedQuestions.length > 0
            ? mappedQuestions
            : [
                {
                  id: `q_${Date.now()}_1`,
                  statement: 'Qual o principal benefício abordado nesta aula?',
                  options: [
                    { id: 'a', text: 'Maior agilidade e precisão nos resultados' },
                    { id: 'b', text: 'Complexidade desnecessária' },
                    { id: 'c', text: 'Apenas teoria sem aplicação' },
                    { id: 'd', text: 'Nenhuma das alternativas' },
                  ],
                  correct_option: 'a',
                  explanation: 'A alternativa correta sintetiza a proposta de valor do método.',
                },
              ],
      })
      setEvaluationsPopoverOpen(false)
      toast.success(`Quiz "${quiz.title}" vinculado com sucesso!`)
    } catch (err) {
      console.error('Erro ao vincular quiz:', err)
      toast.error('Não foi possível carregar as questões do quiz.')
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/40 backdrop-blur-md text-foreground animate-in fade-in duration-200 overflow-hidden dark:bg-slate-950/80">
      {/* 1. BARRA SUPERIOR FIXA / STICKY: MagicAuthor + Botão Finalizar Edição */}
      <header className="h-16 border-b border-violet-100 bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 z-30 dark:border-violet-900/40 dark:bg-slate-950/90">
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center h-10 w-10 rounded-xl text-white shadow-lg"
            style={{
              backgroundColor: advancedConfig.accentColor || '#6B03ED',
            }}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-800 dark:text-white flex items-center gap-1.5">
                <span>{advancedConfig.headerTitle || 'MagicAuthor'}</span>
                <span
                  className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border"
                  style={{
                    borderColor: `${advancedConfig.accentColor || '#6B03ED'}40`,
                    color: advancedConfig.accentColor || '#6B03ED',
                    backgroundColor: `${advancedConfig.accentColor || '#6B03ED'}15`,
                  }}
                >
                  {targetLesson
                    ? `Aula: ${targetLesson.title}`
                    : advancedConfig.badgeLabel || 'Estúdio Visual'}
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-muted-foreground hidden sm:block">
              {advancedConfig.headerSubtitle ||
                'Editor imersivo de cursos e trilhas de aprendizagem'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Botão Edição Avançada (visível SOMENTE para admin_master) */}
          {perms.isAdminMaster && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEdicaoAvancadaModalOpen(true)}
              className="text-xs font-bold border-violet-400 bg-violet-100/70 text-violet-900 hover:bg-violet-200/90 rounded-xl shadow-xs gap-1.5 transition-all dark:bg-violet-950/70 dark:border-violet-600 dark:text-violet-200"
              title="Abrir configurações avançadas do motor de IA, parâmetros e ferramentas do MagicAuthor"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-violet-700 dark:text-violet-300" />
              <span>Edição Avançada</span>
            </Button>
          )}
          {/* Botão Configurar Curso (restrito a admin_master/professor) */}{' '}
          {canCreateNewCourse && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCourseSettingsModalOpen(true)}
              className="text-xs font-bold bg-gradient-to-r from-violet-50 to-pink-50 border-violet-300 text-violet-800 hover:bg-violet-100 hover:text-violet-900 rounded-xl shadow-xs gap-1.5 transition-all dark:bg-violet-950/40 dark:border-violet-700 dark:text-violet-200"
              title="Abrir configurações de identidade visual, blocos e navegação do curso"
            >
              <Wand2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span>Configurar Curso</span>
            </Button>
          )}
          {/* Botão Novo Curso (restrito a admin_master/professor) */}
          {canCreateNewCourse && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNewCourseModalOpen(true)}
              className="text-xs font-bold bg-gradient-to-r from-pink-50 via-rose-50 to-violet-50 border-pink-300 text-pink-700 hover:bg-pink-100 hover:text-pink-800 rounded-xl shadow-xs gap-1.5 transition-all dark:bg-pink-950/40 dark:border-pink-800 dark:text-pink-300"
              title="Criar um novo curso no MagicAuthor com identidade visual por trilha"
            >
              <Plus className="h-3.5 w-3.5 text-pink-600 dark:text-pink-400 stroke-[2.5]" />
              <span>Novo Curso</span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
            className="text-xs font-bold bg-violet-50 border-violet-200 text-violet-700 hover:bg-violet-100 hover:text-violet-800 rounded-xl shadow-xs gap-1.5 transition-all dark:bg-violet-950/60 dark:border-violet-700/70 dark:text-violet-200 dark:hover:bg-violet-900 dark:hover:text-white"
            title="Visualizar aula fiel como o aluno verá com barra flutuante de navegação"
          >
            <span>👁️</span>
            <span>Ver como Aluno</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-violet-50 rounded-xl dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800"
          >
            Cancelar
          </Button>
          {/* Botão Compartilhar Curso */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShareCourseModalOpen(true)}
            className="text-xs font-bold bg-white/90 border-violet-200 text-violet-800 hover:bg-violet-50 rounded-xl shadow-xs gap-1.5 transition-all dark:bg-slate-900 dark:border-violet-700 dark:text-violet-200"
            title="Abrir opções avançadas de compartilhamento do curso"
          >
            <Share2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span className="hidden sm:inline">Compartilhar</span>
          </Button>
          {/* Opção Criar / Atualizar Home do Curso */}
          {advancedConfig.visibleTools?.turboCourseHome !== false && (
            <Button
              type="button"
              size="sm"
              disabled={isSaving || isCreatingCourseHome}
              onClick={handleCreateOrUpdateCourseHome}
              className="bg-gradient-to-r from-fuchsia-600 via-pink-600 to-rose-500 hover:opacity-95 text-white font-black text-xs px-3.5 rounded-xl shadow-md shadow-pink-500/25 gap-1.5 transition-all"
              title="Consolidar a Home moderna do curso com hero interativo, chips e grade de módulos"
            >
              {isCreatingCourseHome ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Criando Home...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-pink-200" />
                  <span className="hidden sm:inline">Criar Home do Curso</span>
                  <span className="sm:hidden">Home</span>
                </>
              )}
            </Button>
          )}
          <Button
            size="sm"
            disabled={isSaving || isCreatingCourseHome}
            onClick={() => handleSaveAll(true)}
            className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs px-4 rounded-xl shadow-lg shadow-violet-600/30"
          >
            <Check className="h-3.5 w-3.5 mr-1.5" />
            {isSaving ? 'Salvando...' : 'Finalizar Edição'}
          </Button>
        </div>
      </header>

      {/* ÁREA PRINCIPAL: Sidebar Esquerda de Módulos + Área Central com Hero Lilás e Conteúdo */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* MENU LATERAL DE MÓDULOS À ESQUERDA (com navegação funcional e botão "+ Adicionar Módulo") */}
        <aside className="w-64 sm:w-72 border-r border-violet-100 bg-white/90 backdrop-blur-sm flex flex-col shrink-0 overflow-y-auto hidden md:flex dark:border-violet-900/30 dark:bg-slate-900/80">
          <div className="p-4 border-b border-violet-100 dark:border-violet-900/30 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
              Módulos do Curso ({effectiveModules.length || 1})
            </span>
          </div>
          <div className="p-3 space-y-1.5 flex-1">
            {effectiveModules.map((m, idx) => {
              const isActive = idx === activeModuleIndex
              const modKey = m.id || `mod-${m.order || idx + 1}`
              const count = (moduleBlocksMap[modKey] || []).length

              return (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveModuleIndex(idx)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 select-none',
                    isActive
                      ? 'bg-violet-100/90 border border-violet-300 text-violet-900 shadow-xs dark:bg-gradient-to-r dark:from-violet-600/30 dark:to-pink-500/20 dark:border-violet-500/50 dark:text-white dark:shadow-sm dark:ring-1 dark:ring-violet-500/50'
                      : 'hover:bg-violet-50/70 text-slate-700 border border-transparent dark:hover:bg-slate-800/60 dark:text-slate-300',
                  )}
                >
                  <span className="text-lg shrink-0 mt-0.5">{m.icon || '📚'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase">
                        Módulo {idx + 1}
                      </span>
                      <span className="text-[9px] font-medium text-slate-500 bg-violet-50 border border-violet-100 px-1.5 py-0.2 rounded dark:text-slate-400 dark:bg-slate-800/80 dark:border-transparent">
                        {count} {count === 1 ? 'bloco' : 'blocos'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate leading-tight text-slate-800 dark:text-white/90 mt-0.5">
                      {m.title}
                    </p>
                  </div>
                </button>
              )
            })}

            {/* Botão "+ Adicionar Módulo" com menu de escolha: A partir de Modelo vs Criar do Zero */}
            <Popover open={addModuleMenuOpen} onOpenChange={setAddModuleMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="w-full mt-2 p-3 rounded-xl border border-dashed border-violet-300 hover:border-violet-500 hover:bg-violet-50 text-violet-700 dark:border-violet-500/50 dark:hover:border-violet-400 dark:hover:bg-violet-950/40 dark:text-violet-300 dark:hover:text-white transition-all flex items-center justify-center gap-2 text-xs font-bold shadow-xs group"
                >
                  <Plus className="h-4 w-4 text-violet-500 dark:text-violet-400 group-hover:scale-110 transition-transform" />
                  <span>+ Adicionar Módulo</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                side="bottom"
                align="center"
                className="w-64 p-2 rounded-2xl bg-white dark:bg-slate-900 border border-violet-200 dark:border-violet-800 shadow-xl space-y-1 z-50"
              >
                <button
                  type="button"
                  onClick={() => {
                    setAddModuleMenuOpen(false)
                    setModuleTemplateGalleryOpen(true)
                  }}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/50 flex items-center gap-2.5 text-xs font-bold text-violet-900 dark:text-violet-200 transition"
                >
                  <span className="p-1.5 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-2xs">
                    <Sparkles className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">A partir de um Modelo</p>
                    <p className="text-[10px] text-muted-foreground font-normal">
                      Grade estruturada com blocos prontos
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAddModuleMenuOpen(false)
                    void handleCreateModuleFromTemplate()
                  }}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/50 flex items-center gap-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 transition"
                >
                  <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate">Criar do Zero</p>
                    <p className="text-[10px] text-muted-foreground font-normal">
                      Módulo em branco com introdução básica
                    </p>
                  </div>
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </aside>

        {/* ÁREA CENTRAL ROLÁVEL COM HERO LILÁS ONDULADO E BLOCOS */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-50 dark:bg-slate-950 pb-28 relative">
          {/*
            ITEM 1: TÍTULO VISÍVEL COM COMPENSAÇÃO DE ALTURA (PADDING-TOP) E TRUNCAMENTO ELEGANTE
          */}
          <div className="relative overflow-hidden bg-gradient-to-br from-purple-700 via-violet-800 to-fuchsia-700 px-6 sm:px-10 pt-10 sm:pt-14 md:pt-16 pb-12 sm:pb-16 text-white shadow-xl shrink-0">
            {/* Ondulações decorativas suaves de fundo */}
            <div className="pointer-events-none absolute inset-0 opacity-15 overflow-hidden">
              <svg
                className="absolute w-full h-full"
                viewBox="0 0 1440 320"
                preserveAspectRatio="none"
              >
                <path
                  fill="#ffffff"
                  fillOpacity="1"
                  d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,165.3C960,149,1056,171,1152,181.3C1248,192,1344,192,1392,192L1440,192L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                />
              </svg>
            </div>

            <div className="relative z-10 max-w-4xl mx-auto space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white shadow-xs">
                  Módulo {activeModuleIndex + 1} de {effectiveModules.length || 1}
                </span>
                <span className="text-xs font-bold text-purple-200">
                  {effectiveModules.length > 0
                    ? `${effectiveModules.length} Módulos Totais`
                    : 'Editor de Módulo'}
                </span>
                {activeModule.icon && (
                  <span className="text-sm px-2 py-0.5 rounded-full bg-purple-900/40 border border-purple-400/30">
                    {activeModule.icon}
                  </span>
                )}
              </div>

              {/* Título sempre visível com truncamento elegante */}
              <h2
                className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white drop-shadow-md break-words line-clamp-2 leading-tight"
                title={activeModule.title}
              >
                {activeModule.title}
              </h2>

              <p className="text-xs sm:text-sm text-purple-100/90 max-w-2xl font-medium leading-relaxed line-clamp-2">
                {activeModule.description ||
                  'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior.'}
              </p>
            </div>
          </div>

          {/* ÁREA DE CONTEÚDO DOS BLOCOS REAIS EDITÁVEIS */}
          <div className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6 flex-1">
            <div className="bg-white rounded-2xl border border-violet-100 p-5 space-y-4 shadow-sm dark:bg-slate-900/60 dark:border-violet-900/40">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <span>📝</span>
                  <span>Blocos do Módulo ({currentBlocks.length})</span>
                </h3>
                <span className="text-xs text-muted-foreground dark:text-slate-400">
                  {selectedBlockId
                    ? 'Novo bloco entrará abaixo do selecionado'
                    : 'Novo bloco entrará ao final do conteúdo'}
                </span>
              </div>

              {/* LISTA DE BLOCOS RENDERIZADOS OU SKELETON DO CARREGADOR */}
              {isLoadingBlocks ? (
                <div className="py-4 space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-700 dark:text-violet-300">
                    <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
                    <span>Carregando blocos didáticos do MagicAuthor...</span>
                  </div>
                  <LabSkeleton variant="cards" count={3} />
                </div>
              ) : currentBlocks.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-violet-200 dark:border-violet-900/40 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Nenhum bloco neste módulo ainda.
                  </p>
                  <p className="text-xs text-muted-foreground dark:text-slate-400 max-w-md mx-auto">
                    Utilize os botões &quot;Texto&quot;, &quot;Divisores&quot;, &quot;Mídias&quot;
                    na barra inferior ou importe um documento existente.
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDocumentImport()}
                      className="text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                    >
                      <span>📥 Importar Arquivo</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setModuleTemplateGalleryOpen(true)}
                      className="text-xs font-bold rounded-xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1 text-violet-500" />
                      <span>Carregar Modelo</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  {/* Divisor antes do primeiro bloco */}
                  <InsertBetweenBlockDivider
                    index={0}
                    onInsertBlock={(tpl) => insertBlockAt(0, tpl)}
                    enabledBlocks={courseBlocksConfig}
                  />

                  {currentBlocks.map((blk, idx) => {
                    const blkType = (blk.type || 'paragraph') as keyof CourseEnabledBlocksConfig
                    const blkDisabled = !isBlockTypeEnabled(blkType)

                    return (
                      <React.Fragment key={blk.id}>
                        <MagicAuthorBlockItem
                          block={blk}
                          index={idx}
                          total={currentBlocks.length}
                          isSelected={selectedBlockId === blk.id}
                          onSelect={() => setSelectedBlockId(blk.id)}
                          onChange={(updated) => handleUpdateBlock(blk.id, updated)}
                          onMoveUp={() => handleMoveBlockUp(idx)}
                          onMoveDown={() => handleMoveBlockDown(idx)}
                          onDelete={() => handleDeleteBlock(blk.id)}
                          moduleTitle={activeModule.title}
                          isDisabled={blkDisabled}
                          onToggleDisabled={() => handleToggleBlockDisabled(blk.id)}
                          onImportContent={() => handleOpenDocumentImport(blk.id)}
                          onPasteContent={() => void handlePasteIntoBlock(blk.id)}
                        />

                        {/* Divisor entre blocos e após o último */}
                        <InsertBetweenBlockDivider
                          index={idx + 1}
                          onInsertBlock={(tpl) => insertBlockAt(idx + 1, tpl)}
                          enabledBlocks={courseBlocksConfig}
                        />
                      </React.Fragment>
                    )
                  })}
                </div>
              )}
            </div>

            {/* ITEM 2: NAVEGAÇÃO EM PÍLULA ÚNICA NO RODAPÉ DIREITO COM STATUS DO MÓDULO À ESQUERDA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 pb-2 border-t border-violet-900/30">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                <span className="inline-block h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                <span>
                  Módulo atual:{' '}
                  <strong className="text-violet-300 font-bold">{activeModuleIndex + 1}</strong> de{' '}
                  {effectiveModules.length || 1}
                  {activeModule.title ? ` · ${activeModule.title}` : ''}
                </span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                {hasPrevModule && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePrevModule}
                    disabled={isSaving}
                    className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/90 hover:bg-slate-800 hover:text-white text-slate-300 text-xs font-bold gap-1.5 transition-all shadow-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Módulo Anterior</span>
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  disabled={isSaving}
                  onClick={handleNextModule}
                  className={cn(
                    'h-8 px-4 rounded-xl text-xs font-black shadow-md gap-1.5 transition-all',
                    hasNextModule
                      ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white shadow-violet-600/20'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20',
                  )}
                >
                  <span>{hasNextModule ? 'Próximo Módulo' : 'Concluir Edição'}</span>
                  {hasNextModule ? (
                    <ChevronRight className="h-3.5 w-3.5" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ITEM 3: BARRA INFERIOR COM POPOVERS ATIVOS E HISTÓRICO UNDO/REDO */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] px-2 pointer-events-auto w-max max-w-[95vw] overflow-x-auto no-scrollbar mx-auto inset-x-0 sm:left-1/2 sm:-translate-x-1/2">
        <div className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 border border-violet-800/60 shadow-2xl backdrop-blur-xl text-white overflow-x-auto no-scrollbar">
          {/* Botões Desfazer e Refazer */}
          <Button
            variant="ghost"
            size="icon"
            disabled={undoStack.length === 0}
            onClick={handleUndo}
            title="Desfazer (Ctrl+Z)"
            className="h-8 w-8 rounded-xl hover:bg-violet-800/40 text-slate-300 hover:text-white disabled:opacity-30 shrink-0"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={redoStack.length === 0}
            onClick={handleRedo}
            title="Refazer (Ctrl+Shift+Z)"
            className="h-8 w-8 rounded-xl hover:bg-violet-800/40 text-slate-300 hover:text-white disabled:opacity-30 shrink-0"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </Button>

          <div className="h-4 w-px bg-violet-800/60 mx-0.5 shrink-0" />

          {/* Popover AI/IA: Geração com IA real e bloqueio anti-duplicidade */}
          {advancedConfig.visibleTools?.ai !== false && (
            <Popover open={aiPopoverOpen} onOpenChange={setAiPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className={cn(
                    'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                    aiPopoverOpen
                      ? 'bg-violet-800/60 text-white shadow-xs'
                      : 'hover:bg-violet-800/40 text-violet-300',
                  )}
                >
                  <Wand2 className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  <span>AI/IA</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent
                side="top"
                sideOffset={14}
                align="center"
                collisionPadding={16}
                className="w-80 sm:w-96 p-4 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-700 text-white shadow-2xl z-50 space-y-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-violet-900/40">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-violet-600/20 text-violet-300">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-xs font-black text-white">Assistente de Conteúdo IA</p>
                      <p className="text-[10px] text-violet-300">
                        Tom {advancedConfig.aiTone} · Nível {advancedConfig.aiAudienceLevel} ·
                        Extensão {advancedConfig.aiContentLength}
                      </p>
                    </div>
                  </div>
                  {perms.isAdminMaster && (
                    <button
                      type="button"
                      onClick={() => {
                        setAiPopoverOpen(false)
                        setEdicaoAvancadaModalOpen(true)
                      }}
                      className="text-[10px] text-violet-300 hover:text-white underline font-bold"
                    >
                      Editar IA
                    </button>
                  )}
                </div>

                {/* Atalhos Rápidos (Presets configurados pelo Admin Master) */}
                {Array.isArray(advancedConfig.aiPresets) && advancedConfig.aiPresets.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold text-violet-300 uppercase tracking-wide block">
                      Modelos Rápidos (1 clique):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {advancedConfig.aiPresets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          disabled={aiGeneratingMode !== null}
                          onClick={() => {
                            setAiPrompt(preset.prompt)
                            void handleGenerateWithAI(preset.type, preset.prompt)
                          }}
                          className="px-2 py-1 rounded-lg bg-violet-950/80 hover:bg-violet-850 border border-violet-800 text-[10px] font-bold text-violet-200 hover:text-white transition-all flex items-center gap-1 shadow-2xs"
                        >
                          <Sparkles className="h-2.5 w-2.5 text-pink-400" />
                          <span>{preset.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Banner de erro com botão "Tentar de novo" padrão do portal */}
                {aiError && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-2.5 space-y-2">
                    <div className="flex items-start gap-2 text-rose-300 text-xs">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                      <p className="text-[11px] leading-tight flex-1">{aiError}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleGenerateWithAI(aiGeneratingMode || 'text')}
                      className="h-6 w-full text-[10px] font-bold border-rose-800 bg-rose-950/80 text-rose-200 hover:bg-rose-900/60 rounded-md"
                    >
                      <RotateCcw className="h-3 w-3 mr-1" /> Tentar de novo
                    </Button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-slate-300">
                    O que você deseja que a IA escreva?
                  </label>
                  <Textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder={
                      advancedConfig.aiDefaultPromptPlaceholder ||
                      'Ex: Explique este tópico com passo a passo prático e checklist...'
                    }
                    rows={3}
                    disabled={aiGeneratingMode !== null}
                    className="w-full text-xs bg-slate-950/80 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  {/* 1. Gerar Texto com IA */}
                  <Button
                    type="button"
                    size="sm"
                    disabled={aiGeneratingMode !== null || !aiPrompt.trim()}
                    onClick={() => handleGenerateWithAI('text')}
                    className="h-8 text-xs font-black bg-gradient-to-r from-violet-600 to-purple-600 hover:opacity-95 text-white rounded-xl shadow-xs"
                  >
                    {aiGeneratingMode === 'text' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                        <span>Gerando...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-3.5 w-3.5 mr-1" />
                        <span>Gerar Texto</span>
                      </>
                    )}
                  </Button>

                  {/* 2. Gerar Tópico(s) com IA */}
                  <Button
                    type="button"
                    size="sm"
                    disabled={aiGeneratingMode !== null || !aiPrompt.trim()}
                    onClick={() => handleGenerateWithAI('topics')}
                    className="h-8 text-xs font-black bg-gradient-to-r from-purple-600 to-pink-500 hover:opacity-95 text-white rounded-xl shadow-xs"
                  >
                    {aiGeneratingMode === 'topics' ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin mr-1.5" />
                        <span>Gerando...</span>
                      </>
                    ) : (
                      <>
                        <List className="h-3.5 w-3.5 mr-1" />
                        <span>Gerar Tópicos</span>
                      </>
                    )}
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          )}

          {/* 1. Popover Texto: Parágrafo, Título/Subtítulo, Citação, Lista Marcadores, Lista Numerada */}
          {advancedConfig.visibleTools?.text !== false &&
            (isBlockTypeEnabled('paragraph') ||
              isBlockTypeEnabled('heading') ||
              isBlockTypeEnabled('quote') ||
              isBlockTypeEnabled('list')) && (
              <Popover open={textPopoverOpen} onOpenChange={setTextPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      textPopoverOpen
                        ? 'bg-violet-800/60 text-white'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Texto</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-slate-800 text-slate-200">📝</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Inserir Bloco de Texto</p>
                        <p className="text-[10px] text-slate-400">Escolha o formato tipográfico</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* Parágrafo */}
                      {isBlockTypeEnabled('paragraph') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'paragraph',
                              content:
                                'Clique para editar este parágrafo com as orientações do módulo...',
                            })
                            setTextPopoverOpen(false)
                            toast.success('Parágrafo inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <AlignLeft className="h-4 w-4 text-violet-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Parágrafo</span>
                            <span className="text-[10px] text-slate-400">
                              Texto padrão com formatação livre
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Título / Subtítulo */}
                      {isBlockTypeEnabled('heading') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'heading',
                              level: 2,
                              title: 'Título da Seção',
                              subtitle: 'Subtítulo explicativo com o objetivo prático',
                            })
                            setTextPopoverOpen(false)
                            toast.success('Título inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <HeadingIcon className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Título / Subtítulo</span>
                            <span className="text-[10px] text-slate-400">
                              Destaque de cabeçalho H1, H2 ou H3
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Citação em Destaque */}
                      {isBlockTypeEnabled('quote') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'quote',
                              content:
                                'O conhecimento prático transforma rotinas e acelera carreiras.',
                              quoteAuthor: 'Metodologia Conectinove 360',
                            })
                            setTextPopoverOpen(false)
                            toast.success('Citação inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Quote className="h-4 w-4 text-amber-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Citação em Destaque</span>
                            <span className="text-[10px] text-slate-400">
                              Blockquote estilizado com autor
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Lista com Marcadores e Numerada */}
                      {isBlockTypeEnabled('list') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'list',
                                listType: 'bullet',
                                listItems: [
                                  'Compreender os conceitos principais',
                                  'Executar a prática orientada no software',
                                  'Revisar o checklist final de entrega',
                                ],
                              })
                              setTextPopoverOpen(false)
                              toast.success('Lista com marcadores inserida!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <List className="h-4 w-4 text-emerald-400 shrink-0" />
                            <div>
                              <span className="font-bold block">Lista com Marcadores</span>
                              <span className="text-[10px] text-slate-400">
                                Itens em tópicos com bullets
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'list',
                                listType: 'ordered',
                                listItems: [
                                  'Passo 1: Preparação do ambiente de trabalho',
                                  'Passo 2: Execução dos comandos principais',
                                  'Passo 3: Validação do resultado final',
                                ],
                              })
                              setTextPopoverOpen(false)
                              toast.success('Lista numerada inserida!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <ListOrdered className="h-4 w-4 text-sky-400 shrink-0" />
                            <div>
                              <span className="font-bold block">Lista Numerada</span>
                              <span className="text-[10px] text-slate-400">
                                Sequência passo a passo ordenada
                              </span>
                            </div>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* 2. Popover Divisores: Linha Simples, Linha Gradiente, Espaço em Branco, Divisor com Título */}
          {advancedConfig.visibleTools?.dividers !== false &&
            (isBlockTypeEnabled('divider') ||
              isBlockTypeEnabled('spacer') ||
              isBlockTypeEnabled('divider_title')) && (
              <Popover open={dividersPopoverOpen} onOpenChange={setDividersPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      dividersPopoverOpen
                        ? 'bg-violet-800/60 text-white'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <Layers className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Divisores</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-slate-800 text-slate-200">➗</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Divisores e Espaçamento</p>
                        <p className="text-[10px] text-slate-400">Quebras visuais entre seções</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* Linha Simples */}
                      {isBlockTypeEnabled('divider') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'divider',
                              dividerVariant: 'simple',
                            })
                            setDividersPopoverOpen(false)
                            toast.success('Linha divisória inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <div className="w-5 flex items-center justify-center">
                            <div className="w-4 border-t border-slate-400" />
                          </div>
                          <div>
                            <span className="font-bold block">Linha Simples</span>
                            <span className="text-[10px] text-slate-400">
                              Separador clássico sutil
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Linha com Gradiente Roxo -> Rosa */}
                      {isBlockTypeEnabled('spacer') && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'spacer',
                                dividerVariant: 'gradient',
                              })
                              setDividersPopoverOpen(false)
                              toast.success('Linha gradiente inserida!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <div className="w-5 flex items-center justify-center">
                              <div className="h-1 w-4 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                            </div>
                            <div>
                              <span className="font-bold block text-pink-300">
                                Gradiente Roxo → Rosa
                              </span>
                              <span className="text-[10px] text-slate-400">
                                Padrão visual vibrante da Comunidade
                              </span>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              insertBlock({
                                type: 'spacer',
                                dividerVariant: 'spacer',
                                spacerHeight: 'md',
                              })
                              setDividersPopoverOpen(false)
                              toast.success('Espaçador em branco inserido!')
                            }}
                            className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                          >
                            <div className="w-5 flex items-center justify-center">
                              <div className="h-3 w-4 rounded border border-dashed border-slate-400" />
                            </div>
                            <div>
                              <span className="font-bold block">Espaço em Branco (Spacer)</span>
                              <span className="text-[10px] text-slate-400">
                                Respiro vertical ajustável (16px a 64px)
                              </span>
                            </div>
                          </button>
                        </>
                      )}

                      {/* Divisor com Título Centralizado */}
                      {(isBlockTypeEnabled('divider_title') || isBlockTypeEnabled('divider')) && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'divider-title',
                              dividerTitle: 'Nova Seção Prática',
                            })
                            setDividersPopoverOpen(false)
                            toast.success('Divisor com título inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <div className="w-5 flex items-center justify-center font-bold text-[10px] text-violet-400">
                            —T—
                          </div>
                          <div>
                            <span className="font-bold block">Divisor com Título</span>
                            <span className="text-[10px] text-slate-400">
                              Linha com etiqueta de seção no centro
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* 3. Popover Mídias: Imagem por URL, Vídeo Embed, Áudio Embed, Galeria Simples */}
          {advancedConfig.visibleTools?.medias !== false &&
            (isBlockTypeEnabled('image') ||
              isBlockTypeEnabled('video') ||
              isBlockTypeEnabled('audio') ||
              isBlockTypeEnabled('gallery') ||
              isBlockTypeEnabled('embed') ||
              isBlockTypeEnabled('carousel') ||
              isBlockTypeEnabled('magicvideo')) && (
              <Popover open={mediasPopoverOpen} onOpenChange={setMediasPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      mediasPopoverOpen
                        ? 'bg-violet-800/60 text-white'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <Video className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Mídias</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-pink-950/60 text-pink-300">🎬</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Inserir Mídia</p>
                        <p className="text-[10px] text-slate-400">
                          Imagens, vídeos e áudios interativos
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* Imagem por URL */}
                      {isBlockTypeEnabled('image') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'image',
                              url: 'https://img.usecurling.com/p/800/450?q=study',
                              caption: 'Infográfico ou material de apoio do módulo',
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Bloco de imagem inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <ImageIcon className="h-4 w-4 text-violet-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Imagem por URL</span>
                            <span className="text-[10px] text-slate-400">
                              Link direto com legenda editável
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Vídeo Embed */}
                      {isBlockTypeEnabled('video') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'video',
                              url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                              caption: 'Assista à explicação antes de realizar o exercício',
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Bloco de vídeo inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Video className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Vídeo Embed (YouTube/Vimeo)</span>
                            <span className="text-[10px] text-slate-400">
                              Player responsivo automático a partir do link
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Áudio Embed */}
                      {isBlockTypeEnabled('audio') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'audio',
                              url: '',
                              caption: 'Podcast ou narração complementar',
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Bloco de áudio inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Music className="h-4 w-4 text-purple-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Áudio / Podcast Embed</span>
                            <span className="text-[10px] text-slate-400">
                              Player nativo para arquivos MP3 ou streaming
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Galeria Simples */}
                      {isBlockTypeEnabled('gallery') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'gallery',
                              images: [
                                {
                                  url: 'https://img.usecurling.com/p/600/400?q=workspace&sig=1',
                                  caption: 'Tela 1: Configuração',
                                },
                                {
                                  url: 'https://img.usecurling.com/p/600/400?q=desk&sig=2',
                                  caption: 'Tela 2: Execução',
                                },
                              ],
                            })
                            setMediasPopoverOpen(false)
                            toast.success('Galeria de fotos inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <div className="grid grid-cols-2 gap-0.5 w-4 h-4 text-pink-400 shrink-0">
                            <div className="bg-current rounded-xs" />
                            <div className="bg-current rounded-xs" />
                            <div className="bg-current rounded-xs" />
                            <div className="bg-current rounded-xs" />
                          </div>
                          <div>
                            <span className="font-bold block">Galeria Simples (Grid)</span>
                            <span className="text-[10px] text-slate-400">
                              Grade de 2+ imagens com legendas
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Captura 2: Conteúdo Embed Avançado (SlideShare, Spotify, YouTube, etc) */}
                      {isBlockTypeEnabled('embed') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMediasPopoverOpen(false)
                            setEmbedModalOpen(true)
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <span className="font-mono text-violet-400 font-bold">&lt;/&gt;</span>
                          <div>
                            <span className="font-bold block text-violet-300">
                              Inserir Conteúdo Embed
                            </span>
                            <span className="text-[10px] text-slate-400">
                              SlideShare, Spotify, H5P, iframe ou URL direta
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Captura 3: Configurar Carrossel */}
                      {isBlockTypeEnabled('carousel') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMediasPopoverOpen(false)
                            setCarouselModalOpen(true)
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <Layers className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block text-pink-300">
                              Configurar Carrossel
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Upload, IA ou URL com 2 estilos e slides reordenáveis
                            </span>
                          </div>
                        </button>
                      )}

                      {/* Captura 1: MagicVideo */}
                      {isBlockTypeEnabled('magicvideo') && (
                        <button
                          type="button"
                          onClick={() => {
                            setMediasPopoverOpen(false)
                            setMagicVideoModalOpen(true)
                          }}
                          className="w-full text-left p-2 rounded-xl bg-gradient-to-r from-violet-950/60 to-fuchsia-950/60 hover:from-violet-900/80 hover:to-fuchsia-900/80 border border-fuchsia-800/40 flex items-center gap-2.5 text-xs text-white transition-all shadow-sm"
                        >
                          <div className="w-5 h-5 rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white shrink-0">
                            <Video className="h-3 w-3" />
                          </div>
                          <div>
                            <span className="font-black block text-fuchsia-300">
                              MagicVideo (Avatar IA)
                            </span>
                            <span className="text-[10px] text-slate-300">
                              Vídeo com apresentador virtual e narração em 4 etapas
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* Popover Interações: Enquete, Aviso/Destaque, Botão/CTA */}
          {advancedConfig.visibleTools?.interactions !== false &&
            (isBlockTypeEnabled('poll') ||
              isBlockTypeEnabled('callout') ||
              isBlockTypeEnabled('cta')) && (
              <Popover open={interactionsPopoverOpen} onOpenChange={setInteractionsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      interactionsPopoverOpen
                        ? 'bg-violet-800/60 text-white shadow-xs'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <HelpCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Interações</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-80 p-3 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 pb-1 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-violet-900/50 text-violet-300">💡</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">
                          Inserir Bloco Interativo
                        </p>
                        <p className="text-[10px] text-slate-400">Engajamento ativo dos alunos</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pt-1">
                      {/* 1. Enquete Interativa */}
                      {isBlockTypeEnabled('poll') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'poll',
                              pollQuestion: 'Qual conceito foi mais relevante para você até aqui?',
                              pollOptions: [
                                { id: 'opt_1', text: 'Entendi o raciocínio e a lógica prática' },
                                {
                                  id: 'opt_2',
                                  text: 'Gostei dos atalhos e dicas de produtividade',
                                },
                                { id: 'opt_3', text: 'Preciso praticar mais os exercícios' },
                              ],
                            })
                            setInteractionsPopoverOpen(false)
                            toast.success('Enquete inserida!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <BarChart2 className="h-4 w-4 text-violet-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Enquete Interativa</span>
                            <span className="text-[10px] text-slate-400">
                              Pergunta com 2 a 4 alternativas com votação real
                            </span>
                          </div>
                        </button>
                      )}

                      {/* 2. Aviso / Destaque (Callout) */}
                      {isBlockTypeEnabled('callout') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'callout',
                              calloutVariant: 'info',
                              calloutTitle: 'Dica do Professor Conectinove',
                              calloutText:
                                'Antes de prosseguir, certifique-se de salvar sua planilha ou arquivo de aula na pasta correspondente.',
                            })
                            setInteractionsPopoverOpen(false)
                            toast.success('Bloco de destaque inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <AlertCircle className="h-4 w-4 text-sky-400 shrink-0" />
                          <div>
                            <span className="font-bold block">Aviso / Destaque (Callout)</span>
                            <span className="text-[10px] text-slate-400">
                              Caixa estilizada (informativa, atenção ou sucesso)
                            </span>
                          </div>
                        </button>
                      )}

                      {/* 3. Botão / CTA */}
                      {isBlockTypeEnabled('cta') && (
                        <button
                          type="button"
                          onClick={() => {
                            insertBlock({
                              type: 'cta',
                              ctaLabel: 'Baixar Arquivo da Aula',
                              ctaUrl: 'https://',
                              ctaDescription: 'Material complementar em formato digital',
                            })
                            setInteractionsPopoverOpen(false)
                            toast.success('Botão CTA inserido!')
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-violet-900/30 border border-transparent hover:border-violet-700/40 flex items-center gap-2.5 text-xs text-slate-200 transition-all"
                        >
                          <ArrowRight className="h-4 w-4 text-pink-400 shrink-0" />
                          <div>
                            <span className="font-bold block text-pink-300">Botão / CTA</span>
                            <span className="text-[10px] text-slate-400">
                              Botão gradiente roxo→rosa com link externo ou material
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            )}

          {/* Popover Avaliações: Quiz da aula e Tarefa/Entrega */}
          {advancedConfig.visibleTools?.evaluations !== false &&
            (isBlockTypeEnabled('quiz') || isBlockTypeEnabled('assignment')) && (
              <Popover open={evaluationsPopoverOpen} onOpenChange={setEvaluationsPopoverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={cn(
                      'h-8 px-2 sm:px-2.5 rounded-xl font-bold text-xs gap-1.5 shrink-0 transition-colors',
                      evaluationsPopoverOpen
                        ? 'bg-violet-800/60 text-white shadow-xs'
                        : 'hover:bg-violet-800/40 text-slate-200',
                    )}
                  >
                    <CheckCircle className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>Avaliações</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  side="top"
                  sideOffset={14}
                  align="center"
                  collisionPadding={16}
                  className="w-84 sm:w-96 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50 max-h-[85vh] overflow-y-auto"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-violet-900/40">
                      <span className="p-1 rounded-lg bg-emerald-950/60 text-emerald-300">🎯</span>
                      <div>
                        <p className="text-xs font-black text-slate-200">Avaliações e Entregas</p>
                        <p className="text-[10px] text-slate-400">
                          Provas pontuadas e envio de tarefas práticas
                        </p>
                      </div>
                    </div>

                    {/* Opção 1: Criar Quiz Rápido */}
                    {isBlockTypeEnabled('quiz') && (
                      <div className="p-2.5 rounded-xl bg-violet-950/30 border border-violet-800/40 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-violet-200 flex items-center gap-1.5">
                            <HelpCircle className="h-3.5 w-3.5 text-pink-400" />
                            Criar Quiz Rápido
                          </span>
                          <span className="text-[9px] font-bold text-amber-300 bg-amber-950/60 px-1.5 py-0.5 rounded">
                            +20 XP
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Insere uma pergunta com 4 alternativas e gabarito interativo direto no
                          módulo.
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            insertBlock({
                              type: 'quiz',
                              quizTitle: `Quiz do Módulo: ${activeModule.title}`,
                              quizXpReward: 20,
                              quizQuestions: [
                                {
                                  id: `q_${Date.now()}_1`,
                                  statement:
                                    'Qual das alternativas representa a melhor prática abordada neste módulo?',
                                  options: [
                                    {
                                      id: 'a',
                                      text: 'Planejar antes de executar e conferir os resultados',
                                    },
                                    { id: 'b', text: 'Executar sem salvar cópia de segurança' },
                                    { id: 'c', text: 'Ignorar os atalhos e formatações' },
                                    { id: 'd', text: 'Pular a etapa de revisão' },
                                  ],
                                  correct_option: 'a',
                                  explanation:
                                    'A preparação orientada e o checklist de validação garantem alta precisão profissional.',
                                },
                              ],
                            })
                            setEvaluationsPopoverOpen(false)
                            toast.success('Quiz inserido no módulo!')
                          }}
                          className="w-full h-7 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-lg shadow-xs mt-1"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Inserir Quiz Rápido
                        </Button>
                      </div>
                    )}

                    {/* Opção 2: Vincular Quiz do Banco (se houver) */}
                    {isBlockTypeEnabled('quiz') && availableQuizzes.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-300">
                            Vincular Simulado Existente:
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold">
                            {availableQuizzes.length} disponíveis
                          </span>
                        </div>

                        <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                          {availableQuizzes.slice(0, 5).map((qz) => (
                            <div
                              key={qz.id}
                              className="flex items-center justify-between p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800/80 border border-slate-800/60 text-xs text-slate-300 transition-colors"
                            >
                              <span className="truncate max-w-[170px] text-[11px] font-medium">
                                {qz.title}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleLinkExistingQuiz(qz)}
                                className="h-5 px-1.5 text-[9px] font-black uppercase text-pink-300 hover:text-white hover:bg-pink-900/40 rounded"
                              >
                                Vincular ✓
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Opção 3: Tarefa / Entrega de Aluno */}
                    {isBlockTypeEnabled('assignment') && (
                      <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-900/40 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                            <FileCheck className="h-3.5 w-3.5 text-emerald-400" />
                            Tarefa Prática / Entrega
                          </span>
                          <span className="text-[9px] font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded">
                            Avaliação
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          Insere campo de resposta para o aluno enviar texto e link do projeto
                          realizado.
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            insertBlock({
                              type: 'assignment',
                              assignmentTitle: `Entrega Prática: ${activeModule.title}`,
                              assignmentInstructions:
                                'Aplique as orientações deste módulo e cole no campo abaixo o resumo da sua entrega ou o link do seu arquivo.',
                              assignmentPlaceholder:
                                'Escreva aqui sua resposta ou cole o link do Google Drive/One Drive...',
                              assignmentMaxScore: 100,
                            })
                            setEvaluationsPopoverOpen(false)
                            toast.success('Bloco de Tarefa inserido no módulo!')
                          }}
                          className="w-full h-7 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded-lg shadow-xs mt-1"
                        >
                          <Plus className="h-3 w-3 mr-1" /> Inserir Tarefa Prática
                        </Button>
                      </div>
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}

          <div className="h-4 w-px bg-violet-800/80 mx-1 shrink-0" />

          {/* Botão Importar Documento (PDF/Word/Excel/HTML/JSON) */}
          {advancedConfig.visibleTools?.documentImport !== false && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenDocumentImport()}
              title="Importar documento de fora para o módulo (Word, PDF, Excel, PPT, HTML, JSON)"
              className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-emerald-300 font-bold text-xs gap-1.5 shrink-0"
            >
              <span className="text-xs">📥</span>
              <span className="hidden sm:inline">Importar</span>
            </Button>
          )}

          {/* Botão Carregar Modelo */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setModuleTemplateGalleryOpen(true)}
            title="Carregar modelo de módulo pré-definido"
            className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-amber-300 font-bold text-xs gap-1.5 shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">Carregar Modelo</span>
          </Button>

          {/* Botão Copiar */}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopyBlocks}
            className="h-8 px-2.5 sm:px-3 rounded-xl hover:bg-violet-800/40 text-pink-300 font-bold text-xs gap-1.5 shrink-0"
          >
            <Copy className="h-3.5 w-3.5 shrink-0" />
            <span>{copied ? 'Copiado!' : 'Copiar'}</span>
          </Button>
        </div>
      </div>

      {/* MODAL 1: MAGICVIDEO (CAPTURA 1) */}
      <MagicVideoModal
        open={magicVideoModalOpen}
        onClose={() => setMagicVideoModalOpen(false)}
        moduleTitle={activeModule.title}
        moduleDescription={activeModule.description}
        courseSlug="domine-informatica"
        moduleId={activeModuleId}
        onSaveBlock={(data) => {
          insertBlock({
            type: 'magicvideo',
            title: data.title,
            magicVideoScript: data.magicVideoScript,
            magicVideoTitle: data.magicVideoTitle,
            magicVideoAvatar: data.magicVideoAvatar,
            magicVideoStyle: data.magicVideoStyle,
            magicVideoSlides: data.magicVideoSlides,
          })
          toast.success('MagicVideo inserido com sucesso!')
        }}
      />

      {/* MODAL 2: INSERIR CONTEÚDO EMBED (CAPTURA 2) */}
      <MagicEmbedModal
        open={embedModalOpen}
        onClose={() => setEmbedModalOpen(false)}
        onInsertEmbed={(data) => {
          insertBlock({
            type: 'embed',
            title: data.title || 'Conteúdo Integrado',
            embedCode: data.embedCode,
            embedUrl: data.embedUrl,
            embedHeight: data.embedHeight,
          })
        }}
      />

      {/* MODAL 3: CONFIGURAR CARROSSEL (CAPTURA 3) */}
      <MagicCarouselModal
        open={carouselModalOpen}
        onClose={() => setCarouselModalOpen(false)}
        moduleTitle={activeModule.title}
        onSaveCarousel={(data) => {
          insertBlock({
            type: 'carousel',
            carouselStyle: data.carouselStyle,
            carouselSlides: data.carouselSlides,
          })
        }}
      />

      {/* MODAL 4: PRÉVIA FIEL DO ALUNO ("👁️ Ver como Aluno") COM BARRA FLUTUANTE DE NAVEGAÇÃO */}
      <MagicAuthorPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        blocks={currentBlocks}
        lessonTitle={activeModule.title || 'Módulo do Curso'}
        courseTitle={courseSlug}
        enabledBlocksConfig={courseBlocksConfig as Record<string, boolean> | undefined}
        isBlockTypeEnabled={(t) => isBlockTypeEnabled(t as keyof CourseEnabledBlocksConfig)}
      />

      {/* MODAL 5: GALERIA DE MODELOS DE MÓDULO */}
      <TemplateGalleryModal
        open={moduleTemplateGalleryOpen}
        mode="module"
        onClose={() => setModuleTemplateGalleryOpen(false)}
        onSelectModuleTemplate={(tpl) => {
          void handleCreateModuleFromTemplate(tpl)
        }}
        onCreateBlank={() => {
          void handleCreateModuleFromTemplate()
        }}
      />

      {/* MODAL 6: IMPORTADOR DE DOCUMENTOS (PDF, Word, Excel, PPT, HTML, JSON) */}
      <LabDocumentImportModal
        open={documentImportModalOpen}
        onOpenChange={setDocumentImportModalOpen}
        onApply={(extracted) => handleApplyExtractedDocument(extracted)}
        lessonTitle={activeModule.title || 'Módulo do Curso'}
      />

      {/* MODAL 7: NOVO CURSO COM PRESETS VISUAIS POR TRILHA */}
      <MagicAuthorNewCourseModal
        open={newCourseModalOpen}
        onClose={() => setNewCourseModalOpen(false)}
        onCourseCreated={handleCourseCreated}
      />

      {/* MODAL 8: CONFIGURAR CURSO (CourseSettingsModal) */}
      <CourseSettingsModal
        open={courseSettingsModalOpen}
        onClose={() => setCourseSettingsModalOpen(false)}
        courseSlug={currentCourseSlug}
        onSave={async () => {
          try {
            const config = await getCourseEnabledBlocks(currentCourseSlug || 'domine-informatica')
            if (config) {
              setCourseBlocksConfig(config)
            }
          } catch (e) {
            console.warn('Erro ao atualizar configurações de blocos:', e)
          }
        }}
      />

      {/* MODAL COMPARTILHAR CURSO (Fluxo inspirado no MagicAuthor Print 3) */}
      <CourseShareModal
        open={shareCourseModalOpen}
        onClose={() => setShareCourseModalOpen(false)}
        courseId={
          (activeModule as any).course || (activeModule as any).course_id || 'rquat03qlyrt9pz'
        }
        courseTitle={currentCourseTitle || activeModule.title || 'Marketing Digital Estratégico'}
        courseSlug={currentCourseSlug}
        isPublished={courseIsPublished}
        onTogglePublished={(val) => setCourseIsPublished(val)}
      />

      {/* Agente IA Nativo: Donna Explica no MagicAuthor */}
      <DonnaExplicaWidget
        context={{
          courseTitle: currentCourseTitle || currentCourseSlug,
          moduleTitle: activeModule.title,
          lessonTitle: targetLesson?.title || undefined,
          lessonContent: targetLesson?.content || undefined,
        }}
      />

      {/* MODAL 9: EDIÇÃO AVANÇADA DO MAGICAUTHOR (EXCLUSIVO ADMIN MASTER) */}
      {perms.isAdminMaster && (
        <EdicaoAvancadaMagicAuthorModal
          open={edicaoAvancadaModalOpen}
          onOpenChange={setEdicaoAvancadaModalOpen}
          config={advancedConfig}
          onConfigSaved={(updated) => setAdvancedConfig(updated)}
        />
      )}
    </div>
  )
}
