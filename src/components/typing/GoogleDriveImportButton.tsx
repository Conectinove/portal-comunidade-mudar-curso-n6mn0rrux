// FRENTE 3 — Importar texto do Google Drive (cada aluno conecta a PRÓPRIA conta).
// Usa os app connectors por usuário (toolkit googledrive): ConnectorButton para
// conectar + execute() para listar/escolher/ler o documento. O texto passa pelo
// MESMO teto de 10.000 caracteres dos demais imports (aviso + bloqueio suave)
// — sem exceções. Slugs reais do toolkit: GOOGLEDRIVE_LIST_FILES,
// GOOGLEDRIVE_DOWNLOAD_FILE e GOOGLEDRIVE_EXPORT_GOOGLE_WORKSPACE_FILE.
import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { execute, listConnectors } from '@/lib/skipConnectors'
import { cn } from '@/lib/utils'

const TOOLKIT = 'googledrive'
const MAX_CHARS = 10_000
const GOOGLE_DOC_MIME = 'application/vnd.google-apps.document'

interface Props {
  /** Recebe o texto extraído do documento (já na íntegra; o modal aplica o teto). */
  onText: (text: string, fileName: string) => void
  className?: string
}

interface DriveFile {
  id?: string
  name?: string
  mimeType?: string
}

function firstString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

/** Extrai o texto da resposta do conector (formas variam por tipo de arquivo). */
function extractContent(data: unknown): string {
  if (typeof data === 'string') return data
  if (!data || typeof data !== 'object') return ''
  const rec = data as Record<string, unknown>
  for (const key of ['downloaded_file_content', 'content', 'text', 'exported_content']) {
    const v = firstString(rec[key])
    if (v) return v
  }
  return ''
}

export default function GoogleDriveImportButton({ onText, className }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [connected, setConnected] = useState<boolean | null>(null)

  const refreshStatus = useCallback(async () => {
    try {
      const states = await listConnectors()
      setConnected(states.some((s) => s.toolkit === TOOLKIT && s.status === 'connected'))
    } catch {
      setConnected(null)
    }
  }, [])

  useEffect(() => {
    void refreshStatus()
  }, [refreshStatus])

  const pickAndRead = async () => {
    setError(null)
    setLoading(true)
    try {
      // 1) Busca os documentos de texto do Drive do ALUNO (conta dele).
      const list = await execute('GOOGLEDRIVE_LIST_FILES', {
        pageSize: 25,
        orderBy: 'modifiedByMeTime desc',
        fields: 'files(id,name,mimeType)',
      })
      if (!list.successful) {
        setError(
          list.error && /connect|auth/i.test(list.error)
            ? 'Conecte sua conta do Google Drive para importar.'
            : 'Não foi possível listar seus documentos do Google Drive.',
        )
        return
      }
      const raw = (list.data as { files?: DriveFile[] } | null)?.files || []
      const files = raw.filter(
        (f) =>
          f.id &&
          f.name &&
          (f.mimeType === GOOGLE_DOC_MIME || (f.mimeType || '').startsWith('text/')),
      )
      if (files.length === 0) {
        setError('Nenhum documento de texto encontrado no seu Drive.')
        return
      }

      // 2) Escolha simples: se houver vários, o aluno digita o número.
      let chosen: DriveFile = files[0]
      if (files.length > 1) {
        const names = files
          .slice(0, 15)
          .map((f, i) => `${i + 1}. ${f.name}`)
          .join('\n')
        const rawPick = window.prompt(
          `Seus documentos de texto no Drive (${files.length}):\n\n${names}\n\nDigite o número do documento:`,
        )
        if (rawPick == null) return // cancelou
        const idx = Number(rawPick.trim()) - 1
        if (!Number.isInteger(idx) || idx < 0 || idx >= files.length) {
          setError('Número inválido — nenhuma importação feita.')
          return
        }
        chosen = files[idx]
      }

      // 3) Lê o conteúdo: Google Docs via export text/plain; arquivos de texto via download.
      const read =
        chosen.mimeType === GOOGLE_DOC_MIME
          ? await execute('GOOGLEDRIVE_EXPORT_GOOGLE_WORKSPACE_FILE', {
              fileId: chosen.id,
              mimeType: 'text/plain',
            })
          : await execute('GOOGLEDRIVE_DOWNLOAD_FILE', {
              fileId: chosen.id,
              mime_type: 'text/plain',
            })
      if (!read.successful) {
        setError(`Não foi possível ler "${chosen.name}".`)
        return
      }
      const text = extractContent(read.data)
      if (!text.trim()) {
        setError(`Não foi possível extrair texto de "${chosen.name}".`)
        return
      }
      onText(text, chosen.name || 'Documento do Drive')
    } catch {
      setError('Não foi possível importar do Google Drive. Tente novamente.')
    } finally {
      setLoading(false)
      void refreshStatus()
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
