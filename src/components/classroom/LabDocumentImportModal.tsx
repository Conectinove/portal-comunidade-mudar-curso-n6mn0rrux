// src/components/classroom/LabDocumentImportModal.tsx
import React, { useState, useRef, useEffect } from 'react'
import {
  Upload,
  FileText,
  FileCode,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  Save,
  Loader2,
  ArrowRight,
  Info,
  X,
  Copy,
  Check,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import {
  extractDocumentText,
  ACCEPTED_EXTENSIONS,
  type ExtractionResult,
  type ExtractedLessonContent,
} from '@/lib/documentTextExtractor'
import { saveLabPracticeMaterial, type LabPracticeMaterialRecord } from '@/services/labConfig'

interface LabDocumentImportModalProps {
  open: boolean
  onClose?: () => void
  onOpenChange?: (open: boolean) => void
  labSlug?: string
  lessonTitle?: string
  /** Se informado, chamado quando o conteúdo é extraído e aplicado no MagicAuthor / Aulas */
  onApply?: (extracted: ExtractedLessonContent) => void
  /** Se informado, chamado quando o texto é extraído para carregar no editor aberto */
  onTextImported?: (text: string, title?: string) => void
  /** Se chamado após salvar no banco lab_practice_materials */
  onMaterialCreated?: (material: LabPracticeMaterialRecord) => void
  /** Se deve oferecer a opção de salvar direto no banco */
  allowDirectSaveToLab?: boolean
  defaultProgramName?: string
}

export function LabDocumentImportModal({
  open,
  onClose,
  onOpenChange,
  labSlug = 'digitacao',
  lessonTitle,
  onApply,
  onTextImported,
  onMaterialCreated,
  allowDirectSaveToLab = true,
  defaultProgramName = 'Linha Guia',
}: LabDocumentImportModalProps) {
  const handleClose = () => {
    onClose?.()
    onOpenChange?.(false)
  }
  const [isDragging, setIsDragging] = useState(false)
  const [isExtracting, setIsExtracting] = useState(false)
  const [extractionProgress, setExtractionProgress] = useState(0)
  const [extractionError, setExtractionError] = useState<string | null>(null)
  const [extractionWarning, setExtractionWarning] = useState<string | null>(null)

  // Arquivo selecionado
  const [fileName, setFileName] = useState<string>('')
  const [fileSizeFormatted, setFileSizeFormatted] = useState<string>('')

  // Preview e edição
  const [extractedResult, setExtractedResult] = useState<ExtractionResult | null>(null)
  const [editableText, setEditableText] = useState('')
  const [editableTitle, setEditableTitle] = useState('')
  const [level, setLevel] = useState<'iniciante' | 'intermediario' | 'avancado'>('iniciante')
  const [category, setCategory] = useState('Material Importado')
  const [programName, setProgramName] = useState(defaultProgramName)
  const [minWpm, setMinWpm] = useState(25)
  const [minAccuracy, setMinAccuracy] = useState(90)
  const [saveDirectToLab, setSaveDirectToLab] = useState(allowDirectSaveToLab)
  const [isSaving, setIsSaving] = useState(false)

  // Modo fallback manual
  const [isManualFallback, setIsManualFallback] = useState(false)
  const [copiedPreview, setCopiedPreview] = useState(false)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Resetar ao abrir
  useEffect(() => {
    if (open) {
      setExtractionError(null)
      setExtractionWarning(null)
      setExtractionProgress(0)
      setIsManualFallback(false)
    } else {
      setExtractedResult(null)
      setEditableText('')
      setEditableTitle('')
      setFileName('')
    }
  }, [open])

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
  }

  const handleProcessFile = async (file: File) => {
    setExtractionError(null)
    setExtractionWarning(null)
    setFileName(file.name)
    setFileSizeFormatted(formatFileSize(file.size))
    setIsExtracting(true)
    setExtractionProgress(20)

    const timer = setInterval(() => {
      setExtractionProgress((prev) => (prev < 80 ? prev + 15 : prev))
    }, 150)

    try {
      const result = await extractDocumentText(file)
      clearInterval(timer)
      setExtractionProgress(100)

      setExtractedResult(result)
      setEditableText(result.text)
      setEditableTitle(result.suggestedTitle)
      if (result.warning) {
        setExtractionWarning(result.warning)
      }

      toast.success(`Texto extraído com sucesso (${result.charCount} caracteres)!`, {
        description: `Formato identificado: ${result.format.toUpperCase()}`,
      })
    } catch (err: any) {
      clearInterval(timer)
      console.error('Falha na extração de texto do documento:', err)
      setExtractionError(err?.message || 'Falha ao processar o arquivo.')
      toast.error('Erro na extração de texto.', {
        description: err?.message || 'Você pode colar o texto manualmente.',
      })
    } finally {
      setIsExtracting(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      handleProcessFile(file)
    }
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      handleProcessFile(file)
    }
  }

  const handleCopyText = () => {
    navigator.clipboard.writeText(editableText)
    setCopiedPreview(true)
    toast.info('Texto copiado para a área de transferência.')
    setTimeout(() => setCopiedPreview(false), 2000)
  }

  const handleApply = async () => {
    const trimmedText = editableText.trim()
    const trimmedTitle = editableTitle.trim() || 'Material de Prática Importado'

    if (!trimmedText) {
      toast.error('O conteúdo do texto de prática não pode estar vazio.')
      return
    }

    // 1. Se permitido salvar no banco de dados
    if (saveDirectToLab) {
      setIsSaving(true)
      try {
        const saved = await saveLabPracticeMaterial({
          lab_slug: labSlug,
          title: trimmedTitle,
          content: trimmedText,
          level,
          category,
          program_name: programName,
          min_wpm: Number(minWpm) || 25,
          min_accuracy: Number(minAccuracy) || 90,
          active: true,
        })
        toast.success(`Material "${trimmedTitle}" salvo no banco do laboratório!`)
        onMaterialCreated?.(saved)
      } catch (err: any) {
        console.error('Erro ao salvar material na coleção lab_practice_materials:', err)
        toast.error('Erro ao salvar no banco: ' + (err?.message || ''))
        setIsSaving(false)
        return
      } finally {
        setIsSaving(false)
      }
    }

    // 2. Se callback onApply para o MagicAuthor estiver ativo, despacha ExtractedLessonContent
    if (onApply) {
      onApply({
        title: trimmedTitle,
        description: `Importado de ${fileName || 'documento externo'} (${extractedResult?.format?.toUpperCase() || 'DOCUMENTO'})`,
        contentHtml: trimmedText
          .split('\n\n')
          .filter(Boolean)
          .map((p) => `<p>${p.trim()}</p>`)
          .join('\n'),
        sourceFileName: fileName || 'documento',
        format: extractedResult?.format || 'document',
        charCount: trimmedText.length,
      })
    }

    // 3. Se o callback de importação para o editor estiver ativo, despacha
    if (onTextImported) {
      onTextImported(trimmedText, trimmedTitle)
    }

    handleClose()
  }

  const getFormatBadge = (fmt: string) => {
    switch (fmt) {
      case 'pdf':
        return <Badge className="bg-red-500 text-white font-bold">PDF</Badge>
      case 'docx':
        return <Badge className="bg-blue-600 text-white font-bold">Word DOCX</Badge>
      case 'xlsx':
        return <Badge className="bg-emerald-600 text-white font-bold">Excel XLSX</Badge>
      case 'pptx':
        return <Badge className="bg-orange-600 text-white font-bold">PowerPoint PPTX</Badge>
      case 'html':
        return <Badge className="bg-amber-600 text-white font-bold">HTML</Badge>
      case 'json':
        return <Badge className="bg-purple-600 text-white font-bold">JSON</Badge>
      default:
        return <Badge className="bg-neutral-600 text-white font-bold">Texto</Badge>
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? handleClose() : onOpenChange?.(true))}>
      <DialogContent className="max-w-2xl bg-white dark:bg-neutral-900 rounded-3xl p-6 border border-violet-100 dark:border-neutral-800 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden text-neutral-800 dark:text-neutral-100">
        <DialogHeader className="border-b border-neutral-100 dark:border-neutral-800 pb-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <DialogTitle className="text-base sm:text-lg font-black text-neutral-900 dark:text-white flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-pink-500 text-white flex items-center justify-center text-xs shadow-xs">
                  <Upload className="w-4 h-4" />
                </span>
                <span>
                  {lessonTitle
                    ? `Importar Conteúdo — ${lessonTitle}`
                    : 'Importar Conteúdo no Editor Avançado'}
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-neutral-500 dark:text-neutral-400">
                Extração client-side inteligente de documentos (PDF, Word, Excel, PPTX, HTML, JSON).
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-1.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </DialogHeader>

        <div className="py-3 overflow-y-auto flex-1 space-y-4 text-xs pr-1">
          {/* Seletor de Formatos e ÁREA DE DROP */}
          {!extractedResult && !isManualFallback && (
            <div className="space-y-3">
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/30 scale-[1.01]'
                    : 'border-neutral-300 dark:border-neutral-700 hover:border-violet-400 bg-neutral-50/50 dark:bg-neutral-800/40'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS}
                  onChange={handleFileChange}
                  className="hidden"
                />

                {isExtracting ? (
                  <div className="py-4 space-y-3">
                    <Loader2 className="w-8 h-8 text-violet-600 animate-spin mx-auto" />
                    <div>
                      <p className="font-bold text-sm text-neutral-900 dark:text-white">
                        Extraindo texto de {fileName}...
                      </p>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Processando documento client-side com segurança
                      </p>
                    </div>
                    <div className="w-48 mx-auto bg-neutral-200 dark:bg-neutral-700 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-violet-600 to-pink-500 h-full transition-all duration-200"
                        style={{ width: `${extractionProgress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 py-2">
                    <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto shadow-2xs">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-extrabold text-sm text-neutral-900 dark:text-white">
                        Clique para selecionar ou arraste seu documento aqui
                      </p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                        Limite máximo: <strong>10 MB</strong> por documento
                      </p>
                    </div>

                    {/* Formatos Suportados Chips */}
                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                      <span className="px-2 py-0.5 rounded-md bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-[10px] font-bold">
                        PDF (.pdf)
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                        Word (.docx, .doc)
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                        Excel (.xlsx, .xls)
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[10px] font-bold">
                        PowerPoint (.pptx, .ppt)
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                        HTML (.html)
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-[10px] font-bold">
                        JSON (.json)
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Mensagem de Erro com Fallback */}
              {extractionError && (
                <div className="p-3.5 rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/40 text-red-800 dark:text-red-300 flex items-start justify-between gap-3 animate-in fade-in">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold text-xs">Erro na extração do arquivo</p>
                      <p className="text-[11px] leading-relaxed">{extractionError}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setIsManualFallback(true)
                      setExtractionError(null)
                    }}
                    className="h-7 text-xs bg-white dark:bg-neutral-900 text-red-700 border-red-300 shrink-0 font-bold"
                  >
                    Colar texto manualmente
                  </Button>
                </div>
              )}

              {/* Opção alternativa de colar texto diretamente */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-neutral-100/60 dark:bg-neutral-800/40 border border-neutral-200/60 dark:border-neutral-800">
                <span className="text-neutral-600 dark:text-neutral-400 font-medium">
                  Prefere colar o texto diretamente da área de transferência?
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsManualFallback(true)}
                  className="text-violet-600 hover:text-violet-700 dark:text-violet-400 font-bold h-7 px-2"
                >
                  Abrir campo de texto
                </Button>
              </div>
            </div>
          )}

          {/* FALLBACK MANUAL */}
          {isManualFallback && !extractedResult && (
            <div className="space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-violet-600" />
                  <span>Colar Texto Diretamente</span>
                </Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsManualFallback(false)}
                  className="h-7 text-[11px] text-neutral-500 hover:text-neutral-900"
                >
                  Voltar ao upload de arquivos
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-semibold text-neutral-500">
                  Título sugerido para o material
                </Label>
                <Input
                  value={editableTitle}
                  onChange={(e) => setEditableTitle(e.target.value)}
                  placeholder="Ex: Texto Prático sobre Produtividade"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-[11px] font-semibold text-neutral-500">
                    Conteúdo textual
                  </Label>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    {editableText.length} caracteres
                  </span>
                </div>
                <Textarea
                  rows={8}
                  placeholder="Cole aqui o texto que será usado no laboratório de digitação..."
                  value={editableText}
                  onChange={(e) => setEditableText(e.target.value)}
                  className="text-xs font-sans rounded-xl leading-relaxed"
                />
              </div>

              <Button
                type="button"
                onClick={() => {
                  if (!editableText.trim()) {
                    toast.error('Informe um texto para continuar.')
                    return
                  }
                  setExtractedResult({
                    text: editableText.trim(),
                    suggestedTitle: editableTitle.trim() || 'Texto de Prática',
                    format: 'text',
                    charCount: editableText.trim().length,
                    wordCount: editableText.trim().split(/\s+/).filter(Boolean).length,
                  })
                }}
                className="w-full bg-violet-600 hover:bg-violet-700 text-white font-bold h-9 rounded-xl text-xs"
              >
                Avançar para Configuração e Salvar
              </Button>
            </div>
          )}

          {/* PREVIEW E METADADOS DO TEXTO EXTRAÍDO */}
          {extractedResult && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Card de Resumo da Extração */}
              <div className="p-3.5 rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/50 dark:bg-violet-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getFormatBadge(extractedResult.format)}
                    <span className="font-extrabold text-neutral-900 dark:text-white text-xs truncate max-w-xs">
                      {fileName || editableTitle}
                    </span>
                    {fileSizeFormatted && (
                      <span className="text-[10px] text-neutral-400">({fileSizeFormatted})</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-neutral-500 dark:text-neutral-400">
                    <span>
                      <strong>{editableText.length}</strong> caracteres
                    </span>
                    <span>·</span>
                    <span>
                      <strong>{editableText.split(/\s+/).filter(Boolean).length}</strong> palavras
                    </span>
                    {extractedResult.pageCount && (
                      <>
                        <span>·</span>
                        <span>{extractedResult.pageCount} páginas no PDF</span>
                      </>
                    )}
                    {extractedResult.slideCount && (
                      <>
                        <span>·</span>
                        <span>{extractedResult.slideCount} slides</span>
                      </>
                    )}
                    {extractedResult.sheetCount && (
                      <>
                        <span>·</span>
                        <span>{extractedResult.sheetCount} abas</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyText}
                    className="h-8 px-2.5 text-xs rounded-xl gap-1"
                  >
                    {copiedPreview ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedPreview ? 'Copiado!' : 'Copiar'}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setExtractedResult(null)
                      setEditableText('')
                      setFileName('')
                    }}
                    className="h-8 px-2.5 text-xs text-neutral-500 hover:text-neutral-900 rounded-xl gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Trocar arquivo</span>
                  </Button>
                </div>
              </div>

              {/* Warning se houver */}
              {extractionWarning && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300 text-[11px] flex items-center gap-2">
                  <Info className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>{extractionWarning}</span>
                </div>
              )}

              {/* Campos de Metadados Editáveis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-850">
                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-xs font-semibold">Título do Exercício / Material *</Label>
                  <Input
                    value={editableTitle}
                    onChange={(e) => setEditableTitle(e.target.value)}
                    placeholder="Título descritivo da lição..."
                    className="h-9 text-xs bg-white dark:bg-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Nível</Label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as any)}
                    className="w-full h-9 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs px-2.5 font-medium"
                  >
                    <option value="iniciante">Iniciante</option>
                    <option value="intermediario">Intermediário</option>
                    <option value="avancado">Avançado</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Categoria</Label>
                  <Input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Material Importado"
                    className="h-9 text-xs bg-white dark:bg-neutral-900"
                  />
                </div>

                <div className="sm:col-span-2 space-y-1">
                  <Label className="text-xs font-semibold">Programa / Trilha</Label>
                  <Input
                    value={programName}
                    onChange={(e) => setProgramName(e.target.value)}
                    placeholder="Linha Guia"
                    className="h-9 text-xs bg-white dark:bg-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Meta WPM</Label>
                  <Input
                    type="number"
                    min={10}
                    max={200}
                    value={minWpm}
                    onChange={(e) => setMinWpm(Number(e.target.value))}
                    className="h-9 text-xs bg-white dark:bg-neutral-900"
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Precisão Mínima (%)</Label>
                  <Input
                    type="number"
                    min={50}
                    max={100}
                    value={minAccuracy}
                    onChange={(e) => setMinAccuracy(Number(e.target.value))}
                    className="h-9 text-xs bg-white dark:bg-neutral-900"
                  />
                </div>
              </div>

              {/* Área de Visualização e Edição do Texto Extraído */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
                    Preview e Ajuste do Texto Extraído (editável)
                  </Label>
                  <span className="text-[11px] text-neutral-400 font-mono">
                    {editableText.length} caracteres
                  </span>
                </div>
                <Textarea
                  rows={8}
                  value={editableText}
                  onChange={(e) => setEditableText(e.target.value)}
                  placeholder="Texto extraído pronto para o laboratório..."
                  className="w-full text-xs font-mono leading-relaxed p-3 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 focus:ring-2 focus:ring-violet-500"
                />
              </div>

              {/* Opção de salvar diretamente na coleção lab_practice_materials */}
              {allowDirectSaveToLab && (
                <div className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-100/70 dark:bg-neutral-800/50 border border-neutral-200/80 dark:border-neutral-800">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-bold cursor-pointer">
                      Salvar na Coleção de Materiais do Laboratório
                    </Label>
                    <p className="text-[11px] text-neutral-500">
                      Disponibiliza o texto na lista de exercícios do Lab de Digitação
                      (/typing-lab).
                    </p>
                  </div>
                  <Switch checked={saveDirectToLab} onCheckedChange={setSaveDirectToLab} />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé de Ações */}
        <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3 flex items-center justify-between shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            className="rounded-xl h-9 text-xs"
          >
            Cancelar
          </Button>

          {extractedResult && (
            <Button
              type="button"
              onClick={handleApply}
              disabled={isSaving || !editableText.trim()}
              className="bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white font-bold h-9 px-4 rounded-xl text-xs gap-1.5 shadow-md shadow-violet-500/20"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Salvando material...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>
                    {saveDirectToLab ? 'Salvar Material & Carregar' : 'Carregar Texto no Editor'}
                  </span>
                </>
              )}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
export default LabDocumentImportModal
