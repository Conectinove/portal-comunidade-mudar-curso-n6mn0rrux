import React, { useState } from 'react'
import {
  Sparkles,
  Loader2,
  Wand2,
  CheckCircle2,
  AlertTriangle,
  ClipboardList,
  FileText,
  FlaskConical,
  Dumbbell,
  Pencil,
  RotateCcw,
  ThumbsUp,
  BookOpenCheck,
  LayoutList,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { toast } from 'sonner'
import { logMagicAuthorUsage } from '@/services/magicAuthorUsage'
import type { ClassroomLessonRecord, CourseModuleRecord } from '@/types/community'
import CtLabsModelLabPanel from '@/components/classroom/CtLabsModelLabPanel'
import type { HyperparamTrialValues } from '@/components/classroom/CtLabsHyperparamLab'

/** Resultado da auditoria de completude de uma aula */
export type CtLabsAuditItem = {
  lessonId: string
  lessonTitle: string
  moduleId: string
  moduleTitle: string
  chars: number
  hasStructure: boolean
  /** Seções didáticas ausentes (quando status = 'sem-estrutura') */
  missingSections: string[]
  /** 'vazia' | 'curta' | 'sem-estrutura' | 'ok' */
  status: 'vazia' | 'curta' | 'sem-estrutura' | 'ok'
}

/** Conteúdo gerado pela IA em 4 seções didáticas */
export type CtLabsGeneratedSections = {
  introduction: string
  theory: string
  practice: string
  exercise: string
}

type Props = {
  modules: CourseModuleRecord[]
  lessons: ClassroomLessonRecord[]
  /** Contexto do curso aberto (alimentado pelo painel hospedeiro; opcional p/ robustez) */
  courseId?: string
  courseTitle?: string
  /** Contexto de aula/módulo para o laboratório (opcional — cai para a primeira aula) */
  lessonTitle?: string
  moduleTitle?: string
  /** Gera o conteúdo da aula (4 seções) usando o mecanismo de IA do MagicAuthor; null = IA indisponível */
  onGenerateLessonContent: (
    lessonTitle: string,
    moduleTitle: string,
  ) => Promise<CtLabsGeneratedSections | null>
  /** Grava o conteúdo aprovado na aula (chamado APENAS após aprovação humana) */
  onApproveLesson: (lessonId: string, html: string) => Promise<void>
}

const SHORT_THRESHOLD = 200

/** Remove tags HTML preservando contagem de caracteres visíveis (usada no diagnóstico) */
export function stripHtml(html?: string): string {
  if (!html) return ''
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Marcadores das seções didáticas que o gerador de conteúdo usa (títulos de heading) */
const DIDACTIC_SECTION_PATTERNS: { label: string; re: RegExp }[] = [
  { label: 'Introdução', re: /<h[1-6][^>]*>[^<]*introdu/i },
  { label: 'Teoria', re: /<h[1-6][^>]*>[^<]*(teoria|desenvolvimento|explica)/i },
  { label: 'Prática', re: /<h[1-6][^>]*>[^<]*pr[áa]tica/i },
  { label: 'Exercícios', re: /<h[1-6][^>]*>[^<]*(exerc[íi]cio|atividade)/i },
]

/**
 * Detecta quais seções didáticas a aula possui.
 * 1º critério: marcadores de heading (como o gerador produz — <h2>Introdução</h2>…).
 * Fallback por heurística: linhas/títulos de texto no formato "Introdução:", "Prática —" etc.
 */
export function detectDidacticSections(html?: string): string[] {
  if (!html) return []
  const found: string[] = []
  for (const s of DIDACTIC_SECTION_PATTERNS) {
    if (s.re.test(html)) found.push(s.label)
  }
  if (found.length === DIDACTIC_SECTION_PATTERNS.length) return found
  // Fallback: texto corrido com marcadores de seção no início de linha
  const text = stripHtml(html)
  if (text) {
    const lines = text.split(/(?:^|\n)\s*/) // stripHtml já colapsa espaços; trabalha por frase
    void lines
    const lineRe =
      /^((?:introdu[çc][ãa]o)|teoria|(?:desenvolvimento)|pr[áa]tica|(?:exerc[íi]cios?)|(?:atividades?))\s*[:\-–—]/im
    const matches = text.match(new RegExp(lineRe.source, 'gim')) || []
    for (const m of matches) {
      const head = m.trim().toLowerCase()
      if (head.startsWith('introdu') && !found.includes('Introdução')) found.push('Introdução')
      else if (
        (head.startsWith('teoria') || head.startsWith('desenvolvimento')) &&
        !found.includes('Teoria')
      )
        found.push('Teoria')
      else if (
        head.startsWith('pr') &&
        (head.includes('á') || head.includes('a')) &&
        head.startsWith('pr[á') === false &&
        /pr[áa]tica/.test(head) &&
        !found.includes('Prática')
      )
        found.push('Prática')
      else if (
        (head.startsWith('exerc') || head.startsWith('atividade')) &&
        !found.includes('Exercícios')
      )
        found.push('Exercícios')
    }
  }
  return found
}

/** Audita as aulas do curso: vazias (0 caracteres), curtas (< 200) ou sem estrutura didática */
export function auditLessons(
  modules: CourseModuleRecord[],
  lessons: ClassroomLessonRecord[],
): CtLabsAuditItem[] {
  const result: CtLabsAuditItem[] = []
  for (const mod of modules) {
    const modLessons = lessons.filter((l) => {
      if ((l as any).module_id && mod.id) return (l as any).module_id === mod.id
      return l.course_id === mod.course
    })
    for (const l of modLessons) {
      const text = stripHtml(l.content)
      const foundSections = detectDidacticSections(l.content)
      const missingSections = DIDACTIC_SECTION_PATTERNS.map((s) => s.label).filter(
        (label) => !foundSections.includes(label),
      )
      const hasStructure =
        Boolean((l.lesson_structure as any)?.objectives?.length) || Boolean(l.lab_config)
      let status: CtLabsAuditItem['status'] = 'ok'
      if (text.length === 0) status = 'vazia'
      else if (text.length < SHORT_THRESHOLD) status = 'curta'
      else if (missingSections.length > 0 || !hasStructure) status = 'sem-estrutura'
      if (status !== 'ok') {
        result.push({
          lessonId: l.id,
          lessonTitle: l.title || 'Aula sem título',
          moduleId: mod.id || '',
          moduleTitle: mod.title || 'Módulo sem título',
          chars: text.length,
          hasStructure,
          missingSections,
          status,
        })
      }
    }
  }
  return result
}

/** Monta o HTML final da aula a partir das 4 seções revisadas pelo professor */
export function buildLessonHtml(s: CtLabsGeneratedSections): string {
  const p = (t: string) =>
    t
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => `<p>${line}</p>`)
      .join('')
  return [
    `<h2>Introdução</h2>${p(s.introduction)}`,
    `<h2>Teoria</h2>${p(s.theory)}`,
    `<h2>Prática</h2>${p(s.practice)}`,
    `<h2>Exercícios</h2>${p(s.exercise)}`,
  ].join('')
}

type EditorState = {
  lessonId: string
  lessonTitle: string
  moduleTitle: string
  previousChars: number
  sections: CtLabsGeneratedSections
}

export function CtLabsAiAdvancedPanel({
  modules,
  lessons,
  courseId,
  courseTitle,
  lessonTitle: lessonTitleProp,
  moduleTitle: moduleTitleProp,
  onGenerateLessonContent,
  onApproveLesson,
}: Props) {
  const [generatingLessonId, setGeneratingLessonId] = useState<string | null>(null)
  const [savingLessonId, setSavingLessonId] = useState<string | null>(null)
  const [editor, setEditor] = useState<EditorState | null>(null)

  const totalLessons = lessons.length
  const auditItems = auditLessons(modules, lessons)
  const completeCount = Math.max(0, totalLessons - auditItems.length)
  const pct =
    totalLessons > 0
      ? Math.max(0, Math.min(100, Math.round((completeCount / totalLessons) * 100)))
      : 0

  const handleGenerate = async (item: CtLabsAuditItem) => {
    setGeneratingLessonId(item.lessonId)
    try {
      const sections = await onGenerateLessonContent(item.lessonTitle, item.moduleTitle)
      if (!sections) {
        toast.error('IA não configurada ou indisponível no momento. Tente novamente depois.')
        return
      }
      setEditor({
        lessonId: item.lessonId,
        lessonTitle: item.lessonTitle,
        moduleTitle: item.moduleTitle,
        previousChars: item.chars,
        sections,
      })
      toast.info('Conteúdo gerado — revise, edite e aprove antes de salvar.')
    } catch (err) {
      console.error('Erro na geração de conteúdo IA:', err)
      toast.error('Falha na geração pela IA. Nada foi salvo na aula.')
    } finally {
      setGeneratingLessonId(null)
    }
  }

  const handleApprove = async () => {
    if (!editor) return
    setSavingLessonId(editor.lessonId)
    try {
      await onApproveLesson(editor.lessonId, buildLessonHtml(editor.sections))
      // Telemetria fire-and-forget de uso do MagicAuthor
      void logMagicAuthorUsage(
        'aula_completada_ia',
        `${editor.lessonTitle} — módulo: ${editor.moduleTitle}`,
      )
      setEditor(null)
    } catch (err) {
      console.error('Erro ao salvar conteúdo aprovado:', err)
      toast.error('Falha ao salvar na aula. O conteúdo permanece no preview para nova tentativa.')
    } finally {
      setSavingLessonId(null)
    }
  }

  const updateSection = (key: keyof CtLabsGeneratedSections, value: string) => {
    if (!editor) return
    setEditor({ ...editor, sections: { ...editor.sections, [key]: value } })
  }

  const handleRegenerate = async () => {
    if (!editor) return
    setGeneratingLessonId(editor.lessonId)
    try {
      const sections = await onGenerateLessonContent(editor.lessonTitle, editor.moduleTitle)
      if (!sections) {
        toast.error('IA não configurada ou indisponível no momento. Tente novamente depois.')
        return
      }
      setEditor({ ...editor, sections })
      toast.info('Novo conteúdo gerado — revise e aprove.')
    } catch (err) {
      console.error('Erro ao regenerar conteúdo IA:', err)
      toast.error('Falha ao regenerar. O rascunho anterior foi mantido.')
    } finally {
      setGeneratingLessonId(null)
    }
  }

  return (
    <div className="space-y-4">
      {/* ===== Card de Auditoria em tempo real ===== */}
      <div className="rounded-2xl border bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white">
            <BookOpenCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-foreground sm:text-lg">
                Completar Módulos &amp; Aulas
              </h3>
              <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                <Sparkles className="mr-1 h-3 w-3" /> IA Avançada CtLabs
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Auditoria em tempo real do curso aberto. Detecta aulas vazias ou sem estrutura
              didática e preenche com IA — sempre com revisão humana antes de salvar.
            </p>
          </div>
        </div>

        {totalLessons === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
            Este curso ainda não tem aulas cadastradas. Crie aulas nos módulos para auditar aqui.
          </div>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-3">
              <span className="text-2xl font-extrabold text-violet-700 dark:text-violet-300 sm:text-3xl">
                {pct}%
              </span>
              <div className="min-w-0 flex-1">
                <Progress value={pct} className="h-2.5" />
                <p className="mt-1 text-xs text-muted-foreground">
                  Completo ({completeCount} de {totalLessons} aulas com conteúdo)
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {[
                { label: 'Módulos', value: modules.length, icon: ClipboardList },
                { label: 'Total Aulas', value: totalLessons, icon: FileText },
                { label: 'Completas', value: completeCount, icon: CheckCircle2 },
                {
                  label: 'Sem Estrutura',
                  value: auditItems.filter((i) => i.status === 'sem-estrutura').length,
                  icon: LayoutList,
                },
                { label: 'Aulas Incompletas', value: auditItems.length, icon: AlertTriangle },
              ].map((c) => (
                <div
                  key={c.label}
                  className="rounded-xl border bg-background/60 p-2.5 text-center sm:text-left"
                >
                  <c.icon className="mx-auto mb-1 h-4 w-4 text-muted-foreground sm:mx-0" />
                  <p className="text-lg font-bold leading-none text-foreground">{c.value}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{c.label}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* ===== Lista de aulas que necessitam de conteúdo ===== */}
      {totalLessons > 0 && (
        <div className="rounded-2xl border bg-card p-4 sm:p-5">
          <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground sm:text-base">
            Aulas que Necessitam de Conteúdo
            <Badge variant="outline" className="font-bold">
              {auditItems.length}
            </Badge>
            <span className="text-xs font-normal text-muted-foreground">
              {auditItems.filter((i) => i.status === 'vazia').length} vazia(s) ·{' '}
              {auditItems.filter((i) => i.status === 'curta').length} curta(s) ·{' '}
              {auditItems.filter((i) => i.status === 'sem-estrutura').length} sem estrutura
            </span>
          </h4>

          {auditItems.length === 0 ? (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              Todas as aulas completas — nenhum conteúdo pendente neste curso. 🎉
            </div>
          ) : (
            <ul className="mt-3 space-y-2">
              {auditItems.map((item) => (
                <li
                  key={item.lessonId}
                  className="flex flex-col gap-2 rounded-xl border bg-background/60 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {item.lessonTitle}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      Módulo: {item.moduleTitle}
                      <span className="mx-1.5">·</span>
                      <span className="font-medium text-red-500">Rascunho</span>
                    </p>
                    <p className="mt-1 text-xs font-medium text-amber-600 dark:text-amber-400">
                      ⚠️{' '}
                      {item.status === 'vazia'
                        ? `Aula completamente vazia (${item.chars} caracteres)`
                        : item.status === 'curta'
                          ? `Conteúdo muito curto (${item.chars} caracteres)`
                          : item.status === 'sem-estrutura'
                            ? item.missingSections.length > 0
                              ? `Sem estrutura didática (faltam seções: ${item.missingSections.join(', ')})`
                              : 'Sem estrutura didática (faltam objetivos de aprendizagem ou configuração de laboratório)'
                            : 'Sem estrutura didática (introdução, teoria, prática e exercícios)'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="h-11 shrink-0 gap-1.5 self-start px-4 sm:self-center"
                    disabled={generatingLessonId !== null || savingLessonId !== null}
                    onClick={() => void handleGenerate(item)}
                  >
                    {generatingLessonId === item.lessonId ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Gerando…
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4" /> Completar com IA
                      </>
                    )}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* ===== Preview / Revisão humana (só grava após Aprovar e Salvar) ===== */}
      {editor && (
        <div className="rounded-2xl border-2 border-violet-300 bg-violet-50/40 p-4 dark:border-violet-500/40 dark:bg-violet-500/5 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="flex items-center gap-2 text-sm font-bold text-foreground sm:text-base">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Preview do Conteúdo Gerado — {editor.lessonTitle}
            </h4>
            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              Revisão humana obrigatória
            </Badge>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Nada é gravado na aula até você clicar em <strong>“Aprovar e Salvar”</strong>. Edite o
            texto abaixo antes de aprovar, se quiser.
          </p>

          {generatingLessonId === editor.lessonId && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border bg-background p-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-violet-600" /> Regenerando conteúdo…
            </div>
          )}

          <div className="mt-3 space-y-4">
            {(
              [
                { key: 'introduction', label: 'Introdução', icon: FileText },
                { key: 'theory', label: 'Teoria', icon: BookOpenCheck },
                { key: 'practice', label: 'Prática', icon: FlaskConical },
                { key: 'exercise', label: 'Exercícios', icon: Dumbbell },
              ] as const
            ).map((s) => (
              <div key={s.key}>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-violet-700 dark:text-violet-300">
                  <s.icon className="h-3.5 w-3.5" /> {s.label}
                </label>
                <Textarea
                  value={editor.sections[s.key]}
                  onChange={(e) => updateSection(s.key, e.target.value)}
                  rows={4}
                  className="min-h-[96px] bg-background text-sm"
                  placeholder={`Escreva ou edite a seção ${s.label.toLowerCase()} aqui…`}
                />
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              className="h-11 min-w-[44px] gap-1.5"
              disabled={generatingLessonId !== null || savingLessonId === editor.lessonId}
              onClick={() => void handleApprove()}
            >
              {savingLessonId === editor.lessonId ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Salvando…
                </>
              ) : (
                <>
                  <ThumbsUp className="h-4 w-4" /> Aprovar e Salvar
                </>
              )}
            </Button>
            <Button
              variant="outline"
              className="h-11 min-w-[44px] gap-1.5"
              disabled={generatingLessonId !== null || savingLessonId !== null}
              onClick={() => void handleRegenerate()}
            >
              <RotateCcw className="h-4 w-4" /> Regenerar
            </Button>
            <Button
              variant="ghost"
              className="h-11 min-w-[44px] gap-1.5"
              disabled={savingLessonId !== null}
              onClick={() => setEditor(null)}
            >
              <Pencil className="h-4 w-4" /> Editar depois (fechar preview)
            </Button>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Conteúdo atual da aula “{editor.lessonTitle}” (Módulo: {editor.moduleTitle}):{' '}
            {editor.previousChars} caracteres — será substituído apenas após a aprovação.
          </p>
        </div>
      )}

      {/* ===== Laboratório de Modelos IA (sem gating por curso — regra do painel IA Avançada) ===== */}
      <CtLabsModelLabPanel
        courseId={courseId || ''}
        courseTitle={courseTitle || ''}
        lessonTitle={lessonTitleProp || editor?.lessonTitle || lessons[0]?.title || ''}
        moduleTitle={moduleTitleProp || editor?.moduleTitle || modules[0]?.title || ''}
        runGeneration={async (_params: HyperparamTrialValues) => {
          const sections = await onGenerateLessonContent(
            lessonTitleProp || editor?.lessonTitle || lessons[0]?.title || 'Aula do curso',
            moduleTitleProp || editor?.moduleTitle || modules[0]?.title || 'Módulo do curso',
          )
          if (!sections) {
            throw new Error('IA indisponível no momento — nenhuma seção foi gerada.')
          }
          return {
            introduction: sections.introduction,
            theory: sections.theory,
            practice: sections.practice,
            exercise: sections.exercise,
          }
        }}
        onApplyRun={(run) => {
          // Comportamento neutro: apenas informa que a execução foi aplicada ao contexto
          toast.info(
            `Execução aplicada (${run.score} pts) — use “Completar com IA” na aula para gerar novo conteúdo revisável.`,
          )
        }}
      />
    </div>
  )
}

export default CtLabsAiAdvancedPanel
