import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { CentralBlock, CentralBlockType } from '@/services/centralNewsletterService'
import { FileUp, FileText, Code, Sparkles, AlertCircle } from 'lucide-react'
import { extractTextFromDocument } from '@/lib/documentTextExtractor'
import { toast } from 'sonner'

interface CentralPostImportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImportBlocks: (blocks: CentralBlock[], mode: 'append' | 'replace') => void
}

export function CentralPostImportModal({
  open,
  onOpenChange,
  onImportBlocks,
}: CentralPostImportModalProps) {
  const [activeTab, setActiveTab] = useState<'text' | 'html' | 'document'>('text')
  const [textContent, setTextContent] = useState('')
  const [htmlContent, setHtmlContent] = useState('')
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append')
  const [loadingDoc, setLoadingDoc] = useState(false)
  const [docName, setDocName] = useState('')

  // Conversão de texto puro (linhas, quebras de parágrafo, títulos #)
  const parseTextToBlocks = (raw: string): CentralBlock[] => {
    const lines = raw.split(/\r?\n/)
    const blocks: CentralBlock[] = []
    let buffer: string[] = []

    const flushParagraph = () => {
      const text = buffer.join(' ').trim()
      if (text) {
        blocks.push({
          id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          type: 'paragraph',
          content: text,
          enabled: true,
        })
      }
      buffer = []
    }

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) {
        flushParagraph()
        continue
      }

      // Detecção de títulos markdown
      if (trimmed.startsWith('# ')) {
        flushParagraph()
        blocks.push({
          id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          type: 'heading',
          content: trimmed.replace(/^#\s+/, ''),
          enabled: true,
        })
      } else if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
        flushParagraph()
        blocks.push({
          id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          type: 'subtitle',
          content: trimmed.replace(/^#{2,3}\s+/, ''),
          enabled: true,
        })
      } else if (trimmed.startsWith('> ')) {
        flushParagraph()
        blocks.push({
          id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          type: 'quote',
          content: trimmed.replace(/^>\s+/, ''),
          enabled: true,
        })
      } else if (trimmed === '---' || trimmed === '***') {
        flushParagraph()
        blocks.push({
          id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          type: 'divider',
          content: '',
          enabled: true,
        })
      } else {
        buffer.push(trimmed)
      }
    }
    flushParagraph()
    return blocks
  }

  // Conversão de HTML simples em blocos
  const parseHtmlToBlocks = (html: string): CentralBlock[] => {
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(html, 'text/html')
      const elements = Array.from(doc.body.childNodes)
      const blocks: CentralBlock[] = []

      elements.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const txt = node.textContent?.trim()
          if (txt) {
            blocks.push({
              id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: 'paragraph',
              content: txt,
              enabled: true,
            })
          }
          return
        }

        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement
          const tag = el.tagName.toLowerCase()
          const text = el.textContent?.trim() || ''

          if (tag === 'h1') {
            blocks.push({
              id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: 'heading',
              content: text,
              enabled: true,
            })
          } else if (tag === 'h2' || tag === 'h3') {
            blocks.push({
              id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: 'subtitle',
              content: text,
              enabled: true,
            })
          } else if (tag === 'blockquote') {
            blocks.push({
              id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: 'quote',
              content: text,
              enabled: true,
            })
          } else if (tag === 'hr') {
            blocks.push({
              id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: 'divider',
              content: '',
              enabled: true,
            })
          } else if (tag === 'img') {
            const src = el.getAttribute('src') || ''
            if (src) {
              blocks.push({
                id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                type: 'image',
                content: src,
                meta: { url: src },
                enabled: true,
              })
            }
          } else if (text) {
            blocks.push({
              id: `block-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
              type: 'paragraph',
              content: text,
              enabled: true,
            })
          }
        }
      })

      return blocks.length > 0 ? blocks : parseTextToBlocks(html)
    } catch {
      return parseTextToBlocks(html)
    }
  }

  // Upload de documento (.docx, .pdf, .txt, .md)
  const handleFileUpload = async (file: File) => {
    try {
      setLoadingDoc(true)
      setDocName(file.name)
      const res = await extractTextFromDocument(file)
      if (!res.text || res.text.trim().length === 0) {
        toast.error('Não foi possível extrair texto legível deste documento.')
        return
      }
      setTextContent(res.text)
      setActiveTab('text')
      toast.success(`Texto extraído de "${file.name}" com sucesso!`)
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao ler arquivo. Tente colar o texto diretamente.')
    } finally {
      setLoadingDoc(false)
    }
  }

  const handleApply = () => {
    let generated: CentralBlock[] = []
    if (activeTab === 'html') {
      generated = parseHtmlToBlocks(htmlContent)
    } else {
      generated = parseTextToBlocks(textContent)
    }

    if (generated.length === 0) {
      toast.error('Nenhum bloco foi identificado para importação.')
      return
    }

    onImportBlocks(generated, importMode)
    toast.success(`${generated.length} bloco(s) importado(s) com sucesso!`)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-black text-foreground">
            <FileUp className="h-5 w-5 text-violet-600" />
            <span>Importar Conteúdo para o Corpo do Post</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Importe textos, artigos, arquivos ou código HTML para convertê-los automaticamente em
            blocos editáveis.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as any)}
          className="flex-1 flex flex-col min-h-0"
        >
          <TabsList className="grid grid-cols-3 rounded-xl bg-muted/60 p-1">
            <TabsTrigger value="text" className="text-xs font-bold gap-1.5 rounded-lg">
              <FileText className="h-3.5 w-3.5" />
              <span>Colar Texto / MD</span>
            </TabsTrigger>
            <TabsTrigger value="html" className="text-xs font-bold gap-1.5 rounded-lg">
              <Code className="h-3.5 w-3.5" />
              <span>Código HTML</span>
            </TabsTrigger>
            <TabsTrigger value="document" className="text-xs font-bold gap-1.5 rounded-lg">
              <FileUp className="h-3.5 w-3.5" />
              <span>Upload Arquivo</span>
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto mt-3 space-y-3 min-h-[220px]">
            <TabsContent value="text" className="m-0 space-y-2">
              <p className="text-[11px] text-muted-foreground">
                Cole seu rascunho. Linhas com <code className="font-mono">#</code> viram títulos,{' '}
                <code className="font-mono">&gt;</code> viram citações e parágrafos vazios separam
                blocos.
              </p>
              <Textarea
                rows={10}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="# Título do Post&#10;&#10;Este é o primeiro parágrafo do artigo...&#10;&#10;## Subtítulo&#10;&#10;Mais reflexões e conteúdos aqui..."
                className="font-mono text-xs rounded-xl"
              />
            </TabsContent>

            <TabsContent value="html" className="m-0 space-y-2">
              <p className="text-[11px] text-muted-foreground">
                Cole trechos HTML (ex: exportação de newsletter ou CMS). Tags como h1, p, blockquote
                e img serão mapeadas para blocos.
              </p>
              <Textarea
                rows={10}
                value={htmlContent}
                onChange={(e) => setHtmlContent(e.target.value)}
                placeholder="<h1>Título</h1><p>Parágrafo formatado...</p><blockquote>Citação inspiradora</blockquote>"
                className="font-mono text-xs rounded-xl"
              />
            </TabsContent>

            <TabsContent value="document" className="m-0 space-y-3">
              <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center space-y-3 hover:border-violet-400 transition bg-muted/20">
                <div className="h-12 w-12 rounded-full bg-violet-100 dark:bg-violet-950 flex items-center justify-center mx-auto text-violet-600">
                  <FileUp className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-foreground">
                    Selecione um arquivo DOCX, PDF, TXT ou Markdown
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    O texto será extraído e carregado na aba de edição para você revisar antes de
                    inserir.
                  </p>
                </div>
                <label className="inline-block cursor-pointer">
                  <input
                    type="file"
                    accept=".docx,.pdf,.txt,.md"
                    className="hidden"
                    disabled={loadingDoc}
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) handleFileUpload(f)
                      e.target.value = ''
                    }}
                  />
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs transition">
                    {loadingDoc ? 'Processando arquivo...' : 'Escolher Arquivo'}
                  </span>
                </label>
                {docName && (
                  <p className="text-xs text-emerald-600 font-bold">Arquivo lido: {docName}</p>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>

        {/* Opção de modo: anexar ao final ou substituir tudo */}
        <div className="pt-2 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-muted-foreground">Modo de inserção:</span>
            <div className="inline-flex p-0.5 rounded-lg border border-border bg-muted/40">
              <button
                type="button"
                onClick={() => setImportMode('append')}
                className={`px-2.5 py-1 rounded-md font-bold transition ${
                  importMode === 'append'
                    ? 'bg-violet-600 text-white shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                Anexar ao final
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-2.5 py-1 rounded-md font-bold transition ${
                  importMode === 'replace'
                    ? 'bg-rose-600 text-white shadow-2xs'
                    : 'text-muted-foreground'
                }`}
              >
                Substituir corpo
              </button>
            </div>
          </div>

          <DialogFooter className="flex items-center gap-2 sm:space-x-0 w-full sm:w-auto justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs font-bold rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleApply}
              className="text-xs font-bold rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
            >
              Converter e Importar
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
