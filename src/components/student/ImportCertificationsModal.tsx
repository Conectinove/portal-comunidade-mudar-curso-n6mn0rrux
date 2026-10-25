import { useState, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Award,
  Upload,
  CheckCircle,
  AlertTriangle,
  FileSpreadsheet,
  FileCode,
  Info,
  Calendar,
  Building2,
  Clock,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  parseExternalCertifications,
  saveImportedCertifications,
  ExternalCertificationRow,
} from '@/services/externalCertificationsService'

interface ImportCertificationsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  userId: string
  onImportSuccess?: () => void
}

const SAMPLE_CSV = `certificado,instituicao,data,carga_horaria,nota,url
Lógica de Programação com Python,Fundação Bradesco,2024-03-15,40,9.5,https://ev.org.br/certificados/exemplopython
Excel Avançado e Dashboards,Escola Virtual Gov,2024-04-10,30,10,https://evg.gov.br/cert/excel123
Fundamentos de Inteligência Artificial,SENAI Play,2024-05-02,20,Aprovado,https://senaioficial.com.br/cred/ai456`

const SAMPLE_JSON = `[
  {
    "certificado": "Gestão de Tempo e Produtividade",
    "instituicao": "Sebrae",
    "data": "2024-02-18",
    "carga_horaria": 16,
    "nota": "100%",
    "url": "https://sebrae.com.br/certificados/exemplo-prod"
  },
  {
    "certificado": "Comunicação Não-Violenta no Trabalho",
    "instituicao": "Enap",
    "data": "2024-03-22",
    "carga_horaria": 25,
    "nota": "9.8",
    "url": "https://enap.gov.br/validar/cnv789"
  }
]`

export function ImportCertificationsModal({
  open,
  onOpenChange,
  userId,
  onImportSuccess,
}: ImportCertificationsModalProps) {
  const [activeTab, setActiveTab] = useState<'csv' | 'json'>('csv')
  const [inputText, setInputText] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Faz o parse reativo conforme digitação
  const parsed = useMemo(() => {
    return parseExternalCertifications(inputText)
  }, [inputText])

  const handleUseSample = (format: 'csv' | 'json') => {
    setActiveTab(format)
    setInputText(format === 'csv' ? SAMPLE_CSV : SAMPLE_JSON)
    toast.info(`Exemplo em ${format.toUpperCase()} carregado!`)
  }

  const handleClear = () => {
    setInputText('')
  }

  const handleImport = async () => {
    if (parsed.valid.length === 0) {
      toast.error('Nenhum certificado válido para importar.')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await saveImportedCertifications(userId, parsed.valid)
      if (result.successCount > 0) {
        toast.success(
          `${result.successCount} certificação(ões) importada(s) com sucesso!${
            result.skippedCount > 0 ? ` (${result.skippedCount} já existiam e foram ignoradas)` : ''
          }`,
        )
        setInputText('')
        onOpenChange(false)
        onImportSuccess?.()
      } else if (result.skippedCount > 0) {
        toast.info(`Todas as ${result.skippedCount} certificações já estavam cadastradas.`)
        onOpenChange(false)
      } else {
        toast.error('Não foi possível salvar os registros.', {
          description: result.errors[0] || 'Verifique sua conexão',
        })
      }
    } catch (err: any) {
      toast.error('Erro na importação', { description: err?.message || 'Tente novamente' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-950 border-violet-900/40 text-slate-100">
        <DialogHeader className="p-6 pb-4 border-b border-violet-900/30 bg-gradient-to-r from-violet-950/40 to-slate-950">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                Importar Certificações Externas
              </DialogTitle>
              <DialogDescription className="text-sm text-slate-400">
                Adicione certificados, exames e cursos de outras instituições colando CSV ou JSON.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Formatos e amostras em 1 clique */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-violet-950/30 border border-violet-800/30 rounded-xl">
            <div className="flex items-center gap-2 text-xs text-violet-300">
              <Info className="h-4 w-4 shrink-0 text-violet-400" />
              <span>Colunas: certificado, instituicao, data, carga_horaria, nota, url</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUseSample('csv')}
                className="h-7 text-xs border-violet-700/50 bg-violet-950/40 hover:bg-violet-900/50 text-violet-200"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                Exemplo CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleUseSample('json')}
                className="h-7 text-xs border-violet-700/50 bg-violet-950/40 hover:bg-violet-900/50 text-violet-200"
              >
                <FileCode className="h-3.5 w-3.5 mr-1" />
                Exemplo JSON
              </Button>
            </div>
          </div>

          {/* Abas e Textarea */}
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <div className="flex items-center justify-between mb-2">
              <TabsList className="bg-slate-900 border border-slate-800">
                <TabsTrigger value="csv" className="text-xs data-[state=active]:bg-violet-600">
                  <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                  CSV / Planilha
                </TabsTrigger>
                <TabsTrigger value="json" className="text-xs data-[state=active]:bg-violet-600">
                  <FileCode className="h-3.5 w-3.5 mr-1" />
                  JSON
                </TabsTrigger>
              </TabsList>
              {inputText && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClear}
                  className="h-7 text-xs text-slate-400 hover:text-slate-200"
                >
                  Limpar
                </Button>
              )}
            </div>

            <TabsContent value="csv" className="m-0">
              <Textarea
                placeholder="Cole o CSV com certificações aqui... (ex: Lógica de Programação, Bradesco, 2024-03-15, 40, 9.5, https://...)"
                rows={6}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="font-mono text-xs bg-slate-900/70 border-slate-800 focus-visible:border-violet-500 text-slate-200 placeholder:text-slate-600 resize-none"
              />
            </TabsContent>
            <TabsContent value="json" className="m-0">
              <Textarea
                placeholder='Cole a matriz JSON aqui... (ex: [{"certificado": "Python", "instituicao": "SENAI", "data": "2024-04-10", "carga_horaria": 40}])'
                rows={6}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="font-mono text-xs bg-slate-900/70 border-slate-800 focus-visible:border-violet-500 text-slate-200 placeholder:text-slate-600 resize-none"
              />
            </TabsContent>
          </Tabs>

          {/* Resumo da validação linha a linha */}
          {inputText.trim() && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Validação em tempo real:</span>
                <div className="flex items-center gap-2">
                  <Badge
                    variant="outline"
                    className="bg-emerald-950/40 border-emerald-600/50 text-emerald-400"
                  >
                    <CheckCircle className="h-3 w-3 mr-1" />
                    {parsed.valid.length} válido(s)
                  </Badge>
                  {parsed.invalid.length > 0 && (
                    <Badge
                      variant="outline"
                      className="bg-amber-950/40 border-amber-600/50 text-amber-400"
                    >
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      {parsed.invalid.length} com aviso
                    </Badge>
                  )}
                </div>
              </div>

              <div className="max-h-52 overflow-y-auto space-y-2 pr-1 border border-slate-800 rounded-lg p-2 bg-slate-900/50 text-xs">
                {/* Válidos */}
                {parsed.valid.map((item, idx) => (
                  <div
                    key={`v-${idx}`}
                    className="p-2.5 rounded bg-emerald-950/20 border border-emerald-800/30 flex items-start justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="font-medium text-emerald-200 flex items-center gap-1.5">
                        <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>{item.title}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-slate-500" />
                          {item.issuer}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-500" />
                          {item.issueDate}
                        </span>
                        {item.workloadHours > 0 && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-slate-500" />
                            {item.workloadHours}h
                          </span>
                        )}
                        {item.score && <span>Nota: {item.score}</span>}
                      </div>
                    </div>
                    {item.credentialUrl && (
                      <a
                        href={item.credentialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-violet-400 hover:text-violet-300 p-1"
                        title="Ver credencial"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}

                {/* Inválidos com motivo */}
                {parsed.invalid.map((inv, idx) => (
                  <div
                    key={`inv-${idx}`}
                    className="p-2.5 rounded bg-amber-950/20 border border-amber-800/40 flex items-start gap-2 text-amber-200"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-medium text-amber-300">
                        Linha {inv.line}: {inv.reason}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate max-w-lg">
                        {inv.raw}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-violet-900/30 bg-slate-900/50 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            {parsed.valid.length > 0 && (
              <span>Deduplicação automática ativada (mesmo certificado + mesma data).</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="text-slate-400 hover:text-slate-200"
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleImport}
              disabled={isSubmitting || parsed.valid.length === 0}
              className="bg-violet-600 hover:bg-violet-700 text-white font-medium shadow-md shadow-violet-900/30"
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" />
              {isSubmitting ? 'Importando...' : `Importar ${parsed.valid.length} Certificado(s)`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
