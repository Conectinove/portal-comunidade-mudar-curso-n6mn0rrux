import { Mail, HardDrive, FileText } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { ConnectorButton } from '@/components/skip/ConnectorButton'

export interface MagicAuthorConnectPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CONNECTORS = [
  {
    toolkit: 'gmail',
    name: 'Gmail',
    description: 'Ler e-mails para usar como contexto da aula.',
    icon: Mail,
  },
  {
    toolkit: 'googledrive',
    name: 'Google Drive',
    description: 'Anexar arquivos do seu Drive ao Segundo Cérebro.',
    icon: HardDrive,
  },
  {
    toolkit: 'googledocs',
    name: 'Google Docs',
    description: 'Usar seus documentos como material de referência.',
    icon: FileText,
  },
]

// Painel de conexão de contas: cada usuário conecta a própria conta; nada é lido sem anexo explícito
export function MagicAuthorConnectPanel({ open, onOpenChange }: MagicAuthorConnectPanelProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-100">
            Conectar contas
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-500">
            Conecte a sua conta para anexar materiais ao Segundo Cérebro. A conexão é pessoal: cada
            usuário conecta a própria conta.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-2">
          {CONNECTORS.map((c) => {
            const Icon = c.icon
            return (
              <li
                key={c.toolkit}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200 dark:border-zinc-800"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 mt-0.5 shrink-0 text-zinc-500" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{c.name}</p>
                    <p className="text-[11px] text-zinc-500">{c.description}</p>
                  </div>
                </div>
                <div className="min-h-[44px] flex items-center shrink-0">
                  <ConnectorButton toolkit={c.toolkit} name={c.name} />
                </div>
              </li>
            )
          })}
        </ul>

        <p className="text-[11px] text-zinc-400">
          Outros conectores aparecem aqui quando estiverem disponíveis nesta conta. Itens criados no
          Segundo Cérebro ficam salvos neste navegador.
        </p>
      </DialogContent>
    </Dialog>
  )
}
