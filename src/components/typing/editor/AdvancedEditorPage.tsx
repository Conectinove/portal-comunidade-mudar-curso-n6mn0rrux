// src/components/typing/editor/AdvancedEditorPage.tsx
// Editor Avançado v2.0 do Laboratório de Digitação (/typing-lab/editor-avancado).
// Reproduz fielmente as capturas de referência: barra superior, barra de espaços
// (Designer UIX → CorelDRAW), toolbar completa, barra de formatação, canvas A4
// com o modelo de Currículo e rodapé com contadores ao vivo.

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  ExternalLink,
  Share2,
  FileDown,
  Upload,
  X,
  LayoutTemplate,
  Undo2,
  Redo2,
  Scissors,
  Copy,
  ClipboardPaste,
  Search,
  Table,
  Minus,
  Omega,
  Printer,
  FileCode,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  ArrowRight,
  ArrowLeft,
  MoreHorizontal,
  Rows3,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  WORKSPACE_SPACES,
  EDITOR_FONT_FAMILIES,
  EDITOR_FONT_SIZES,
  SYMBOL_PALETTE,
  EDITOR_V2_TEMPLATES,
  type EditorV2Template,
} from './lib/editorV2Data'
import { RESUME_MODEL_HTML, RESUME_MODEL_TITLE } from './lib/resumeModelHtml'
import {
  computeStats,
  htmlToText,
  buildStandaloneHtml,
  downloadFile,
  slugifyFilename,
  readPlainDocument,
  exec,
} from './lib/editorV2Utils'
import { FindReplacePanel } from './FindReplacePanel'
import { ImportDocumentPanel } from './ImportDocumentPanel'

interface AdvancedEditorPageProps {
  /** Slug do lab de origem (ex.: "digitacao"); usado no voltar ao Portal. */
  labSlug?: string
}

const DOC_STORAGE_KEY = 'ctlabs_editor_v2_doc'
const DOC_TITLE_KEY = 'ctlabs_editor_v2_doc_title'

function ToolbarButton({
  onClick,
  title,
  active,
  children,
  className,
}: {
  onClick?: () => void
  title: string
  active?: boolean
  children: React.ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        'h-8 min-w-8 px-1.5 inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors',
        'text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 dark:hover:bg-violet-900/40 hover:text-violet-700 dark:hover:text-violet-200',
        active &&
          'bg-violet-600 text-white hover:bg-violet-600 hover:text-white dark:bg-violet-600',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function AdvancedEditorPage({ labSlug = 'digitacao' }: AdvancedEditorPageProps) {
  const navigate = useNavigate()
  const canvasRef = useRef<HTMLDivElement>(null)
  const importInputRef = useRef<HTMLInputElement>(null)
  const wordModelInputRef = useRef<HTMLInputElement>(null)
  const htmlImportInputRef = useRef<HTMLInputElement>(null)

  const [docTitle, setDocTitle] = useState(RESUME_MODEL_TITLE)
  const [activeSpace, setActiveSpace] = useState('ctlabs')
  const [fontFamily, setFontFamily] = useState('Arial')
  const [fontSize, setFontSize] = useState('16px')
  const [showTemplatesMenu, setShowTemplatesMenu] = useState(false)
  const [showSymbols, setShowSymbols] = useState(false)
  const [showFind, setShowFind] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [showMore, setShowMore] = useState(false)
  const [formatState, setFormatState] = useState<Record<string, boolean>>({})

  const [stats, setStats] = useState({ words: 0, chars: 0, lines: 1 })

  const recalcStats = useCallback(() => {
    const el = canvasRef.current
    if (!el) return
    setStats(computeStats(htmlToText(el.innerHTML)))
  }, [])

  // Carrega o documento persistido (localStorage) ou o modelo de currículo.
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    let initialHtml = RESUME_MODEL_HTML
    let initialTitle = RESUME_MODEL_TITLE
    try {
      const saved = localStorage.getItem(DOC_STORAGE_KEY)
      const savedTitle = localStorage.getItem(DOC_TITLE_KEY)
      if (saved) {
        initialHtml = saved
        if (savedTitle) initialTitle = savedTitle
      }
    } catch {
      /* ignore */
    }
    el.innerHTML = initialHtml
    setDocTitle(initialTitle)
    setStats(computeStats(htmlToText(initialHtml)))
  }, [])

  // Persistência local do documento editado.
  const persistDoc = useCallback(() => {
    const el = canvasRef.current
    if (!el) return
    try {
      localStorage.setItem(DOC_STORAGE_KEY, el.innerHTML)
      localStorage.setItem(DOC_TITLE_KEY, docTitle)
    } catch {
      /* ignore */
    }
  }, [docTitle])

  useEffect(() => {
    const t = window.setTimeout(persistDoc, 600)
    return () => window.clearTimeout(t)
  }, [stats, docTitle, persistDoc])

  // Estado ativo de negrito/itálico etc. conforme a seleção.
  const refreshFormatState = useCallback(() => {
    try {
      setFormatState({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        justifyLeft: document.queryCommandState('justifyLeft'),
        justifyCenter: document.queryCommandState('justifyCenter'),
        justifyRight: document.queryCommandState('justifyRight'),
        justifyFull: document.queryCommandState('justifyFull'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
        superscript: document.queryCommandState('superscript'),
        subscript: document.queryCommandState('subscript'),
      })
    } catch {
      /* ignore */
    }
  }, [])

  const applyFontFamily = (family: string) => {
    setFontFamily(family)
    canvasRef.current?.focus()
    if (!exec('fontName', family)) {
      toast.warning('Selecione um trecho do texto para aplicar a fonte.')
    }
    canvasRef.current?.focus()
  }

  const applyFontSize = (size: string) => {
    setFontSize(size)
    const px = parseInt(size, 10) || 16
    // fontName aceita "7" apenas; tamanho real exige estilo inline via seleção.
    canvasRef.current?.focus()
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed) {
      toast.info('Selecione um trecho do texto para aplicar o tamanho.')
      return
    }
    document.execCommand('fontSize', false, '7')
    const fonts = canvasRef.current?.querySelectorAll('font[size="7"]')
    fonts?.forEach((f) => {
      const span = document.createElement('span')
      span.style.fontSize = `${px}px`
      while (f.firstChild) span.appendChild(f.firstChild)
      f.replaceWith(span)
    })
    recalcStats()
  }

  const insertHtmlAtCursor = (html: string, msg?: string) => {
    canvasRef.current?.focus()
    if (!exec('insertHTML', html)) {
      toast.warning('Clique dentro do documento antes de inserir.')
      return
    }
    if (msg) toast.success(msg)
    recalcStats()
    persistDoc()
  }

  // ── Barra superior ────────────────────────────────────────────────────────
  const goPortal = () => {
    persistDoc()
    navigate(`/typing-lab/${labSlug}`)
    toast.info('De volta ao Laboratório CtLabs.')
  }

  const shareLink = async () => {
    try {
      const link = window.location.href
      if (navigator.share) {
        await navigator.share({ title: `${docTitle} — Editor Avançado MudarCurso`, url: link })
        return
      }
      await navigator.clipboard.writeText(link)
      toast.success('Link do documento copiado! 🔗', { description: link })
    } catch {
      /* usuário cancelou o share nativo */
    }
  }

  const exportDocument = (format: 'pdf' | 'html') => {
    const el = canvasRef.current
    if (!el) return
    if (format === 'pdf') {
      toast.info('Abrindo a janela de impressão — escolha "Salvar como PDF". 🖨️')
      persistDoc()
      window.setTimeout(() => window.print(), 250)
      return
    }
    const html = buildStandaloneHtml(docTitle, el.innerHTML, fontFamily)
    downloadFile(html, `${slugifyFilename(docTitle)}.html`, 'text/html')
    toast.success('Documento exportado em HTML! 📄', {
      description: `${slugifyFilename(docTitle)}.html`,
    })
  }

  const handleFileImport = async (file: File | undefined) => {
    if (!file) return
    const isOffice = /\.(docx?|pdf|odt|rtf)$/i.test(file.name)
    if (isOffice) {
      setShowImport(true)
      return
    }
    try {
      const text = await readPlainDocument(file)
      if (!text.trim()) {
        toast.warning('O arquivo está vazio.')
        return
      }
      canvasRef.current!.innerText = text
      setDocTitle(file.name.replace(/\.[^.]+$/, ''))
      recalcStats()
      persistDoc()
      toast.success('Documento importado! 📥', { description: file.name })
    } catch {
      toast.error('Não foi possível ler o arquivo.')
    }
  }

  // ── Toolbar ───────────────────────────────────────────────────────────────
  const applyTemplate = (tpl: EditorV2Template) => {
    const el = canvasRef.current
    if (!el) return
    el.innerHTML = `<h1 style="text-align:center;">${tpl.label}</h1>\n<p>${tpl.content
      .split('\n\n')
      .map((p) => p.replace(/\n/g, '<br>'))
      .join('</p>\n<p>')}</p>`
    setDocTitle(tpl.label)
    setShowTemplatesMenu(false)
    recalcStats()
    persistDoc()
    toast.success(`Modelo "${tpl.label}" aplicado ao documento. 📄`)
  }

  const toolbarCmd = (cmd: string, value?: string, msg?: string) => {
    canvasRef.current?.focus()
    const ok = exec(cmd, value)
    if (!ok && cmd !== 'undo' && cmd !== 'redo') {
      toast.warning('Selecione um trecho do documento para usar este comando.')
      return
    }
    if (msg) toast.success(msg)
    refreshFormatState()
    recalcStats()
  }

  const findInDoc = () => setShowFind((v) => !v)

  const insertTable = () => {
    const rows = 3
    const cols = 3
    let html = '<table style="border-collapse:collapse; margin:8px 0;">'
    for (let r = 0; r < rows; r++) {
      html += '<tr>'
      for (let c = 0; c < cols; c++) {
        html +=
          '<td style="border:1px solid #a78bfa; padding:6px 14px; min-width:80px;">&nbsp;</td>'
      }
      html += '</tr>'
    }
    html += '</table><p><br></p>'
    insertHtmlAtCursor(html, 'Tabela 3×3 inserida.')
  }

  const exportToolbarHtml = () => exportDocument('html')

  const space = WORKSPACE_SPACES.find((s) => s.id === activeSpace) || WORKSPACE_SPACES[0]

  const moreActions = useMemo(
    () => [
      {
        label: 'Limpar formatação',
        icon: <X className="w-3.5 h-3.5" />,
        run: () => toolbarCmd('removeFormat', undefined, 'Formatação removida.'),
      },
      {
        label: 'Selecionar tudo',
        icon: <Copy className="w-3.5 h-3.5" />,
        run: () => {
          canvasRef.current?.focus()
          exec('selectAll')
        },
      },
      {
        label: 'Copiar documento completo',
        icon: <Copy className="w-3.5 h-3.5" />,
        run: async () => {
          const el = canvasRef.current
          if (!el) return
          try {
            await navigator.clipboard.writeText(htmlToText(el.innerHTML))
            toast.success('Documento completo copiado! 📋')
          } catch {
            toast.error('Não foi possível copiar.')
          }
        },
      },
      {
        label: 'Exportar TXT',
        icon: <FileDown className="w-3.5 h-3.5" />,
        run: () => {
          const el = canvasRef.current
          if (!el) return
          downloadFile(htmlToText(el.innerHTML), `${slugifyFilename(docTitle)}.txt`, 'text/plain')
          toast.success('Documento exportado em TXT.')
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [docTitle, fontFamily],
  )

  return (
    <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 flex flex-col">
      {/* ══ BARRA SUPERIOR ══════════════════════════════════════════════════ */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur border-b border-neutral-200 dark:border-neutral-800">
        <div className="flex items-center justify-between gap-3 px-4 h-14">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-4 h-4" />
            </span>
            <h1 className="text-base font-black text-neutral-900 dark:text-white tracking-tight">
              Editor Avançado
            </h1>
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-violet-600 text-white">
              v2.0
            </span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {[
              { label: 'Portal', icon: <ExternalLink className="w-4 h-4" />, run: goPortal },
              { label: 'Compartilhar', icon: <Share2 className="w-4 h-4" />, run: shareLink },
              {
                label: 'Exportar',
                icon: <FileDown className="w-4 h-4" />,
                run: () => exportDocument('pdf'),
              },
              {
                label: 'Importar',
                icon: <Upload className="w-4 h-4" />,
                run: () => setShowImport(true),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.run}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 dark:hover:bg-violet-900/40 hover:text-violet-700 dark:hover:text-violet-200 transition-colors whitespace-nowrap"
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Fechar editor"
              className="ml-1 text-neutral-500 hover:text-violet-600"
              onClick={goPortal}
            >
              <X className="w-4 h-4" />
            </Button>
          </nav>
        </div>

        {/* ══ BARRA DE ESPAÇOS/ÁREAS ════════════════════════════════════════ */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
          <div className="flex items-center gap-1.5 px-4 py-2 overflow-x-auto">
            {WORKSPACE_SPACES.map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setActiveSpace(sp.id)
                  setFontFamily(sp.fontFamily)
                  toast.info(`Espaço "${sp.label}" ativado.`, {
                    description: 'Fonte padrão do espaço aplicada ao documento.',
                  })
                }}
                className={cn(
                  'h-8 px-3 inline-flex items-center gap-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border',
                  sp.color,
                  sp.accentColor,
                  activeSpace === sp.id
                    ? 'border-violet-600 ring-2 ring-violet-300 dark:ring-violet-700 scale-[1.03]'
                    : 'border-transparent hover:border-violet-300 dark:hover:border-violet-700',
                )}
              >
                <span aria-hidden>{sp.emoji}</span>
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        {/* ══ BARRA DE FERRAMENTAS ══════════════════════════════════════════ */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 relative">
          <div className="flex items-center gap-0.5 px-3 py-1.5 overflow-x-auto">
            {/* Modelos (menu suspenso) */}
            <div className="relative">
              <ToolbarButton
                title="Modelos de documento"
                active={showTemplatesMenu}
                onClick={() => setShowTemplatesMenu((v) => !v)}
              >
                <LayoutTemplate className="w-4 h-4" />
                <span className="hidden md:inline">Modelos</span>
              </ToolbarButton>
              {showTemplatesMenu && (
                <div className="absolute left-0 top-full mt-1 z-50 w-64 max-h-96 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-1.5">
                  <p className="px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-neutral-400">
                    Modelos Word
                  </p>
                  {EDITOR_V2_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyTemplate(tpl)}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-violet-50 dark:hover:bg-violet-900/30 text-left"
                    >
                      <span aria-hidden>{tpl.icon}</span>
                      <span className="truncate">{tpl.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Importar (toolbar) */}
            <ToolbarButton title="Importar arquivo" onClick={() => importInputRef.current?.click()}>
              <Upload className="w-4 h-4" />
              <span className="hidden lg:inline">Importar</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Desfazer (Ctrl+Z)" onClick={() => toolbarCmd('undo')}>
              <Undo2 className="w-4 h-4" />
              <span className="hidden lg:inline">Desfazer</span>
            </ToolbarButton>
            <ToolbarButton title="Refazer (Ctrl+Y)" onClick={() => toolbarCmd('redo')}>
              <Redo2 className="w-4 h-4" />
              <span className="hidden lg:inline">Refazer</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Recortar (Ctrl+X)" onClick={() => toolbarCmd('cut')}>
              <Scissors className="w-4 h-4" />
              <span className="hidden xl:inline">Recortar</span>
            </ToolbarButton>
            <ToolbarButton title="Copiar (Ctrl+C)" onClick={() => toolbarCmd('copy')}>
              <Copy className="w-4 h-4" />
              <span className="hidden xl:inline">Copiar</span>
            </ToolbarButton>
            <ToolbarButton title="Colar (Ctrl+V)" onClick={() => toolbarCmd('paste')}>
              <ClipboardPaste className="w-4 h-4" />
              <span className="hidden xl:inline">Colar</span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Localizar no documento" active={showFind} onClick={findInDoc}>
              <Search className="w-4 h-4" />
              <span className="hidden xl:inline">Localizar</span>
            </ToolbarButton>
            <ToolbarButton title="Inserir tabela 3×3" onClick={insertTable}>
              <Table className="w-4 h-4" />
              <span className="hidden xl:inline">Tabela</span>
            </ToolbarButton>
            <ToolbarButton
              title="Quebra de linha"
              onClick={() => insertHtmlAtCursor('<br>', 'Quebra de linha inserida.')}
            >
              <Minus className="w-4 h-4" />
              <span className="hidden xl:inline">Quebra</span>
            </ToolbarButton>

            {/* Símbolos Ω */}
            <div className="relative">
              <ToolbarButton
                title="Símbolos (Ω)"
                active={showSymbols}
                onClick={() => setShowSymbols((v) => !v)}
              >
                <Omega className="w-4 h-4" />
                <span className="hidden xl:inline">Símbolos</span>
              </ToolbarButton>
              {showSymbols && (
                <div className="absolute left-0 top-full mt-1 z-50 w-80 max-h-80 overflow-y-auto rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-3 space-y-2">
                  {SYMBOL_PALETTE.map((grp) => (
                    <div key={grp.group}>
                      <p className="text-[10px] font-black uppercase tracking-wider text-neutral-400 mb-1">
                        {grp.group}
                      </p>
                      <div className="grid grid-cols-6 gap-1">
                        {grp.symbols.map((s, i) => (
                          <button
                            key={`${grp.group}-${i}`}
                            type="button"
                            title={`Inserir "${s}"`}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => insertHtmlAtCursor(s)}
                            className="h-8 rounded-md text-sm font-bold text-neutral-700 dark:text-neutral-200 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <ToolbarButton
              title="Imprimir / PDF (window.print)"
              onClick={() => exportDocument('pdf')}
            >
              <Printer className="w-4 h-4" />
              <span className="hidden xl:inline">Imprimir</span>
            </ToolbarButton>
            <ToolbarButton title="Exportar HTML" onClick={exportToolbarHtml}>
              <FileCode className="w-4 h-4" />
              <span className="hidden xl:inline">Exportar HTML</span>
            </ToolbarButton>

            {/* Controles adicionais (…) */}
            <div className="relative ml-auto">
              <ToolbarButton
                title="Mais ações"
                active={showMore}
                onClick={() => setShowMore((v) => !v)}
              >
                <MoreHorizontal className="w-4 h-4" />
              </ToolbarButton>
              {showMore && (
                <div className="absolute right-0 top-full mt-1 z-50 w-60 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-xl p-1.5">
                  {moreActions.map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      onClick={() => {
                        a.run()
                        setShowMore(false)
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold text-neutral-700 dark:text-neutral-200 hover:bg-violet-50 dark:hover:bg-violet-900/30 text-left"
                    >
                      {a.icon}
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ══ BARRA DE FORMATAÇÃO ═════════════════════════════════════════ */}
          <div className="border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-0.5 px-3 py-1.5 overflow-x-auto">
            <select
              value={fontFamily}
              onChange={(e) => applyFontFamily(e.target.value)}
              title="Fonte"
              className="h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-200 max-w-44"
            >
              {EDITOR_FONT_FAMILIES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <select
              value={fontSize}
              onChange={(e) => applyFontSize(e.target.value)}
              title="Tamanho da fonte"
              className="h-8 px-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-200 w-20"
            >
              {EDITOR_FONT_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Negrito (Ctrl+B)"
              active={formatState.bold}
              onClick={() => toolbarCmd('bold')}
            >
              <Bold className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Itálico (Ctrl+I)"
              active={formatState.italic}
              onClick={() => toolbarCmd('italic')}
            >
              <Italic className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Sublinhado (Ctrl+U)"
              active={formatState.underline}
              onClick={() => toolbarCmd('underline')}
            >
              <Underline className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Riscado"
              active={formatState.strikeThrough}
              onClick={() => toolbarCmd('strikeThrough')}
            >
              <Strikethrough className="w-4 h-4" />
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Sobrescrito (X²)"
              active={formatState.superscript}
              onClick={() => toolbarCmd('superscript')}
            >
              <span className="text-[11px] font-black">
                X<sup>2</sup>
              </span>
            </ToolbarButton>
            <ToolbarButton
              title="Subscrito (X₂)"
              active={formatState.subscript}
              onClick={() => toolbarCmd('subscript')}
            >
              <span className="text-[11px] font-black">
                X<sub>2</sub>
              </span>
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Alinhar à esquerda"
              active={formatState.justifyLeft}
              onClick={() => toolbarCmd('justifyLeft')}
            >
              <AlignLeft className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Centralizar"
              active={formatState.justifyCenter}
              onClick={() => toolbarCmd('justifyCenter')}
            >
              <AlignCenter className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Alinhar à direita"
              active={formatState.justifyRight}
              onClick={() => toolbarCmd('justifyRight')}
            >
              <AlignRight className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Justificar"
              active={formatState.justifyFull}
              onClick={() => toolbarCmd('justifyFull')}
            >
              <AlignJustify className="w-4 h-4" />
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton
              title="Lista com marcadores"
              active={formatState.insertUnorderedList}
              onClick={() => toolbarCmd('insertUnorderedList')}
            >
              <List className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton
              title="Lista numerada"
              active={formatState.insertOrderedList}
              onClick={() => toolbarCmd('insertOrderedList')}
            >
              <ListOrdered className="w-4 h-4" />
            </ToolbarButton>

            <span className="w-px h-5 bg-neutral-200 dark:bg-neutral-700 mx-1 shrink-0" />

            <ToolbarButton title="Avançar (→)" onClick={() => insertHtmlAtCursor('→')}>
              <ArrowRight className="w-4 h-4" />
            </ToolbarButton>
            <ToolbarButton title="Voltar (←)" onClick={() => insertHtmlAtCursor('←')}>
              <ArrowLeft className="w-4 h-4" />
            </ToolbarButton>
          </div>
        </div>
      </header>

      {/* ══ CANVAS DO DOCUMENTO ══════════════════════════════════════════════ */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-6">
        {/* Painel Localizar & Substituir */}
        {showFind && (
          <FindReplacePanel
            canvasRef={canvasRef}
            onClose={() => setShowFind(false)}
            onChanged={() => {
              recalcStats()
              persistDoc()
            }}
          />
        )}

        <div
          className={cn(
            'mx-auto bg-white shadow-xl border border-neutral-200 dark:border-neutral-800',
            space.id === 'word' ? 'max-w-[794px]' : 'max-w-[860px]',
          )}
          style={{ minHeight: '1123px' }}
        >
          {/* Régua superior */}
          <div className="h-6 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 rounded-t-sm flex items-end px-2 gap-0 overflow-hidden select-none">
            {Array.from({ length: 40 }, (_, i) => (
              <span
                key={i}
                className="flex-1 text-[8px] text-neutral-400 dark:text-neutral-600 text-center leading-none pb-0.5 border-l border-neutral-200 dark:border-neutral-800"
              >
                {i + 1}
              </span>
            ))}
          </div>

          <div
            ref={canvasRef}
            contentEditable
            suppressContentEditableWarning
            spellCheck
            role="textbox"
            aria-multiline="true"
            aria-label="Área de edição do documento"
            onInput={() => {
              recalcStats()
              refreshFormatState()
            }}
            onKeyUp={refreshFormatState}
            onMouseUp={refreshFormatState}
            onBlur={persistDoc}
            className="editor-v2-canvas outline-none min-h-[1060px] px-12 sm:px-16 py-10 text-neutral-900 dark:text-neutral-100 bg-white dark:bg-neutral-900"
            style={{ fontFamily, fontSize, lineHeight: 1.7 }}
          />

          {/* ══ RODAPÉ DO DOCUMENTO ═════════════════════════════════════════ */}
          <div className="editor-v2-doc-footer border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/80 px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-black text-violet-700 dark:text-violet-300">
              Portal MudarCurso
            </span>
            <span className="font-semibold text-neutral-500">Página 1</span>
            <span
              className="font-semibold text-neutral-500"
              title="Contador ao vivo de palavras, caracteres e linhas"
            >
              {stats.words} palavras · {stats.chars} caracteres · {stats.lines}{' '}
              {stats.lines === 1 ? 'linha' : 'linhas'}
            </span>
            <span className="font-semibold text-neutral-400">Página 1 de 1</span>
          </div>
        </div>

        <p className="mx-auto max-w-[860px] mt-3 text-center text-[11px] text-neutral-400">
          Dica: use os espaços (Word, Excel, Canva…) para trocar o ambiente de trabalho e os
          comandos da barra de ferramentas para formatar o documento. Tudo é salvo automaticamente.
        </p>
      </main>

      {/* ══ PAINEL DE IMPORTAÇÃO ═════════════════════════════════════════════ */}
      <ImportDocumentPanel
        open={showImport}
        onClose={() => setShowImport(false)}
        onImportText={(text, title) => {
          const el = canvasRef.current
          if (!el) return
          el.innerText = text
          if (title) setDocTitle(title)
          recalcStats()
          persistDoc()
          toast.success('Conteúdo importado para o documento! 📥')
        }}
      />

      {/* Inputs de arquivo ocultos (fallback + importação rápida de HTML/TXT) */}
      <input
        ref={importInputRef}
        type="file"
        accept=".txt,.html,.htm,.doc,.docx,.pdf,.odt,.rtf"
        className="hidden"
        onChange={(e) => {
          handleFileImport(e.target.files?.[0])
          e.currentTarget.value = ''
        }}
      />
      <input ref={wordModelInputRef} type="file" className="hidden" tabIndex={-1} aria-hidden />
      <input ref={htmlImportInputRef} type="file" className="hidden" tabIndex={-1} aria-hidden />
    </div>
  )
}

export default AdvancedEditorPage
