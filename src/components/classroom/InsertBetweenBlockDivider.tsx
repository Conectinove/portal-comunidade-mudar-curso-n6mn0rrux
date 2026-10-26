import React, { useState } from 'react'
import {
  Plus,
  AlignLeft,
  Heading as HeadingIcon,
  Quote,
  List,
  ListOrdered,
  Image as ImageIcon,
  Video,
  Music,
  Code2,
  Layers,
  BarChart2,
  AlertCircle,
  ArrowRight,
  HelpCircle,
  FileCheck,
} from 'lucide-react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { MagicAuthorBlock, CourseEnabledBlocksConfig } from '@/types/community'

export interface InsertBetweenBlockDividerProps {
  index: number
  onInsertBlock: (blockTemplate: Omit<MagicAuthorBlock, 'id'>) => void
  enabledBlocks?: CourseEnabledBlocksConfig
}

export function InsertBetweenBlockDivider({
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
                      <Code2 className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                      <span className="font-semibold flex-1">Conteúdo Embed</span>
                      <span className="text-[10px] text-slate-400">
                        SlideShare / Spotify / Iframe
                      </span>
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
