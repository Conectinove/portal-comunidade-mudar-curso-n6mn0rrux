// Busca rápida de alunos — Frente 2
// Campo de busca por nome/e-mail (coleção users, SEMPRE com filtro + limit —
// nunca listar users sem filtro). Resultado em lista; clique leva ao perfil
// público/histórico do aluno (rota existente /comunidade/aluno/:id).
import { useEffect, useRef, useState } from 'react'
import { Search, User, ExternalLink, Loader2, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import pb from '@/lib/pocketbase/client'

interface UserHit {
  id: string
  name: string
  email: string
  role?: string
}

const MIN_CHARS = 2
const LIMIT = 8

export default function AlunoQuickSearch() {
  const [term, setTerm] = useState('')
  const [results, setResults] = useState<UserHit[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const [searched, setSearched] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Fecha ao clicar fora
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function onChange(v: string) {
    setTerm(v)
    if (timerRef.current) clearTimeout(timerRef.current)
    const t = v.trim()
    if (t.length < MIN_CHARS) {
      setResults([])
      setSearched(false)
      setOpen(false)
      return
    }
    setLoading(true)
    timerRef.current = setTimeout(async () => {
      try {
        // Sempre com filtro (nome OU e-mail) e limit — nunca listagem aberta
        const safe = t.replace(/"/g, '')
        const list = await pb.collection('users').getList(1, LIMIT, {
          filter: `(name ~ "${safe}" || email ~ "${safe}")`,
          sort: '-created',
          requestKey: null,
        })
        setResults(
          (list.items as unknown as UserHit[]).map((u) => ({
            id: u.id,
            name: u.name || '(sem nome)',
            email: u.email || '',
            role: u.role,
          })),
        )
        setSearched(true)
        setOpen(true)
      } catch (err) {
        console.warn('[aluno-quick-search] falha na busca:', err)
        setResults([])
        setSearched(true)
        setOpen(true)
      } finally {
        setLoading(false)
      }
    }, 300)
  }

  const isAluno = (u: UserHit) => !u.role || u.role === 'aluno'

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <label htmlFor="aluno-quick-search" className="mb-1 block text-xs font-bold text-foreground">
        Busca rápida de aluno
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id="aluno-quick-search"
          type="search"
          autoComplete="off"
          placeholder="Nome ou e-mail do aluno…"
          value={term}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          className="pl-9 pr-8"
          aria-expanded={open}
          aria-controls="aluno-quick-search-results"
          role="combobox"
        />
        {term && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              setTerm('')
              setResults([])
              setSearched(false)
              setOpen(false)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        {loading && (
          <Loader2
            className="absolute right-8 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground"
            aria-hidden="true"
          />
        )}
      </div>

      {open && (
        <div
          id="aluno-quick-search-results"
          role="listbox"
          aria-label="Resultados da busca de alunos"
          className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border bg-popover shadow-lg"
        >
          {results.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              {searched ? 'Nenhum aluno encontrado.' : 'Digite ao menos 2 caracteres.'}
            </p>
          ) : (
            <ul className="max-h-72 overflow-y-auto">
              {results.map((u) => (
                <li key={u.id}>
                  <a
                    href={`/comunidade/aluno/${u.id}`}
                    role="option"
                    aria-label={`Abrir histórico de ${u.name}`}
                    className="flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-accent"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <User className="h-4 w-4 text-primary" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{u.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {u.email}
                      </span>
                    </span>
                    {!isAluno(u) && (
                      <Badge variant="outline" className="shrink-0 text-[10px]">
                        {u.role}
                      </Badge>
                    )}
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {results.length > 0 && (
            <div className="border-t bg-muted/40 px-3 py-1.5">
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => {
                  setOpen(false)
                  window.location.hash = '#historico-aluno'
                }}
              >
                Abrir histórico de pagamentos por aluno →
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
