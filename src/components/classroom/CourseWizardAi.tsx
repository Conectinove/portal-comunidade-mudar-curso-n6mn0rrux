/**
 * IA por seção do Wizard de Configuração do Curso + limpeza de copy.
 * Reusa o MESMO endpoint de IA já usado pelo IaMasterAssistantModal
 * (`/backend/v1/turbo-ai/generate-lesson-content`) — nenhum endpoint novo.
 * Toda copy gerada passa por stripMarkdown (texto puro, sem ###, ** ou >).
 */
import React, { useState } from 'react'
import { Wand2, Loader2 } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'

export type WizardAiSection =
  | 'description'
  | 'hero_title'
  | 'hero_subtitle'
  | 'cta_text'
  | 'price_display'
  | 'highlights'
  | 'form_desc'
  | 'poll_question'
  | 'faq_answer'
  | 'cert_text'
  | 'onboarding_welcome'

export interface WizardAiContext {
  courseTitle: string
  description?: string
  audience?: string
}

/** Remove markdown cru (##, **, >, backticks, bullets) e espaços duplicados. */
export function stripMarkdown(raw: string): string {
  if (!raw) return ''
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/^[-•*]\s+/gm, '')
    .replace(/\r/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Colapsa em uma linha única (para campos de input de uma linha). */
export function toSingleLine(text: string, maxLen: number): string {
  const one = stripMarkdown(text)
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return one.length > maxLen ? one.slice(0, maxLen - 1).trimEnd() + '…' : one
}

/** Slug normalizado a partir do nome do curso (ex.: "Microsoft Excel" → "microsoft-excel"). */
export function slugifyTitle(title: string): string {
  return (title || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)
}

/** Palavras significativas do nome do curso (para detectar divergência de slug/descrição). */
export function titleKeywords(title: string): string[] {
  const stop = new Set([
    'curso',
    'completo',
    'online',
    'pratico',
    'prático',
    'do',
    'da',
    'de',
    'para',
    'com',
    'the',
    'and',
    'aula',
    'formacao',
    'formação',
  ])
  return slugifyTitle(title)
    .split('-')
    .filter((w) => w.length >= 3 && !stop.has(w))
}

/** Descrição curta padrão derivada do nome do curso (sem depender de IA). */
export function deriveDefaultDescription(title: string): string {
  const t = (title || '').trim() || 'Curso Oficial'
  return `Domine ${t} do zero ao avançado com aulas práticas passo a passo, Professor IA Treinado, certificado oficial de conclusão e carteirinha digital de estudante.`
}

const SECTION_MAX: Record<WizardAiSection, number> = {
  description: 280,
  hero_title: 90,
  hero_subtitle: 320,
  cta_text: 40,
  price_display: 60,
  highlights: 1200,
  form_desc: 200,
  poll_question: 120,
  faq_answer: 280,
  cert_text: 220,
  onboarding_welcome: 160,
}

const buildPrompt = (section: WizardAiSection, ctx: WizardAiContext): string => {
  const t = ctx.courseTitle || 'Curso Oficial MudarCurso'
  const base = `Você é copywriter sênior da escola MudarCurso. Curso: "${t}".`
  const rule =
    ' Responda APENAS com o texto final pronto para uso, em português do Brasil, TEXTO PURO sem nenhuma formatação markdown (proibido #, **, >, backticks, bullets "-"), sem títulos e sem comentários.'
  const map: Record<WizardAiSection, string> = {
    description: `${base} Escreva uma descrição curta do curso (máx. 2 frases) destacando prática, Professor IA e certificado.${rule}`,
    hero_title: `${base} Escreva UM título principal impactante de landing page (1 linha, sem aspas) focado em transformação prática do aluno.${rule}`,
    hero_subtitle: `${base} Escreva um subtítulo explicativo de landing page (2 a 3 frases corridas) explicando o que o aluno domina e o que está incluso.${rule}`,
    cta_text: `${base} Escreva UM texto curto e acionável para o botão principal de inscrição (máx. 6 palavras, sem aspas).${rule}`,
    price_display: `${base} Escreva UM texto curto de preço/oferta (máx. 8 palavras, ex.: "100% Gratuito na Comunidade" ou "Incluso no Plano Planner 360"), sem cifras simbólicas demais e sem aspas.${rule}`,
    highlights: `${base} Liste de 5 a 6 benefícios/destaques do curso, UMA LINHA por benefício, sem numeração e sem markdown, cada linha com no máximo 90 caracteres.${rule}`,
    form_desc: `${base} Escreva uma frase curta de incentivo exibida no formulário de inscrição do curso (1 a 2 frases corridas).${rule}`,
    poll_question: `${base} Escreva UMA pergunta de enquete para a turma sobre qual tema do curso desperta mais interesse (1 pergunta, sem aspas).${rule}`,
    faq_answer: `${base} Escreva a resposta para a pergunta frequente do curso indicada no contexto (2 a 3 frases corridas, tom acolhedor e profissional). Contexto da pergunta: ${
      ctx.audience || 'dúvida comum de alunos'
    }.${rule}`,
    cert_text: `${base} Escreva o texto de conclusão do certificado, no formato "concluiu com êxito [atividades] do curso ${t}, totalizando X horas de carga horária prática" (1 frase corrida, sem aspas).${rule}`,
    onboarding_welcome: `${base} Escreva a mensagem de boas-vindas exibida no onboarding do curso (1 a 2 frases curtas e motivadoras).${rule}`,
  }
  return map[section]
}

const buildFallback = (section: WizardAiSection, ctx: WizardAiContext): string => {
  const t = ctx.courseTitle || 'Curso Oficial'
  const map: Record<WizardAiSection, string> = {
    description: deriveDefaultDescription(t),
    hero_title: `Aula Completa — ${t}: do Zero ao Profissional`,
    hero_subtitle: `Curso completo com aulas práticas passo a passo, Professor IA Treinado disponível 24 horas, certificado oficial de conclusão e carteirinha digital de estudante inclusa.`,
    cta_text: 'Quero me inscrever agora',
    price_display: '100% Gratuito na Comunidade',
    highlights: [
      'Aulas práticas com cronograma passo a passo',
      'Professor IA Treinado disponível 24 horas',
      'Certificado oficial de conclusão com QR Code',
      'Carteirinha digital de estudante inclusa',
      'Laboratórios práticos com templates reais',
      'Comunidade ativa para tirar dúvidas',
    ].join('\n'),
    form_desc: 'Preencha seus dados para garantir acesso imediato a todas as aulas do curso.',
    poll_question: `Qual tema de ${t} você tem mais interesse em aprender?`,
    faq_answer:
      'Sim! Todas as aulas contam com suporte da comunidade e do Professor IA Treinado, e você recebe certificado oficial de conclusão ao final do curso.',
    cert_text: `concluiu com êxito todas as aulas práticas do ${t}, totalizando a carga horária prática prevista na grade oficial.`,
    onboarding_welcome: `Boas-vindas ao ${t}! Sua jornada prática começa agora.`,
  }
  return map[section]
}

const postProcess = (section: WizardAiSection, raw: string): string => {
  if (section === 'highlights') {
    const lines = stripMarkdown(raw)
      .split('\n')
      .map((l) => toSingleLine(l, 90))
      .filter((l) => l.length > 4)
      .slice(0, 6)
    return lines.length > 0 ? lines.join('\n') : buildFallback('highlights', { courseTitle: '' })
  }
  return toSingleLine(raw, SECTION_MAX[section])
}

/**
 * Gera copy de uma seção específica usando o mesmo endpoint de IA do portal
 * (turbo-ai). Em caso de falha, aplica fallback local de alta qualidade.
 * Sempre devolve texto puro (sem markdown).
 */
export async function generateWizardSectionCopy(
  section: WizardAiSection,
  ctx: WizardAiContext,
): Promise<string> {
  try {
    const res = await pb.send<{ content?: string }>(
      '/backend/v1/turbo-ai/generate-lesson-content',
      {
        method: 'POST',
        body: {
          lesson_title: ctx.courseTitle || 'Curso MudarCurso',
          content_type: 'aula_completa',
          additional_context: buildPrompt(section, ctx),
        },
      },
    )
    const content = typeof res?.content === 'string' ? res.content : ''
    if (content.trim()) return postProcess(section, content)
  } catch {
    /* fallback local abaixo */
  }
  return postProcess(section, buildFallback(section, ctx))
}

/** Extrai destaques (um por linha) de um texto gerado. */
export function parseHighlights(text: string): string[] {
  return text
    .split('\n')
    .map((l) =>
      stripMarkdown(l)
        .replace(/^[-•*\d.)\s]+/, '')
        .trim(),
    )
    .filter((l) => l.length > 4)
    .slice(0, 6)
}

/** Botão de varinha: gera/regenera copy com IA para UMA seção do wizard. */
export const WizardAiButton: React.FC<{
  section: WizardAiSection
  ctx: WizardAiContext
  onApply: (text: string) => void
  label?: string
  compact?: boolean
  questionHint?: string
  className?: string
}> = ({ section, ctx, onApply, label, compact, questionHint, className }) => {
  const [busy, setBusy] = useState(false)

  const handleClick = async () => {
    setBusy(true)
    try {
      const text = await generateWizardSectionCopy(section, {
        ...ctx,
        audience: questionHint,
      })
      onApply(text)
      toast({
        title: 'Copy gerada com IA',
        description: 'Texto limpo aplicado no campo (sem markdown). Revise e edite se quiser.',
      })
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao gerar copy',
        description: err?.message || 'Tente novamente em instantes.',
      })
    } finally {
      setBusy(false)
    }
  }

  const ariaLabel = label ? `Gerar com IA: ${label}` : 'Gerar copy desta seção com IA'

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-label={ariaLabel}
        title={ariaLabel}
        className={`inline-flex items-center justify-center w-7 h-7 shrink-0 rounded-lg border border-violet-200 dark:border-violet-800 text-violet-600 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950 transition disabled:opacity-50 ${className || ''}`}
      >
        {busy ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Wand2 className="w-3.5 h-3.5" />
        )}
      </button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={busy}
      aria-label={ariaLabel}
      className={`h-8 text-xs rounded-xl font-bold border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950 gap-1.5 ${className || ''}`}
    >
      {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
      {busy ? 'Gerando...' : label || 'Gerar com IA'}
    </Button>
  )
}

export default WizardAiButton
