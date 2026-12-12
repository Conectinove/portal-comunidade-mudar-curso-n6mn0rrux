// FRENTE 3 — Importar texto do Google Drive (cada aluno conecta a PRÓPRIA conta).
// Usa os app connectors por usuário (toolkit googledrive, habilitado via
// enable_app_connectors): ConnectorButton para conectar + execute() para
// listar/escolher/ler o documento. O texto passa pelo MESMO teto de 10.000
// caracteres dos demais imports (aviso + bloqueio suave) — sem exceções.
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { execute } from '@/lib/skipConnectors'
import { cn } from '@/lib/utils'

const TOOLKIT = 'googledrive'
const MAX_CHARS = 10_000

interface Props {
  /** Recebe o texto extraído do documento (já na íntegra; o modal aplica o teto). */
  onText: (text: string, fileName: string) => void
  className?: string
}

interface DriveFile {
  id: string
  name: string
  mimeType: string
}

const TEXT_MIME_PREFIXES = ['text/', 'application/vnd.google-apps.document']
const FALLBACK_MIMES = ['text/plain', 'text/markdown', 'application/pdf']

function isTextLike(mime: string): boolean {
  if (TEXT_MIME_PREFIXES.some((p) => mime.startsWith(p))) return true
  return FALLBACK_MIMES.some((m) => mime === m)
}

export default function GoogleDriveImportButton({ onText, className }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [connected, setConnected] = useState<boolean | null>(null)

  const pickAndRead = async () => {
    setError(null)
    setLoading(true)
    try {
      // 1) Busca os documentos de texto do Drive do ALUNO (conta dele).
      const list = await execute<{ files?: DriveFile[] }>('drive_files_list', {
        pageSize: 25,
        orderBy: 'modifiedByMeTime desc',
        q: "(mimeType contains 'text/' or mimeType = 'application/vnd.google-apps.document') and trashed = false",
        fields: 'files(id,name,mimeType)',
      })
      const files = (list?.files || []).filter((f) => isTextLike(f.mimeType))
      if (files.length === 0) {
        setError('Nenhum documento de texto encontrado no seu Drive.')
        return
      }

      // 2) Escolha simples: se houver vários, usa o seletor nativo do
      // navegador (dialog) — sem janela extra do app.
      let chosen: DriveFile | undefined = files[0]
      if (files.length > 1) {
        const names = files.map((f, i) => `${i + 1}. ${f.name}`).join('\n')
        const raw = window.prompt(
          `Seus documentos de texto no Drive (${files.length}):\n\n${names}\n\nDigite o número do documento:`,
        )
        if (raw == null) return // cancelou
        const idx = Number(raw.trim()) - 1
        if (!Number.isInteger(idx) || idx < 0 || idx >= files.length) {
          setError('Número inválido — nenhuma importação feita.')
          return
        }
        chosen = files[idx]
      }

      // 3) Lê o conteúdo como texto.
      const content = await execute<{ content?: string; text?: string }>('drive_files_get', {
        fileId: chosen.id,
      })
      const text = content?.content ?? content?.text ?? ''
      if (!text || !text.trim()) {
        setError(`Não foi possível extrair texto de "${chosen.name}".`)
        return
      }
      onText(text, chosen.name)
    } catch (err: unknown) {
      // Conta não conectada ou falha de leitura — mensagem honesta.
      const msg = String((err as { message?: string })?.message || err || '')
      setError(
        msg.toLowerCase().includes('connect') || msg.toLowerCase().includes('auth')
          ? 'Conecte sua conta do Google Drive para importar.'
          : 'Não foi possível importar do Google Drive. Tente novamente.',
      )
      setConnected(false)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <ConnectorButton
          toolkit={TOOLKIT}
          name="Google Drive"
          onConnected={() => {
            setConnected(true)
            setError(null)
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={pickAndRead}
          disabled={loading}
          className="rounded-xl"
        >
          {loading ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {loading ? 'Buscando…' : 'Escolher do Drive'}
        </Button>
      </div>
      {error && (
        <p className="text-xs font-semibold text-destructive" role="alert">
          {error}
        </p>
      )}
      {connected === true && !error && (
        <p className="text-[11px] text-muted-foreground">
          Conta do Google Drive conectada — até {MAX_CHARS.toLocaleString('pt-BR')} caracteres por
          importação.
        </p>
      )}
    </div>
  )
}
