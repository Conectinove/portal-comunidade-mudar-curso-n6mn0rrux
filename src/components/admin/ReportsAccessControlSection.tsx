import React, { useMemo } from 'react'
import { Lock, ShieldCheck } from 'lucide-react'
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
    description: 'Desempenho de campanhas e dados de Google Ads.',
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

interface Props {
  user: UserRecord | null
  courses: CourseRecord[]
}

/**
 * Painel que torna VISÍVEL a matriz de acesso dos relatórios da gestão por
 * perfil. Quem não tem permissão vê bloqueio; Admin Master vê tudo.
 */
export function ReportsAccessControlSection({ user }: Props) {
  const perms = getUserPermissions(user)
  const role = perms.role

  const reports = useMemo(() => Object.values(REPORT_ACCESS_MATRIX), [])

  if (!user) return null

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
          Matriz de permissão dos relatórios da gestão, usando os papéis canônicos do projeto. Quem
          não tem permissão vê bloqueio; Admin Master tem acesso total.
        </p>
      </div>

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
                {(Object.keys(REPORT_ACCESS_MATRIX[r.key]) as Array<keyof ReportAccessDef>)
                  .filter((k) => k === 'fullAccess' || k === 'readOnly')
                  .flatMap((k) =>
                    REPORT_ACCESS_MATRIX[r.key][k].map((papel) => (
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

      <p className="text-[11px] text-muted-foreground">
        Seu papel atual: <strong className="text-foreground">{role}</strong>
        {perms.isAdminMaster && ' — Admin Master tem acesso irrestrito a todos os relatórios.'}
      </p>
    </section>
  )
}

export default ReportsAccessControlSection
