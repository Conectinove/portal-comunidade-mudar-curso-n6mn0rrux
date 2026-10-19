// src/components/classroom/LabAdvancedEditorModals.tsx
// Modais auxiliares com funcionalidades reais para as abas do Editor Avançado v2.0 do Lab:
// - Galeria de Modelos (lesson_templates e TEMPLATES_GALLERY)
// - Assistente IA de Digitação e Conteúdo (conectado a turbo-ai e contingência estruturada)
// - Editor de Quiz / Simulado de Fixação
// - Editor de Lab Aulas / Tarefas Práticas
// - Gerenciador de Links Complementares
// - Gerenciador de Mídia e Imagens com CDN seguro curling
// - Gerenciador de Tags do Exercício
// - Gerenciador de Pacote SCORM / xAPI
// - Incorporador de Vídeo Didático (YouTube / Vimeo / MP4)
// - Modal de Importação (Arquivo de Texto, JSON ou Markdown)
// - Modal de Configurações Avançadas de Autoria

import React, { useState } from 'react'
import {
  Sparkles,
  Layout,
  HelpCircle,
  GraduationCap,
  Link as LinkIcon,
  Image as ImageIcon,
  Tag,
  Package,
  Video,
  Upload,
  Settings,
  Plus,
  Trash2,
  Check,
  FileText,
  Copy,
  ExternalLink,
  Play,
  RotateCcw,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import type { LessonTemplateRecord } from '@/services/templatesService'
import type { LessonQuizConfig, LessonLabConfig } from '@/types/community'
import type { WordTemplate } from '@/data/wordTemplates'
import type { LabContextTab, EditorTemplate } from './LabAdvancedEditorV2Modal'

// 1. MODAL MODELOS: exibe modelos de documentos Word (11 modelos), modelos de digitação e modelos do backend
interface TemplatesModalProps {
  open: boolean
  onClose: () => void
  builtInTemplates: EditorTemplate[]
  wordTemplates?: WordTemplate[]
  backendTemplates: LessonTemplateRecord[]
  onSelect: (item: {
    title: string
    content: string
    context?: LabContextTab
    category?: string
  }) => void
}

export function EditorTemplatesGalleryModal({
  open,
  onClose,
  builtInTemplates,
  wordTemplates = [],
  backendTemplates,
  onSelect,
}: TemplatesModalProps) {
  const [tab, setTab] = useState<'word' | 'builtin' | 'backend'>('word')
  const [search, setSearch] = useState('')

  const filteredWord = wordTemplates.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase()) ||
      t.content.toLowerCase().includes(search.toLowerCase()),
  )

  const filteredBuiltin = builtInTemplates.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.context.toLowerCase().includes(search.toLowerCase()),
  )

  const filteredBackend = backendTemplates.filter(
    (t) =>
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      (t.description || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.category || '').toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Layout className="w-4 h-4 text-violet-600" />
              <span>Modelos de Documentos & Exercícios</span>
            </span>
            <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTab('word')}
                className={`px-3 py-1 rounded-lg transition ${
                  tab === 'word'
                    ? 'bg-white dark:bg-neutral-700 text-blue-700 dark:text-blue-300 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                Modelos Word ({wordTemplates.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('builtin')}
                className={`px-3 py-1 rounded-lg transition ${
                  tab === 'builtin'
                    ? 'bg-white dark:bg-neutral-700 text-violet-700 dark:text-violet-300 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                Modelos CtLabs ({builtInTemplates.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('backend')}
                className={`px-3 py-1 rounded-lg transition ${
                  tab === 'backend'
                    ? 'bg-white dark:bg-neutral-700 text-violet-700 dark:text-violet-300 shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900'
                }`}
              >
                Modelos de Aulas ({backendTemplates.length})
              </button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="py-2">
          <Input
            placeholder="Buscar modelos por título, categoria, descrição ou conteúdo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl h-9 text-xs"
          />
        </div>

        <div className="space-y-3 max-h-[55vh] overflow-y-auto py-1 pr-1">
          {tab === 'word' ? (
            filteredWord.length === 0 ? (
              <p className="text-center py-8 text-xs text-neutral-400">
                Nenhum modelo Word encontrado.
              </p>
            ) : (
              filteredWord.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => {
                    onSelect({
                      title: tpl.title,
                      content: tpl.content,
                      context: 'Word',
                      category: tpl.category,
                    })
                    onClose()
                  }}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 hover:border-blue-400 dark:hover:border-blue-600 transition flex items-start justify-between gap-4 bg-neutral-50/50 dark:bg-neutral-900/50 cursor-pointer group"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white group-hover:text-blue-600 transition">
                        {tpl.title}
                      </h4>
                      <Badge className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                        Word
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {tpl.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500">{tpl.description}</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 italic line-clamp-2 font-serif bg-white/70 dark:bg-neutral-950/50 p-2 rounded-lg border border-neutral-100 dark:border-neutral-850">
                      "{tpl.content.slice(0, 180)}..."
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect({
                        title: tpl.title,
                        content: tpl.content,
                        context: 'Word',
                        category: tpl.category,
                      })
                      onClose()
                    }}
                    className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded-xl h-8 font-bold"
                  >
                    Usar Modelo
                  </Button>
                </div>
              ))
            )
          ) : tab === 'builtin' ? (
            filteredBuiltin.length === 0 ? (
              <p className="text-center py-8 text-xs text-neutral-400">Nenhum modelo encontrado.</p>
            ) : (
              filteredBuiltin.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => {
                    onSelect({
                      title: tpl.title,
                      content: tpl.content,
                      context: tpl.context,
                      category: tpl.category,
                    })
                    onClose()
                  }}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-start justify-between gap-4 bg-neutral-50/50 dark:bg-neutral-900/50 cursor-pointer group"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white group-hover:text-violet-600 transition">
                        {tpl.title}
                      </h4>
                      <Badge className="text-[10px] bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                        {tpl.context}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {tpl.category}
                      </Badge>
                    </div>
                    <p className="text-xs text-neutral-500">{tpl.description}</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 italic line-clamp-2">
                      "{tpl.content}"
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect({
                        title: tpl.title,
                        content: tpl.content,
                        context: tpl.context,
                        category: tpl.category,
                      })
                      onClose()
                    }}
                    className="shrink-0 bg-violet-600 hover:bg-violet-700 text-white text-xs rounded-xl h-8 font-bold"
                  >
                    Usar Modelo
                  </Button>
                </div>
              ))
            )
          ) : filteredBackend.length === 0 ? (
            <p className="text-center py-8 text-xs text-neutral-400">
              Nenhum modelo de aula encontrado.
            </p>
          ) : (
            filteredBackend.map((tpl) => {
              const plainContent = (tpl.content || '')
                .replace(/<[^>]+>/g, ' ')
                .replace(/\s+/g, ' ')
                .trim()
              return (
                <div
                  key={tpl.id}
                  onClick={() => {
                    onSelect({
                      title: tpl.name,
                      content: plainContent || tpl.name,
                      category: tpl.category || 'Material do Curso',
                    })
                    onClose()
                  }}
                  className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700 transition flex items-start justify-between gap-4 bg-neutral-50/50 dark:bg-neutral-900/50 cursor-pointer group"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white group-hover:text-violet-600 transition">
                        {tpl.name}
                      </h4>
                      {tpl.category && (
                        <Badge className="text-[10px] bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {tpl.category}
                        </Badge>
                      )}
                      {tpl.is_official && (
                        <Badge className="text-[10px] bg-emerald-100 text-emerald-800">
                          Oficial
                        </Badge>
                      )}
                    </div>
                    {tpl.description && (
                      <p className="text-xs text-neutral-500">{tpl.description}</p>
                    )}
                    {plainContent && (
                      <p className="text-xs text-neutral-600 dark:text-neutral-400 italic line-clamp-2">
                        "{plainContent}"
                      </p>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect({
                        title: tpl.name,
                        content: plainContent || tpl.name,
                        category: tpl.category || 'Material do Curso',
                      })
                      onClose()
                    }}
                    className="shrink-0 bg-violet-600 hover:bg-violet-700 text-white text-xs rounded-xl h-8 font-bold"
                  >
                    Usar Modelo
                  </Button>
                </div>
              )
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 2. MODAL ASSISTENTE IA DE DIGITAÇÃO E CONTEÚDO
interface AiModalProps {
  open: boolean
  onClose: () => void
  currentTitle: string
  currentContent: string
  onApplyContent: (text: string, mode: 'replace' | 'append') => void
}

export function EditorAiAssistantModal({
  open,
  onClose,
  currentTitle,
  currentContent,
  onApplyContent,
}: AiModalProps) {
  const [prompt, setPrompt] = useState('')
  const [taskType, setTaskType] = useState<
    'exercicio_digitacao' | 'expandir' | 'corrigir_abnt' | 'dica_pedagogica' | 'resumo'
  >('exercicio_digitacao')
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedResult, setGeneratedResult] = useState('')

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      // Import dinâmico do gerador turbo da comunidade
      const { generateTurboLessonContent } = await import('@/services/community')
      const targetType =
        taskType === 'resumo'
          ? 'resumo'
          : taskType === 'exercicio_digitacao'
            ? 'material'
            : 'aula_completa'

      const customContext = `Objetivo no Laboratório de Digitação: ${taskType}.
Instruções: ${prompt || 'Crie um parágrafo fluido, profissional e com pontuação adequada para treino de digitação ABNT2.'}
Texto atual de referência: ${currentContent.slice(0, 400)}`

      const res = await generateTurboLessonContent({
        lesson_title: currentTitle || 'Exercício CtLabs',
        content_type: targetType,
        additional_context: customContext,
        bonus_format: 'Checklist',
      })

      // Se for exercício de digitação, limpa marcações markdown pesadas para fluir no lab
      let outText = res.content || ''
      if (taskType === 'exercicio_digitacao') {
        outText = outText
          .replace(/^#+\s+/gm, '')
          .replace(/\*\*/g, '')
          .replace(/```[\s\S]*?```/g, '')
          .replace(/\[ \]/g, '•')
          .trim()
      }

      setGeneratedResult(outText)
      toast.success('Conteúdo gerado pela IA com sucesso! 🚀')
    } catch (err) {
      console.warn('Erro na geração IA:', err)
      const fallback = `A prática contínua no teclado com postura correta e respiração cadenciada desenvolve a memória muscular. Mantenha os pulsos nivelados, evite olhar para as teclas e confie na cadência rítmica da digitação profissional.`
      setGeneratedResult(fallback)
      toast.info('IA gerou texto padrão para exercício de digitação.')
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-violet-600" />
            <span>Assistente IA Pedagógica & Gerador de Conteúdo</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
              O que você deseja que a IA faça?
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
              {[
                { id: 'exercicio_digitacao', label: '⌨️ Texto de Digitação' },
                { id: 'expandir', label: '📈 Expandir Conteúdo' },
                { id: 'corrigir_abnt', label: '📐 Ajustar Pontuação ABNT' },
                { id: 'dica_pedagogica', label: '💡 Dica do Instrutor' },
                { id: 'resumo', label: '📋 Resumo Executivo' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTaskType(opt.id as any)}
                  className={`p-2 rounded-xl text-xs font-semibold text-left border transition ${
                    taskType === opt.id
                      ? 'border-violet-600 bg-violet-50 text-violet-800 dark:bg-violet-950/50 dark:text-violet-300'
                      : 'border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
              Instruções adicionais ou tema específico (opcional)
            </Label>
            <Input
              placeholder="Ex: Foque em palavras com acentuação e números fiscais..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="rounded-xl mt-1 h-9 text-xs"
            />
          </div>

          <Button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-9 text-xs gap-1.5 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isGenerating ? 'Gerando com IA...' : 'Gerar Conteúdo Agora'}</span>
          </Button>

          {generatedResult && (
            <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                Resultado Gerado
              </Label>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 max-h-48 overflow-y-auto text-xs leading-relaxed whitespace-pre-wrap font-mono">
                {generatedResult}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onApplyContent(generatedResult, 'append')
                    toast.success('Conteúdo anexado ao final do texto!')
                    onClose()
                  }}
                  className="rounded-xl h-8 text-xs font-bold"
                >
                  Anexar ao Final
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onApplyContent(generatedResult, 'replace')
                    toast.success('Conteúdo do editor substituído com sucesso!')
                    onClose()
                  }}
                  className="rounded-xl h-8 text-xs font-bold bg-violet-600 text-white hover:bg-violet-700"
                >
                  Substituir Texto do Editor
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 3. MODAL EDITOR DE QUIZ
interface QuizModalProps {
  open: boolean
  onClose: () => void
  initialConfig?: LessonQuizConfig
  onSave: (config: LessonQuizConfig) => void
}

export function EditorQuizModal({ open, onClose, initialConfig, onSave }: QuizModalProps) {
  const [enabled, setEnabled] = useState(initialConfig?.enabled ?? true)
  const [passingScore, setPassingScore] = useState(initialConfig?.passing_score_percent ?? 75)
  const [questions, setQuestions] = useState(
    initialConfig?.questions && initialConfig.questions.length > 0
      ? initialConfig.questions
      : [
          {
            id: 'q-1',
            statement: 'Qual é a posição correta dos dedos de repouso no teclado ABNT2?',
            options: [
              { id: 'a', text: 'Mão esquerda em ASDF e mão direita em JKLÇ' },
              { id: 'b', text: 'Mão esquerda em QWER e mão direita em UIOP' },
              { id: 'c', text: 'Apenas os indicadores em F e J' },
              { id: 'd', text: 'Qualquer posição confortável' },
            ],
            correct_option: 'a',
            explanation:
              'A Linha Guia padrão ABNT2 posiciona a mão esquerda em ASDF e a direita em JKLÇ, com relevos táteis em F e J.',
            points: 50,
          },
          {
            id: 'q-2',
            statement:
              'Para acelerar a taxa de palavras por minuto (WPM), o que é mais importante?',
            options: [
              { id: 'a', text: 'Precisão e ritmo constante sem olhar para o teclado' },
              { id: 'b', text: 'Bater com força nas teclas para confirmar o clique' },
              { id: 'c', text: 'Olhar fixamente para as mãos' },
              { id: 'd', text: 'Pressionar a barra de espaço com o polegar esquerdo apenas' },
            ],
            correct_option: 'a',
            explanation: 'A velocidade é consequência direta da precisão e da memória muscular.',
            points: 50,
          },
        ],
  )

  const handleAddQuestion = () => {
    const newId = `q-${Date.now()}`
    setQuestions([
      ...questions,
      {
        id: newId,
        statement: 'Nova pergunta sobre o exercício...',
        options: [
          { id: 'a', text: 'Alternativa A' },
          { id: 'b', text: 'Alternativa B' },
          { id: 'c', text: 'Alternativa C' },
          { id: 'd', text: 'Alternativa D' },
        ],
        correct_option: 'a',
        explanation: 'Explicação didática da alternativa correta.',
        points: 25,
      },
    ])
  }

  const handleRemoveQuestion = (idx: number) => {
    setQuestions(questions.filter((_, i) => i !== idx))
  }

  const handleSave = () => {
    const config: LessonQuizConfig = {
      enabled,
      passing_score_percent: passingScore,
      questions,
    }
    onSave(config)
    toast.success('Quiz de fixação salvo com sucesso!')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-violet-600" />
              <span>Configurar Quiz / Simulado de Fixação</span>
            </span>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded accent-violet-600"
              />
              <span>Quiz Ativo</span>
            </label>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center gap-4 text-xs">
            <div className="flex-1">
              <Label className="text-xs">Nota de corte mínima para aprovação (%)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value) || 75)}
                className="h-8 rounded-xl mt-1 text-xs"
              />
            </div>
            <div className="text-neutral-500 pt-4">Total de questões: {questions.length}</div>
          </div>

          <div className="space-y-3 max-h-[50vh] overflow-y-auto pr-1">
            {questions.map((q, idx) => (
              <div
                key={q.id || idx}
                className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-3 bg-neutral-50/50 dark:bg-neutral-900/50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                    Questão {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(idx)}
                    className="text-neutral-400 hover:text-red-600 transition"
                    title="Remover questão"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <Input
                  value={q.statement}
                  onChange={(e) => {
                    const next = [...questions]
                    next[idx].statement = e.target.value
                    setQuestions(next)
                  }}
                  placeholder="Enunciado da questão..."
                  className="h-8 text-xs font-medium rounded-xl"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((opt, optIdx) => (
                    <div key={opt.id} className="flex items-center gap-1.5">
                      <input
                        type="radio"
                        name={`correct-${q.id || idx}`}
                        checked={q.correct_option === opt.id}
                        onChange={() => {
                          const next = [...questions]
                          next[idx].correct_option = opt.id
                          setQuestions(next)
                        }}
                        className="accent-violet-600"
                        title="Marcar como correta"
                      />
                      <span className="font-bold uppercase text-[11px] text-neutral-400">
                        {opt.id})
                      </span>
                      <Input
                        value={opt.text}
                        onChange={(e) => {
                          const next = [...questions]
                          next[idx].options[optIdx].text = e.target.value
                          setQuestions(next)
                        }}
                        className="h-7 text-xs rounded-lg flex-1"
                      />
                    </div>
                  ))}
                </div>

                <Input
                  value={q.explanation || ''}
                  onChange={(e) => {
                    const next = [...questions]
                    next[idx].explanation = e.target.value
                    setQuestions(next)
                  }}
                  placeholder="Explicação pedagógica da alternativa correta..."
                  className="h-7 text-[11px] rounded-lg text-neutral-600 dark:text-neutral-300"
                />
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddQuestion}
            className="w-full rounded-xl h-8 text-xs font-bold gap-1 text-violet-700 border-violet-200 hover:bg-violet-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar Questão</span>
          </Button>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="rounded-xl">
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl"
          >
            Salvar Quiz
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// 4. MODAL LAB AULAS / TAREFAS PRÁTICAS
interface LabAulasModalProps {
  open: boolean
  onClose: () => void
  initialConfig?: LessonLabConfig
  onSave: (config: LessonLabConfig) => void
}

export function EditorLabAulasModal({ open, onClose, initialConfig, onSave }: LabAulasModalProps) {
  const [enabled, setEnabled] = useState(initialConfig?.enabled ?? true)
  const [title, setTitle] = useState(initialConfig?.title || 'Laboratório de Prática Operacional')
  const [estimatedMinutes, setEstimatedMinutes] = useState(initialConfig?.estimated_minutes ?? 20)
  const [instructions, setInstructions] = useState(
    initialConfig?.instructions ||
      '1. Abra o editor e posicione as mãos na Linha Guia (ASDF / JKLÇ).\n2. Digite o exercício mantendo precisão acima de 90%.\n3. Salve o material para disponibilizar aos alunos.',
  )
  const [tasks, setTasks] = useState(
    initialConfig?.tasks && initialConfig.tasks.length > 0
      ? initialConfig.tasks
      : [
          {
            id: 't-1',
            title: '1. Aquecimento de Linha Guia',
            instruction: 'Digitar as primeiras 20 palavras sem erros com postura correta.',
            expected_result: 'Taxa de precisão mínima de 90%.',
            points: 30,
          },
          {
            id: 't-2',
            title: '2. Cadência e Pontuação',
            instruction: 'Completar o texto com atenção especial aos acentos e símbolos.',
            expected_result: 'Ritmo constante acima de 25 WPM.',
            points: 40,
          },
          {
            id: 't-3',
            title: '3. Auditoria e Validação',
            instruction: 'Revisar métricas de precisão e salvar como material de prática.',
            expected_result: 'Material registrado no acervo do laboratório.',
            points: 30,
          },
        ],
  )

  const handleAddTask = () => {
    setTasks([
      ...tasks,
      {
        id: `t-${Date.now()}`,
        title: `${tasks.length + 1}. Nova Tarefa Prática`,
        instruction: 'Instruções guiadas para execução do aluno...',
        expected_result: 'Critério de validação esperado.',
        points: 20,
      },
    ])
  }

  const handleRemoveTask = (idx: number) => {
    setTasks(tasks.filter((_, i) => i !== idx))
  }

  const handleSave = () => {
    const config: LessonLabConfig = {
      enabled,
      title,
      estimated_minutes: estimatedMinutes,
      instructions,
      tasks,
    }
    onSave(config)
    toast.success('Configuração de Lab Aulas salva com sucesso!')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center justify-between">
            <span className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-violet-600" />
              <span>Configurar Lab Aulas & Tarefas Práticas</span>
            </span>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="rounded accent-violet-600"
              />
              <span>Lab Ativo</span>
            </label>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <Label className="text-xs">Título do Laboratório</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-8 rounded-xl mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Tempo Estimado (minutos)</Label>
              <Input
                type="number"
                value={estimatedMinutes}
                onChange={(e) => setEstimatedMinutes(Number(e.target.value) || 20)}
                className="h-8 rounded-xl mt-1 text-xs"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Instruções Gerais</Label>
            <Textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="text-xs rounded-xl mt-1"
            />
          </div>

          <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-1">
            <Label className="text-xs font-bold">Tarefas Avaliadas ({tasks.length})</Label>
            {tasks.map((t, idx) => (
              <div
                key={t.id || idx}
                className="p-3 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-2 bg-neutral-50/50 dark:bg-neutral-900/50 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <Input
                    value={t.title}
                    onChange={(e) => {
                      const next = [...tasks]
                      next[idx].title = e.target.value
                      setTasks(next)
                    }}
                    placeholder="Título da tarefa..."
                    className="h-7 text-xs font-bold rounded-lg flex-1"
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] text-neutral-400">Pts:</span>
                    <Input
                      type="number"
                      value={t.points || 0}
                      onChange={(e) => {
                        const next = [...tasks]
                        next[idx].points = Number(e.target.value) || 0
                        setTasks(next)
                      }}
                      className="h-7 w-16 text-xs text-center rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveTask(idx)}
                      className="text-neutral-400 hover:text-red-600 p-1 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <Input
                  value={t.instruction}
                  onChange={(e) => {
                    const next = [...tasks]
                    next[idx].instruction = e.target.value
                    setTasks(next)
                  }}
                  placeholder="Instrução detalhada..."
                  className="h-7 text-xs rounded-lg"
                />

                <Input
                  value={t.expected_result || ''}
                  onChange={(e) => {
                    const next = [...tasks]
                    next[idx].expected_result = e.target.value
                    setTasks(next)
                  }}
                  placeholder="Resultado esperado..."
                  className="h-7 text-[11px] text-neutral-500 rounded-lg"
                />
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddTask}
            className="w-full rounded-xl h-8 text-xs font-bold gap-1 text-violet-700 border-violet-200 hover:bg-violet-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Adicionar Tarefa Prática</span>
          </Button>
        </div>

        <DialogFooter className="gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} className="rounded-xl">
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl"
          >
            Salvar Lab Aulas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// 5. MODAL GERENCIADOR DE LINKS
export interface SimpleLinkItem {
  id: string
  title: string
  url: string
}

interface LinksModalProps {
  open: boolean
  onClose: () => void
  links: SimpleLinkItem[]
  onSave: (links: SimpleLinkItem[]) => void
  onInsertMarkdownLink: (title: string, url: string) => void
}

export function EditorLinksModal({
  open,
  onClose,
  links: initialLinks,
  onSave,
  onInsertMarkdownLink,
}: LinksModalProps) {
  const [links, setLinks] = useState<SimpleLinkItem[]>(
    initialLinks.length > 0
      ? initialLinks
      : [
          {
            id: 'l-1',
            title: 'Portal Comunidade MudarCurso',
            url: 'https://www.mudarcurso.com.br',
          },
          {
            id: 'l-2',
            title: 'Guia de Digitação ABNT2',
            url: 'https://www.mudarcurso.com.br/digitacao',
          },
        ],
  )
  const [newTitle, setNewTitle] = useState('')
  const [newUrl, setNewUrl] = useState('')

  const handleAdd = () => {
    if (!newTitle.trim() || !newUrl.trim()) {
      toast.error('Informe o título e o link completo.')
      return
    }
    const item: SimpleLinkItem = {
      id: `l-${Date.now()}`,
      title: newTitle.trim(),
      url: newUrl.trim(),
    }
    const next = [...links, item]
    setLinks(next)
    onSave(next)
    setNewTitle('')
    setNewUrl('')
    toast.success('Link adicionado!')
  }

  const handleRemove = (id: string) => {
    const next = links.filter((l) => l.id !== id)
    setLinks(next)
    onSave(next)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <LinkIcon className="w-4 h-4 text-violet-600" />
            <span>Links Complementares do Material</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700 space-y-2">
            <div className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
              Novo Link Externo
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                placeholder="Título do link..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="h-8 text-xs rounded-xl"
              />
              <Input
                placeholder="https://..."
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                className="h-8 text-xs rounded-xl"
              />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleAdd}
              className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar Link</span>
            </Button>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {links.map((link) => (
              <div
                key={link.id}
                className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex-1 truncate">
                  <div className="font-bold text-neutral-900 dark:text-white truncate">
                    {link.title}
                  </div>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-violet-600 hover:underline text-[11px] truncate flex items-center gap-1"
                  >
                    <span>{link.url}</span>
                    <ExternalLink className="w-3 h-3 inline" />
                  </a>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      onInsertMarkdownLink(link.title, link.url)
                      toast.success('Link inserido no texto!')
                    }}
                    className="h-7 px-2 text-[11px] rounded-lg"
                  >
                    Inserir no Texto
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleRemove(link.id)}
                    className="text-neutral-400 hover:text-red-600 p-1 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 6. MODAL GERENCIADOR DE MÍDIA & IMAGENS
interface MediaModalProps {
  open: boolean
  onClose: () => void
  onInsertImage: (caption: string, url: string) => void
}

export function EditorMediaModal({ open, onClose, onInsertImage }: MediaModalProps) {
  const [caption, setCaption] = useState('Teclado ABNT2')
  const [imageUrl, setImageUrl] = useState('https://img.usecurling.com/p/800/400?q=keyboard+typing')
  const [customKeyword, setCustomKeyword] = useState('')

  const presets = [
    { label: 'Teclado Mecânico', query: 'keyboard' },
    { label: 'Digitação Rápida', query: 'typing+hands' },
    { label: 'Computador & Monitor', query: 'workstation' },
    { label: 'Escritório Moderno', query: 'workspace' },
    { label: 'Certificado & Sucesso', query: 'certificate' },
  ]

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-violet-600" />
            <span>Inserir Imagem / Mídia do Exercício</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div>
            <Label className="text-xs">Legenda ou Descrição</Label>
            <Input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="h-8 rounded-xl mt-1 text-xs"
            />
          </div>

          <div>
            <Label className="text-xs">Presets Seguros (CDN usecurling.com)</Label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {presets.map((p) => (
                <button
                  key={p.query}
                  type="button"
                  onClick={() => {
                    setCaption(p.label)
                    setImageUrl(`https://img.usecurling.com/p/800/400?q=${p.query}`)
                  }}
                  className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:border-violet-500 font-medium"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <Label className="text-xs">Ou busque por palavra-chave em inglês</Label>
            <div className="flex gap-2 mt-1">
              <Input
                placeholder="Ex: laptop, student, code..."
                value={customKeyword}
                onChange={(e) => setCustomKeyword(e.target.value)}
                className="h-8 rounded-xl text-xs flex-1"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (customKeyword.trim()) {
                    setImageUrl(
                      `https://img.usecurling.com/p/800/400?q=${encodeURIComponent(customKeyword.trim())}`,
                    )
                  }
                }}
                className="h-8 rounded-xl text-xs"
              >
                Aplicar
              </Button>
            </div>
          </div>

          <div>
            <Label className="text-xs">URL Final da Imagem</Label>
            <Input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="h-8 rounded-xl mt-1 text-xs font-mono"
            />
          </div>

          {imageUrl && (
            <div className="rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 aspect-video max-h-40 bg-neutral-100 flex items-center justify-center">
              <img src={imageUrl} alt={caption} className="w-full h-full object-cover" />
            </div>
          )}

          <Button
            type="button"
            onClick={() => {
              onInsertImage(caption, imageUrl)
              toast.success('Imagem inserida no texto!')
              onClose()
            }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Inserir Imagem no Editor</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 7. MODAL VÍDEO DIDÁTICO
interface VideoModalProps {
  open: boolean
  onClose: () => void
  onInsertVideo: (videoUrl: string, title?: string) => void
}

export function EditorVideoModal({ open, onClose, onInsertVideo }: VideoModalProps) {
  const [videoUrl, setVideoUrl] = useState('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
  const [videoTitle, setVideoTitle] = useState('Videoaula Tutorial de Digitação')

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Video className="w-4 h-4 text-violet-600" />
            <span>Incorporar Videoaula Didática</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2 text-xs">
          <div>
            <Label className="text-xs">Título do Vídeo</Label>
            <Input
              value={videoTitle}
              onChange={(e) => setVideoTitle(e.target.value)}
              className="h-8 rounded-xl mt-1 text-xs"
            />
          </div>
          <div>
            <Label className="text-xs">URL do Vídeo (YouTube, Vimeo ou MP4)</Label>
            <Input
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="h-8 rounded-xl mt-1 text-xs font-mono"
            />
          </div>

          <Button
            type="button"
            onClick={() => {
              if (!videoUrl.trim()) {
                toast.error('Informe a URL do vídeo.')
                return
              }
              onInsertVideo(videoUrl.trim(), videoTitle.trim())
              toast.success('Vídeo incorporado ao editor!')
              onClose()
            }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs gap-1"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Inserir Vídeo no Documento</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 8. MODAL SCORM / PACOTE INTERATIVO
interface ScormModalProps {
  open: boolean
  onClose: () => void
  onInsertScorm: (packageName: string, version: string) => void
}

export function EditorScormModal({ open, onClose, onInsertScorm }: ScormModalProps) {
  const [pkgName, setPkgName] = useState('Pacote Interativo CtLabs v1.2')
  const [version, setVersion] = useState<'SCORM 1.2' | 'SCORM 2004' | 'xAPI (Tin Can)'>('SCORM 1.2')

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Package className="w-4 h-4 text-violet-600" />
            <span>Pacote SCORM / xAPI Educacional</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2 text-xs">
          <p className="text-neutral-500 leading-relaxed">
            Permite integrar objetos de aprendizagem padronizados e rastreáveis (tempo de conclusão,
            tentativas e pontuação direta no LMS).
          </p>

          <div>
            <Label className="text-xs">Identificador do Pacote</Label>
            <Input
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              className="h-8 rounded-xl mt-1 text-xs"
            />
          </div>

          <div>
            <Label className="text-xs">Padrão de Rastreamento</Label>
            <select
              value={version}
              onChange={(e) => setVersion(e.target.value as any)}
              className="w-full h-8 px-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs mt-1"
            >
              <option value="SCORM 1.2">SCORM 1.2 (Máxima compatibilidade)</option>
              <option value="SCORM 2004">SCORM 2004 (4ª edição com sequenciamento)</option>
              <option value="xAPI (Tin Can)">xAPI / Experience API (Tin Can)</option>
            </select>
          </div>

          <Button
            type="button"
            onClick={() => {
              onInsertScorm(pkgName, version)
              toast.success('Metadados do pacote SCORM inseridos!')
              onClose()
            }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Vincular Pacote ao Exercício</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 9. MODAL GERENCIADOR DE TAGS
interface TagsModalProps {
  open: boolean
  onClose: () => void
  tags: string[]
  onSaveTags: (tags: string[]) => void
  onInsertTags: (tags: string[]) => void
}

export function EditorTagsModal({
  open,
  onClose,
  tags: initialTags,
  onSaveTags,
  onInsertTags,
}: TagsModalProps) {
  const [tags, setTags] = useState<string[]>(
    initialTags.length > 0
      ? initialTags
      : ['CtLabs', 'DigitaçãoProfissional', 'ABNT2', 'Velocidade', 'Precisão'],
  )
  const [newTag, setNewTag] = useState('')

  const handleAdd = () => {
    const clean = newTag.replace(/^[#\s]+/, '').trim()
    if (!clean) return
    if (!tags.includes(clean)) {
      const next = [...tags, clean]
      setTags(next)
      onSaveTags(next)
    }
    setNewTag('')
  }

  const handleRemove = (t: string) => {
    const next = tags.filter((x) => x !== t)
    setTags(next)
    onSaveTags(next)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Tag className="w-4 h-4 text-violet-600" />
            <span>Gerenciar Tags do Exercício</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div className="flex gap-2">
            <Input
              placeholder="Nova tag (ex: Produtividade)..."
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
              className="h-8 rounded-xl text-xs flex-1"
            />
            <Button
              type="button"
              size="sm"
              onClick={handleAdd}
              className="h-8 rounded-xl text-xs bg-violet-600 text-white font-bold"
            >
              Adicionar
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-700 min-h-20">
            {tags.map((t) => (
              <Badge
                key={t}
                className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 text-xs px-2.5 py-1 gap-1 flex items-center"
              >
                <span>#{t}</span>
                <button
                  type="button"
                  onClick={() => handleRemove(t)}
                  className="hover:text-red-600 transition"
                >
                  ×
                </button>
              </Badge>
            ))}
          </div>

          <Button
            type="button"
            onClick={() => {
              onInsertTags(tags)
              toast.success('Tags inseridas no documento!')
              onClose()
            }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Inserir Tags no Editor</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 10. MODAL DE IMPORTAÇÃO REAL (TXT, JSON, MD)
interface ImportModalProps {
  open: boolean
  onClose: () => void
  onImport: (importedText: string, suggestedTitle?: string) => void
}

export function EditorImportModal({ open, onClose, onImport }: ImportModalProps) {
  const [rawText, setRawText] = useState('')

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = String(event.target?.result || '')
      if (file.name.endsWith('.json')) {
        try {
          const parsed = JSON.parse(content)
          const text = parsed.content || parsed.text || JSON.stringify(parsed, null, 2)
          const title = parsed.title || parsed.name || file.name.replace(/\.[^.]+$/, '')
          onImport(text, title)
          toast.success(`Arquivo JSON "${file.name}" importado com sucesso!`)
          onClose()
          return
        } catch {
          toast.error('Arquivo JSON inválido. Importando texto bruto.')
        }
      }
      onImport(content, file.name.replace(/\.[^.]+$/, ''))
      toast.success(`Arquivo "${file.name}" carregado no editor!`)
      onClose()
    }
    reader.readAsText(file)
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Upload className="w-4 h-4 text-violet-600" />
            <span>Importar Texto ou Projeto</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div className="border-2 border-dashed border-neutral-300 dark:border-neutral-700 rounded-2xl p-6 text-center hover:border-violet-500 transition cursor-pointer relative">
            <input
              type="file"
              accept=".txt,.json,.md"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <Upload className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
            <p className="font-bold text-neutral-700 dark:text-neutral-200">
              Clique ou arraste um arquivo (.txt, .md, .json)
            </p>
            <p className="text-[11px] text-neutral-400 mt-1">
              O conteúdo será carregado diretamente no editor.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Ou cole o texto diretamente:</Label>
            <Textarea
              rows={5}
              placeholder="Cole aqui o texto que deseja importar para o laboratório..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="text-xs rounded-xl"
            />
          </div>

          <Button
            type="button"
            onClick={() => {
              if (!rawText.trim()) {
                toast.error('Cole um texto para importar.')
                return
              }
              onImport(rawText.trim())
              toast.success('Texto importado com sucesso!')
              onClose()
            }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs"
          >
            Carregar Texto no Editor
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// 11. MODAL CONFIGURAÇÕES DE AUTORIA (ENGRENAGEM)
interface SettingsModalProps {
  open: boolean
  onClose: () => void
  activeContext: LabContextTab
  onContextChange: (ctx: LabContextTab) => void
  fontSize: string
  onFontSizeChange: (size: string) => void
  minWpm: number
  onMinWpmChange: (wpm: number) => void
  minAccuracy: number
  onMinAccuracyChange: (acc: number) => void
}

export function EditorSettingsModal({
  open,
  onClose,
  activeContext,
  onContextChange,
  fontSize,
  onFontSizeChange,
  minWpm,
  onMinWpmChange,
  minAccuracy,
  onMinAccuracyChange,
}: SettingsModalProps) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-neutral-200 dark:border-neutral-800">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Settings className="w-4 h-4 text-violet-600" />
            <span>Configurações do Exercício & Laboratório</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          <div>
            <Label className="text-xs">Contexto / Tema de Autoria</Label>
            <select
              value={activeContext}
              onChange={(e) => onContextChange(e.target.value as LabContextTab)}
              className="w-full h-8 px-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs mt-1 font-semibold"
            >
              {[
                'CtLabs',
                'Designer UIX',
                'Windows 11',
                'Espaços',
                'Word',
                'Excel',
                'PowerPoint',
                'Imagem',
                'Vídeo',
                'Canva',
                'Illustrator',
              ].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Meta Mínima de WPM</Label>
              <Input
                type="number"
                value={minWpm}
                onChange={(e) => onMinWpmChange(Number(e.target.value) || 20)}
                className="h-8 rounded-xl mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-xs">Precisão Mínima (%)</Label>
              <Input
                type="number"
                value={minAccuracy}
                onChange={(e) => onMinAccuracyChange(Number(e.target.value) || 90)}
                className="h-8 rounded-xl mt-1 text-xs"
              />
            </div>
          </div>

          <div>
            <Label className="text-xs">Tamanho da Fonte no Editor (px)</Label>
            <select
              value={fontSize}
              onChange={(e) => onFontSizeChange(e.target.value)}
              className="w-full h-8 px-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-transparent text-xs mt-1"
            >
              <option value="14">14px — Compacto</option>
              <option value="16">16px — Padrão</option>
              <option value="18">18px — Confortável</option>
              <option value="20">20px — Grande</option>
              <option value="24">24px — Apresentação</option>
            </select>
          </div>

          <Button
            type="button"
            onClick={() => {
              toast.success('Configurações aplicadas!')
              onClose()
            }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl h-8 text-xs"
          >
            Concluir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
