import { useState, useEffect, useRef } from 'react'
import {
  X,
  Radio,
  Sparkles,
  Save,
  RotateCcw,
  Headphones,
  Loader2,
  Pause,
  Play,
  ChevronDown,
  ChevronUp,
  Volume2,
  Smile,
  Briefcase,
  BookOpen,
  User,
  Mic,
  Sliders,
  CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import {
  generateMagicCastScript,
  saveMagicCastScript,
  getMagicCastScript,
  generateMagicCastAudio,
  saveCourseMindMap,
  createPost,
  MagicCastScript,
  MagicCastOutputType,
  MagicCastOutputOption,
} from '@/services/community'
import { FileText, HelpCircle, Brain, Layers, CheckSquare, Film, Share2, Copy } from 'lucide-react'

export interface MagicCastModalProps {
  isOpen: boolean
  onClose: () => void
  courseSlug: string
  courseTitle: string
  moduleTitle?: string
}

type ToneType = 'descontraido' | 'formal' | 'educativo'

interface VoiceOption {
  id: string
  label: string
  gender: 'female' | 'male'
}

const AVAILABLE_VOICES: VoiceOption[] = [
  { id: 'pt-BR-FranciscaNeural', label: 'Francisca (Natural, expressiva)', gender: 'female' },
  { id: 'pt-BR-BrendaNeural', label: 'Brenda (Jovem e dinâmica)', gender: 'female' },
  { id: 'pt-BR-AntonioNeural', label: 'Antônio (Profundo e seguro)', gender: 'male' },
  { id: 'pt-BR-DonatoNeural', label: 'Donato (Didático e calmo)', gender: 'male' },
]

const OUTPUT_OPTIONS: MagicCastOutputOption[] = [
  {
    type: 'podcast',
    label: 'Podcast Duplo',
    description: 'Diálogo dinâmico com 2 apresentadores com áudio falado',
    icon: '🎙️',
    badge: 'Mais Popular',
  },
  {
    type: 'narrada',
    label: 'Aula Narrada',
    description: 'Roteiro com narração estruturada em tópicos para estudo',
    icon: '🎧',
  },
  {
    type: 'quiz',
    label: 'Quiz de Fixação',
    description: 'Perguntas e respostas para testar e fixar o conhecimento',
    icon: '❓',
  },
  {
    type: 'resumo',
    label: 'Resumo Executivo',
    description: 'Síntese objetiva em tópicos diretos para consulta rápida',
    icon: '📑',
  },
  {
    type: 'mapa_mental',
    label: 'Mapa Mental',
    description: 'Gera a estrutura de mapa mental e envia direto para o mapa da aula',
    icon: '🧠',
    badge: 'Integrado',
  },
  {
    type: 'flashcards',
    label: 'Flashcards',
    description: 'Cards frente e verso para memorização ativa espaçada',
    icon: '📇',
  },
  {
    type: 'exercicios',
    label: 'Exercícios Práticos',
    description: 'Atividades mão na massa com gabarito comentado passo a passo',
    icon: '✏️',
  },
  {
    type: 'storyboard',
    label: 'Storyboard de Vídeo',
    description: 'Cenas, tomadas de câmera e roteiro visual prontos para gravação',
    icon: '🎬',
  },
  {
    type: 'post_feed',
    label: 'Post para o Feed',
    description: 'Resumo formatado pronto para compartilhar na comunidade',
    icon: '📢',
    badge: 'Comunidade',
  },
]

export function MagicCastModal({
  isOpen,
  onClose,
  courseSlug,
  courseTitle,
  moduleTitle,
}: MagicCastModalProps) {
  const { toast } = useToast()

  // Etapa do fluxo: 'config' (tela 1 do mockup com seleção de tom, formato, duração, apresentadores)
  // ou 'editor' (tela 2 de revisão do script, edição linha a linha e reprodução de áudio)
  const [currentStep, setCurrentStep] = useState<'config' | 'editor'>('config')

  // Formato de saída selecionado (podcast, narrada, quiz, resumo, mapa_mental, flashcards, etc)
  const [selectedOutputType, setSelectedOutputType] = useState<MagicCastOutputType>('podcast')

  // Configurações da Tela 1
  const [tone, setTone] = useState<ToneType>('descontraido')
  const [estimatedDuration, setEstimatedDuration] = useState<number>(10)
  const [showAdvanced, setShowAdvanced] = useState<boolean>(false)

  // Apresentadora 1
  const [host1Name, setHost1Name] = useState<string>('Ana')
  const [host1Voice, setHost1Voice] = useState<string>('pt-BR-FranciscaNeural')
  // Apresentador 2
  const [host2Name, setHost2Name] = useState<string>('Pedro')
  const [host2Voice, setHost2Voice] = useState<string>('pt-BR-AntonioNeural')

  // Prévia de voz individual (botão ▶)
  const [previewingHost, setPreviewingHost] = useState<'ana' | 'pedro' | null>(null)

  // Estados de IA e persistência
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [generatingAudio, setGeneratingAudio] = useState(false)
  const [scriptData, setScriptData] = useState<MagicCastScript | null>(null)

  // Controle de Áudio Real (Player + Web Speech API compatível com mobile)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentLineIndex, setCurrentLineIndex] = useState<number | null>(null)
  const [audioProgress, setAudioProgress] = useState(0)
  const dialogScrollRef = useRef<HTMLDivElement>(null)

  // Cancela qualquer fala ativa ao fechar o modal
  useEffect(() => {
    if (!isOpen) {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setIsPlaying(false)
      setCurrentLineIndex(null)
      setPreviewingHost(null)
      return
    }

    // Se já houver script salvo no banco para este curso, podemos carregar
    let isMounted = true
    async function checkExisting() {
      try {
        const cached = await getMagicCastScript(courseSlug)
        if (cached?.found && cached.magiccast && isMounted) {
          const m = cached.magiccast
          setScriptData({
            title: m.title || `MagicCast — ${courseTitle}`,
            hosts: m.hosts || [
              { id: 'ana', name: 'Ana', avatar: 'A' },
              { id: 'pedro', name: 'Pedro', avatar: 'P' },
            ],
            dialogue: m.dialogue || [],
            audio_url: m.audio_url,
          })
          if (m.hosts && m.hosts.length >= 2) {
            setHost1Name(m.hosts[0].name || 'Ana')
            setHost2Name(m.hosts[1].name || 'Pedro')
          }
        }
      } catch (err) {
        console.warn('Erro ao verificar cache MagicCast:', err)
      }
    }
    void checkExisting()

    return () => {
      isMounted = false
    }
  }, [isOpen, courseSlug, courseTitle])

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  if (!isOpen) return null

  // Prévia de voz (botão ▶ ao lado do campo do apresentador)
  const handlePreviewVoice = (host: 'ana' | 'pedro') => {
    if (!('speechSynthesis' in window)) {
      toast({
        title: 'Áudio indisponível',
        description: 'Seu navegador não tem suporte a síntese de voz nativa.',
      })
      return
    }

    window.speechSynthesis.cancel()
    if (previewingHost === host) {
      setPreviewingHost(null)
      return
    }

    const name = host === 'ana' ? host1Name : host2Name
    const sampleText =
      host === 'ana'
        ? `Olá! Eu sou a ${name}, e vou guiar você pelos tópicos mais importantes deste episódio!`
        : `Fala aí! Eu sou o ${name}, e vou trazer os exemplos práticos para o seu dia a dia!`

    const utterance = new SpeechSynthesisUtterance(sampleText)
    utterance.lang = 'pt-BR'
    utterance.rate = 1.05

    const voices = window.speechSynthesis.getVoices()
    const ptVoices = voices.filter((v) => v.lang.includes('pt') || v.lang.includes('PT'))
    if (host === 'ana') {
      utterance.pitch = 1.15
      const femaleVoice =
        ptVoices.find(
          (v) =>
            v.name.toLowerCase().includes('female') ||
            v.name.toLowerCase().includes('maria') ||
            v.name.toLowerCase().includes('francisca') ||
            v.name.toLowerCase().includes('luciana') ||
            v.name.toLowerCase().includes('google'),
        ) || ptVoices[0]
      if (femaleVoice) utterance.voice = femaleVoice
    } else {
      utterance.pitch = 0.95
      const maleVoice =
        ptVoices.find(
          (v) =>
            v.name.toLowerCase().includes('male') ||
            v.name.toLowerCase().includes('antonio') ||
            v.name.toLowerCase().includes('felipe') ||
            v.name.toLowerCase().includes('daniel'),
        ) ||
        ptVoices[1] ||
        ptVoices[0]
      if (maleVoice) utterance.voice = maleVoice
    }

    setPreviewingHost(host)
    utterance.onend = () => setPreviewingHost(null)
    utterance.onerror = () => setPreviewingHost(null)

    window.speechSynthesis.speak(utterance)
  }

  // Ação principal: "Gerar script com IA" (Passo 1 -> Passo 2)
  const handleGenerateScriptWithAI = async () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsPlaying(false)
    setCurrentLineIndex(null)
    setLoading(true)

    try {
      const res = await generateMagicCastScript({
        course_slug: courseSlug,
        course_title: courseTitle,
        module_title: moduleTitle,
        tone,
        duration_minutes: estimatedDuration,
        host_ana_name: host1Name,
        host_ana_voice: host1Voice,
        host_pedro_name: host2Name,
        host_pedro_voice: host2Voice,
        output_type: selectedOutputType,
      })

      if (res.success && res.script) {
        setScriptData(res.script)
        setCurrentStep('editor')
        const opt = OUTPUT_OPTIONS.find((o) => o.type === selectedOutputType)
        toast({
          title: `✨ ${opt?.label || 'Conteúdo'} Gerado com Sucesso!`,
          description: `Formato ${opt?.label} estruturado a partir de ${courseTitle}.`,
        })
      }
    } catch (err: any) {
      console.error('Erro ao gerar MagicCast:', err)
      toast({
        title: 'Erro ao gerar',
        description: err.message || 'Falha ao processar IA. Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // Enviar estrutura de mapa mental direto para o mapa mental do curso
  const handleSendToMindMap = async () => {
    if (!scriptData) return
    try {
      await saveCourseMindMap({
        course_slug: courseSlug,
        course_title: courseTitle,
        title: scriptData.title,
        central_node: {
          id: 'root',
          title: courseTitle,
          type: 'central',
          summary: `Gerado automaticamente via MagicCast a partir do conteúdo de ${moduleTitle || 'Módulo Principal'}.`,
        },
        nodes: scriptData.dialogue.map((line, idx) => ({
          id: `concept-${idx + 1}`,
          title: line.text.split(/[:\n—]/)[0]?.slice(0, 40) || `Tópico ${idx + 1}`,
          type: 'concept' as const,
          parentId: 'root',
          sourceModule: moduleTitle || courseTitle,
          summary: line.text,
          details: [
            {
              id: `detail-${idx + 1}-1`,
              title: `Execução prática de ${line.speaker}`,
              type: 'detail' as const,
              parentId: `concept-${idx + 1}`,
              sourceModule: moduleTitle,
              summary: line.text,
            },
          ],
        })),
      })
      toast({
        title: '🧠 Enviado para o Mapa Mental!',
        description: 'Estrutura sincronizada com sucesso no mapa interativo deste curso.',
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao enviar',
        description: 'Falha ao sincronizar com o mapa mental.',
        variant: 'destructive',
      })
    }
  }

  // Publicar post direto no feed da comunidade
  const handlePublishToFeed = async () => {
    if (!scriptData) return
    try {
      const fullContent = scriptData.dialogue.map((l) => `${l.text}`).join('\n\n')
      await createPost(
        `🎙️ **${scriptData.title}**\n\n${fullContent}\n\n*Gerado com IA via MagicCast na Sala de Aula.*`,
      )
      toast({
        title: '📢 Publicado no Feed!',
        description: 'Seu resumo do MagicCast já está visível para a comunidade.',
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao publicar',
        description: 'Não foi possível enviar o post para a comunidade.',
        variant: 'destructive',
      })
    }
  }

  // Copiar todo o conteúdo gerado para a área de transferência
  const handleCopyAll = () => {
    if (!scriptData) return
    const text = scriptData.dialogue.map((l) => `${l.speaker}: ${l.text}`).join('\n\n')
    void navigator.clipboard?.writeText(text)
    toast({
      title: '📋 Copiado!',
      description: 'Conteúdo copiado para a área de transferência.',
    })
  }

  // Salvar script no banco (PocketBase coleção magic_casts)
  const handleSaveScript = async () => {
    if (!scriptData) return
    setSaving(true)
    try {
      const result = await saveMagicCastScript({
        course_slug: courseSlug,
        course_title: courseTitle,
        title: scriptData.title,
        hosts: scriptData.hosts,
        dialogue: scriptData.dialogue,
        audio_url: scriptData.audio_url,
        audio_status: 'pronto',
        duration_seconds: estimatedDuration * 60,
      })
      toast({
        title: '💾 Script Salvo!',
        description: result.message || 'Roteiro gravado com sucesso no banco de dados.',
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err.message || 'Falha ao persistir script no banco de dados.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // Reproduzir falas sequencialmente (compatível com mobile e desktop)
  const playDialogueLineSequentially = (
    index: number,
    voiceAna: SpeechSynthesisVoice | null,
    voicePedro: SpeechSynthesisVoice | null,
  ) => {
    if (!scriptData || index >= scriptData.dialogue.length) {
      setIsPlaying(false)
      setCurrentLineIndex(null)
      setAudioProgress(100)
      return
    }

    const line = scriptData.dialogue[index]
    setCurrentLineIndex(index)
    setAudioProgress(Math.round(((index + 1) / scriptData.dialogue.length) * 100))

    const utterance = new SpeechSynthesisUtterance(line.text)
    utterance.lang = 'pt-BR'
    utterance.rate = 1.05

    const isAna =
      line.speaker.toLowerCase().includes(host1Name.toLowerCase()) ||
      line.speaker.toLowerCase().includes('ana') ||
      line.avatar === host1Name[0] ||
      line.avatar === 'A'

    if (isAna) {
      utterance.pitch = 1.15
      if (voiceAna) utterance.voice = voiceAna
    } else {
      utterance.pitch = 0.95
      if (voicePedro) utterance.voice = voicePedro
    }

    utterance.onend = () => {
      playDialogueLineSequentially(index + 1, voiceAna, voicePedro)
    }

    utterance.onerror = () => {
      playDialogueLineSequentially(index + 1, voiceAna, voicePedro)
    }

    window.speechSynthesis.speak(utterance)
  }

  const handleGenerateAndPlayAudio = async () => {
    if (!scriptData || scriptData.dialogue.length === 0) return

    if (isPlaying) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setIsPlaying(false)
      return
    }

    setGeneratingAudio(true)

    // Helper interno para iniciar reprodução sem chance de quebra no mobile
    const startSpeechPlayback = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
        const voices = window.speechSynthesis.getVoices()
        const ptVoices = voices.filter((v) => v.lang.includes('pt') || v.lang.includes('PT'))
        const voiceAna =
          ptVoices.find(
            (v) =>
              v.name.toLowerCase().includes('female') ||
              v.name.toLowerCase().includes('maria') ||
              v.name.toLowerCase().includes('francisca') ||
              v.name.toLowerCase().includes('luciana') ||
              v.name.toLowerCase().includes('google') ||
              v.name.toLowerCase().includes('vitória'),
          ) ||
          ptVoices[0] ||
          null

        const voicePedro =
          ptVoices.find(
            (v) =>
              v.name.toLowerCase().includes('male') ||
              v.name.toLowerCase().includes('antonio') ||
              v.name.toLowerCase().includes('felipe') ||
              v.name.toLowerCase().includes('daniel') ||
              v.name.toLowerCase().includes('ricardo'),
          ) ||
          ptVoices[1] ||
          ptVoices[0] ||
          null

        setIsPlaying(true)
        playDialogueLineSequentially(0, voiceAna, voicePedro)

        toast({
          title: '🎧 Áudio Iniciado!',
          description: `Reproduzindo ${scriptData.dialogue.length} falas do MagicCast com narração em português.`,
        })
      } else {
        toast({
          title: 'Roteiro estruturado',
          description: 'Áudio preparado. Este navegador não suporta sintetizador local de voz.',
        })
      }
    }

    try {
      await generateMagicCastAudio({
        dialogue: scriptData.dialogue,
        course_title: courseTitle,
      })
      startSpeechPlayback()
    } catch (err: any) {
      console.warn('Backend TTS indisponível, iniciando fallback imediato Web Speech API:', err)
      // Fallback imediato: NUNCA exibe erro ao usuário quando há fallback viável
      startSpeechPlayback()
    } finally {
      setGeneratingAudio(false)
    }
  }

  const handleUpdateLineText = (lineId: string, newText: string) => {
    if (!scriptData) return
    setScriptData({
      ...scriptData,
      dialogue: scriptData.dialogue.map((item) =>
        item.id === lineId ? { ...item, text: newText } : item,
      ),
    })
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6 animate-in fade-in"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] bg-card rounded-3xl border border-violet-200/80 dark:border-violet-900/60 shadow-2xl flex flex-col overflow-hidden">
        {/* Cabeçalho MagicCast fiel ao padrão clean roxo/violeta */}
        <div className="pt-5 pb-4 px-6 text-center relative border-b border-violet-100 dark:border-violet-900/40">
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="absolute top-4 right-4 rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </Button>

          <div className="inline-flex items-center gap-2 mb-1">
            <span className="w-9 h-9 rounded-2xl bg-violet-600 flex items-center justify-center text-white shadow-xs">
              <Radio className="w-5 h-5" />
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              MagicCast Studio
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {currentStep === 'config'
              ? 'Escolha o formato e transforme o conteúdo da aula com IA'
              : 'Revise e edite o script do MagicCast'}
          </p>

          {isPlaying && (
            <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-purple-600 to-indigo-600 h-full transition-all duration-300"
                style={{ width: `${audioProgress}%` }}
              />
            </div>
          )}
        </div>

        {/* ==================================================================== */}
        {/* PASSO 1: TELA DE SELEÇÃO E CONFIGURAÇÃO (fiel ao print do usuário)   */}
        {/* ==================================================================== */}
        {currentStep === 'config' && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Box Curso Selecionado */}
            <div className="p-3.5 rounded-2xl border border-violet-200/70 dark:border-violet-900/40 bg-muted/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0 font-bold">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                    Origem do Conteúdo
                  </span>
                  <span className="text-xs sm:text-sm font-black text-foreground truncate block">
                    {courseTitle || 'Novo Curso'} {moduleTitle ? `· ${moduleTitle}` : ''}
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300 shrink-0">
                IA Ativa
              </span>
            </div>

            {/* Galeria de Opções do MagicCast */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-black text-foreground">
                  Tipo de Saída / Formato MagicCast
                </Label>
                <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
                  {OUTPUT_OPTIONS.length} formatos disponíveis
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {OUTPUT_OPTIONS.map((opt) => {
                  const isSelected = selectedOutputType === opt.type
                  return (
                    <button
                      key={opt.type}
                      type="button"
                      onClick={() => setSelectedOutputType(opt.type)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between relative ${
                        isSelected
                          ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/60 ring-2 ring-violet-500/30 shadow-xs'
                          : 'border-border/60 hover:border-violet-300 dark:hover:border-violet-800 bg-card'
                      }`}
                    >
                      {opt.badge && (
                        <span className="absolute top-2 right-2 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-200">
                          {opt.badge}
                        </span>
                      )}
                      <div>
                        <span className="text-xl block mb-1">{opt.icon}</span>
                        <h4 className="text-xs font-black text-foreground leading-tight">
                          {opt.label}
                        </h4>
                        <p className="text-[10px] text-muted-foreground leading-snug mt-1 line-clamp-2">
                          {opt.description}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Tom da conversa (Descontraído / Formal / Educativo) */}
            <div className="space-y-2">
              <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Tom da conversa
              </Label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setTone('descontraido')}
                  className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    tone === 'descontraido'
                      ? 'border-violet-600 bg-violet-50/80 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 ring-1 ring-violet-600'
                      : 'border-border/60 hover:border-border text-foreground bg-card'
                  }`}
                >
                  <span className="text-base">😁</span>
                  <span>Descontraído</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTone('formal')}
                  className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    tone === 'formal'
                      ? 'border-violet-600 bg-violet-50/80 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 ring-1 ring-violet-600'
                      : 'border-border/60 hover:border-border text-foreground bg-card'
                  }`}
                >
                  <span className="text-base">👔</span>
                  <span>Formal</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTone('educativo')}
                  className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                    tone === 'educativo'
                      ? 'border-violet-600 bg-violet-50/80 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300 ring-1 ring-violet-600'
                      : 'border-border/60 hover:border-border text-foreground bg-card'
                  }`}
                >
                  <span className="text-base">📚</span>
                  <span>Educativo</span>
                </button>
              </div>
            </div>

            {/* Duração estimada (Slider de 5 a 15 min) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Duração estimada: {estimatedDuration} min
                </Label>
              </div>
              <Slider
                value={[estimatedDuration]}
                min={5}
                max={15}
                step={1}
                onValueChange={(val) => setEstimatedDuration(val[0] || 10)}
                className="py-1"
              />
              <div className="flex justify-between text-[11px] text-slate-400 font-medium px-0.5">
                <span>5 min</span>
                <span>10 min</span>
                <span>15 min</span>
              </div>
            </div>

            {/* Configurações avançadas (Apresentadores, vozes e prévia) */}
            <div className="rounded-2xl border border-purple-200 dark:border-purple-900/60 overflow-hidden bg-white dark:bg-slate-950">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full p-3.5 flex items-center justify-between text-left hover:bg-purple-50/30 dark:hover:bg-purple-950/20 transition-colors border-l-4 border-purple-600"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-purple-700 dark:text-purple-300">
                  <Sliders className="w-4 h-4" />
                  <span>Configurações avançadas</span>
                </div>
                {showAdvanced ? (
                  <ChevronUp className="w-4 h-4 text-purple-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-purple-600" />
                )}
              </button>

              {showAdvanced && (
                <div className="p-4 pt-1 space-y-4 border-t border-slate-100 dark:border-slate-800/80 bg-purple-50/20 dark:bg-purple-950/10">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Apresentadores
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Personalize o nome e a voz de cada apresentador. Clique em ▶ para ouvir uma
                      prévia.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Apresentadora (Ana) */}
                    <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-purple-600">
                          <User className="w-3.5 h-3.5" />
                          <span>Apresentadora</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreviewVoice('ana')}
                          className="h-6 px-2 text-[10px] text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 rounded-lg gap-1"
                          title="Ouvir prévia de voz"
                        >
                          {previewingHost === 'ana' ? (
                            <Volume2 className="w-3 h-3 animate-pulse text-purple-600" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span>Prévia</span>
                        </Button>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] text-slate-500">Nome</Label>
                        <Input
                          value={host1Name}
                          onChange={(e) => setHost1Name(e.target.value)}
                          className="h-8 text-xs rounded-xl"
                          placeholder="Ana"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] text-slate-500">Voz</Label>
                        <Select value={host1Voice} onValueChange={setHost1Voice}>
                          <SelectTrigger className="h-8 text-xs rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {AVAILABLE_VOICES.filter((v) => v.gender === 'female').map((v) => (
                              <SelectItem key={v.id} value={v.id} className="text-xs">
                                {v.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* Apresentador (Pedro) */}
                    <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                          <Mic className="w-3.5 h-3.5" />
                          <span>Apresentador</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreviewVoice('pedro')}
                          className="h-6 px-2 text-[10px] text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-lg gap-1"
                          title="Ouvir prévia de voz"
                        >
                          {previewingHost === 'pedro' ? (
                            <Volume2 className="w-3 h-3 animate-pulse text-indigo-600" />
                          ) : (
                            <Play className="w-3 h-3 fill-current" />
                          )}
                          <span>Prévia</span>
                        </Button>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] text-slate-500">Nome</Label>
                        <Input
                          value={host2Name}
                          onChange={(e) => setHost2Name(e.target.value)}
                          className="h-8 text-xs rounded-xl"
                          placeholder="Pedro"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] text-slate-500">Voz</Label>
                        <Select value={host2Voice} onValueChange={setHost2Voice}>
                          <SelectTrigger className="h-8 text-xs rounded-xl">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {AVAILABLE_VOICES.filter((v) => v.gender === 'male').map((v) => (
                              <SelectItem key={v.id} value={v.id} className="text-xs">
                                {v.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Se já tiver script prévio em cache, opção rápida de abrir direto */}
            {scriptData && scriptData.dialogue.length > 0 && (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-purple-50/70 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-xs">
                <div className="flex items-center gap-2 text-purple-800 dark:text-purple-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-purple-600" />
                  <span>Script prévio já disponível ({scriptData.dialogue.length} falas)</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentStep('editor')}
                  className="h-7 text-xs rounded-lg border-purple-300 text-purple-700 dark:text-purple-300"
                >
                  Abrir Roteiro
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Botão de Ação do Passo 1: "✨ Gerar script com IA" */}
        {currentStep === 'config' && (
          <div className="p-4 sm:p-5 border-t border-border/50 bg-muted/20">
            <Button
              onClick={handleGenerateScriptWithAI}
              disabled={loading}
              className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-2xl py-3 font-black text-sm gap-2 shadow-xs transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    Gerando {OUTPUT_OPTIONS.find((o) => o.type === selectedOutputType)?.label} com
                    IA...
                  </span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>
                    Gerar {OUTPUT_OPTIONS.find((o) => o.type === selectedOutputType)?.label} com IA
                  </span>
                </>
              )}
            </Button>
          </div>
        )}

        {/* ==================================================================== */}
        {/* PASSO 2: REVISÃO DO SCRIPT, EDIÇÃO E GERAÇÃO DE ÁUDIO               */}
        {/* ==================================================================== */}
        {currentStep === 'editor' && (
          <>
            <div
              ref={dialogScrollRef}
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4"
              style={{ minHeight: '340px' }}
            >
              {loading && (
                <div className="py-20 flex flex-col items-center justify-center text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-purple-600 mb-3" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Sintetizando novo diálogo com IA...
                  </p>
                </div>
              )}

              {!loading &&
                scriptData?.dialogue &&
                scriptData.dialogue.map((line, idx) => {
                  const isAna =
                    line.speaker.toLowerCase().includes(host1Name.toLowerCase()) ||
                    line.speaker.toLowerCase().includes('ana') ||
                    line.avatar === host1Name[0] ||
                    line.avatar === 'A'
                  const isCurrentlySpeaking = currentLineIndex === idx

                  return (
                    <div
                      key={line.id || `line-${idx}`}
                      className={`flex items-start gap-3 transition-all duration-200 ${
                        isAna ? 'flex-row' : 'flex-row-reverse'
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm shrink-0 ${
                          isAna ? 'bg-purple-600' : 'bg-indigo-600'
                        } ${isCurrentlySpeaking ? 'ring-4 ring-purple-300 animate-pulse' : ''}`}
                      >
                        {line.avatar || (isAna ? host1Name[0] : host2Name[0])}
                      </div>

                      <div
                        className={`flex flex-col max-w-[82%] sm:max-w-[85%] ${
                          isAna ? 'items-start' : 'items-end'
                        }`}
                      >
                        <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 mb-1 px-1">
                          {line.speaker}
                        </span>

                        <div
                          className={`rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed transition-all duration-150 ${
                            isAna
                              ? 'bg-purple-50/90 dark:bg-purple-950/40 text-slate-800 dark:text-slate-200 rounded-tl-sm border border-purple-100/80 dark:border-purple-900/50'
                              : 'bg-indigo-50/70 dark:bg-indigo-950/40 text-slate-800 dark:text-slate-200 rounded-tr-sm border border-indigo-100/60 dark:border-indigo-900/40'
                          } ${
                            isCurrentlySpeaking
                              ? 'ring-2 ring-purple-500 shadow-md bg-purple-100 dark:bg-purple-900/60'
                              : ''
                          }`}
                        >
                          <textarea
                            value={line.text}
                            onChange={(e) => handleUpdateLineText(line.id, e.target.value)}
                            rows={Math.max(2, Math.ceil(line.text.length / 55))}
                            className="w-full bg-transparent resize-none focus:outline-none focus:ring-0 text-slate-800 dark:text-slate-100"
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}

              <div className="h-4" />
            </div>

            {/* Ações Especiais de Integração (Enviar para Mapa Mental / Publicar no Feed / Copiar) */}
            <div className="px-6 py-2.5 bg-muted/40 border-t border-border/50 flex items-center justify-between gap-2 flex-wrap text-xs">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyAll}
                  className="h-8 px-2.5 text-xs font-bold rounded-xl gap-1.5"
                  title="Copiar todo o conteúdo gerado"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copiar Tudo
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handlePublishToFeed}
                  className="h-8 px-2.5 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-950/60 rounded-xl gap-1.5"
                  title="Publicar resumo no Feed da Comunidade"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Postar no Feed
                </Button>
              </div>

              {(selectedOutputType === 'mapa_mental' ||
                scriptData?.output_type === 'mapa_mental') && (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSendToMindMap}
                  className="h-8 px-3 text-xs font-black rounded-xl bg-violet-600 hover:bg-violet-700 text-white gap-1.5 shadow-xs"
                >
                  <Brain className="h-3.5 w-3.5" />
                  Enviar ao Mapa Mental da Aula
                </Button>
              )}
            </div>

            {/* Rodapé com Salvar Script, Gerar Áudio, Voltar e Novo MagicCast */}
            <div className="p-4 sm:p-5 border-t border-border/50 bg-card space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  onClick={handleSaveScript}
                  disabled={saving || loading || !scriptData}
                  className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-xl py-2.5 font-bold text-xs sm:text-sm gap-2 shadow-xs"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Salvar Roteiro
                </Button>

                <Button
                  onClick={handleGenerateAndPlayAudio}
                  disabled={generatingAudio || loading || !scriptData}
                  className="w-full bg-violet-950 hover:bg-violet-900 text-white dark:bg-violet-800 dark:hover:bg-violet-700 rounded-xl py-2.5 font-bold text-xs sm:text-sm gap-2 shadow-xs"
                >
                  {generatingAudio ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-4 h-4 fill-white" />
                  ) : (
                    <Headphones className="w-4 h-4" />
                  )}
                  {isPlaying ? 'Pausar áudio' : 'Ouvir / Gerar áudio'}
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep('config')}
                  className="w-full rounded-xl py-2.5 text-xs sm:text-sm font-bold border-border/70 hover:bg-muted"
                >
                  Trocar formato ou tom
                </Button>

                <Button
                  variant="outline"
                  onClick={handleGenerateScriptWithAI}
                  disabled={loading}
                  className="w-full rounded-xl py-2.5 text-xs sm:text-sm font-bold border-border/70 hover:bg-muted gap-2"
                >
                  <RotateCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  Regenerar Conteúdo
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
