import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Upload,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Sparkles,
  GraduationCap,
  Clock,
  SkipForward,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  parseExternalLessonData,
  saveImportedLessons,
  type ExternalLessonRow,
} from '@/services/externalLessonImportService'
import { useAuth } from '@/contexts/AuthContext'

interface ImportLessonModalProps {
  open: boolean
  onClose: () => void
  onImportComplete?: () => void
}

const SAMPLE_CSV = `licao,data,status,curso,duracao
Introdução ao Windows 11, 2025-05-10, concluida, Informática Essencial, 45
Redação: Método das 5 Etapas — Aula 1, 2025-05-12, concluida, Redação 1000, 50
Excel Avançado: Tabelas Dinâmicas, 2025-05-15, concluida, Informática Essencial, 60`

const SAMPLE_JSON = `[
  { "licao": "Aula 1 — Boas-vindas ao SERPRÓ", "date": "2025-05-10", "status": "concluida", "curso": "SERPRÓ", "duracao": 40 },
  { "licao": "Aula 2 — Documentos Necessários", "date": "2025-05-13", "status": "concluida", "curso": "SERPRÓ", "duracao": 45 }
]`

export function ImportLessonModal({ open, onClose, onImportComplete }: ImportLessonModalProps) {
  const { user } = useAuth()
  const [rawText, setRawText] = useState('')
  const [parsedRows, setParsedRows] = useState<ExternalLessonRow[]>([])
  const [invalidRows, setInvalidRows] = useState<{ line: number; raw: string; reason: string }[]>(
    [],
  )
  const [isProcessing, setIsProcessing] = useState(false)
  const [hasValidated, setHasValidated] = useState(false)

  const handleValidate = () => {
    if (!rawText.trim()) {
      toast.error('Cole o conteúdo CSV ou JSON antes de validar.')
      return
    }

    const { valid, invalid } = parseExternalLessonData(rawText)
    setParsedRows(valid)
    setInvalidRows(invalid)
    setHasValidated(true)

    if (valid.length === 0) {
      toast.error('Nenhum registro válido identificado. Verifique o formato.')
    } else if (invalid.length > 0) {
      toast.warning(`${valid.length} registros válidos encontrados e ${invalid.length} com aviso.`)
    } else {
      toast.success(`${valid.length} aulas prontas para importação!`)
    }
  }

  const handleApplyImport = async () => {
    if (!user?.id) {
      toast.error('Você precisa estar autenticado para importar suas aulas.')
      return
    }

    if (parsedRows.length === 0) {
      toast.error('Nenhum dado válido para importar.')
      return
    }

    setIsProcessing(true)
    try {
      const { successCount, skippedDuplicates, errors } = await saveImportedLessons(
        user.id,
        parsedRows,
      )
      if (successCount > 0) {
        toast.success(
          `🎓 ${successCount} aulas importadas com sucesso${skippedDuplicates > 0 ? ` · ${skippedDuplicates} duplicatas ignoradas` : ''}. Seu progresso foi atualizado!`,
        )
        setRawText('')
        setParsedRows([])
        setInvalidRows([])
        setHasValidated(false)
        onImportComplete?.()
        onClose()
      } else if (skippedDuplicates > 0) {
        toast.info(
          `Todas as ${skippedDuplicates} aulas já estavam registradas como concluídas — nada foi alterado.`,
        )
        onClose()
      } else {
        toast.error(`Falha ao gravar aulas: ${errors.join(' · ') || 'Erro desconhecido'}`)
      }
    } catch (err: any) {
      toast.error(`Erro ao importar: ${err?.message || 'Falha de conexão'}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleLoadSample = (type: 'csv' | 'json') => {
    setRawText(type === 'csv' ? SAMPLE_CSV : SAMPLE_JSON)
    setHasValidated(false)
    setParsedRows([])
    setInvalidRows([])
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <GraduationCap className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-black text-foreground">
              Importar Aulas Concluídas
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Cole registros de aulas assistidas em outras plataformas (planilhas, Udemy, Alura,
            Hotmart) em formato CSV ou JSON. Cada aula é casada com o catálogo da Sala de Aula e
            gravada no seu progresso real — alimentando frequência, XP e ranking.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-2">
          {/* Presets Rápidos de Exemplo */}
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-violet-600" />
              Colar CSV ou JSON:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadSample('csv')}
                className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Exemplo CSV
              </button>
              <span className="text-neutral-300">|</span>
              <button
                type="button"
                onClick={() => handleLoadSample('json')}
                className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline"
              >
                Exemplo JSON
              </button>
            </div>
          </div>

          <Textarea
            rows={5}
            value={rawText}
            onChange={(e) => {
              setRawText(e.target.value)
              setHasValidated(false)
            }}
            placeholder={`Exemplo de linhas:\nIntrodução ao Windows 11, 2025-05-10, concluida, Informática Essencial, 45\nAula 1 — Redação, 2025-05-12, concluida, Redação 1000, 50`}
            className="font-mono text-xs rounded-2xl bg-neutral-50 dark:bg-neutral-950/50 border-neutral-200 dark:border-neutral-800"
          />

          {/* Botão de Validação */}
          <div className="flex justify-between items-center">
            <span className="text-[11px] text-muted-foreground">
              Campos:{' '}
              <code className="bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">
                Aula, Data, Status (opcional), Curso (opcional), Duração (opcional)
              </code>
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleValidate}
              className="rounded-xl border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300 text-xs font-bold gap-1 h-8"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Validar Dados
            </Button>
          </div>

          {/* Pré-visualização dos Registros Validados */}
          {hasValidated && (
            <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Pré-visualização ({parsedRows.length} válidos)
                </span>
                {invalidRows.length > 0 && (
                  <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px]">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    {invalidRows.length} com aviso
                  </Badge>
                )}
              </div>

              {parsedRows.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {parsedRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 flex items-center justify-between text-xs gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-bold text-neutral-800 dark:text-neutral-200 truncate">
                          {row.licao}
                        </span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 shrink-0">
                          <Calendar className="w-3 h-3" />
                          {row.date}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {row.cursoOuTurma && (
                          <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200 text-[10px] font-black gap-1">
                            {row.cursoOuTurma}
                          </Badge>
                        )}
                        <Badge
                          className={
                            row.status === 'concluida'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-black gap-1'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 text-[10px] font-black gap-1'
                          }
                        >
                          {row.status === 'concluida' ? 'Concluída' : 'Em andamento'}
                        </Badge>
                        {row.durationMinutes && (
                          <Badge variant="outline" className="text-[10px] font-black gap-1">
                            <Clock className="w-3 h-3" />
                            {row.durationMinutes}min
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {invalidRows.length > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
                  <span className="font-bold block">Linhas ignoradas:</span>
                  {invalidRows.slice(0, 3).map((inv, idx) => (
                    <div key={idx}>
                      Linha {inv.line}: {inv.reason} ({inv.raw})
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-xl text-xs font-semibold"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={parsedRows.length === 0 || isProcessing}
            onClick={handleApplyImport}
            className="rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5 shadow-xs"
          >
            {isProcessing ? (
              <>
                <SkipForward className="w-3.5 h-3.5 animate-pulse" />
                Gravando...
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                Importar {parsedRows.length} Aulas
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
