// Prévia editável da aula gerada pela IA do Curso (Frontes 1 e 2)
// Mostra o conteúdo gerado como o aluno verá (blocos renderizados) com alternância
// para edição inline (textarea) — o texto salvo na aula é sempre o editado.
// Regra do projeto: renderização SEMPRE via React (texto), nunca dangerouslySetInnerHTML.
import { useMemo, useState } from 'react'
import { Eye, PencilLine, RotateCcw, Trash2, Loader2, Check, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'quote'; text: string }
  | { kind: 'divider' }

function parseBlocks(text: string): Block[] {
  const lines = (text || '').split(/\r?\n/)
  const blocks: Block[] = []
  let listBuffer: { ordered: boolean; items: string[] } | null = null

  const flushList = () => {
    if (listBuffer && listBuffer.items.length > 0) {
      blocks.push({ kind: 'list', ordered: listBuffer.ordered, items: listBuffer.items })
    }
    listBuffer = null
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    const t = line.trim()
    if (!t) {
      flushList()
      continue
    }
    const bulletMatch = t.match(/^[-*•]\s+(.*)$/)
    const orderedMatch = t.match(/^\d+[.)]\s+(.*)$/)
    if (bulletMatch) {
      if (listBuffer && !listBuffer.ordered) listBuffer.items.push(bulletMatch[1])
      else {
        flushList()
        listBuffer = { ordered: false, items: [bulletMatch[1]] }
      }
      continue
    }
    if (orderedMatch) {
      if (listBuffer && listBuffer.ordered) listBuffer.items.push(orderedMatch[1])
      else {
        flushList()
        listBuffer = { ordered: true, items: [orderedMatch[1]] }
      }
      continue
    }
    flushList()
    if (t === '---' || t === '***' || t === '___') {
      blocks.push({ kind: 'divider' })
      continue
    }
    const h = t.match(/^(#{1,6})\s+(.*)$/)
    if (h) {
      const lvl = Math.min(3, h[1].length) as 1 | 2 | 3
      blocks.push({ kind: 'heading', level: lvl, text: h[2].replace(/#+\s*$/, '') })
      continue
    }
    const q = t.match(/^>\s?(.*)$/)
    if (q) {
      blocks.push({ kind: 'quote', text: q[1] })
      continue
    }
    blocks.push({ kind: 'paragraph', text: t.replace(/\*\*(.+?)\*\*/g, '$1') })
  }
  flushList()
  return blocks
}

interface AulaGeradaPreviewProps {
  content: string
  onChange: (next: string) => void
  lessonTitle: string
  courseTitle: string
  saving: boolean
  onSalvar: () => void
  onRegenerar: () => void
  onDescartar: () => void
}

export function AulaGeradaPreview({
  content,
  onChange,
  lessonTitle,
  courseTitle,
  saving,
  onSalvar,
  onRegenerar,
  onDescartar,
}: AulaGeradaPreviewProps) {
  const [modo, setModo] = useState<'previa' | 'editar'>('previa')
  const blocks = useMemo(() => parseBlocks(content), [content])
  const editado = useMemo(() => content.trim().length > 0, [content])
  const palavras = useMemo(
    () => (content.trim() ? content.trim().split(/\s+/).length : 0),
    [content],
  )

  return (
    <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs font-bold gap-1.5 flex items-center">
          <FileText className="h-3.5 w-3.5 text-violet-600" />
          Prévia da aula gerada
        </Label>
        <div
          role="tablist"
          aria-label="Modo de visualização do conteúdo gerado"
          className="flex items-center gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'previa'}
            onClick={() => setModo('previa')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 ${
              modo === 'previa'
                ? 'bg-violet-600 text-white'
                : 'border border-violet-200 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:text-violet-300'
            }`}
          >
            <Eye className="h-3 w-3" /> Prévia
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={modo === 'editar'}
            onClick={() => setModo('editar')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 ${
              modo === 'editar'
                ? 'bg-violet-600 text-white'
                : 'border border-violet-200 text-violet-700 hover:bg-violet-100 dark:border-violet-800 dark:text-violet-300'
            }`}
          >
            <PencilLine className="h-3 w-3" /> Editar
          </button>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Aula <strong>{lessonTitle}</strong> · {palavras} palavra(s) ·{' '}
        {editado && modo === 'editar' ? 'texto editado será o salvo' : 'revise antes de salvar'}
      </p>

      {modo === 'editar' ? (
        <div className="space-y-1">
          <Label htmlFor="ia-curso-resultado" className="text-xs font-bold">
            Conteúdo da aula (editável)
          </Label>
          <Textarea
            id="ia-curso-resultado"
            value={content}
            onChange={(e) => onChange(e.target.value)}
            className="min-h-[220px] rounded-xl text-xs bg-background font-mono"
          />
        </div>
      ) : (
        <div
          aria-label="Prévia do conteúdo da aula como o aluno verá"
          className="max-h-[320px] overflow-y-auto rounded-xl border border-violet-100 bg-background p-4 dark:border-violet-900"
        >
          <p className="mb-1 text-[10px] font-black uppercase tracking-wide text-violet-500">
            {courseTitle}
          </p>
          <h3 className="mb-3 text-base font-black leading-tight">{lessonTitle}</h3>
          <div className="space-y-2.5">
            {blocks.map((b, i) => {
              if (b.kind === 'heading') {
                if (b.level === 1)
                  return (
                    <h4 key={i} className="pt-2 text-sm font-black">
                      {b.text}
                    </h4>
                  )
                if (b.level === 2)
                  return (
                    <h5
                      key={i}
                      className="pt-1.5 text-[13px] font-extrabold text-violet-700 dark:text-violet-300"
                    >
                      {b.text}
                    </h5>
                  )
                return (
                  <h6 key={i} className="pt-1 text-xs font-bold text-muted-foreground">
                    {b.text}
                  </h6>
                )
              }
              if (b.kind === 'list') {
                const ListTag = b.ordered ? 'ol' : 'ul'
                return (
                  <ListTag
                    key={i}
                    className={
                      b.ordered
                        ? 'ml-4 list-decimal space-y-1 text-xs leading-relaxed'
                        : 'ml-4 list-disc space-y-1 text-xs leading-relaxed'
                    }
                  >
                    {b.items.map((item, j) => (
                      <li key={j}>{item}</li>
                    ))}
                  </ListTag>
                )
              }
              if (b.kind === 'quote')
                return (
                  <blockquote
                    key={i}
                    className="border-l-4 border-violet-300 pl-3 text-xs italic text-muted-foreground dark:border-violet-700"
                  >
                    {b.text}
                  </blockquote>
                )
              if (b.kind === 'divider')
                return <hr key={i} className="border-violet-100 dark:border-violet-900" />
              return (
                <p key={i} className="text-xs leading-relaxed">
                  {b.text}
                </p>
              )
            })}
            {blocks.length === 0 && (
              <p className="text-xs text-muted-foreground">Conteúdo vazio — regenere ou edite.</p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={onSalvar}
          disabled={saving || !content.trim()}
          className="rounded-xl text-xs font-bold gap-1.5"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Check className="h-3.5 w-3.5" />
          )}
          Salvar na aula
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onRegenerar}
          disabled={saving}
          className="rounded-xl text-xs font-bold gap-1.5"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Regenerar
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onDescartar}
          disabled={saving}
          className="rounded-xl text-xs font-bold gap-1.5 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" /> Descartar
        </Button>
        <Badge variant="secondary" className="rounded-lg text-[10px]">
          Salvar grava o texto exatamente como está agora
        </Badge>
      </div>
    </div>
  )
}

export default AulaGeradaPreview
