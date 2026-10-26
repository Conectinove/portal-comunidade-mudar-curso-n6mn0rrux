import React, { useState, useRef } from 'react'
import {
  FileSpreadsheet,
  FileText,
  FileCode,
  FileBox,
  Image as ImageIcon,
  Video,
  File,
  Upload,
  FolderOpen,
  Trash2,
  Plus,
  Paperclip,
  CheckCircle2,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { extractTextFromDocument } from '@/lib/documentTextExtractor'
import { MagicAuthorBlock } from '@/types/community'

export interface ImportedFileItem {
  id: string
  name: string
  size: string
  type: string
  format: string
  rawText?: string
  url?: string
  file?: File
}

export interface MagicAuthorImportProps {
  onInsertBlocks: (blocks: Omit<MagicAuthorBlock, 'id'>[]) => void
}

interface FormatCardDef {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  colorClass: string
  accept: string
}

const FORMAT_CARDS: FormatCardDef[] = [
  {
    id: 'excel',
    label: 'Excel',
    icon: FileSpreadsheet,
    colorClass:
      'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200',
    accept: '.xlsx,.xls',
  },
  {
    id: 'csv',
    label: 'CSV',
    icon: FileSpreadsheet,
    colorClass:
      'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200',
    accept: '.csv',
  },
  {
    id: 'pdf',
    label: 'PDF',
    icon: FileText,
    colorClass: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200',
    accept: '.pdf',
  },
  {
    id: 'word',
    label: 'Word',
    icon: FileText,
    colorClass: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 border-blue-200',
    accept: '.docx,.doc',
  },
  {
    id: 'powerpoint',
    label: 'PowerPoint',
    icon: FileBox,
    colorClass:
      'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200',
    accept: '.pptx,.ppt',
  },
  {
    id: 'html',
    label: 'HTML',
    icon: FileCode,
    colorClass: 'text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 border-cyan-200',
    accept: '.html,.htm',
  },
  {
    id: 'json',
    label: 'JSON',
    icon: FileCode,
    colorClass:
      'text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 border-orange-200',
    accept: '.json',
  },
  {
    id: 'markdown',
    label: 'Markdown',
    icon: FileCode,
    colorClass:
      'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 border-purple-200',
    accept: '.md,.markdown',
  },
  {
    id: 'text',
    label: 'Texto',
    icon: FileText,
    colorClass: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40 border-teal-200',
    accept: '.txt',
  },
  {
    id: 'image',
    label: 'Imagem',
    icon: ImageIcon,
    colorClass: 'text-pink-600 dark:text-pink-400 bg-pink-50 dark:bg-pink-950/40 border-pink-200',
    accept: 'image/*',
  },
  {
    id: 'video',
    label: 'Vídeo',
    icon: Video,
    colorClass: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 border-sky-200',
    accept: 'video/*',
  },
  {
    id: 'other',
    label: 'Outro',
    icon: File,
    colorClass: 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border-slate-200',
    accept: '*/*',
  },
]

export function MagicAuthorImport({ onInsertBlocks }: MagicAuthorImportProps) {
  const [importedFiles, setImportedFiles] = useState<ImportedFileItem[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const batchInputRef = useRef<HTMLInputElement>(null)
  const specificInputRef = useRef<HTMLInputElement>(null)
  const [activeAccept, setActiveAccept] = useState('*/*')

  // Upload em lote ou por formato específico
  const handleFilesChosen = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setIsProcessing(true)

    try {
      const newItems: ImportedFileItem[] = []

      for (let i = 0; i < files.length; i++) {
        const file = files[i]
        const sizeMb = (file.size / (1024 * 1024)).toFixed(2)
        const ext = file.name.split('.').pop()?.toLowerCase() || 'txt'

        let text = ''
        let objectUrl = ''

        if (file.type.startsWith('image/')) {
          objectUrl = URL.createObjectURL(file)
        } else {
          // Extrair texto via documentTextExtractor
          try {
            const extracted = await extractTextFromDocument(file)
            text = extracted.text || ''
          } catch {
            text = await file.text().catch(() => '')
          }
        }

        newItems.push({
          id: `f-${Date.now()}-${i}`,
          name: file.name,
          size: `${sizeMb} MB`,
          type: file.type || ext,
          format: ext.toUpperCase(),
          rawText: text,
          url: objectUrl,
          file,
        })
      }

      setImportedFiles((prev) => [...prev, ...newItems])
      toast.success(`${newItems.length} arquivo(s) importado(s) com sucesso!`)
    } catch (err: any) {
      console.error('Erro na importação:', err)
      toast.error('Erro ao processar os arquivos selecionados.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Ação 1: Inserir como bloco no editor
  const handleInsertAsBlock = (item: ImportedFileItem) => {
    const ext = item.format.toLowerCase()

    if (
      item.url &&
      (ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'webp' || ext === 'svg')
    ) {
      onInsertBlocks([
        {
          type: 'image',
          url: item.url,
          caption: item.name,
        },
      ])
      toast.success('Imagem inserida como bloco!')
      return
    }

    if (ext === 'csv') {
      const lines = (item.rawText || '').split('\n').filter((l) => l.trim().length > 0)
      if (lines.length > 0) {
        const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
        const rows = lines
          .slice(1, 10)
          .map((line) => line.split(',').map((c) => c.trim().replace(/^"|"$/g, '')))
        onInsertBlocks([
          {
            type: 'heading',
            level: 2,
            title: `Tabela: ${item.name}`,
          },
          {
            type: 'table',
            tableData: { headers, rows },
          },
        ])
        toast.success('Tabela CSV inserida como bloco!')
        return
      }
    }

    if (ext === 'json') {
      onInsertBlocks([
        {
          type: 'heading',
          level: 2,
          title: `JSON: ${item.name}`,
        },
        {
          type: 'code',
          codeLanguage: 'json',
          codeSnippet: item.rawText?.slice(0, 2000) || '{}',
        },
      ])
      toast.success('Bloco de código JSON inserido!')
      return
    }

    // Markdown / TXT / DOCX / PDF
    const text = item.rawText || ''
    if (text.trim()) {
      onInsertBlocks([
        {
          type: 'heading',
          level: 2,
          title: item.name.replace(/\.[^.]+$/, ''),
          subtitle: `Importado de arquivo ${item.format}`,
        },
        {
          type: 'paragraph',
          content: text.slice(0, 4000),
        },
      ])
      toast.success('Conteúdo de texto inserido no editor!')
    } else {
      // Se não tem texto extraível, insere como anexo
      handleAttachToLesson(item)
    }
  }

  // Ação 2: Anexar como Recurso de Arquivo
  const handleAttachToLesson = (item: ImportedFileItem) => {
    onInsertBlocks([
      {
        type: 'file_attachment',
        fileName: item.name,
        fileSize: item.size,
        fileType: item.format,
        fileUrl: item.url || '#',
      },
    ])
    toast.success('Arquivo anexado como recurso da lição!')
  }

  const handleRemoveFile = (id: string) => {
    setImportedFiles((prev) => prev.filter((f) => f.id !== id))
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Inputs ocultos de arquivo */}
      <input
        ref={batchInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => handleFilesChosen(e.target.files)}
      />
      <input
        ref={specificInputRef}
        type="file"
        accept={activeAccept}
        multiple
        className="hidden"
        onChange={(e) => handleFilesChosen(e.target.files)}
      />

      {/* Header com título e botão Upload em Lote idêntico à captura CtLabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-violet-150 dark:border-violet-900/40">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Upload className="h-6 w-6 text-violet-600" />
            <span>Importar Arquivo</span>
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            Converta documentos, planilhas e mídias em blocos inteligentes ou anexe como recursos.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => batchInputRef.current?.click()}
          disabled={isProcessing}
          className="bg-violet-700 hover:bg-violet-800 text-white font-bold text-xs px-4 h-9 rounded-xl shadow-xs gap-2 shrink-0"
        >
          {isProcessing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          <span>Upload em Lote</span>
        </Button>
      </div>

      {/* Grade de 12 cards de formato com ícones coloridos idêntica à captura CtLabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
        {FORMAT_CARDS.map((fmt) => {
          const Icon = fmt.icon
          return (
            <button
              key={fmt.id}
              type="button"
              onClick={() => {
                setActiveAccept(fmt.accept)
                setTimeout(() => specificInputRef.current?.click(), 50)
              }}
              className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-400 dark:hover:border-violet-600 hover:shadow-xs transition-all flex flex-col items-center justify-center text-center group select-none"
            >
              <div
                className={`h-11 w-11 rounded-2xl flex items-center justify-center mb-2 border transition-transform group-hover:scale-105 ${fmt.colorClass}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {fmt.label}
              </span>
            </button>
          )
        })}
      </div>

      {/* Área de Arquivos Importados */}
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 p-6 min-h-[220px] flex flex-col justify-center">
        {importedFiles.length === 0 ? (
          /* Estado Vazio idêntico à captura CtLabs: ícone de pasta e "Nenhum arquivo importado" */
          <div className="text-center py-8 space-y-2">
            <div className="h-14 w-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center">
              <FolderOpen className="h-7 w-7" />
            </div>
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              Nenhum arquivo importado
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Clique em um dos formatos acima ou no botão &quot;Upload em Lote&quot; para carregar
              arquivos da aula.
            </p>
          </div>
        ) : (
          /* Lista dos Arquivos Importados com tamanho, tipo e ações */
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 px-1">
              <span>Arquivos Carregados ({importedFiles.length})</span>
              <button
                type="button"
                onClick={() => setImportedFiles([])}
                className="text-rose-500 hover:text-rose-700"
              >
                Limpar todos
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {importedFiles.map((file) => (
                <div
                  key={file.id}
                  className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-xl bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0 font-black text-xs">
                      {file.format}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {file.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {file.size} • {file.type || file.format}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleInsertAsBlock(file)}
                      className="h-7 px-2.5 rounded-lg border-violet-300 text-violet-800 dark:text-violet-300 text-xs font-bold gap-1"
                      title="Converter em blocos de texto/tabela/código"
                    >
                      <Plus className="h-3 w-3 stroke-[3]" />
                      <span>Inserir Bloco</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => handleAttachToLesson(file)}
                      className="h-7 px-2 rounded-lg text-slate-600 hover:text-slate-900 dark:text-slate-400 text-xs gap-1"
                      title="Anexar à lição como recurso para download"
                    >
                      <Paperclip className="h-3 w-3" />
                      <span>Anexar</span>
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => handleRemoveFile(file.id)}
                      className="h-7 w-7 rounded-lg text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
