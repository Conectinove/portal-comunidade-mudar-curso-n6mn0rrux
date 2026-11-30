// src/components/typing/LabModelsGallery.tsx
// Galeria de modelos dos módulos editor-aulas, textos-exercicios e conteudos-escola.
// REUSA os presets já existentes de src/components/typing/editor/lib/ — NUNCA duplica
// conteúdo: Excel (22), Word, Apresentações, Código, Documentos e Espaços criativos.
// Ação de cada card: "Abrir editor" leva o conteúdo do modelo ao Editor Avançado v2.0
// via typingLabBridge (sessionStorage), já carregado e editável; "Treinar" envia o texto
// ao laboratório de digitação.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Keyboard, LayoutTemplate } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PortalCard, SectionHeading } from '@/components/design/PortalPrimitives'
import { EXCEL_FULL_MODELS, type ExcelFullModel } from './editor/lib/excelFullModels'
import { WORD_FULL_MODELS, type WordFullModel } from './editor/lib/wordFullModels'
import { CODE_TEMPLATES, type CodeTemplate } from './editor/lib/codeTemplates'
import { PRESENTATION_MODELS, type PresentationDeck } from './editor/lib/presentationModels'
import { EDITOR_V2_TEMPLATES, type EditorV2Template } from './editor/lib/editorV2Data'
import { openModelInAdvancedEditor, sendTextToTypingLab } from '@/services/typingLabBridge'

/** Texto copiável de um modelo Excel (grade com fórmulas preservadas). */
function excelModelToText(m: ExcelFullModel): string {
  const cols = m.colCount ?? 6
  const rows = m.rowCount ?? 14
  const lines: string[] = [m.title.toUpperCase()]
  for (let r = 1; r <= rows; r++) {
    const cells: string[] = []
    for (let c = 0; c < cols; c++) {
      const letter = String.fromCharCode(65 + c)
      cells.push(m.data[`${letter}${r}`]?.value ?? '')
    }
    if (cells.some((v) => v !== '')) lines.push(cells.join('\t'))
  }
  return lines.join('\n')
}

/** Texto copiável de um modelo de apresentação (roteiro dos slides). */
function deckToText(d: PresentationDeck): string {
  const lines: string[] = [`${d.title.toUpperCase()}`]
  d.slides.forEach((s, i) => {
    lines.push('', `SLIDE ${i + 1} — ${s.title}`)
    if (s.subtitle) lines.push(s.subtitle)
    if (s.content) lines.push(s.content)
    for (const b of s.bullets ?? []) lines.push(`• ${b}`)
  })
  return lines.join('\n')
}

/** Texto copiável de um modelo de código (arquivos concatenados). */
function codeToText(t: CodeTemplate): string {
  return [
    `// ${t.title} — index.html`,
    t.files.html,
    '',
    `// style.css`,
    t.files.css,
    '',
    `// script.js`,
    t.files.js,
  ].join('\n')
}

interface GalleryCard {
  key: string
  icon: string
  title: string
  summary: string
  category: string
  text: string
}

/** Constrói os cards a partir dos presets existentes (nenhum conteúdo duplicado aqui). */
function buildCards(): { group: string; cards: GalleryCard[] }[] {
  const docs: GalleryCard[] = EDITOR_V2_TEMPLATES.map((t: EditorV2Template) => ({
    key: `doc-${t.id}`,
    icon: t.icon,
    title: t.label,
    summary: 'Modelo de documento pronto do Editor Avançado.',
    category: 'Documentos',
    text: t.content,
  }))
  const word: GalleryCard[] = WORD_FULL_MODELS.map((m: WordFullModel) => ({
    key: `word-${m.id}`,
    icon: m.icon,
    title: m.title,
    summary: m.summary,
    category: m.category,
    text: m.html,
  }))
  const excel: GalleryCard[] = EXCEL_FULL_MODELS.map((m: ExcelFullModel) => ({
    key: `excel-${m.id}`,
    icon: m.icon,
    title: m.title,
    summary: m.summary,
    category: m.category,
    text: excelModelToText(m),
  }))
  const decks: GalleryCard[] = PRESENTATION_MODELS.map((d: PresentationDeck) => ({
    key: `deck-${d.id}`,
    icon: '🖥️',
    title: d.title,
    summary: d.description,
    category: d.category,
    text: deckToText(d),
  }))
  const code: GalleryCard[] = CODE_TEMPLATES.map((t: CodeTemplate) => ({
    key: `code-${t.id}`,
    icon: t.icon,
    title: t.title,
    summary: t.description,
    category: t.category,
    text: codeToText(t),
  }))
  return [
    { group: 'Excel — planilhas completas', cards: excel },
    { group: 'Word — documentos prontos', cards: word },
    { group: 'Apresentações', cards: decks },
    { group: 'Código', cards: code },
    { group: 'Documentos e textos-base', cards: docs },
  ].filter((g) => g.cards.length > 0)
}

const INITIAL_VISIBLE = 8

function ModelCard({ card }: { card: GalleryCard }) {
  const navigate = useNavigate()

  const openInEditor = () => {
    openModelInAdvancedEditor({
      id: card.key,
      tipo: card.category,
      title: card.title,
      text: card.text,
    })
    toast.success(`"${card.title}" carregado no Editor Avançado.`)
    navigate('/typing-lab/editor-avancado')
  }

  const trainInLab = () => {
    sendTextToTypingLab({
      title: card.title,
      text: card.text,
      source: `modelo ${card.category}`.trim(),
    })
    toast.success(`"${card.title}" pronto para treinar no lab.`)
    navigate('/typing-lab')
  }

  return (
    <PortalCard className="flex flex-col p-4">
      <div className="flex items-start gap-2.5">
        <span className="text-xl leading-none" aria-hidden="true">
          {card.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-foreground">{card.title}</p>
          <Badge variant="outline" className="mt-1 text-[10px]">
            {card.category}
          </Badge>
        </div>
      </div>
      <p className="mt-2 line-clamp-2 flex-1 text-xs text-muted-foreground">{card.summary}</p>
      <div className="mt-3 flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          onClick={openInEditor}
          aria-label={`Abrir modelo ${card.title} no Editor Avançado`}
          className="h-9 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold"
        >
          <LayoutTemplate className="h-3.5 w-3.5" />
          Abrir editor
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={trainInLab}
          aria-label={`Treinar modelo ${card.title} no laboratório`}
          className="h-9 min-h-[36px] gap-1.5 rounded-xl text-xs font-bold"
        >
          <Keyboard className="h-3.5 w-3.5" />
          Treinar
        </Button>
      </div>
    </PortalCard>
  )
}

function ModelGroup({ group, cards }: { group: string; cards: GalleryCard[] }) {
  const [expanded, setExpanded] = useState(false)
  const visible = expanded ? cards : cards.slice(0, INITIAL_VISIBLE)
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-black text-foreground">{group}</h4>
        {cards.length > INITIAL_VISIBLE && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="h-9 min-h-[36px] rounded-xl text-xs font-bold"
          >
            {expanded ? 'Ver menos' : `Ver todos (${cards.length})`}
          </Button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((c) => (
          <ModelCard key={c.key} card={c} />
        ))}
      </div>
    </div>
  )
}

export function LabModelsGallery({
  title = 'Galeria de modelos prontos',
  description = 'Modelos reais do Editor Avançado v2.0 — abra no editor para editar ou treine no laboratório.',
}: {
  title?: string
  description?: string
}) {
  const groups = useMemo(buildCards, [])
  const total = groups.reduce((a, g) => a + g.cards.length, 0)
  return (
    <div className="space-y-5">
      <SectionHeading title={`${title} (${total})`} description={description} />
      {groups.map((g) => (
        <ModelGroup key={g.group} group={g.group} cards={g.cards} />
      ))}
    </div>
  )
}

export default LabModelsGallery
