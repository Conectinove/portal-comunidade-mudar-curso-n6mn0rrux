import React, { useState } from 'react'
import {
  Search,
  Filter,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Edit2,
  Trash2,
  Eye,
  FileText,
} from 'lucide-react'
import { Surface, MemberAvatar } from '@/components/community/CommunityUI'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { Link } from 'react-router-dom'
import type { EnrollmentRecord } from '@/types/community'

interface ListaMatriculasProps {
  enrollments: EnrollmentRecord[]
  statusFilter: 'todas' | 'ativas' | 'pendentes' | 'canceladas' | 'busca'
  onStatusFilterChange: (status: 'todas' | 'ativas' | 'pendentes' | 'canceladas' | 'busca') => void
  onToggleStatus: (enrollment: EnrollmentRecord) => void
  onDeleteEnrollment: (enrollmentId: string) => void
  onNovaMatriculaClick: () => void
}

export function ListaMatriculas({
  enrollments,
  statusFilter,
  onStatusFilterChange,
  onToggleStatus,
  onDeleteEnrollment,
  onNovaMatriculaClick,
}: ListaMatriculasProps) {
  const [search, setSearch] = useState('')

  // Filtragem
  const filteredEnrollments = enrollments.filter((enr) => {
    // Filtro por status
    if (statusFilter === 'ativas' && enr.payment_status !== 'paga') return false
    if (statusFilter === 'pendentes' && enr.payment_status !== 'pendente') return false
    if (statusFilter === 'canceladas' && enr.payment_status !== 'cancelada') return false

    // Busca por texto (nome, email, cpf, código)
    if (search.trim()) {
      const q = search.toLowerCase()
      const name = (enr.student_name || enr.expand?.student?.name || '').toLowerCase()
      const email = (enr.student_email || enr.expand?.student?.email || '').toLowerCase()
      const cpf = (enr.student_cpf || '').toLowerCase()
      const code = (enr.access_code || '').toLowerCase()
      return name.includes(q) || email.includes(q) || cpf.includes(q) || code.includes(q)
    }

    return true
  })

  const countAtivas = enrollments.filter((e) => e.payment_status === 'paga').length
  const countPendentes = enrollments.filter((e) => e.payment_status === 'pendente').length
  const countCanceladas = enrollments.filter((e) => e.payment_status === 'cancelada').length

  return (
    <div className="space-y-6">
      {/* Barra de Filtros e Busca */}
      <Surface className="p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Abas Todas, Ativas, Pendentes, Canceladas */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <Button
            type="button"
            size="sm"
            variant={statusFilter === 'todas' ? 'default' : 'ghost'}
            onClick={() => onStatusFilterChange('todas')}
            className={cn(
              'rounded-xl text-xs font-bold shrink-0',
              statusFilter === 'todas' && 'gradient-button',
            )}
          >
            Todas ({enrollments.length})
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === 'ativas' ? 'default' : 'ghost'}
            onClick={() => onStatusFilterChange('ativas')}
            className={cn(
              'rounded-xl text-xs font-bold shrink-0',
              statusFilter === 'ativas' && 'bg-emerald-600 hover:bg-emerald-700 text-white',
            )}
          >
            Ativas ({countAtivas})
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === 'pendentes' ? 'default' : 'ghost'}
            onClick={() => onStatusFilterChange('pendentes')}
            className={cn(
              'rounded-xl text-xs font-bold shrink-0',
              statusFilter === 'pendentes' && 'bg-amber-500 hover:bg-amber-600 text-white',
            )}
          >
            Pendentes ({countPendentes})
          </Button>

          <Button
            type="button"
            size="sm"
            variant={statusFilter === 'canceladas' ? 'default' : 'ghost'}
            onClick={() => onStatusFilterChange('canceladas')}
            className={cn(
              'rounded-xl text-xs font-bold shrink-0',
              statusFilter === 'canceladas' && 'bg-rose-500 hover:bg-rose-600 text-white',
            )}
          >
            Canceladas ({countCanceladas})
          </Button>
        </div>

        {/* Input de Busca */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por aluno, CPF, cód..."
              className="rounded-2xl pl-9 text-xs h-9"
            />
          </div>

          <Button
            type="button"
            onClick={onNovaMatriculaClick}
            className="gradient-button rounded-xl text-xs font-black shrink-0 h-9"
          >
            + Nova Matrícula
          </Button>
        </div>
      </Surface>

      {/* Tabela de Matrículas */}
      <Surface className="overflow-hidden p-0 border border-violet-100 dark:border-violet-900/40">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-violet-50/70 dark:bg-violet-950/30 text-muted-foreground font-black uppercase text-[10px] tracking-wider border-b">
              <tr>
                <th className="py-3.5 px-4">Aluno</th>
                <th className="py-3.5 px-4">Curso / Turma</th>
                <th className="py-3.5 px-4">Horário</th>
                <th className="py-3.5 px-4">Valor</th>
                <th className="py-3.5 px-4">Pagamento</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-muted-foreground font-medium">
                    Nenhuma matrícula encontrada para os filtros aplicados.
                  </td>
                </tr>
              ) : (
                filteredEnrollments.map((enr) => {
                  const studentUser = enr.expand?.student
                  const isPaid = enr.payment_status === 'paga'
                  const isPending = enr.payment_status === 'pendente'
                  const isCanceled = enr.payment_status === 'cancelada'

                  return (
                    <tr
                      key={enr.id}
                      className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20 transition-colors"
                    >
                      {/* Aluno */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <MemberAvatar user={studentUser} size="sm" />
                          <div>
                            <strong className="block font-bold text-foreground">
                              {enr.student_name || studentUser?.name || 'Aluno Sem Nome'}
                            </strong>
                            <span className="text-[11px] text-muted-foreground block">
                              {enr.student_email || studentUser?.email || '-'}
                            </span>
                            {enr.student_cpf && (
                              <span className="text-[10px] font-mono text-muted-foreground block">
                                CPF: {enr.student_cpf}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Curso / Turma */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-foreground block">
                          {enr.expand?.course?.title ||
                            (enr.product_slug === 'matricula-presencial'
                              ? 'Descubra Seu Propósito'
                              : 'SERPRÓ')}
                        </span>
                        <span className="text-[11px] text-muted-foreground block">
                          {enr.expand?.class?.name || 'Polo Central Presencial'}
                        </span>
                        <span className="text-[10px] font-mono text-violet-600 dark:text-violet-400 font-bold">
                          Cód: {enr.access_code}
                        </span>
                      </td>

                      {/* Horário */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-foreground block">
                          {enr.attendance_day || 'Qua'}
                        </span>
                        <span className="text-[11px] text-muted-foreground block">
                          {enr.attendance_time || '19:00 às 21:00'}
                        </span>
                      </td>

                      {/* Valor */}
                      <td className="py-3.5 px-4">
                        <strong className="font-black text-foreground">
                          R$ {enr.amount ? enr.amount.toFixed(2).replace('.', ',') : '197,00'}
                        </strong>
                      </td>

                      {/* Pagamento */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-xs uppercase text-foreground/80 block">
                          {enr.billing_type || 'PIX'}
                        </span>
                        {enr.coupon_code && (
                          <span className="text-[10px] text-emerald-600 font-bold block">
                            Cupom: {enr.coupon_code}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <Badge
                          onClick={() => onToggleStatus(enr)}
                          className={cn(
                            'cursor-pointer text-[10px] font-black py-0.5 px-2.5 transition-all',
                            isPaid
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : isPending
                                ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                : 'bg-rose-500 hover:bg-rose-600 text-white',
                          )}
                        >
                          {isPaid ? 'ATIVA ✓' : isPending ? 'PENDENTE ⏳' : 'CANCELADA ✕'}
                        </Badge>
                      </td>

                      {/* Ações */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            to={`/aluno/${enr.access_code}`}
                            target="_blank"
                            title="Ver tela pública do aluno"
                            className="p-1.5 text-muted-foreground hover:text-violet-600 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/40"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => onDeleteEnrollment(enr.id)}
                            title="Remover matrícula"
                            className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Surface>
    </div>
  )
}
