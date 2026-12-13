import React, { useState } from 'react'
import {
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Image as ImageIcon,
  Video as VideoIcon,
  Music,
  Plus,
  Minus,
  Quote,
  Heading as HeadingIcon,
  AlignLeft,
  List,
  ListOrdered,
  Maximize2,
  Link as LinkIcon,
  BarChart2,
  AlertCircle,
  Info,
  CheckCircle2,
  ArrowRight,
  HelpCircle,
  FileCheck,
  Sparkles,
  RotateCw,
  Loader2,
  RefreshCw,
  Code2,
  Layers,
  Play,
  Pause,
  Eye,
  EyeOff,
  Upload,
  ClipboardPaste,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import type { MagicAuthorBlock } from '@/types/community'
import { getBlockStylesClass, getBlockStylesProps } from '@/lib/magicAuthorBlockStyles'
import { regenerateMagicAuthorBlock } from '@/services/community'
import { toast } from 'sonner'

export interface MagicAuthorBlockItemProps {
  block: MagicAuthorBlock
  index: number
  total: number
  isSelected: boolean
  onSelect: () => void
  onChange: (updated: Partial<MagicAuthorBlock>) => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
  moduleTitle?: string
  courseTitle?: string
  isDisabled?: boolean
  onToggleDisabled?: () => void
  onImportContent?: () => void
  onPasteContent?: () => void
}

/**
 * Extrai o ID do YouTube ou Vimeo de uma URL comum
 */
export function extractVideoEmbedUrl(url?: string): string | null {
  if (!url) return null
  const trimmed = url.trim()

  // YouTube match: v=ID or youtu.be/ID or youtube.com/embed/ID
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/,
  )
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`
  }

  // Vimeo match: vimeo.com/ID
  const vimeoMatch = trimmed.match(
    /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/,
  )
  if (vimeoMatch && vimeoMatch[3]) {
    return `https://player.vimeo.com/video/${vimeoMatch[3]}`
  }

  // Se já for uma URL de embed ou iframe direto
  if (
    trimmed.startsWith('https://www.youtube.com/embed/') ||
    trimmed.startsWith('https://player.vimeo.com/')
  ) {
    return trimmed
  }

  return null
}

export const MagicAuthorBlockItem: React.FC<MagicAuthorBlockItemProps> = ({
  block,
  index,
  total,
  isSelected,
  onSelect,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
  moduleTitle,
  courseTitle,
  isDisabled,
  onToggleDisabled,
  onImportContent,
  onPasteContent,
}) => {
  const isFirst = index === 0
  const isLast = index === total - 1

  // Estados locais para regeneração por IA
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [regenError, setRegenError] = useState<string | null>(null)

  const isRegenerable = [
    'paragraph',
    'heading',
    'quote',
    'list',
    'callout',
    'quiz',
    'assignment',
    'poll',
    'cta',
    'video',
    'image',
    'audio',
    'magicvideo',
    'divider-title',
  ].includes(block.type)

  const handleRegenerateBlock = async (e?: React.MouseEvent) => {
    e?.stopPropagation()
    if (isRegenerating) return
    setIsRegenerating(true)
    setRegenError(null)

    // Determina o conteúdo atual do bloco para contexto
    let currentContent = ''
    if (block.type === 'paragraph' || block.type === 'quote') {
      currentContent = block.content || ''
    } else if (block.type === 'heading') {
      currentContent = `${block.title || ''} — ${block.subtitle || ''}`
    } else if (block.type === 'list') {
      currentContent = (block.listItems || []).join('\n')
    } else if (block.type === 'callout') {
      currentContent = `${block.calloutTitle || ''}: ${block.calloutText || ''}`
    } else if (block.type === 'poll') {
      currentContent = block.pollQuestion || ''
    } else if (block.type === 'quiz') {
      currentContent = block.quizTitle || ''
    } else if (block.type === 'assignment') {
      currentContent = `${block.assignmentTitle || ''}: ${block.assignmentInstructions || ''}`
    } else if (block.type === 'cta') {
      currentContent = `${block.ctaLabel || ''} | ${block.ctaDescription || ''} | ${block.ctaUrl || ''}`
    } else if (block.type === 'video' || block.type === 'image' || block.type === 'audio') {
      currentContent = `${block.caption || ''} (URL: ${block.url || ''})`
    } else if (block.type === 'magicvideo') {
      currentContent = `${block.title || block.magicVideoTitle || ''}: ${block.magicVideoScript || ''}`
    } else if (block.type === 'divider-title') {
      currentContent = block.dividerTitle || ''
    }

    try {
      const res = await regenerateMagicAuthorBlock({
        block_type: block.type,
        current_content: currentContent,
        prompt: `Aprimore e aprofunde este bloco didático com foco pedagógico, linguagem clara e motivadora em português brasileiro.`,
        module_title: moduleTitle || 'Módulo do Curso',
        course_title: courseTitle || '',
      })

      if (res?.success && (res.regenerated_content || res.structured_data)) {
        const text = (res.regenerated_content || '').trim()
        const data = res.structured_data

        if (block.type === 'paragraph' || block.type === 'quote') {
          onChange({ content: text })
        } else if (block.type === 'heading') {
          const lines = text.split('\n').filter(Boolean)
          const newTitle = lines[0]?.replace(/^[#0-9.\-:\s]+/, '') || text
          const newSub = lines.slice(1).join(' ') || block.subtitle || ''
          onChange({ title: newTitle, subtitle: newSub })
        } else if (block.type === 'list') {
          const items = text
            .split('\n')
            .map((l) => l.replace(/^[•\-*0-9.]+\s*/, '').trim())
            .filter(Boolean)
          onChange({ listItems: items.length > 0 ? items : [text] })
        } else if (block.type === 'callout') {
          if (data && typeof data === 'object') {
            onChange({
              calloutTitle: data.title || block.calloutTitle || 'Ponto de Destaque',
              calloutText: data.text || text,
              calloutVariant:
                data.variant === 'warning' || data.variant === 'success' || data.variant === 'info'
                  ? data.variant
                  : block.calloutVariant || 'info',
            })
          } else {
            onChange({ calloutText: text })
          }
        } else if (block.type === 'poll') {
          if (data && Array.isArray(data.options) && data.options.length >= 2) {
            onChange({
              pollQuestion: data.question || text,
              pollOptions: data.options.map((optItem, idx) => ({
                id: `opt_${Date.now()}_${idx}`,
                text: typeof optItem === 'string' ? optItem : optItem.text || String(optItem),
              })),
            })
          } else {
            onChange({ pollQuestion: text })
          }
        } else if (block.type === 'assignment') {
          if (data && typeof data === 'object') {
            onChange({
              assignmentTitle: data.title || block.assignmentTitle || 'Tarefa Prática',
              assignmentInstructions: data.instructions || text,
              assignmentPlaceholder:
                data.placeholder ||
                block.assignmentPlaceholder ||
                'Digite sua resposta ou cole o link do seu trabalho...',
            })
          } else {
            onChange({ assignmentInstructions: text })
          }
        } else if (block.type === 'quiz') {
          if (data && Array.isArray(data.questions) && data.questions.length > 0) {
            const formatted = data.questions.map((q, qIdx) => ({
              id: `q_${Date.now()}_${qIdx + 1}`,
              statement: q.statement || `Questão ${qIdx + 1}`,
              options: Array.isArray(q.options)
                ? q.options.map((opt, oIdx) => {
                    if (typeof opt === 'string') {
                      const letter = ['a', 'b', 'c', 'd'][oIdx] || `opt_${oIdx}`
                      return { id: letter, text: opt }
                    }
                    return {
                      id: (opt && opt.id) || ['a', 'b', 'c', 'd'][oIdx] || `opt_${oIdx}`,
                      text: (opt && opt.text) || String(opt || ''),
                    }
                  })
                : [
                    { id: 'a', text: 'Opção 1' },
                    { id: 'b', text: 'Opção 2' },
                  ],
              correct_option: q.correct_option || 'a',
              explanation: q.explanation || 'Justificativa didática.',
            }))
            onChange({
              quizTitle: data.title || block.quizTitle || 'Quiz de Fixação',
              quizQuestions: formatted,
            })
          } else {
            onChange({ quizTitle: text })
          }
        } else if (block.type === 'cta') {
          if (data && typeof data === 'object') {
            onChange({
              ctaLabel: data.label || block.ctaLabel || 'Acessar Conteúdo',
              ctaDescription: data.description || block.ctaDescription || text,
            })
          } else {
            onChange({ ctaDescription: text })
          }
        } else if (block.type === 'video' || block.type === 'image' || block.type === 'audio') {
          if (data && typeof data === 'object' && data.caption) {
            onChange({ caption: data.caption })
          } else {
            onChange({ caption: text })
          }
        } else if (block.type === 'magicvideo') {
          if (data && typeof data === 'object') {
            onChange({
              title: data.title || block.title,
              magicVideoTitle: data.title || block.magicVideoTitle,
              magicVideoScript: data.script || text,
            })
          } else {
            onChange({ magicVideoScript: text })
          }
        } else if (block.type === 'divider-title') {
          const clean = text.replace(/^[#\-*•\s]+/, '').trim()
          onChange({ dividerTitle: clean || text })
        }

        toast.success(`Bloco "${getBlockLabel(block.type)}" gerado com IA avançada!`)
      } else {
        throw new Error('Retorno inválido do assistente de regeneração.')
      }
    } catch (err: any) {
      console.error('Erro ao regenerar bloco com IA:', err)
      // Tenta fallback pedagógico direto no client para nunca deixar o bloco quebrado
      try {
        const { generatePedagogicalContentForBlock } =
          await import('@/services/magicAuthorAiFallback')
        const fallback = generatePedagogicalContentForBlock({
          block_type: block.type,
          current_content: currentContent,
          module_title: moduleTitle,
          course_title: courseTitle,
        })
        const text = fallback.text
        const data = fallback.structured_data

        if (block.type === 'poll' && data?.options) {
          onChange({
            pollQuestion: data.question || text,
            pollOptions: data.options.map((optItem: any, idx: number) => ({
              id: `opt_${Date.now()}_${idx}`,
              text: typeof optItem === 'string' ? optItem : optItem.text || String(optItem),
            })),
          })
          setRegenError(null)
          toast.success(`Bloco "${getBlockLabel(block.type)}" gerado com sucesso!`)
          return
        } else if (block.type === 'paragraph' || block.type === 'quote') {
          onChange({ content: text })
          setRegenError(null)
          toast.success(`Bloco "${getBlockLabel(block.type)}" gerado com sucesso!`)
          return
        }
      } catch {
        /* se ainda assim falhar, exibe mensagem */
      }

      const msg = err?.message || 'Erro ao regenerar bloco via IA'
      setRegenError(msg)
      toast.error('Erro ao gerar via IA. Clique em "Tentar de novo".')
    } finally {
      setIsRegenerating(false)
    }
  }

  const isBlockDeactivated = Boolean(block.disabled)

  const handleInternalPaste = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onPasteContent) {
      onPasteContent()
      return
    }
    try {
      const text = await navigator.clipboard.readText()
      if (!text || !text.trim()) {
        toast.warning('A área de transferência está vazia ou sem texto copiado.')
        return
      }
      const trimmed = text.trim()
      if (block.type === 'paragraph' || block.type === 'quote') {
        onChange({ content: block.content ? `${block.content}\n\n${trimmed}` : trimmed })
      } else if (block.type === 'heading') {
        const lines = trimmed.split('\n').filter(Boolean)
        const t = lines[0] || trimmed
        const sub = lines.slice(1).join(' ')
        onChange({ title: t, subtitle: sub || block.subtitle })
      } else if (block.type === 'list') {
        const newItems = trimmed
          .split('\n')
          .map((l) => l.replace(/^[•\-*0-9.]+\s*/, '').trim())
          .filter(Boolean)
        const existing = block.listItems || []
        onChange({ listItems: [...existing, ...newItems] })
      } else if (block.type === 'callout') {
        onChange({ calloutText: block.calloutText ? `${block.calloutText}\n${trimmed}` : trimmed })
      } else if (block.type === 'assignment') {
        onChange({
          assignmentInstructions: block.assignmentInstructions
            ? `${block.assignmentInstructions}\n${trimmed}`
            : trimmed,
        })
      } else if (block.type === 'video' || block.type === 'image' || block.type === 'audio') {
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
          onChange({ url: trimmed })
        } else {
          onChange({ caption: trimmed })
        }
      } else {
        onChange({ content: trimmed })
      }
      toast.success('Texto colado da área de transferência com sucesso!')
    } catch (err) {
      console.warn('Erro ao acessar área de transferência via clipboard API:', err)
      toast.info('Utilize Ctrl+V / Cmd+V dentro do campo para colar seu texto.')
    }
  }

  const handleInternalToggleDisabled = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (onToggleDisabled) {
      onToggleDisabled()
    } else {
      onChange({ disabled: !isBlockDeactivated })
    }
    toast.info(
      !isBlockDeactivated
        ? 'Bloco desativado (não será visível para o aluno)'
        : 'Bloco reativado com sucesso!',
    )
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        'group relative rounded-2xl p-4 transition-all duration-150 border',
        isBlockDeactivated &&
          'opacity-60 bg-slate-100/70 dark:bg-slate-900/40 border-dashed border-slate-300 dark:border-slate-800',
        isSelected &&
          !isBlockDeactivated &&
          'bg-card border-violet-500 shadow-md ring-1 ring-violet-500/40 dark:bg-slate-900/90 dark:border-violet-500 dark:shadow-violet-500/10 dark:ring-violet-500/30',
        !isSelected &&
          !isBlockDeactivated &&
          'bg-card/90 border-violet-100 hover:bg-card hover:border-violet-300 dark:bg-slate-900/50 dark:border-violet-900/30 dark:hover:bg-slate-900/80 dark:hover:border-violet-700/50',
      )}
    >
      {/* Barra de Ações Superior do Bloco (mover, tipo, desativar, importar, colar e excluir) */}
      <div className="flex flex-wrap items-center justify-between pb-2 mb-2 border-b border-violet-100 text-muted-foreground dark:border-violet-900/20 dark:text-slate-400 gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={cn(
              'text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border',
              isBlockDeactivated
                ? 'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                : 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/40',
            )}
          >
            #{index + 1} · {getBlockLabel(block.type)}
          </span>

          {isBlockDeactivated && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100/90 border border-amber-300 px-2 py-0.5 rounded-full shadow-2xs dark:text-amber-300 dark:bg-amber-950/70 dark:border-amber-500/40">
              <EyeOff className="h-3 w-3 text-amber-600 dark:text-amber-400" />
              Desativado (oculto para o aluno)
            </span>
          )}

          {isDisabled && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full shadow-xs dark:text-amber-300 dark:bg-amber-950/70 dark:border-amber-500/40">
              <AlertCircle className="h-3 w-3 text-amber-500 dark:text-amber-400" />
              ⚠️ Tipo desabilitado no curso
            </span>
          )}

          {isSelected && (
            <span className="text-[9px] font-bold text-pink-600 bg-pink-100 px-1.5 py-0.2 rounded dark:text-pink-400 dark:bg-pink-950/50">
              Ponto de inserção ativo
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity flex-wrap justify-end">
          {/* Botão de Geração / Regeneração com IA Avançada */}
          {isRegenerable && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isRegenerating || isBlockDeactivated}
              onClick={handleRegenerateBlock}
              title="Gerar ou enriquecer conteúdo deste bloco com IA Avançada"
              className={cn(
                'min-h-[36px] sm:min-h-[32px] px-2.5 rounded-xl text-xs font-bold gap-1.5 transition-all shadow-xs',
                isRegenerating
                  ? 'bg-gradient-to-r from-violet-600 to-pink-500 text-white animate-pulse'
                  : 'text-violet-700 bg-violet-50 hover:bg-violet-100 hover:text-violet-900 border border-violet-200 dark:bg-violet-950/70 dark:text-violet-300 dark:border-violet-800/50 dark:hover:bg-violet-900',
              )}
            >
              {isRegenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                  <span className="text-[11px] font-semibold">Gerando com IA...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-pink-500 dark:text-pink-400" />
                  <span className="text-[11px] font-bold">Gerar com IA</span>
                </>
              )}
            </Button>
          )}

          {/* Botão COLAR texto no bloco */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleInternalPaste}
            title="Colar texto da área de transferência neste bloco"
            className="min-h-[36px] sm:min-h-[32px] px-2 rounded-xl text-xs font-bold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 dark:text-indigo-300 dark:hover:text-white dark:hover:bg-indigo-950/60 transition-all gap-1"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-indigo-500" />
            <span className="text-[10px] hidden md:inline">Colar</span>
          </Button>

          {/* Botão IMPORTAR conteúdo (PDF/Word/Excel/HTML/JSON) para o bloco */}
          {onImportContent && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation()
                onImportContent()
              }}
              title="Importar documento de fora para dentro deste bloco (PDF, Word, Excel, PPT, HTML, JSON)"
              className="min-h-[36px] sm:min-h-[32px] px-2 rounded-xl text-xs font-bold text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:text-white dark:hover:bg-emerald-950/60 transition-all gap-1"
            >
              <Upload className="h-3.5 w-3.5 text-emerald-500" />
              <span className="text-[10px] hidden md:inline">Importar</span>
            </Button>
          )}

          {/* Botão DESATIVAR / ATIVAR Bloco (Toggle) */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleInternalToggleDisabled}
            title={
              isBlockDeactivated
                ? 'Reativar bloco (tornar visível para o aluno)'
                : 'Desativar bloco (ocultar para o aluno sem excluir do editor)'
            }
            className={cn(
              'min-h-[36px] sm:min-h-[32px] px-2 rounded-xl text-xs font-bold transition-all gap-1',
              isBlockDeactivated
                ? 'text-amber-800 bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/70 dark:text-amber-300'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800',
            )}
          >
            {isBlockDeactivated ? (
              <>
                <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                <span className="text-[10px]">Desativado</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-slate-500" />
                <span className="text-[10px] hidden md:inline">Ativo</span>
              </>
            )}
          </Button>

          {/* Mover para cima */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isFirst}
            onClick={(e) => {
              e.stopPropagation()
              onMoveUp()
            }}
            title="Mover para cima"
            className="min-h-[36px] min-w-[36px] sm:min-h-[32px] sm:min-w-[32px] rounded-xl text-slate-600 hover:text-slate-900 hover:bg-violet-100 disabled:opacity-30 dark:text-slate-300 dark:hover:text-white dark:hover:bg-violet-900/40"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </Button>

          {/* Mover para baixo */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isLast}
            onClick={(e) => {
              e.stopPropagation()
              onMoveDown()
            }}
            title="Mover para baixo"
            className="min-h-[36px] min-w-[36px] sm:min-h-[32px] sm:min-w-[32px] rounded-xl text-slate-600 hover:text-slate-900 hover:bg-violet-100 disabled:opacity-30 dark:text-slate-300 dark:hover:text-white dark:hover:bg-violet-900/40"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </Button>

          {/* EXCLUIR Bloco */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onDelete()
            }}
            title="Excluir bloco definitivamente"
            className="min-h-[36px] min-w-[36px] sm:min-h-[32px] sm:min-w-[32px] rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-100 dark:text-rose-400 dark:hover:text-rose-200 dark:hover:bg-rose-950/50"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Banner de erro com botão "Tentar de novo" */}
      {regenError && (
        <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-950/40 p-2.5 flex items-center justify-between gap-2 text-rose-300 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span className="truncate">{regenError}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRegenerateBlock}
            className="h-6 px-2 text-[10px] font-bold border-rose-700 bg-rose-950 text-rose-200 hover:bg-rose-900/80 rounded-md shrink-0"
          >
            <RefreshCw className="h-2.5 w-2.5 mr-1" />
            Tentar de novo
          </Button>
        </div>
      )}

      {/* Renderização do Bloco Conforme o Tipo */}
      <div className="space-y-3">
        {/* 1. PARÁGRAFO */}
        {block.type === 'paragraph' && (
          <div className="space-y-1.5">
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              placeholder="Clique para digitar o texto deste parágrafo..."
              rows={3}
              className={cn(
                'w-full bg-white border-violet-100 text-slate-800 text-sm leading-relaxed rounded-xl focus:border-violet-500 focus:ring-1 focus:ring-violet-500/50 resize-y dark:bg-slate-950/60 dark:border-slate-800 dark:text-slate-200',
                getBlockStylesClass(block.blockStyles),
              )}
              style={getBlockStylesProps(block.blockStyles).style}
            />
            {(block.blockStyles?.bold ||
              block.blockStyles?.italic ||
              block.blockStyles?.underline ||
              block.blockStyles?.strike ||
              block.blockStyles?.align ||
              block.blockStyles?.font) && (
              <p className="text-[10px] font-semibold text-violet-500 dark:text-violet-400">
                Formatação ativa neste bloco (aplicada também no player do aluno).
              </p>
            )}
          </div>
        )}

        {/* 2. TÍTULO / SUBTÍTULO */}
        {block.type === 'heading' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-bold">Nível:</span>
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                {([1, 2, 3] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onChange({ level: lvl })}
                    className={cn(
                      'px-2 py-0.5 text-[10px] font-black rounded-md transition-all',
                      (block.level || 1) === lvl
                        ? 'bg-violet-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    H{lvl}
                  </button>
                ))}
              </div>
            </div>

            <Input
              value={block.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Digite o título principal da seção..."
              className={cn(
                'bg-slate-950/60 border-slate-800 text-white font-black rounded-xl focus:border-violet-500',
                block.level === 3 ? 'text-base' : block.level === 2 ? 'text-lg' : 'text-xl',
              )}
            />

            <Input
              value={block.subtitle || ''}
              onChange={(e) => onChange({ subtitle: e.target.value })}
              placeholder="Subtítulo ou contexto complementar (opcional)..."
              className="bg-slate-950/40 border-slate-800/80 text-violet-200/80 text-xs rounded-xl focus:border-violet-500"
            />
          </div>
        )}

        {/* 3. CITAÇÃO (BLOCKQUOTE ESTILIZADO) */}
        {block.type === 'quote' && (
          <div className="rounded-xl border-l-4 border-violet-500 bg-gradient-to-r from-violet-950/40 to-slate-900/20 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-violet-400">
              <Quote className="h-4 w-4" />
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Citação / Destaque
              </span>
            </div>
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              placeholder="Digite a frase marcante, citação de autor ou insight do módulo..."
              rows={2}
              className="w-full bg-slate-950/60 border-slate-800 text-slate-100 italic text-sm rounded-xl focus:border-violet-500 resize-none"
            />
            <Input
              value={block.quoteAuthor || ''}
              onChange={(e) => onChange({ quoteAuthor: e.target.value })}
              placeholder="Autor ou referência (ex: Steve Jobs / Guia Oficial)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 4. LISTA (COM MARCADORES OU NUMERADA) */}
        {block.type === 'list' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ listType: 'bullet' })}
                  className={cn(
                    'h-6 px-2 text-[10px] font-bold rounded-md',
                    block.listType !== 'ordered'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <List className="h-3 w-3 mr-1" /> Marcadores
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChange({ listType: 'ordered' })}
                  className={cn(
                    'h-6 px-2 text-[10px] font-bold rounded-md',
                    block.listType === 'ordered'
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-white',
                  )}
                >
                  <ListOrdered className="h-3 w-3 mr-1" /> Numerada
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const current = block.listItems || []
                  onChange({ listItems: [...current, `Novo item ${current.length + 1}`] })
                }}
                className="h-6 px-2 text-[10px] font-bold border-violet-800/60 bg-violet-950/40 text-violet-300 hover:bg-violet-900/60 rounded-md"
              >
                <Plus className="h-2.5 w-2.5 mr-1" /> Adicionar Item
              </Button>
            </div>

            <div className="space-y-1.5 pt-1">
              {(block.listItems || ['Item 1', 'Item 2', 'Item 3']).map((item, itemIdx) => (
                <div key={itemIdx} className="flex items-center gap-2">
                  <span className="text-xs text-violet-400 font-bold shrink-0 w-5 text-right">
                    {block.listType === 'ordered' ? `${itemIdx + 1}.` : '•'}
                  </span>
                  <Input
                    value={item}
                    onChange={(e) => {
                      const next = [...(block.listItems || [])]
                      next[itemIdx] = e.target.value
                      onChange({ listItems: next })
                    }}
                    placeholder={`Item ${itemIdx + 1}...`}
                    className="h-8 text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-lg focus:border-violet-500"
                  />
                  {(block.listItems || []).length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const next = (block.listItems || []).filter((_, idx) => idx !== itemIdx)
                        onChange({ listItems: next })
                      }}
                      className="h-7 w-7 text-slate-500 hover:text-rose-400 shrink-0"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. DIVISOR SIMPLES */}
        {block.type === 'divider' && (
          <div className="py-2 space-y-2">
            <div className="w-full border-t border-slate-700/80" />
            <p className="text-[10px] text-center text-slate-500 font-mono">
              Linha simples divisória
            </p>
          </div>
        )}

        {/* 6. DIVISOR GRADIENTE ROXO -> ROSA */}
        {block.type === 'spacer' && block.dividerVariant === 'gradient' && (
          <div className="py-3 space-y-2">
            <div className="h-1 w-full rounded-full bg-gradient-to-r from-violet-500 via-purple-500 to-pink-500 shadow-sm shadow-pink-500/20" />
            <p className="text-[10px] text-center text-pink-400/80 font-mono">
              Divisor gradiente oficial (Roxo → Rosa)
            </p>
          </div>
        )}

        {/* 7. ESPAÇADOR EM BRANCO (SPACER) */}
        {block.type === 'spacer' && block.dividerVariant !== 'gradient' && (
          <div className="py-2 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-bold">Altura do Respiro:</span>
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-800">
                {(['sm', 'md', 'lg'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => onChange({ spacerHeight: h })}
                    className={cn(
                      'px-2 py-0.5 text-[10px] font-bold rounded-md',
                      (block.spacerHeight || 'md') === h
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    {h === 'sm' ? 'Pequeno (16px)' : h === 'md' ? 'Médio (32px)' : 'Grande (64px)'}
                  </button>
                ))}
              </div>
            </div>
            <div
              className={cn(
                'w-full rounded-lg border border-dashed border-slate-800 bg-slate-950/40 flex items-center justify-center text-[10px] text-slate-500 font-mono select-none',
                block.spacerHeight === 'sm' ? 'h-6' : block.spacerHeight === 'lg' ? 'h-16' : 'h-10',
              )}
            >
              Espaço em branco{' '}
              {block.spacerHeight === 'sm' ? '16px' : block.spacerHeight === 'lg' ? '64px' : '32px'}
            </div>
          </div>
        )}

        {/* 8. DIVISOR COM TÍTULO CENTRALIZADO */}
        {block.type === 'divider-title' && (
          <div className="py-2 space-y-2">
            <div className="relative flex items-center justify-center py-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-violet-800/50" />
              </div>
              <div className="relative bg-slate-900 px-4">
                <Input
                  value={block.dividerTitle || ''}
                  onChange={(e) => onChange({ dividerTitle: e.target.value })}
                  placeholder="Título da seção centralizado..."
                  className="h-8 max-w-xs text-center text-xs font-black uppercase tracking-wider bg-slate-950 border-violet-800 text-violet-300 rounded-full focus:border-violet-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* 9. IMAGEM POR URL */}
        {block.type === 'image' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-violet-400" />
                URL da Imagem:
              </label>
              <Input
                value={block.url || ''}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder="https://exemplo.com/imagem.png ou https://img.usecurling.com/p/800/400?q=study"
                className="text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500"
              />
            </div>

            {block.url ? (
              <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-slate-950/80 max-h-72 flex items-center justify-center">
                <img
                  src={block.url}
                  alt={block.caption || 'Mídia da aula'}
                  className="max-h-72 w-full object-contain"
                  onError={(e) => {
                    // Fallback visual caso falhe
                    ;(e.target as HTMLElement).style.display = 'none'
                  }}
                />
              </div>
            ) : (
              <div className="p-6 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex flex-col items-center justify-center text-center text-slate-500">
                <ImageIcon className="h-6 w-6 mb-1 text-slate-600" />
                <p className="text-xs font-medium">Nenhuma imagem carregada</p>
                <p className="text-[10px] text-slate-600">Insira uma URL direta acima</p>
              </div>
            )}

            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Legenda da imagem (opcional)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 10. VÍDEO EMBED (YouTube / Vimeo) */}
        {block.type === 'video' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <VideoIcon className="h-3.5 w-3.5 text-pink-400" />
                Link do Vídeo (YouTube ou Vimeo):
              </label>
              <Input
                value={block.url || ''}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder="https://www.youtube.com/watch?v=... ou https://vimeo.com/..."
                className="text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500"
              />
            </div>

            {(() => {
              const embedUrl = extractVideoEmbedUrl(block.url)
              if (embedUrl) {
                return (
                  <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-lg">
                    <iframe
                      src={embedUrl}
                      title="Vídeo do módulo"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 w-full h-full"
                    />
                  </div>
                )
              }
              return (
                <div className="p-6 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex flex-col items-center justify-center text-center text-slate-500">
                  <VideoIcon className="h-6 w-6 mb-1 text-slate-600" />
                  <p className="text-xs font-medium">Cole um link de YouTube ou Vimeo</p>
                  <p className="text-[10px] text-slate-600">
                    O player responsivo será gerado automaticamente
                  </p>
                </div>
              )
            })()}

            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Anotação ou legenda do vídeo (opcional)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 11. ÁUDIO EMBED */}
        {block.type === 'audio' && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Music className="h-3.5 w-3.5 text-violet-400" />
                URL do Áudio ou Podcast (.mp3, SoundCloud, etc):
              </label>
              <Input
                value={block.url || ''}
                onChange={(e) => onChange({ url: e.target.value })}
                placeholder="https://exemplo.com/audio.mp3 ou link de áudio direto"
                className="text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-xl focus:border-violet-500"
              />
            </div>

            {block.url ? (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                <audio controls className="w-full">
                  <source src={block.url} />
                  Seu navegador não suporta reprodução de áudio.
                </audio>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 flex items-center justify-center gap-2 text-slate-500 text-xs">
                <Music className="h-4 w-4" />
                <span>Insira o link de áudio acima</span>
              </div>
            )}

            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Título ou descrição do áudio/podcast..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-300 rounded-lg focus:border-violet-500"
            />
          </div>
        )}

        {/* 12. GALERIA SIMPLES (2+ IMAGENS EM GRID) */}
        {block.type === 'gallery' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <ImageIcon className="h-3.5 w-3.5 text-pink-400" />
                Grid de Imagens ({(block.images || []).length}):
              </label>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const current = block.images || []
                  onChange({
                    images: [
                      ...current,
                      {
                        url: `https://img.usecurling.com/p/600/400?q=workspace&sig=${current.length + 1}`,
                        caption: `Foto ${current.length + 1}`,
                      },
                    ],
                  })
                }}
                className="h-6 px-2 text-[10px] font-bold border-violet-800/60 bg-violet-950/40 text-violet-300 hover:bg-violet-900/60 rounded-md"
              >
                <Plus className="h-2.5 w-2.5 mr-1" /> Adicionar Imagem
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {(block.images || []).map((img, imgIdx) => (
                <div
                  key={imgIdx}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 space-y-2 relative group/img"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400">Foto #{imgIdx + 1}</span>
                    {(block.images || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = (block.images || []).filter((_, idx) => idx !== imgIdx)
                          onChange({ images: next })
                        }}
                        className="text-slate-500 hover:text-rose-400 text-xs"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {img.url && (
                    <div className="h-28 rounded-lg overflow-hidden bg-slate-900 border border-slate-800">
                      <img
                        src={img.url}
                        alt={img.caption || `Imagem ${imgIdx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          ;(e.target as HTMLElement).style.display = 'none'
                        }}
                      />
                    </div>
                  )}

                  <Input
                    value={img.url}
                    onChange={(e) => {
                      const next = [...(block.images || [])]
                      next[imgIdx] = { ...next[imgIdx], url: e.target.value }
                      onChange({ images: next })
                    }}
                    placeholder="URL da imagem..."
                    className="h-7 text-[11px] bg-slate-950/80 border-slate-800 text-slate-200 rounded-md"
                  />
                  <Input
                    value={img.caption || ''}
                    onChange={(e) => {
                      const next = [...(block.images || [])]
                      next[imgIdx] = { ...next[imgIdx], caption: e.target.value }
                      onChange({ images: next })
                    }}
                    placeholder="Legenda (opcional)..."
                    className="h-6 text-[10px] bg-slate-950/40 border-slate-800/80 text-slate-400 rounded-md"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 13. ENQUETE (POLL) */}
        {block.type === 'poll' && (
          <div className="rounded-xl border border-violet-800/40 bg-gradient-to-br from-violet-950/40 to-slate-900/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-violet-900/30">
              <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                <BarChart2 className="h-4 w-4 text-violet-400" />
                Pergunta da Enquete:
              </span>
              <span className="text-[10px] text-slate-400">
                {(block.pollOptions || []).length} opções (2 a 4)
              </span>
            </div>

            <Input
              value={block.pollQuestion || ''}
              onChange={(e) => onChange({ pollQuestion: e.target.value })}
              placeholder="Ex: Qual foi a maior dificuldade que você encontrou nesta etapa?"
              className="bg-slate-950/80 border-slate-800 text-white font-bold text-xs rounded-xl focus:border-violet-500"
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-400">
                  Alternativas de Voto:
                </label>
                {(block.pollOptions || []).length < 4 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const current = block.pollOptions || []
                      const nextLetter =
                        ['A', 'B', 'C', 'D'][current.length] || `Opção ${current.length + 1}`
                      onChange({
                        pollOptions: [
                          ...current,
                          {
                            id: `opt_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
                            text: `Nova opção (${nextLetter})`,
                          },
                        ],
                      })
                    }}
                    className="h-6 px-2 text-[10px] font-bold text-violet-300 hover:text-white hover:bg-violet-900/40 rounded-md"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Adicionar Opção
                  </Button>
                )}
              </div>

              {(
                block.pollOptions || [
                  { id: 'opt_1', text: 'Entendi tudo perfeitamente' },
                  { id: 'opt_2', text: 'Preciso rever os passos práticos' },
                ]
              ).map((opt, optIdx) => (
                <div key={opt.id || optIdx} className="flex items-center gap-2">
                  <span className="text-[11px] font-black text-violet-400 w-5 text-right shrink-0">
                    {optIdx + 1}.
                  </span>
                  <Input
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...(block.pollOptions || [])]
                      next[optIdx] = { ...next[optIdx], text: e.target.value }
                      onChange({ pollOptions: next })
                    }}
                    placeholder={`Texto da opção ${optIdx + 1}...`}
                    className="h-7 text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-lg focus:border-violet-500"
                  />
                  {(block.pollOptions || []).length > 2 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        const next = (block.pollOptions || []).filter((_, idx) => idx !== optIdx)
                        onChange({ pollOptions: next })
                      }}
                      className="h-7 w-7 text-slate-500 hover:text-rose-400 shrink-0"
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 14. AVISO / DESTAQUE (CALLOUT) */}
        {block.type === 'callout' && (
          <div
            className={cn(
              'rounded-xl border p-3.5 space-y-2.5 transition-all',
              block.calloutVariant === 'warning'
                ? 'border-amber-500/50 bg-amber-950/20 text-amber-200'
                : block.calloutVariant === 'success'
                  ? 'border-emerald-500/50 bg-emerald-950/20 text-emerald-200'
                  : 'border-sky-500/50 bg-sky-950/20 text-sky-200',
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {block.calloutVariant === 'warning' ? (
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                ) : block.calloutVariant === 'success' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Info className="h-4 w-4 text-sky-400" />
                )}
                <span className="text-xs font-bold uppercase tracking-wider">
                  Bloco de Destaque / Aviso
                </span>
              </div>

              {/* Seletor de Tipo de Callout */}
              <div className="inline-flex rounded-lg bg-slate-950/80 p-0.5 border border-slate-800">
                {(['info', 'warning', 'success'] as const).map((variant) => (
                  <button
                    key={variant}
                    type="button"
                    onClick={() => onChange({ calloutVariant: variant })}
                    className={cn(
                      'px-2 py-0.5 text-[10px] font-bold rounded-md capitalize transition-all',
                      (block.calloutVariant || 'info') === variant
                        ? variant === 'warning'
                          ? 'bg-amber-600 text-white'
                          : variant === 'success'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white',
                    )}
                  >
                    {variant === 'info'
                      ? 'Informativo'
                      : variant === 'warning'
                        ? 'Atenção'
                        : 'Sucesso'}
                  </button>
                ))}
              </div>
            </div>

            <Input
              value={block.calloutTitle || ''}
              onChange={(e) => onChange({ calloutTitle: e.target.value })}
              placeholder="Título do aviso (ex: Ponto de Atenção Importante)..."
              className="h-8 text-xs font-black bg-slate-950/80 border-slate-800 text-white rounded-lg focus:border-violet-500"
            />

            <Textarea
              value={block.calloutText || ''}
              onChange={(e) => onChange({ calloutText: e.target.value })}
              placeholder="Conteúdo descritivo do aviso ou recomendação pedagógica..."
              rows={2}
              className="w-full text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-lg focus:border-violet-500 resize-none"
            />
          </div>
        )}

        {/* 15. BOTÃO / CTA */}
        {block.type === 'cta' && (
          <div className="rounded-xl border border-pink-900/40 bg-gradient-to-r from-violet-950/30 via-slate-900/40 to-pink-950/30 p-3.5 space-y-3">
            <div className="flex items-center gap-2 pb-1 border-b border-pink-900/30">
              <LinkIcon className="h-4 w-4 text-pink-400" />
              <span className="text-xs font-bold text-pink-300">
                Configuração do Botão / Chamada para Ação (CTA):
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">Rótulo do Botão:</label>
                <Input
                  value={block.ctaLabel || ''}
                  onChange={(e) => onChange({ ctaLabel: e.target.value })}
                  placeholder="Ex: Acessar Arquivo de Apoio"
                  className="h-8 text-xs bg-slate-950/80 border-slate-800 text-white font-bold rounded-lg focus:border-pink-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Link de Destino (URL):
                </label>
                <Input
                  value={block.ctaUrl || ''}
                  onChange={(e) => onChange({ ctaUrl: e.target.value })}
                  placeholder="https://..."
                  className="h-8 text-xs bg-slate-950/80 border-slate-800 text-slate-200 rounded-lg focus:border-pink-500"
                />
              </div>
            </div>

            <Input
              value={block.ctaDescription || ''}
              onChange={(e) => onChange({ ctaDescription: e.target.value })}
              placeholder="Texto de apoio abaixo do botão (opcional)..."
              className="h-7 text-xs bg-slate-950/50 border-slate-800 text-slate-400 rounded-lg"
            />

            {/* Prévia do Botão Estilizado (Gradiente Roxo -> Rosa) */}
            <div className="pt-2 flex flex-col items-center justify-center p-3 rounded-lg bg-slate-950/50 border border-slate-800/80">
              <span className="text-[10px] text-slate-400 mb-1.5 uppercase tracking-wider font-bold">
                Prévia Visual no Player
              </span>
              <button
                type="button"
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-500 text-white font-black text-xs shadow-md shadow-pink-500/20 hover:opacity-95 transition-all inline-flex items-center gap-2"
              >
                <span>{block.ctaLabel || 'Acessar Conteúdo'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* 16. QUIZ DA AULA */}
        {block.type === 'quiz' && (
          <div className="rounded-xl border border-violet-800/50 bg-gradient-to-br from-purple-950/40 to-slate-900/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-violet-900/30">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-pink-400" />
                <span className="text-xs font-bold text-violet-200">Quiz Interativo da Aula</span>
                {block.quizId && (
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/50">
                    Vinculado ✓
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-amber-300 font-bold">
                <Sparkles className="h-3 w-3" />
                <span>+{block.quizXpReward || 20} XP</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">Título do Quiz:</label>
              <Input
                value={block.quizTitle || ''}
                onChange={(e) => onChange({ quizTitle: e.target.value })}
                placeholder="Ex: Verificação de Aprendizagem do Módulo"
                className="h-8 text-xs font-black bg-slate-950/80 border-slate-800 text-white rounded-lg focus:border-violet-500"
              />
            </div>

            {/* Lista de Questões do Bloco Quiz */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-slate-400">
                  Questões Cadastradas ({(block.quizQuestions || []).length}):
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const current = block.quizQuestions || []
                    const nextNum = current.length + 1
                    onChange({
                      quizQuestions: [
                        ...current,
                        {
                          id: `q_${Date.now()}_${nextNum}`,
                          statement: `Pergunta da questão #${nextNum}...`,
                          options: [
                            { id: 'a', text: 'Alternativa correta' },
                            { id: 'b', text: 'Alternativa incorreta' },
                            { id: 'c', text: 'Outra opção incorreta' },
                            { id: 'd', text: 'Mais uma alternativa' },
                          ],
                          correct_option: 'a',
                          explanation: 'Justificativa didática da resposta.',
                        },
                      ],
                    })
                  }}
                  className="h-6 px-2 text-[10px] font-bold text-violet-300 hover:text-white hover:bg-violet-900/40 rounded-md"
                >
                  <Plus className="h-3 w-3 mr-1" /> Adicionar Questão
                </Button>
              </div>

              {(block.quizQuestions || []).map((q, qIdx) => (
                <div
                  key={q.id || qIdx}
                  className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-pink-400">
                      Questão {qIdx + 1}
                    </span>
                    {(block.quizQuestions || []).length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = (block.quizQuestions || []).filter((_, idx) => idx !== qIdx)
                          onChange({ quizQuestions: next })
                        }}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <Input
                    value={q.statement}
                    onChange={(e) => {
                      const next = [...(block.quizQuestions || [])]
                      next[qIdx] = { ...next[qIdx], statement: e.target.value }
                      onChange({ quizQuestions: next })
                    }}
                    placeholder="Enunciado da questão..."
                    className="h-7 text-xs bg-slate-900 border-slate-800 text-white rounded-md"
                  />

                  {/* Alternativas */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                    {(q.options || []).map((opt, oIdx) => (
                      <div key={opt.id || oIdx} className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...(block.quizQuestions || [])]
                            next[qIdx] = { ...next[qIdx], correct_option: opt.id }
                            onChange({ quizQuestions: next })
                          }}
                          className={cn(
                            'w-5 h-5 rounded flex items-center justify-center font-bold text-[10px] shrink-0 uppercase transition-all',
                            q.correct_option === opt.id
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-800 text-slate-400 hover:text-white',
                          )}
                          title={
                            q.correct_option === opt.id
                              ? 'Opção correta'
                              : 'Clique para definir como correta'
                          }
                        >
                          {opt.id}
                        </button>
                        <Input
                          value={opt.text}
                          onChange={(e) => {
                            const next = [...(block.quizQuestions || [])]
                            const nextOpts = [...next[qIdx].options]
                            nextOpts[oIdx] = { ...nextOpts[oIdx], text: e.target.value }
                            next[qIdx] = { ...next[qIdx], options: nextOpts }
                            onChange({ quizQuestions: next })
                          }}
                          placeholder={`Alternativa ${opt.id}...`}
                          className="h-6 text-[11px] bg-slate-900 border-slate-800 text-slate-200 rounded-md"
                        />
                      </div>
                    ))}
                  </div>

                  <Input
                    value={q.explanation || ''}
                    onChange={(e) => {
                      const next = [...(block.quizQuestions || [])]
                      next[qIdx] = { ...next[qIdx], explanation: e.target.value }
                      onChange({ quizQuestions: next })
                    }}
                    placeholder="Explicação do gabarito (visível após responder)..."
                    className="h-6 text-[10px] bg-slate-900/60 border-slate-800/80 text-slate-400 rounded-md"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 17. TAREFA / ENTREGA (ASSIGNMENT) */}
        {block.type === 'assignment' && (
          <div className="rounded-xl border border-emerald-900/40 bg-gradient-to-br from-emerald-950/20 via-slate-900/50 to-slate-950 p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-emerald-900/30">
              <div className="flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-bold text-emerald-300">
                  Tarefa Prática / Entrega de Aluno
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                Pontuação máxima: {block.assignmentMaxScore || 100} pts
              </span>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">
                Título do Exercício ou Desafio:
              </label>
              <Input
                value={block.assignmentTitle || ''}
                onChange={(e) => onChange({ assignmentTitle: e.target.value })}
                placeholder="Ex: Entrega do Projeto Prático: Planilha Formatada"
                className="h-8 text-xs font-black bg-slate-950/80 border-slate-800 text-white rounded-lg focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">
                Instruções e Critérios de Avaliação:
              </label>
              <Textarea
                value={block.assignmentInstructions || ''}
                onChange={(e) => onChange({ assignmentInstructions: e.target.value })}
                placeholder="Descreva o que o aluno deve desenvolver, como testar e o formato esperado da resposta..."
                rows={3}
                className="w-full text-xs bg-slate-950/60 border-slate-800 text-slate-200 rounded-lg focus:border-emerald-500 resize-y"
              />
            </div>

            <Input
              value={block.assignmentPlaceholder || ''}
              onChange={(e) => onChange({ assignmentPlaceholder: e.target.value })}
              placeholder="Texto guia no campo de resposta do aluno (placeholder)..."
              className="h-7 text-xs bg-slate-950/40 border-slate-800/80 text-slate-400 rounded-lg"
            />
          </div>
        )}

        {/* 18. CONTEÚDO EMBED (CAPTURA 2) */}
        {block.type === 'embed' && (
          <div className="rounded-xl border border-violet-800/50 bg-slate-950/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-violet-900/30">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-violet-400" />
                <span className="text-xs font-bold text-white">
                  Conteúdo Embed (SlideShare, Spotify, YouTube, etc)
                </span>
              </div>
              <span className="text-[10px] text-slate-400">
                Altura: {block.embedHeight || '400px'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Título (Opcional):
                </label>
                <Input
                  value={block.title || ''}
                  onChange={(e) => onChange({ title: e.target.value })}
                  placeholder="Ex: Apresentação do Curso"
                  className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400">
                  Altura do Container:
                </label>
                <Input
                  value={block.embedHeight || '400px'}
                  onChange={(e) => onChange({ embedHeight: e.target.value })}
                  placeholder="400px"
                  className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">
                URL / Fonte do Embed:
              </label>
              <Input
                value={block.embedUrl || block.url || ''}
                onChange={(e) => onChange({ embedUrl: e.target.value, url: e.target.value })}
                placeholder="https://..."
                className="h-8 text-xs bg-slate-900 border-slate-800 font-mono text-violet-300 rounded-lg"
              />
            </div>

            {/* Prévia ao vivo do embed */}
            {block.embedUrl || block.url ? (
              <div
                className="w-full rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-inner"
                style={{ height: block.embedHeight || '320px', maxHeight: '420px' }}
              >
                <iframe
                  src={block.embedUrl || block.url}
                  title={block.title || 'Embed'}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 text-center text-xs text-slate-500">
                Insira ou configure a URL de embed para exibir o player aqui.
              </div>
            )}
          </div>
        )}

        {/* 19. CARROSSEL (CAPTURA 3) */}
        {block.type === 'carousel' && (
          <div className="rounded-xl border border-violet-800/50 bg-slate-950/70 p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-violet-900/30">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-pink-400" />
                <span className="text-xs font-bold text-white">Carrossel de Slides e Imagens</span>
              </div>
              <span className="text-[10px] text-slate-400">
                Estilo:{' '}
                {block.carouselStyle === 'centered_bottom'
                  ? 'Centralizado com Texto Embaixo'
                  : 'Imagem Full com Texto Sobreposto'}
              </span>
            </div>

            {/* Resumo visual dos slides configurados */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-300">
                <span>{(block.carouselSlides || []).length} slides configurados</span>
                <span className="text-[10px] text-violet-400 font-mono">
                  {block.carouselStyle || 'full_overlay'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(block.carouselSlides || []).map((sld: any, idx: number) => (
                  <div
                    key={sld.id || idx}
                    className="relative aspect-video rounded-lg overflow-hidden border border-slate-800 bg-slate-900 group/cs"
                  >
                    <img
                      src={sld.imageUrl}
                      alt={sld.caption || `Slide ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-1.5">
                      <span className="text-[9px] font-bold text-white truncate">
                        {sld.caption || `Slide ${idx + 1}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 20. MAGICVIDEO (CAPTURA 1) */}
        {block.type === 'magicvideo' && (
          <div className="rounded-xl border border-fuchsia-800/50 bg-gradient-to-br from-violet-950/40 via-slate-950 to-pink-950/30 p-3.5 space-y-3">
            <div className="flex items-center justify-between pb-1 border-b border-violet-900/30">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-lg bg-gradient-to-tr from-violet-600 to-pink-500 flex items-center justify-center text-white">
                  <VideoIcon className="h-3 w-3" />
                </div>
                <span className="text-xs font-bold text-white">
                  MagicVideo: Apresentação com Avatar e Narração IA
                </span>
              </div>
              <span className="text-[10px] text-fuchsia-300 font-medium">
                {block.magicVideoAvatar?.name || 'Clarice Mendes'}
              </span>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">Título do Vídeo:</label>
              <Input
                value={block.title || block.magicVideoTitle || ''}
                onChange={(e) =>
                  onChange({ title: e.target.value, magicVideoTitle: e.target.value })
                }
                placeholder="Ex: Videoaula: Estratégias Práticas"
                className="h-8 text-xs font-black bg-slate-900 border-slate-800 text-white rounded-lg"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-400">
                Roteiro Narrativo (TTS):
              </label>
              <Textarea
                value={block.magicVideoScript || ''}
                onChange={(e) => onChange({ magicVideoScript: e.target.value })}
                rows={3}
                placeholder="Texto narrado pelo apresentador virtual..."
                className="w-full text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg resize-y"
              />
            </div>

            {/* Mini preview do avatar e slides */}
            <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={
                    block.magicVideoAvatar?.avatarUrl ||
                    'https://img.usecurling.com/ppl/medium?gender=female&seed=42'
                  }
                  alt={block.magicVideoAvatar?.name || 'Avatar'}
                  className="w-9 h-9 rounded-xl object-cover border border-fuchsia-500 shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white truncate block">
                    {block.magicVideoAvatar?.name || 'Clarice Mendes'}
                  </span>
                  <span className="text-[10px] text-slate-400 truncate block">
                    {(block.magicVideoSlides || []).length} slides sincronizados
                  </span>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={() => {
                  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                    const text = block.magicVideoScript || ''
                    if (window.speechSynthesis.speaking) {
                      window.speechSynthesis.cancel()
                      toast.info('Narração pausada.')
                    } else if (text) {
                      const ut = new SpeechSynthesisUtterance(text)
                      ut.lang = 'pt-BR'
                      window.speechSynthesis.speak(ut)
                      toast.success('Ouvindo roteiro narrado...')
                    }
                  }
                }}
                className="h-7 px-2.5 text-[10px] rounded-lg bg-gradient-to-r from-violet-600 to-pink-500 text-white font-bold gap-1 shrink-0"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Ouvir</span>
              </Button>
            </div>
          </div>
        )}

        {/* 21. BLOCO DE CÓDIGO (CTLabs) */}
        {block.type === 'code' && (
          <div className="space-y-2 rounded-xl bg-slate-950 p-3.5 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-violet-400 font-mono">
                💻 Bloco de Código
              </span>
              <Input
                value={block.codeLanguage || 'javascript'}
                onChange={(e) => onChange({ codeLanguage: e.target.value })}
                placeholder="Linguagem (ex: javascript, python, sql)"
                className="h-6 w-32 text-[10px] bg-slate-900 border-slate-700 text-slate-300 rounded"
              />
            </div>
            <Textarea
              value={block.codeSnippet || ''}
              onChange={(e) => onChange({ codeSnippet: e.target.value })}
              rows={4}
              placeholder="// Digite ou cole o código aqui..."
              className="font-mono text-xs bg-slate-900 border-slate-800 text-emerald-400 rounded-lg"
            />
          </div>
        )}

        {/* 22. TABELA ESTRUTURADA (CTLabs) */}
        {block.type === 'table' && (
          <div className="space-y-2 rounded-xl bg-slate-950/70 p-3.5 border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">📊 Tabela de Dados</span>
              <span className="text-[10px] text-muted-foreground">
                {(block.tableData?.rows || []).length} linha(s) configurada(s)
              </span>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-slate-400">
                Cabeçalhos (separados por vírgula):
              </label>
              <Input
                value={(block.tableData?.headers || []).join(', ')}
                onChange={(e) =>
                  onChange({
                    tableData: {
                      headers: e.target.value.split(',').map((h) => h.trim()),
                      rows: block.tableData?.rows || [],
                    },
                  })
                }
                className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
              />
            </div>
          </div>
        )}

        {/* 23. SEÇÃO / CAIXA DE DESTAQUE */}
        {block.type === 'section' && (
          <div className="space-y-2 rounded-xl bg-gradient-to-br from-violet-950/30 to-slate-950 p-3.5 border border-violet-800/50">
            <label className="text-[11px] font-bold text-violet-300">Título da Seção:</label>
            <Input
              value={block.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Ex: Módulo Especial"
              className="h-8 text-xs font-bold bg-slate-900 border-slate-800 text-white rounded-lg"
            />
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              rows={2}
              placeholder="Conteúdo destacado..."
              className="text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg"
            />
          </div>
        )}

        {/* 24. COLUNAS (2) */}
        {block.type === 'columns2' && (
          <div className="space-y-2 rounded-xl bg-slate-950/60 p-3.5 border border-slate-800">
            <label className="text-[11px] font-bold text-slate-300">Layout 2 Colunas:</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Textarea
                value={block.columnLeftContent || ''}
                onChange={(e) => onChange({ columnLeftContent: e.target.value })}
                rows={3}
                placeholder="Coluna da Esquerda..."
                className="text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg"
              />
              <Textarea
                value={block.columnRightContent || ''}
                onChange={(e) => onChange({ columnRightContent: e.target.value })}
                rows={3}
                placeholder="Coluna da Direita..."
                className="text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg"
              />
            </div>
          </div>
        )}

        {/* 25. PAUSA DO ASSINANTE */}
        {block.type === 'subscriber_pause' && (
          <div className="rounded-xl border border-amber-600/50 bg-amber-950/20 p-3.5 space-y-2">
            <span className="text-xs font-bold text-amber-300">
              ⏸️ Pausa do Assinante · Checkpoint
            </span>
            <Input
              value={block.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Título do Checkpoint"
              className="h-8 text-xs font-bold bg-slate-900 border-slate-800 text-white rounded-lg"
            />
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              rows={2}
              placeholder="Instrução para pausa e reflexão..."
              className="text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg"
            />
          </div>
        )}

        {/* 26. ÍNDICE (TOC) */}
        {block.type === 'toc' && (
          <div className="rounded-xl border border-violet-800/40 bg-slate-950/70 p-3.5 space-y-1">
            <span className="text-xs font-bold text-violet-300">📖 Índice Automático (TOC)</span>
            <p className="text-[11px] text-muted-foreground">
              Este bloco compila automaticamente todos os cabeçalhos (H1, H2, H3) da aula no player
              do aluno.
            </p>
          </div>
        )}

        {/* 27. ANEXO DE ARQUIVO */}
        {block.type === 'file_attachment' && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 space-y-2">
            <span className="text-xs font-bold text-slate-200">
              📎 Anexo de Arquivo para Download
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={block.fileName || ''}
                onChange={(e) => onChange({ fileName: e.target.value })}
                placeholder="Nome do arquivo (ex: roteiro.pdf)"
                className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
              />
              <Input
                value={block.fileSize || ''}
                onChange={(e) => onChange({ fileSize: e.target.value })}
                placeholder="Tamanho (ex: 1.2 MB)"
                className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
              />
            </div>
            <Input
              value={block.fileUrl || ''}
              onChange={(e) => onChange({ fileUrl: e.target.value })}
              placeholder="URL do arquivo / anexo"
              className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
            />
          </div>
        )}

        {/* 28. MERGE TAGS */}
        {block.type === 'merge_tags' && (
          <div className="rounded-xl border border-purple-800/40 bg-purple-950/20 p-3.5 space-y-2">
            <span className="text-xs font-bold text-purple-300">🏷️ Merge Tags Personalizadas</span>
            <p className="text-[10px] text-muted-foreground">
              Tags suportadas: &#123;&#123;aluno.nome&#125;&#125;,
              &#123;&#123;curso.nome&#125;&#125;, &#123;&#123;turma.nome&#125;&#125;
            </p>
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              rows={2}
              placeholder="Olá, {{aluno.nome}}! Bem-vindo ao {{curso.nome}}..."
              className="text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg"
            />
          </div>
        )}

        {/* 29. ETIQUETA DE PREÇO */}
        {block.type === 'price_tag' && (
          <div className="rounded-xl border border-emerald-800/40 bg-emerald-950/20 p-3.5 space-y-2">
            <span className="text-xs font-bold text-emerald-300">
              💲 Etiqueta de Preço / Oferta
            </span>
            <div className="grid grid-cols-2 gap-2">
              <Input
                value={block.priceValue || ''}
                onChange={(e) => onChange({ priceValue: e.target.value })}
                placeholder="Preço (ex: R$ 497)"
                className="h-8 text-xs font-black bg-slate-900 border-slate-800 text-emerald-400 rounded-lg"
              />
              <Input
                value={block.priceOriginal || ''}
                onChange={(e) => onChange({ priceOriginal: e.target.value })}
                placeholder="Preço anterior (ex: R$ 997)"
                className="h-8 text-xs bg-slate-900 border-slate-800 text-slate-400 rounded-lg"
              />
            </div>
            <Input
              value={block.priceCtaText || ''}
              onChange={(e) => onChange({ priceCtaText: e.target.value })}
              placeholder="Texto do Botão CTA (ex: Garantir Vaga)"
              className="h-8 text-xs bg-slate-900 border-slate-800 text-white rounded-lg"
            />
          </div>
        )}

        {/* 30. LISTA DE TAREFAS */}
        {block.type === 'task_list' && (
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2">
            <span className="text-xs font-bold text-slate-200">
              ☑️ Lista de Tarefas / Checklist
            </span>
            <Input
              value={block.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Título da lista de tarefas"
              className="h-8 text-xs font-bold bg-slate-900 border-slate-800 text-white rounded-lg"
            />
            <div className="space-y-1">
              {(block.taskItems || []).map((t, idx) => (
                <div key={t.id || idx} className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={t.completed}
                    onChange={(e) => {
                      const updated = [...(block.taskItems || [])]
                      updated[idx] = { ...t, completed: e.target.checked }
                      onChange({ taskItems: updated })
                    }}
                    className="rounded border-slate-700 bg-slate-900 text-violet-600"
                  />
                  <input
                    type="text"
                    value={t.text}
                    onChange={(e) => {
                      const updated = [...(block.taskItems || [])]
                      updated[idx] = { ...t, text: e.target.value }
                      onChange({ taskItems: updated })
                    }}
                    className="h-7 flex-1 text-xs bg-slate-900/60 border border-slate-800 text-slate-200 rounded px-2"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 31. IMAGEM GERADA POR IA (SVG ou Procedural) */}
        {block.type === 'ai_image' && (
          <div className="rounded-xl border border-fuchsia-800/40 bg-fuchsia-950/20 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-fuchsia-300">
                ✨ Imagem Ilustrativa por IA
              </span>
              <span className="text-[10px] text-fuchsia-400 font-mono uppercase">
                {block.imageStyle || 'cover'}
              </span>
            </div>
            {block.url && (
              <div className="rounded-lg overflow-hidden border border-slate-800 max-h-56 flex items-center justify-center bg-black/40">
                <img
                  src={block.url}
                  alt={block.caption || 'Imagem IA'}
                  className="max-h-52 w-auto object-contain"
                />
              </div>
            )}
            <Input
              value={block.caption || ''}
              onChange={(e) => onChange({ caption: e.target.value })}
              placeholder="Legenda da imagem"
              className="h-8 text-xs bg-slate-900 border-slate-800 text-slate-300 rounded-lg"
            />
          </div>
        )}

        {/* 32. MAPA MENTAL ESTRUTURADO */}
        {block.type === 'mindmap' && (
          <div className="rounded-xl border border-violet-800/40 bg-violet-950/20 p-3.5 space-y-2">
            <span className="text-xs font-bold text-violet-300">🧠 Mapa Mental Estruturado</span>
            <Input
              value={block.title || ''}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="Conceito Central do Mapa"
              className="h-8 text-xs font-bold bg-slate-900 border-slate-800 text-white rounded-lg"
            />
            <Textarea
              value={block.content || ''}
              onChange={(e) => onChange({ content: e.target.value })}
              rows={3}
              placeholder="Estrutura de ramos e subtópicos..."
              className="text-xs bg-slate-900 border-slate-800 text-slate-200 rounded-lg"
            />
          </div>
        )}
      </div>
    </div>
  )
}

function getBlockLabel(type: MagicAuthorBlock['type']): string {
  switch (type) {
    case 'paragraph':
      return 'Parágrafo'
    case 'heading':
      return 'Título / Subtítulo'
    case 'quote':
      return 'Citação em Destaque'
    case 'list':
      return 'Lista'
    case 'divider':
      return 'Linha Simples'
    case 'spacer':
      return 'Espaço / Gradiente'
    case 'divider-title':
      return 'Divisor com Título'
    case 'image':
      return 'Imagem'
    case 'video':
      return 'Vídeo Embed'
    case 'audio':
      return 'Áudio Embed'
    case 'gallery':
      return 'Galeria de Imagens'
    case 'poll':
      return 'Enquete Interativa'
    case 'callout':
      return 'Aviso / Destaque'
    case 'cta':
      return 'Botão / CTA'
    case 'quiz':
      return 'Quiz da Aula'
    case 'assignment':
      return 'Tarefa / Entrega'
    case 'embed':
      return 'Conteúdo Embed'
    case 'carousel':
      return 'Carrossel'
    case 'magicvideo':
      return 'MagicVideo'
    case 'code':
      return 'Bloco de Código'
    case 'table':
      return 'Tabela Estruturada'
    case 'section':
      return 'Seção Destacada'
    case 'columns2':
      return 'Colunas (2)'
    case 'subscriber_pause':
      return 'Pausa do Assinante'
    case 'toc':
      return 'Índice (TOC)'
    case 'file_attachment':
      return 'Anexo de Arquivo'
    case 'merge_tags':
      return 'Merge Tags'
    case 'price_tag':
      return 'Etiqueta de Preço'
    case 'task_list':
      return 'Lista de Tarefas'
    case 'ai_image':
      return 'Imagem por IA'
    case 'mindmap':
      return 'Mapa Mental'
    default:
      return 'Bloco'
  }
}
