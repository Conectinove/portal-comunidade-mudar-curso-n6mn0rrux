// src/services/typingReportsService.ts
import pb from '@/lib/pocketbase/client'
import type { TypingSessionRecord } from './labTypingSessions'

export type TypingGroupingType = 'turma' | 'curso' | 'pacote' | 'trilha'

export interface TypingStudentAggregated {
  userId: string
  userName: string
  userEmail: string
  sessionsCount: number
  totalMinutes: number
  bestWpm: number
  avgWpm: number
  avgAccuracy: number
  totalXp: number
  totalChars: number
}

export interface TypingGroupSummary {
  id: string
  name: string
  type: TypingGroupingType
  studentsCount: number
  sessionsCount: number
  totalMinutes: number
  avgWpm: number
  bestWpm: number
  avgAccuracy: number
  totalXp: number
  evolutionWpmPct: number // % de melhora no período
  students: TypingStudentAggregated[]
}

export interface TypingReportFilter {
  periodDays: number // 7, 30, 90, 180
  groupType: TypingGroupingType
  selectedGroupId?: string
}

export async function fetchTypingReport(filter: TypingReportFilter): Promise<{
  groups: TypingGroupSummary[]
  overallAvgWpm: number
  overallAvgAccuracy: number
  overallTotalMinutes: number
  overallTotalSessions: number
  overallBestWpm: number
}> {
  const periodDays = filter.periodDays || 30
  const startDate = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000).toISOString()

  // 1. Carregar sessões de digitação no período
  let sessions: TypingSessionRecord[] = []
  try {
    sessions = await pb.collection('typing_sessions').getFullList<TypingSessionRecord>({
      filter: `created >= "${startDate}"`,
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[typingReportsService] Erro ao buscar typing_sessions:', err)
  }

  // Se não houver sessões remotas, checa o localStorage
  if (sessions.length === 0 && typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem('mudarcurso_typing_sessions_cache')
      if (raw) {
        const cached = JSON.parse(raw) as TypingSessionRecord[]
        sessions = cached.filter((s) => !s.created || s.created >= startDate)
      }
    } catch {
      /* ignore */
    }
  }

  // 2. Carregar entidades de agrupamento
  let classes: Array<{ id: string; name: string; course?: string }> = []
  let courses: Array<{ id: string; title: string; track?: string }> = []
  let enrollments: Array<{ id: string; student: string; class: string }> = []

  try {
    const [cClasses, cCourses, cEnrollments] = await Promise.allSettled([
      pb.collection('course_classes').getFullList({ fields: 'id,name,course', requestKey: null }),
      pb.collection('courses').getFullList({ fields: 'id,title,track', requestKey: null }),
      pb.collection('enrollments').getFullList({ fields: 'id,student,class', requestKey: null }),
    ])

    if (cClasses.status === 'fulfilled') classes = cClasses.value as any
    if (cCourses.status === 'fulfilled') courses = cCourses.value as any
    if (cEnrollments.status === 'fulfilled') enrollments = cEnrollments.value as any
  } catch (err) {
    console.warn('[typingReportsService] Falha ao carregar metadados relacionais:', err)
  }

  // Mapeamentos
  // studentId -> Set(classId)
  const studentToClasses = new Map<string, Set<string>>()
  for (const enr of enrollments) {
    if (enr.student && enr.class) {
      if (!studentToClasses.has(enr.student)) studentToClasses.set(enr.student, new Set())
      studentToClasses.get(enr.student)!.add(enr.class)
    }
  }

  // classId -> courseId
  const classToCourse = new Map<string, string>()
  const classNames = new Map<string, string>()
  for (const cl of classes) {
    classNames.set(cl.id, cl.name)
    if (cl.course) classToCourse.set(cl.id, cl.course)
  }

  // courseId -> track
  const courseTracks = new Map<string, string>()
  const courseNames = new Map<string, string>()
  for (const c of courses) {
    courseNames.set(c.id, c.title)
    if (c.track) courseTracks.set(c.id, c.track)
  }

  // Função auxiliar para associar uma sessão a grupos do tipo selecionado
  const getGroupsForSession = (s: TypingSessionRecord): Array<{ id: string; name: string }> => {
    const sTurmaName = s.turma || 'CtOnline'
    const sUid = s.user

    if (filter.groupType === 'turma') {
      // Tentar bater pelo nome da turma ou id
      const foundCl = classes.find((c) => c.name === sTurmaName || c.id === sTurmaName)
      if (foundCl) return [{ id: foundCl.id, name: foundCl.name }]
      // Ou pelas matrículas do aluno
      if (sUid && studentToClasses.has(sUid)) {
        const cIds = Array.from(studentToClasses.get(sUid)!)
        return cIds.map((cid) => ({ id: cid, name: classNames.get(cid) || 'Turma' }))
      }
      return [{ id: 'turma-padrao', name: sTurmaName || 'Turma CtOnline' }]
    }

    if (filter.groupType === 'curso') {
      // Se a sessão aponta para uma turma que pertence a um curso
      if (sUid && studentToClasses.has(sUid)) {
        const cIds = Array.from(studentToClasses.get(sUid)!)
        const courseIds = cIds.map((cid) => classToCourse.get(cid)).filter(Boolean) as string[]
        if (courseIds.length > 0) {
          return Array.from(new Set(courseIds)).map((cid) => ({
            id: cid,
            name: courseNames.get(cid) || 'Curso Presencial / EAD',
          }))
        }
      }
      // Fallback para programas / cursos conhecidos
      return [{ id: 'curso-informatica', name: s.programa || 'Informática Essencial & Digitação' }]
    }

    if (filter.groupType === 'pacote') {
      // Agrupamentos comerciais de pacote
      const pkgName = s.turma?.toLowerCase().includes('serpro')
        ? 'Pacote SERPRÓ Concursos'
        : s.turma?.toLowerCase().includes('kids')
          ? 'Pacote Informática Kids'
          : 'Pacote Formação Profissional Completa'
      return [{ id: `pkg-${pkgName.slice(0, 10)}`, name: pkgName }]
    }

    if (filter.groupType === 'trilha') {
      const trackName = s.turma?.toLowerCase().includes('redacao')
        ? 'Trilha Redação'
        : s.turma?.toLowerCase().includes('serpro')
          ? 'Trilha Concursos Públicos'
          : 'Trilha Informática & Tecnologia'
      return [{ id: `trilha-${trackName.slice(0, 10)}`, name: trackName }]
    }

    return [{ id: 'padrao', name: 'Geral' }]
  }

  // Agrupamento
  const groupsMap = new Map<
    string,
    {
      name: string
      sessions: TypingSessionRecord[]
    }
  >()

  for (const s of sessions) {
    const targetGroups = getGroupsForSession(s)
    for (const g of targetGroups) {
      if (!groupsMap.has(g.id)) {
        groupsMap.set(g.id, { name: g.name, sessions: [] })
      }
      groupsMap.get(g.id)!.sessions.push(s)
    }
  }

  // Se não houver nada gravado ainda, fornece um grupo inicial limpo
  if (groupsMap.size === 0) {
    groupsMap.set('default', {
      name: filter.groupType === 'turma' ? 'Turma CtOnline' : 'Trilha Geral de Digitação',
      sessions: [],
    })
  }

  // Consolidar métricas por grupo
  const consolidatedGroups: TypingGroupSummary[] = []
  let totalMinutesGlobal = 0
  let totalWpmSumGlobal = 0
  let totalAccSumGlobal = 0
  let totalSessionsGlobal = sessions.length
  let bestWpmGlobal = 0

  for (const [gid, data] of groupsMap.entries()) {
    const gSessions = data.sessions

    // Agrupar alunos
    const studentsMap = new Map<string, TypingStudentAggregated>()
    let groupMinutes = 0
    let groupWpmSum = 0
    let groupAccSum = 0
    let groupBestWpm = 0
    let groupTotalXp = 0

    // Ordenar sessões cronologicamente para calcular evolução
    const sortedChronological = [...gSessions].sort(
      (a, b) => new Date(a.created || 0).getTime() - new Date(b.created || 0).getTime(),
    )

    for (const s of gSessions) {
      const uid = s.user || s.user_email || 'anonimo'
      const durSec = s.duration_seconds || 60
      const mins = durSec / 60
      groupMinutes += mins
      groupWpmSum += s.wpm || 0
      groupAccSum += s.accuracy || 0
      groupBestWpm = Math.max(groupBestWpm, s.wpm || 0)
      groupTotalXp += s.xp_earned || 0

      if (!studentsMap.has(uid)) {
        studentsMap.set(uid, {
          userId: uid,
          userName: s.user_name || 'Aluno(a)',
          userEmail: s.user_email || '—',
          sessionsCount: 1,
          totalMinutes: mins,
          bestWpm: s.wpm || 0,
          avgWpm: s.wpm || 0,
          avgAccuracy: s.accuracy || 0,
          totalXp: s.xp_earned || 0,
          totalChars: s.total_chars || 0,
        })
      } else {
        const st = studentsMap.get(uid)!
        st.sessionsCount += 1
        st.totalMinutes += mins
        st.bestWpm = Math.max(st.bestWpm, s.wpm || 0)
        st.avgWpm += s.wpm || 0
        st.avgAccuracy += s.accuracy || 0
        st.totalXp += s.xp_earned || 0
        st.totalChars += s.total_chars || 0
      }
    }

    // Normalizar médias dos alunos
    const studentList = Array.from(studentsMap.values()).map((st) => ({
      ...st,
      totalMinutes: Math.round(st.totalMinutes * 10) / 10,
      avgWpm: Math.round(st.avgWpm / Math.max(1, st.sessionsCount)),
      avgAccuracy: Math.round(st.avgAccuracy / Math.max(1, st.sessionsCount)),
    }))

    // Ordenar alunos por melhor WPM decrescente
    studentList.sort((a, b) => b.bestWpm - a.bestWpm || b.avgWpm - a.avgWpm)

    // Evolução no período (primeiras 30% vs últimas 30% de sessões)
    let evolutionPct = 0
    if (sortedChronological.length >= 4) {
      const sliceSize = Math.max(1, Math.floor(sortedChronological.length * 0.3))
      const firstSlice = sortedChronological.slice(0, sliceSize)
      const lastSlice = sortedChronological.slice(-sliceSize)
      const avgFirst = firstSlice.reduce((acc, s) => acc + s.wpm, 0) / firstSlice.length
      const avgLast = lastSlice.reduce((acc, s) => acc + s.wpm, 0) / lastSlice.length
      if (avgFirst > 0) {
        evolutionPct = Math.round(((avgLast - avgFirst) / avgFirst) * 100)
      }
    }

    const sCount = gSessions.length
    consolidatedGroups.push({
      id: gid,
      name: data.name,
      type: filter.groupType,
      studentsCount: studentList.length,
      sessionsCount: sCount,
      totalMinutes: Math.round(groupMinutes * 10) / 10,
      avgWpm: sCount > 0 ? Math.round(groupWpmSum / sCount) : 0,
      bestWpm: groupBestWpm,
      avgAccuracy: sCount > 0 ? Math.round(groupAccSum / sCount) : 0,
      totalXp: groupTotalXp,
      evolutionWpmPct: evolutionPct,
      students: studentList,
    })
  }

  // Ordenar grupos por total de sessões ou wpm
  consolidatedGroups.sort((a, b) => b.sessionsCount - a.sessionsCount || b.avgWpm - a.avgWpm)

  for (const s of sessions) {
    totalMinutesGlobal += (s.duration_seconds || 60) / 60
    totalWpmSumGlobal += s.wpm || 0
    totalAccSumGlobal += s.accuracy || 0
    bestWpmGlobal = Math.max(bestWpmGlobal, s.wpm || 0)
  }

  return {
    groups: consolidatedGroups,
    overallAvgWpm:
      totalSessionsGlobal > 0 ? Math.round(totalWpmSumGlobal / totalSessionsGlobal) : 0,
    overallAvgAccuracy:
      totalSessionsGlobal > 0 ? Math.round(totalAccSumGlobal / totalSessionsGlobal) : 0,
    overallTotalMinutes: Math.round(totalMinutesGlobal * 10) / 10,
    overallTotalSessions: totalSessionsGlobal,
    overallBestWpm: bestWpmGlobal,
  }
}
