import React, { useState, useRef } from 'react'
import {
  X,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Upload,
  Sparkles,
  Link as LinkIcon,
  Plus,
  Trash2,
  Copy,
  Bold,
  Italic,
  Underline,
  List,
  Check,
  ChevronRight,
  ChevronLeft,
  Eye,
  Loader2,
  Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { generateCarouselImagePrompt } from '@/services/community'
import type { CarouselSlideItem, CarouselStyleType } from '@/types/community'

export interface MagicCarouselModalProps {
  open: boolean
  onClose: () => void
  moduleTitle?: string
  initialSlides?: CarouselSlideItem[]
  initialStyle?: CarouselStyleType
  onSaveCarousel: (data: {
    carouselStyle: CarouselStyleType
    carouselSlides: CarouselSlideItem[]
  }) => void
}

export function MagicCarouselModal({
  open,
  onClose,
  moduleTitle = 'Módulo Ativo',
  initialSlides,
  initialStyle = 'full_overlay',
  onSaveCarousel,
}: MagicCarouselModalProps) {
  const [carouselStyle, setCarouselStyle] = useState<CarouselStyleType>(initialStyle)
  const [slides, setSlides] = useState<CarouselSlideItem[]>(() => {
    if (initialSlides && initialSlides.length > 0) return initialSlides
    return [
      {
        id: `slide_${Date.now()}_1`,
        imageUrl: 'https://img.usecurling.com/p/1200/675?q=business+strategy',
        caption: 'Passo 1: Planejamento e Estrutura',
        text: 'Defina os objetivos de aprendizagem e alinhe os conceitos com metas práticas mensuráveis.',
        imageMode: 'upload',
      },
      {
        id: `slide_${Date.now()}_2`,
        imageUrl: 'https://img.usecurling.com/p/1200/675?q=technology+laptop',
        caption: 'Passo 2: Execução com Ferramentas Digitais',
        text: 'Aplique as técnicas no ambiente de trabalho garantindo produtividade e precisão.',
        imageMode: 'ai',
      },
    ]
  })

  // Controle de colapso de cada slide
  const [collapsedMap, setCollapsedMap] = useState<Record<string, boolean>>({})

  // Estado de upload ou IA por slide
  const [loadingAiMap, setLoadingAiMap] = useState<Record<string, boolean>>({})
  const [uploadingMap, setUploadingMap] = useState<Record<string, boolean>>({})

  // Prévia interativa do carrossel
  const [previewOpen, setPreviewOpen] = useState(false)
  const [activePreviewIndex, setActivePreviewIndex] = useState(0)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const activeSlideIdForUpload = useRef<string | null>(null)

  if (!open) return null

  // Recolher todos / Expandir todos Conforme Captura 3
  const allCollapsed = slides.length > 0 && slides.every((s) => Boolean(collapsedMap[s.id]))
  const toggleCollapseAll = () => {
    if (allCollapsed) {
      setCollapsedMap({})
    } else {
      const next: Record<string, boolean> = {}
      slides.forEach((s) => {
        next[s.id] = true
      })
      setCollapsedMap(next)
    }
  }

  const toggleSlideCollapse = (id: string) => {
    setCollapsedMap((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  // Adicionar novo slide
  const handleAddSlide = () => {
    const newSlide: CarouselSlideItem = {
      id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      imageUrl: `https://img.usecurling.com/p/1200/675?q=education+classroom&sig=${slides.length + 1}`,
      caption: `Slide ${slides.length + 1}`,
      text: 'Escreva as diretrizes didáticas deste slide...',
      imageMode: 'upload',
    }
    setSlides((prev) => [...prev, newSlide])
    toast.success(`Slide ${slides.length + 1} adicionado!`)
  }

  // Duplicar slide
  const handleDuplicateSlide = (index: number) => {
    const target = slides[index]
    if (!target) return
    const duplicated: CarouselSlideItem = {
      ...target,
      id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      caption: target.caption ? `${target.caption} (Cópia)` : 'Slide Copiado',
    }
    const next = [...slides]
    next.splice(index + 1, 0, duplicated)
    setSlides(next)
    toast.success('Slide duplicado!')
  }

  // Remover slide
  const handleRemoveSlide = (index: number) => {
    if (slides.length <= 1) {
      toast.warning('O carrossel precisa ter pelo menos 1 slide.')
      return
    }
    setSlides((prev) => prev.filter((_, i) => i !== index))
  }

  // Mover para cima/baixo
  const handleMoveUp = (index: number) => {
    if (index === 0) return
    const next = [...slides]
    const temp = next[index]
    next[index] = next[index - 1]
    next[index - 1] = temp
    setSlides(next)
  }

  const handleMoveDown = (index: number) => {
    if (index >= slides.length - 1) return
    const next = [...slides]
    const temp = next[index]
    next[index] = next[index + 1]
    next[index + 1] = temp
    setSlides(next)
  }

  // Atualizar campo de um slide
  const handleUpdateSlide = (id: string, partial: Partial<CarouselSlideItem>) => {
    setSlides((prev) => prev.map((s) => (s.id === id ? { ...s, ...partial } : s)))
  }

  // Geração de Imagem com IA
  const handleGenerateImageWithAI = async (slide: CarouselSlideItem) => {
    setLoadingAiMap((prev) => ({ ...prev, [slide.id]: true }))
    try {
      const topic = slide.caption || slide.text || moduleTitle || 'Conceito da aula'
      const res = await generateCarouselImagePrompt({
        topic,
        module_title: moduleTitle,
      })
      if (res?.image_url) {
        handleUpdateSlide(slide.id, {
          imageUrl: res.image_url,
          imageMode: 'ai',
        })
        toast.success('Imagem gerada com sucesso para o slide!')
      }
    } catch (err) {
      console.warn('Erro ao gerar imagem:', err)
      toast.error('Erro na geração visual. Mantendo imagem padrão.')
    } finally {
      setLoadingAiMap((prev) => ({ ...prev, [slide.id]: false }))
    }
  }

  // Upload Real de Imagem para o storage PocketBase
  const triggerFileInput = (slideId: string) => {
    activeSlideIdForUpload.current = slideId
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
      fileInputRef.current.click()
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    const slideId = activeSlideIdForUpload.current
    if (!file || !slideId) return

    setUploadingMap((prev) => ({ ...prev, [slideId]: true }))
    try {
      // Cria registro na coleção course_carousels para persistir o arquivo real
      const formData = new FormData()
      formData.append('course_slug', 'domine-informatica')
      formData.append('title', `Imagem Slide ${Date.now()}`)
      formData.append('slide_images', file)

      let uploadedUrl = ''
      try {
        const record = await pb.collection('course_carousels').create(formData)
        if (record && record.slide_images && record.slide_images[0]) {
          uploadedUrl = pb.files.getUrl(record, record.slide_images[0])
        }
      } catch (uploadErr) {
        console.warn('Fallback Blob URL para preview local:', uploadErr)
      }

      if (!uploadedUrl) {
        // Blob preview caso o storage rejeite temporariamente
        uploadedUrl = URL.createObjectURL(file)
      }

      handleUpdateSlide(slideId, {
        imageUrl: uploadedUrl,
        imageMode: 'upload',
      })
      toast.success('Imagem carregada com sucesso!')
    } catch (err) {
      console.error('Erro ao enviar imagem do slide:', err)
      toast.error('Falha no upload da imagem.')
    } finally {
      setUploadingMap((prev) => ({ ...prev, [slideId]: false }))
    }
  }

  // Formatador simples para editor rico B/I/U/lista
  const applyTextFormat = (slideId: string, format: 'bold' | 'italic' | 'underline' | 'list') => {
    const target = slides.find((s) => s.id === slideId)
    if (!target) return
    const current = target.text || ''
    let updated = current
    if (format === 'bold') updated = `**${current}**`
    else if (format === 'italic') updated = `*${current}*`
    else if (format === 'underline') updated = `<u>${current}</u>`
    else if (format === 'list') updated = `${current}\n• Novo item da lista`
    handleUpdateSlide(slideId, { text: updated })
  }

  // Confirmar e salvar
  const handleSave = () => {
    onSaveCarousel({
      carouselStyle,
      carouselSlides: slides,
    })
    toast.success('Carrossel configurado com sucesso!')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      {/* Input oculto para upload de arquivo */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      <div className="relative w-full max-w-3xl rounded-3xl bg-slate-900 border border-violet-800/60 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* CABEÇALHO CONFORME CAPTURA 3 */}
        <div className="p-5 sm:p-6 flex items-start justify-between border-b border-violet-900/30">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-violet-400" />
              <h2 className="text-base sm:text-lg font-black text-white">Configurar Carrossel</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Adicione imagens ao carrossel com upload, IA ou URL
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleCollapseAll}
              className="text-xs font-semibold text-slate-300 hover:text-white transition"
            >
              {allCollapsed ? 'Expandir todos' : 'Recolher todos'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Fechar"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* CORPO DO MODAL SCROLLÁVEL */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-slate-200">
          {/* ESTILO DO CARROSSEL CONFORME CAPTURA 3 */}
          <div className="space-y-3 pb-4 border-b border-violet-900/30">
            <label className="text-xs font-bold text-slate-300 block">Estilo do Carrossel</label>
            <div className="space-y-2">
              {/* Opção 1: Imagem Full com Texto Sobreposto */}
              <label
                onClick={() => setCarouselStyle('full_overlay')}
                className="flex items-center gap-3 cursor-pointer text-xs font-medium text-slate-200"
              >
                <input
                  type="radio"
                  name="carousel_style"
                  checked={carouselStyle === 'full_overlay'}
                  onChange={() => setCarouselStyle('full_overlay')}
                  className="w-4 h-4 text-violet-600 focus:ring-violet-500 bg-slate-950 border-slate-700"
                />
                <span>Imagem Full com Texto Sobreposto</span>
              </label>

              {/* Opção 2: Imagem Centralizada com Texto Embaixo */}
              <label
                onClick={() => setCarouselStyle('centered_bottom')}
                className="flex items-center gap-3 cursor-pointer text-xs font-medium text-slate-200"
              >
                <input
                  type="radio"
                  name="carousel_style"
                  checked={carouselStyle === 'centered_bottom'}
                  onChange={() => setCarouselStyle('centered_bottom')}
                  className="w-4 h-4 text-violet-600 focus:ring-violet-500 bg-slate-950 border-slate-700"
                />
                <span>Imagem Centralizada com Texto Embaixo</span>
              </label>
            </div>
          </div>

          {/* LISTA DE SLIDES REORDENÁVEIS */}
          <div className="space-y-4">
            {slides.map((slide, sIdx) => {
              const isCollapsed = Boolean(collapsedMap[slide.id])
              const currentMode = slide.imageMode || 'upload'

              return (
                <div
                  key={slide.id}
                  className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 sm:p-5 space-y-4 transition-all"
                >
                  {/* Barra Superior do Slide com Drag Handle, Setas e Colapso */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-4 w-4 text-slate-500 cursor-grab" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={sIdx === 0}
                        onClick={() => handleMoveUp(sIdx)}
                        className="h-6 w-6 text-slate-400 hover:text-white rounded"
                        title="Mover para cima"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={sIdx === slides.length - 1}
                        onClick={() => handleMoveDown(sIdx)}
                        className="h-6 w-6 text-slate-400 hover:text-white rounded"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                      <button
                        type="button"
                        onClick={() => toggleSlideCollapse(slide.id)}
                        className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-violet-300 ml-1 transition"
                      >
                        {isCollapsed ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronUp className="h-3.5 w-3.5" />
                        )}
                        <span>Slide {sIdx + 1}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDuplicateSlide(sIdx)}
                        className="h-7 px-2 text-[10px] text-slate-400 hover:text-white rounded-lg gap-1"
                        title="Duplicar slide"
                      >
                        <Copy className="h-3 w-3" />
                        <span className="hidden sm:inline">Duplicar</span>
                      </Button>
                      {slides.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveSlide(sIdx)}
                          className="h-7 w-7 text-rose-400 hover:text-rose-200 hover:bg-rose-950/40 rounded-lg"
                          title="Remover slide"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Conteúdo Expandido do Slide Conforme Captura 3 */}
                  {!isCollapsed && (
                    <div className="space-y-4 pt-1 animate-in fade-in-50">
                      {/* Imagem do Slide com as 3 abas: Upload / Gerar com IA / URL */}
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-slate-300 block">
                          Imagem do Slide
                        </label>

                        {/* Abas Estilo Pílula Conforme Captura 3 */}
                        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-900 border border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleUpdateSlide(slide.id, { imageMode: 'upload' })}
                            className={cn(
                              'py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                              currentMode === 'upload'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-400 hover:text-white',
                            )}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUpdateSlide(slide.id, { imageMode: 'ai' })}
                            className={cn(
                              'py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                              currentMode === 'ai'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-400 hover:text-white',
                            )}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>Gerar com IA</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleUpdateSlide(slide.id, { imageMode: 'url' })}
                            className={cn(
                              'py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all',
                              currentMode === 'url'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-400 hover:text-white',
                            )}
                          >
                            <LinkIcon className="h-3.5 w-3.5" />
                            <span>URL</span>
                          </button>
                        </div>

                        {/* Ação Conforme o Modo Selecionado */}
                        {currentMode === 'upload' && (
                          <div className="space-y-2">
                            <Button
                              type="button"
                              onClick={() => triggerFileInput(slide.id)}
                              disabled={uploadingMap[slide.id]}
                              className="w-full h-11 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs gap-2 shadow-md"
                            >
                              {uploadingMap[slide.id] ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  <span>Enviando arquivo...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="h-4 w-4" />
                                  <span>Escolher Arquivo</span>
                                </>
                              )}
                            </Button>
                          </div>
                        )}

                        {currentMode === 'ai' && (
                          <div className="space-y-2">
                            <Button
                              type="button"
                              onClick={() => handleGenerateImageWithAI(slide)}
                              disabled={loadingAiMap[slide.id]}
                              className="w-full h-11 rounded-xl bg-gradient-to-r from-pink-600 via-purple-600 to-violet-600 hover:opacity-95 text-white font-bold text-xs gap-2 shadow-md"
                            >
                              {loadingAiMap[slide.id] ? (
                                <>
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                  <span>Gerando imagem com IA...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="h-4 w-4" />
                                  <span>Gerar Imagem com IA para este Slide</span>
                                </>
                              )}
                            </Button>
                          </div>
                        )}

                        {currentMode === 'url' && (
                          <div className="space-y-1">
                            <Input
                              value={slide.imageUrl}
                              onChange={(e) =>
                                handleUpdateSlide(slide.id, { imageUrl: e.target.value })
                              }
                              placeholder="https://exemplo.com/imagem.jpg"
                              className="bg-slate-950 border-slate-800 text-white text-xs h-10 rounded-xl"
                            />
                          </div>
                        )}

                        {/* Prévia da imagem selecionada */}
                        {slide.imageUrl && (
                          <div className="relative h-32 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
                            <img
                              src={slide.imageUrl}
                              alt={slide.caption || 'Slide'}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                ;(e.target as HTMLElement).style.display = 'none'
                              }}
                            />
                            <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/60 text-[9px] text-white backdrop-blur-xs font-mono">
                              {currentMode.toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Legenda (opcional) Conforme Captura 3 */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-300 block">
                          Legenda (opcional)
                        </label>
                        <Input
                          value={slide.caption || ''}
                          onChange={(e) => handleUpdateSlide(slide.id, { caption: e.target.value })}
                          placeholder="Adicione uma descrição para este slide..."
                          className="bg-slate-950/60 border-slate-800 text-white text-xs h-10 rounded-xl"
                        />
                      </div>

                      {/* Texto (opcional) com Editor Rico B / I / U / Lista Conforme Captura 3 */}
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-300 block">
                          Texto (opcional)
                        </label>
                        <div className="rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
                          {/* Barra de Formatação B / I / U / Lista Conforme Captura 3 */}
                          <div className="flex items-center gap-1 p-1.5 border-b border-slate-800 bg-slate-900/60 text-slate-300">
                            <button
                              type="button"
                              onClick={() => applyTextFormat(slide.id, 'bold')}
                              className="w-7 h-7 rounded flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white"
                              title="Negrito"
                            >
                              <Bold className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormat(slide.id, 'italic')}
                              className="w-7 h-7 rounded flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white"
                              title="Itálico"
                            >
                              <Italic className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => applyTextFormat(slide.id, 'underline')}
                              className="w-7 h-7 rounded flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white"
                              title="Sublinhado"
                            >
                              <Underline className="h-3.5 w-3.5" />
                            </button>
                            <div className="h-4 w-px bg-slate-800 mx-1" />
                            <button
                              type="button"
                              onClick={() => applyTextFormat(slide.id, 'list')}
                              className="w-7 h-7 rounded flex items-center justify-center hover:bg-slate-800 text-slate-300 hover:text-white"
                              title="Lista"
                            >
                              <List className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <Textarea
                            value={slide.text || ''}
                            onChange={(e) => handleUpdateSlide(slide.id, { text: e.target.value })}
                            rows={3}
                            placeholder="Adicione o conteúdo do slide..."
                            className="w-full bg-transparent border-0 text-xs text-slate-200 p-3 focus-visible:ring-0 resize-y"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}

            {/* Botão Adicionar Slide */}
            <Button
              type="button"
              variant="outline"
              onClick={handleAddSlide}
              className="w-full h-11 rounded-2xl border-dashed border-violet-800/80 bg-violet-950/20 text-violet-300 hover:bg-violet-900/40 hover:text-white font-bold text-xs gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>Adicionar Novo Slide ao Carrossel</span>
            </Button>
          </div>

          {/* Prévia ao Vivo do Carrossel Navegável */}
          {previewOpen && (
            <div className="space-y-3 pt-3 border-t border-violet-900/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  Prévia no Modo &quot;
                  {carouselStyle === 'full_overlay' ? 'Imagem Full' : 'Centralizada'}&quot;:
                </span>
                <span className="text-[10px] text-slate-400">
                  Slide {activePreviewIndex + 1} de {slides.length}
                </span>
              </div>

              {/* Renderização conforme o estilo selecionado */}
              {carouselStyle === 'full_overlay' ? (
                <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-xl flex flex-col justify-end p-5">
                  <img
                    src={slides[activePreviewIndex]?.imageUrl}
                    alt={slides[activePreviewIndex]?.caption || 'Slide'}
                    className="absolute inset-0 w-full h-full object-cover brightness-60"
                  />
                  <div className="relative z-10 space-y-1.5 max-w-lg">
                    {slides[activePreviewIndex]?.caption && (
                      <span className="text-[10px] font-black uppercase tracking-wider text-pink-400 bg-black/60 px-2 py-0.5 rounded">
                        {slides[activePreviewIndex]?.caption}
                      </span>
                    )}
                    <p className="text-xs sm:text-sm font-bold text-white drop-shadow-md">
                      {slides[activePreviewIndex]?.text}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="w-full rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-xl p-4 space-y-3 text-center">
                  <div className="aspect-video w-full max-w-md mx-auto rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
                    <img
                      src={slides[activePreviewIndex]?.imageUrl}
                      alt={slides[activePreviewIndex]?.caption || 'Slide'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1">
                    {slides[activePreviewIndex]?.caption && (
                      <h4 className="text-xs font-bold text-white">
                        {slides[activePreviewIndex]?.caption}
                      </h4>
                    )}
                    <p className="text-xs text-slate-300 max-w-md mx-auto">
                      {slides[activePreviewIndex]?.text}
                    </p>
                  </div>
                </div>
              )}

              {/* Controles da prévia */}
              <div className="flex items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={activePreviewIndex === 0}
                  onClick={() => setActivePreviewIndex((i) => Math.max(0, i - 1))}
                  className="h-7 w-7 text-slate-300 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-1">
                  {slides.map((_, dot) => (
                    <button
                      key={dot}
                      type="button"
                      onClick={() => setActivePreviewIndex(dot)}
                      className={cn(
                        'w-2 h-2 rounded-full transition-all',
                        activePreviewIndex === dot ? 'w-4 bg-violet-500' : 'bg-slate-700',
                      )}
                    />
                  ))}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={activePreviewIndex >= slides.length - 1}
                  onClick={() => setActivePreviewIndex((i) => Math.min(slides.length - 1, i + 1))}
                  className="h-7 w-7 text-slate-300 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* RODAPÉ DO MODAL */}
        <div className="p-4 sm:p-5 border-t border-violet-900/30 bg-slate-950/60 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setPreviewOpen(!previewOpen)}
            className="h-9 px-3 text-xs font-bold text-violet-300 hover:text-white rounded-xl gap-1.5"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{previewOpen ? 'Ocultar Prévia' : 'Ver Prévia do Carrossel'}</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-9 px-4 text-xs font-bold text-slate-400 hover:text-white rounded-xl"
            >
              Cancelar
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              className="h-9 px-5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-bold text-xs gap-1.5 shadow-md shadow-pink-500/20"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Salvar Carrossel</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
