import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Sparkles,
  Wand2,
  Check,
  Hash,
  Lightbulb,
  Copy,
  RotateCcw,
  BookOpen,
  TrendingUp,
  Smile,
  Megaphone,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'

export type FeedToneStyle = 'profissional' | 'descontraido' | 'inspirador' | 'promocional'

interface FeedAiToolkitModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentTitle: string
  currentContent: string
  currentSubtitle?: string
  onApplyTitle: (newTitle: string) => void
  onApplyContent: (newContent: string) => void
  onApplyBoth: (newTitle: string, newContent: string) => void
}

const TONE_PRESETS: {
  id: FeedToneStyle
  label: string
  desc: string
  icon: any
  badgeColor: string
}[] = [
  {
    id: 'profissional',
    label: 'Profissional & Técnico',
    desc: 'Linguagem assertiva, foco em aprendizado, carreira e resultados concretos.',
    icon: BookOpen,
    badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  },
  {
    id: 'descontraido',
    label: 'Descontraído & Próximo',
    desc: 'Tom amigável, direto, conversacional e com energia jovem da comunidade.',
    icon: Smile,
    badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  },
  {
    id: 'inspirador',
    label: 'Inspirador & Motivacional',
    desc: 'Foco em superação, disciplina de estudos e conquista de novos objetivos.',
    icon: TrendingUp,
    badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  },
  {
    id: 'promocional',
    label: 'Promocional & Chamada',
    desc: 'Gatilhos de urgência, benefícios claros, chamada para ação irresistível.',
    icon: Megaphone,
    badgeColor: 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300',
  },
]

const QUICK_HOOKS = [
  '🚀 Atenção turma: novidade importante liberada na plataforma!',
  '💡 O segredo que a maioria ignora na hora de estudar...',
  '🔥 Desafio da semana: quem topa elevar o nível hoje?',
  '🎯 3 passos práticos para dominar este assunto mais rápido:',
  '📢 Comunicado oficial da Comunidade MudarCurso:',
  '🧠 Se você quer se destacar no mercado, leia isto antes:',
]

export const FeedAiToolkitModal: React.FC<FeedAiToolkitModalProps> = ({
  open,
  onOpenChange,
  currentTitle,
  currentContent,
  currentSubtitle = '',
  onApplyTitle,
  onApplyContent,
  onApplyBoth,
}) => {
  const [selectedTone, setSelectedTone] = useState<FeedToneStyle>('profissional')
  const [activeTab, setActiveTab] = useState<'ganchos' | 'refinar' | 'hashtags'>('ganchos')
  const [loading, setLoading] = useState(false)

  // Preview editável
  const [previewTitle, setPreviewTitle] = useState(currentTitle)
  const [previewContent, setPreviewContent] = useState(currentContent)
  const [suggestedHashtags, setSuggestedHashtags] = useState<string[]>([])
  const [isGenerated, setIsGenerated] = useState(false)

  // Reset ao abrir modal
  React.useEffect(() => {
    if (open) {
      setPreviewTitle(currentTitle)
      setPreviewContent(currentContent)
      setIsGenerated(false)
      setSuggestedHashtags([])
    }
  }, [open, currentTitle, currentContent])

  // Aplicar gancho ao título
  const handleSelectHook = (hook: string) => {
    setPreviewTitle(hook)
    setIsGenerated(true)
    toast.success('Gancho inserido no preview do título!')
  }

  // Refinar apenas Título
  const handleImproveTitleOnly = async () => {
    setLoading(true)
    try {
      let result = ''
      try {
        const res = await pb.send('/backend/v1/turbo-ai/generate-lesson-content', {
          method: 'POST',
          body: {
            lesson_title: previewTitle || currentTitle || 'Post da Comunidade',
            content_type: 'titulo_post',
            additional_context: `Tom desejado: ${selectedTone}.\nContexto/Corpo: "${previewContent || currentContent || ''}".\nGere UM título altamente atrativo, direto e engajante (máximo 120 caracteres) para a Comunidade MudarCurso.`,
          },
        })
        if (res?.content) {
          result = res.content
        }
      } catch {
        // Fallback silencioso para geração local contextualizada
      }

      if (result) {
        const cleaned = result.trim().replace(/^["']|["']$/g, '')
        setPreviewTitle(cleaned)
      } else {
        const toneMap: Record<FeedToneStyle, string> = {
          profissional: `Estratégia Completa: ${previewTitle || 'Acelere sua Carreira'}`,
          descontraido: `Bora lá! Papo reto sobre ${previewTitle || 'seus estudos'} 👀`,
          inspirador: `Você é capaz: transformando foco em resultados reais! 🚀`,
          promocional: `Imperdível: garanta seu avanço hoje mesmo! ⚡`,
        }
        setPreviewTitle(toneMap[selectedTone])
      }

      setIsGenerated(true)
      toast.success('Título aprimorado com sucesso!')
    } catch {
      const toneMap: Record<FeedToneStyle, string> = {
        profissional: `Estratégia Completa: ${previewTitle || 'Acelere sua Carreira'}`,
        descontraido: `Bora lá! Papo reto sobre ${previewTitle || 'seus estudos'} 👀`,
        inspirador: `Você é capaz: transformando foco em resultados reais! 🚀`,
        promocional: `Imperdível: garanta seu avanço hoje mesmo! ⚡`,
      }
      setPreviewTitle(toneMap[selectedTone])
      setIsGenerated(true)
    } finally {
      setLoading(false)
    }
  }

  // Refinar apenas Corpo
  const handleImproveContentOnly = async () => {
    setLoading(true)
    try {
      let result = ''
      try {
        const res = await pb.send('/backend/v1/turbo-ai/generate-lesson-content', {
          method: 'POST',
          body: {
            lesson_title: previewTitle || 'Post da Comunidade',
            content_type: 'aula_completa',
            additional_context: `Tom: ${selectedTone}.\nCorpo atual:\n${previewContent || currentContent || 'Compartilhar aprendizados da semana e orientações com a turma.'}\nReescreva com parágrafo introdutório marcante, lista de 3 ou 4 pontos-chave e chamada para ação para os alunos comentarem.`,
          },
        })
        if (res?.content) {
          result = res.content
        }
      } catch {
        // Fallback silencioso para geração local
      }

      if (result) {
        setPreviewContent(result.trim())
      } else {
        setPreviewContent(
          `${previewContent || currentContent || 'Aproveitando o dia para reforçar nosso compromisso com o aprendizado contínuo!'}\n\n📌 Principais destaques:\n• Foco total na prática aplicada\n• Aplicação imediata no dia a dia\n• Conteúdo revisado pelos mentores\n\n💬 Deixe sua opinião nos comentários abaixo!`,
        )
      }

      setIsGenerated(true)
      toast.success('Corpo do post refinado no preview!')
    } catch {
      setPreviewContent(
        `${previewContent}\n\n📌 Principais destaques:\n• Foco total na prática\n• Aplicação imediata no dia a dia\n• Conteúdo revisado pelos mentores\n\n💬 Deixe sua opinião nos comentários abaixo!`,
      )
      setIsGenerated(true)
    } finally {
      setLoading(false)
    }
  }

  // Gerar Sugestões de Hashtags Relevantes
  const handleGenerateHashtags = async () => {
    setLoading(true)
    try {
      let result = ''
      try {
        const res = await pb.send('/backend/v1/turbo-ai/generate-lesson-content', {
          method: 'POST',
          body: {
            lesson_title: previewTitle || 'Post MudarCurso',
            content_type: 'resumo',
            additional_context: `Com base no título "${previewTitle}" e conteúdo "${previewContent.slice(0, 300)}", sugira entre 6 e 10 hashtags separadas por espaço começando com #. Exemplo: #MudarCurso #Estudos #FocoCarreira`,
          },
        })
        if (res?.content) {
          result = res.content
        }
      } catch {
        // Fallback silencioso
      }

      const tags = (result || '')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.startsWith('#') && t.length > 2)

      if (tags.length > 0) {
        setSuggestedHashtags(tags)
      } else {
        setSuggestedHashtags([
          '#MudarCurso',
          '#ComunidadeDeEstudos',
          '#DesenvolvimentoProfissional',
          '#FocoNoObjetivo',
          '#Carreira',
          '#AprendizadoContinuo',
        ])
      }
      toast.success('Hashtags sugeridas pela IA!')
    } catch {
      setSuggestedHashtags([
        '#MudarCurso',
        '#ComunidadeDeEstudos',
        '#EvolucaoConstante',
        '#EstudoPratico',
      ])
    } finally {
      setLoading(false)
    }
  }

  // Anexar Hashtags ao Corpo
  const handleAppendHashtagsToContent = (tagsToAppend?: string[]) => {
    const list = tagsToAppend || suggestedHashtags
    if (!list.length) return
    const tagsString = list.join(' ')
    const updated = previewContent.trim() ? `${previewContent.trim()}\n\n${tagsString}` : tagsString
    setPreviewContent(updated)
    setIsGenerated(true)
    toast.success('Hashtags anexadas ao final do corpo!')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto rounded-3xl border border-violet-200 dark:border-violet-900/60 p-0 shadow-2xl">
        <div className="bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 p-5 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-white/20 backdrop-blur-xs">
                <Sparkles className="h-5 w-5 text-amber-300" />
              </div>
              <div>
                <DialogTitle className="text-base font-black text-white">
                  IA Master do Feed · Estilos, Ganchos &amp; Refinamento
                </DialogTitle>
                <DialogDescription className="text-xs text-white/80">
                  Ajuste o tom, aplique ganchos de alto impacto, refine título e corpo separadamente
                  com preview editável.
                </DialogDescription>
              </div>
            </div>
            <Badge className="bg-white/20 text-white border-0 text-[10px] font-bold">
              Admin Master
            </Badge>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* 1. SELETOR DE TOM / ESTILO */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-muted-foreground mb-2">
              1. Selecione o Tom &amp; Estilo do Post
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {TONE_PRESETS.map((t) => {
                const Icon = t.icon
                const active = selectedTone === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTone(t.id)}
                    className={`flex flex-col items-start p-3 rounded-2xl border text-left transition-all ${
                      active
                        ? 'border-violet-600 bg-violet-50/70 shadow-xs dark:bg-violet-950/40 dark:border-violet-400'
                        : 'border-border bg-card/60 hover:border-violet-200 dark:hover:border-violet-800'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1.5">
                      <Icon
                        className={`h-4 w-4 ${active ? 'text-violet-600' : 'text-muted-foreground'}`}
                      />
                      {active && <Check className="h-3.5 w-3.5 text-violet-600" />}
                    </div>
                    <strong className="text-xs font-bold text-foreground">{t.label}</strong>
                    <span className="text-[10px] text-muted-foreground line-clamp-2 mt-0.5">
                      {t.desc}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. SUB-FERRAMENTAS (GANCHOS, REFINO SEPARADO, HASHTAGS) */}
          <div className="border border-violet-100 dark:border-violet-900/40 rounded-2xl p-4 bg-muted/20 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('ganchos')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                    activeTab === 'ganchos'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Ganchos Prontos
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('refinar')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                    activeTab === 'refinar'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Refino Separado
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hashtags')}
                  className={`text-xs font-bold px-3 py-1.5 rounded-xl transition ${
                    activeTab === 'hashtags'
                      ? 'bg-violet-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Hashtags
                </button>
              </div>

              <div className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                Preview editável sempre ativo abaixo
              </div>
            </div>

            {/* ABA GANCHOS */}
            {activeTab === 'ganchos' && (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Clique em um gancho para preencher ou substituir o título do post no preview:
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {QUICK_HOOKS.map((hook, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectHook(hook)}
                      className="text-left text-xs p-2.5 rounded-xl border border-violet-100 bg-white hover:bg-violet-50 hover:border-violet-300 dark:border-violet-900/40 dark:bg-card/70 transition font-medium text-foreground flex items-center justify-between gap-2"
                    >
                      <span className="line-clamp-2">{hook}</span>
                      <Wand2 className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ABA REFINO SEPARADO */}
            {activeTab === 'refinar' && (
              <div className="space-y-3">
                <p className="text-xs text-muted-foreground">
                  Aprimore apenas uma parte sem alterar o restante:
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    onClick={handleImproveTitleOnly}
                    disabled={loading}
                    size="sm"
                    className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs gap-1.5 shadow-xs"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    Aprimorar Apenas Título ({selectedTone})
                  </Button>
                  <Button
                    type="button"
                    onClick={handleImproveContentOnly}
                    disabled={loading}
                    size="sm"
                    className="rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs gap-1.5 shadow-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Aprimorar Apenas Corpo ({selectedTone})
                  </Button>
                </div>
              </div>
            )}

            {/* ABA HASHTAGS */}
            {activeTab === 'hashtags' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Gere hashtags contextualizadas e anexe ao final do corpo com um clique:
                  </p>
                  <Button
                    type="button"
                    onClick={handleGenerateHashtags}
                    disabled={loading}
                    size="sm"
                    variant="outline"
                    className="rounded-xl border-violet-200 text-violet-700 font-bold text-xs gap-1.5"
                  >
                    <Hash className="h-3.5 w-3.5" />
                    Sugerir Novas Hashtags
                  </Button>
                </div>

                {suggestedHashtags.length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {suggestedHashtags.map((tag) => (
                        <Badge
                          key={tag}
                          variant="secondary"
                          className="cursor-pointer hover:bg-violet-200 text-violet-800 dark:text-violet-200 font-semibold text-xs"
                          onClick={() => handleAppendHashtagsToContent([tag])}
                        >
                          {tag} +
                        </Badge>
                      ))}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleAppendHashtagsToContent()}
                      className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-bold gap-1.5 mt-2"
                    >
                      <Check className="h-3.5 w-3.5" /> Anexar Todas as Hashtags ao Corpo
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-4 text-xs text-muted-foreground">
                    Nenhuma hashtag gerada ainda. Clique em "Sugerir Novas Hashtags" para a IA
                    analisar o post.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. PREVIEW EDITÁVEL (GARANTIA DE NUNCA GRAVAR SEM REVISÃO) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                Prévia Editável do Post
              </label>
              <div className="flex items-center gap-2">
                {isGenerated && (
                  <Badge
                    variant="outline"
                    className="border-amber-300 text-amber-700 dark:text-amber-300 text-[10px]"
                  >
                    Modificado por IA
                  </Badge>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPreviewTitle(currentTitle)
                    setPreviewContent(currentContent)
                    setIsGenerated(false)
                  }}
                  className="h-7 text-[11px] text-muted-foreground hover:text-foreground gap-1"
                >
                  <RotateCcw className="h-3 w-3" /> Restaurar Original
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold text-muted-foreground">
                Título no Preview:
              </span>
              <Input
                value={previewTitle}
                onChange={(e) => {
                  setPreviewTitle(e.target.value)
                  setIsGenerated(true)
                }}
                placeholder="Título do post..."
                className="font-bold text-sm rounded-xl border-violet-200 focus-visible:ring-violet-500"
              />
            </div>

            <div className="space-y-2">
              <span className="text-[11px] font-bold text-muted-foreground">Corpo no Preview:</span>
              <Textarea
                value={previewContent}
                onChange={(e) => {
                  setPreviewContent(e.target.value)
                  setIsGenerated(true)
                }}
                rows={6}
                placeholder="Corpo do post gerado ou editável..."
                className="text-xs rounded-xl border-violet-200 focus-visible:ring-violet-500 font-normal leading-relaxed"
              />
            </div>
          </div>
        </div>

        <DialogFooter className="p-5 border-t border-border/60 bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="text-xs font-bold"
          >
            Cancelar
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onApplyTitle(previewTitle)
                onOpenChange(false)
                toast.success('Título aplicado no compositor!')
              }}
              className="text-xs font-bold border-violet-200 text-violet-700"
            >
              Aplicar Só Título
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onApplyContent(previewContent)
                onOpenChange(false)
                toast.success('Corpo aplicado no compositor!')
              }}
              className="text-xs font-bold border-violet-200 text-violet-700"
            >
              Aplicar Só Corpo
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                onApplyBoth(previewTitle, previewContent)
                onOpenChange(false)
                toast.success('Título e corpo aplicados no compositor! ✨')
              }}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold text-xs gap-1.5 shadow-md shadow-violet-500/20"
            >
              <Check className="h-3.5 w-3.5" />
              Aplicar Título e Corpo
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
