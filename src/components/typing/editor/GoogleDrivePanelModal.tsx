// src/components/typing/editor/GoogleDrivePanelModal.tsx
// Painel / Modal de Integração com Google Drive (Conta Própria de Cada Usuário).
// Utiliza enable_app_connectors ('googledrive') + ConnectorButton / skipConnectors.
// Permite listar arquivos do Drive, importar conteúdo para Word/Excel e salvar o documento atual.

import React, { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Search,
  UploadCloud,
  FileDown,
  RefreshCw,
  FolderOpen,
  FileText,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  HardDrive,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import {
  isConnectorConfigured,
  getConnectorStatus,
  executeToolkitTool,
  type ConnectorStatus,
} from '@/lib/skipConnectors'

export interface GoogleDrivePanelModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  activeSpace: string
  currentTitle: string
  currentHtml: string
  currentExcelGrid?: Record<string, any>
  currentCodeFiles?: { html: string; css: string; js: string }
  onImportWord: (html: string, title?: string) => void
  onImportExcel: (grid: Record<string, any>, title?: string) => void
}

interface DriveFileItem {
  id?: string
  name?: string
  mimeType?: string
  size?: string
  modifiedTime?: string
  webViewLink?: string
}

export function GoogleDrivePanelModal({
  open,
  onOpenChange,
  activeSpace,
  currentTitle,
  currentHtml,
  currentExcelGrid,
  currentCodeFiles,
  onImportWord,
  onImportExcel,
}: GoogleDrivePanelModalProps) {
  const [configured, setConfigured] = useState(false)
  const [status, setStatus] = useState<ConnectorStatus | null>(null)
  const [loadingStatus, setLoadingStatus] = useState(true)

  const [files, setFiles] = useState<DriveFileItem[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importingFileId, setImportingFileId] = useState<string | null>(null)
  const [exportFileName, setExportFileName] = useState(currentTitle || 'Documento Typing Lab')

  const isAuth = pb.authStore.isValid

  const refreshStatus = useCallback(async () => {
    setLoadingStatus(true)
    try {
      const isConf = await isConnectorConfigured('googledrive')
      setConfigured(isConf)
      if (isAuth) {
        const st = await getConnectorStatus('googledrive')
        setStatus(st)
      } else {
        setStatus(null)
      }
    } catch (err) {
      console.warn('[GoogleDrive] Erro ao obter status:', err)
    } finally {
      setLoadingStatus(false)
    }
  }, [isAuth])

  useEffect(() => {
    if (open) {
      setExportFileName(currentTitle || 'Documento Typing Lab')
      refreshStatus()
    }
  }, [open, currentTitle, refreshStatus])

  // Busca de arquivos no Google Drive
  const loadDriveFiles = useCallback(
    async (query: string = '') => {
      if (!status?.connected) return
      setLoadingFiles(true)
      try {
        // Chama executeToolkitTool do conector do usuário logado
        const args: Record<string, any> = {
          pageSize: 20,
        }
        if (query.trim()) {
          args.q = `name contains '${query.replace(/'/g, "\\'")}' and trashed = false`
        } else {
          args.q = 'trashed = false'
        }

        // Tenta ferramentas padrão do toolkit googledrive
        const res = await executeToolkitTool<{ files?: DriveFileItem[]; result?: any }>(
          'googledrive',
          'list_files',
          args,
        ).catch(async () => {
          // Fallback para get_files ou search_files caso slug varie
          return await executeToolkitTool<{ files?: DriveFileItem[]; result?: any }>(
            'googledrive',
            'search_files',
            args,
          )
        })

        const list =
          res?.files || (Array.isArray(res?.result) ? res.result : (res as any)?.items || [])
        setFiles(list)
      } catch (err: any) {
        console.warn('[GoogleDrive] Erro ao listar arquivos:', err)
        toast.error(err?.message || 'Não foi possível carregar os arquivos do Google Drive.')
      } finally {
        setLoadingFiles(false)
      }
    },
    [status?.connected],
  )

  useEffect(() => {
    if (open && status?.connected) {
      loadDriveFiles(searchQuery)
    }
  }, [open, status?.connected])

  // Exporta / Salva o documento atual no Google Drive do usuário
  const handleExportToDrive = async () => {
    if (!status?.connected) {
      toast.error('Conecte sua conta do Google Drive primeiro.')
      return
    }

    setExporting(true)
    try {
      let content = ''
      let mimeType = 'text/plain'
      let extension = '.txt'

      if (activeSpace === 'word') {
        content = currentHtml || ''
        mimeType = 'text/html'
        extension = '.html'
      } else if (activeSpace === 'excel') {
        // Converte grade Excel para CSV
        const rows: string[] = []
        if (currentExcelGrid) {
          // Detecta dimensões máximas
          let maxR = 1
          let maxC = 1
          Object.keys(currentExcelGrid).forEach((k) => {
            const colLetter = k.charAt(0)
            const rowNum = parseInt(k.slice(1), 10)
            const colNum = colLetter.charCodeAt(0) - 64
            if (rowNum > maxR) maxR = rowNum
            if (colNum > maxC) maxC = colNum
          })
          for (let r = 1; r <= Math.min(maxR, 30); r++) {
            const line: string[] = []
            for (let c = 1; c <= Math.min(maxC, 15); c++) {
              const key = `${String.fromCharCode(64 + c)}${r}`
              const val = currentExcelGrid[key]?.value || ''
              line.push(`"${String(val).replace(/"/g, '""')}"`)
            }
            rows.push(line.join(';'))
          }
        }
        content = rows.join('\n')
        mimeType = 'text/csv'
        extension = '.csv'
      } else if (activeSpace === 'code') {
        content = JSON.stringify(currentCodeFiles || {}, null, 2)
        mimeType = 'application/json'
        extension = '.json'
      } else {
        content = currentHtml || ''
        mimeType = 'text/html'
        extension = '.html'
      }

      const finalName = exportFileName.trim().endsWith(extension)
        ? exportFileName.trim()
        : `${exportFileName.trim()}${extension}`

      await executeToolkitTool('googledrive', 'create_file', {
        name: finalName,
        mimeType,
        content,
      }).catch(async () => {
        return await executeToolkitTool('googledrive', 'upload_file', {
          name: finalName,
          content,
        })
      })

      toast.success(`Arquivo "${finalName}" salvo com sucesso no seu Google Drive!`)
      loadDriveFiles(searchQuery)
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao exportar:', err)
      toast.error(err?.message || 'Falha ao salvar documento no Google Drive.')
    } finally {
      setExporting(false)
    }
  }

  // Importa conteúdo de um arquivo do Drive para o editor
  const handleImportFile = async (file: DriveFileItem) => {
    if (!file.id) return
    setImportingFileId(file.id)
    try {
      const res = await executeToolkitTool<{ content?: string; text?: string; data?: any }>(
        'googledrive',
        'get_file_content',
        { fileId: file.id },
      ).catch(async () => {
        return await executeToolkitTool<{ content?: string; text?: string }>(
          'googledrive',
          'download_file',
          { fileId: file.id },
        )
      })

      const raw = res?.content || res?.text || (typeof res === 'string' ? res : '')

      if (!raw) {
        toast.info('Arquivo importado, porém sem conteúdo textual legível.')
        return
      }

      const isCsv =
        (file.name || '').toLowerCase().endsWith('.csv') || file.mimeType?.includes('csv')

      if (isCsv || activeSpace === 'excel') {
        // Converte CSV para grid simples
        const lines = raw.split(/\r?\n/)
        const grid: Record<string, any> = {}
        lines.forEach((line: string, rIdx: number) => {
          if (rIdx >= 25) return
          const cells = line.split(line.includes(';') ? ';' : ',')
          cells.forEach((val: string, cIdx: number) => {
            if (cIdx >= 10) return
            const colLetter = String.fromCharCode(65 + cIdx)
            const cleanVal = val.replace(/^["']|["']$/g, '').trim()
            if (cleanVal) {
              grid[`${colLetter}${rIdx + 1}`] = {
                value: cleanVal,
                bold: rIdx === 0,
                bg: rIdx === 0 ? '#e2e8f0' : undefined,
              }
            }
          })
        })
        onImportExcel(grid, file.name)
        toast.success(`Planilha "${file.name}" importada com sucesso no espaço Excel!`)
      } else {
        // Importa para o Word em formato HTML
        const safeHtml =
          raw.includes('<p>') || raw.includes('<div>')
            ? raw
            : raw
                .split(/\n\n+/)
                .map((p: string) => `<p>${p.replace(/\n/g, '<br/>')}</p>`)
                .join('')

        onImportWord(safeHtml, file.name)
        toast.success(`Documento "${file.name}" importado no espaço Word!`)
      }

      onOpenChange(false)
    } catch (err: any) {
      console.error('[GoogleDrive] Erro ao importar:', err)
      toast.error(err?.message || 'Falha ao ler conteúdo do arquivo no Drive.')
    } finally {
      setImportingFileId(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-lg border border-amber-500/20">
                <HardDrive className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  Google Drive Pessoal
                  {status?.connected && (
                    <Badge
                      variant="outline"
                      className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300"
                    >
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Conectado
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                  Conecte sua própria conta Google para listar, importar e salvar seus documentos na
                  nuvem.
                </DialogDescription>
              </div>
            </div>
            {/* Botão de conexão injetado */}
            <div>
              <ConnectorButton
                toolkit="googledrive"
                label="Conectar Google Drive"
                connectedLabel="Conta Vinculada"
                variant="outline"
                size="sm"
                onStatusChange={refreshStatus}
              />
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Alerta de Autenticação */}
          {!isAuth ? (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-900 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <strong className="block text-sm font-semibold mb-0.5">Faça login no portal</strong>
                Para conectar sua conta do Google Drive com segurança, você precisa estar
                autenticado no sistema.
              </div>
            </div>
          ) : !status?.connected ? (
            <div className="text-center py-8 px-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950/20">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-3">
                <HardDrive className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-1">
                Sua conta do Google Drive não está conectada
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Clique no botão <strong>"Conectar Google Drive"</strong> acima para autorizar o
                acesso aos seus arquivos em modo de conta própria.
              </p>
            </div>
          ) : (
            <>
              {/* Seção 1: Salvar / Exportar documento atual */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <UploadCloud className="w-4 h-4 text-violet-600" />
                    Salvar documento atual no Drive
                  </span>
                  <Badge variant="secondary" className="text-[11px] font-normal uppercase">
                    Espaço ativo: {activeSpace}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Input
                    value={exportFileName}
                    onChange={(e) => setExportFileName(e.target.value)}
                    placeholder="Nome do arquivo..."
                    className="h-9 text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-9 bg-violet-600 hover:bg-violet-700 text-white shrink-0 text-xs gap-1.5"
                    onClick={handleExportToDrive}
                    disabled={exporting}
                  >
                    {exporting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    {exporting ? 'Salvando...' : 'Salvar no Drive'}
                  </Button>
                </div>
              </div>

              {/* Seção 2: Listar e Importar arquivos do Drive */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <FolderOpen className="w-4 h-4 text-amber-500" />
                    Meus Arquivos no Google Drive
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    onClick={() => loadDriveFiles(searchQuery)}
                    disabled={loadingFiles}
                  >
                    <RefreshCw className={`w-3 h-3 mr-1 ${loadingFiles ? 'animate-spin' : ''}`} />
                    Atualizar
                  </Button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value)
                      loadDriveFiles(e.target.value)
                    }}
                    placeholder="Buscar arquivos por nome no seu Drive..."
                    className="pl-8 h-8 text-xs"
                  />
                </div>

                {loadingFiles ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-violet-500" />
                    Consultando seu Google Drive...
                  </div>
                ) : files.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-slate-100 dark:border-slate-800 rounded-lg">
                    Nenhum arquivo encontrado no Google Drive com os critérios informados.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg max-h-56 overflow-y-auto">
                    {files.map((file, idx) => {
                      const isSpreadsheet =
                        file.mimeType?.includes('sheet') ||
                        (file.name || '').endsWith('.csv') ||
                        (file.name || '').endsWith('.xlsx')
                      return (
                        <div
                          key={file.id || idx}
                          className="p-2.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0 pr-2">
                            {isSpreadsheet ? (
                              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                            )}
                            <div className="truncate">
                              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {file.name || 'Arquivo sem nome'}
                              </p>
                              <span className="text-[10px] text-slate-400">
                                {file.mimeType || 'Arquivo'}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {file.webViewLink && (
                              <a
                                href={file.webViewLink}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                title="Abrir no Google Drive"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-7 text-[11px] gap-1 px-2.5"
                              onClick={() => handleImportFile(file)}
                              disabled={importingFileId === file.id}
                            >
                              {importingFileId === file.id ? (
                                <RefreshCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <FileDown className="w-3 h-3" />
                              )}
                              Importar
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
