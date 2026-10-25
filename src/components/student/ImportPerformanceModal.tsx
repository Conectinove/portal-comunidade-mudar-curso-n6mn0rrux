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
  Zap,
  Target,
  Calendar,
  Sparkles,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import {
  parseExternalPerformanceData,
  saveImportedPerformanceSessions,
  type ExternalPerformanceRow,
} from '@/services/externalPerformanceImportService'
import { useAuth } from '@/contexts/AuthContext'

interface ImportPerformanceModalProps {
  open: boolean
  onClose: () => void
  onImportComplete?: () => void
}

const SAMPLE_CSV = `wpm,precisao,licao,data
58,97,MonkeyType Speed Run,2025-05-10
64,99,Keybr Alphabet Mastery,2025-05-12
72,95,TypeRacer Desafio Pro,2025-05-15`

const SAMPLE_JSON = `[
  { "wpm": 62, "accuracy": 98, "licao": "Prova Prática de Digitação", "date": "2025-05-14" },
  { "wpm": 70, "accuracy": 96, "licao": "Treino Noturno Teclado", "date": "2025-05-16" }
]`

export function ImportPerformanceModal({
  open,
  onClose,
  onImportComplete,
}: ImportPerformanceModalProps) {
  const { user } = useAuth()
  const [rawText, setRawText] = useState('')
  const [parsedRows, setParsedRows] = useState<ExternalPerformanceRow[]>([])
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

    const { valid, invalid } = parseExternalPerformanceData(rawText)
    setParsedRows(valid)
    setInvalidRows(invalid)
    setHasValidated(true)

    if (valid.length === 0) {
      toast.error('Nenhum registro válido identificado. Verifique o formato.')
    } else if (invalid.length > 0) {
      toast.warning(
        `${valid.length} registros válidos encontrados e ${invalid.length} ignorados com aviso.`,
      )
    } else {
      toast.success(`${valid.length} registros prontos para importação!`)
    }
  }

  const handleApplyImport = async () => {
    if (!user?.id) {
      toast.error('Você precisa estar autenticado para importar seu desempenho.')
      return
    }

    if (parsedRows.length === 0) {
      toast.error('Nenhum dado válido para importar.')
      return
    }

    setIsProcessing(true)
    try {
      const { successCount, errors } = await saveImportedPerformanceSessions(user.id, parsedRows)
      if (successCount > 0) {
        toast.success(
          `🎉 ${successCount} sessões de desempenho importadas com sucesso! Seu dashboard foi atualizado.`,
        )
        setRawText('')
        setParsedRows([])
        setInvalidRows([])
        setHasValidated(false)
        onImportComplete?.()
        onClose()
      } else {
        toast.error(`Falha ao gravar registros: ${errors.join(', ')}`)
      }
    } catch (err: any) {
      toast.error(`Erro ao importar: ${err.message || 'Falha de conexão'}`)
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
              <Upload className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-black text-foreground">
              Importar Dados Externos de Desempenho
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1">
            Cole resultados de outras ferramentas de digitação (MonkeyType, Keybr, TypeRacer ou
            planilhas) em formato CSV ou JSON. Os dados são validados antes da gravação no seu
            perfil.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-2">
          {/* Presets Rápidos de Exemplo */}
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-violet-600" />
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
            placeholder={`Exemplo de linhas:\n65, 98, Lição Especial, 2025-05-15\n70, 95, Desafio MonkeyType, 2025-05-16`}
            className="font-mono text-xs rounded-2xl bg-neutral-50 dark:bg-neutral-950/50 border-neutral-200 dark:border-neutral-800"
          />

          {/* Botão de Validação */}
          <div className="flex justify-between items-center">
            <span className="text-[11px] text-muted-foreground">
              Campos:{' '}
              <code className="bg-neutral-100 dark:bg-neutral-800 px-1 py-0.5 rounded">
                WPM, Precisão, Lição (opcional), Data (opcional)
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
                      className="p-2 rounded-xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-neutral-800 dark:text-neutral-200">
                          {row.licao}
                        </span>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {row.date}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200 text-[10px] font-black gap-1">
                          <Zap className="w-3 h-3" />
                          {row.wpm} WPM
                        </Badge>
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-[10px] font-black gap-1">
                          <Target className="w-3 h-3" />
                          {row.accuracy}%
                        </Badge>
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
            <Upload className="w-3.5 h-3.5" />
            {isProcessing ? 'Gravando...' : `Importar ${parsedRows.length} Sessões`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
