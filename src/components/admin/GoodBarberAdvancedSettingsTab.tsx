import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SkeletonCardRows, EmptyState } from '@/components/design/PortalPrimitives'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'

const GB_BUILDER = '/backend/v1/goodbarber/builder'

/** Shape que o hook normaliza (config do Builder, sem a key crua). */
export interface GbBuilderConfig {
  configured: boolean
  webzine_id: string
  builder_base_url: string
  api_key_masked: string
}

/** Função (painel) retornada por GET /app, com as options atuais. */
export interface GbFunction {
  id: string
  options: Record<string, unknown>
}

type ApiError = { error?: string; message?: string }

function msg(err: unknown): string {
  if (typeof err === 'object' && err !== null) {
    const e = err as ApiError
    return e?.error || e?.message || 'Erro inesperado na Builder API do GoodBarber.'
  }
  return 'Erro inesperado na Builder API do GoodBarber.'
}

/* =========================================================
 * Configuração: campo da API key do módulo "My App" (Bearer)
 * ========================================================= */
export function GbBuilderKeyField({ onChange }: { onChange?: () => void }) {
  const [mask, setMask] = useState('')
  const [key, setKey] = useState('')
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testingPublic, setTestingPublic] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await pb.send<GbBuilderConfig>(`${GB_BUILDER}/settings`, { method: 'GET' })
      setMask(res.api_key_masked || '')
    } catch {
      setMask('')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async () => {
    if (!key.trim()) {
      toast.error('Cole a API key do módulo "My App" antes de salvar.')
      return
    }
    setSaving(true)
    try {
      await pb.send(`${GB_BUILDER}/settings`, {
        method: 'POST',
        body: { myapp_api_key: key.trim() },
      })
      toast.success('API key do Builder ("My App") salva com sucesso!')
      setKey('')
      await load()
      onChange?.()
    } catch (err: unknown) {
      toast.error(msg(err))
    } finally {
      setSaving(false)
    }
  }

  const test = async () => {
    setTesting(true)
    try {
      const res = await pb.send<{
        success: boolean
        skipped?: boolean
        message?: string
        error?: string
      }>(`${GB_BUILDER}/test`, { method: 'POST' })
      if (res.success) toast.success(res.message || 'Conexão com a Builder API estabelecida!')
      else toast.error(res.error || 'Não foi possível validar a API key do Builder.')
    } catch (err: unknown) {
      toast.error(msg(err))
    } finally {
      setTesting(false)
    }
  }

  const testPublic = async () => {
    setTestingPublic(true)
    try {
      const res = await pb.send<{ success: boolean; message?: string; error?: string }>(
        `/backend/v1/goodbarber/test`,
        { method: 'POST' },
      )
      if (res.success) toast.success(res.message || 'Conexão com a Public API estabelecida!')
      else toast.error(res.error || 'Falha na Public API (token do back office).')
    } catch (err: unknown) {
      toast.error(msg(err))
    } finally {
      setTestingPublic(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="gb-myapp-key">API key do Builder ("My App") — Bearer</Label>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              id="gb-myapp-key"
              type={show ? 'text' : 'password'}
              autoComplete="off"
              className="pl-9 pr-9"
              placeholder={
                mask
                  ? `Atual: ${mask} — cole uma nova para substituir`
                  : 'Cole a API key do módulo "My App"'
              }
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Ocultar API key' : 'Mostrar API key'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <Button onClick={save} disabled={saving} className="gap-1.5">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Salvar
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Gere a key no back office do GoodBarber: Menu Configurações &gt; API &gt; módulo{' '}
          <span className="font-bold">"My App"</span>. Ela é usada com autenticação{' '}
          <span className="font-mono">Authorization: Bearer</span> e fica guardada apenas no
          servidor — nunca é devolvida ao navegador.{' '}
          {mask ? `Atual: ${mask}` : 'Nenhuma key salva ainda.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={test} disabled={testing} className="gap-1.5">
          {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Testar Builder ("My App")
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={testPublic}
          disabled={testingPublic}
          className="gap-1.5"
        >
          {testingPublic ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
          Testar Public API (token)
        </Button>
      </div>
    </div>
  )
}

/* =========================================================
 * Aba "Configurações avançadas": gbsettings agrupadas
 * ========================================================= */

const GB_GROUPS: { key: string; label: string; keys: string[] }[] = [
  {
    key: 'aparencia',
    label: 'Aparência',
    keys: [
      'backgroundColor',
      'backgroundImageLandscape',
      'backgroundImagePortrait',
      'effectBackgroundImage',
      'imageHoverEffect',
      'textHoverEffect',
    ],
  },
  {
    key: 'layout',
    label: 'Layout',
    keys: [
      'gutter',
      'gutterDesktop',
      'gutterTablet',
      'margin',
      'marginsWidget',
      'separatorColor',
      'separatorType',
      'shape',
      'buttonStyle',
    ],
  },
  {
    key: 'navegacao',
    label: 'Navegação',
    keys: ['navBar', 'searchBar', 'floatingButton', 'buttons', 'categories'],
  },
  {
    key: 'sistema',
    label: 'Sistema',
    keys: [
      'cookies',
      'login',
      'notFound',
      'root',
      'standbyscreen',
      'walkthrough',
      'restrictedContent',
      'designComponents',
      'immersiveFeedbacks',
      'icons',
      'pwaAppearanceEffectEnabled',
      'comments',
    ],
  },
]

const scalarOf = (v: unknown): v is string | number | boolean =>
  typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'

export function GbAdvancedSettingsTab({ onKeyChanged }: { onKeyChanged?: () => void }) {
  const [config, setConfig] = useState<GbBuilderConfig | null>(null)
  const [funcs, setFuncs] = useState<GbFunction[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [edits, setEdits] = useState<Record<string, string>>({}) // scalar
  const [jsonEdits, setJsonEdits] = useState<Record<string, string>>({}) // textarea JSON
  const [savingKeys, setSavingKeys] = useState<string[]>([])
  const [filter, setFilter] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const cfg = await pb.send<GbBuilderConfig & ApiError>(`${GB_BUILDER}/settings`, {
        method: 'GET',
      })
      setConfig(cfg)
      if (!cfg.configured) {
        setFuncs([])
        setLoading(false)
        return
      }
      const res = await pb.send<{ functions: GbFunction[] }>(`${GB_BUILDER}/app`, {
        method: 'GET',
      })
      setFuncs(res.functions || [])
      setEdits({})
      setJsonEdits({})
    } catch (err: unknown) {
      setLoadError(msg(err))
      setFuncs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const flat: { key: string; value: unknown }[] = useMemo(() => {
    const out: { key: string; value: unknown }[] = []
    for (const f of funcs) {
      const opts = (f.options && typeof f.options === 'object' ? f.options : {}) as Record<
        string,
        unknown
      >
      for (const [k, v] of Object.entries(opts)) {
        if (!GB_GROUPS.some((g) => g.keys.includes(k))) continue
        out.push({ key: k, value: v })
      }
    }
    return out
  }, [funcs])

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase()
    if (!q) return flat
    return flat.filter((e) => e.key.toLowerCase().includes(q))
  }, [flat, filter])

  const scalarValue = (k: string, v: unknown) => {
    if (edits[k] !== undefined) return edits[k]
    if (typeof v === 'boolean') return v ? 'true' : 'false'
    return String(v)
  }

  const handleSave = async (entry: { key: string; value: unknown }) => {
    const { key, value } = entry
    setSavingKeys((s) => [...s, key])
    try {
      const fn = funcs.find((f) => f.options && key in (f.options as Record<string, unknown>))
      if (!fn) {
        toast.error('Não foi possível identificar o painel da Builder API desta chave.')
        return
      }
      const nextOptions = { ...(fn.options as Record<string, unknown>) }
      let newScalar: unknown = scalarValue(key, value)
      if (typeof value === 'boolean') newScalar = newScalar === 'true'
      else if (typeof value === 'number') newScalar = Number(newScalar)
      else if (typeof value === 'string') newScalar = String(newScalar)

      if (scalarOf(value)) {
        nextOptions[key] = newScalar
      } else {
        const raw = (jsonEdits[key] ?? '').trim()
        if (!raw) {
          toast.error('Informe o JSON desta configuração.')
          return
        }
        try {
          nextOptions[key] = JSON.parse(raw)
        } catch {
          toast.error(`JSON inválido para "${key}". Corrija antes de salvar.`)
          return
        }
      }
      await pb.send(`${GB_BUILDER}/app/functions/${encodeURIComponent(fn.id)}`, {
        method: 'POST',
        body: { options: nextOptions },
      })
      toast.success(`"${key}" salvo no GoodBarber com sucesso!`)
      await load()
      onKeyChanged?.()
    } catch (err: unknown) {
      toast.error(msg(err))
    } finally {
      setSavingKeys((s) => s.filter((k) => k !== key))
    }
  }

  if (loading) return <SkeletonCardRows rows={5} />

  // Sem key configurada: orientação clara
  if (config && !config.configured) {
    return (
      <EmptyState
        icon={<KeyRound className="h-10 w-10 text-violet-500" />}
        title='API key do Builder ("My App") ainda não configurada'
        description={
          'Para ler e editar as configurações avançadas do app (gbsettings), gere uma API key ' +
          'no back office do GoodBarber: Menu Configurações > API > módulo "My App". Depois, ' +
          'salve a key na aba Configuração ao lado.'
        }
        action={<GbBuilderKeyField />}
      />
    )
  }

  if (loadError) {
    return (
      <EmptyState
        icon={<AlertTriangle className="h-10 w-10 text-amber-500" />}
        title="Não foi possível carregar as configurações avançadas"
        description={loadError}
        action={
          <Button variant="outline" onClick={load} className="gap-1.5">
            <RefreshCw className="h-4 w-4" /> Tentar novamente
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="relative flex-1 w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="gb-adv-filter"
            aria-label="Filtrar chaves de configuração"
            className="pl-9"
            placeholder="Filtrar por chave (ex.: backgroundColor)"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" /> Recarregar do GoodBarber
        </Button>
      </div>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="pt-5 text-sm text-muted-foreground">
            {filter
              ? 'Nenhuma chave corresponde ao filtro.'
              : 'A Builder API não retornou nenhuma das chaves esperadas (backgroundColor, gutter, navBar…). Atualize a aba ou confira a key do módulo "My App".'}
          </CardContent>
        </Card>
      ) : (
        GB_GROUPS.filter((g) => visible.some((e) => g.keys.includes(e.key))).map((group) => (
          <Card key={group.key}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                {group.label}
                <Badge variant="secondary" className="text-xs font-normal">
                  {group.keys.filter((k) => visible.some((e) => e.key === k)).length} chaves
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {visible
                .filter((e) => group.keys.includes(e.key))
                .map((entry) => {
                  const isScalar = scalarOf(entry.value)
                  const isEditingScalar = edits[entry.key] !== undefined
                  const isEditingJson = jsonEdits[entry.key] !== undefined
                  const dirty = isEditingScalar || isEditingJson
                  const savingKey = savingKeys.includes(entry.key)
                  return (
                    <div
                      key={entry.key}
                      className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 py-1.5 border-b last:border-b-0"
                    >
                      <div className="md:w-56 shrink-0">
                        <Label htmlFor={`gb-adv-${entry.key}`} className="font-mono text-xs">
                          {entry.key}
                        </Label>
                      </div>
                      {isScalar ? (
                        <Input
                          id={`gb-adv-${entry.key}`}
                          className="flex-1 h-8 font-mono text-xs"
                          value={scalarValue(entry.key, entry.value)}
                          onChange={(e) =>
                            setEdits((prev) => ({ ...prev, [entry.key]: e.target.value }))
                          }
                        />
                      ) : (
                        <Textarea
                          id={`gb-adv-${entry.key}`}
                          rows={2}
                          className="flex-1 font-mono text-xs"
                          value={
                            jsonEdits[entry.key] !== undefined
                              ? jsonEdits[entry.key]
                              : JSON.stringify(entry.value, null, 2)
                          }
                          onChange={(e) =>
                            setJsonEdits((prev) => ({ ...prev, [entry.key]: e.target.value }))
                          }
                          onFocus={(e) => {
                            // Preenche o textarea com o JSON atual ao focar, se vazio
                            if (jsonEdits[entry.key] === undefined) {
                              setJsonEdits((prev) => ({
                                ...prev,
                                [entry.key]: JSON.stringify(entry.value, null, 2),
                              }))
                            }
                            e.target.scrollTop = 0
                          }}
                        />
                      )}
                      <div className="flex items-center gap-1.5 md:justify-end">
                        {isScalar && (
                          <Badge variant="secondary" className="text-[10px] font-normal shrink-0">
                            {Array.isArray(entry.value) ? 'array' : typeof entry.value}
                          </Badge>
                        )}
                        {dirty && <Badge className="text-[10px] shrink-0">editado</Badge>}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSave(entry)}
                          disabled={savingKey}
                          className="gap-1.5 shrink-0"
                        >
                          {savingKey ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          Salvar
                        </Button>
                      </div>
                    </div>
                  )
                })}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  )
}
