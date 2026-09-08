import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

interface OnboardingImportModalProps {
  open: boolean
  onClose: () => void
  onImport: (
    items: Array<{
      name: string
      phone: string
      email: string
      product: string
    }>,
  ) => Promise<void>
}

export function OnboardingImportModal({ open, onClose, onImport }: OnboardingImportModalProps) {
  const [csvText, setCsvText] = useState(
    'Donna Importa,5569992680811,donna.importa@mudarcurso.com.br,Planner 360 PRO\n' +
      'Ana Paula Silva,5511988887777,ana.paula@email.com,SERPRÓ\n' +
      'Rodrigo Souza,5521977776666,rodrigo.souza@email.com,Planner 360 PRO',
  )
  const [importing, setImporting] = useState(false)

  const handleParseAndImport = async () => {
    const lines = csvText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'))

    if (lines.length === 0) {
      toast.error('Insira ao menos um contato para importar.')
      return
    }

    const parsed: Array<{ name: string; phone: string; email: string; product: string }> = []
    for (const line of lines) {
      // Formato: nome, telefone, email, produto
      const parts = line.split(/[,;\t]/).map((p) => p.trim())
      if (parts[0]) {
        parsed.push({
          name: parts[0],
          phone: parts[1] || '',
          email: parts[2] || '',
          product: parts[3] || 'Planner 360 PRO',
        })
      }
    }

    if (parsed.length === 0) {
      toast.error('Nenhum formato de contato válido identificado.')
      return
    }

    try {
      setImporting(true)
      await onImport(parsed)
      toast.success(`${parsed.length} contatos importados com sucesso!`)
      onClose()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao importar contatos.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-[24px] border-violet-100 dark:border-violet-900 max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-violet-600" />
            <DialogTitle className="text-xl font-black">Importar Contatos em Lote</DialogTitle>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cole contatos no formato:{' '}
            <strong className="text-foreground">Nome, Telefone, E-mail, Produto</strong> (um por
            linha).
          </p>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          <div className="space-y-1.5">
            <Label className="text-xs font-bold">
              Linhas de Contato (CSV / Separação por vírgula):
            </Label>
            <Textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="rounded-2xl font-mono text-xs min-h-[140px] leading-relaxed"
            />
          </div>

          <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 p-3 text-xs space-y-1 border border-violet-200/50 dark:border-violet-900/40">
            <div className="flex items-center gap-1.5 font-bold text-violet-700 dark:text-violet-300">
              <CheckCircle2 className="h-4 w-4" /> Dica de Formatação
            </div>
            <p className="text-muted-foreground text-[11px]">
              Se você exportou uma planilha de leads ou alunos, basta copiar as colunas e colar
              aqui. Todos entrarão com status <strong>No Prazo</strong> e prontos para o disparo da
              Etapa 1.
            </p>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="rounded-2xl"
            disabled={importing}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleParseAndImport}
            className="gradient-button rounded-2xl"
            disabled={importing}
          >
            {importing ? 'Importando...' : 'Iniciar Importação'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
