import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  Download,
  ShieldAlert,
  ArrowRight,
  Database,
  Layers,
  Sparkles,
  HelpCircle,
  X,
  History,
  FileSpreadsheet,
  AlertCircle,
  Check,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export interface MudarCatalogImporterModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
}

interface DiagnosticsData {
  collections_ready: boolean
  collections: Record<string, boolean>
}

interface CoursesSummary {
  total_received: number
  matched_count: number
  new_count: number
  ambiguous_count: number
  conflicts_count: number
}

interface ActivitiesSummary {
  total_received: number
  new_count: number
  existing_count: number
  invalid_count: number
}

interface ConflictItem {
  id_catalogo: string
  title: string
  type: string
  details: string
}

interface DryRunResponse {
  success: boolean
  diagnostics: DiagnosticsData
  courses_summary: CoursesSummary
  activities_summary: ActivitiesSummary
  matched_courses_sample: any[]
  new_courses_sample: any[]
  conflicts_sample: ConflictItem[]
  ambiguous_sample: any[]
  activities_sample: any[]
  can_execute: boolean
}

interface HistoryItem {
  id: string
  executed_at: string
  author_email: string
  author_id?: string
  courses_received: number
  courses_created: number
  courses_linked: number
  activities_received: number
  activities_created: number
  activities_skipped: number
  errors_count: number
  errors?: string[]
}

export function MudarCatalogImporterModal({
  open,
  onClose,
  onSuccess,
}: MudarCatalogImporterModalProps) {
  const [activeTab, setActiveTab] = useState<'import' | 'history'>('import')
  const [currentStep, setCurrentStep] = useState<'upload' | 'preview' | 'executed'>('upload')

  // Upload inputs
  const [coursesJsonText, setCoursesJsonText] = useState('')
  const [activitiesCsvText, setActivitiesCsvText] = useState('')
  const [jsonFileName, setJsonFileName] = useState<string | null>(null)
  const [csvFileName, setCsvFileName] = useState<string | null>(null)

  // Dry run state
  const [isRunningDryRun, setIsRunningDryRun] = useState(false)
  const [dryRunData, setDryRunData] = useState<DryRunResponse | null>(null)
  const [dryRunError, setDryRunError] = useState<string | null>(null)

  // Execution state
  const [doubleConfirmOpen, setDoubleConfirmOpen] = useState(false)
  const [doubleConfirmText, setDoubleConfirmText] = useState('')
  const [isExecuting, setIsExecuting] = useState(false)
  const [executionResult, setExecutionResult] = useState<any | null>(null)

  // History state
  const [historyList, setHistoryList] = useState<HistoryItem[]>([])
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)
  const [isExportingCsv, setIsExportingCsv] = useState(false)

  const jsonInputRef = useRef<HTMLInputElement>(null)
  const csvInputRef = useRef<HTMLInputElement>(null)

  // Carregar histórico
  const loadHistory = useCallback(async () => {
    setIsLoadingHistory(true)
    try {
      const response = await pb.send('/backend/v1/mudar-import/history', {
        method: 'GET',
      })
      if (response && response.history) {
        setHistoryList(response.history)
      }
    } catch (err: any) {
      console.error('Erro ao carregar histórico:', err)
      // Se for não autorizado ou erro
      toast.error(
        'Não foi possível carregar o histórico de importações: ' + (err.message || 'Erro'),
      )
    } finally {
      setIsLoadingHistory(false)
    }
  }, [])

  useEffect(() => {
    if (open) {
      loadHistory()
    }
  }, [open, loadHistory])

  // Processar arquivo JSON
  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setJsonFileName(file.name)
    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      setCoursesJsonText(content)
      toast.success(`Arquivo JSON "${file.name}" carregado com sucesso.`)
    }
    reader.onerror = () => {
      toast.error('Erro ao ler o arquivo JSON selecionado.')
    }
    reader.readAsText(file)
  }

  // Processar arquivo CSV
  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setCsvFileName(file.name)
    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      setActivitiesCsvText(content)
      toast.success(`Arquivo CSV "${file.name}" carregado com sucesso.`)
    }
    reader.onerror = () => {
      toast.error('Erro ao ler o arquivo CSV selecionado.')
    }
    reader.readAsText(file)
  }

  // Executar Dry-Run
  const handleExecuteDryRun = async () => {
    if (!coursesJsonText.trim() && !activitiesCsvText.trim()) {
      toast.error('Forneça ao menos um arquivo ou conteúdo JSON de cursos ou CSV de atividades.')
      return
    }

    setDryRunError(null)
    setIsRunningDryRun(true)

    try {
      // Validar JSON caso informado
      let parsedJson: any = null
      if (coursesJsonText.trim()) {
        try {
          parsedJson = JSON.parse(coursesJsonText)
        } catch (err: any) {
          throw new Error('O formato do JSON de cursos está inválido: ' + err.message)
        }
      }

      const payload = {
        courses_json: parsedJson || coursesJsonText,
        activities_csv: activitiesCsvText,
      }

      const res = await pb.send('/backend/v1/mudar-import/dry-run', {
        method: 'POST',
        body: payload,
      })

      if (!res.success) {
        throw new Error(res.message || 'Falha ao executar o diagnóstico.')
      }

      setDryRunData(res)
      setCurrentStep('preview')
      toast.success('Diagnóstico e simulação dry-run concluídos com sucesso!')
    } catch (err: any) {
      console.error('Erro no dry-run:', err)
      const message =
        err.message || 'Falha ao comunicar com o servidor. Verifique permissões de admin_master.'
      setDryRunError(message)
      toast.error(message)
    } finally {
      setIsRunningDryRun(false)
    }
  }

  // Executar Importação Definitiva
  const handleFinalExecute = async () => {
    if (doubleConfirmText.trim().toUpperCase() !== 'IMPORTAR') {
      toast.error('Digite a palavra "IMPORTAR" exatamente para liberar a confirmação.')
      return
    }

    setIsExecuting(true)
    try {
      let parsedJson: any = null
      if (coursesJsonText.trim()) {
        try {
          parsedJson = JSON.parse(coursesJsonText)
        } catch (_) {
          parsedJson = coursesJsonText
        }
      }

      const payload = {
        courses_json: parsedJson || coursesJsonText,
        activities_csv: activitiesCsvText,
      }

      const res = await pb.send('/backend/v1/mudar-import/execute', {
        method: 'POST',
        body: payload,
      })

      if (!res.success) {
        throw new Error(res.message || 'Falha ao executar importação.')
      }

      setExecutionResult(res)
      setCurrentStep('executed')
      setDoubleConfirmOpen(false)
      setDoubleConfirmText('')
      toast.success('Importação MUDAR executada e auditada com sucesso!')
      loadHistory()
      if (onSuccess) {
        onSuccess()
      }
    } catch (err: any) {
      console.error('Erro na execução:', err)
      toast.error('Erro ao executar importação: ' + (err.message || 'Erro desconhecido'))
    } finally {
      setIsExecuting(false)
    }
  }

  // Baixar Histórico em CSV
  const handleExportCsvHistory = async () => {
    setIsExportingCsv(true)
    try {
      const url = `${pb.baseUrl}/backend/v1/mudar-import/history?format=csv`
      const headers: Record<string, string> = {}
      if (pb.authStore.token) {
        headers['Authorization'] = pb.authStore.token
      }

      const response = await fetch(url, { headers })
      if (!response.ok) {
        throw new Error(`Erro HTTP ${response.status}: ${response.statusText}`)
      }

      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `historico_importacao_mudar_${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(downloadUrl)

      toast.success('Exportação CSV gerada e baixada com sucesso.')
    } catch (err: any) {
      console.error('Erro ao exportar CSV:', err)
      toast.error('Falha ao exportar CSV do histórico: ' + (err.message || 'Erro'))
    } finally {
      setIsExportingCsv(false)
    }
  }

  const handleResetImport = () => {
    setCurrentStep('upload')
    setDryRunData(null)
    setDryRunError(null)
    setExecutionResult(null)
    setDoubleConfirmOpen(false)
    setDoubleConfirmText('')
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl bg-card border border-border shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-gradient-to-r from-violet-900/20 via-pink-900/20 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 via-pink-500 to-indigo-600 text-white flex items-center justify-center font-bold shadow-md">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black tracking-tight text-foreground">
                  Importador MUDAR — Catálogo & Atividades
                </h2>
                <Badge
                  variant="outline"
                  className="text-xs uppercase font-extrabold border-violet-400 text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60"
                >
                  Admin Master
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Importação segura com diagnóstico, prévia dry-run, detecção de conflitos e auditoria
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Abas Principais: Importação vs Histórico */}
        <div className="px-6 pt-3 border-b border-border bg-muted/30 flex items-center justify-between">
          <Tabs
            value={activeTab}
            onValueChange={(val: any) => setActiveTab(val)}
            className="w-full"
          >
            <div className="flex items-center justify-between pb-2">
              <TabsList className="bg-muted">
                <TabsTrigger value="import" className="gap-2 font-bold text-xs">
                  <UploadCloud className="w-4 h-4" />
                  Importação de Catálogo
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-2 font-bold text-xs">
                  <History className="w-4 h-4" />
                  Histórico & Auditoria ({historyList.length})
                </TabsTrigger>
              </TabsList>

              {activeTab === 'import' && (
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px]',
                      currentStep === 'upload'
                        ? 'bg-violet-600 text-white font-bold'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    1. Upload & Diagnóstico
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px]',
                      currentStep === 'preview'
                        ? 'bg-violet-600 text-white font-bold'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    2. Prévia & Conflitos
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px]',
                      currentStep === 'executed'
                        ? 'bg-emerald-600 text-white font-bold'
                        : 'bg-muted text-muted-foreground',
                    )}
                  >
                    3. Concluído
                  </span>
                </div>
              )}
            </div>

            {/* ABA 1: IMPORTAÇÃO */}
            <TabsContent value="import" className="m-0 focus-visible:outline-hidden">
              <div className="p-6 overflow-y-auto max-h-[calc(92vh-180px)] space-y-6">
                {/* ETAPA 1: UPLOAD */}
                {currentStep === 'upload' && (
                  <div className="space-y-6">
                    {/* Alerta de orientações */}
                    <div className="p-4 rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/30 flex items-start gap-3">
                      <Sparkles className="w-5 h-5 text-violet-600 dark:text-violet-400 mt-0.5 shrink-0" />
                      <div className="text-xs text-muted-foreground space-y-1">
                        <p className="font-bold text-foreground">Instruções para o Pacote MUDAR:</p>
                        <p>
                          O importador analisa cursos e atividades sem sobrescrever cursos
                          existentes de forma destrutiva. O dry-run calcula correspondências por
                          código externo, slug e título, apontando conflitos de preço e carga
                          horária antes de qualquer gravação.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Bloco 1: JSON de Cursos */}
                      <Card className="border-border">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-bold flex items-center gap-2">
                              <FileText className="w-4 h-4 text-violet-600" />
                              Arquivo JSON dos Cursos
                            </CardTitle>
                            {jsonFileName && (
                              <Badge
                                variant="outline"
                                className="text-[10px] text-emerald-600 border-emerald-300"
                              >
                                {jsonFileName}
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="text-xs">
                            Lista com os cursos do catálogo (array JSON ou objeto contendo chave
                            "courses").
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <input
                            ref={jsonInputRef}
                            type="file"
                            accept=".json,application/json"
                            onChange={handleJsonFileUpload}
                            className="hidden"
                          />
                          <div
                            onClick={() => jsonInputRef.current?.click()}
                            className="border-2 border-dashed border-border hover:border-violet-400 dark:hover:border-violet-600 rounded-xl p-5 text-center cursor-pointer transition bg-muted/20 hover:bg-violet-50/30 dark:hover:bg-violet-950/20"
                          >
                            <UploadCloud className="w-8 h-8 mx-auto text-violet-500 mb-2" />
                            <p className="text-xs font-bold text-foreground">
                              {jsonFileName
                                ? 'Substituir arquivo JSON'
                                : 'Selecionar arquivo .JSON'}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              Clique para escolher ou arraste o arquivo do pacote
                            </p>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                              Ou cole o conteúdo JSON diretamente:
                            </label>
                            <textarea
                              value={coursesJsonText}
                              onChange={(e) => setCoursesJsonText(e.target.value)}
                              placeholder='[ { "id": "1", "title": "Excel para Concursos", "price": 197 }, ... ]'
                              rows={5}
                              className="w-full text-xs font-mono p-2.5 rounded-lg border border-border bg-background focus:outline-hidden focus:ring-1 focus:ring-violet-500"
                            />
                          </div>
                        </CardContent>
                      </Card>

                      {/* Bloco 2: CSV de Atividades MUDAR */}
                      <Card className="border-border">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm font-bold flex items-center gap-2">
                              <FileSpreadsheet className="w-4 h-4 text-pink-600" />
                              Arquivo CSV de Atividades
                            </CardTitle>
                            {csvFileName && (
                              <Badge
                                variant="outline"
                                className="text-[10px] text-emerald-600 border-emerald-300"
                              >
                                {csvFileName}
                              </Badge>
                            )}
                          </div>
                          <CardDescription className="text-xs">
                            Atividades pedagógicas (Teóricas, Práticas e Portfólio) separadas por
                            vírgula ou ponto-e-vírgula.
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <input
                            ref={csvInputRef}
                            type="file"
                            accept=".csv,text/csv,text/plain"
                            onChange={handleCsvFileUpload}
                            className="hidden"
                          />
                          <div
                            onClick={() => csvInputRef.current?.click()}
                            className="border-2 border-dashed border-border hover:border-pink-400 dark:hover:border-pink-600 rounded-xl p-5 text-center cursor-pointer transition bg-muted/20 hover:bg-pink-50/30 dark:hover:bg-pink-950/20"
                          >
                            <UploadCloud className="w-8 h-8 mx-auto text-pink-500 mb-2" />
                            <p className="text-xs font-bold text-foreground">
                              {csvFileName ? 'Substituir arquivo CSV' : 'Selecionar arquivo .CSV'}
                            </p>
                            <p className="text-[10px] text-muted-foreground mt-0.5">
                              Clique para escolher ou arraste a planilha
                            </p>
                          </div>

                          <div>
                            <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                              Ou cole o texto CSV diretamente:
                            </label>
                            <textarea
                              value={activitiesCsvText}
                              onChange={(e) => setActivitiesCsvText(e.target.value)}
                              placeholder="curso_id,id_atividade,titulo,tipo,obrigatoria&#10;1,act-01,Mapa Mental,teorica,true"
                              rows={5}
                              className="w-full text-xs font-mono p-2.5 rounded-lg border border-border bg-background focus:outline-hidden focus:ring-1 focus:ring-pink-500"
                            />
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Mensagem de Erro se houver */}
                    {dryRunError && (
                      <div className="p-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/30 flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-red-800 dark:text-red-200 space-y-1">
                          <p className="font-bold">Falha no Diagnóstico / Dry-Run:</p>
                          <p>{dryRunError}</p>
                        </div>
                      </div>
                    )}

                    {/* Barra de Ação */}
                    <div className="flex items-center justify-between pt-2">
                      <Button variant="outline" size="sm" onClick={onClose}>
                        Cancelar
                      </Button>
                      <Button
                        onClick={handleExecuteDryRun}
                        disabled={
                          isRunningDryRun || (!coursesJsonText.trim() && !activitiesCsvText.trim())
                        }
                        className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-bold text-xs gap-2"
                      >
                        {isRunningDryRun ? (
                          <>
                            <RotateCcw className="w-4 h-4 animate-spin" />
                            Executando Diagnóstico & Dry-Run...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4" />
                            Rodar Diagnóstico & Prévia Dry-Run
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* ETAPA 2: PRÉVIA DRY-RUN & CONFLITOS */}
                {currentStep === 'preview' && dryRunData && (
                  <div className="space-y-6">
                    {/* Diagnóstico das Coleções */}
                    <div className="p-4 rounded-xl border border-border bg-muted/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-violet-600" />
                          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                            Diagnóstico de Compatibilidade das Coleções
                          </h4>
                        </div>
                        {dryRunData.diagnostics.collections_ready ? (
                          <Badge className="bg-emerald-600 text-white text-[10px] font-bold gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Todas as Coleções Prontas
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-600 text-white text-[10px] font-bold gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            Coleções Incompletas
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {Object.entries(dryRunData.diagnostics.collections).map(
                          ([colName, isOk]) => (
                            <div
                              key={colName}
                              className="p-2.5 rounded-lg border border-border bg-card text-center"
                            >
                              <span className="block text-[10px] font-mono text-muted-foreground truncate">
                                {colName}
                              </span>
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 text-[11px] font-bold mt-1',
                                  isOk ? 'text-emerald-600' : 'text-red-500',
                                )}
                              >
                                {isOk ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                                {isOk ? 'Disponível' : 'Ausente'}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    </div>

                    {/* Cards de Totais: Cursos e Atividades */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                        Resumo da Prévia Dry-Run (Sem Alterações Gravadas)
                      </h4>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <div className="p-3.5 rounded-xl border border-border bg-card">
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block">
                            Cursos Recebidos
                          </span>
                          <span className="text-2xl font-black text-foreground">
                            {dryRunData.courses_summary.total_received}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl border border-border bg-emerald-50/50 dark:bg-emerald-950/20">
                          <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400 block">
                            Cursos Vinculados
                          </span>
                          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                            {dryRunData.courses_summary.matched_count}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl border border-border bg-blue-50/50 dark:bg-blue-950/20">
                          <span className="text-[10px] font-bold uppercase text-blue-700 dark:text-blue-400 block">
                            Cursos Novos
                          </span>
                          <span className="text-2xl font-black text-blue-600 dark:text-blue-400">
                            {dryRunData.courses_summary.new_count}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl border border-border bg-amber-50/50 dark:bg-amber-950/20">
                          <span className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400 block">
                            Ambíguos / Ignorados
                          </span>
                          <span className="text-2xl font-black text-amber-600 dark:text-amber-400">
                            {dryRunData.courses_summary.ambiguous_count}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl border border-border bg-rose-50/50 dark:bg-rose-950/20">
                          <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400 block">
                            Conflitos Identificados
                          </span>
                          <span className="text-2xl font-black text-rose-600 dark:text-rose-400">
                            {dryRunData.courses_summary.conflicts_count}
                          </span>
                        </div>

                        <div className="p-3.5 rounded-xl border border-border bg-violet-50/50 dark:bg-violet-950/20">
                          <span className="text-[10px] font-bold uppercase text-violet-700 dark:text-violet-400 block">
                            Atividades Novas / Total
                          </span>
                          <span className="text-xl font-black text-violet-600 dark:text-violet-400">
                            {dryRunData.activities_summary.new_count} /{' '}
                            {dryRunData.activities_summary.total_received}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Listagem de Conflitos Item a Item */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                          <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                            Conflitos Detectados Item a Item ({dryRunData.conflicts_sample.length})
                          </h4>
                        </div>
                        {dryRunData.conflicts_sample.length === 0 && (
                          <Badge
                            variant="outline"
                            className="text-emerald-600 border-emerald-300 text-[10px]"
                          >
                            Nenhum conflito bloqueante
                          </Badge>
                        )}
                      </div>

                      {dryRunData.conflicts_sample.length > 0 ? (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {dryRunData.conflicts_sample.map((conflict, idx) => (
                            <div
                              key={idx}
                              className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 flex items-start justify-between gap-3 text-xs"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-foreground">
                                    {conflict.title}
                                  </span>
                                  <Badge variant="outline" className="text-[10px] font-mono">
                                    ID: {conflict.id_catalogo}
                                  </Badge>
                                </div>
                                <p className="text-amber-800 dark:text-amber-300">
                                  {conflict.details}
                                </p>
                              </div>
                              <Badge className="bg-amber-600 text-white text-[10px] shrink-0">
                                Preservará atual
                              </Badge>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 rounded-xl border border-dashed border-border bg-muted/20 text-center text-xs text-muted-foreground">
                          Nenhum conflito de preço ou carga horária detectado com os cursos já
                          cadastrados.
                        </div>
                      )}
                    </div>

                    {/* Amostra de Cursos Novos que serão criados */}
                    {dryRunData.new_courses_sample.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                          Exemplo de Novos Cursos (Total: {dryRunData.courses_summary.new_count})
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {dryRunData.new_courses_sample.slice(0, 4).map((c, i) => (
                            <div
                              key={i}
                              className="p-2.5 rounded-lg border border-border bg-card flex items-center justify-between"
                            >
                              <div className="truncate mr-2">
                                <p className="font-bold text-foreground truncate">{c.title}</p>
                                <span className="text-[10px] text-muted-foreground">
                                  {c.category} · {c.duration_hours}h
                                </span>
                              </div>
                              <Badge variant="secondary" className="text-[10px]">
                                R$ {Number(c.price).toFixed(2)}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Botões de Ação */}
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleResetImport}
                        className="gap-1.5"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Voltar e Ajustar Arquivos
                      </Button>

                      <Button
                        onClick={() => setDoubleConfirmOpen(true)}
                        disabled={!dryRunData.can_execute}
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs gap-2 shadow-md hover:opacity-95"
                      >
                        <ArrowRight className="w-4 h-4" />
                        Prosseguir para Execução Definitiva
                      </Button>
                    </div>

                    {/* Modal/Dialog de Confirmação Dupla */}
                    {doubleConfirmOpen && (
                      <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
                        <div className="max-w-md w-full bg-card rounded-2xl border border-destructive/40 shadow-2xl p-6 space-y-4">
                          <div className="flex items-center gap-3 text-destructive">
                            <ShieldAlert className="w-6 h-6 shrink-0" />
                            <h3 className="text-base font-black">Confirmação Dupla Obrigatória</h3>
                          </div>

                          <div className="text-xs text-muted-foreground space-y-2">
                            <p className="text-foreground font-semibold">
                              Você está prestes a aplicar as alterações do pacote MUDAR no banco de
                              dados ativo do portal.
                            </p>
                            <p>
                              Esta ação cria registros em <code>courses</code> e{' '}
                              <code>activities</code>, atualiza vínculos e grava ponto de auditoria
                              com backup.
                            </p>
                            <p className="font-bold text-foreground pt-1">
                              Digite a palavra{' '}
                              <span className="text-emerald-500 font-mono">IMPORTAR</span> abaixo
                              para autorizar:
                            </p>
                          </div>

                          <input
                            type="text"
                            value={doubleConfirmText}
                            onChange={(e) => setDoubleConfirmText(e.target.value)}
                            placeholder="Digite IMPORTAR"
                            className="w-full text-center tracking-widest font-mono font-bold text-sm p-2.5 rounded-lg border border-border bg-background focus:outline-hidden focus:ring-2 focus:ring-emerald-500 uppercase"
                          />

                          <div className="flex items-center justify-end gap-2 pt-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDoubleConfirmOpen(false)
                                setDoubleConfirmText('')
                              }}
                              disabled={isExecuting}
                            >
                              Cancelar
                            </Button>
                            <Button
                              size="sm"
                              onClick={handleFinalExecute}
                              disabled={
                                isExecuting || doubleConfirmText.trim().toUpperCase() !== 'IMPORTAR'
                              }
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                            >
                              {isExecuting ? (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5 animate-spin mr-1.5" />
                                  Executando...
                                </>
                              ) : (
                                'Confirmar e Executar Importação'
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ETAPA 3: EXECUTADO COM SUCESSO */}
                {currentStep === 'executed' && executionResult && (
                  <div className="space-y-6 text-center py-6">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-300 mx-auto flex items-center justify-center">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>

                    <div className="space-y-1 max-w-md mx-auto">
                      <h3 className="text-xl font-black text-foreground">
                        Importação Realizada com Sucesso!
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {executionResult.message ||
                          'O catálogo e atividades foram processados e auditados.'}
                      </p>
                    </div>

                    {/* Resumo do Relatório Auditado */}
                    {executionResult.report && (
                      <div className="max-w-xl mx-auto p-4 rounded-xl border border-border bg-card text-left text-xs space-y-3">
                        <div className="flex items-center justify-between border-b border-border pb-2">
                          <span className="font-bold text-muted-foreground">ID da Auditoria:</span>
                          <span className="font-mono text-foreground font-semibold">
                            {executionResult.report.id}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-muted-foreground block">Cursos Criados:</span>
                            <span className="font-bold text-foreground">
                              {executionResult.report.courses_created}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Cursos Vinculados:</span>
                            <span className="font-bold text-foreground">
                              {executionResult.report.courses_linked}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Atividades Criadas:</span>
                            <span className="font-bold text-foreground">
                              {executionResult.report.activities_created}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">
                              Atividades Mantidas:
                            </span>
                            <span className="font-bold text-foreground">
                              {executionResult.report.activities_skipped}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-3 pt-4">
                      <Button variant="outline" size="sm" onClick={handleResetImport}>
                        Nova Importação
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setActiveTab('history')
                          loadHistory()
                        }}
                        className="bg-violet-600 hover:bg-violet-700 text-white font-bold"
                      >
                        Ver no Histórico
                      </Button>
                      <Button
                        size="sm"
                        onClick={onClose}
                        className="bg-gradient-to-r from-violet-600 to-pink-600 text-white font-bold"
                      >
                        Concluir e Fechar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* ABA 2: HISTÓRICO & EXPORTAÇÃO CSV */}
            <TabsContent value="history" className="m-0 focus-visible:outline-hidden">
              <div className="p-6 overflow-y-auto max-h-[calc(92vh-180px)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border">
                  <div>
                    <h3 className="text-sm font-black text-foreground">
                      Auditorias & Histórico de Importações
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Registro de todas as execuções do importador com autor, totais e status
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={loadHistory}
                      disabled={isLoadingHistory}
                      className="text-xs gap-1.5"
                    >
                      <RotateCcw
                        className={cn('w-3.5 h-3.5', isLoadingHistory && 'animate-spin')}
                      />
                      Atualizar
                    </Button>

                    <Button
                      size="sm"
                      onClick={handleExportCsvHistory}
                      disabled={isExportingCsv || historyList.length === 0}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      {isExportingCsv ? 'Exportando...' : 'Exportar Histórico CSV'}
                    </Button>
                  </div>
                </div>

                {isLoadingHistory ? (
                  <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
                    <RotateCcw className="w-6 h-6 animate-spin mx-auto text-violet-500" />
                    <p>Carregando registros de auditoria...</p>
                  </div>
                ) : historyList.length === 0 ? (
                  <div className="p-12 text-center text-xs text-muted-foreground border-2 border-dashed border-border rounded-xl">
                    <History className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
                    <p className="font-bold text-foreground">Nenhuma importação executada ainda.</p>
                    <p className="text-[11px] mt-1">
                      As execuções realizadas pelo importador serão gravadas e listadas aqui.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {historyList.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 rounded-xl border border-border bg-card space-y-2 hover:border-violet-300 transition"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono text-[10px]">
                              {item.id}
                            </Badge>
                            <span className="text-muted-foreground text-[11px] flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {item.executed_at
                                ? new Date(item.executed_at).toLocaleString('pt-BR')
                                : 'Data não informada'}
                            </span>
                          </div>
                          <span className="text-[11px] text-muted-foreground font-medium">
                            Por:{' '}
                            <strong className="text-foreground">
                              {item.author_email || 'admin_master'}
                            </strong>
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-xs">
                          <div className="p-2 rounded-lg bg-muted/40">
                            <span className="text-[10px] text-muted-foreground block">
                              Cursos Criados
                            </span>
                            <span className="font-black text-emerald-600">
                              {item.courses_created || 0}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-muted/40">
                            <span className="text-[10px] text-muted-foreground block">
                              Cursos Vinculados
                            </span>
                            <span className="font-black text-blue-600">
                              {item.courses_linked || 0}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-muted/40">
                            <span className="text-[10px] text-muted-foreground block">
                              Atividades Criadas
                            </span>
                            <span className="font-black text-violet-600">
                              {item.activities_created || 0}
                            </span>
                          </div>
                          <div className="p-2 rounded-lg bg-muted/40">
                            <span className="text-[10px] text-muted-foreground block">
                              Erros Registrados
                            </span>
                            <span
                              className={cn(
                                'font-black',
                                (item.errors_count || 0) > 0
                                  ? 'text-red-500'
                                  : 'text-muted-foreground',
                              )}
                            >
                              {item.errors_count || 0}
                            </span>
                          </div>
                        </div>

                        {item.errors && item.errors.length > 0 && (
                          <div className="mt-2 p-2 rounded-lg bg-red-50 dark:bg-red-950/20 text-[11px] text-red-700 dark:text-red-300">
                            <span className="font-bold block">Avisos / Erros:</span>
                            <ul className="list-disc pl-4 space-y-0.5 mt-0.5">
                              {item.errors.slice(0, 3).map((err, errIdx) => (
                                <li key={errIdx}>{err}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
