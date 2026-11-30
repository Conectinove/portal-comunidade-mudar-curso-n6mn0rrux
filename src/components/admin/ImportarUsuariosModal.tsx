import { useCallback, useMemo, useRef, useState } from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  XCircle,
} from 'lucide-react'
import { readXlsxFirstSheet as parseXlsx } from '@/lib/xlsxParse'
import {
  buildRowsFromMatrix,
  fetchExistingEmails,
  importUsers,
  parseCsv,
  type ImportSummary,
  type ImportValidationIssue,
  type ImportedUserRow,
} from '@/services/usersImport'

interface ImportarUsuariosModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => void
}

type Step = 'upload' | 'preview' | 'report'

const statusStyles: Record<string, string> = {
  duplicate: 'text-amber-600 dark:text-amber-400',
  invalid: 'text-red-600 dark:text-red-400',
  error: 'text-red-600 dark:text-red-400',
  ok: 'text-emerald-600 dark:text-emerald-400',
}

const statusLabels: Record<string, string> = {
  duplicate: 'Ignorado (duplicado)',
  invalid: 'Erro',
  error: 'Erro no servidor',
  ok: 'Pronto para criar',
}

function buildCsvTemplate(): string {
  const lines = ['nome,email,senha']
  lines.push('Maria da Silva,maria@exemplo.com.br,senhaSegura123')
  lines.push('João Souza,joao@exemplo.com.br,outraSenha456')
  return lines.join('\n')
}

export function ImportarUsuariosModal({
  open,
  onOpenChange,
  onImported,
}: ImportarUsuariosModalProps) {
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState('')
  const [rows, setRows] = useState<ImportedUserRow[]>([])
  const [issues, setIssues] = useState<ImportValidationIssue[]>([])
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const [parsing, setParsing] = useState(false)
  const [importing, setImporting] = useState(false)
  const [fileError, setFileError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const reset = useCallback(() => {
    setStep('upload')
    setFileName('')
    setRows([])
    setIssues([])
    setSummary(null)
    setParsing(false)
    setImporting(false)
    setFileError('')
  }, [])

  const handleFile = useCallback(async (file: File) => {
    setFileError('')
    setParsing(true)
    try {
      let matrix: string[][] = []
      const lowerName = file.name.toLowerCase()

      if (lowerName.endsWith('.csv') || lowerName.endsWith('.txt') || file.type === 'text/csv') {
        const text = await file.text()
        matrix = parseCsv(text)
      } else if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const buffer = new Uint8Array(await file.arrayBuffer())
        const result = await parseXlsx(buffer)
        if (result.error) {
          setFileError(result.error)
          setParsing(false)
          return
        }
        matrix = result.matrix
      } else {
        setFileError('Formato não suportado. Envie um arquivo CSV ou XLSX.')
        setParsing(false)
        return
      }

      const { rows: parsedRows, issues: parsedIssues } = buildRowsFromMatrix(matrix)
      setRows(parsedRows)
      setIssues(parsedIssues)
      setFileName(file.name)

      if (parsedRows.length === 0 && parsedIssues.length === 0) {
        setFileError('A planilha está vazia ou não tem colunas de nome/e-mail/senha reconhecíveis.')
      } else {
        setStep('preview')
      }
    } catch (err) {
      console.error('Erro ao ler o arquivo de importação', err)
      setFileError('Não foi possível ler o arquivo. Verifique se é um CSV ou XLSX válido.')
    } finally {
      setParsing(false)
    }
  }, [])

  const handleConfirm = useCallback(async () => {
    if (rows.length === 0) return
    setImporting(true)
    try {
      const existing = await fetchExistingEmails()
      const locallyExisting = rows.filter((r) => existing.has(r.email.toLowerCase()))
      const toSend = rows.filter((r) => !existing.has(r.email.toLowerCase()))

      const newIssues: ImportValidationIssue[] = locallyExisting.map((r) => ({
        line: r.line,
        name: r.name,
        email: r.email,
        status: 'exists' as const,
        message: 'E-mail já cadastrado no portal — linha ignorada.',
      }))

      if (toSend.length > 0) {
        const result = await importUsers(toSend)
        setSummary(result)
        setIssues([...newIssues, ...result.issues])
        setImporting(false)
        onImported()
        return
      }

      setSummary({ created: 0, ignored: locallyExisting.length, errors: 0, issues: [] })
      setIssues(newIssues)
      onImported()
    } catch (err) {
      console.error('Erro na importação de usuários', err)
      setIssues([
        {
          line: 0,
          name: '',
          email: '',
          status: 'error',
          message:
            err instanceof Error ? err.message : 'Erro inesperado na importação. Tente novamente.',
        },
      ])
      setSummary({ created: 0, ignored: 0, errors: 1, issues: [] })
    } finally {
      setImporting(false)
    }
  }, [rows, onImported])

  const summaryStats = useMemo(() => {
    if (!summary) return null
    const created = summary.created ?? 0
    const ignored =
      (summary.ignored ?? 0) +
      issues.filter((i) => i.status === 'duplicate' || i.status === 'exists').length
    const errors =
      (summary.errors ?? 0) +
      issues.filter((i) => i.status === 'invalid' || i.status === 'error').length
    return { created, ignored, errors }
  }, [summary, issues])

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset()
        onOpenChange(next)
      }}
    >
      <DialogContent className="max-w-2xl max-h-[90dvh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Importar usuários</DialogTitle>
          <DialogDescription>
            Envie uma planilha CSV ou XLSX com as colunas <strong>nome</strong>,{' '}
            <strong>e-mail</strong> e <strong>senha</strong>. A senha precisa ter no mínimo 8
            caracteres e cada e-mail é validado antes da criação.
          </DialogDescription>
        </DialogHeader>

        {step === 'upload' && (
          <div className="flex flex-col gap-4 py-2">
            <Label
              htmlFor="importar-usuarios-arquivo"
              className="flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/30 bg-muted/40 p-6 text-center transition-colors hover:border-violet-400 hover:bg-violet-50/50 dark:hover:bg-violet-950/20"
            >
              {parsing ? (
                <>
                  <Loader2 className="h-8 w-8 animate-spin text-violet-500" />
                  <span className="text-sm font-semibold">Lendo a planilha…</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="h-8 w-8 text-violet-500" />
                  <span className="text-sm font-semibold">
                    Clique para escolher o arquivo (CSV ou XLSX)
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Cabeçalhos aceitos: nome, e-mail, senha (com ou sem acento)
                  </span>
                </>
              )}
              <Input
                ref={inputRef}
                id="importar-usuarios-arquivo"
                type="file"
                accept=".csv,.xlsx,.xls,text/csv"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void handleFile(file)
                  e.target.value = ''
                }}
              />
            </Label>
            {fileError && (
              <Alert variant="destructive" role="alert">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Não foi possível importar</AlertTitle>
                <AlertDescription>{fileError}</AlertDescription>
              </Alert>
            )}
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Precisa de um modelo?</span>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => {
                  const blob = new Blob([buildCsvTemplate()], { type: 'text/csv;charset=utf-8' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = 'modelo-importacao-usuarios.csv'
                  a.click()
                  URL.revokeObjectURL(url)
                }}
              >
                Baixar modelo CSV
              </Button>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="flex flex-1 flex-col gap-3 overflow-hidden">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold">{fileName}</span>
              <span className="text-muted-foreground">
                {rows.length} linha(s) válidas
                {issues.length > 0 ? `, ${issues.length} com problema` : ''}
              </span>
            </div>
            <ScrollArea className="min-h-0 flex-1 rounded-lg border">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th className="p-2 text-left font-semibold">Linha</th>
                    <th className="p-2 text-left font-semibold">Nome</th>
                    <th className="p-2 text-left font-semibold">E-mail</th>
                    <th className="p-2 text-left font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`row-${row.line}`} className="border-t">
                      <td className="p-2 text-muted-foreground">{row.line}</td>
                      <td className="p-2">{row.name}</td>
                      <td className="p-2">{row.email}</td>
                      <td className="p-2 text-emerald-600 dark:text-emerald-400">Pronta</td>
                    </tr>
                  ))}
                  {issues.map((issue) => (
                    <tr key={`issue-${issue.line}-${issue.email}`} className="border-t bg-muted/40">
                      <td className="p-2 text-muted-foreground">{issue.line}</td>
                      <td className="p-2">{issue.name || '—'}</td>
                      <td className="p-2">{issue.email || '—'}</td>
                      <td className={cn('p-2 font-medium', statusStyles[issue.status])}>
                        {issue.message}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
            <p className="text-xs text-muted-foreground">
              Confira os dados antes de confirmar. Linhas com problema serão ignoradas; as válidas
              serão criadas de verdade no portal.
            </p>
          </div>
        )}

        {step === 'report' && summaryStats && (
          <div className="flex flex-col gap-4 py-2">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border bg-emerald-50/60 p-3 dark:bg-emerald-950/30">
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  {summaryStats.created}
                </p>
                <p className="text-xs font-semibold text-muted-foreground">Criados</p>
              </div>
              <div className="rounded-xl border bg-amber-50/60 p-3 dark:bg-amber-950/30">
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
                  {summaryStats.ignored}
                </p>
                <p className="text-xs font-semibold text-muted-foreground">Ignorados</p>
              </div>
              <div className="rounded-xl border bg-red-50/60 p-3 dark:bg-red-950/30">
                <p className="text-2xl font-black text-red-600 dark:text-red-400">
                  {summaryStats.errors}
                </p>
                <p className="text-xs font-semibold text-muted-foreground">Erros</p>
              </div>
            </div>
            {issues.length > 0 && (
              <ScrollArea className="max-h-56 rounded-lg border">
                <ul className="divide-y text-sm" role="list">
                  {issues.map((issue, idx) => (
                    <li key={`rep-${idx}`} className="flex items-start gap-2 p-2">
                      {issue.status === 'duplicate' || issue.status === 'exists' ? (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium">
                          {issue.name ? `${issue.name} ` : ''}
                          {issue.email ? `(${issue.email})` : ''} — linha {issue.line || '?'}
                        </p>
                        <p className={cn('text-xs', statusStyles[issue.status])}>
                          {issue.message || statusLabels[issue.status]}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
            )}
            {issues.length === 0 && (
              <div className="flex items-center gap-2 rounded-lg border bg-emerald-50/60 p-3 text-sm dark:bg-emerald-950/30">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Todas as linhas foram criadas com sucesso.
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          {step === 'preview' && (
            <>
              <Button variant="outline" onClick={reset} disabled={importing}>
                Escolher outro arquivo
              </Button>
              <Button
                onClick={() => void handleConfirm()}
                disabled={importing || rows.length === 0}
              >
                {importing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Importando…
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" /> Confirmar importação
                  </>
                )}
              </Button>
            </>
          )}
          {step === 'report' && (
            <Button
              onClick={() => {
                reset()
                onOpenChange(false)
              }}
            >
              Concluir
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
