/**
 * Faixa de Conectores do Segundo Cérebro (modelo Genspark): barra "Perguntar",
 * faixa de conectores, fontes conectadas, criação por agente, recentes e mapa.
 */
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { ConnectorButton } from '@/components/skip/ConnectorButton'
import { listConnectors, type ConnectorState } from '@/lib/skipConnectors'

export interface BrainConnector {
  toolkit: string
  name: string
  /** cor Tailwind do badge de status conectado */
  dotClass: string
}

/** Conectores mais usados do portal, na ordem da faixa. */
export const BRAIN_CONNECTORS: BrainConnector[] = [
  { toolkit: 'gmail', name: 'Gmail', dotClass: 'bg-red-500' },
  { toolkit: 'googledrive', name: 'Drive', dotClass: 'bg-amber-500' },
  { toolkit: 'googlecalendar', name: 'Agenda', dotClass: 'bg-blue-500' },
  { toolkit: 'googledocs', name: 'Docs', dotClass: 'bg-sky-500' },
  { toolkit: 'googlesheets', name: 'Sheets', dotClass: 'bg-green-600' },
  { toolkit: 'googleslides', name: 'Slides', dotClass: 'bg-yellow-500' },
]

/** Hook com o estado (conectado ou não) de cada conector da faixa. */
export function useBrainConnectorStatus() {
  const [states, setStates] = useState<Record<string, ConnectorState['status']>>({})
  const [loading, setLoading] = useState(true)

  const refresh = () => {
    listConnectors()
      .then((list) => {
        const next: Record<string, ConnectorState['status']> = {}
        list.forEach((c) => {
          next[c.toolkit] = c.status
        })
        setStates(next)
      })
      .catch(() => {
        // falha silenciosa: chips tratam como desconectados
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    refresh()
    // Voltando da janela de consentimento OAuth: atualiza o status
    const onWindowFocus = () => refresh()
    window.addEventListener('focus', onWindowFocus)
    return () => window.removeEventListener('focus', onWindowFocus)
  }, [])

  return {
    statusOf: (toolkit: string) => states[toolkit] || 'not_connected',
    isConnected: (toolkit: string) => (states[toolkit] || 'not_connected') === 'connected',
    loading,
    refresh,
  }
}

export function BrainConnectorsBar() {
  const { statusOf, loading } = useBrainConnectorStatus()

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 px-3 py-2.5">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Conectores
        </span>
        {loading && <Loader2 className="w-3 h-3 animate-spin text-zinc-400" />}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        {BRAIN_CONNECTORS.map((c) => {
          const connected = statusOf(c.toolkit) === 'connected'
          return (
            <div key={c.toolkit} className="flex flex-col items-center gap-1 min-w-[76px] shrink-0">
              <ConnectorButton toolkit={c.toolkit} name={c.name} />
              <span className="inline-flex items-center gap-1 text-[10px] leading-none text-zinc-500 dark:text-zinc-400">
                <span
                  aria-hidden
                  className={`w-1.5 h-1.5 rounded-full ${
                    connected ? c.dotClass : 'bg-zinc-300 dark:bg-zinc-600'
                  }`}
                />
                {connected ? 'conectado' : 'desconectado'}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
