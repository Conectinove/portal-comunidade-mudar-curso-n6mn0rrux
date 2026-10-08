import React, { useState } from 'react'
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
  ArrowRight,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import type { CourseModuleRecord, ClassroomLessonRecord } from '@/types/community'

export interface MagicAuthorProps {
  open: boolean
  onClose: () => void
  modules: CourseModuleRecord[]
  lessons: ClassroomLessonRecord[]
  initialModuleIndex?: number
  onSave?: () => void
}

export function MagicAuthorModal({
  open,
  onClose,
  modules = [],
  lessons = [],
  initialModuleIndex = 0,
  onSave,
}: MagicAuthorProps) {
  const [activeModuleIndex, setActiveModuleIndex] = useState(initialModuleIndex)
  const [copied, setCopied] = useState(false)

  if (!open) return null

  const activeModule = modules[activeModuleIndex] || {
    id: 'mock-1',
    title: 'Módulo 1: Introdução ao Ambiente Digital & Ferramentas Modernas',
    description:
      'Adicione conteúdos, tarefas práticas e avaliações modulares utilizando a barra inferior.',
    icon: '💻',
    order: 1,
  }

  const hasNextModule = activeModuleIndex < modules.length - 1
  const hasPrevModule = activeModuleIndex > 0

  const handleNextModule = () => {
    if (hasNextModule) {
      setActiveModuleIndex((prev) => prev + 1)
      toast.info(`Navegando para o Módulo ${activeModuleIndex + 2}`)
    } else {
      toast.success('Você concluiu a edição de todos os módulos!')
      onClose()
    }
  }

  const handlePrevModule = () => {
    if (hasPrevModule) {
      setActiveModuleIndex((prev) => prev - 1)
    }
  }

  const handleCopyBlocks = () => {
    setCopied(true)
    navigator.clipboard?.writeText?.(JSON.stringify(activeModule, null, 2))
    toast.success('Estrutura do módulo copiada para a área de transferência!')
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/80 backdrop-blur-md text-foreground animate-in fade-in duration-200 overflow-hidden">
      {/* 1. BARRA SUPERIOR FIXA / STICKY: MagicAuthor + Botão Finalizar Edição */}
      <header className="h-16 border-b border-violet-900/40 bg-slate-950/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-lg shadow-purple-500/20">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white flex items-center gap-1.5">
                <span>MagicAuthor</span>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                  Estúdio Visual
                </span>
              </h1>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Editor imersivo de cursos e trilhas de aprendizagem
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl"
          >
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={() => {
              onSave?.()
              toast.success('Edição finalizada com sucesso!')
              onClose()
            }}
            className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs px-4 rounded-xl shadow-lg shadow-violet-600/30"
          >
            <Check className="h-3.5 w-3.5 mr-1.5" />
            Finalizar Edição
          </Button>
        </div>
      </header>
      {/* ÁREA PRINCIPAL: Sidebar Esquerda de Módulos + Área Central com Hero Lilás e Conteúdo */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* MENU LATERAL DE MÓDULOS À ESQUERDA */}
        <aside className="w-64 sm:w-72 border-r border-violet-900/30 bg-slate-900/80 backdrop-blur-sm flex flex-col shrink-0 overflow-y-auto hidden md:flex">
          <div className="p-4 border-b border-violet-900/30 flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              Módulos do Curso ({modules.length || 1})
            </span>
          </div>
          <div className="p-3 space-y-1.5 flex-1">
            {modules.map((m, idx) => {
              const isActive = idx === activeModuleIndex
              return (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveModuleIndex(idx)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 select-none',
                    isActive
                      ? 'bg-gradient-to-r from-violet-600/30 to-pink-500/20 border border-violet-500/50 text-white shadow-sm'
                      : 'hover:bg-slate-800/60 text-slate-300 border border-transparent',
                  )}
                >
                  <span className="text-lg shrink-0 mt-0.5">{m.icon || '📚'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-violet-400 uppercase">
                        Módulo {idx + 1}
                      </span>
                    </div>
                    <p className="text-xs font-semibold truncate leading-tight text-white/90 mt-0.5">
                      {m.title}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </aside>

        {/* ÁREA CENTRAL ROLÁVEL COM HERO LILÁS ONDULADO E BLOCOS */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-950 pb-28 relative">
          {/*
            ITEM 1: TÍTULO VISÍVEL COM COMPENSAÇÃO DE ALTURA (PADDING-TOP) E TRUNCAMENTO ELEGANTE
            Compensação generosa de altura com pt-10 sm:pt-14 md:pt-16 e pb-12 sm:pb-16
            garantindo que o topo e o título do módulo NUNCA fiquem cortados ou cobertos pelo header fixo.
            Título com line-clamp-2 / break-words elegante em desktop e mobile.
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
                  Módulo {activeModuleIndex + 1} de {modules.length || 1}
                </span>
                <span className="text-xs font-bold text-purple-200">
                  {modules.length > 0 ? `${modules.length} Módulos Totais` : 'Editor de Módulo'}
                </span>
                {activeModule.icon && (
                  <span className="text-sm px-2 py-0.5 rounded-full bg-purple-900/40 border border-purple-400/30">
                    {activeModule.icon}
                  </span>
                )}
              </div>

              {/* Título sempre visível com truncamento elegante (desktop e mobile) */}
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
          {/* ÁREA DE CONTEÚDO DOS BLOCOS */}
          <div className="max-w-4xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6 flex-1">
            <div className="bg-slate-900/60 rounded-2xl border border-violet-900/40 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-200 flex items-center gap-2">
                  <span>📝</span>
                  <span>Blocos do Módulo</span>
                </h3>
                <span className="text-xs text-slate-400">
                  Arraste ou use a barra inferior para adicionar
                </span>
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="p-4 rounded-xl bg-slate-800/60 border border-violet-900/30 text-slate-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-base">🎯</span>
                    <div>
                      <p className="font-bold text-white">Objetivos de Aprendizagem</p>
                      <p className="text-[11px] text-slate-400">Definição das metas do módulo</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-violet-400 bg-violet-950 px-2 py-0.5 rounded border border-violet-800/40">
                    Texto
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-800/60 border border-violet-900/30 text-slate-300 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-base">🎬</span>
                    <div>
                      <p className="font-bold text-white">Vídeo-Aula e Demonstração Prática</p>
                      <p className="text-[11px] text-slate-400">Mídia interativa com anotações</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-pink-400 bg-pink-950 px-2 py-0.5 rounded border border-pink-800/40">
                    Mídia
                  </span>
                </div>
              </div>
            </div>

            {/*
              ITEM 2: "PRÓXIMO MÓDULO" COMPACTO NO RODAPÉ DA ÁREA DE CONTEÚDO
              Não é faixa gigante sobreposta; é botão compacto e integrado ao fluxo de navegação,
              nunca cobrindo popovers nem itens da barra inferior.
              Navegação real: avança activeModuleIndex+1, atualiza hero lilás, menu lateral e blocos;
              quando no último módulo, vira "Concluir Edição" (ou fecha modal com confirmação).
              Inclui "Módulo Anterior" discreto.
            */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-6 pb-2 border-t border-violet-900/30">
              <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                <span className="inline-block h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                <span>
                  Navegação do curso: Módulo {activeModuleIndex + 1} de {modules.length || 1}
                </span>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                {hasPrevModule && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePrevModule}
                    className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/90 hover:bg-slate-800 hover:text-white text-slate-300 text-xs font-bold gap-1.5 transition-all shadow-xs"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Módulo Anterior</span>
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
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
      {/*
        ITEM 3: BARRA INFERIOR COM POPOVERS LIVRES DE OVERFLOW
        Barra flutuante com z-40 e z-50 nos popovers (renderizados via Portal do shadcn/Radix).
        Collision padding, side="top", sideOffset={14} e align="center" impedem que os popovers
        sejam cortados pelas bordas inferior, superior ou laterais da janela.
      */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-1.5rem)] px-2 pointer-events-auto">
        <div className="flex items-center gap-1 sm:gap-1.5 p-1.5 rounded-2xl bg-slate-900/95 border border-violet-800/60 shadow-2xl backdrop-blur-xl text-white overflow-x-auto no-scrollbar">
          {/* Popover AI/IA */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-violet-300 font-bold text-xs gap-1.5 shrink-0"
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
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-violet-600/20 text-violet-300">✨</span>
                  <p className="text-xs font-black text-violet-200">Assistente IA</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Gerar tópicos, perguntas e sumário com o agente nativo de IA.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.success('Conteúdo gerado com IA!')}
                  className="w-full mt-2 h-7 bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 text-white text-[11px] font-bold rounded-lg shadow-xs"
                >
                  Gerar com IA
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Texto */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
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
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-slate-800 text-slate-200">📝</span>
                  <p className="text-xs font-black text-slate-200">Bloco de Texto</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Adicione títulos, parágrafos, destaques ou citações ao módulo.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.success('Bloco de texto inserido!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Inserir Texto
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Mídias */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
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
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-pink-950/60 text-pink-300">🎬</span>
                  <p className="text-xs font-black text-slate-200">Mídias e Vídeos</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Vídeos (YouTube/Vimeo), podcasts e imagens complementares.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.success('Mídia vinculada ao módulo!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Adicionar Mídia
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Interações */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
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
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-violet-900/50 text-violet-300">💡</span>
                  <p className="text-xs font-black text-slate-200">Interações & Exercícios</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Enquetes, flashcards e caixas de fixação de conteúdo.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.success('Interação adicionada!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Inserir Interação
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Avaliações */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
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
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-emerald-950/60 text-emerald-300">🎯</span>
                  <p className="text-xs font-black text-slate-200">Avaliações Modulares</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Quiz pontuado e questões práticas do Método Conectinove.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.success('Avaliação configurada!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Adicionar Prova
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Popover Divisores */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2 sm:px-2.5 rounded-xl hover:bg-violet-800/40 text-slate-200 font-bold text-xs gap-1.5 shrink-0"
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
              className="w-72 p-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-violet-750 text-white shadow-2xl z-50"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="p-1 rounded-lg bg-slate-800 text-slate-200">➗</span>
                  <p className="text-xs font-black text-slate-200">Divisores de Seção</p>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Linhas divisórias, quebras de página e espaçadores visuais.
                </p>
                <Button
                  size="sm"
                  onClick={() => toast.success('Divisor inserido!')}
                  className="w-full mt-2 h-7 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-bold rounded-lg"
                >
                  Inserir Divisor
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          <div className="h-4 w-px bg-violet-800/80 mx-1 shrink-0" />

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
      </div>{' '}
    </div>
  )
}
