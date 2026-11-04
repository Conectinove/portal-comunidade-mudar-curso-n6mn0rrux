import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { NewsletterBand } from '@/components/common/NewsletterBand'
import { ExitIntentPopup } from '@/components/common/ExitIntentPopup'
import { usePageMeta } from '@/hooks/usePageMeta'
import { ThematicSeriesRecord } from '@/types/thematicSeries'
import { listThematicSeries } from '@/services/thematicSeries'
import {
  Sparkles,
  BookOpen,
  CheckCircle2,
  Award,
  CreditCard,
  UserCheck,
  Vote,
  FileText,
  ChevronRight,
  HelpCircle,
  Clock,
  Laptop,
  Check,
  GraduationCap,
  Layers,
  ArrowRight,
  ShieldCheck,
  Share2,
  AlertCircle,
  Lock,
  FlaskConical,
  MessageSquare,
  Star,
  Copy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'
import type {
  CourseRecord,
  CourseCustomizationRecord,
  CourseLandingPageConfig,
  ClassroomLessonRecord,
  CourseLabTaskRecord,
} from '@/types/community'
import { listCourseLabTasks } from '@/services/courseForumLabService'
import {
  getCourseCustomization,
  registerPublicCourseLead,
  listPollVotes,
  submitPollVote,
} from '@/services/community'
import pb from '@/lib/pocketbase/client'
import { CourseLabView } from '@/components/courses/CourseLabView'
import { CourseTemplatesView } from '@/components/courses/CourseTemplatesView'
import { CourseForumView } from '@/components/courses/CourseForumView'
import { CourseReviewsSection } from '@/components/courses/CourseReviewsSection'
import { CourseCertificateModal } from '@/components/courses/CourseCertificateModal'
import {
  issueCourseCertificate,
  getStudentCourseCertificate,
} from '@/services/courseCertificatesService'
import { saveCourseCustomization } from '@/services/community'
import { useAuth } from '@/contexts/AuthContext'
import { canAccessAdvancedEdition } from '@/lib/roles'
import { EditableInlineText } from '@/components/student/EditableInlineText'
import { IaMasterAssistantModal } from '@/components/common/IaMasterAssistantModal'
import { Edit3, Wand2, Save } from 'lucide-react'
import type { CourseCertificateRecord } from '@/types/community'

export const CoursePublicLandingView: React.FC = () => {
  const { slug: routeSlug } = useParams<{ slug?: string }>()
  const effectiveSlug = routeSlug || 'microsoft-word'

  const [isLoading, setIsLoading] = useState(true)
  const [course, setCourse] = useState<CourseRecord | null>(null)
  const [customization, setCustomization] = useState<CourseCustomizationRecord | null>(null)
  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [activeMainTab, setActiveMainTab] = useState<'conteudo' | 'lab'>('lab')
  const [labTasks, setLabTasks] = useState<CourseLabTaskRecord[]>([])
  const [isUserEnrolled, setIsUserEnrolled] = useState(false)
  const [isUserAdmin, setIsUserAdmin] = useState(false)
  const [copiedAffiliate, setCopiedAffiliate] = useState(false)

  // Certificado de Conclusão do Curso
  const [existingCertificate, setExistingCertificate] = useState<CourseCertificateRecord | null>(
    null,
  )
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false)
  const [isIssuingCertificate, setIsIssuingCertificate] = useState(false)
  const [completedLessonsCount, setCompletedLessonsCount] = useState(0)

  // Autenticação & Permissão de Edição Avançada (somente admin_master)
  const { user } = useAuth()
  const canEditAdvanced = canAccessAdvancedEdition(user)
  const [isAdvancedEditMode, setIsAdvancedEditMode] = useState(false)
  const [isSavingCustomization, setIsSavingCustomization] = useState(false)
  const [isIaMasterOpen, setIsIaMasterOpen] = useState(false)

  // Formulário de Inscrição State
  const [formData, setFormData] = useState<Record<string, string>>({
    nome: '',
    email: '',
    whatsapp: '',
    motivo: '',
  })
  const [isSubmittingForm, setIsSubmittingForm] = useState(false)
  const [formSubmitted, setFormSubmitted] = useState(false)

  // Enquete State
  const [selectedPollOption, setSelectedPollOption] = useState<string | null>(null)
  const [pollVotesMap, setPollVotesMap] = useState<Record<string, number>>({})
  const [totalPollVotes, setTotalPollVotes] = useState(0)
  const [linkedSeries, setLinkedSeries] = useState<ThematicSeriesRecord[]>([])
  const [isVoting, setIsVoting] = useState(false)
  const [hasVoted, setHasVoted] = useState(false)

  // FAQ State
  const [expandedFaqIndex, setExpandedFaqIndex] = useState<number | null>(0)

  usePageMeta({
    title: course?.title
      ? `${course.title} · Curso Oficial MudarCurso`
      : 'Curso Profissionalizante · MudarCurso',
    description:
      course?.description ||
      'Formação profissional prática com certificação oficial reconhecida, exercícios e professor com IA na Comunidade MudarCurso.',
    canonicalUrl: `/cursos/${effectiveSlug}`,
    ogType: 'article',
    ogImage: course?.course_cover || '/og-image.png',
    keywords: `curso ${course?.title || 'profissionalizante'}, certificado oficial, mudarcurso, formacao`,
    breadcrumbs: [
      { name: 'Início', path: '/home' },
      { name: 'Catálogo de Cursos', path: '/catalogo' },
      { name: course?.title || effectiveSlug, path: `/cursos/${effectiveSlug}` },
    ],
    jsonLdExtra: {
      '@type': 'Course',
      name: course?.title || 'Curso Profissionalizante MudarCurso',
      description: course?.description || 'Formação prática com certificado e mentoria',
      provider: {
        '@type': 'Organization',
        name: 'Comunidade MudarCurso',
        sameAs: 'https://www.mudarcurso.com.br',
      },
      offers: {
        '@type': 'Offer',
        price: course?.price || 0,
        priceCurrency: 'BRL',
        availability: 'https://schema.org/InStock',
      },
    },
  })

  // Carrega dados do curso, customização e aulas
  useEffect(() => {
    let isMounted = true

    const loadLandingData = async () => {
      setIsLoading(true)
      try {
        // 1. Busca curso
        let courseRec: CourseRecord | null = null
        try {
          courseRec = await pb
            .collection('courses')
            .getFirstListItem<CourseRecord>(
              `slug = "${effectiveSlug}" || id = "${effectiveSlug}"`,
              {
                requestKey: null,
              },
            )
        } catch {
          // Fallback se não encontrar por slug exato (busca parcial por slug ou id)
          try {
            const allCourses = await pb.collection('courses').getList<CourseRecord>(1, 1, {
              filter: `slug ~ "${effectiveSlug}" || id = "${effectiveSlug}"`,
              requestKey: null,
            })
            if (allCourses.items.length > 0) {
              courseRec = allCourses.items[0]
            }
          } catch {
            /* ignore */
          }
        }

        // 2. Busca customização
        const customRec = await getCourseCustomization(effectiveSlug)

        // 3. Busca aulas do curso
        let lessonsList: ClassroomLessonRecord[] = []
        if (courseRec?.id) {
          try {
            lessonsList = await pb
              .collection('classroom_lessons')
              .getFullList<ClassroomLessonRecord>({
                filter: `course_id = "${courseRec.id}"`,
                sort: 'posicao,order,created',
                requestKey: null,
              })
          } catch {
            /* ignore */
          }
        }

        // 4. Se tiver enquete, buscar votos
        const pollId = `landing_poll_${effectiveSlug}`
        try {
          const votes = await listPollVotes(pollId)
          const counts: Record<string, number> = {}
          votes.forEach((v) => {
            counts[v.option_id] = (counts[v.option_id] || 0) + 1
          })
          if (isMounted) {
            setPollVotesMap(counts)
            setTotalPollVotes(votes.length)
            // Checar se usuário já votou
            const currentUserId = pb.authStore.record?.id
            if (currentUserId && votes.some((v) => v.user === currentUserId)) {
              setHasVoted(true)
            }
          }
        } catch {
          /* ignore */
        }

        if (isMounted) {
          setCourse(courseRec)
          setCustomization(customRec)
          setLessons(lessonsList)

          // Checar matrícula, tarefas do lab e perfil admin
          const userRec = pb.authStore.record
          if (userRec?.id && courseRec?.id) {
            setIsUserAdmin(userRec.role === 'admin' || userRec.is_admin === true)
            // Checa matrícula em course_enrollments
            try {
              const enrollment = await pb
                .collection('course_enrollments')
                .getFirstListItem(
                  `user = "${userRec.id}" && (course = "${courseRec.id}" || course_id = "${courseRec.id}")`,
                  {
                    requestKey: null,
                  },
                )
              if (enrollment) setIsUserEnrolled(true)
            } catch {
              setIsUserEnrolled(userRec.role === 'admin')
            }

            // Carrega tarefas do lab
            try {
              const tasks = await listCourseLabTasks(courseRec.id, userRec.id)
              setLabTasks(tasks)
            } catch {
              /* ignore */
            }

            // Checar certificado existente do aluno neste curso
            try {
              const cert = await getStudentCourseCertificate(courseRec.id, userRec.id)
              setExistingCertificate(cert)
            } catch {
              /* ignore */
            }

            // Calcular progresso de aulas concluídas do aluno
            try {
              const lessonIds = lessonsList.map((l) => l.id)
              if (lessonIds.length > 0) {
                const progressRecords = await pb
                  .collection('lesson_progress')
                  .getFullList({
                    filter: `user = "${userRec.id}" && status = "concluida"`,
                    requestKey: null,
                  })
                  .catch(() => [] as any[])

                const matching = progressRecords.filter((p: any) => lessonIds.includes(p.lesson))
                setCompletedLessonsCount(matching.length)
              }
            } catch {
              /* ignore */
            }
          }

          // Buscar séries temáticas vinculadas a este curso
          try {
            const allSeries = await listThematicSeries({ onlyPublished: true })
            const matching = allSeries.filter(
              (s) =>
                s.course_id === effectiveSlug || (courseRec?.id && s.course_id === courseRec.id),
            )
            setLinkedSeries(matching)
          } catch {
            /* ignore */
          }
        }
      } catch (err) {
        console.warn('Erro ao carregar dados da landing page pública:', err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    void loadLandingData()
    return () => {
      isMounted = false
    }
  }, [effectiveSlug])

  // Trilha Informática: cor padrão #6366f1, fonte Inter
  const accentColor = course?.accent_color || '#6366f1'
  const fontFamily = course?.font_family || 'Inter'
  const lpConfig: Partial<CourseLandingPageConfig> = customization?.landing_page_config || {}
  const certConfig = customization?.certificate_template
  const idcardConfig = customization?.idcard_template
  const onboardingConfig = customization?.onboarding_config

  const currentPrice = typeof course?.price === 'number' ? course.price : 497
  const origPrice = typeof course?.original_price === 'number' ? course.original_price : 997
  const hasDiscount = origPrice > currentPrice && currentPrice > 0
  const discountPercent = hasDiscount
    ? Math.round(((origPrice - currentPrice) / origPrice) * 100)
    : 0

  const handleCopyAffiliate = async () => {
    try {
      const origin = window.location.origin
      const affiliateCode = pb.authStore.record?.id
        ? `mc_${pb.authStore.record.id.slice(0, 6)}`
        : 'mc_vip'
      const affiliateLink = `${origin}/cursos/${effectiveSlug}?ref=${affiliateCode}&afiliado=1`
      await navigator.clipboard.writeText(affiliateLink)
      setCopiedAffiliate(true)
      toast({
        title: 'Link de Afiliado Gerado! 🚀',
        description:
          'Programa Empreste Lucros (19% de comissão). Link copiado para sua área de transferência!',
      })
      setTimeout(() => setCopiedAffiliate(false), 3000)
    } catch {
      toast({
        variant: 'destructive',
        title: 'Erro ao copiar link',
        description: 'Copie manualmente o link da barra de navegação.',
      })
    }
  }

  // Cálculo de elegibilidade para emissão do certificado
  const totalLessons = lessons.length
  // Aluno é elegível se concluiu 100% das aulas (ou se for admin testando, ou se concluiu >= totalLessons)
  const isEligibleForCertificate =
    Boolean(existingCertificate) ||
    isUserAdmin ||
    (totalLessons > 0 && completedLessonsCount >= totalLessons) ||
    // Se não há grade formal de aulas mas está matriculado e fez tarefas
    (totalLessons === 0 && isUserEnrolled)

  const handleEmitOrViewCertificate = async () => {
    const userRec = pb.authStore.record
    if (!userRec) {
      toast({
        title: 'Login necessário',
        description: 'Faça login no portal para emitir ou visualizar seu certificado oficial.',
      })
      return
    }

    if (!course) return

    // Se já tem certificado, apenas abre o modal
    if (existingCertificate) {
      setIsCertificateModalOpen(true)
      return
    }

    // Se não for elegível ainda
    if (!isEligibleForCertificate) {
      toast({
        variant: 'destructive',
        title: 'Curso em andamento',
        description: `Conclua todas as ${totalLessons || 'aulas'} do curso para liberar a emissão do seu certificado.`,
      })
      return
    }

    setIsIssuingCertificate(true)
    try {
      const { certificate: issued } = await issueCourseCertificate({
        userId: userRec.id,
        courseId: course.id,
        studentName: userRec.name || userRec.email?.split('@')[0] || 'Aluno MudarCurso',
        courseTitle: course.title,
        instructorName: course.instructor_name || 'Prof. Ronaldo Barreto',
        track: course.category || (course as any).track || 'Informática',
        durationHours:
          customization?.certificate_template?.durationHours || course.duration_hours || 10,
        score: 100,
        metadata: {
          lessonsCount: totalLessons || 10,
          completedLessons: completedLessonsCount,
        },
      })

      setExistingCertificate(issued)
      setIsCertificateModalOpen(true)
      toast({
        title: 'Certificado Emitido com Sucesso! 🎓🎉',
        description: `Seu certificado oficial foi registrado com o código ${issued.code}.`,
      })
    } catch (err: any) {
      console.error(err)
      toast({
        variant: 'destructive',
        title: 'Erro ao emitir certificado',
        description: err?.message || 'Não foi possível registrar seu certificado agora.',
      })
    } finally {
      setIsIssuingCertificate(false)
    }
  }

  // Títulos e descrições com fallbacks sólidos da migração 0115
  const heroTitle = lpConfig.hero_title || course?.title || 'Curso de Microsoft Word'
  const heroSubtitle =
    lpConfig.hero_subtitle ||
    course?.description ||
    'Domine o editor de textos do zero ao avançado com 40 aulas práticas, Professor IA Treinado, certificado e carteirinha digital.'
  const ctaText = lpConfig.cta_text || 'Quero Me Inscrever Agora'
  const priceDisplay = lpConfig.price_display || '100% Gratuito na Comunidade'
  const highlights =
    lpConfig.highlights && lpConfig.highlights.length > 0
      ? lpConfig.highlights
      : [
          '40 Aulas práticas com cronograma passo a passo',
          'Professor IA Treinado disponível 24 horas',
          'Certificado oficial de conclusão (10h)',
          'Carteirinha de estudante digital inclusa',
          'Exercícios de fixação e templates prontos',
        ]

  const formConfig = lpConfig.form_config || {
    enabled: true,
    title: 'Formulário de Inscrição Oficial',
    description: 'Preencha seus dados para garantir acesso imediato às 40 aulas.',
    button_text: 'Confirmar Minha Inscrição',
    fields: [
      {
        id: 'nome',
        label: 'Nome Completo',
        field_type: 'text',
        required: true,
        placeholder: 'Ex: Maria da Silva',
      },
      {
        id: 'email',
        label: 'E-mail Principal',
        field_type: 'email',
        required: true,
        placeholder: 'Ex: maria@email.com',
      },
      {
        id: 'whatsapp',
        label: 'WhatsApp com DDD',
        field_type: 'phone',
        required: true,
        placeholder: '(00) 00000-0000',
      },
      {
        id: 'motivo',
        label: 'Qual seu objetivo?',
        field_type: 'choice',
        choices: ['Mercado de Trabalho', 'Aprimoramento', 'Concursos', 'Acadêmico'],
      },
    ],
  }

  const pollConfig = lpConfig.poll_config || {
    enabled: true,
    title: 'Enquete Oficial da Turma',
    question: 'Qual recurso do Microsoft Word você tem mais interesse em aprender?',
    choices: [
      { id: 'estilos', text: 'Estilos, Layout e Formatação Avançada' },
      { id: 'mala_direta', text: 'Mala Direta para Impressão e E-mail' },
      { id: 'formularios_vba', text: 'Formulários Automatizados & Macros VBA' },
      { id: 'tabelas_indices', text: 'Tabelas, Sumários e Documentos Oficiais' },
    ],
  }

  const faqItems =
    lpConfig.faq_items && lpConfig.faq_items.length > 0
      ? lpConfig.faq_items
      : [
          {
            q: 'Preciso ter o Microsoft Word instalado no computador?',
            a: 'Recomendamos ter qualquer versão do Word (2016, 2019, 2021, Office 365 ou até a versão gratuita Web) para aplicar os exercícios na prática.',
          },
          {
            q: 'Como funciona o Certificado e a Carteirinha?',
            a: 'Ao concluir as 40 aulas e avaliações, você gera o certificado oficial de 10 horas e a carteirinha de estudante digital com QR Code de autenticidade.',
          },
          {
            q: 'O que é o Professor IA Treinado?',
            a: 'Cada aula conta com um tutor de inteligência artificial dedicado, que responde dúvidas instantâneas sobre os comandos daquela etapa do Word.',
          },
        ]

  // Envio do formulário de inscrição
  const handleSubmitLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.nome.trim() || !formData.email.trim()) {
      toast({
        variant: 'destructive',
        title: 'Preencha os campos obrigatórios',
        description: 'Por favor, informe seu nome e e-mail para continuar.',
      })
      return
    }

    try {
      setIsSubmittingForm(true)
      const res = await registerPublicCourseLead({
        course_slug: effectiveSlug,
        nome: formData.nome.trim(),
        email: formData.email.trim(),
        whatsapp: formData.whatsapp?.trim(),
        motivo: formData.motivo?.trim(),
        extra_fields: formData,
      })

      if (res.success) {
        setFormSubmitted(true)
        toast({
          title: 'Inscrição registrada com sucesso!',
          description: 'Você já pode acessar as aulas da Comunidade MudarCurso.',
        })
      } else {
        toast({
          variant: 'destructive',
          title: 'Aviso na inscrição',
          description: 'Seus dados já constavam na nossa lista ou houve uma oscilação na rede.',
        })
        setFormSubmitted(true)
      }
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao registrar inscrição',
        description: err?.message || 'Tente novamente em instantes.',
      })
    } finally {
      setIsSubmittingForm(false)
    }
  }

  // Voto na Enquete
  const handleVotePoll = async (optionId: string, optionText: string) => {
    try {
      setIsVoting(true)
      setSelectedPollOption(optionId)
      const pollId = `landing_poll_${effectiveSlug}`

      await submitPollVote({
        poll_id: pollId,
        option_id: optionId,
        option_text: optionText,
        course_slug: effectiveSlug,
      })

      setPollVotesMap((prev) => ({
        ...prev,
        [optionId]: (prev[optionId] || 0) + 1,
      }))
      setTotalPollVotes((prev) => prev + 1)
      setHasVoted(true)

      toast({
        title: 'Voto registrado!',
        description: 'Obrigado por participar da enquete da turma.',
      })
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao votar',
        description: err?.message || 'Não foi possível registrar seu voto.',
      })
    } finally {
      setIsVoting(false)
    }
  }

  // Estado de Carregamento
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0F0B1F] text-neutral-100 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-950/80 border border-indigo-800/60 flex items-center justify-center text-indigo-400 animate-spin">
          <Clock className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-white">Carregando curso...</p>
          <p className="text-xs text-neutral-400">
            Buscando dados oficiais na Comunidade MudarCurso
          </p>
        </div>
      </div>
    )
  }

  // Estado de Curso Não Encontrado (slug inexistente ou removido)
  if (!course) {
    return (
      <div className="min-h-screen bg-[#0F0B1F] text-neutral-100 flex flex-col selection:bg-indigo-500 selection:text-white">
        <header className="sticky top-0 z-40 bg-[#0F0B1F]/90 backdrop-blur-md border-b border-indigo-950/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <Link to="/comunidade/sala-de-aula" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-sm bg-indigo-600 shadow-md">
              MC
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black tracking-wider text-white group-hover:text-indigo-300 transition">
                COMUNIDADE MUDARCURSO
              </span>
              <span className="text-[10px] text-neutral-400 font-medium">Catálogo Oficial</span>
            </div>
          </Link>
          <Link
            to="/catalogo"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-indigo-900 bg-indigo-950/40 text-indigo-300 text-xs font-bold hover:bg-indigo-900/60 transition"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Ver Cursos Disponíveis</span>
          </Link>
        </header>

        <main className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-5 max-w-md mx-auto">
          <div className="w-16 h-16 rounded-3xl bg-indigo-950/60 border border-indigo-800/60 text-indigo-400 flex items-center justify-center mx-auto shadow-xl">
            <AlertCircle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <Badge className="bg-amber-950/80 text-amber-300 border border-amber-800 text-[10px] font-bold">
              Curso Não Encontrado
            </Badge>
            <h1 className="text-2xl font-black text-white">Este curso não está disponível</h1>
            <p className="text-xs text-neutral-400 leading-relaxed">
              O curso solicitado com o endereço{' '}
              <span className="font-mono text-indigo-300">"{effectiveSlug}"</span> não foi
              encontrado, foi removido ou ainda não foi publicado.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-2 w-full pt-2">
            <Link
              to="/catalogo"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg transition"
            >
              <BookOpen className="w-4 h-4" />
              <span>Explorar Catálogo de Cursos</span>
            </Link>
            <Link
              to="/comunidade/sala-de-aula"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-indigo-900 bg-indigo-950/40 text-neutral-300 hover:bg-indigo-900/60 text-xs font-bold transition"
            >
              <GraduationCap className="w-4 h-4" />
              <span>Ir para a Sala de Aula</span>
            </Link>
          </div>
        </main>

        <footer className="py-6 px-4 text-center text-xs text-neutral-500 border-t border-indigo-950">
          Comunidade MudarCurso · Todos os direitos reservados.
        </footer>
      </div>
    )
  }

  return (
    <div
      className="min-h-screen bg-[#0F0B1F] text-neutral-100 flex flex-col selection:bg-indigo-500 selection:text-white"
      style={{ fontFamily }}
    >
      {/* Barra Flutuante de Edição Avançada da Página de Vendas (Visível apenas para Admin Master) */}
      {canEditAdvanced && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-violet-900/95 via-purple-900/95 to-fuchsia-900/95 backdrop-blur-md border-b border-violet-500/40 px-4 py-2 text-white shadow-xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge className="bg-fuchsia-500 text-white font-black text-[10px] uppercase tracking-wider">
              Admin Master
            </Badge>
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Edit3 className="w-3.5 h-3.5 text-violet-300" />
              Edição Avançada da Página de Vendas
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={isAdvancedEditMode ? 'default' : 'outline'}
              onClick={() => setIsAdvancedEditMode((prev) => !prev)}
              className={
                isAdvancedEditMode
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-7 px-3'
                  : 'bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs h-7 px-3'
              }
            >
              {isAdvancedEditMode ? '✓ Modo Edição Ativo' : 'Ativar Edição Inline'}
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => setIsIaMasterOpen(true)}
              className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 text-white font-bold text-xs h-7 px-3 gap-1 shadow-sm"
            >
              <Wand2 className="w-3.5 h-3.5" />
              IA Master
            </Button>
          </div>
        </div>
      )}

      {/* Banner de status Privado quando despublicado */}
      {course && course.is_published === false && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 py-3 px-4 text-center text-xs font-bold text-amber-300 flex items-center justify-center gap-2">
          <span>
            🔒 Curso Privado — os compartilhamentos e inscrições públicas estão desabilitados
            temporariamente.
          </span>
        </div>
      )}

      {/* Barra Superior / Header de Navegação */}
      <header className="sticky top-0 z-40 bg-[#0F0B1F]/90 backdrop-blur-md border-b border-indigo-950/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/comunidade/sala-de-aula" className="flex items-center gap-2 group">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md"
              style={{ backgroundColor: accentColor }}
            >
              MC
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-black tracking-wider text-white group-hover:text-indigo-300 transition">
                COMUNIDADE MUDARCURSO
              </span>
              <span className="text-[10px] text-neutral-400 font-medium">
                Trilha Informática · Microsoft Word
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/comunidade/sala-de-aula"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-900 bg-indigo-950/40 text-indigo-300 text-xs font-bold hover:bg-indigo-900/60 transition"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Ir para a Sala de Aula</span>
          </Link>
          <a
            href="#inscricao"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 transition"
            style={{ backgroundColor: accentColor }}
          >
            <span>Inscrever-se</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Hero Principal com Identidade Visual da Trilha Informática */}
      <section className="relative overflow-hidden pt-12 pb-20 px-4 sm:px-8 border-b border-indigo-950/60">
        {/* Glow de fundo */}
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] rounded-full blur-[120px] opacity-25 pointer-events-none"
          style={{ backgroundColor: accentColor }}
        />

        <div className="max-w-5xl mx-auto relative z-10 flex flex-col items-center text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-800/60 text-indigo-300 text-xs font-bold shadow-inner">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span>Formação Completa com 40 Aulas · Professor IA Treinado</span>
          </div>

          <div className="max-w-4xl w-full">
            {isAdvancedEditMode ? (
              <EditableInlineText
                value={heroTitle}
                isEditMode={true}
                tag="h1"
                onSave={async (val) => {
                  try {
                    setIsSavingCustomization(true)
                    const updatedLp = {
                      ...(customization?.landing_page_config || {}),
                      hero_title: val,
                    }
                    const updated = await saveCourseCustomization(effectiveSlug, {
                      landing_page_config: updatedLp,
                    })
                    setCustomization(updated)
                    toast({ title: 'Título da Landing atualizado com sucesso!' })
                  } catch (err: any) {
                    toast({
                      title: 'Erro ao salvar título',
                      description: err?.message,
                      variant: 'destructive',
                    })
                  } finally {
                    setIsSavingCustomization(false)
                  }
                }}
                className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.15]"
                label="Título Principal da Landing"
              />
            ) : (
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-black text-white tracking-tight leading-[1.15]">
                {heroTitle}
              </h1>
            )}
          </div>

          <div className="max-w-2xl w-full">
            {isAdvancedEditMode ? (
              <EditableInlineText
                value={heroSubtitle}
                isEditMode={true}
                multiline={true}
                tag="p"
                onSave={async (val) => {
                  try {
                    setIsSavingCustomization(true)
                    const updatedLp = {
                      ...(customization?.landing_page_config || {}),
                      hero_subtitle: val,
                    }
                    const updated = await saveCourseCustomization(effectiveSlug, {
                      landing_page_config: updatedLp,
                    })
                    setCustomization(updated)
                    toast({ title: 'Subtítulo da Landing atualizado!' })
                  } catch (err: any) {
                    toast({
                      title: 'Erro ao salvar subtítulo',
                      description: err?.message,
                      variant: 'destructive',
                    })
                  } finally {
                    setIsSavingCustomization(false)
                  }
                }}
                className="text-base sm:text-lg text-neutral-300 leading-relaxed"
                label="Subtítulo Explicativo"
              />
            ) : (
              <p className="text-base sm:text-lg text-neutral-300 leading-relaxed">
                {heroSubtitle}
              </p>
            )}
          </div>

          {/* Bloco de Preço Promocional e Link de Afiliado */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#1E1B4B]/60 border border-indigo-900/80 shadow-2xl max-w-xl w-full flex flex-col sm:flex-row items-center justify-between gap-4 backdrop-blur-md">
            <div className="text-left space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] uppercase tracking-wider text-neutral-400 font-bold">
                  {hasDiscount ? 'De ' : 'Investimento:'}
                </span>
                {hasDiscount && (
                  <span className="text-sm line-through text-neutral-400 font-semibold">
                    R$ {origPrice.toFixed(2).replace('.', ',')}
                  </span>
                )}
                {hasDiscount && (
                  <Badge className="bg-emerald-500 text-white font-black text-[10px] animate-pulse">
                    {discountPercent}% OFF
                  </Badge>
                )}
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white flex items-baseline gap-1.5">
                <span className="text-xs font-semibold text-neutral-300">por apenas</span>
                <span className="text-emerald-400">
                  R$ {currentPrice.toFixed(2).replace('.', ',')}
                </span>
              </div>
              <p className="text-[10px] text-neutral-400">
                Acesso vitalício · Certificado com QR Code · Suporte IA
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
              <Link
                to={`/matricula/serpro?curso=${encodeURIComponent(course?.slug || course?.id || effectiveSlug)}`}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-black text-white shadow-lg transition-all hover:scale-105"
                style={{ backgroundColor: accentColor }}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Matricule-se Já</span>
              </Link>

              <Button
                type="button"
                variant="outline"
                onClick={handleCopyAffiliate}
                className="w-full sm:w-auto text-xs font-bold border-indigo-800 bg-indigo-950/60 text-indigo-300 hover:bg-indigo-900/60 hover:text-white flex items-center justify-center gap-1.5"
                title="Programa Empreste Lucros: 19% de comissão por indicação"
              >
                {copiedAffiliate ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>Quero Indicar e Ganhar</span>
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <a
              href="#conteudo-lab"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-sm font-bold text-white shadow-xl shadow-indigo-600/30 hover:scale-[1.02] active:scale-[0.98] transition-all"
              style={{ backgroundColor: accentColor }}
            >
              <span>{ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </a>

            <a
              href="#conteudo-lab"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold border border-indigo-900 bg-indigo-950/40 text-neutral-200 hover:bg-indigo-900/40 transition"
            >
              <FlaskConical className="w-4 h-4 text-indigo-400" />
              <span>Ver Laboratório & Conteúdo</span>
            </a>
          </div>
          {priceDisplay && (
            <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>{priceDisplay}</span>
            </p>
          )}

          {/* Destaques / Benefícios em Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 w-full pt-8 text-left">
            {highlights.map((hl, idx) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-[#1E1B4B]/50 border border-indigo-950 hover:border-indigo-800/80 transition-all flex items-start gap-3 backdrop-blur-sm"
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 mt-0.5"
                  style={{ backgroundColor: accentColor }}
                >
                  <Check className="w-4 h-4" />
                </div>
                <span className="text-xs font-medium text-neutral-200 leading-snug">{hl}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seção 2: Artefatos do Aluno (Certificado 10h + Carteirinha MC-WORD) */}
      <section className="py-16 px-4 sm:px-8 bg-[#0D091B] border-b border-indigo-950/60">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <Badge className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-xs font-bold">
              Comprovação Profissional
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Certificado Oficial e Carteirinha Digital
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 max-w-xl mx-auto">
              Ao concluir o curso você emite documentos oficiais autenticados por QR Code e registro
              nacional.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card Certificado */}
            <div className="p-6 rounded-3xl bg-[#1E1B4B]/40 border border-indigo-900/60 space-y-4 hover:border-indigo-700/60 transition">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {certConfig?.titleText || 'Certificado de Conclusão'}
                  </h3>
                  <p className="text-xs text-amber-400 font-semibold">
                    Carga Horária Oficial: {certConfig?.durationHours || 10} horas
                  </p>
                </div>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {certConfig?.completionText ||
                  'Comprove seu domínio em 40 aulas práticas do Microsoft Word para enriquecer seu currículo e LinkedIn.'}
              </p>
              <div className="pt-2 flex items-center justify-between text-[11px] text-neutral-400 border-t border-indigo-950">
                <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Validação com QR Code
                </span>
                <span>{certConfig?.instituteName || 'Comunidade MudarCurso'}</span>
              </div>

              {/* Ação de Certificado para Alunos Matriculados */}
              {(isUserEnrolled || isUserAdmin) && (
                <div className="pt-3 border-t border-indigo-950/80">
                  {existingCertificate ? (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-emerald-950/40 border border-emerald-800/60">
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-black uppercase text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Certificado Emitido
                        </span>
                        <code className="text-[10px] font-mono font-bold text-neutral-300">
                          {existingCertificate.code}
                        </code>
                      </div>
                      <Button
                        size="sm"
                        className="rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 shadow-sm"
                        onClick={() => setIsCertificateModalOpen(true)}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Ver meu certificado</span>
                      </Button>
                    </div>
                  ) : isEligibleForCertificate ? (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-amber-950/40 border border-amber-800/60">
                      <div className="space-y-0.5">
                        <span className="text-[11px] font-black uppercase text-amber-400 flex items-center gap-1">
                          <Sparkles className="w-3.5 h-3.5" />
                          Conclusão Atingida!
                        </span>
                        <span className="text-[10px] text-neutral-300 block">
                          Pronto para emissão imediata
                        </span>
                      </div>
                      <Button
                        size="sm"
                        className="gradient-button rounded-xl text-xs font-black text-white gap-1.5 shadow-md"
                        disabled={isIssuingCertificate}
                        onClick={handleEmitOrViewCertificate}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>
                          {isIssuingCertificate ? 'Emitindo...' : 'Emitir meu certificado'}
                        </span>
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#0D091B]/80 border border-indigo-950 text-xs text-neutral-400">
                      <span>
                        Progresso: {completedLessonsCount} de {totalLessons} aulas
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-xl text-xs border-indigo-800 text-indigo-300 hover:bg-indigo-950"
                        onClick={() => setActiveMainTab('conteudo')}
                      >
                        Continuar aulas
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Card Carteirinha */}
            <div className="p-6 rounded-3xl bg-[#1E1B4B]/40 border border-indigo-900/60 space-y-4 hover:border-indigo-700/60 transition">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 text-indigo-400 flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    Carteirinha Digital de Estudante
                  </h3>
                  <p className="text-xs text-indigo-300 font-semibold">
                    Matrícula: {idcardConfig?.matriculaPrefix || 'MC-WORD'}-XXXX
                  </p>
                </div>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                Acesso oficial à {idcardConfig?.turmaName || 'Turma Word 2026'}, com identificação
                de nível, foto do aluno e registro em blockchain simulado na Comunidade.
              </p>
              <div className="pt-2 flex items-center justify-between text-[11px] text-neutral-400 border-t border-indigo-950">
                <span className="flex items-center gap-1 text-indigo-400 font-semibold">
                  <UserCheck className="w-3.5 h-3.5" />
                  Aluno Reconhecido
                </span>
                <span>Válido em todo o território nacional</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Seção 3: Abas de Laboratório Prático e Conteúdo Oficial */}
      <section id="conteudo-lab" className="py-16 px-4 sm:px-8 border-b border-indigo-950/60">
        <div className="max-w-5xl mx-auto space-y-8">
          <Tabs
            value={activeMainTab}
            onValueChange={(val) => setActiveMainTab(val as 'conteudo' | 'lab')}
            className="w-full space-y-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-950 pb-4">
              <div>
                <Badge className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-xs font-bold mb-2">
                  Metodologia Prática MUDAR
                </Badge>
                <h2 className="text-2xl sm:text-3xl font-black text-white">
                  Estrutura Pedagógica & Aplicação Real
                </h2>
              </div>

              <TabsList className="bg-[#1E1B4B]/80 border border-indigo-900 p-1 rounded-2xl h-12">
                <TabsTrigger
                  value="lab"
                  className="rounded-xl px-5 py-2 text-xs font-black data-[state=active]:bg-indigo-600 data-[state=active]:text-white flex items-center gap-2"
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>Laboratório Prático</span>
                </TabsTrigger>
                <TabsTrigger
                  value="conteudo"
                  className="rounded-xl px-5 py-2 text-xs font-black data-[state=active]:bg-indigo-600 data-[state=active]:text-white flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Conteúdo & Aulas</span>
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Aba 1: Laboratório Prático com Módulos e 3 seções salvando em course_lab_tasks */}
            <TabsContent value="lab" className="m-0 focus-visible:ring-0">
              {course && (
                <CourseLabView
                  courseId={course.id}
                  courseTitle={course.title}
                  accentColor={accentColor}
                  lessons={lessons}
                  tasks={labTasks}
                  onTaskChange={(updatedTask) => {
                    setLabTasks((prev) => {
                      const idx = prev.findIndex((t) => t.task_key === updatedTask.task_key)
                      if (idx >= 0) {
                        const copy = [...prev]
                        copy[idx] = updatedTask
                        return copy
                      }
                      return [updatedTask, ...prev]
                    })
                  }}
                  isEnrolled={isUserEnrolled || isUserAdmin}
                />
              )}
            </TabsContent>

            {/* Aba 2: Grade e Aulas Práticas */}
            <TabsContent value="conteudo" className="m-0 focus-visible:ring-0 space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-xs sm:text-sm text-neutral-400">
                  Cada aula acompanha roteiro, laboratório prático e Professor IA Treinado dedicado.
                </p>
                <Badge variant="outline" className="text-xs text-indigo-300 border-indigo-800">
                  {lessons.length} aulas ativas
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1">
                {lessons.map((ls, idx) => (
                  <div
                    key={ls.id}
                    className="p-3.5 rounded-2xl bg-[#1E1B4B]/30 border border-indigo-950 hover:border-indigo-800/80 transition-all flex items-start gap-3"
                  >
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0"
                      style={{ backgroundColor: accentColor }}
                    >
                      {ls.posicao || idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {ls.id_da_aula && (
                          <span className="text-[10px] font-mono text-indigo-400">
                            #{ls.id_da_aula}
                          </span>
                        )}
                        <h4 className="text-xs font-bold text-white truncate">{ls.title}</h4>
                      </div>
                      <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                        {ls.description ||
                          'Aula prática com metodologia Conectinove e Professor IA.'}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[10px] text-neutral-500">
                        <span>{ls.duration_minutes || 15} min</span>
                        <span>·</span>
                        <span className="text-emerald-400 font-semibold">
                          IA: {ls.professor_ia || 'TREINADO'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* Seção 3.1: Scripts e Templates Prontos (5 Cards + Copiar + Toast + Bio + Produtos Iniciais + Ritmo) */}
      {course && (
        <section
          id="templates"
          className="py-16 px-4 sm:px-8 bg-[#0D091B] border-b border-indigo-950/60"
        >
          <div className="max-w-5xl mx-auto">
            <CourseTemplatesView course={course} accentColor={accentColor} />
          </div>
        </section>
      )}

      {/* Seção 3.2: Fórum de Discussão (Chips, Busca, Composer em course_forum_threads) */}
      {course && (
        <section id="forum" className="py-16 px-4 sm:px-8 border-b border-indigo-950/60">
          <div className="max-w-5xl mx-auto">
            <CourseForumView
              courseId={course.id}
              courseTitle={course.title}
              accentColor={accentColor}
              isEnrolled={isUserEnrolled}
              isAdmin={isUserAdmin}
            />
          </div>
        </section>
      )}

      {/* Seção 3.3: Avaliações dos Alunos (Estrelas, Barras 5★..1★) */}
      <section
        id="avaliacoes"
        className="py-16 px-4 sm:px-8 bg-[#0D091B] border-b border-indigo-950/60"
      >
        <div className="max-w-5xl mx-auto">
          <CourseReviewsSection
            courseId={course?.id}
            courseTitle={course?.title}
            instructorName={course?.instructor_name || 'Instrutor MudarCurso'}
            instructorId={course?.id}
            isEnrolled={isUserEnrolled}
            isAdmin={isUserAdmin}
            accentColor={accentColor}
          />
        </div>
      </section>

      {/* Seção 4: Enquete Interativa da Turma (Grava em poll_votes) */}
      {pollConfig.enabled && (
        <section className="py-16 px-4 sm:px-8 bg-[#0D091B] border-b border-indigo-950/60">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950 text-indigo-300 border border-indigo-800 text-xs font-bold">
                <Vote className="w-3.5 h-3.5" />
                <span>{pollConfig.title || 'Enquete Oficial'}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white">{pollConfig.question}</h2>
              <p className="text-xs text-neutral-400">
                Participe da votação da turma. Total de votos computados: {totalPollVotes}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {pollConfig.choices.map((choice) => {
                const votesCount = pollVotesMap[choice.id] || 0
                const percent =
                  totalPollVotes > 0 ? Math.round((votesCount / totalPollVotes) * 100) : 0
                const isSelected = selectedPollOption === choice.id

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={isVoting}
                    onClick={() => handleVotePoll(choice.id, choice.text)}
                    className={`w-full p-4 rounded-2xl border text-left transition-all relative overflow-hidden group ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-950/80 shadow-md ring-2 ring-indigo-500/40'
                        : 'border-indigo-950 bg-[#1E1B4B]/40 hover:border-indigo-800 hover:bg-[#1E1B4B]/70'
                    }`}
                  >
                    {/* Barra de progresso do percentual de votos */}
                    <div
                      className="absolute left-0 top-0 bottom-0 bg-indigo-600/20 rounded-2xl transition-all duration-500 pointer-events-none"
                      style={{ width: `${percent}%` }}
                    />

                    <div className="relative z-10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'border-indigo-400 bg-indigo-600 text-white'
                              : 'border-neutral-600 group-hover:border-indigo-400'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3" />}
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-white">
                          {choice.text}
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-bold text-indigo-300">{percent}%</span>
                        <span className="text-[10px] text-neutral-500 ml-1.5">
                          ({votesCount} votos)
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>

            {hasVoted && (
              <p className="text-center text-xs text-emerald-400 font-semibold pt-1">
                ✓ Seu voto foi registrado e computado em poll_votes!
              </p>
            )}
          </div>
        </section>
      )}

      {/* Seção 5: Formulário de Inscrição Oficial (Grava em checkout_leads) */}
      {formConfig.enabled && (
        <section id="inscricao" className="py-16 px-4 sm:px-8 border-b border-indigo-950/60">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <Badge className="bg-pink-950 text-pink-300 border border-pink-800 text-xs font-bold">
                Garantir Acesso Oficial
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                {formConfig.title || 'Inscrição & Matrícula no Curso'}
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400">
                {formConfig.description ||
                  'Garanta sua vaga com acesso completo às aulas, materiais e certificado oficial por R$ 497,00.'}
              </p>
              <div className="pt-2">
                <Link
                  to={`/matricula/serpro?curso=${encodeURIComponent(course?.slug || course?.id || effectiveSlug)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white font-black text-xs sm:text-sm shadow-xl transition-all"
                >
                  <Lock className="w-4 h-4" />
                  <span>Matricule-se Agora por R$ 497 (PIX, Cartão ou Boleto)</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {formSubmitted ? (
              <div className="p-8 rounded-3xl bg-[#1E1B4B]/80 border border-emerald-500/50 text-center space-y-4 animate-in zoom-in-95 duration-200">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-white">Inscrição Confirmada!</h3>
                <p className="text-xs text-neutral-300 max-w-md mx-auto">
                  Parabéns! Seus dados foram cadastrados na Comunidade MudarCurso. Você já pode
                  acessar a Sala de Aula e iniciar a aula 1.
                </p>
                <Link
                  to="/comunidade/sala-de-aula"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Acessar Sala de Aula Agora</span>
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitLead}
                className="p-6 sm:p-8 rounded-3xl bg-[#1E1B4B]/50 border border-indigo-900/60 space-y-4 shadow-xl backdrop-blur-md"
              >
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-300">Nome Completo *</label>
                  <Input
                    required
                    value={formData.nome || ''}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                    placeholder="Ex: Maria da Silva"
                    className="h-10 text-xs bg-[#0F0B1F]/80 border-indigo-950 text-white rounded-xl focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-neutral-300">E-mail Principal *</label>
                    <Input
                      type="email"
                      required
                      value={formData.email || ''}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="maria@email.com"
                      className="h-10 text-xs bg-[#0F0B1F]/80 border-indigo-950 text-white rounded-xl focus:border-indigo-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-neutral-300">WhatsApp com DDD</label>
                    <Input
                      value={formData.whatsapp || ''}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      placeholder="(11) 98765-4321"
                      className="h-10 text-xs bg-[#0F0B1F]/80 border-indigo-950 text-white rounded-xl focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-neutral-300">
                    Qual o seu principal objetivo com o Microsoft Word?
                  </label>
                  <select
                    value={formData.motivo || ''}
                    onChange={(e) => setFormData({ ...formData, motivo: e.target.value })}
                    className="w-full h-10 text-xs bg-[#0F0B1F]/80 border border-indigo-950 text-white rounded-xl px-3 focus:border-indigo-500"
                  >
                    <option value="">Selecione uma opção...</option>
                    <option value="Conquistar novo emprego">Conquistar novo emprego</option>
                    <option value="Melhorar no trabalho atual">Melhorar no trabalho atual</option>
                    <option value="Provas e Concursos Públicos">Provas e Concursos Públicos</option>
                    <option value="Trabalhos acadêmicos e TCC">Trabalhos acadêmicos e TCC</option>
                    <option value="Outro">Outro</option>
                  </select>
                </div>

                <Button
                  type="submit"
                  disabled={isSubmittingForm}
                  className="w-full h-12 text-sm font-bold text-white rounded-xl shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.01]"
                  style={{ backgroundColor: accentColor }}
                >
                  {isSubmittingForm
                    ? 'Registrando...'
                    : formConfig.button_text || 'Confirmar Minha Inscrição'}
                </Button>

                <p className="text-[11px] text-neutral-500 text-center flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Seus dados estão protegidos. Sem spam, apenas acesso ao curso.</span>
                </p>
              </form>
            )}
          </div>
        </section>
      )}

      {/* Seção 5.5: Séries Temáticas Vinculadas ao Curso */}
      {linkedSeries.length > 0 && (
        <section className="py-16 px-4 sm:px-8 border-b border-indigo-950/60 bg-[#0F0B1F]">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="text-center space-y-2">
              <Badge className="bg-purple-950 text-purple-300 border border-purple-800 text-xs font-bold">
                Coleções Complementares
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-black text-white">
                Séries Temáticas Recomendadas
              </h2>
              <p className="text-xs sm:text-sm text-neutral-400">
                Aprofunde seus conhecimentos com artigos curados vinculados a esta formação.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {linkedSeries.map((s) => (
                <div
                  key={s.id}
                  className="p-5 rounded-3xl bg-[#1E1B4B]/60 border border-indigo-900/60 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-purple-300 uppercase tracking-wide">
                      {s.badge || 'SÉRIE RECOMENDADA'}
                    </span>
                    <Link
                      to="/series"
                      className="text-xs font-bold text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <span>Ver série</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                  <h3 className="text-base font-bold text-white">{s.title}</h3>
                  <p className="text-xs text-neutral-300 line-clamp-2">{s.subtitle}</p>
                  <div className="text-[11px] text-neutral-400 font-semibold">
                    {s.articles?.length || 0} artigos curados
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Seção 6: Perguntas Frequentes (FAQ) */}
      <section className="py-16 px-4 sm:px-8 border-b border-indigo-950/60">
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <Badge className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-xs font-bold">
              Tire Suas Dúvidas
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-black text-white">Perguntas Frequentes</h2>
          </div>

          <div className="space-y-3">
            {faqItems.map((faq, idx) => {
              const isExpanded = expandedFaqIndex === idx
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-indigo-950 bg-[#1E1B4B]/30 overflow-hidden transition"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedFaqIndex(isExpanded ? null : idx)}
                    className="w-full p-4 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-white hover:text-indigo-300 transition"
                  >
                    <span>{faq.q}</span>
                    <ChevronRight
                      className={`w-4 h-4 text-neutral-400 transition-transform ${
                        isExpanded ? 'rotate-90 text-indigo-400' : ''
                      }`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="px-4 pb-4 pt-1 text-xs text-neutral-300 leading-relaxed border-t border-indigo-950/60 bg-[#0F0B1F]/30">
                      {faq.a}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Modal Oficial de Visualização e Download do Certificado */}
      <CourseCertificateModal
        open={isCertificateModalOpen}
        onClose={() => setIsCertificateModalOpen(false)}
        certificate={existingCertificate}
      />

      {/* Faixa de Newsletter e Popup de Saída */}
      <NewsletterBand />
      <ExitIntentPopup />

      {/* Modal IA Master com Preview Editável na Landing Pública */}
      {canEditAdvanced && (
        <IaMasterAssistantModal
          open={isIaMasterOpen}
          onOpenChange={setIsIaMasterOpen}
          contextType="landing_copy"
          initialContext={course?.title || heroTitle}
          currentContent={`Título: ${heroTitle}\nSubtítulo: ${heroSubtitle}\nPreço: ${priceDisplay}\nDestaques:\n${highlights.map((h) => `- ${h}`).join('\n')}`}
          title="IA Master · Otimizar Página de Vendas"
          description="Aprimore os textos da página pública deste curso. Edite livremente antes de aplicar no banco de dados."
          onApply={async (refined) => {
            try {
              setIsSavingCustomization(true)
              const lines = refined.split('\n').filter((l) => l.trim().length > 0)
              const firstLine = lines[0] ? lines[0].replace(/^[#*🚀👉✨]+\s*/, '').trim() : ''
              const bulletHighlights = lines
                .filter((l) => /^[-•*]/.test(l.trim()))
                .map((l) => l.replace(/^[-•*]\s*/, '').trim())
                .filter((l) => l.length > 5)

              const restText = lines
                .filter((l) => !/^[-•*]/.test(l.trim()) && l !== lines[0])
                .join(' ')
                .trim()

              const updatedLp: CourseLandingPageConfig = {
                ...(customization?.landing_page_config || {}),
                hero_title: firstLine && firstLine.length < 90 ? firstLine : heroTitle,
                hero_subtitle: restText ? restText.slice(0, 320) : heroSubtitle,
                highlights: bulletHighlights.length > 0 ? bulletHighlights.slice(0, 6) : highlights,
              }

              const updated = await saveCourseCustomization(effectiveSlug, {
                landing_page_config: updatedLp,
              })
              setCustomization(updated)
              toast({
                title: 'Landing Page personalizada e salva!',
                description: 'Os textos foram sincronizados com o banco de dados.',
              })
            } catch (err: any) {
              toast({
                title: 'Erro ao salvar customização da landing',
                description: err?.message,
                variant: 'destructive',
              })
            } finally {
              setIsSavingCustomization(false)
            }
          }}
        />
      )}

      {/* Rodapé da Landing */}
      <footer className="py-8 px-4 sm:px-8 text-center text-xs text-neutral-500 border-t border-indigo-950 space-y-2">
        <p className="font-bold text-neutral-400">
          Comunidade MudarCurso · Plataforma de Ensino com IA e Metodologia Conectinove
        </p>
        <p className="text-[11px]">
          Trilha Informática · Microsoft Word (40 Aulas Práticas) · Certificado Oficial &
          Carteirinha
        </p>
      </footer>
    </div>
  )
}

export default CoursePublicLandingView
