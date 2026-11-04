import { pb } from '@/lib/pocketbase/client'

export interface SalesReportFilter {
  period: '7d' | '30d' | '90d' | 'custom'
  startDate?: string
  endDate?: string
}

export interface SaleItem {
  id: string
  date: string
  courseTitle: string
  amount: number
  method: 'pix' | 'cartao' | 'boleto' | 'carne' | 'outro'
  status: string
  studentName?: string
  studentEmail?: string
  origin: 'course_payments' | 'enrollments' | 'crm_sales'
}

export interface SalesReportSummary {
  totalRevenue: number
  totalSales: number
  averageTicket: number
  salesByCourse: Array<{ courseTitle: string; count: number; revenue: number }>
  salesByMethod: Array<{ method: string; count: number; revenue: number; percentage: number }>
  salesByDay: Array<{ date: string; count: number; revenue: number }>
  recentSales: SaleItem[]
}

export async function fetchSalesReport(filter: SalesReportFilter): Promise<SalesReportSummary> {
  const now = new Date()
  let start = new Date()

  if (filter.period === '7d') {
    start.setDate(now.getDate() - 7)
  } else if (filter.period === '30d') {
    start.setDate(now.getDate() - 30)
  } else if (filter.period === '90d') {
    start.setDate(now.getDate() - 90)
  } else if (filter.period === 'custom' && filter.startDate) {
    start = new Date(filter.startDate)
  } else {
    start.setDate(now.getDate() - 30)
  }
  start.setHours(0, 0, 0, 0)

  let end = new Date()
  if (filter.period === 'custom' && filter.endDate) {
    end = new Date(filter.endDate)
    end.setHours(23, 59, 59, 999)
  }

  const startIso = start.toISOString().replace('T', ' ')
  const endIso = end.toISOString().replace('T', ' ')

  const sales: SaleItem[] = []

  // 1. Tenta course_payments (pagamentos Asaas / checkout real de cursos)
  try {
    const cpRecords = await pb.collection('course_payments').getList(1, 200, {
      filter: `status = 'confirmed' && created >= '${startIso}' && created <= '${endIso}'`,
      sort: '-created',
      expand: 'course,user',
      requestKey: null,
    })

    for (const item of cpRecords.items) {
      const expCourse = (item.expand?.course as { title?: string }) || {}
      const expUser = (item.expand?.user as { name?: string; email?: string }) || {}
      sales.push({
        id: item.id,
        date: item.created,
        courseTitle: expCourse.title || 'Curso da Plataforma',
        amount: Number(item.amount) || 0,
        method: (item.method as SaleItem['method']) || 'pix',
        status: item.status || 'confirmed',
        studentName: expUser.name || '',
        studentEmail: expUser.email || '',
        origin: 'course_payments',
      })
    }
  } catch {
    // ignora se coleção vazia ou indisponível
  }

  // 2. Se poucas ou nenhuma venda em course_payments, busca em enrollments
  try {
    const enrollRecords = await pb.collection('enrollments').getList(1, 200, {
      filter: `payment_status = 'paga' && created >= '${startIso}' && created <= '${endIso}'`,
      sort: '-created',
      expand: 'course,student',
      requestKey: null,
    })

    for (const item of enrollRecords.items) {
      // Evita duplicar se já veio de course_payments com mesmo valor e aluno
      const expCourse = (item.expand?.course as { title?: string }) || {}
      const expStudent = (item.expand?.student as { name?: string; email?: string }) || {}
      const studentEmail = item.student_email || expStudent.email || ''
      const amt = Number(item.amount) || 0

      const alreadyAdded = sales.some(
        (s) => s.studentEmail && s.studentEmail === studentEmail && Math.abs(s.amount - amt) < 1,
      )

      if (!alreadyAdded) {
        let normalizedMethod: SaleItem['method'] = 'pix'
        const bType = String(item.billing_type || '').toUpperCase()
        if (bType.includes('CREDIT') || bType.includes('CARD') || bType.includes('CARTAO')) {
          normalizedMethod = 'cartao'
        } else if (bType.includes('BOLETO')) {
          normalizedMethod = 'boleto'
        } else if (bType.includes('CARNE')) {
          normalizedMethod = 'carne'
        }

        sales.push({
          id: item.id,
          date: item.paid_at || item.created,
          courseTitle: expCourse.title || item.product_slug || 'Matrícula de Curso',
          amount: amt,
          method: normalizedMethod,
          status: item.payment_status || 'paga',
          studentName: item.student_name || expStudent.name || '',
          studentEmail,
          origin: 'enrollments',
        })
      }
    }
  } catch {
    // ignora
  }

  // 3. Tenta crm_sales se ainda assim não tiver registros suficientes
  if (sales.length === 0) {
    try {
      const crmSalesRecords = await pb.collection('crm_sales').getList(1, 100, {
        filter: `status = 'pago' && created >= '${startIso}'`,
        sort: '-created',
        requestKey: null,
      })

      for (const item of crmSalesRecords.items) {
        let method: SaleItem['method'] = 'pix'
        const f = String(item.forma_pagamento || '').toUpperCase()
        if (f.includes('CARTAO')) method = 'cartao'
        else if (f.includes('BOLETO')) method = 'boleto'
        else if (f.includes('CARNE')) method = 'carne'

        sales.push({
          id: item.id,
          date: item.created,
          courseTitle: item.curso_nome || 'Curso Especial',
          amount: Number(item.valor) || 0,
          method,
          status: item.status || 'pago',
          studentName: item.aluno_nome || '',
          studentEmail: item.aluno_email || '',
          origin: 'crm_sales',
        })
      }
    } catch {
      // ignora
    }
  }

  // Agregações
  const totalSales = sales.length
  const totalRevenue = sales.reduce((acc, curr) => acc + curr.amount, 0)
  const averageTicket = totalSales > 0 ? totalRevenue / totalSales : 0

  const courseMap = new Map<string, { count: number; revenue: number }>()
  const methodMap = new Map<string, { count: number; revenue: number }>()
  const dayMap = new Map<string, { count: number; revenue: number }>()

  for (const s of sales) {
    // Por curso
    const cName = s.courseTitle || 'Geral'
    const curC = courseMap.get(cName) || { count: 0, revenue: 0 }
    curC.count += 1
    curC.revenue += s.amount
    courseMap.set(cName, curC)

    // Por método
    const mName = s.method
    const curM = methodMap.get(mName) || { count: 0, revenue: 0 }
    curM.count += 1
    curM.revenue += s.amount
    methodMap.set(mName, curM)

    // Por dia
    const dayStr = s.date.split('T')[0] || s.date.split(' ')[0]
    const curD = dayMap.get(dayStr) || { count: 0, revenue: 0 }
    curD.count += 1
    curD.revenue += s.amount
    dayMap.set(dayStr, curD)
  }

  const salesByCourse = Array.from(courseMap.entries())
    .map(([courseTitle, data]) => ({ courseTitle, count: data.count, revenue: data.revenue }))
    .sort((a, b) => b.revenue - a.revenue)

  const salesByMethod = Array.from(methodMap.entries())
    .map(([method, data]) => ({
      method,
      count: data.count,
      revenue: data.revenue,
      percentage: totalRevenue > 0 ? Math.round((data.revenue / totalRevenue) * 100) : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue)

  const salesByDay = Array.from(dayMap.entries())
    .map(([date, data]) => ({ date, count: data.count, revenue: data.revenue }))
    .sort((a, b) => a.date.localeCompare(b.date))

  return {
    totalRevenue,
    totalSales,
    averageTicket,
    salesByCourse,
    salesByMethod,
    salesByDay,
    recentSales: sales.slice(0, 15),
  }
}

export function exportSalesReportToCsv(summary: SalesReportSummary, periodLabel: string) {
  const rows: string[] = []
  rows.push(`"Relatório de Vendas e Matrículas - Comunidade MudarCurso"`)
  rows.push(`"Período: ${periodLabel}"`)
  rows.push(`"Gerado em: ${new Date().toLocaleString('pt-BR')}"`)
  rows.push('')

  rows.push(`"Métrica";"Valor"`)
  rows.push(`"Receita Total";"R$ ${summary.totalRevenue.toFixed(2).replace('.', ',')}"`)
  rows.push(`"Total de Vendas / Matrículas";"${summary.totalSales}"`)
  rows.push(`"Ticket Médio";"R$ ${summary.averageTicket.toFixed(2).replace('.', ',')}"`)
  rows.push('')

  rows.push('"--- VENDAS POR CURSO ---"')
  rows.push(`"Curso";"Vendas";"Receita (R$)"`)
  for (const c of summary.salesByCourse) {
    rows.push(
      `"${c.courseTitle.replace(/"/g, '""')}";"${c.count}";"${c.revenue.toFixed(2).replace('.', ',')}"`,
    )
  }
  rows.push('')

  rows.push('"--- VENDAS POR MÉTODO DE PAGAMENTO ---"')
  rows.push(`"Método";"Vendas";"Receita (R$)";"Participação (%)"`)
  for (const m of summary.salesByMethod) {
    const label =
      m.method === 'pix'
        ? 'PIX'
        : m.method === 'cartao'
          ? 'Cartão de Crédito'
          : m.method === 'boleto'
            ? 'Boleto Bancário'
            : m.method === 'carne'
              ? 'Carnê'
              : 'Outro'
    rows.push(
      `"${label}";"${m.count}";"${m.revenue.toFixed(2).replace('.', ',')}";"${m.percentage}%"`,
    )
  }
  rows.push('')

  rows.push('"--- ÚLTIMAS TRANSAÇÕES ---"')
  rows.push(`"Data";"Curso";"Aluno";"E-mail";"Método";"Valor (R$)";"Status"`)
  for (const s of summary.recentSales) {
    const dateFormatted = new Date(s.date).toLocaleDateString('pt-BR')
    rows.push(
      `"${dateFormatted}";"${s.courseTitle.replace(/"/g, '""')}";"${(s.studentName || '').replace(/"/g, '""')}";"${(s.studentEmail || '').replace(/"/g, '""')}";"${s.method}";"${s.amount.toFixed(2).replace('.', ',')}";"${s.status}"`,
    )
  }

  const csvContent = '\uFEFF' + rows.join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `relatorio-vendas-${periodLabel.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
