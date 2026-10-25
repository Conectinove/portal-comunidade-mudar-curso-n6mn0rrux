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
  FileSpreadsheet,
  HelpCircle,
  Target,
  Calendar,
  Sparkles,
  Clock,
  Award,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  parseExternalQuizData,
  saveImportedQuizAttempts,
  type ExternalQuizAttemptRow,
} from '@/services/externalQuizImportService'
import { useAuth } from '@/contexts/AuthContext'

interface ImportQuizModalProps {
  open: boolean
  onClose: () => void
  onImportComplete?: () => void
}

const SAMPLE_QUIZ_CSV = `simulado,data,acertos,total,percentual,tempo_segundos
Simulado Português: Concordância e Crase,2025-05-10,8,10,80,480
Simulado Matemática: Porcentagem e Razão,2025-05-12,9,10,90,620
Simulado Informática Essencial: Office e Atalhos,2025-05-15,10,10,100,350`

const SAMPLE_QUIZ_JSON = `[
  {
    "simulado": "Simulado Redação 1000: Método das 5 Etapas",
    "data": "2025-05-14",
    "acertos": 9,
    "total": 10,
    "percentual": 90,
    "tempo_segundos": 540
  },
  {
    "simulado": "Simulado Metodologia & Planner 360",
    "data": "2025-05-16",
    "acertos": 8,
    "total": 10,
    "percentual": 80,
    "tempo_segundos": 410
  }
]`

export function ImportQuizModal({ open, onClose, onImportComplete }: ImportQuizModalProps) {
  const { user } = useAuth()
  const [rawText, setRawText] = useState('')
  const [parsedRows, setParsedRows] = useState<ExternalQuizAttemptRow[]>([])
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

    const { valid, invalid } = parseExternalQuizData(rawText)
    setParsedRows(valid)
    setInvalidRows(invalid)
    setHasValidated(true)

    if (valid.length === 0) {
      toast.error('Nenhum registro de simulado válido identificado. Verifique o formato.')
    } else if (invalid.length > 0) {
      toast.warning(
        `${valid.length} tentativas válidas encontradas e ${invalid.length} linha(s) ignorada(s) com aviso.`,
      )
    } else {
      toast.success(`${valid.length} tentativas prontas para importação!`)
    }
  }

  const handleApplyImport = async () => {
    if (!user?.id) {
      toast.error('Você precisa estar autenticado para importar simulados.')
      return
    }

    if (parsedRows.length === 0) {
      toast.error('Nenhum dado válido para importar.')
      return
    }

    setIsProcessing(true)
    try {
      const { successCount, duplicateCount, errors } = await saveImportedQuizAttempts(
        user.id,
        parsedRows,
      )

      if (successCount > 0) {
        const dupMsg = duplicateCount > 0 ? ` (${duplicateCount} ignorada(s) por já existirem)` : ''
        toast.success(
          `🎯 ${successCount} tentativa(s) de simulado importada(s) com sucesso!${dupMsg} Seus KPIs foram atualizados.`,
        )
        setRawText('')
        setParsedRows([])
        setInvalidRows([])
        setHasValidated(false)
        onImportComplete?.()
        onClose()
      } else if (duplicateCount > 0) {
        toast.info(
          `Todas as ${duplicateCount} tentativas já constavam no seu histórico (sem duplicatas).`,
        )
        onClose()
      } else {
        toast.error(`Falha ao gravar tentativas: ${errors.join(', ')}`)
      }
    } catch (err: any) {
      toast.error(`Erro ao importar simulados: ${err.message || 'Falha de conexão'}`)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleLoadSample = (type: 'csv' | 'json') => {
    setRawText(type === 'csv' ? SAMPLE_QUIZ_CSV : SAMPLE_QUIZ_JSON)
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
              <Upload className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-black text-foreground">
              Importar Resultados Externos de Simulados
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Cole tentativas e notas de simulados externos em CSV ou JSON. Os campos são validados
            (nota ≥ 0, percentual 0–100%) e integrados ao seu histórico sem duplicar tentativas
            idênticas.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-2">
          {/* Amostras com 1 clique */}
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-violet-600" />
              Colar CSV ou JSON:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadSample('csv')}
                className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> Amostra CSV
              </button>
              <span className="text-neutral-300">|</span>
              <button
                type="button"
                onClick={() => handleLoadSample('json')}
                className="text-[11px] font-bold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" /> Amostra JSON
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
            placeholder={`Exemplo de linhas:\nSimulado Português: Concordância, 2025-05-10, 8, 10, 80, 480\nSimulado Matemática: Porcentagem, 2025-05-12, 9, 10, 90, 620`}
            className="font-mono text-xs rounded-2xl bg-neutral-50 dark:bg-neutral-950/50 border-neutral-200 dark:border-neutral-800"
          />

          {/* Botão de Validação */}
          <div className="flex justify-between items-center">
            <span className="text-[11px] text-muted-foreground">
              Campos:{' '}
              <code className="bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">
                Simulado, Data, Acertos, Total, Percentual (0-100%), Tempo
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

          {/* Pré-visualização com Badges */}
          {hasValidated && (
            <div className="space-y-3 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  Pré-visualização ({parsedRows.length} válidas)
                </span>
                {invalidRows.length > 0 && (
                  <Badge variant="outline" className="text-amber-600 border-amber-300 text-[10px]">
                    <AlertTriangle className="w-3 h-3 mr-1" />
                    {invalidRows.length} com erro
                  </Badge>
                )}
              </div>

              {parsedRows.length > 0 && (
                <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                  {parsedRows.map((row, idx) => {
                    const isGreat = row.percentage >= 80
                    return (
                      <div
                        key={idx}
                        className="p-2.5 rounded-xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-violet-600 shrink-0" />
                          <div>
                            <span className="font-bold text-neutral-800 dark:text-neutral-200 block line-clamp-1">
                              {row.simuladoTitulo}
                            </span>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5">
                              <span className="flex items-center gap-0.5">
                                <Calendar className="w-3 h-3" />
                                {row.date}
                              </span>
                              {row.timeSpentSeconds && (
                                <span className="flex items-center gap-0.5">
                                  <Clock className="w-3 h-3" />
                                  {Math.round(row.timeSpentSeconds / 60)} min
                                </span>
                              )}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200 text-[10px] font-black gap-1">
                            <Target className="w-3 h-3" />
                            {row.score}/{row.totalQuestions} acertos
                          </Badge>
                          <Badge
                            className={`text-[10px] font-black gap-1 ${
                              isGreat
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                            }`}
                          >
                            <Award className="w-3 h-3" />
                            {row.percentage}%
                          </Badge>
                        </div>
                      </div>
                    )
                  })}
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
            <Upload className="w-3.5 h-3.5" />
            {isProcessing ? 'Gravando...' : `Importar ${parsedRows.length} Tentativas`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
