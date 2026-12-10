import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Link2,
  Link2Off,
  Heading1,
  Heading2,
  Heading3,
  Quote,
  Code,
  Image as ImageIcon,
  Undo2,
  Redo2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

/**
 * Editor de texto rico das páginas personalizadas. Modelo de documento:
 * array de blocos (paragraph / heading / quote / code / list) com marks
 * inline (bold, italic, underline, link). O HTML nunca é injetado na página
 * pública — cada bloco é re-renderizado como JSX a partir dos dados, o que
 * elimina risco de XSS. Serialização: JSON (rich_content), com fallback de
 * conversão para/da nota de texto plano (texto antigo do campo content).
 */

export type RichMark = {
  type: 'bold' | 'italic' | 'underline' | 'code'
  offset: number
  length: number
}
export type RichLink = { offset: number; length: number; href: string }
export type RichInlineImage = { offset: number; src: string; alt?: string }

export interface RichBlock {
  id: string
  type: 'paragraph' | 'heading' | 'quote' | 'code' | 'bullet_list' | 'ordered_list'
  level?: 1 | 2 | 3
  text: string
  marks?: RichMark[]
  links?: RichLink[]
  images?: RichInlineImage[]
  src?: string // imagem em bloco exclusivo
  alt?: string
}

export type RichDoc = RichBlock[]

export const emptyRichDoc = (): RichDoc => [newParagraph()]

export const newParagraph = (): RichBlock => ({
  id: 'b' + Math.random().toString(36).slice(2, 9),
  type: 'paragraph',
  text: '',
})

export const richDocToPlainText = (doc: RichDoc | null | undefined): string => {
  if (!doc || !doc.length) return ''
  return doc
    .map((b) => {
      if (b.type === 'bullet_list') return '• ' + (b.text || '')
      if (b.type === 'ordered_list') return '1. ' + (b.text || '')
      if (b.type === 'heading') {
        const h = '#'.repeat(b.level || 2)
        return h + ' ' + (b.text || '')
      }
      return b.text || ''
    })
    .join('\n\n')
}

export const plainTextToRichDoc = (text: string | null | undefined): RichDoc => {
  const src = (text || '').trim()
  if (!src) return emptyRichDoc()
  const blocks: RichDoc = []
  const paras = src.split(/\n{2,}/)
  for (const p of paras) {
    const t = p.replace(/\r/g, '')
    if (/^#{1,3}\s/.test(t)) {
      const level = (t.match(/^#+/) || ['#'])[0].length as 1 | 2 | 3
      blocks.push({ ...newParagraph(), type: 'heading', level, text: t.replace(/^#{1,3}\s*/, '') })
    } else if (t.startsWith('• ') || t.startsWith('- ')) {
      blocks.push({ ...newParagraph(), type: 'bullet_list', text: t.replace(/^[•-]\s*/, '') })
    } else {
      blocks.push({ ...newParagraph(), text: t })
    }
  }
  return blocks.length ? blocks : emptyRichDoc()
}

export const isValidRichDoc = (v: unknown): v is RichDoc =>
  Array.isArray(v) &&
  v.length > 0 &&
  typeof v[0] === 'object' &&
  v[0] !== null &&
  'id' in v[0] &&
  'text' in v[0]

interface Props {
  value: RichDoc | null
  onChange: (doc: RichDoc) => void
  accentColor?: string
  className?: string
}

const INLINE_IMAGE_RE = /^https?:\/\/\S+$/i

const sameMark = (a: RichMark, b: RichMark) =>
  a.type === b.type && a.offset === b.offset && a.length === b.length

const RichInline: React.FC<{ block: RichBlock }> = ({ block }) => {
  const spans: React.ReactNode[] = []
  const images = block.images || []
  const marks = [...(block.marks || [])].sort((a, b) => a.offset - b.offset)
  const links = [...(block.links || [])].sort((a, b) => a.offset - b.offset)
  let cursor = 0
  const events: { at: number; kind: 'mark' | 'unmark' | 'link' | 'unlink' | 'img'; arg?: any }[] =
    []
  marks.forEach((m) => {
    events.push({ at: m.offset, kind: 'mark', arg: m })
    events.push({ at: m.offset + m.length, kind: 'unmark', arg: m })
  })
  links.forEach((l) => {
    events.push({ at: l.offset, kind: 'link', arg: l })
    events.push({ at: l.offset + l.length, kind: 'unlink', arg: l })
  })
  images.forEach((img) => {
    events.push({ at: img.offset, kind: 'img', arg: img })
  })
  events.sort((a, b) => a.at - b.at)
  const active: RichMark[] = []
  let activeLink: RichLink | null = null
  const pushText = (to: number) => {
    if (to <= cursor) return
    const chunk = block.text.slice(cursor, to)
    let node: React.ReactNode = chunk
    active.forEach((m) => {
      if (m.type === 'bold') node = <strong key={'b' + spans.length + m.offset}>{node}</strong>
      else if (m.type === 'italic') node = <em key={'i' + spans.length + m.offset}>{node}</em>
      else if (m.type === 'underline') node = <u key={'u' + spans.length + m.offset}>{node}</u>
      else if (m.type === 'code')
        node = (
          <code
            key={'c' + spans.length + m.offset}
            className="rounded bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 text-[0.9em]"
          >
            {node}
          </code>
        )
    })
    if (activeLink) {
      node = (
        <a
          key={'l' + spans.length + activeLink.offset}
          href={activeLink.href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-dotted underline-offset-2"
        >
          {node}
        </a>
      )
    }
    spans.push(<span key={spans.length + '-' + cursor}>{node}</span>)
    cursor = to
  }
  events.forEach((ev, idx) => {
    if (ev.kind === 'img') {
      pushText(ev.at)
      const img = ev.arg as RichInlineImage
      if (INLINE_IMAGE_RE.test(img.src || '')) {
        spans.push(
          <img
            key={'img' + idx + img.offset}
            src={img.src}
            alt={img.alt || ''}
            className="my-2 inline-block max-w-full h-auto rounded-lg align-middle"
          />,
        )
      }
      cursor = ev.at
      return
    }
    pushText(ev.at)
    if (ev.kind === 'mark') active.push(ev.arg)
    else if (ev.kind === 'unmark') {
      const i = active.findIndex((m) => sameMark(m, ev.arg))
      if (i >= 0) active.splice(i, 1)
    } else if (ev.kind === 'link') activeLink = ev.arg
    else if (ev.kind === 'unlink') activeLink = null
  })
  pushText(block.text.length)
  return <>{spans}</>
}

/** Editável inline de um bloco (textarea auto-expansível). */
const BlockEditable: React.FC<{
  block: RichBlock
  onChange: (patch: Partial<RichBlock>) => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>, block: RichBlock) => void
  placeholder: string
  big?: boolean
}> = ({ block, onChange, onKeyDown, placeholder, big }) => {
  const ref = useRef<HTMLTextAreaElement | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = el.scrollHeight + 'px'
  }, [block.text])
  return (
    <textarea
      ref={ref}
      value={block.text}
      placeholder={placeholder}
      aria-label={placeholder}
      rows={1}
      onChange={(e) => onChange({ text: e.target.value })}
      onKeyDown={(e) => onKeyDown(e, block)}
      className={cn(
        'w-full resize-none rounded-md border border-transparent bg-transparent px-2 py-1 leading-relaxed outline-none transition-colors focus:border-zinc-300 focus:bg-white dark:focus:border-zinc-600 dark:focus:bg-zinc-900',
        big ? 'text-lg font-semibold' : 'text-sm',
      )}
    />
  )
}

const LIST_PLACEHOLDER = 'Item da lista…'

export const PortalRichTextEditor: React.FC<Props> = ({ value, onChange, className }) => {
  const doc: RichDoc = useMemo(() => (value && value.length ? value : emptyRichDoc()), [value])
  const [linkOpen, setLinkOpen] = useState(false)
  const [linkHref, setLinkHref] = useState('')
  const linkTargetRef = useRef<RichBlock | null>(null)

  const update = useCallback(
    (id: string, patch: Partial<RichBlock>) => {
      onChange(doc.map((b) => (b.id === id ? { ...b, ...patch } : b)))
    },
    [doc, onChange],
  )

  const insertAfter = useCallback(
    (id: string, block: RichBlock) => {
      const idx = doc.findIndex((b) => b.id === id)
      const next = [...doc]
      next.splice(idx + 1, 0, block)
      onChange(next)
    },
    [doc, onChange],
  )

  const removeBlock = useCallback(
    (id: string) => {
      if (doc.length <= 1) {
        onChange([newParagraph()])
        return
      }
      onChange(doc.filter((b) => b.id !== id))
    },
    [doc, onChange],
  )

  const moveBlock = useCallback(
    (id: string, dir: -1 | 1) => {
      const idx = doc.findIndex((b) => b.id === id)
      const to = idx + dir
      if (idx < 0 || to < 0 || to >= doc.length) return
      const next = [...doc]
      const [item] = next.splice(idx, 1)
      next.splice(to, 0, item)
      onChange(next)
    },
    [doc, onChange],
  )

  const openLinkDialog = useCallback((block: RichBlock) => {
    linkTargetRef.current = block
    setLinkHref('')
    setLinkOpen(true)
  }, [])

  const applyLink = useCallback(() => {
    const target = linkTargetRef.current
    const href = linkHref.trim()
    setLinkOpen(false)
    if (!target || !href) return
    const safe = /^https?:\/\//i.test(href) ? href : 'https://' + href
    const selStart = target.selectionStart ?? target.text.length
    const selEnd = target.selectionEnd ?? target.text.length
    const length = Math.max(1, selEnd - selStart)
    const start = Math.min(selStart, Math.max(0, (target.text || '').length - length))
    const link = { offset: start, length, href: safe }
    const links = (target.links || []).filter(
      (l) => !(l.offset < link.offset + link.length && l.offset + l.length > link.offset),
    )
    update(target.id, { links: [...links, link], text: target.text })
  }, [linkHref, update])

  const removeLinks = useCallback(
    (block: RichBlock) => {
      update(block.id, { links: [] })
    },
    [update],
  )

  const applyImage = useCallback(
    (block: RichBlock) => {
      const url = window.prompt('URL da imagem (https://…)')
      if (!url || !INLINE_IMAGE_RE.test(url.trim())) return
      const at = block.selectionStart ?? block.text.length
      const img = { offset: at, src: url.trim(), alt: '' }
      const images = (block.images || []).slice()
      images.push(img)
      const spaces = ' ' + String.fromCharCode(8203) + ' '
      const text = block.text.slice(0, at) + spaces + block.text.slice(at)
      update(block.id, { text, images })
    },
    [update],
  )

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>, block: RichBlock) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        insertAfter(block.id, newParagraph())
      } else if (e.key === 'Backspace' && !block.text && block.type === 'paragraph') {
        e.preventDefault()
        removeBlock(block.id)
      }
    },
    [insertAfter, removeBlock],
  )

  const toolbarBtn = (
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    onClick: () => void,
    disabled?: boolean,
  ) => (
    <Button
      key={label}
      type="button"
      variant="outline"
      size="sm"
      className="h-8 w-8 p-0"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon className="h-4 w-4" />
    </Button>
  )

  const blockToolbar = (block: RichBlock) => (
    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
      {block.type === 'heading' && (
        <div className="flex items-center gap-1 pr-1">
          {[1, 2, 3].map((lv) =>
            toolbarBtn('Título ' + lv, lv === 1 ? Heading1 : lv === 2 ? Heading2 : Heading3, () =>
              update(block.id, { level: lv as 1 | 2 | 3 }),
            ),
          )}
        </div>
      )}
      {toolbarBtn('Parágrafo', Code, () =>
        update(block.id, { type: 'paragraph', level: undefined }),
      )}
      {toolbarBtn('Citação', Quote, () => update(block.id, { type: 'quote', level: undefined }))}
      {toolbarBtn('Lista com marcadores', List, () =>
        update(block.id, {
          type: block.type === 'bullet_list' ? 'paragraph' : 'bullet_list',
          level: undefined,
        }),
      )}
      {toolbarBtn('Lista numerada', ListOrdered, () =>
        update(block.id, {
          type: block.type === 'ordered_list' ? 'paragraph' : 'ordered_list',
          level: undefined,
        }),
      )}
      {toolbarBtn('Imagem', ImageIcon, () => applyImage(block))}
      {toolbarBtn('Inserir link', Link2, () => openLinkDialog(block))}
      {(block.links || []).length > 0 &&
        toolbarBtn('Remover links', Link2Off, () => removeLinks(block))}
      <span className="mx-1 h-5 w-px bg-zinc-300 dark:bg-zinc-700" />
      {toolbarBtn('Subir bloco', Undo2, () => moveBlock(block.id, -1))}
      {toolbarBtn('Descer bloco', Redo2, () => moveBlock(block.id, 1))}
      {toolbarBtn('Remover bloco', Bold, () => removeBlock(block.id), false)}
    </div>
  )

  return (
    <div className={cn('space-y-2', className)}>
      {doc.map((block) => (
        <div key={block.id} className="rounded-xl border border-zinc-200 p-2 dark:border-zinc-800">
          {blockToolbar(block)}
          {block.type === 'quote' ? (
            <blockquote className="my-1 border-l-4 border-zinc-300 pl-3 italic dark:border-zinc-700">
              <BlockEditable
                block={block}
                onChange={(p) => update(block.id, p)}
                onKeyDown={onKeyDown}
                placeholder="Texto da citação…"
              />
            </blockquote>
          ) : block.type === 'code' ? (
            <textarea
              value={block.text}
              placeholder="Trecho de código…"
              aria-label="Trecho de código"
              rows={3}
              onChange={(e) => update(block.id, { text: e.target.value })}
              onKeyDown={(e) => onKeyDown(e, block)}
              className="w-full rounded-md border border-transparent bg-transparent p-2 font-mono text-sm outline-none focus:border-zinc-300 dark:focus:border-zinc-600"
            />
          ) : block.type === 'heading' ? (
            <BlockEditable
              block={block}
              onChange={(p) => update(block.id, p)}
              onKeyDown={onKeyDown}
              placeholder={'Título ' + (block.level || 2) + '…'}
              big
            />
          ) : block.type === 'bullet_list' || block.type === 'ordered_list' ? (
            <div className="flex items-start gap-2 px-1">
              <span className="pt-2 text-sm text-zinc-500 dark:text-zinc-400">
                {block.type === 'bullet_list' ? '•' : '1.'}
              </span>
              <div className="flex-1">
                <BlockEditable
                  block={block}
                  onChange={(p) => update(block.id, p)}
                  onKeyDown={onKeyDown}
                  placeholder={LIST_PLACEHOLDER}
                />
              </div>
            </div>
          ) : (
            <BlockEditable
              block={block}
              onChange={(p) => update(block.id, p)}
              onKeyDown={onKeyDown}
              placeholder="Escreva aqui… use Enter para novo parágrafo"
            />
          )}
          {block.src && (
            <img
              src={block.src}
              alt={block.alt || ''}
              className="mt-2 max-h-56 w-auto rounded-lg"
            />
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-1"
        onClick={() => onChange([...doc, newParagraph()])}
      >
        + Novo bloco
      </Button>
      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Inserir link</DialogTitle>
            <DialogDescription>
              Selecione o texto no bloco antes de abrir, ou o link será aplicado ao final do texto.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label htmlFor="portal-richtext-link-url" className="mb-1 block text-sm font-medium">
              URL do link
            </label>
            <Input
              id="portal-richtext-link-url"
              type="url"
              placeholder="https://exemplo.com"
              value={linkHref}
              onChange={(e) => setLinkHref(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={applyLink} disabled={!linkHref.trim()}>
              Aplicar link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default PortalRichTextEditor
