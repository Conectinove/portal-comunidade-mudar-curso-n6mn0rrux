import React, { useState } from 'react'
import {
  Sparkles,
  Image as ImageIcon,
  HelpCircle,
  FileText,
  BookOpen,
  Video,
  CheckSquare,
  Briefcase,
  GitFork,
  Mic,
  Loader2,
  RefreshCw,
  Plus,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { generateTurboLessonContent } from '@/services/community'
import { generateMagicSvgImage, svgToDataUrl } from '@/lib/magicImageSvgEngine'
import { generateProceduralImage } from '@/lib/proceduralImageGenerator'
import { MagicAuthorBlock } from '@/types/community'

export interface MagicAuthorAiStudioProps {
  moduleTitle: string
  moduleDescription?: string
  onInsertBlocks: (blocks: Omit<MagicAuthorBlock, 'id'>[]) => void
}

export type AiGeneratorType =
  | 'image'
  | 'quiz'
  | 'summary'
  | 'glossary'
  | 'video_script'
  | 'exercises'
  | 'case_study'
  | 'mindmap'
  | 'tts_script'

interface GeneratorOption {
  id: AiGeneratorType
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const GENERATOR_OPTIONS: GeneratorOption[] = [
  {
    id: 'image',
    title: 'Imagens Didáticas por IA',
    description: 'Capas ilustradas, diagramas de etapas, esquemas didáticos e banners violeta',
    icon: ImageIcon,
    badge: 'DESTAQUE',
  },
  {
    id: 'quiz',
    title: 'Quiz a partir da Lição',
    description: 'Questões de múltipla escolha com gabarito justificado e pontuação',
    icon: HelpCircle,
  },
  {
    id: 'summary',
    title: 'Resumo Executivo',
    description: 'Síntese de alto impacto dos conceitos centrais para revisão rápida',
    icon: FileText,
  },
  {
    id: 'glossary',
    title: 'Glossário de Termos',
    description: 'Dicionário dos termos técnicos e jargões do módulo com definições claras',
    icon: BookOpen,
  },
  {
    id: 'video_script',
    title: 'Roteiro de Vídeo-aula',
    description: 'Estrutura com gancho inicial, tempos de tela, demonstração e fechamento',
    icon: Video,
  },
  {
    id: 'exercises',
    title: 'Exercícios Práticos com Gabarito',
    description: 'Atividades guiadas passo a passo com critérios de correção auditáveis',
    icon: CheckSquare,
  },
  {
    id: 'case_study',
    title: 'Estudo de Caso de Mercado',
    description: 'Situação-problema real, diagnóstico, plano de ação e lições aprendidas',
    icon: Briefcase,
  },
  {
    id: 'mindmap',
    title: 'Mapa Mental Estruturado',
    description: 'Organização hierárquica em árvore com ramificações e conceitos-chave',
    icon: GitFork,
  },
  {
    id: 'tts_script',
    title: 'Script de Narração (TTS-Ready)',
    description: 'Texto otimizado com pontuação respirada para locução ou voz sintética',
    icon: Mic,
  },
]

export function MagicAuthorAiStudio({
  moduleTitle,
  moduleDescription = '',
  onInsertBlocks,
}: MagicAuthorAiStudioProps) {
  const [selectedGenerator, setSelectedGenerator] = useState<AiGeneratorType>('image')
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  // Estados específicos para geração de imagens
  const [imageStyle, setImageStyle] = useState<'cover' | 'diagram' | 'illustration' | 'banner'>(
    'cover',
  )
  const [imageEngine, setImageEngine] = useState<'svg' | 'procedural' | 'upload'>('svg')
  const [generatedPreviewUrl, setGeneratedPreviewUrl] = useState<string | null>(null)
  const [generatedBlocksBuffer, setGeneratedBlocksBuffer] = useState<
    Omit<MagicAuthorBlock, 'id'>[] | null
  >(null)

  // Upload local de imagem para biblioteca rápida
  const handleUploadLocalImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      setGeneratedPreviewUrl(dataUrl)
      setGeneratedBlocksBuffer([
        {
          type: 'image',
          url: dataUrl,
          caption: file.name.replace(/\.[^.]+$/, ''),
        },
      ])
      toast.success('Imagem carregada na biblioteca!')
    }
    reader.readAsDataURL(file)
  }

  // Ação de Geração
  const handleRunGenerator = async () => {
    setIsGenerating(true)
    setGeneratedBlocksBuffer(null)
    setGeneratedPreviewUrl(null)

    const effectivePrompt = prompt.trim() || `${moduleTitle} - ${moduleDescription}`

    try {
      if (selectedGenerator === 'image') {
        // Geração de imagem: SVG ilustrativo paramétrico ou procedural
        if (imageEngine === 'svg') {
          const svgCode = generateMagicSvgImage({
            title: prompt.trim() || moduleTitle,
            subtitle: moduleDescription || 'Capacitação prática no Método Conectinove',
            style: imageStyle,
            badge: imageStyle === 'cover' ? 'Capa da Lição' : 'Diagrama Didático',
          })
          const dataUrl = svgToDataUrl(svgCode)
          setGeneratedPreviewUrl(dataUrl)
          setGeneratedBlocksBuffer([
            {
              type: 'ai_image',
              imageStyle,
              imagePrompt: effectivePrompt,
              imageSvg: svgCode,
              url: dataUrl,
              caption: `${imageStyle.toUpperCase()}: ${prompt.trim() || moduleTitle}`,
            },
          ])
          toast.success('Imagem ilustrativa gerada com sucesso!')
        } else if (imageEngine === 'procedural') {
          const res = await generateProceduralImage({
            theme: effectivePrompt,
            footer: 'Comunidade MudarCurso',
            width: 1280,
            height: 720,
          })
          setGeneratedPreviewUrl(res.dataUrl)
          setGeneratedBlocksBuffer([
            {
              type: 'image',
              url: res.dataUrl,
              caption: `Ilustração gerada por IA: ${effectivePrompt}`,
            },
          ])
          toast.success('Imagem procedural gerada com sucesso!')
        }
        return
      }

      // Outros 8 Geradores via IA
      let cType: 'aula_completa' | 'roteiro' | 'resumo' | 'quiz' | 'material' = 'aula_completa'
      if (selectedGenerator === 'quiz') cType = 'quiz'
      else if (selectedGenerator === 'summary') cType = 'resumo'
      else if (selectedGenerator === 'video_script') cType = 'roteiro'

      const contextMap: Record<AiGeneratorType, string> = {
        image: '',
        quiz: 'Gere 4 questões de múltipla escolha com 4 alternativas cada, destacando a correta e a justificativa prática.',
        summary:
          'Crie um resumo executivo com pontos principais, entregas essenciais e orientações de rotina.',
        glossary:
          'Crie um glossário com 6 a 8 termos técnicos fundamentais desta lição e suas definições em linguagem clara.',
        video_script:
          'Crie um roteiro de vídeo-aula com gancho, tela inicial, passo a passo prático e chamada para o laboratório.',
        exercises:
          'Elabore 3 exercícios práticos progressivos com enunciado claro e critérios de validação/gabarito.',
        case_study:
          'Elabore um estudo de caso real com contextualização, desafio de mercado, solução aplicada e reflexão.',
        mindmap:
          'Elabore um mapa mental estruturado em ramificações hierárquicas principais e sub-tópicos de fixação.',
        tts_script:
          'Crie um script de narração contínua otimizado para fala natural (TTS), pontuação pausada e tom motivador.',
      }

      const res = await generateTurboLessonContent({
        lesson_title: `${moduleTitle}: ${effectivePrompt}`,
        content_type: cType,
        additional_context: contextMap[selectedGenerator] || effectivePrompt,
      })

      const raw = res.content || ''
      const newBlocks: Omit<MagicAuthorBlock, 'id'>[] = []

      if (selectedGenerator === 'quiz' && res.quiz_config?.questions) {
        newBlocks.push({
          type: 'heading',
          level: 2,
          title: `Quiz de Avaliação: ${moduleTitle}`,
          subtitle: 'Teste seus conhecimentos sobre as técnicas apresentadas.',
        })
        newBlocks.push({
          type: 'quiz',
          quizTitle: `Quiz da Aula: ${moduleTitle}`,
          quizXpReward: 50,
          quizQuestions: res.quiz_config.questions.map((q) => ({
            id: q.id,
            statement: q.statement,
            options: q.options,
            correct_option: q.correct_option,
            explanation: q.explanation,
          })),
        })
      } else if (selectedGenerator === 'mindmap') {
        newBlocks.push({
          type: 'heading',
          level: 2,
          title: `Mapa Mental: ${moduleTitle}`,
          subtitle: 'Visão sistêmica das competências trabalhadas.',
        })
        newBlocks.push({
          type: 'mindmap',
          title: moduleTitle,
          content: raw,
          mindmapNodes: [
            { id: 'root', label: moduleTitle, children: ['n1', 'n2', 'n3'] },
            { id: 'n1', label: '1. Fundamentos & Preparação' },
            { id: 'n2', label: '2. Aplicação Técnica Guiada' },
            { id: 'n3', label: '3. Ativo de Portfólio' },
          ],
        })
      } else if (selectedGenerator === 'exercises') {
        newBlocks.push({
          type: 'heading',
          level: 2,
          title: `Ficha de Exercícios: ${moduleTitle}`,
          subtitle: 'Prática orientada e validação de resultados.',
        })
        newBlocks.push({
          type: 'paragraph',
          content: raw,
        })
        newBlocks.push({
          type: 'task_list',
          title: 'Critérios de Conclusão do Exercício',
          taskItems: [
            { id: 'e1', text: 'Executar o passo a passo inicial do problema', completed: false },
            { id: 'e2', text: 'Conferir o checklist de consistência técnica', completed: false },
            { id: 'e3', text: 'Comparar com o gabarito oficial', completed: false },
          ],
        })
      } else {
        // Título + Parágrafo/Citação padrão
        const titleMap: Record<string, string> = {
          summary: 'Resumo Executivo',
          glossary: 'Glossário de Termos Técnicos',
          video_script: 'Roteiro de Vídeo-aula',
          case_study: 'Estudo de Caso Prático',
          tts_script: 'Script de Narração',
        }
        newBlocks.push({
          type: 'heading',
          level: 2,
          title: `${titleMap[selectedGenerator] || 'Conteúdo por IA'}: ${moduleTitle}`,
          subtitle: 'Gerado pelo assistente avançado de IA da comunidade.',
        })
        newBlocks.push({
          type: 'paragraph',
          content: raw,
        })
      }

      setGeneratedBlocksBuffer(newBlocks)
      toast.success('Conteúdo gerado pela IA com sucesso!')
    } catch (err: any) {
      console.error('Erro ao gerar com IA:', err)
      toast.error('Erro ao gerar conteúdo por IA. Tente novamente.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Inserir no editor
  const handleApplyToEditor = () => {
    if (!generatedBlocksBuffer || generatedBlocksBuffer.length === 0) return
    onInsertBlocks(generatedBlocksBuffer)
    toast.success(`${generatedBlocksBuffer.length} bloco(s) inserido(s) no editor!`)
    setGeneratedBlocksBuffer(null)
    setGeneratedPreviewUrl(null)
  }

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-violet-150 dark:border-violet-900/40">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <span className="p-2 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </span>
            <span>Estúdio de Geração Avançada por IA</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Gere recursos didáticos completos para &quot;{moduleTitle}&quot; incluindo imagens
            ilustrativas, quizzes, roteiros e mapas.
          </p>
        </div>
      </div>

      {/* Grid de Seleção de Ferramenta */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-2.5">
        {GENERATOR_OPTIONS.map((opt) => {
          const Icon = opt.icon
          const isSelected = selectedGenerator === opt.id
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setSelectedGenerator(opt.id)
                setGeneratedBlocksBuffer(null)
                setGeneratedPreviewUrl(null)
              }}
              className={`p-3.5 rounded-2xl text-left border transition-all flex flex-col justify-between space-y-2 select-none ${
                isSelected
                  ? 'border-violet-600 bg-violet-50/90 dark:bg-violet-950/40 shadow-sm ring-2 ring-violet-500/30'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-300 dark:hover:border-violet-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`h-8 w-8 rounded-xl flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-violet-600 text-white shadow-2xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                {opt.badge && (
                  <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300">
                    {opt.badge}
                  </span>
                )}
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                  {opt.title}
                </h4>
                <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                  {opt.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Painel Configurador e de Geração da Ferramenta Selecionada */}
      <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-sm">
        {/* Caso especial: Imagens */}
        {selectedGenerator === 'image' ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-violet-600" />
                  <span>Gerador de Imagens Didáticas</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Gere capas, esquemas ou banners com identidade violeta ou suba uma mídia local.
                </p>
              </div>

              {/* Seletor de Motor de Imagem */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setImageEngine('svg')}
                  className={`px-3 py-1 rounded-lg transition ${
                    imageEngine === 'svg'
                      ? 'bg-violet-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  SVG Ilustrativo
                </button>
                <button
                  type="button"
                  onClick={() => setImageEngine('procedural')}
                  className={`px-3 py-1 rounded-lg transition ${
                    imageEngine === 'procedural'
                      ? 'bg-violet-600 text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                  }`}
                >
                  Procedural (Canvas)
                </button>
                <label className="cursor-pointer px-3 py-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1 transition">
                  <Upload className="h-3 w-3" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadLocalImage}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            {/* Estilo da Imagem (Capa / Diagrama / Ilustração / Banner) */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Tipo de Imagem:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'cover', label: 'Capa da Lição', desc: 'Gradiente + Título + Badges' },
                  { id: 'diagram', label: 'Diagrama Didático', desc: 'Fluxo 3 Passos Conectinove' },
                  {
                    id: 'illustration',
                    label: 'Ilustração de Conceito',
                    desc: 'Card flutuante didático',
                  },
                  {
                    id: 'banner',
                    label: 'Banner Panorâmico',
                    desc: 'Faixa horizontal de destaque',
                  },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setImageStyle(s.id as any)}
                    className={`p-2.5 rounded-xl border text-left transition select-none ${
                      imageStyle === s.id
                        ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/50 text-violet-950 dark:text-violet-200 font-bold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-bold">{s.label}</p>
                    <p className="text-[10px] text-muted-foreground">{s.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt ou Texto da Imagem */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Título ou tema principal a ser renderizado na imagem:
              </label>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={`Ex: ${moduleTitle} (deixe em branco para usar o título do módulo)`}
                rows={2}
                className="text-xs rounded-xl"
              />
            </div>
          </div>
        ) : (
          /* Outros Geradores de Texto/Conteúdo */
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-600" />
                <span>
                  Instrução adicional para{' '}
                  {GENERATOR_OPTIONS.find((g) => g.id === selectedGenerator)?.title}
                </span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Módulo ativo: &quot;{moduleTitle}&quot;. Você pode direcionar o foco ou detalhar o
                escopo desejado.
              </p>
            </div>
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ex: Foque nos erros mais comuns cometidos por iniciantes e inclua exemplos práticos de rotina..."
              rows={3}
              className="text-xs rounded-xl"
            />
          </div>
        )}

        {/* Botão de Disparo da Geração */}
        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            disabled={isGenerating}
            onClick={handleRunGenerator}
            className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 hover:opacity-95 text-white font-black text-xs px-5 rounded-xl shadow-md gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Gerando com IA...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-pink-200" />
                <span>Gerar Agora</span>
              </>
            )}
          </Button>

          {generatedBlocksBuffer && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              ✓ Resultado pronto para aplicação
            </span>
          )}
        </div>

        {/* Pré-visualização do Resultado Gerado */}
        {generatedPreviewUrl && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3 animate-in fade-in">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Pré-visualização da Imagem Gerada:
            </span>
            <div className="rounded-2xl overflow-hidden border border-violet-200 dark:border-violet-900/60 bg-black/5 dark:bg-black/40 max-h-80 flex items-center justify-center p-2">
              <img
                src={generatedPreviewUrl}
                alt="Pré-visualização da imagem"
                className="max-h-72 w-auto object-contain rounded-xl shadow-md"
              />
            </div>
          </div>
        )}

        {/* Pré-visualização de texto gerado */}
        {generatedBlocksBuffer && selectedGenerator !== 'image' && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 animate-in fade-in">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
              Blocos Gerados Prontos:
            </span>
            <div className="max-h-60 overflow-y-auto rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed text-slate-800 dark:text-slate-200 space-y-2">
              {generatedBlocksBuffer.map((b, idx) => (
                <div
                  key={idx}
                  className="pb-2 border-b border-slate-200/60 dark:border-slate-700 last:border-none"
                >
                  {b.title && (
                    <h5 className="font-black text-violet-700 dark:text-violet-300">{b.title}</h5>
                  )}
                  {b.subtitle && <p className="text-[11px] text-muted-foreground">{b.subtitle}</p>}
                  {b.content && <p className="whitespace-pre-line mt-1">{b.content}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Ações Finais: Regenerar + Inserir no Editor */}
        {generatedBlocksBuffer && (
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleRunGenerator}
              disabled={isGenerating}
              className="text-xs font-bold rounded-xl border-slate-300 gap-1.5"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Regenerar</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApplyToEditor}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs px-4 rounded-xl shadow-md gap-1.5"
            >
              <Plus className="h-3.5 w-3.5 stroke-[3]" />
              <span>Inserir no Editor</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
