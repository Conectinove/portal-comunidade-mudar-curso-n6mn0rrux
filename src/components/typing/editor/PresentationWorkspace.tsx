// src/components/typing/editor/PresentationWorkspace.tsx
// Espaço de Apresentações (Slides) 100% interativo para o Editor Avançado v2.0.
// Suporta: navegação entre slides, miniaturas laterais, adição e exclusão de slides,
// edição inline (título, subtítulo, conteúdo, tópicos/bullets), personalização de layout,
// seletor de modelos com opções Substituir ou Anexar, modo tela cheia/apresentação e exportação/impressão em PDF/HTML.

import React, { useState } from 'react'
import {
  Presentation,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Download,
  FolderOpen,
  Sparkles,
  Layout,
  Type,
  List,
  Check,
  Minimize2,
  Printer,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  PRESENTATION_MODELS,
  type PresentationDeck,
  type PresentationSlide,
} from './lib/presentationModels'

interface PresentationWorkspaceProps {
  deck: PresentationDeck
  onChangeDeck: (newDeck: PresentationDeck) => void
  onNotify?: (msg: string) => void
}

export const PresentationWorkspace: React.FC<PresentationWorkspaceProps> = ({
  deck,
  onChangeDeck,
  onNotify,
}) => {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [modelDrawerOpen, setModelDrawerOpen] = useState(false)
  const [filterCategory, setFilterCategory] = useState<string>('todos')
  const [searchQuery, setSearchQuery] = useState('')

  const activeSlide = deck.slides[currentSlideIndex] || deck.slides[0]

  const updateActiveSlide = (partial: Partial<PresentationSlide>) => {
    const updatedSlides = deck.slides.map((s, idx) => {
      if (idx === currentSlideIndex) {
        return { ...s, ...partial }
      }
      return s
    })
    onChangeDeck({
      ...deck,
      slides: updatedSlides,
    })
  }

  const handleAddSlide = () => {
    const newSlide: PresentationSlide = {
      id: `slide-${Date.now()}`,
      title: 'Novo Slide de Apresentação',
      subtitle: 'Subtítulo descritivo do slide',
      content: 'Clique para editar o texto e os tópicos deste slide.',
      bullets: [
        'Primeiro ponto de destaque',
        'Segundo ponto importante',
        'Conclusão ou chamada para ação',
      ],
      layout: 'content',
      bgGradient: 'from-slate-900 to-indigo-950',
      textColor: '#ffffff',
      accentColor: '#a78bfa',
    }
    const updated = [...deck.slides, newSlide]
    onChangeDeck({
      ...deck,
      slides: updated,
    })
    setCurrentSlideIndex(updated.length - 1)
    onNotify?.('Novo slide adicionado! ✨')
  }

  const handleDeleteSlide = (indexToDelete: number) => {
    if (deck.slides.length <= 1) {
      onNotify?.('A apresentação precisa ter pelo menos 1 slide.')
      return
    }
    const updated = deck.slides.filter((_, idx) => idx !== indexToDelete)
    onChangeDeck({
      ...deck,
      slides: updated,
    })
    if (currentSlideIndex >= updated.length) {
      setCurrentSlideIndex(Math.max(0, updated.length - 1))
    }
    onNotify?.('Slide removido.')
  }

  const handleApplyModel = (model: PresentationDeck, mode: 'replace' | 'append') => {
    if (mode === 'append') {
      const appended = [
        ...deck.slides,
        ...model.slides.map((s, i) => ({
          ...s,
          id: `${s.id}-appended-${Date.now()}-${i}`,
        })),
      ]
      onChangeDeck({
        ...deck,
        slides: appended,
      })
      onNotify?.(`Modelo "${model.title}" anexado! +${model.slides.length} slides 📑`)
    } else {
      onChangeDeck(JSON.parse(JSON.stringify(model)))
      setCurrentSlideIndex(0)
      onNotify?.(`Modelo "${model.title}" aplicado com sucesso! 🎯`)
    }
    setModelDrawerOpen(false)
  }

  const handlePrintOrExport = () => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      window.print()
      return
    }

    const slidesHtml = deck.slides
      .map(
        (slide, i) => `
      <div style="page-break-after: always; width: 100vw; height: 100vh; padding: 48px; box-sizing: border-box; background: #0f172a; color: #ffffff; font-family: system-ui, sans-serif; display: flex; flex-direction: column; justify-content: center;">
        <div style="font-size: 14px; font-weight: bold; color: #a78bfa; margin-bottom: 8px;">SLIDE ${i + 1} DE ${deck.slides.length} · ${deck.title}</div>
        <h1 style="font-size: 38px; font-weight: 900; margin: 0 0 12px 0; color: #ffffff;">${slide.title}</h1>
        ${slide.subtitle ? `<h2 style="font-size: 20px; font-weight: 500; color: #cbd5e1; margin: 0 0 24px 0;">${slide.subtitle}</h2>` : ''}
        <p style="font-size: 18px; line-height: 1.6; color: #f1f5f9; margin-bottom: 24px; max-width: 800px;">${slide.content}</p>
        ${
          slide.bullets && slide.bullets.length > 0
            ? `<ul style="font-size: 16px; line-height: 1.8; color: #e2e8f0; padding-left: 24px;">
              ${slide.bullets.map((b) => `<li>${b}</li>`).join('')}
            </ul>`
            : ''
        }
      </div>
    `,
      )
      .join('')

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${deck.title} — Apresentação MudarCurso</title>
          <style>
            @media print {
              body { margin: 0; padding: 0; }
              @page { size: landscape; margin: 0; }
            }
          </style>
        </head>
        <body style="margin:0;">
          ${slidesHtml}
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  const filteredModels = PRESENTATION_MODELS.filter((m) => {
    const matchCat = filterCategory === 'todos' || m.category === filterCategory
    const matchQ =
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.description.toLowerCase().includes(searchQuery.toLowerCase())
    return matchCat && matchQ
  })

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden">
      {/* ══ BARRA DE FERRAMENTAS DO ESPAÇO APRESENTAÇÕES ══════════════════════ */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-slate-900 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          {/* Seletor de Modelos */}
          <div className="relative">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setModelDrawerOpen(!modelDrawerOpen)}
              className="gap-1.5 h-8 bg-violet-900/60 border-violet-700 text-violet-200 hover:bg-violet-800 hover:text-white font-bold"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Modelos de Apresentação</span>
              <span className="px-1 py-0.2 rounded bg-violet-700 text-[10px]">
                {PRESENTATION_MODELS.length}
              </span>
            </Button>
          </div>

          <Button
            size="sm"
            onClick={handleAddSlide}
            className="gap-1.5 h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Novo Slide</span>
          </Button>

          {/* Seletor de Layout do Slide Ativo */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 h-8 bg-slate-900 border-slate-700 text-slate-200"
              >
                <Layout className="w-3.5 h-3.5 text-purple-400" />
                <span className="capitalize">{activeSlide?.layout || 'Layout'}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="w-48 bg-slate-900 border-slate-800 text-slate-200"
            >
              <DropdownMenuLabel className="text-xs text-slate-400">
                Layout do Slide
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-slate-800" />
              {(['title', 'content', 'split', 'quote', 'metrics', 'conclusion'] as const).map(
                (l) => (
                  <DropdownMenuItem
                    key={l}
                    onClick={() => updateActiveSlide({ layout: l })}
                    className="cursor-pointer capitalize hover:bg-slate-800"
                  >
                    {l === activeSlide?.layout && (
                      <Check className="w-3.5 h-3.5 mr-2 text-purple-400" />
                    )}
                    {l === 'title' && 'Capa / Título'}
                    {l === 'content' && 'Conteúdo & Lista'}
                    {l === 'split' && 'Divisão Lateral'}
                    {l === 'quote' && 'Citação / Destaque'}
                    {l === 'metrics' && 'Indicadores / Métricas'}
                    {l === 'conclusion' && 'Encerramento'}
                  </DropdownMenuItem>
                ),
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Seletor de Tema / Fundo */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 h-8 bg-slate-900 border-slate-700 text-slate-200"
              >
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                <span className="hidden sm:inline">Tema do Slide</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="w-48 bg-slate-900 border-slate-800 text-slate-200"
            >
              <DropdownMenuLabel className="text-xs text-slate-400">
                Gradiente de Fundo
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-slate-800" />
              {[
                { name: 'Violeta & Escuro', grad: 'from-violet-900 to-indigo-950' },
                { name: 'Azul Executivo', grad: 'from-blue-950 to-slate-950' },
                { name: 'Esmeralda Tecnológico', grad: 'from-emerald-950 to-teal-950' },
                { name: 'Rosa & Púrpura', grad: 'from-pink-950 to-purple-950' },
                { name: 'Âmbar Executivo', grad: 'from-amber-950 to-slate-950' },
                { name: 'Slate Neutro', grad: 'from-slate-900 to-slate-800' },
              ].map((bg) => (
                <DropdownMenuItem
                  key={bg.name}
                  onClick={() => updateActiveSlide({ bgGradient: bg.grad })}
                  className="cursor-pointer hover:bg-slate-800"
                >
                  <span className={`w-3 h-3 rounded-full mr-2 bg-gradient-to-r ${bg.grad}`} />
                  {bg.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Lado Direito: Navegação, Modo Apresentação e Exportação */}
        <div className="flex items-center gap-2">
          {/* Indicador de slide */}
          <span className="text-slate-400 font-mono text-xs">
            Slide {currentSlideIndex + 1} de {deck.slides.length}
          </span>

          <div className="flex items-center bg-slate-800 rounded p-0.5">
            <button
              onClick={() => setCurrentSlideIndex((i) => Math.max(0, i - 1))}
              disabled={currentSlideIndex === 0}
              className="p-1 rounded text-slate-300 hover:text-white disabled:opacity-30"
              title="Slide Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentSlideIndex((i) => Math.min(deck.slides.length - 1, i + 1))}
              disabled={currentSlideIndex >= deck.slides.length - 1}
              className="p-1 rounded text-slate-300 hover:text-white disabled:opacity-30"
              title="Próximo Slide"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={handlePrintOrExport}
            className="gap-1.5 h-8 bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800"
            title="Imprimir / Exportar slides em PDF"
          >
            <Printer className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Imprimir / PDF</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="gap-1.5 h-8 bg-purple-900/60 border-purple-700 text-purple-200 hover:bg-purple-800 hover:text-white"
            title="Modo Apresentação (Tela Cheia)"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? 'Sair' : 'Apresentar'}</span>
          </Button>
        </div>
      </div>

      {/* ══ GAVETA LATERAL DE MODELOS (OVERLAY OU EMBUTIDO) ═══════════════════ */}
      {modelDrawerOpen && (
        <div className="bg-slate-900 border-b border-slate-800 p-4 max-h-72 overflow-y-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Presentation className="w-4 h-4 text-violet-400" />
              <h3 className="font-bold text-sm text-white">
                Modelos de Apresentação com Conteúdo Real
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <Input
                placeholder="Buscar modelo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-7 w-48 text-xs bg-slate-950 border-slate-800 text-white"
              />
              <button
                onClick={() => setModelDrawerOpen(false)}
                className="text-slate-400 hover:text-white text-xs font-semibold px-2"
              >
                Fechar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredModels.map((model) => (
              <div
                key={model.id}
                className="p-3 rounded-lg border border-slate-800 bg-slate-950/70 hover:border-violet-600 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-bold text-xs text-white line-clamp-1">{model.title}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-900/70 text-violet-300 font-semibold uppercase shrink-0">
                      {model.category}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mb-2">
                    {model.description}
                  </p>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {model.slides.length} slides inclusos
                  </span>
                </div>

                <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-slate-800">
                  <Button
                    size="sm"
                    onClick={() => handleApplyModel(model, 'replace')}
                    className="flex-1 h-7 text-xs bg-violet-600 hover:bg-violet-700 text-white font-semibold"
                  >
                    Substituir Tudo
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleApplyModel(model, 'append')}
                    className="flex-1 h-7 text-xs border-slate-700 text-slate-300 hover:bg-slate-800 font-semibold"
                  >
                    + Anexar Slides
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ CORPO PRINCIPAL: MINIATURAS À ESQUERDA + SLIDE CENTRAL + EDITOR À DIREITA */}
      <div className={`flex-1 flex overflow-hidden ${isFullscreen ? 'p-0' : ''}`}>
        {/* Painel Lateral Esquerdo: Miniaturas dos Slides */}
        {!isFullscreen && (
          <aside className="w-52 bg-slate-950 border-r border-slate-800 p-2 overflow-y-auto flex flex-col gap-2 shrink-0">
            <div className="flex items-center justify-between px-1 text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
              <span>Slides ({deck.slides.length})</span>
              <button
                onClick={handleAddSlide}
                className="p-1 hover:bg-slate-800 rounded text-emerald-400 hover:text-emerald-300"
                title="Adicionar slide"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {deck.slides.map((s, idx) => {
              const isSelected = idx === currentSlideIndex
              return (
                <div
                  key={s.id}
                  onClick={() => setCurrentSlideIndex(idx)}
                  className={`group relative p-2 rounded-lg cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-violet-950/40 border-violet-500 ring-1 ring-violet-500'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono font-bold text-slate-400">
                      #{idx + 1}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteSlide(idx)
                      }}
                      className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-rose-400 text-slate-500 transition-opacity"
                      title="Excluir este slide"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  {/* Prévia miniatura visual */}
                  <div
                    className={`aspect-video rounded p-1.5 flex flex-col justify-center bg-gradient-to-br ${
                      s.bgGradient || 'from-slate-900 to-indigo-950'
                    } overflow-hidden shadow-inner`}
                  >
                    <p className="text-[9px] font-bold text-white line-clamp-1 leading-tight">
                      {s.title || 'Slide sem título'}
                    </p>
                    <p className="text-[8px] text-slate-300 line-clamp-1 mt-0.5">
                      {s.subtitle || s.content}
                    </p>
                  </div>
                </div>
              )
            })}
          </aside>
        )}

        {/* Área Central: Visualização / Edição do Slide Ativo em Formato 16:9 */}
        <main className="flex-1 overflow-auto flex flex-col items-center justify-center p-4 sm:p-8 bg-slate-900/50">
          <div
            className={`w-full max-w-4xl aspect-video rounded-xl shadow-2xl flex flex-col justify-between p-8 sm:p-12 relative overflow-hidden transition-all bg-gradient-to-br ${
              activeSlide?.bgGradient || 'from-slate-900 to-indigo-950'
            }`}
            style={{
              color: activeSlide?.textColor || '#ffffff',
            }}
          >
            {/* Decoração sutil de fundo */}
            <div
              className="absolute -right-24 -bottom-24 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
              style={{ backgroundColor: activeSlide?.accentColor || '#a78bfa' }}
            />

            {/* Cabeçalho do Slide */}
            <div>
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider mb-2 opacity-70">
                <span style={{ color: activeSlide?.accentColor || '#a78bfa' }}>{deck.title}</span>
                <span>
                  Slide {currentSlideIndex + 1} / {deck.slides.length}
                </span>
              </div>

              {isFullscreen ? (
                <div>
                  <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight mb-2">
                    {activeSlide?.title}
                  </h2>
                  {activeSlide?.subtitle && (
                    <h3 className="text-lg sm:text-2xl font-medium opacity-80 mb-6">
                      {activeSlide?.subtitle}
                    </h3>
                  )}
                </div>
              ) : (
                <div className="space-y-2 mb-4">
                  <Input
                    value={activeSlide?.title || ''}
                    onChange={(e) => updateActiveSlide({ title: e.target.value })}
                    placeholder="Título principal do slide"
                    className="text-2xl sm:text-3xl font-black bg-transparent border-none border-b border-white/20 focus:border-white rounded-none p-0 text-white placeholder:text-white/40 h-auto"
                  />
                  <Input
                    value={activeSlide?.subtitle || ''}
                    onChange={(e) => updateActiveSlide({ subtitle: e.target.value })}
                    placeholder="Subtítulo ou resumo"
                    className="text-base sm:text-lg font-medium bg-transparent border-none border-b border-white/10 focus:border-white/50 rounded-none p-0 text-white/80 placeholder:text-white/30 h-auto"
                  />
                </div>
              )}
            </div>

            {/* Conteúdo Central Conforme o Layout */}
            <div className="flex-1 my-4 flex flex-col justify-center">
              {isFullscreen ? (
                <div>
                  <p className="text-lg sm:text-xl leading-relaxed mb-4 max-w-2xl font-normal opacity-95">
                    {activeSlide?.content}
                  </p>
                  {activeSlide?.bullets && activeSlide.bullets.length > 0 && (
                    <ul className="space-y-2 mt-4 text-base sm:text-lg">
                      {activeSlide.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span
                            className="w-2 h-2 rounded-full mt-2 shrink-0"
                            style={{ backgroundColor: activeSlide?.accentColor || '#a78bfa' }}
                          />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <Textarea
                    value={activeSlide?.content || ''}
                    onChange={(e) => updateActiveSlide({ content: e.target.value })}
                    placeholder="Texto principal do slide..."
                    rows={3}
                    className="bg-black/20 border border-white/10 rounded-lg text-sm sm:text-base text-white placeholder:text-white/30 resize-none p-3 focus:border-white/30"
                  />

                  {/* Editor rápido de tópicos / bullets */}
                  <div className="bg-black/30 border border-white/10 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs text-white/70">
                      <span className="flex items-center gap-1 font-semibold">
                        <List className="w-3.5 h-3.5" />
                        Tópicos em Destaque ({activeSlide?.bullets?.length || 0})
                      </span>
                      <button
                        onClick={() => {
                          const bullets = activeSlide?.bullets || []
                          updateActiveSlide({ bullets: [...bullets, 'Novo ponto chave'] })
                        }}
                        className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        Adicionar
                      </button>
                    </div>

                    {(activeSlide?.bullets || []).map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: activeSlide?.accentColor || '#a78bfa' }}
                        />
                        <Input
                          value={bullet}
                          onChange={(e) => {
                            const newBullets = [...(activeSlide?.bullets || [])]
                            newBullets[bIdx] = e.target.value
                            updateActiveSlide({ bullets: newBullets })
                          }}
                          className="h-7 text-xs bg-transparent border-b border-white/10 text-white rounded-none p-0 focus:border-white/40"
                        />
                        <button
                          onClick={() => {
                            const newBullets = (activeSlide?.bullets || []).filter(
                              (_, i) => i !== bIdx,
                            )
                            updateActiveSlide({ bullets: newBullets })
                          }}
                          className="text-white/40 hover:text-rose-400 text-xs px-1"
                          title="Remover tópico"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Rodapé do Slide */}
            <div className="flex items-center justify-between text-xs opacity-60 border-t border-white/10 pt-3">
              <span>Portal MudarCurso · Comunidade de Aprendizado</span>
              <span className="font-mono">{activeSlide?.id}</span>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
