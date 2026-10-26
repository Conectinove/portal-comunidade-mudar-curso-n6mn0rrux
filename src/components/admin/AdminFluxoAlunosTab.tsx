import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  Search,
  Filter,
  RefreshCw,
  Sparkles,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  UserCheck,
  Send,
  GraduationCap,
  Award,
  Layers,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import { DONNA_WHATSAPP_NUMBER } from '@/components/admin/AdminAssistenteWhatsAppSection'

// As 9 etapas oficiais da Jornada do Aluno MudarCurso (Spec MD)
export interface StudentFunnelStage {
  id: string
  order: number
  name: string
  description: string
  icon: string
  color: string
  expectedDays: number
  suggestedDonnaMsg: string
}

export const STUDENT_JOURNEY_STAGES: StudentFunnelStage[] = [
  {
    id: 'visitante',
    order: 1,
    name: '1. Visitante / Lead',
    description: 'Cadastrado no portal ou landing page, conhecendo a comunidade e o catálogo.',
    icon: '👋',
    color: 'slate',
    expectedDays: 3,
    suggestedDonnaMsg:
      'Olá {nome}! Aqui é a Donna do MudarCurso. Vi que você conheceu nosso portal recentemente! Você tem interesse em concursos, informática ou redação? Posso te guiar no primeiro passo!',
  },
  {
    id: 'matriculado_recente',
    order: 2,
    name: '2. Matrícula Recente',
    description: 'Matrícula confirmada no curso, aguardando início ou primeiro acesso à sala.',
    icon: '📝',
    color: 'blue',
    expectedDays: 2,
    suggestedDonnaMsg:
      'Parabéns pela sua matrícula, {nome}! Bem-vindo ao MudarCurso! A Donna está aqui para garantir seu sucesso: seu acesso já está liberado na sala de aula. Quer que eu te ajude a acessar a Aula 1?',
  },
  {
    id: 'onboarding_iniciado',
    order: 3,
    name: '3. Onboarding & Boas-Vindas',
    description: 'Completando perfil, formulário inicial e conhecendo a dinâmica das aulas.',
    icon: '🚀',
    color: 'indigo',
    expectedDays: 4,
    suggestedDonnaMsg:
      'Oi {nome}! Como está sendo seu tour inicial no MudarCurso? Já completou seu perfil e viu o cronograma da sua turma? Qualquer dúvida me avise por aqui!',
  },
  {
    id: 'primeira_aula_assistida',
    order: 4,
    name: '4. Primeira Aula Concluída',
    description: 'Assistiu à primeira aula do módulo, destravando os primeiros pontos de XP.',
    icon: '🎯',
    color: 'violet',
    expectedDays: 5,
    suggestedDonnaMsg:
      'Sensacional {nome}! Vi que você assistiu à sua 1ª aula! O primeiro passo é sempre o mais importante. Que tal marcar no calendário os dias da semana para as próximas aulas?',
  },
  {
    id: 'engajado_em_trilha',
    order: 5,
    name: '5. Engajado na Trilha (25%-50%)',
    description: 'Realizando módulos intermediários, exercícios práticos e simulados semanais.',
    icon: '🔥',
    color: 'amber',
    expectedDays: 14,
    suggestedDonnaMsg:
      'E aí {nome}, seu ritmo de estudo está incrível! A Donna passou para te parabenizar pelo avanço na trilha. Continue firme rumo à certificação!',
  },
  {
    id: 'fase_avancada',
    order: 6,
    name: '6. Fase Avançada (50%-75%)',
    description: 'Mais da metade do conteúdo concluído, simulados e desafios práticos entregues.',
    icon: '⚡',
    color: 'emerald',
    expectedDays: 20,
    suggestedDonnaMsg:
      'Olá {nome}! Você já superou mais da metade do seu curso! Faltam poucos módulos para você concluir e emitir seu certificado. Precisa de apoio com algum tópico?',
  },
  {
    id: 'reta_final',
    order: 7,
    name: '7. Reta Final (75%-99%)',
    description: 'Últimos módulos, revisão final e preparação para a emissão do certificado.',
    icon: '🏁',
    color: 'purple',
    expectedDays: 10,
    suggestedDonnaMsg:
      'Falta muito pouco {nome}! Você está na reta final do curso. A Donna está na torcida pela sua formatura. Vamos concluir esse último trecho hoje?',
  },
  {
    id: 'concluido_certificado',
    order: 8,
    name: '8. Concluído & Certificado',
    description: 'Curso finalizado com 100% de presença/aulas, certificado emitido e validado.',
    icon: '🎓',
    color: 'teal',
    expectedDays: 30,
    suggestedDonnaMsg:
      'Parabéns {nome}! Seu certificado já está disponível com hash de validação! Que tal compartilhar essa conquista no LinkedIn ou com a comunidade no Feed?',
  },
  {
    id: 'alumni_embaixador',
    order: 9,
    name: '9. Alumni / Embaixador',
    description:
      'Ex-aluno formado ativo na comunidade, indicando novos membros e avançando em novas carreiras.',
    icon: '👑',
    color: 'rose',
    expectedDays: 90,
    suggestedDonnaMsg:
      'Olá {nome}! Como Alumni do MudarCurso, você tem condições especiais para a próxima formação e acesso aos eventos exclusivos da comunidade. Vamos conversar?',
  },
]

export interface StudentInStage {
  id: string
  name: string
  email: string
  phone: string
  currentStageId: string
  daysInCurrentStage: number
  progressPercent: number
  lastActivityDate: string
  isStalled: boolean
}

export function AdminFluxoAlunosTab() {
  const [loading, setLoading] = useState(true)
  const [selectedStageId, setSelectedStageId] = useState<string>('visitante')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStalledOnly, setFilterStalledOnly] = useState(false)
  const [students, setStudents] = useState<StudentInStage[]>([])
  const [stageStats, setStageStats] = useState<
    Record<string, { count: number; avgDays: number; stalledCount: number }>
  >({})

  // Carregar alunos, matrículas e progressos reais para alocar nas 9 etapas
  const loadData = async () => {
    setLoading(true)
    try {
      const [usersRes, enrollmentsRes, progressRes, journeyStagesRes] = await Promise.allSettled([
        pb.collection('users').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('enrollments').getFullList({ requestKey: null }),
        pb.collection('classroom_lesson_progress').getFullList({ requestKey: null }),
        pb.collection('student_journey_stages').getFullList({ requestKey: null }),
      ])

      const userList = usersRes.status === 'fulfilled' ? (usersRes.value as any[]) : []
      const enrollments =
        enrollmentsRes.status === 'fulfilled' ? (enrollmentsRes.value as any[]) : []
      const progresses = progressRes.status === 'fulfilled' ? (progressRes.value as any[]) : []
      const explicitJourneyStages =
        journeyStagesRes.status === 'fulfilled' ? (journeyStagesRes.value as any[]) : []

      // Mapeamento de progresso por usuário
      const progressByUser: Record<string, { completed: number; totalWatched: number }> = {}
      progresses.forEach((p) => {
        if (!p.user) return
        if (!progressByUser[p.user]) progressByUser[p.user] = { completed: 0, totalWatched: 0 }
        progressByUser[p.user].totalWatched++
        if (p.status === 'concluida') {
          progressByUser[p.user].completed++
        }
      })

      // Mapeamento de matrículas ativas por usuário
      const enrolledUserMap: Record<string, any> = {}
      enrollments.forEach((e) => {
        if (e.user) enrolledUserMap[e.user] = e
      })

      // Mapeamento explícito caso a coleção student_journey_stages contenha registros
      const explicitStageMap: Record<string, any> = {}
      explicitJourneyStages.forEach((js) => {
        if (js.student || js.user) {
          explicitStageMap[js.student || js.user] = js
        }
      })

      const now = Date.now()
      const mappedStudents: StudentInStage[] = userList.map((u) => {
        const uCreated = u.created ? new Date(u.created).getTime() : now
        const lastSeen = u.last_seen_at
          ? new Date(u.last_seen_at).getTime()
          : u.updated
            ? new Date(u.updated).getTime()
            : uCreated

        const daysSinceLastActivity = Math.max(
          0,
          Math.floor((now - lastSeen) / (24 * 60 * 60 * 1000)),
        )
        const enrollment = enrolledUserMap[u.id]
        const progress = progressByUser[u.id] || { completed: 0, totalWatched: 0 }
        const explicit = explicitStageMap[u.id]

        // Determinar a etapa (1 a 9) com base no estado real ou explícito
        let stageId = 'visitante'
        let progressPct = 0

        if (explicit?.current_stage) {
          // Se houver stage gravado, normaliza
          const raw = String(explicit.current_stage).toLowerCase()
          const matched = STUDENT_JOURNEY_STAGES.find((s) => raw.includes(s.id))
          if (matched) stageId = matched.id
        } else if (enrollment) {
          if (progress.completed >= 15) {
            stageId = 'concluido_certificado'
            progressPct = 100
          } else if (progress.completed >= 10) {
            stageId = 'reta_final'
            progressPct = 80
          } else if (progress.completed >= 5) {
            stageId = 'fase_avancada'
            progressPct = 60
          } else if (progress.completed >= 2) {
            stageId = 'engajado_em_trilha'
            progressPct = 35
          } else if (progress.completed >= 1 || progress.totalWatched >= 1) {
            stageId = 'primeira_aula_assistida'
            progressPct = 15
          } else {
            const enrollTime = enrollment.created
              ? new Date(enrollment.created).getTime()
              : uCreated
            const daysEnrolled = Math.floor((now - enrollTime) / (24 * 60 * 60 * 1000))
            if (daysEnrolled <= 2) {
              stageId = 'matriculado_recente'
            } else {
              stageId = 'onboarding_iniciado'
            }
          }
        } else {
          // Sem matrícula: se fez algo no feed/perfil vira onboarding_iniciado, senão visitante
          if (progress.totalWatched > 0) {
            stageId = 'primeira_aula_assistida'
          } else {
            stageId = 'visitante'
          }
        }

        // Dias na etapa atual (estimados pelo último marco ou inatividade)
        const daysInStage = Math.max(1, daysSinceLastActivity)
        const stageConfig = STUDENT_JOURNEY_STAGES.find((s) => s.id === stageId)
        const expected = stageConfig?.expectedDays || 7
        const isStalled = daysInStage > expected

        return {
          id: u.id,
          name: u.name || u.username || 'Aluno MudarCurso',
          email: u.email || '',
          phone: u.whatsapp || u.phone || '',
          currentStageId: stageId,
          daysInCurrentStage: daysInStage,
          progressPercent: progressPct,
          lastActivityDate: new Date(lastSeen).toLocaleDateString('pt-BR'),
          isStalled,
        }
      })

      setStudents(mappedStudents)

      // Calcular estatísticas agregadas por etapa
      const stats: Record<string, { count: number; avgDays: number; stalledCount: number }> = {}
      STUDENT_JOURNEY_STAGES.forEach((st) => {
        const inStage = mappedStudents.filter((s) => s.currentStageId === st.id)
        const totalDays = inStage.reduce((acc, s) => acc + s.daysInCurrentStage, 0)
        const stalled = inStage.filter((s) => s.isStalled).length

        stats[st.id] = {
          count: inStage.length,
          avgDays: inStage.length > 0 ? Math.round((totalDays / inStage.length) * 10) / 10 : 0,
          stalledCount: stalled,
        }
      })
      setStageStats(stats)
    } catch (err) {
      console.warn('Erro ao carregar dados do Fluxo de Alunos:', err)
      toast.error('Não foi possível carregar o fluxo dos alunos.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Alunos filtrados pela etapa selecionada, busca e se está parado
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (s.currentStageId !== selectedStageId) return false
      if (filterStalledOnly && !s.isStalled) return false
      if (searchTerm.trim()) {
        const t = searchTerm.toLowerCase()
        const matchName = s.name.toLowerCase().includes(t)
        const matchEmail = s.email.toLowerCase().includes(t)
        const matchPhone = s.phone.includes(t)
        return matchName || matchEmail || matchPhone
      }
      return true
    })
  }, [students, selectedStageId, filterStalledOnly, searchTerm])

  const currentStageConfig = useMemo(() => {
    return STUDENT_JOURNEY_STAGES.find((s) => s.id === selectedStageId) || STUDENT_JOURNEY_STAGES[0]
  }, [selectedStageId])

  // Ação de Reengajamento via WhatsApp da Donna + Registro no CRM
  const handleReengageWithDonna = async (student: StudentInStage) => {
    try {
      const studentFirstName = student.name.split(' ')[0] || 'aluno'
      const customMsg = currentStageConfig.suggestedDonnaMsg.replace(/{nome}/g, studentFirstName)
      const encodedMsg = encodeURIComponent(customMsg)

      // Higienizar número: preferir telefone do aluno ou o WhatsApp oficial da Donna (5569992680811)
      const cleanPhone = student.phone.replace(/\D/g, '')
      const targetPhone = cleanPhone.length >= 10 ? cleanPhone : DONNA_WHATSAPP_NUMBER
      const waUrl = `https://wa.me/${targetPhone}?text=${encodedMsg}`

      // Registrar o contato no CRM existente (coleção crm_leads)
      try {
        const leadRecord = await pb
          .collection('crm_leads')
          .getFirstListItem(`email = "${student.email}" || whatsapp ~ "${cleanPhone.slice(-8)}"`, {
            requestKey: null,
          })
          .catch(() => null)

        const contactNote = `[Reengajamento Fluxo 9 Etapas] Contato via Donna (${DONNA_WHATSAPP_NUMBER}) para aluno na etapa "${currentStageConfig.name}". Parado há ${student.daysInCurrentStage} dias.`

        if (leadRecord) {
          await pb.collection('crm_leads').update(leadRecord.id, {
            status: 'contatado',
            notes: contactNote,
          })
        } else {
          await pb.collection('crm_leads').create({
            nome: student.name,
            email: student.email,
            whatsapp: student.phone || DONNA_WHATSAPP_NUMBER,
            status: 'contatado',
            origem: 'fluxo_jornada_alunos',
            notas: contactNote,
          })
        }
      } catch (crmErr) {
        console.warn('[CRM] Registro de contato:', crmErr)
      }

      window.open(waUrl, '_blank')
      toast.success(
        `WhatsApp da Donna aberto para ${studentFirstName} e contato registrado com sucesso no CRM!`,
      )
    } catch (err: any) {
      toast.error('Erro ao acionar reengajamento: ' + (err?.message || 'Erro'))
    }
  }

  return (
    <div className="space-y-6">
      {/* CABEÇALHO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-violet-600/10 via-purple-600/10 to-pink-600/10 border border-violet-200 dark:border-violet-900 shadow-2xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-violet-600 text-white shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-black text-foreground tracking-tight">
              Fluxo de Alunos · Funil das 9 Etapas da Jornada
            </h2>
            <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 font-bold text-[10px]">
              Donna CRM
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Acompanhe a retenção dos estudantes da inscrição até o status Alumni, com detecção de
            gargalos e reengajamento direto via WhatsApp da Donna (5569992680811).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="h-9 px-3.5 rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar Fluxo</span>
          </Button>
        </div>
      </div>

      {/* GRADE KANBAN / FUNIL DAS 9 ETAPAS COM CONTAGEM E TEMPO MÉDIO */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-9 gap-2.5">
        {STUDENT_JOURNEY_STAGES.map((st) => {
          const stats = stageStats[st.id] || { count: 0, avgDays: 0, stalledCount: 0 }
          const isSelected = selectedStageId === st.id

          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setSelectedStageId(st.id)}
              className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between min-h-[140px] ${
                isSelected
                  ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/40 ring-2 ring-violet-500/20 shadow-xs'
                  : 'border-border bg-card hover:border-violet-300 dark:hover:border-violet-800'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-lg">{st.icon}</span>
                  <span
                    className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                      isSelected ? 'bg-violet-600 text-white' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    #{st.order}
                  </span>
                </div>
                <h4 className="text-xs font-black text-foreground line-clamp-1">{st.name}</h4>
                <p className="text-[10px] text-muted-foreground line-clamp-2 leading-tight">
                  {st.description}
                </p>
              </div>

              <div className="pt-2 border-t border-border/60 mt-2 space-y-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-base font-black text-foreground">{stats.count}</span>
                  <span className="text-[10px] text-muted-foreground">alunos</span>
                </div>

                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground">Tempo médio:</span>
                  <span className="font-bold text-foreground">{stats.avgDays}d</span>
                </div>

                {stats.stalledCount > 0 && (
                  <div className="flex items-center gap-1 text-[9px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-1 py-0.5 rounded">
                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                    <span>
                      {stats.stalledCount} parados ({`>${st.expectedDays}d`})
                    </span>
                  </div>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* DETALHE DA ETAPA SELECIONADA + TABELA DE ALUNOS COM AÇÃO REENGAJAMENTO */}
      <div className="p-5 rounded-2xl bg-card border border-border shadow-2xs space-y-4">
        {/* TOPO DO DETALHE DA ETAPA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xl">{currentStageConfig.icon}</span>
              <h3 className="text-base font-black text-foreground">{currentStageConfig.name}</h3>
              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-bold">
                {stageStats[currentStageConfig.id]?.count || 0} alunos nesta etapa
              </Badge>
              <Badge variant="outline" className="text-[10px]">
                Tempo médio: {stageStats[currentStageConfig.id]?.avgDays || 0} dias
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{currentStageConfig.description}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, email ou tel..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 text-xs h-9 w-56 rounded-xl"
              />
            </div>

            <Button
              type="button"
              variant={filterStalledOnly ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterStalledOnly(!filterStalledOnly)}
              className={`h-9 px-3 rounded-xl text-xs font-bold gap-1.5 ${
                filterStalledOnly ? 'bg-rose-600 hover:bg-rose-700 text-white' : ''
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                Só Alunos Parados ({stageStats[currentStageConfig.id]?.stalledCount || 0})
              </span>
            </Button>
          </div>
        </div>

        {/* SUGESTÃO DE COPY DA DONNA PARA REENGAJAMENTO */}
        <div className="p-4 rounded-xl bg-purple-50/60 dark:bg-purple-950/30 border border-purple-200/80 dark:border-purple-900/40 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              Copy Recomendada da Donna para esta Etapa (WhatsApp 5569992680811)
            </span>
            <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300">
              Disparo com 1 clique + CRM
            </span>
          </div>
          <p className="text-xs text-purple-800/90 dark:text-purple-300 italic">
            "{currentStageConfig.suggestedDonnaMsg}"
          </p>
        </div>

        {/* TABELA DE ALUNOS NA ETAPA */}
        <div className="space-y-2">
          {filteredStudents.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-2.5 px-3 font-black">Aluno</th>
                    <th className="py-2.5 px-3 font-black">Contato</th>
                    <th className="py-2.5 px-3 font-black text-center">Tempo na Etapa</th>
                    <th className="py-2.5 px-3 font-black text-center">Progresso</th>
                    <th className="py-2.5 px-3 font-black text-center">Última Atividade</th>
                    <th className="py-2.5 px-3 font-black text-right">Ação Reengajamento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredStudents.map((st) => (
                    <tr key={st.id} className="hover:bg-muted/30 transition">
                      <td className="py-3 px-3">
                        <div className="space-y-0.5">
                          <h4 className="font-bold text-foreground">{st.name}</h4>
                          <span className="text-[10px] text-muted-foreground">{st.email}</span>
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-muted-foreground">
                        {st.phone || <span className="text-muted-foreground/60">Sem telefone</span>}
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full text-[10px] ${
                            st.isStalled
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-200'
                              : 'bg-muted text-foreground'
                          }`}
                        >
                          {st.isStalled && <AlertTriangle className="w-2.5 h-2.5 text-rose-600" />}
                          {st.daysInCurrentStage} dias {st.isStalled ? '(parado)' : ''}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className="font-bold text-foreground">{st.progressPercent}%</span>
                      </td>

                      <td className="py-3 px-3 text-center text-muted-foreground">
                        {st.lastActivityDate}
                      </td>

                      <td className="py-3 px-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => handleReengageWithDonna(studentToContact(st))}
                          className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 shadow-2xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Reengajar via Donna</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-10 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
              <h4 className="text-sm font-bold text-foreground">
                Nenhum aluno retido nesta etapa no momento!
              </h4>
              <p className="text-xs text-muted-foreground">
                Seus alunos estão fluindo normalmente ou o filtro aplicado não retornou resultados.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function studentToContact(st: StudentInStage): StudentInStage {
  return st
}

export default AdminFluxoAlunosTab
