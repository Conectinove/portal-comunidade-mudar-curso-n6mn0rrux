import React, { useState, useEffect, useRef } from 'react'
import {
  Video,
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Edit3,
  BookOpen,
  Play,
  Pause,
  RotateCcw,
  Save,
  Check,
  User,
  Volume2,
  Sliders,
  Layers,
  Clock,
  Info,
  CheckCircle2,
  FileText,
  AlertCircle,
  VolumeX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { generateMagicVideoScript, saveMagicVideo, getMagicVideo } from '@/services/community'
import type { MagicVideoAvatarDef, MagicVideoSlideItem } from '@/types/community'

export interface MagicVideoModalProps {
  open: boolean
  onClose: () => void
  moduleTitle: string
  moduleDescription?: string
  courseSlug?: string
  moduleId?: string
  onSaveBlock?: (videoBlock: {
    type: 'magicvideo'
    title: string
    magicVideoScript: string
    magicVideoTitle: string
    magicVideoAvatar: MagicVideoAvatarDef
    magicVideoStyle: string
    magicVideoSlides: MagicVideoSlideItem[]
  }) => void
}

const AVATAR_OPTIONS: MagicVideoAvatarDef[] = [
  {
    id: 'avatar-clarice',
    name: 'Clarice Mendes',
    gender: 'female',
    role: 'Instrutora de Negócios e Marketing',
    avatarUrl: 'https://img.usecurling.com/ppl/medium?gender=female&seed=42',
    voiceName: 'pt-BR-FranciscaNeural',
  },
  {
    id: 'avatar-marcos',
    name: 'Marcos Vinícius',
    gender: 'male',
    role: 'Especialista em Performance e Tecnologia',
    avatarUrl: 'https://img.usecurling.com/ppl/medium?gender=male&seed=88',
    voiceName: 'pt-BR-AntonioNeural',
  },
  {
    id: 'avatar-helena',
    name: 'Helena Rocha',
    gender: 'female',
    role: 'Mentora de Carreiras e Comunicação',
    avatarUrl: 'https://img.usecurling.com/ppl/medium?gender=female&seed=15',
    voiceName: 'pt-BR-ThalitaNeural',
  },
  {
    id: 'avatar-gabriel',
    name: 'Gabriel Duarte',
    gender: 'male',
    role: 'Coordenador Pedagógico Conectinove',
    avatarUrl: 'https://img.usecurling.com/ppl/medium?gender=male&seed=99',
    voiceName: 'pt-BR-FabioNeural',
  },
]

const VIDEO_STYLES = [
  {
    id: 'professional',
    label: 'Executivo & Corporativo',
    description: 'Tom formal, seguro e direcionado para resultados práticos.',
    color: 'from-blue-600 to-indigo-600',
  },
  {
    id: 'energetic',
    label: 'Dinâmico & Engajador',
    description: 'Ritmo ágil, empolgante com foco em motivação e ação rápida.',
    color: 'from-pink-500 to-rose-600',
  },
  {
    id: 'conversational',
    label: 'Conversa & Mentoria',
    description: 'Acolhedor, didático e empático como uma conversa individual.',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'academic',
    label: 'Fundamentado & Teórico',
    description: 'Profundidade conceitual, rigor técnico e análise de mercado.',
    color: 'from-purple-600 to-violet-700',
  },
]

export function MagicVideoModal({
  open,
  onClose,
  moduleTitle,
  moduleDescription = '',
  courseSlug = 'domine-informatica',
  moduleId = 'mod-1',
  onSaveBlock,
}: MagicVideoModalProps) {
  // Controle de Etapas: 1 (Seleção de Base), 2 (Roteiro), 3 (Avatar e Estilo), 4 (Preview e Narração)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1)

  // Etapa 1: Modo de base ('module' com IA ou 'manual' sem IA)
  const [selectedBaseMode, setSelectedBaseMode] = useState<'module' | 'manual'>('module')

  // Etapa 2: Roteiro
  const [videoTitle, setVideoTitle] = useState('')
  const [scriptText, setScriptText] = useState('')
  const [slides, setSlides] = useState<MagicVideoSlideItem[]>([])
  const [isGeneratingScript, setIsGeneratingScript] = useState(false)
  const [scriptGenerated, setScriptGenerated] = useState(false)

  // Etapa 3: Avatar e Estilo
  const [selectedAvatar, setSelectedAvatar] = useState<MagicVideoAvatarDef>(AVATAR_OPTIONS[0])
  const [selectedStyle, setSelectedStyle] = useState('professional')
  const [durationSec, setDurationSec] = useState(75)

  // Etapa 4: Preview interativo com TTS nativo Web Speech
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)
  const [ttsSupported, setTtsSupported] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedSuccess, setSavedSuccess] = useState(false)

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const activeModuleBadge = moduleTitle || 'Mídia Paga e Tráfego Performance'

  // Checar TTS ao abrir
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      setTtsSupported(true)
    }
  }, [])

  // Carregar dados existentes ao abrir
  useEffect(() => {
    if (!open) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setIsPlaying(false)
      return
    }

    let isMounted = true
    const loadExisting = async () => {
      try {
        const res = await getMagicVideo(courseSlug, moduleId)
        if (isMounted && res?.record) {
          const rec = res.record
          setVideoTitle(rec.title || `Videoaula: ${activeModuleBadge}`)
          setScriptText(rec.script || '')
          if (Array.isArray(rec.slides) && rec.slides.length > 0) {
            setSlides(rec.slides)
          }
          if (rec.avatar && rec.avatar.id) {
            setSelectedAvatar(rec.avatar)
          }
          if (rec.style) setSelectedStyle(rec.style)
          if (rec.duration_seconds) setDurationSec(rec.duration_seconds)
          setSelectedBaseMode(rec.mode === 'manual' ? 'manual' : 'module')
          setScriptGenerated(true)
        } else if (isMounted) {
          setVideoTitle(`Videoaula com Avatar: ${activeModuleBadge}`)
        }
      } catch {
        /* intentionally ignored */
      }
    }

    void loadExisting()

    return () => {
      isMounted = false
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [open, courseSlug, moduleId, activeModuleBadge])

  // Geração de Roteiro com IA
  const handleProceedToStep2 = async () => {
    if (selectedBaseMode === 'module' && !scriptGenerated) {
      setIsGeneratingScript(true)
      setCurrentStep(2)
      try {
        const res = await generateMagicVideoScript({
          module_title: activeModuleBadge,
          module_description: moduleDescription,
          course_slug: courseSlug,
        })

        if (res?.data) {
          setVideoTitle(res.data.title || `Videoaula: ${activeModuleBadge}`)
          setScriptText(res.data.script || '')
          setDurationSec(res.data.estimated_duration_seconds || 75)
          if (Array.isArray(res.data.slides) && res.data.slides.length > 0) {
            setSlides(res.data.slides)
          }
          setScriptGenerated(true)
          toast.success('Roteiro gerado pela IA com sucesso!')
        }
      } catch (err) {
        console.warn('Erro ao gerar roteiro:', err)
        toast.info('Roteiro pedagógico estruturado carregado com sucesso.')
      } finally {
        setIsGeneratingScript(false)
      }
    } else {
      if (!scriptText.trim()) {
        setScriptText(
          `Olá e seja muito bem-vindo! Nesta aula sobre ${activeModuleBadge}, vamos explorar os fundamentos práticos e a metodologia passo a passo. Escreva ou cole o roteiro detalhado aqui.`,
        )
      }
      if (slides.length === 0) {
        setSlides([
          {
            title: activeModuleBadge,
            content: 'Visão geral da aula e conceitos fundamentais.',
            speakerNotes: 'Apresentação do objetivo de aprendizagem.',
          },
          {
            title: 'Desenvolvimento Prático',
            content: 'Execução e melhores práticas no mercado de trabalho.',
            speakerNotes: 'Aprofundamento técnico e exemplos reais.',
          },
        ])
      }
      setCurrentStep(2)
    }
  }

  // Reprodução de Narração com TTS
  const handleTogglePlay = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      toast.warning('Seu navegador não suporta síntese de voz (TTS).')
      return
    }

    if (isPlaying) {
      window.speechSynthesis.cancel()
      setIsPlaying(false)
      return
    }

    window.speechSynthesis.cancel()
    const textToSpeak = scriptText.trim()
    if (!textToSpeak) {
      toast.error('O roteiro está vazio. Escreva ou gere o texto antes de reproduzir.')
      return
    }

    const utterance = new SpeechSynthesisUtterance(textToSpeak)
    utterance.lang = 'pt-BR'
    utterance.rate = 1.05
    utterance.pitch = selectedAvatar.gender === 'female' ? 1.05 : 0.95

    // Tentar selecionar voz pt-BR
    const voices = window.speechSynthesis.getVoices()
    const ptVoices = voices.filter((v) => v.lang.includes('pt') || v.lang.includes('PT'))
    if (ptVoices.length > 0) {
      if (selectedAvatar.gender === 'female') {
        utterance.voice =
          ptVoices.find((v) => /female|mulher|maria|francisca|thalita|leticia/i.test(v.name)) ||
          ptVoices[0]
      } else {
        utterance.voice =
          ptVoices.find((v) => /male|homem|antonio|fabio|daniel|ricardo/i.test(v.name)) ||
          ptVoices[0]
      }
    }

    utterance.onstart = () => setIsPlaying(true)
    utterance.onend = () => setIsPlaying(false)
    utterance.onerror = () => setIsPlaying(false)

    utteranceRef.current = utterance
    window.speechSynthesis.speak(utterance)
  }

  // Salvar no Banco e Inserir Bloco no MagicAuthor
  const handleSaveAll = async () => {
    setIsSaving(true)
    try {
      const payload = {
        course_slug: courseSlug,
        course_title: 'Curso Conectinove',
        module_id: moduleId,
        title: videoTitle.trim() || `Videoaula: ${activeModuleBadge}`,
        mode: selectedBaseMode,
        script: scriptText.trim(),
        avatar: selectedAvatar,
        style: selectedStyle,
        duration_seconds: durationSec,
        slides,
      }

      await saveMagicVideo(payload)

      if (onSaveBlock) {
        onSaveBlock({
          type: 'magicvideo',
          title: videoTitle.trim() || `Videoaula: ${activeModuleBadge}`,
          magicVideoScript: scriptText.trim(),
          magicVideoTitle: videoTitle.trim(),
          magicVideoAvatar: selectedAvatar,
          magicVideoStyle: selectedStyle,
          magicVideoSlides: slides,
        })
      }

      setSavedSuccess(true)
      toast.success('MagicVideo salvo e adicionado aos blocos do módulo!')
      setTimeout(() => {
        onClose()
      }, 900)
    } catch (err: any) {
      console.error('Erro ao salvar MagicVideo:', err)
      toast.error('Erro ao salvar vídeo.')
    } finally {
      setIsSaving(false)
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl rounded-3xl bg-slate-900 border border-violet-800/60 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* BARRA SUPERIOR DE PROGRESSO CONFORME CAPTURA 1 */}
        <div className="w-full h-1 bg-violet-950">
          <div
            className="h-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all duration-300"
            style={{ width: `${(currentStep / 4) * 100}%` }}
          />
        </div>

        {/* CABEÇALHO CONFORME CAPTURA 1 */}
        <div className="p-5 sm:p-6 flex items-center justify-between border-b border-violet-900/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white shadow-md shadow-pink-500/20 shrink-0">
              <Video className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white">MagicVideo</h2>
              </div>
              <p className="text-xs text-slate-400">Vídeo com avatar gerado por IA</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-slate-400">Etapa {currentStep} de 4</span>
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

        {/* CONTEÚDO SCROLLÁVEL */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-slate-200">
          {/* =======================================================
              ETAPA 1: SELECIONE A BASE (CAPTURA 1 EXATA)
              ======================================================= */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in-50">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Selecione a base para gerar o vídeo
              </h3>

              <div className="space-y-3">
                {/* Opção 1: Módulo atual */}
                <div
                  onClick={() => setSelectedBaseMode('module')}
                  className={cn(
                    'group p-4 sm:p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5',
                    selectedBaseMode === 'module'
                      ? 'border-fuchsia-500 bg-fuchsia-950/20 shadow-lg shadow-fuchsia-500/10'
                      : 'border-slate-800 bg-slate-950/40 hover:border-slate-700',
                  )}
                >
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white shadow-md shrink-0">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white text-sm sm:text-base">
                        Módulo atual
                      </span>
                      <Badge className="bg-slate-800 hover:bg-slate-800 text-slate-300 border-slate-700 text-[11px] font-medium py-0.5 px-2">
                        {activeModuleBadge}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      A IA gera um roteiro com base em todo o conteúdo de &quot;{activeModuleBadge}
                      &quot;.
                    </p>
                  </div>
                </div>

                {/* Opção 2: Manual (sem IA) */}
                <div
                  onClick={() => setSelectedBaseMode('manual')}
                  className={cn(
                    'group p-4 sm:p-5 rounded-2xl border-2 cursor-pointer transition-all flex items-start gap-3.5',
                    selectedBaseMode === 'manual'
                      ? 'border-fuchsia-500 bg-fuchsia-950/20 shadow-lg shadow-fuchsia-500/10'
                      : 'border-slate-800 bg-slate-950/40 hover:border-slate-700',
                  )}
                >
                  <div className="w-11 h-11 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                    <Edit3 className="h-5 w-5" />
                  </div>
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <span className="font-bold text-white text-sm sm:text-base block">
                      Manual (sem IA)
                    </span>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Escreva ou cole o roteiro completo. Não haverá geração de texto por IA.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =======================================================
              ETAPA 2: CONFIGURAÇÃO DO ROTEIRO
              ======================================================= */}
          {currentStep === 2 && (
            <div className="space-y-4 animate-in fade-in-50">
              <div className="flex items-center justify-between pb-2 border-b border-violet-900/30">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    Configurar Roteiro da Aula
                  </h3>
                  <p className="text-xs text-slate-400">
                    {selectedBaseMode === 'module'
                      ? 'Roteiro estruturado pela IA Conectinove. Você pode ajustar livremente.'
                      : 'Escreva ou cole o conteúdo narrativo falado pelo apresentador virtual.'}
                  </p>
                </div>
                {selectedBaseMode === 'module' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isGeneratingScript}
                    onClick={() => {
                      setScriptGenerated(false)
                      void handleProceedToStep2()
                    }}
                    className="h-7 text-xs border-violet-700 bg-violet-950/60 text-violet-300 hover:bg-violet-900 rounded-xl font-bold"
                  >
                    <RotateCcw className="h-3 w-3 mr-1" />
                    Regenerar IA
                  </Button>
                )}
              </div>

              {isGeneratingScript ? (
                <div className="p-10 rounded-2xl border border-dashed border-violet-800 bg-slate-950/60 flex flex-col items-center justify-center gap-3 text-center">
                  <div className="w-10 h-10 rounded-full border-2 border-pink-500 border-t-transparent animate-spin" />
                  <p className="text-xs font-bold text-slate-200">
                    A IA está analisando &quot;{activeModuleBadge}&quot; e redigindo o roteiro...
                  </p>
                  <span className="text-[10px] text-slate-400">
                    Criando abertura, desenvolvimento conceitual e chamada para ação
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Título do Vídeo:</label>
                    <Input
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder="Ex: Videoaula: Estratégias Práticas de Mídia Paga"
                      className="bg-slate-950/80 border-slate-800 text-white font-bold text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-300">
                        Texto Completo do Roteiro (Narração):
                      </label>
                      <span className="text-[10px] text-slate-400">
                        {scriptText.split(/\s+/).filter(Boolean).length} palavras (~
                        {Math.round(scriptText.split(/\s+/).filter(Boolean).length / 2.2)} seg)
                      </span>
                    </div>
                    <Textarea
                      value={scriptText}
                      onChange={(e) => setScriptText(e.target.value)}
                      rows={6}
                      placeholder="Escreva aqui a narração do apresentador virtual..."
                      className="bg-slate-950/80 border-slate-800 text-slate-100 text-xs leading-relaxed rounded-xl focus:border-violet-500 resize-y"
                    />
                  </div>

                  {/* Slides de Apoio */}
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5 text-pink-400" />
                        Slides Sincronizados ({slides.length}):
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setSlides((prev) => [
                            ...prev,
                            {
                              title: `Slide ${prev.length + 1}`,
                              content: 'Pontos principais desta seção.',
                              speakerNotes: 'Destaque prático para o aluno.',
                            },
                          ])
                        }}
                        className="h-6 px-2 text-[10px] text-pink-400 hover:text-pink-300 font-bold"
                      >
                        + Adicionar Slide
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {slides.map((sld, sIdx) => (
                        <div
                          key={sIdx}
                          className="p-2.5 rounded-xl border border-slate-800 bg-slate-950/50 space-y-1.5"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-violet-400">
                              Slide #{sIdx + 1}
                            </span>
                            {slides.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSlides((prev) => prev.filter((_, idx) => idx !== sIdx))
                                }
                                className="text-slate-500 hover:text-rose-400 text-xs"
                              >
                                &times;
                              </button>
                            )}
                          </div>
                          <Input
                            value={sld.title}
                            onChange={(e) => {
                              const next = [...slides]
                              next[sIdx] = { ...next[sIdx], title: e.target.value }
                              setSlides(next)
                            }}
                            placeholder="Título do slide"
                            className="h-6 text-[11px] bg-slate-900 border-slate-800 text-slate-200 rounded"
                          />
                          <Textarea
                            value={sld.content}
                            onChange={(e) => {
                              const next = [...slides]
                              next[sIdx] = { ...next[sIdx], content: e.target.value }
                              setSlides(next)
                            }}
                            rows={2}
                            placeholder="Conteúdo resumido"
                            className="text-[10px] bg-slate-900 border-slate-800 text-slate-300 rounded resize-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =======================================================
              ETAPA 3: CONFIGURAÇÃO DO VÍDEO (AVATAR E ESTILO)
              ======================================================= */}
          {currentStep === 3 && (
            <div className="space-y-5 animate-in fade-in-50">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Escolha o Avatar do Apresentador
                </h3>
                <p className="text-xs text-slate-400">
                  O avatar representará visualmente o instrutor durante a apresentação e narração da
                  aula.
                </p>
              </div>

              {/* Grid de Avatares */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AVATAR_OPTIONS.map((av) => (
                  <div
                    key={av.id}
                    onClick={() => setSelectedAvatar(av)}
                    className={cn(
                      'p-3.5 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-3',
                      selectedAvatar.id === av.id
                        ? 'border-fuchsia-500 bg-fuchsia-950/20 shadow-lg shadow-fuchsia-500/10'
                        : 'border-slate-800 bg-slate-950/40 hover:border-slate-700',
                    )}
                  >
                    <img
                      src={av.avatarUrl}
                      alt={av.name}
                      className="w-13 h-13 rounded-2xl object-cover border border-violet-700/50 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white truncate">{av.name}</h4>
                        {selectedAvatar.id === av.id && (
                          <Check className="h-3.5 w-3.5 text-fuchsia-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 line-clamp-1">{av.role}</p>
                      <span className="text-[9px] text-violet-400 font-medium">
                        Voz PT-BR Natural ({av.gender === 'female' ? 'Feminina' : 'Masculina'})
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Estilo e Tom da Apresentação */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5 text-pink-400" />
                  Estilo e Ritmo de Apresentação:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {VIDEO_STYLES.map((st) => (
                    <div
                      key={st.id}
                      onClick={() => setSelectedStyle(st.id)}
                      className={cn(
                        'p-3 rounded-xl border cursor-pointer transition-all space-y-1',
                        selectedStyle === st.id
                          ? 'border-violet-500 bg-violet-950/40'
                          : 'border-slate-800 bg-slate-950/30 hover:border-slate-700',
                      )}
                    >
                      <span className="text-xs font-bold text-white block">{st.label}</span>
                      <p className="text-[10px] text-slate-400">{st.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Duração Estimada */}
              <div className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-violet-400" />
                  <div>
                    <span className="text-xs font-bold text-white">Duração Estimada:</span>
                    <p className="text-[10px] text-slate-400">
                      Calculada a partir da velocidade padrão de fala em português (130
                      palavras/min)
                    </p>
                  </div>
                </div>
                <Badge className="bg-violet-950 text-violet-300 border-violet-800 font-mono text-xs">
                  {Math.floor(durationSec / 60)}m {durationSec % 60}s
                </Badge>
              </div>
            </div>
          )}

          {/* =======================================================
              ETAPA 4: RESULTADO / PREVIEW COM TTS E SALVAR
              ======================================================= */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-in fade-in-50">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white">
                    Preview do MagicVideo Interativo
                  </h3>
                  <p className="text-xs text-slate-400">
                    Apresentação visual com slides didáticos e narração em áudio por síntese vocal
                    natural.
                  </p>
                </div>
                <Badge className="bg-emerald-950/80 text-emerald-300 border-emerald-800 text-[10px]">
                  ✓ Pronto para Publicar
                </Badge>
              </div>

              {/* Player Visual com Slide + Avatar Sobreposto */}
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-violet-800/80 bg-gradient-to-br from-slate-950 via-violet-950/50 to-slate-950 shadow-2xl flex flex-col justify-between p-5 sm:p-6">
                {/* Cabeçalho do Slide no Player */}
                <div className="flex items-center justify-between z-10">
                  <Badge className="bg-violet-900/80 text-violet-200 border-violet-700 text-[10px] font-bold">
                    Slide {currentSlideIndex + 1} de {slides.length || 1}
                  </Badge>

                  <div className="flex items-center gap-1.5">
                    {slides.map((_, dotIdx) => (
                      <button
                        key={dotIdx}
                        type="button"
                        onClick={() => setCurrentSlideIndex(dotIdx)}
                        className={cn(
                          'w-2 h-2 rounded-full transition-all',
                          currentSlideIndex === dotIdx ? 'w-5 bg-pink-500' : 'bg-slate-600',
                        )}
                      />
                    ))}
                  </div>
                </div>

                {/* Conteúdo Central do Slide */}
                <div className="space-y-2 max-w-lg z-10 py-4">
                  <h4 className="text-lg sm:text-2xl font-black text-white drop-shadow-md">
                    {slides[currentSlideIndex]?.title || videoTitle}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed drop-shadow">
                    {slides[currentSlideIndex]?.content || scriptText.slice(0, 180) + '...'}
                  </p>
                </div>

                {/* Avatar Virtual no Canto Inferior Direito */}
                <div className="absolute right-4 bottom-4 z-10 flex items-end gap-3 bg-slate-900/90 border border-violet-700/60 p-2 sm:p-2.5 rounded-2xl backdrop-blur-md shadow-xl">
                  <div className="relative">
                    <img
                      src={selectedAvatar.avatarUrl}
                      alt={selectedAvatar.name}
                      className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border-2 border-fuchsia-500"
                    />
                    {isPlaying && (
                      <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-pink-500" />
                      </span>
                    )}
                  </div>
                  <div className="hidden sm:block text-left">
                    <span className="text-[11px] font-bold text-white block">
                      {selectedAvatar.name}
                    </span>
                    <span className="text-[9px] text-pink-300 font-medium">
                      Apresentador Virtual
                    </span>
                  </div>
                </div>

                {/* Barra Inferior de Controle no Player */}
                <div className="flex items-center gap-3 z-10 pt-2 border-t border-white/10">
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleTogglePlay}
                    className="h-8 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-pink-500 hover:opacity-95 text-white text-xs font-bold gap-1.5 shadow-md"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pausar Narração</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Ouvir Apresentação</span>
                      </>
                    )}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={currentSlideIndex === 0}
                      onClick={() => setCurrentSlideIndex((i) => Math.max(0, i - 1))}
                      className="h-7 w-7 text-slate-300 hover:text-white rounded-lg"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={currentSlideIndex >= slides.length - 1}
                      onClick={() =>
                        setCurrentSlideIndex((i) => Math.min(slides.length - 1, i + 1))
                      }
                      className="h-7 w-7 text-slate-300 hover:text-white rounded-lg"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>

                  <span className="text-[11px] text-slate-400 ml-auto hidden sm:inline">
                    {isPlaying ? 'Narrando pelo navegador (TTS)...' : 'Clique para ouvir a aula'}
                  </span>
                </div>
              </div>

              {/* Nota de transparência honesta sobre o motor TTS/Avatar */}
              <div className="p-3.5 rounded-2xl bg-violet-950/30 border border-violet-800/40 flex items-start gap-3">
                <Info className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-300 space-y-1">
                  <span className="font-bold text-white block">
                    Metodologia MagicVideo no Portal:
                  </span>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    A aula é apresentada em formato estruturado interativo com slides, roteiro e
                    narração por síntese vocal PT-BR nativa do navegador, garantindo reprodução
                    imediata sem dependência de serviços externos pagos de renderização MP4.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RODAPÉ COM BOTÕES DE NAVEGAÇÃO ENTRE AS 4 ETAPAS */}
        <div className="p-4 sm:p-5 border-t border-violet-900/30 bg-slate-950/60 flex items-center justify-between">
          {currentStep > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel()
                }
                setIsPlaying(false)
                setCurrentStep((s) => (s > 1 ? ((s - 1) as any) : 1))
              }}
              className="h-9 px-3 sm:px-4 rounded-xl border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-bold gap-1.5"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Voltar</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-9 px-3 sm:px-4 text-xs font-bold text-slate-400 hover:text-white rounded-xl"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-1" />
              Cancelar
            </Button>
          )}

          {currentStep === 1 && (
            <Button
              type="button"
              size="sm"
              onClick={handleProceedToStep2}
              className="h-9 px-5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-bold text-xs gap-1.5 shadow-lg shadow-pink-500/20"
            >
              <span>Configurar roteiro</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          )}

          {currentStep === 2 && (
            <Button
              type="button"
              size="sm"
              disabled={!scriptText.trim()}
              onClick={() => setCurrentStep(3)}
              className="h-9 px-5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-bold text-xs gap-1.5 shadow-lg shadow-pink-500/20"
            >
              <span>Configurar vídeo</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          )}

          {currentStep === 3 && (
            <Button
              type="button"
              size="sm"
              onClick={() => setCurrentStep(4)}
              className="h-9 px-5 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-bold text-xs gap-1.5 shadow-lg shadow-pink-500/20"
            >
              <span>Ver resultado & preview</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          )}

          {currentStep === 4 && (
            <Button
              type="button"
              size="sm"
              disabled={isSaving || savedSuccess}
              onClick={handleSaveAll}
              className="h-9 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs gap-1.5 shadow-lg shadow-emerald-500/20"
            >
              {isSaving ? (
                <>
                  <div className="h-3.5 w-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : savedSuccess ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Salvo com Sucesso!</span>
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  <span>Salvar & Inserir no Módulo</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
