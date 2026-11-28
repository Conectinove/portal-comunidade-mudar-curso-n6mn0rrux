import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Lock, ShieldCheck, Users } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { getUserPermissions, type UserRecord } from '@/lib/roles'
import type { CourseRecord } from '@/types/community'

type ReportKey =
  | 'financeiro'
  | 'conversao'
  | 'submissoes'
  | 'engajamento'
  | 'desempenho-alunos'
  | 'evasao'
  | 'campanhas'

interface ReportAccessDef {
  key: ReportKey
  label: string
  description: string
  /** Papéis canônicos com acesso total */
  fullAccess: Array<'admin_master' | 'vendedor' | 'professor' | 'estudante_premium'>
  /** Papéis com acesso de leitura (sem exportar) */
  readOnly: Array<'admin_master' | 'vendedor' | 'professor' | 'estudante_premium'>
}

/**
 * Matriz de acesso por perfil usando os PAPÉIS CANÔNICOS do projeto
 * (visitante / estudante / estudante_premium / professor / vendedor / admin_master).
 * 'admin' NÃO é papel válido — normalizeUserRole cuida do legado.
 */
export const REPORT_ACCESS_MATRIX: Record<ReportKey, ReportAccessDef> = {
  financeiro: {
    key: 'financeiro',
    label: 'Relatório Financeiro',
    description: 'Receita confirmada por período e curso (course_payments).',
    fullAccess: ['admin_master'],
    readOnly: ['vendedor'],
  },
  conversao: {
    key: 'conversao',
    label: 'Relatório de Conversão (Funil)',
    description: 'Leads e conversões reais da coleção crm_leads.',
    fullAccess: ['admin_master', 'vendedor'],
    readOnly: [],
  },
  submissoes: {
    key: 'submissoes',
    label: 'Relatório de Submissões',
    description: 'Submissões de aulas (lesson_submissions).',
    fullAccess: ['admin_master', 'professor'],
    readOnly: [],
  },
  engajamento: {
    key: 'engajamento',
    label: 'Métricas de Engajamento',
    description: 'Engajamento consolidado da comunidade e da Central.',
    fullAccess: ['admin_master'],
    readOnly: ['professor'],
  },
  'desempenho-alunos': {
    key: 'desempenho-alunos',
    label: 'Desempenho dos Alunos',
    description: 'Relatório pedagógico por aluno e turma.',
    fullAccess: ['admin_master', 'professor'],
    readOnly: [],
  },
  evasao: {
    key: 'evasao',
    label: 'Relatório de Evasão',
    description: 'Alunos em risco de evasão (acionamentos da Donna).',
    fullAccess: ['admin_master'],
    readOnly: ['professor', 'vendedor'],
  },
  campanhas: {
    key: 'campanhas',
    label: 'Campanhas & Ads',
    description: 'Desempenho de campanhas e dados de Google/Meta Ads.',
    fullAccess: ['admin_master'],
    readOnly: ['vendedor'],
  },
}

export type ReportAccessLevel = 'full' | 'readonly' | 'denied'

export function getReportAccessLevel(
  user: UserRecord | null | undefined,
  reportKey: ReportKey,
): ReportAccessLevel {
  if (!user) return 'denied'
  const role = getUserPermissions(user).role
  const def = REPORT_ACCESS_MATRIX[reportKey]
  if (!def) return 'denied'
  if (def.fullAccess.includes(role as any)) return 'full'
  if (def.readOnly.includes(role as any)) return 'readonly'
  return 'denied'
}

/** Papéis canônicos do projeto — NUNCA 'admin' genérico. */
const CANONICAL_ROLES: Array<{
  key: 'admin_master' | 'vendedor' | 'professor' | 'estudante_premium' | 'estudante' | 'visitante'
  label: string
  desc: string
  accent: string
}> = [
  {
    key: 'admin_master',
    label: 'Admin Master',
    desc: 'Acesso irrestrito a todos os relatórios e configurações.',
    accent: 'violet',
  },
  {
    key: 'vendedor',
    label: 'Vendedor',
    desc: 'Funil, CRM e leitura financeira para o time comercial.',
    accent: 'amber',
  },
  {
    key: 'professor',
    label: 'Professor',
    desc: 'Relatórios pedagógicos: submissões, desempenho e engajamento.',
    accent: 'emerald',
  },
  {
    key: 'estudante_premium',
    label: 'Estudante Premium',
    desc: 'Acesso ampliado a conteúdo da comunidade (sem relatórios internos).',
    accent: 'sky',
  },
  {
    key: 'estudante',
    label: 'Estudante',
    desc: 'Acesso ao portal do aluno; sem relatórios da gestão.',
    accent: 'blue',
  },
  {
    key: 'visitante',
    label: 'Visitante',
    desc: 'Sem acesso a nenhum relatório da gestão.',
    accent: 'slate',
  },
]

const ACCENT_CLASSES: Record<string, { border: string; chip: string; text: string }> = {
  violet: {
    border: 'border-violet-200 dark:border-violet-900/50 bg-violet-50/40 dark:bg-violet-950/15',
    chip: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    text: 'text-violet-700 dark:text-violet-300',
  },
  amber: {
    border: 'border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15',
    chip: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    text: 'text-amber-700 dark:text-amber-300',
  },
  emerald: {
    border: 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/15',
    chip: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    text: 'text-emerald-700 dark:text-emerald-300',
  },
  sky: {
    border: 'border-sky-200 dark:border-sky-900/50 bg-sky-50/40 dark:bg-sky-950/15',
    chip: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    text: 'text-sky-700 dark:text-sky-300',
  },
  blue: {
    border: 'border-blue-200 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/15',
    chip: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    text: 'text-blue-700 dark:text-blue-300',
  },
  slate: {
    border: 'border-slate-200 dark:border-slate-900/50 bg-slate-50/40 dark:bg-slate-950/15',
    chip: 'bg-slate-100 text-slate-700 dark:bg-slate-900/40 dark:text-slate-300',
    text: 'text-slate-700 dark:text-slate-300',
  },
}

interface Props {
  user: UserRecord | null
  courses: CourseRecord[]
}

/**
 * Painel que torna VISÍVEL a matriz de acesso dos relatórios da gestão por
 * perfil, com resumo por papel canônico (contagem real de usuários e
 * permissões recentes). Quem não tem permissão vê bloqueio; Admin Master vê
 * tudo.
 */
export function ReportsAccessControlSection({ user }: Props) {
  const perms = getUserPermissions(user)
  const role = perms.role

  const reports = useMemo(() => Object.values(REPORT_ACCESS_MATRIX), [])

  const [loadingUsers, setLoadingUsers] = useState(false)
  const [userCounts, setUserCounts] = useState<Record<string, number>>({})
  const [recentRoles, setRecentRoles] = useState<string[]>([])
  const [usersError, setUsersError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Contagem REAL de usuários por papel canônico (coleção users)
  useEffect(() => {
    if (!user || !perms.isAdminMaster) return
    let cancelled = false
    ;(async () => {
      setLoadingUsers(true)
      setUsersError(null)
      const counts: Record<string, number> = {}
      const lastCreated: Record<string, string> = {}
      try {
        for (const r of CANONICAL_ROLES) {
          try {
            const res = await pb.collection('users').getList(1, 1, {
              filter: `role='${r.key}'`,
              requestKey: null,
            })
            counts[r.key] = res.totalItems
            if (res.totalItems > 0) {
              const latest = await pb.collection('users').getList(1, 1, {
                filter: `role='${r.key}'`,
                sort: '-created',
                requestKey: null,
              })
              lastCreated[r.key] = String((latest.items[0] as any)?.created || '')
            }
          } catch {
            counts[r.key] = 0
          }
        }
        if (!cancelled) {
          setUserCounts(counts)
          setRecentRoles(
            Object.entries(lastCreated)
              .sort((a, b) => (a[1] < b[1] ? 1 : -1))
              .slice(0, 3)
              .map(([k]) => k),
          )
        }
      } catch (e: any) {
        if (!cancelled) setUsersError(e?.message || 'Erro ao carregar contagem de usuários')
      } finally {
        if (!cancelled) setLoadingUsers(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [user, perms.isAdminMaster])

  if (!user) return null

  const totalUsers = Object.values(userCounts).reduce((a, b) => a + b, 0)

  return (
    <section
      className="rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card p-5 sm:p-6 space-y-5"
      aria-label="Acesso por perfil aos relatórios"
    >
      <div className="border-b border-border/60 pb-4 space-y-1">
        <h3 className="text-base font-black text-foreground flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-violet-600" /> Relatórios — Acesso por Perfil
        </h3>
        <p className="text-xs text-muted-foreground">
          Matriz de permissão dos relatórios da gestão, usando os papéis canônicos do projeto
          (visitante · estudante · estudante_premium · professor · vendedor · admin_master). Quem
          não tem permissão vê bloqueio; Admin Master tem acesso total.
        </p>
      </div>

      {/* RESUMO POR PAPEL CANÔNICO — contagem real de usuários da coleção users */}
      <div className="space-y-2">
        <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> Resumo por papel
        </h4>
        {usersError ? (
          <EmptyState
            icon={<Lock className="h-8 w-8 text-rose-500" />}
            title="Não foi possível carregar a contagem de usuários"
            description={usersError}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {CANONICAL_ROLES.map((r) => {
              const acc = ACCENT_CLASSES[r.accent]
              const count = userCounts[r.key]
              const isRecent = recentRoles.includes(r.key)
              return (
                <div key={r.key} className={`rounded-2xl border p-4 space-y-2 ${acc.border}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-sm font-black text-foreground block">{r.label}</span>
                      <span className="text-[11px] text-muted-foreground leading-snug block">
                        {r.desc}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-black ${acc.chip}`}
                    >
                      {loadingUsers ? '…' : typeof count === 'number' ? count : '—'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold text-muted-foreground">
                      {r.key === 'admin_master' && isRecent ? 'última permissão recente' : r.key}
                    </span>
                    {isRecent && r.key !== 'admin_master' && (
                      <span className="text-[10px] font-black uppercase text-emerald-600 dark:text-emerald-400">
                        · permissão recente
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* MATRIZ POR RELATÓRIO */}
      <div className="space-y-2">
        <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
          Matriz por relatório
        </h4>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {reports.map((r) => {
            const level = getReportAccessLevel(user, r.key)
            const denied = level === 'denied'
            return (
              <div
                key={r.key}
                className={`rounded-2xl border p-4 space-y-2 transition-colors ${
                  denied
                    ? 'border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20'
                    : 'border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/15'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-sm font-black text-foreground block">{r.label}</span>
                    <span className="text-[11px] text-muted-foreground">{r.description}</span>
                  </div>
                  {denied ? (
                    <span className="flex items-center gap-1 text-[10px] font-black uppercase text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-900/40 rounded-full px-2 py-0.5">
                      <Lock className="h-3 w-3" /> Bloqueado
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-[10px] font-black uppercase text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-900/40 rounded-full px-2 py-0.5">
                      <ShieldCheck className="h-3 w-3" /> {level === 'full' ? 'Total' : 'Leitura'}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(['fullAccess', 'readOnly'] as const).flatMap((k) =>
                    r[k].map((papel) => (
                      <span
                        key={`${r.key}-${k}-${papel}`}
                        className={`text-[10px] font-bold rounded-full px-2 py-0.5 border ${
                          k === 'fullAccess'
                            ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 dark:bg-emerald-950/30'
                            : 'border-blue-300 text-blue-700 bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:bg-blue-950/30'
                        }`}
                      >
                        {papel}
                      </span>
                    )),
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground">
        Seu papel atual: <strong className="text-foreground">{role}</strong>
        {perms.isAdminMaster &&
          ` — ${totalUsers > 0 ? `${totalUsers} usuários contabilizados nos papéis canônicos. ` : ''}Admin Master tem acesso irrestrito a todos os relatórios.`}
      </p>
    </section>
  )
}

export default ReportsAccessControlSection
