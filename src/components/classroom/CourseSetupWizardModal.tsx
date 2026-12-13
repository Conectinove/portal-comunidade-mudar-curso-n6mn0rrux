/**
 * Wizard de Configuração do Curso (3 etapas):
 * 1. Nome do Curso (título, slug & visual)  2. Configuração (certificado, carteirinha & onboarding)
 * 3. Landing Page Avançada (hero, destaques, formulário, enquete & FAQ)
 * Cada seção da landing tem controle próprio de gerar/regenerar copy com IA
 * (CourseWizardAi, reusando o endpoint turbo-ai do portal), gated por canCreateContent.
 */
import React, { useState, useEffect } from 'react'
import {
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  BookOpen,
  Globe,
  Award,
  CreditCard,
  UserCheck,
  Plus,
  Trash2,
  HelpCircle,
  Vote,
  FileText,
  Eye,
  Save,
  CheckCircle2,
  ExternalLink,
  Info,
  Wand2,
  Edit3,
  AlertTriangle,
} from 'lucide-react'
import { IaMasterAssistantModal } from '@/components/common/IaMasterAssistantModal'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import type {
  CourseRecord,
  CourseLandingPageConfig,
  CourseOnboardingConfig,
  CourseCertificateTemplate,
  CourseIdCardTemplate,
  MagicAuthorBlock,
  CourseLandingFormField,
} from '@/types/community'
import { getCourseCustomization, saveCourseCustomization } from '@/services/community'
import { DEFAULT_LANDING_CONFIG } from '@/services/landingPages'
import type { LandingPageRecord, LandingPageConfig } from '@/types/landingPages'
import { useAuth } from '@/contexts/AuthContext'
import { canCreateContent } from '@/lib/embedPermissions'
import {
  WizardAiButton,
  generateWizardSectionCopy,
  parseHighlights,
  slugifyTitle,
  titleKeywords,
  deriveDefaultDescription,
  stripMarkdown,
  type WizardAiSection,
} from './CourseWizardAi'
import pb from '@/lib/pocketbase/client'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'

export interface CourseSetupWizardModalProps {
  open: boolean
  courseSlug?: string
  courseId?: string
  initialCourse?: CourseRecord | null
  onClose: () => void
  onSaved?: (course: CourseRecord) => void
  /** Quem pode criar conteúdo vê os controles de IA por seção (padrão: detectado do usuário logado). */
  canUseAi?: boolean
  /** Etapa inicial (ex.: 3 quando aberto pelo botão Editar da lista de landings). */
  initialStep?: 1 | 2 | 3
  /** Registro de landing_pages a pré-carregar (modo edição da lista de landings salvos). */
  initialLanding?: LandingPageRecord | null
}

const TRACK_PRESETS = [
  {
    id: 'informatica',
    name: 'Informática / Tecnologia',
    accent: '#6366f1',
    font: 'Inter',
    cover: 'https://img.usecurling.com/p/1280/720?q=microsoft%20word%20document%20office',
  },
  {
    id: 'marketing',
    name: 'Marketing & Vendas',
    accent: '#ec4899',
    font: 'Poppins',
    cover: 'https://img.usecurling.com/p/1280/720?q=marketing%20strategy%20laptop',
  },
  {
    id: 'redacao',
    name: 'Redação / Comunicação',
    accent: '#f59e0b',
    font: 'Lato',
    cover: 'https://img.usecurling.com/p/1280/720?q=writing%20notebook%20pen',
  },
  {
    id: 'concursos',
    name: 'Concursos & Carreiras',
    accent: '#0ea5e9',
    font: 'Montserrat',
    cover: 'https://img.usecurling.com/p/1280/720?q=study%20books%20library',
  },
]

export const CourseSetupWizardModal: React.FC<CourseSetupWizardModalProps> = ({
  open,
  courseSlug,
  courseId,
  initialCourse,
  onClose,
  onSaved,
  canUseAi,
  initialStep,
  initialLanding,
}) => {
  const { user } = useAuth()
  const canAi = canUseAi ?? canCreateContent(user?.role)
  // Quando aberto pelo botão Editar da lista de landings salvos, começa na etapa 3.
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(initialStep ?? 1)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)

  // Etapa 1: Nome do Curso e Identidade
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState(courseSlug ?? '')
  // Slug digitado/ajustado à mão deixa de acompanhar o nome automaticamente
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(courseSlug))
  const [description, setDescription] = useState('')
  const [accentColor, setAccentColor] = useState('#6366f1')
  const [fontFamily, setFontFamily] = useState('Inter')
  const [courseCover, setCourseCover] = useState('')
  const [resolvedCourseId, setResolvedCourseId] = useState<string | null>(courseId || null)

  // Etapa 2: Configuração do Curso (Certificado, Carteirinha, Onboarding)
  const [certCargaHoraria, setCertCargaHoraria] = useState(10)
  const [certTitleText, setCertTitleText] = useState('CERTIFICADO DE CONCLUSÃO')
  const [certInstituteName, setCertInstituteName] = useState('COMUNIDADE MUDARCURSO · PLANNER 360')
  const [certCompletionText, setCertCompletionText] = useState(
    'concluiu com êxito todas as 40 aulas práticas do Curso de Microsoft Word, totalizando 10 horas de carga horária prática.',
  )
  const [certColorPreset, setCertColorPreset] = useState<
    'roxo-rosa' | 'violeta' | 'dourado' | 'azul'
  >('roxo-rosa')

  const [idcardMatriculaPrefix, setIdcardMatriculaPrefix] = useState('MC-WORD')
  const [idcardTurmaName, setIdcardTurmaName] = useState('Turma Word 2026 - Oficial')
  const [idcardProgramName, setIdcardProgramName] = useState('Comunidade MudarCurso')
  const [idcardSubtitle, setIdcardSubtitle] = useState('Microsoft Word · Aluno Oficial')
  const [idcardColorPreset, setIdcardColorPreset] = useState<
    'roxo-rosa' | 'violeta' | 'dourado' | 'azul'
  >('roxo-rosa')

  const [onboardingWelcomeTitle, setOnboardingWelcomeTitle] = useState(
    'Boas-vindas ao Curso de Microsoft Word!',
  )
  const [onboardingWelcomeText, setOnboardingWelcomeText] = useState(
    'Sua jornada para dominar o editor de textos mais usado do mundo começa agora.',
  )
  const [onboardingSteps, setOnboardingSteps] = useState<
    Array<{ step: number; title: string; desc: string }>
  >([
    {
      step: 1,
      title: 'Conheça seu cronograma de 40 aulas',
      desc: 'Revise os temas desde a navegação até macros VBA.',
    },
    {
      step: 2,
      title: 'Ative seu Professor IA Treinado',
      desc: 'Tire dúvidas direto em cada aula com inteligência artificial.',
    },
    {
      step: 3,
      title: 'Complete os laboratórios práticos',
      desc: 'Crie documentos profissionais e monte seu portfólio.',
    },
    {
      step: 4,
      title: 'Emita seu certificado e carteirinha',
      desc: 'Comprove suas novas habilidades para o mercado.',
    },
  ])

  // Etapa 3: Landing Page Avançada
  const [landingHeroTitle, setLandingHeroTitle] = useState(
    'Domine o Microsoft Word do Zero ao Avançado',
  )
  const [landingHeroSubtitle, setLandingHeroSubtitle] = useState(
    'Curso completo com 40 aulas práticas, Professor IA Treinado, certificado oficial e carteirinha digital.',
  )
  const [landingCtaText, setLandingCtaText] = useState('Quero me inscrever agora')
  const [landingPriceDisplay, setLandingPriceDisplay] = useState('100% Gratuito na Comunidade')
  const [landingHighlights, setLandingHighlights] = useState<string[]>([
    '40 Aulas completas com cronograma passo a passo',
    'Professor IA Treinado disponível 24 horas',
    'Certificado de conclusão oficial de 10 horas',
    'Carteirinha digital de estudante inclusa',
    'Laboratórios práticos com templates reais do Word',
  ])
  const [newHighlightInput, setNewHighlightInput] = useState('')

  // Formulário na Landing
  const [formEnabled, setFormEnabled] = useState(true)
  const [formTitle, setFormTitle] = useState('Formulário de Inscrição no Curso')
  const [formDesc, setFormDesc] = useState(
    'Preencha seus dados para garantir acesso imediato às 40 aulas do Microsoft Word.',
  )
  const [formButtonText, setFormButtonText] = useState('Confirmar Minha Inscrição')
  const [formFields, setFormFields] = useState<CourseLandingFormField[]>([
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
      label: 'Qual seu principal objetivo com o Word?',
      field_type: 'choice',
      choices: [
        'Conquistar novo emprego',
        'Melhorar no trabalho atual',
        'Apresentação acadêmica',
        'Outro',
      ],
      required: false,
    },
  ])

  // Enquete na Landing
  const [pollEnabled, setPollEnabled] = useState(true)
  const [pollTitle, setPollTitle] = useState('Enquete Oficial da Turma')
  const [pollQuestion, setPollQuestion] = useState(
    'Qual recurso do Microsoft Word você tem mais interesse em aprender?',
  )
  const [pollChoices, setPollChoices] = useState<Array<{ id: string; text: string }>>([
    { id: 'estilos', text: 'Estilos, Layout e Formatação Avançada' },
    { id: 'mala_direta', text: 'Mala Direta para Impressão e E-mail' },
    { id: 'formularios_vba', text: 'Formulários Automatizados & Macros VBA' },
    { id: 'tabelas_indices', text: 'Tabelas, Sumários e Documentos Oficiais' },
  ])

  // FAQ na Landing
  const [faqItems, setFaqItems] = useState<Array<{ q: string; a: string }>>([
    {
      q: 'Preciso ter o Microsoft Word instalado?',
      a: 'Recomendamos ter o Word no computador (versão 2016, 2019, 365 ou online) para praticar os laboratórios.',
    },
    {
      q: 'O curso oferece certificado oficial?',
      a: 'Sim! Ao concluir as 40 aulas e avaliações você emite seu certificado com QR Code de validação.',
    },
    {
      q: 'Como funciona o Professor IA?',
      a: 'Todas as aulas contam com Professor IA treinado para responder dúvidas específicas de cada comando e corrigir seus exercícios.',
    },
  ])

  // Blocos MagicAuthor opcionais na landing
  const [magicBlocks, setMagicBlocks] = useState<MagicAuthorBlock[]>([])

  // Rascunho REAL da landing (coleção landing_pages, vinculada ao curso)
  // Pré-carga do modo edição (botão Editar da lista de landings salvos).
  const [savedLandingId, setSavedLandingId] = useState<string | null>(initialLanding?.id ?? null)
  const [savedLandingSlug, setSavedLandingSlug] = useState<string | null>(
    initialLanding?.slug ?? null,
  )
  const [savedLandingStatus, setSavedLandingStatus] = useState<'rascunho' | 'publicada' | null>(
    initialLanding?.status ?? null,
  )
  const [isSavingLanding, setIsSavingLanding] = useState(false)

  // Modal IA Master (gerador global da etapa 3)
  const [isIaMasterOpen, setIsIaMasterOpen] = useState(false)

  // ---------- Consistência nome × slug × descrição ----------
  // Quando o modal é aberto com courseSlug (ex.: modal de aula), o slug é FIXO
  // no slug REAL do curso da aula — não deriva do nome nem é editável.
  const isSlugLocked = Boolean(courseSlug?.trim() ?? '')
  const slugSuggestion = slugifyTitle(title)
  const slugDiverged =
    !isSlugLocked &&
    Boolean(title.trim()) &&
    Boolean(slugSuggestion) &&
    slug.trim() !== slugSuggestion &&
    currentStep === 1
  const titleKeys = titleKeywords(title)
  const descDiverged =
    titleKeys.length > 0 &&
    description.trim().length > 20 &&
    !titleKeys.some((k) => description.toLowerCase().includes(k))

  const applySlugSuggestion = () => {
    if (isSlugLocked) return
    setSlug(slugSuggestion)
    setSlugManuallyEdited(false)
    toast({
      title: 'Slug alinhado ao nome do curso',
      description: `Agora a rota é /cursos/${slugSuggestion}.`,
    })
  }

  const applyDerivedDescription = () => {
    setDescription(deriveDefaultDescription(title.trim()))
    toast({
      title: 'Descrição atualizada a partir do nome do curso',
      description: 'Revise o texto — você pode editá-lo livremente ou gerar novamente com IA.',
    })
  }

  // ---------- IA por seção (Etapa 3 e campos de texto das etapas 1 e 2) ----------
  const aiCtx = { courseTitle: title || 'Curso Prático', description }
  // ---------- Carregar dados existentes ----------
  useEffect(() => {
    if (!open) return
    let isMounted = true

    const loadData = async () => {
      setIsLoading(true)
      try {
        // Sem slug conhecido, NÃO cai mais no 'microsoft-word' (bug: herdava o
        // slug de exemplo e travava o wizard no curso errado).
        const effectiveSlug = slug || courseSlug || ''

        // Modo edição pela lista de landings salvos: preenche a etapa 3 com o
        // registro clicado (sem depender de buscar por slug/curso).
        if (initialLanding) {
          if (isMounted) {
            // Upsert no MESMO registro clicado na lista de landings
            setSavedLandingId(initialLanding.id)
            setSavedLandingSlug(initialLanding.slug)
            setSavedLandingStatus(initialLanding.status)
            const lpCfg = initialLanding.config
            if (lpCfg) {
              if (lpCfg.hero?.headline) setLandingHeroTitle(stripMarkdown(lpCfg.hero.headline))
              if (lpCfg.hero?.subheadline)
                setLandingHeroSubtitle(stripMarkdown(lpCfg.hero.subheadline))
              if (lpCfg.hero?.cta_text) setLandingCtaText(stripMarkdown(lpCfg.hero.cta_text))
              if (lpCfg.pagamento?.price_display)
                setLandingPriceDisplay(stripMarkdown(lpCfg.pagamento.price_display))
              if (Array.isArray(lpCfg.visual?.benefits) && lpCfg.visual.benefits.length > 0) {
                setLandingHighlights(
                  lpCfg.visual.benefits.map((b) => stripMarkdown(b.title)).filter(Boolean),
                )
              }
              if (lpCfg.leads) {
                if (typeof lpCfg.visual?.show_form === 'boolean') {
                  setFormEnabled(lpCfg.visual.show_form)
                }
                if (lpCfg.leads.form_title) setFormTitle(lpCfg.leads.form_title)
                if (lpCfg.leads.form_subtitle) setFormDesc(stripMarkdown(lpCfg.leads.form_subtitle))
                if (lpCfg.leads.button_text) setFormButtonText(lpCfg.leads.button_text)
              }
            }
            if (initialLanding.curso_id) {
              setResolvedCourseId(initialLanding.curso_id)
              // Preenche título/slug/descrição do curso (etapa 1) para o Salvar
              // da etapa 3 não sobrescrever o curso com campos vazios.
              try {
                const courseRec = await pb
                  .collection('courses')
                  .getOne<CourseRecord>(initialLanding.curso_id, { requestKey: null })
                if (isMounted) {
                  setTitle(courseRec.title || '')
                  if (!isSlugLocked && courseRec.slug) setSlug(courseRec.slug)
                  setDescription(courseRec.description || '')
                }
              } catch {
                /* curso indisponível: etapa 3 ainda é editável */
              }
            }
          }
          setIsLoading(false)
          return
        }

        // 1. Buscar curso na tabela courses — primeiro por courseId (modo painel /
        //    modal de aula), depois por slug. Sem slug conhecido NÃO cai mais no
        //    'microsoft-word' (bug: herdava o slug de exemplo do wizard).
        let courseRec: CourseRecord | null = initialCourse || null
        if (!courseRec && courseId) {
          courseRec = await pb
            .collection('courses')
            .getOne<CourseRecord>(courseId, { requestKey: null })
            .catch(() => null)
        }
        if (!courseRec && effectiveSlug) {
          courseRec = await pb
            .collection('courses')
            .getFirstListItem<CourseRecord>(`slug = "${effectiveSlug}"`, { requestKey: null })
            .catch(() => null)
        }

        if (courseRec && isMounted) {
          setTitle(courseRec.title || '')
          // Slug travado (modal de aula): não sobrescrever com o slug do registro
          if (!isSlugLocked) {
            setSlug(courseRec.slug || effectiveSlug)
          }
          setDescription(courseRec.description || '')
          setAccentColor(courseRec.accent_color || '#6366f1')
          setFontFamily(courseRec.font_family || 'Inter')
          setCourseCover(courseRec.course_cover || '')
          setResolvedCourseId(courseRec.id)
        }

        // 2. Buscar customização na tabela course_customizations
        const custom = await getCourseCustomization(effectiveSlug)
        if (custom && isMounted) {
          if (custom.certificate_template) {
            const cert = custom.certificate_template
            if (cert.durationHours) setCertCargaHoraria(cert.durationHours)
            if (cert.titleText) setCertTitleText(cert.titleText)
            if (cert.instituteName) setCertInstituteName(cert.instituteName)
            if (cert.completionText) setCertCompletionText(cert.completionText)
            if (cert.colorPreset) setCertColorPreset(cert.colorPreset)
          }

          if (custom.idcard_template) {
            const idc = custom.idcard_template
            if (idc.matriculaPrefix) setIdcardMatriculaPrefix(idc.matriculaPrefix)
            if (idc.turmaName) setIdcardTurmaName(idc.turmaName)
            if (idc.programName) setIdcardProgramName(idc.programName)
            if (idc.instituteSubtitle) setIdcardSubtitle(idc.instituteSubtitle)
            if (idc.colorPreset) setIdcardColorPreset(idc.colorPreset)
          }

          if (custom.onboarding_config) {
            const onb = custom.onboarding_config
            if (onb.welcome_title) setOnboardingWelcomeTitle(onb.welcome_title)
            if (onb.welcome_text) setOnboardingWelcomeText(onb.welcome_text)
            if (Array.isArray(onb.steps) && onb.steps.length > 0) {
              setOnboardingSteps(onb.steps)
            }
          }

          if (custom.landing_page_config) {
            const lp = custom.landing_page_config
            if (lp.hero_title) setLandingHeroTitle(stripMarkdown(lp.hero_title))
            if (lp.hero_subtitle) setLandingHeroSubtitle(stripMarkdown(lp.hero_subtitle))
            if (lp.cta_text) setLandingCtaText(stripMarkdown(lp.cta_text))
            if (lp.price_display) setLandingPriceDisplay(stripMarkdown(lp.price_display))
            if (Array.isArray(lp.highlights) && lp.highlights.length > 0) {
              setLandingHighlights(lp.highlights.map((h) => stripMarkdown(h)))
            }
            if (lp.form_config) {
              setFormEnabled(lp.form_config.enabled ?? true)
              if (lp.form_config.title) setFormTitle(lp.form_config.title)
              if (lp.form_config.description) setFormDesc(stripMarkdown(lp.form_config.description))
              if (lp.form_config.button_text) setFormButtonText(lp.form_config.button_text)
              if (Array.isArray(lp.form_config.fields) && lp.form_config.fields.length > 0) {
                setFormFields(lp.form_config.fields)
              }
            }
            if (lp.poll_config) {
              setPollEnabled(lp.poll_config.enabled ?? true)
              if (lp.poll_config.title) setPollTitle(lp.poll_config.title)
              if (lp.poll_config.question) setPollQuestion(lp.poll_config.question)
              if (Array.isArray(lp.poll_config.choices) && lp.poll_config.choices.length > 0) {
                setPollChoices(lp.poll_config.choices)
              }
            }
            if (Array.isArray(lp.faq_items) && lp.faq_items.length > 0) {
              setFaqItems(lp.faq_items)
            }
            if (Array.isArray(lp.blocks)) {
              setMagicBlocks(lp.blocks)
            }
          }

          // 3. Rascunho/publicação real em landing_pages (etapa 3) — carrega por curso_id ou slug
          try {
            let lpRecord: LandingPageRecord | null = null
            const lookupCourseId = courseRec?.id || ''
            if (lookupCourseId) {
              lpRecord = await pb
                .collection('landing_pages')
                .getFirstListItem<LandingPageRecord>(`curso_id = "${lookupCourseId}"`, {
                  requestKey: null,
                })
                .catch(() => null)
            }
            if (!lpRecord) {
              lpRecord = await pb
                .collection('landing_pages')
                .getFirstListItem<LandingPageRecord>(`slug = "${effectiveSlug}"`, {
                  requestKey: null,
                })
                .catch(() => null)
            }
            if (lpRecord && isMounted) {
              setSavedLandingId(lpRecord.id)
              setSavedLandingSlug(lpRecord.slug)
              setSavedLandingStatus(lpRecord.status)
              const lpCfg = lpRecord.config
              if (lpCfg) {
                if (lpCfg.hero?.headline) setLandingHeroTitle(stripMarkdown(lpCfg.hero.headline))
                if (lpCfg.hero?.subheadline)
                  setLandingHeroSubtitle(stripMarkdown(lpCfg.hero.subheadline))
                if (lpCfg.hero?.cta_text) setLandingCtaText(stripMarkdown(lpCfg.hero.cta_text))
                if (lpCfg.pagamento?.price_display)
                  setLandingPriceDisplay(stripMarkdown(lpCfg.pagamento.price_display))
                if (Array.isArray(lpCfg.visual?.benefits) && lpCfg.visual.benefits.length > 0) {
                  setLandingHighlights(
                    lpCfg.visual.benefits
                      .map((b) => stripMarkdown(b.title))
                      .filter((t) => t.length > 0),
                  )
                }
                if (lpCfg.leads) {
                  if (typeof lpCfg.visual?.show_form === 'boolean') {
                    setFormEnabled(lpCfg.visual.show_form)
                  }
                  if (lpCfg.leads.form_title) setFormTitle(lpCfg.leads.form_title)
                  if (lpCfg.leads.form_subtitle)
                    setFormDesc(stripMarkdown(lpCfg.leads.form_subtitle))
                  if (lpCfg.leads.button_text) setFormButtonText(lpCfg.leads.button_text)
                }
              }
            }
          } catch (lpLoadErr) {
            console.warn('Erro ao carregar landing_pages do curso no wizard:', lpLoadErr)
          }
        }
      } catch (err) {
        console.warn('Erro ao carregar configurações do curso no wizard:', err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    void loadData()
    return () => {
      isMounted = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, courseSlug, initialCourse])

  if (!open) return null

  // ---------- Etapa 3: montagem da config da landing (só o que /lp/:slug sabe exibir) ----------
  const buildLandingConfig = (existing?: LandingPageConfig | null): LandingPageConfig => {
    const base = existing || DEFAULT_LANDING_CONFIG
    return {
      ...DEFAULT_LANDING_CONFIG,
      ...base,
      hero: {
        ...DEFAULT_LANDING_CONFIG.hero,
        ...(base.hero || {}),
        headline: stripMarkdown(landingHeroTitle) || title.trim() || 'Curso Prático',
        subheadline: stripMarkdown(landingHeroSubtitle),
        cta_text: stripMarkdown(landingCtaText),
      },
      leads: {
        ...DEFAULT_LANDING_CONFIG.leads,
        ...(base.leads || {}),
        form_title: formTitle,
        form_subtitle: stripMarkdown(formDesc),
        button_text: formButtonText,
        fields: formFields
          .map((f) => (f.id === 'nome' || f.id === 'email' || f.id === 'whatsapp' ? f.id : null))
          .filter((f): f is 'nome' | 'email' | 'whatsapp' => Boolean(f)),
      },
      pagamento: {
        ...DEFAULT_LANDING_CONFIG.pagamento,
        ...(base.pagamento || {}),
        price_display: stripMarkdown(landingPriceDisplay),
      },
      visual: {
        ...DEFAULT_LANDING_CONFIG.visual,
        ...(base.visual || {}),
        show_hero: true,
        show_form: formEnabled,
        show_benefits: landingHighlights.length > 0,
        benefits: landingHighlights.map((h) => ({
          icon: 'CheckCircle2',
          title: stripMarkdown(h),
          desc: '',
        })),
      },
    }
  }

  /** Cria ou atualiza o registro em landing_pages do curso atual (rascunho, exceto publish). */
  const upsertLandingDraft = async (cursoId: string | null, publish: boolean) => {
    const effectiveSlug =
      slugifyTitle(slug.trim()) ||
      slugifyTitle(title.trim()) ||
      slugifyTitle(courseSlug || '') ||
      'curso'
    const payloadNome = `Landing · ${title.trim() || 'Curso Prático'}`

    let existing: LandingPageRecord | null = null
    if (savedLandingId) {
      existing = await pb
        .collection('landing_pages')
        .getOne<LandingPageRecord>(savedLandingId, { requestKey: null })
        .catch(() => null)
    }
    if (!existing && cursoId) {
      existing = await pb
        .collection('landing_pages')
        .getFirstListItem<LandingPageRecord>(`curso_id = "${cursoId}"`, { requestKey: null })
        .catch(() => null)
    }
    if (!existing) {
      existing = await pb
        .collection('landing_pages')
        .getFirstListItem<LandingPageRecord>(`slug = "${effectiveSlug}"`, { requestKey: null })
        .catch(() => null)
    }

    if (existing) {
      const rec = await pb.collection('landing_pages').update<LandingPageRecord>(existing.id, {
        nome: payloadNome,
        curso_id: existing.curso_id || cursoId || undefined,
        status: publish ? 'publicada' : undefined,
        config: buildLandingConfig(existing.config),
      })
      setSavedLandingId(rec.id)
      setSavedLandingSlug(rec.slug)
      setSavedLandingStatus(rec.status)
      return rec
    }

    const rec = await pb.collection('landing_pages').create<LandingPageRecord>({
      nome: payloadNome,
      slug: effectiveSlug,
      tipo: 'vendas',
      curso_id: cursoId || undefined,
      status: publish ? 'publicada' : 'rascunho',
      modo_render: 'builder',
      config: buildLandingConfig(null),
    })
    setSavedLandingId(rec.id)
    setSavedLandingSlug(rec.slug)
    setSavedLandingStatus(rec.status)
    return rec
  }

  // ---------- Salvar persistindo tudo ----------
  const handleSave = async (publish = false) => {
    try {
      setIsSaving(true)
      // Slug fixo quando o modal é aberto com courseSlug (ex.: modal de aula);
      // no modo edição pela lista de landings, mantém o slug do registro.
      // Fallback final: 'curso-<timestamp>' — NUNCA mais 'microsoft-word'.
      const effectiveSlug = isSlugLocked
        ? courseSlug
        : slugifyTitle(slug.trim()) ||
          slugifyTitle(title) ||
          initialLanding?.slug ||
          `curso-${Date.now()}`

      // 1. Atualizar ou criar registro em `courses`
      let courseRecord: CourseRecord | null = null
      try {
        if (resolvedCourseId) {
          courseRecord = await pb.collection('courses').update<CourseRecord>(resolvedCourseId, {
            title: title.trim(),
            slug: effectiveSlug,
            description: description.trim(),
            accent_color: accentColor,
            font_family: fontFamily,
            course_cover: courseCover,
            active: publish ? true : undefined,
          })
        } else {
          // Tenta buscar por slug
          const found = await pb
            .collection('courses')
            .getFirstListItem<CourseRecord>(`slug = "${effectiveSlug}"`, { requestKey: null })
            .catch(() => null)
          if (found?.id) {
            courseRecord = await pb.collection('courses').update<CourseRecord>(found.id, {
              title: title.trim(),
              slug: effectiveSlug,
              description: description.trim(),
              accent_color: accentColor,
              font_family: fontFamily,
              course_cover: courseCover,
              active: publish ? true : undefined,
            })
            setResolvedCourseId(found.id)
          } else {
            courseRecord = await pb.collection('courses').create<CourseRecord>({
              title: title.trim() || 'Curso Prático',
              slug: effectiveSlug,
              description: description.trim(),
              accent_color: accentColor,
              font_family: fontFamily,
              course_cover: courseCover,
              active: true,
              price: 0,
            })
            setResolvedCourseId(courseRecord.id)
          }
        }
      } catch (courseErr) {
        console.warn('Aviso ao persistir tabela courses:', courseErr)
      }

      // 2. Montar objetos de templates e configs (copy sempre limpa, sem markdown cru)
      const certTemplate: Partial<CourseCertificateTemplate> = {
        titleText: certTitleText,
        instituteName: certInstituteName,
        programSubtitle: `Formação Profissional em ${title.trim()} · Professor IA Treinado`,
        completionText: stripMarkdown(certCompletionText),
        durationHours: Number(certCargaHoraria) || 10,
        colorPreset: certColorPreset,
        showQrCode: true,
        showScore: true,
        layoutStyle: 'gradiente',
        minPassingScore: 80,
      }

      const idcardTemplate: Partial<CourseIdCardTemplate> = {
        programName: idcardProgramName,
        instituteSubtitle: stripMarkdown(idcardSubtitle),
        matriculaPrefix: idcardMatriculaPrefix.trim().toUpperCase(),
        turmaName: idcardTurmaName,
        colorPreset: idcardColorPreset,
        showQrCode: true,
        showMatricula: true,
        showTurma: true,
        showLevel: true,
        layoutStyle: 'cartao-horizontal',
        validityText: 'Dezembro / 2027',
      }

      const onboardingConfig: CourseOnboardingConfig = {
        welcome_title: stripMarkdown(onboardingWelcomeTitle),
        welcome_text: stripMarkdown(onboardingWelcomeText),
        steps: onboardingSteps.map((st) => ({
          ...st,
          title: stripMarkdown(st.title),
          desc: stripMarkdown(st.desc),
        })),
      }

      const landingPageConfig: CourseLandingPageConfig = {
        hero_title: stripMarkdown(landingHeroTitle),
        hero_subtitle: stripMarkdown(landingHeroSubtitle),
        cta_text: stripMarkdown(landingCtaText),
        price_display: stripMarkdown(landingPriceDisplay),
        theme_mode: 'moderno',
        highlights: landingHighlights.map((h) => stripMarkdown(h)),
        form_config: {
          enabled: formEnabled,
          title: formTitle,
          description: stripMarkdown(formDesc),
          button_text: formButtonText,
          fields: formFields,
        },
        poll_config: {
          enabled: pollEnabled,
          title: pollTitle,
          question: stripMarkdown(pollQuestion),
          choices: pollChoices,
        },
        faq_items: faqItems.map((f) => ({ q: stripMarkdown(f.q), a: stripMarkdown(f.a) })),
        blocks: magicBlocks,
      }

      // 3. Persistir na tabela `course_customizations`
      await saveCourseCustomization(effectiveSlug, {
        course_id: courseRecord?.id || resolvedCourseId || undefined,
        certificate_template: certTemplate as any,
        idcard_template: idcardTemplate as any,
        onboarding_config: onboardingConfig,
        landing_page_config: landingPageConfig,
      })

      // 4. Rascunho REAL da landing (etapa 3) em landing_pages — sem sucesso falso
      if (currentStep === 3) {
        try {
          setIsSavingLanding(true)
          const lp = await upsertLandingDraft(courseRecord?.id || resolvedCourseId || null, publish)
          toast({
            title: publish ? 'Landing page publicada!' : 'Rascunho da landing salvo!',
            description: publish
              ? `A página pública /lp/${lp.slug} está no ar.`
              : `Persistido em landing_pages — visualize em /lp/${lp.slug}.`,
          })
        } catch (lpErr: any) {
          console.error('Erro ao salvar rascunho da landing:', lpErr)
          toast({
            variant: 'destructive',
            title: 'Não foi possível salvar o rascunho da landing',
            description:
              lpErr?.message ||
              'Coleção landing_pages indisponível ou slug já em uso. Tente novamente.',
          })
        } finally {
          setIsSavingLanding(false)
        }
      }

      toast({
        title: publish
          ? 'Curso publicado com sucesso!'
          : `Etapa ${currentStep} salva como rascunho!`,
        description: publish
          ? `O curso ${title} ficou ativo e a landing pública /cursos/${effectiveSlug} já mostra os textos editados.`
          : 'Tudo da etapa foi persistido de verdade (courses + course_customizations).',
      })

      if (courseRecord && onSaved) {
        onSaved(courseRecord)
      }
    } catch (err: any) {
      console.error('Erro ao salvar wizard:', err)
      toast({
        variant: 'destructive',
        title: 'Erro ao salvar configurações',
        description: err?.message || 'Verifique sua conexão e tente novamente.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  // ---------- Validação por etapa ----------
  const validateStep = (step: 1 | 2 | 3): string | null => {
    if (step === 1) {
      if (!title.trim()) {
        return 'Informe o Nome Oficial do Curso antes de avançar.'
      }
      const cleanSlug = slugifyTitle(slug)
      if (!cleanSlug) {
        return 'Informe o Slug da Rota do Curso (ex.: microsoft-word).'
      }
      if (slug.trim() !== cleanSlug) {
        return 'O slug só pode ter letras minúsculas, números e hífens (ex.: microsoft-word).'
      }
      if (cleanSlug.length > 60) {
        return 'O slug está muito longo (máximo de 60 caracteres).'
      }
    }
    if (step === 2) {
      if (!Number.isFinite(Number(certCargaHoraria)) || Number(certCargaHoraria) <= 0) {
        return 'Informe uma Carga Horária válida (em horas) para o certificado.'
      }
      if (!certCompletionText.trim()) {
        return 'Escreva o Texto de Conclusão Personalizado do certificado.'
      }
      if (!idcardMatriculaPrefix.trim()) {
        return 'Defina o Prefixo de Matrícula da Carteirinha Digital (ex.: MC-WORD).'
      }
    }
    if (step === 3) {
      if (!landingHeroTitle.trim()) {
        return 'O Título Principal da Landing é obrigatório.'
      }
      if (/[#>*]{2,}|^\s*>/m.test(landingHeroSubtitle)) {
        return 'O Subtítulo Explicativo contém markdown cru (###, ** ou >). Gere a copy com IA ou limpe o texto.'
      }
      if (!landingCtaText.trim()) {
        return 'Defina o Texto do Botão Principal (CTA) da landing.'
      }
      if (faqItems.some((f) => !f.q.trim() || !f.a.trim())) {
        return 'Todas as perguntas do FAQ precisam de pergunta e resposta preenchidas.'
      }
    }
    return null
  }

  /** Avançar etapa com validação (e salvar rascunho da etapa anterior). */
  const handleAdvance = async () => {
    const error = validateStep(currentStep)
    if (error) {
      setStepError(error)
      toast({ variant: 'destructive', title: 'Etapa incompleta', description: error })
      return
    }
    setStepError(null)
    await handleSave(false)
    setCurrentStep((prev) => Math.min(3, prev + 1) as 1 | 2 | 3)
  }

  /** Publicar: valida as 3 etapas, marca ✓ no progresso e persiste ativo. */
  const handlePublish = async () => {
    for (const step of [1, 2, 3] as const) {
      const error = validateStep(step)
      if (error) {
        setStepError(error)
        setCurrentStep(step)
        toast({ variant: 'destructive', title: `Etapa ${step} incompleta`, description: error })
        return
      }
    }
    setStepError(null)
    await handleSave(true)
    setCurrentStep(3)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto animate-in fade-in-50 duration-200">
      <div className="relative w-full max-w-4xl bg-white dark:bg-[#1E1B4B] rounded-2xl shadow-2xl border border-violet-200 dark:border-violet-900 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-violet-100 dark:border-violet-900/60 bg-gradient-to-r from-violet-50/70 via-purple-50/50 to-pink-50/30 dark:from-[#0F0B1F] dark:to-[#1E1B4B]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shadow-violet-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-neutral-900 dark:text-white">
                  Wizard de Configuração do Curso
                </h2>
                <Badge className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px]">
                  Sequência Completa
                </Badge>
              </div>
              <p className="text-xs text-neutral-500 dark:text-violet-300">
                Nome do Curso → Certificado & Carteirinha & Onboarding → Landing Page Avançada
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar wizard"
            className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de Progresso das 3 Etapas */}
        <div className="px-6 py-3 bg-neutral-50 dark:bg-[#0F0B1F]/60 border-b border-violet-100 dark:border-violet-900/40">
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {[
              {
                step: 1,
                title: '1. Nome do Curso',
                desc: 'Título, slug & visual',
                icon: BookOpen,
              },
              {
                step: 2,
                title: '2. Configuração',
                desc: 'Certificado, carteirinha & onboarding',
                icon: Award,
              },
              {
                step: 3,
                title: '3. Landing Page Avançada',
                desc: 'Construtor com forms & enquete',
                icon: Globe,
              },
            ].map((st) => {
              const isCurrent = currentStep === st.step
              const isDone = currentStep > st.step
              return (
                <button
                  key={st.step}
                  type="button"
                  onClick={() => {
                    setStepError(null)
                    setCurrentStep(st.step as 1 | 2 | 3)
                  }}
                  className={`flex items-center gap-2.5 p-2 rounded-xl text-left transition-all ${
                    isCurrent
                      ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20 font-bold'
                      : isDone
                        ? 'bg-violet-100/70 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 hover:bg-violet-200/50'
                        : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                      isCurrent
                        ? 'bg-white/20 text-white'
                        : isDone
                          ? 'bg-emerald-500 text-white'
                          : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : st.step}
                  </div>
                  <div className="min-w-0 hidden sm:block">
                    <p className="text-xs font-bold truncate leading-tight">{st.title}</p>
                    <p
                      className={`text-[10px] truncate ${
                        isCurrent
                          ? 'text-violet-100'
                          : isDone
                            ? 'text-violet-600 dark:text-violet-400'
                            : 'text-neutral-400'
                      }`}
                    >
                      {st.desc}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {isLoading && (
            <div
              className="space-y-4 motion-safe:animate-pulse"
              aria-busy="true"
              aria-live="polite"
            >
              <span className="sr-only">Carregando configurações do curso…</span>
              <div className="h-10 w-2/3 rounded-xl bg-neutral-100 dark:bg-neutral-800/60" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="h-24 rounded-2xl bg-neutral-100 dark:bg-neutral-800/60" />
                <div className="h-24 rounded-2xl bg-neutral-100 dark:bg-neutral-800/60" />
              </div>
              <SkeletonCardRows rows={3} />
            </div>
          )}

          {!isLoading && !courseId && !courseSlug && !initialCourse && (
            <EmptyState
              icon={<Sparkles className="w-6 h-6 text-violet-500" />}
              title="Nenhum curso selecionado"
              description="Abra o wizard a partir de um curso existente ou informe o curso que deseja configurar."
              className="border-dashed"
            />
          )}

          {stepError && (
            <div className="flex items-start gap-2 p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs font-semibold leading-relaxed">{stepError}</p>
            </div>
          )}

          {/* =========================================================
              ETAPA 1: NOME DO CURSO & IDENTIDADE VISUAL
              ========================================================= */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="bg-gradient-to-r from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950/40 dark:to-purple-950/20 p-4 rounded-xl border border-violet-100 dark:border-violet-800 flex items-start gap-3">
                <Info className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                <div className="text-xs text-neutral-700 dark:text-violet-200 leading-relaxed">
                  <strong>Etapa 1 de 3:</strong> Defina o nome do curso, o identificador de rota
                  (slug) e a identidade visual da trilha (paleta, tipografia e capa oficial). Esses
                  dados guiam toda a experiência da sala de aula e da landing page pública.
                </div>
              </div>

              {/* Presets de Trilha Rápida */}
              <div className="space-y-2">
                <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                  Identidade Visual por Trilha (Predefinições Oficiais):
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {TRACK_PRESETS.map((track) => {
                    const isSelected = accentColor === track.accent
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          setAccentColor(track.accent)
                          setFontFamily(track.font)
                          if (!courseCover) setCourseCover(track.cover)
                        }}
                        className={`p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/50 ring-2 ring-violet-400'
                            : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 hover:border-violet-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm"
                            style={{ backgroundColor: track.accent }}
                          />
                          <span className="text-xs font-bold text-neutral-800 dark:text-white truncate">
                            {track.name}
                          </span>
                        </div>
                        <p className="text-[10px] text-neutral-500 dark:text-neutral-400">
                          {track.accent} · Fonte {track.font}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Campos Principais */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="wizard-course-title"
                    className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                  >
                    Nome Oficial do Curso *
                  </Label>
                  <Input
                    id="wizard-course-title"
                    value={title}
                    onChange={(e) => {
                      const nextTitle = e.target.value
                      setTitle(nextTitle)
                      // Deriva o slug do nome automaticamente (a menos que o slug tenha sido editado à mão)
                      if (!slugManuallyEdited) {
                        setSlug(slugifyTitle(nextTitle))
                      }
                    }}
                    placeholder="Ex: Microsoft Word"
                    autoComplete="off"
                    className="h-10 text-sm font-semibold rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="wizard-course-slug"
                    className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                  >
                    Slug da Rota do Curso *
                  </Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-400">/cursos/</span>
                    <Input
                      id="wizard-course-slug"
                      value={slug}
                      onChange={(e) => {
                        if (isSlugLocked) return
                        setSlug(e.target.value)
                        setSlugManuallyEdited(true)
                      }}
                      placeholder="microsoft-word"
                      autoComplete="off"
                      readOnly={isSlugLocked}
                      aria-readonly={isSlugLocked}
                      title={
                        isSlugLocked
                          ? 'Slug fixo do curso (microsoft-word) — não editável neste modal'
                          : undefined
                      }
                      className={cn(
                        'h-10 text-sm font-mono rounded-xl flex-1',
                        isSlugLocked && 'cursor-not-allowed opacity-70 bg-muted',
                      )}
                    />
                  </div>
                </div>
              </div>

              {/* Aviso de divergência nome × slug */}
              {slugDiverged && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
                  <p className="text-xs leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    O slug atual <strong className="font-mono">{slug}</strong> não corresponde ao
                    nome do curso. Sugerimos <strong className="font-mono">{slugSuggestion}</strong>
                    .
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    onClick={applySlugSuggestion}
                    className="h-7 text-[11px] rounded-lg font-bold bg-amber-600 hover:bg-amber-700 text-white shrink-0"
                  >
                    Usar slug sugerido
                  </Button>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label
                    htmlFor="wizard-course-desc"
                    className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                  >
                    Descrição Curta do Curso
                  </Label>
                  {canAi && (
                    <WizardAiButton
                      compact
                      section="description"
                      ctx={aiCtx}
                      onApply={setDescription}
                      label="Descrição do curso"
                    />
                  )}
                </div>
                <Textarea
                  id="wizard-course-desc"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Domine o Microsoft Word do zero ao avançado: navegação, edição, estilos, mala direta, formulários e macros VBA com Professor IA Treinado."
                  className="rounded-xl min-h-[85px] text-xs leading-relaxed"
                />
                {/* Aviso de divergência nome × descrição */}
                {descDiverged && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200">
                    <p className="text-xs leading-relaxed flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                      A descrição atual parece falar de outro curso (não menciona{' '}
                      <strong>{titleKeys.join(', ')}</strong>).
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      onClick={applyDerivedDescription}
                      className="h-7 text-[11px] rounded-lg font-bold bg-amber-600 hover:bg-amber-700 text-white shrink-0"
                    >
                      Derivar do nome
                    </Button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Cor de Destaque (Hex)
                  </Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Cor de destaque do curso"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-10 h-10 rounded-xl cursor-pointer border border-neutral-300 dark:border-neutral-700 p-0.5"
                    />
                    <Input
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="h-10 font-mono text-xs rounded-xl"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="wizard-font"
                    className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                  >
                    Família Tipográfica
                  </Label>
                  <select
                    id="wizard-font"
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full h-10 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 text-xs font-medium"
                  >
                    <option value="Inter">Inter (Informática / Clean)</option>
                    <option value="Poppins">Poppins (Marketing / Moderna)</option>
                    <option value="Lato">Lato (Redação / Equilibrada)</option>
                    <option value="Montserrat">Montserrat (Concursos / Forte)</option>
                    <option value="Quicksand">Quicksand (Geral / Amigável)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label
                    htmlFor="wizard-cover"
                    className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                  >
                    URL da Capa Oficial
                  </Label>
                  <Input
                    id="wizard-cover"
                    value={courseCover}
                    onChange={(e) => setCourseCover(e.target.value)}
                    placeholder="https://img.usecurling.com/p/1280/720?q=..."
                    type="url"
                    className="h-10 text-xs rounded-xl"
                  />
                </div>
              </div>

              {/* Prévia da Identidade */}
              <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm overflow-hidden"
                    style={{ backgroundColor: accentColor }}
                  >
                    {courseCover ? (
                      <img
                        src={courseCover}
                        alt="Capa do curso"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      title.slice(0, 2).toUpperCase() || 'CW'
                    )}
                  </div>
                  <div>
                    <h3
                      className="text-sm font-bold text-neutral-900 dark:text-white"
                      style={{ fontFamily }}
                    >
                      {title || 'Título do Curso'}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      Rota: /cursos/{slug || 'slug-do-curso'} · Fonte: {fontFamily}
                    </p>
                  </div>
                </div>
                <Badge
                  className="font-bold text-xs text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  Identidade Ativa
                </Badge>
              </div>
            </div>
          )}

          {/* =========================================================
              ETAPA 2: CONFIGURAÇÃO DO CURSO (Certificado, Carteirinha, Onboarding)
              ========================================================= */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="bg-gradient-to-r from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950/40 dark:to-purple-950/20 p-4 rounded-xl border border-violet-100 dark:border-violet-800 flex items-start gap-3">
                <Info className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                <div className="text-xs text-neutral-700 dark:text-violet-200 leading-relaxed">
                  <strong>Etapa 2 de 3:</strong> Configure os artefatos acadêmicos que o aluno
                  conquista: o <strong>Certificado Oficial</strong> com carga horária, a{' '}
                  <strong>Carteirinha Digital</strong> com prefixo de matrícula e os{' '}
                  <strong>Passos de Onboarding</strong> de boas-vindas.
                </div>
              </div>

              {/* Sub-Card 1: Certificado */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-violet-600" />
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Certificado de Conclusão Oficial
                    </h3>
                  </div>
                  <Badge variant="outline" className="text-xs font-semibold">
                    Carga Horária: {certCargaHoraria}h
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label
                      htmlFor="cert-horas"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Carga Horária (Horas)
                    </Label>
                    <Input
                      id="cert-horas"
                      type="number"
                      min={1}
                      max={360}
                      value={certCargaHoraria}
                      onChange={(e) => setCertCargaHoraria(Number(e.target.value) || 10)}
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="cert-titulo"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Título do Documento
                    </Label>
                    <Input
                      id="cert-titulo"
                      value={certTitleText}
                      onChange={(e) => setCertTitleText(e.target.value)}
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="cert-preset"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Preset de Cores
                    </Label>
                    <select
                      id="cert-preset"
                      value={certColorPreset}
                      onChange={(e) => setCertColorPreset(e.target.value as any)}
                      className="w-full h-9 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2.5 text-xs font-medium"
                    >
                      <option value="roxo-rosa">Roxo & Rosa</option>
                      <option value="violeta">Violeta Planner 360</option>
                      <option value="dourado">Dourado Premium</option>
                      <option value="azul">Azul Serpro / Tecnológico</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <Label
                      htmlFor="cert-texto"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Texto de Conclusão Personalizado
                    </Label>
                    {canAi && (
                      <WizardAiButton
                        compact
                        section="cert_text"
                        ctx={aiCtx}
                        onApply={setCertCompletionText}
                        label="Texto do certificado"
                      />
                    )}
                  </div>
                  <Textarea
                    id="cert-texto"
                    value={certCompletionText}
                    onChange={(e) => setCertCompletionText(e.target.value)}
                    className="rounded-xl min-h-[60px] text-xs leading-relaxed"
                  />
                </div>
              </div>

              {/* Sub-Card 2: Carteirinha Digital */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Carteirinha Digital do Aluno
                    </h3>
                  </div>
                  <Badge variant="outline" className="text-xs font-semibold">
                    Prefixo: {idcardMatriculaPrefix}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label
                      htmlFor="idc-prefixo"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Prefixo de Matrícula
                    </Label>
                    <Input
                      id="idc-prefixo"
                      value={idcardMatriculaPrefix}
                      onChange={(e) => setIdcardMatriculaPrefix(e.target.value.toUpperCase())}
                      placeholder="MC-WORD"
                      className="h-9 text-xs font-mono rounded-xl uppercase"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="idc-turma"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Nome da Turma
                    </Label>
                    <Input
                      id="idc-turma"
                      value={idcardTurmaName}
                      onChange={(e) => setIdcardTurmaName(e.target.value)}
                      placeholder="Turma Word 2026 - Oficial"
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="idc-subtitulo"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Subtítulo Institucional
                    </Label>
                    <Input
                      id="idc-subtitulo"
                      value={idcardSubtitle}
                      onChange={(e) => setIdcardSubtitle(e.target.value)}
                      placeholder="Microsoft Word · Aluno Oficial"
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>
                </div>
              </div>

              {/* Sub-Card 3: Onboarding do Curso */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Passos de Onboarding de Boas-Vindas ({onboardingSteps.length})
                    </h3>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const nextStepNum = onboardingSteps.length + 1
                      setOnboardingSteps((prev) => [
                        ...prev,
                        {
                          step: nextStepNum,
                          title: `Novo Passo ${nextStepNum}`,
                          desc: 'Oriente o aluno sobre uma ação importante do curso.',
                        },
                      ])
                    }}
                    className="h-8 text-xs rounded-xl font-bold border-violet-300 text-violet-700 dark:text-violet-300"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Adicionar Passo
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label
                      htmlFor="onb-titulo"
                      className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                    >
                      Título de Boas-Vindas
                    </Label>
                    <Input
                      id="onb-titulo"
                      value={onboardingWelcomeTitle}
                      onChange={(e) => setOnboardingWelcomeTitle(e.target.value)}
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="onb-mensagem"
                        className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                      >
                        Mensagem de Abertura
                      </Label>
                      {canAi && (
                        <WizardAiButton
                          compact
                          section="onboarding_welcome"
                          ctx={aiCtx}
                          onApply={setOnboardingWelcomeText}
                          label="Mensagem de boas-vindas"
                        />
                      )}
                    </div>
                    <Input
                      id="onb-mensagem"
                      value={onboardingWelcomeText}
                      onChange={(e) => setOnboardingWelcomeText(e.target.value)}
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>
                </div>

                {/* Lista de passos editáveis */}
                <div className="space-y-2.5 pt-2">
                  {onboardingSteps.map((st, idx) => (
                    <div
                      key={st.step || idx}
                      className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700 flex items-start gap-3"
                    >
                      <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center shrink-0 mt-1">
                        {idx + 1}
                      </div>
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          value={st.title}
                          onChange={(e) => {
                            const next = [...onboardingSteps]
                            next[idx] = { ...next[idx], title: e.target.value }
                            setOnboardingSteps(next)
                          }}
                          placeholder="Título do passo"
                          aria-label={`Título do passo ${idx + 1}`}
                          className="h-8 text-xs font-bold rounded-lg"
                        />
                        <Input
                          value={st.desc}
                          onChange={(e) => {
                            const next = [...onboardingSteps]
                            next[idx] = { ...next[idx], desc: e.target.value }
                            setOnboardingSteps(next)
                          }}
                          placeholder="Descrição do passo"
                          aria-label={`Descrição do passo ${idx + 1}`}
                          className="h-8 text-xs rounded-lg"
                        />
                      </div>
                      {onboardingSteps.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setOnboardingSteps((prev) => prev.filter((_, i) => i !== idx))
                          }}
                          aria-label={`Remover passo ${idx + 1}`}
                          className="text-neutral-400 hover:text-red-600 p-1 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              ETAPA 3: LANDING PAGE AVANÇADA (Formulários + Enquete + IA por seção)
              ========================================================= */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in-50 duration-150">
              <div className="bg-gradient-to-r from-violet-50 via-purple-50 to-pink-50 dark:from-violet-950/40 dark:to-purple-950/20 p-4 rounded-xl border border-violet-100 dark:border-violet-800 flex items-start gap-3">
                <Info className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                <div className="text-xs text-neutral-700 dark:text-violet-200 leading-relaxed">
                  <strong>Etapa 3 de 3:</strong> Construa a landing page profissional do curso com
                  opção de <strong>Formulário de Inscrição/Captação</strong> (salva em
                  checkout_leads), <strong>Enquete Interativa</strong> (vota em poll_votes) e{' '}
                  <strong>Destaques & FAQ</strong>. Cada seção tem seu próprio botão de gerar copy
                  com IA (texto puro, sem markdown).
                </div>
              </div>

              {/* Barra de Edição Avançada & IA Master global */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 text-white shadow-lg shadow-violet-500/20">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-white/20 backdrop-blur-sm">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black">
                        Edição Avançada da Página de Vendas
                      </span>
                      <Badge className="bg-white/20 text-white border-white/30 text-[10px] font-bold">
                        Admin Master
                      </Badge>
                    </div>
                    <p className="text-xs text-violet-100">
                      Gere copies de alta conversão por IA em cada seção abaixo, edite inline e
                      personalize tudo do curso.
                    </p>
                  </div>
                </div>

                {canAi && (
                  <Button
                    type="button"
                    onClick={() => setIsIaMasterOpen(true)}
                    className="bg-white text-violet-700 hover:bg-violet-50 font-black text-xs h-9 px-3.5 rounded-xl shadow-md gap-1.5"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Gerar Copy com IA Master
                  </Button>
                )}
              </div>

              {/* Seção Hero */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-violet-600" />
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Cabeçalho da Landing (Hero & Apelo de Inscrição)
                    </h3>
                  </div>
                  <Badge
                    variant="outline"
                    className="text-[10px] text-violet-600 border-violet-200"
                  >
                    <Edit3 className="w-3 h-3 mr-1" /> Edição Avançada Ativa
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="lp-hero-title"
                        className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                      >
                        Título Principal da Landing
                      </Label>
                      {canAi && (
                        <WizardAiButton
                          compact
                          section="hero_title"
                          ctx={aiCtx}
                          onApply={setLandingHeroTitle}
                          label="Título da landing"
                        />
                      )}
                    </div>
                    <Input
                      id="lp-hero-title"
                      value={landingHeroTitle}
                      onChange={(e) => setLandingHeroTitle(e.target.value)}
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="lp-cta"
                        className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                      >
                        Texto do Botão Principal (CTA)
                      </Label>
                      {canAi && (
                        <WizardAiButton
                          compact
                          section="cta_text"
                          ctx={aiCtx}
                          onApply={setLandingCtaText}
                          label="Texto do botão CTA"
                        />
                      )}
                    </div>
                    <Input
                      id="lp-cta"
                      value={landingCtaText}
                      onChange={(e) => setLandingCtaText(e.target.value)}
                      className="h-9 text-xs rounded-xl"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="lp-hero-sub"
                        className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                      >
                        Subtítulo Explicativo
                      </Label>
                      {canAi && (
                        <WizardAiButton
                          compact
                          section="hero_subtitle"
                          ctx={aiCtx}
                          onApply={setLandingHeroSubtitle}
                          label="Subtítulo explicativo"
                        />
                      )}
                    </div>
                    <Textarea
                      id="lp-hero-sub"
                      value={landingHeroSubtitle}
                      onChange={(e) => setLandingHeroSubtitle(e.target.value)}
                      className="rounded-xl min-h-[60px] text-xs leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="lp-preco"
                        className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                      >
                        Texto de Preço / Oferta
                      </Label>
                      {canAi && (
                        <WizardAiButton
                          compact
                          section="price_display"
                          ctx={aiCtx}
                          onApply={setLandingPriceDisplay}
                          label="Texto de preço/oferta"
                        />
                      )}
                    </div>
                    <Input
                      id="lp-preco"
                      value={landingPriceDisplay}
                      onChange={(e) => setLandingPriceDisplay(e.target.value)}
                      placeholder="100% Gratuito na Comunidade"
                      className="h-9 text-xs rounded-xl"
                    />
                    <p className="text-[10px] text-neutral-500">
                      Ex: Gratuito, R$ 197 ou Incluso no Plano Planner 360.
                    </p>
                  </div>
                </div>

                {/* Destaques / Benefícios */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                      Destaques do Curso (Checklist visual da Landing)
                    </Label>
                    {canAi && (
                      <WizardAiButton
                        section="highlights"
                        ctx={aiCtx}
                        onApply={(t) => setLandingHighlights(parseHighlights(t))}
                        label="Gerar destaques com IA"
                      />
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {landingHighlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 text-xs"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="text-neutral-800 dark:text-neutral-200">{hl}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setLandingHighlights((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remover destaque ${idx + 1}`}
                          className="text-neutral-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Input
                      value={newHighlightInput}
                      onChange={(e) => setNewHighlightInput(e.target.value)}
                      placeholder="Adicionar novo benefício de destaque..."
                      aria-label="Novo benefício de destaque"
                      className="h-8 text-xs rounded-lg flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newHighlightInput.trim()) {
                          setLandingHighlights((prev) => [...prev, newHighlightInput.trim()])
                          setNewHighlightInput('')
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (newHighlightInput.trim()) {
                          setLandingHighlights((prev) => [...prev, newHighlightInput.trim()])
                          setNewHighlightInput('')
                        }
                      }}
                      className="h-8 text-xs rounded-lg font-bold"
                    >
                      Adicionar
                    </Button>
                  </div>
                </div>
              </div>

              {/* Construtor de Formulário na Landing */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-pink-600" />
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        Formulário de Inscrição / Captação de Leads
                      </h3>
                      <p className="text-[11px] text-neutral-500">
                        Grava inscrições reais na coleção checkout_leads
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="toggle-form" className="text-xs font-bold cursor-pointer">
                      Habilitar Formulário
                    </Label>
                    <Switch
                      id="toggle-form"
                      checked={formEnabled}
                      onCheckedChange={(val) => setFormEnabled(val)}
                    />
                  </div>
                </div>

                {formEnabled && (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1">
                        <Label
                          htmlFor="form-titulo"
                          className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                        >
                          Título do Formulário
                        </Label>
                        <Input
                          id="form-titulo"
                          value={formTitle}
                          onChange={(e) => setFormTitle(e.target.value)}
                          className="h-8 text-xs rounded-lg"
                        />
                      </div>
                      <div className="space-y-1 sm:col-span-2">
                        <Label
                          htmlFor="form-botao"
                          className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                        >
                          Texto do Botão de Envio
                        </Label>
                        <Input
                          id="form-botao"
                          value={formButtonText}
                          onChange={(e) => setFormButtonText(e.target.value)}
                          className="h-8 text-xs rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                        Campos do Formulário ({formFields.length})
                      </Label>
                      <div className="space-y-2">
                        {formFields.map((f, fIdx) => (
                          <div
                            key={f.id || fIdx}
                            className="p-3 bg-neutral-50 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300 text-[10px]">
                                {f.field_type}
                              </Badge>
                              <span className="font-bold text-neutral-900 dark:text-white">
                                {f.label}
                              </span>
                              {f.required && <span className="text-red-500 font-bold">*</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-neutral-400">
                                {f.placeholder || (f.choices ? `${f.choices.length} opções` : '')}
                              </span>
                              {formFields.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setFormFields((prev) => prev.filter((_, i) => i !== fIdx))
                                  }
                                  aria-label={`Remover campo ${f.label}`}
                                  className="text-neutral-400 hover:text-red-500 p-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const id = `campo_${Date.now()}`
                          setFormFields((prev) => [
                            ...prev,
                            {
                              id,
                              label: 'Nova Pergunta / Campo',
                              field_type: 'text',
                              required: false,
                              placeholder: 'Digite sua resposta...',
                            },
                          ])
                        }}
                        className="h-8 text-xs rounded-lg font-bold border-dashed border-violet-300 text-violet-700 dark:text-violet-300 w-full mt-1"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Adicionar Novo Campo ao Formulário
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Construtor de Enquete na Landing */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Vote className="w-5 h-5 text-indigo-600" />
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                        Enquete Interativa na Landing
                      </h3>
                      <p className="text-[11px] text-neutral-500">
                        Votos registrados em tempo real na coleção poll_votes
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="toggle-poll" className="text-xs font-bold cursor-pointer">
                      Habilitar Enquete
                    </Label>
                    <Switch
                      id="toggle-poll"
                      checked={pollEnabled}
                      onCheckedChange={(val) => setPollEnabled(val)}
                    />
                  </div>
                </div>

                {pollEnabled && (
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label
                          htmlFor="poll-titulo"
                          className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                        >
                          Título da Enquete
                        </Label>
                        <Input
                          id="poll-titulo"
                          value={pollTitle}
                          onChange={(e) => setPollTitle(e.target.value)}
                          className="h-8 text-xs rounded-lg"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <Label
                            htmlFor="poll-pergunta"
                            className="text-xs font-bold text-neutral-700 dark:text-neutral-300"
                          >
                            Pergunta da Turma
                          </Label>
                          {canAi && (
                            <WizardAiButton
                              compact
                              section="poll_question"
                              ctx={aiCtx}
                              onApply={setPollQuestion}
                              label="Pergunta da enquete"
                            />
                          )}
                        </div>
                        <Input
                          id="poll-pergunta"
                          value={pollQuestion}
                          onChange={(e) => setPollQuestion(e.target.value)}
                          className="h-8 text-xs rounded-lg font-bold"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                        Opções de Voto ({pollChoices.length})
                      </Label>
                      <div className="space-y-2">
                        {pollChoices.map((ch, cIdx) => (
                          <div key={ch.id || cIdx} className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 flex items-center justify-center font-bold text-[10px]">
                              {cIdx + 1}
                            </span>
                            <Input
                              value={ch.text}
                              onChange={(e) => {
                                const next = [...pollChoices]
                                next[cIdx] = { ...next[cIdx], text: e.target.value }
                                setPollChoices(next)
                              }}
                              aria-label={`Opção de voto ${cIdx + 1}`}
                              className="h-8 text-xs rounded-lg flex-1"
                            />
                            {pollChoices.length > 2 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPollChoices((prev) => prev.filter((_, i) => i !== cIdx))
                                }
                                aria-label={`Remover opção de voto ${cIdx + 1}`}
                                className="text-neutral-400 hover:text-red-500 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>

                      {pollChoices.length < 6 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const id = `choice_${Date.now()}`
                            setPollChoices((prev) => [
                              ...prev,
                              { id, text: `Nova Opção de Voto ${pollChoices.length + 1}` },
                            ])
                          }}
                          className="h-8 text-xs rounded-lg font-bold border-dashed border-indigo-300 text-indigo-700 dark:text-indigo-300 w-full mt-1"
                        >
                          <Plus className="w-3.5 h-3.5 mr-1" />
                          Adicionar Opção de Voto
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* FAQ da Landing */}
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HelpCircle className="w-5 h-5 text-amber-600" />
                    <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                      Perguntas Frequentes (FAQ da Landing - {faqItems.length})
                    </h3>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFaqItems((prev) => [
                        ...prev,
                        {
                          q: 'Nova pergunta frequente?',
                          a: 'Resposta explicativa com orientações sobre o curso.',
                        },
                      ])
                    }}
                    className="h-8 text-xs rounded-xl font-bold border-amber-300 text-amber-700"
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Adicionar FAQ
                  </Button>
                </div>

                <div className="space-y-3">
                  {faqItems.map((faq, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-neutral-50 dark:bg-neutral-800/50 rounded-xl border border-neutral-200 dark:border-neutral-700 space-y-2 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <Input
                          value={faq.q}
                          onChange={(e) => {
                            const next = [...faqItems]
                            next[idx] = { ...next[idx], q: e.target.value }
                            setFaqItems(next)
                          }}
                          placeholder="Pergunta"
                          aria-label={`Pergunta do FAQ ${idx + 1}`}
                          className="h-8 text-xs font-bold rounded-lg flex-1"
                        />
                        {canAi && (
                          <WizardAiButton
                            compact
                            section="faq_answer"
                            ctx={aiCtx}
                            questionHint={faq.q}
                            onApply={(t) => {
                              const next = [...faqItems]
                              next[idx] = { ...next[idx], a: t }
                              setFaqItems(next)
                            }}
                            label={`Resposta do FAQ ${idx + 1}`}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setFaqItems((prev) => prev.filter((_, i) => i !== idx))}
                          aria-label={`Remover FAQ ${idx + 1}`}
                          className="text-neutral-400 hover:text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Textarea
                        value={faq.a}
                        onChange={(e) => {
                          const next = [...faqItems]
                          next[idx] = { ...next[idx], a: e.target.value }
                          setFaqItems(next)
                        }}
                        placeholder="Resposta"
                        aria-label={`Resposta do FAQ ${idx + 1}`}
                        className="rounded-lg min-h-[50px] text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Rodapé com Navegação Sequencial & Ações de Salvar */}
        <div className="px-6 py-4 border-t border-violet-100 dark:border-violet-900/60 bg-neutral-50/80 dark:bg-[#0F0B1F] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {currentStep > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setStepError(null)
                  setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3)
                }}
                className="rounded-xl text-xs font-bold"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Voltar
              </Button>
            )}
            {savedLandingSlug ? (
              <a
                href={`/lp/${savedLandingSlug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 text-xs font-bold hover:bg-violet-50 dark:hover:bg-violet-950 transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Landing Pública</span>
                <ExternalLink className="w-3 h-3 text-neutral-400" />
              </a>
            ) : (
              <span
                title="Salve o rascunho da landing primeiro — a página pública /lp/... fica disponível aqui após salvar."
                aria-disabled="true"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-400 dark:text-neutral-600 text-xs font-bold cursor-not-allowed select-none"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver Landing Pública</span>
                <ExternalLink className="w-3 h-3 text-neutral-400" />
              </span>
            )}
            {savedLandingSlug && (
              <Badge
                variant="outline"
                className="text-[10px] font-bold rounded-lg border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-400"
              >
                {savedLandingStatus === 'publicada'
                  ? 'Landing publicada'
                  : 'Rascunho salvo em /lp/' + savedLandingSlug}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving || isSavingLanding}
              onClick={() => handleSave(false)}
              className="rounded-xl text-xs font-bold border-neutral-300 dark:border-neutral-700"
            >
              <Save className="w-3.5 h-3.5 mr-1 text-neutral-500" />
              {isSavingLanding
                ? 'Salvando landing...'
                : resolvedCourseId && currentStep === 3
                  ? 'Salvar Rascunho'
                  : resolvedCourseId
                    ? 'Salvar alterações'
                    : 'Salvar Rascunho'}
            </Button>

            {currentStep < 3 ? (
              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handleAdvance}
                className="rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white shadow-md shadow-violet-500/20"
              >
                <span>Avançar</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={isSaving}
                onClick={handlePublish}
                className="rounded-xl text-xs font-bold bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 hover:opacity-95 text-white shadow-md shadow-pink-500/20"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" />
                {isSaving
                  ? 'Publicando...'
                  : resolvedCourseId
                    ? 'Salvar alterações'
                    : 'Publicar Curso Completo'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Modal IA Master com Preview Editável (gerador global da landing) */}
      <IaMasterAssistantModal
        open={isIaMasterOpen}
        onOpenChange={setIsIaMasterOpen}
        contextType="landing_copy"
        initialContext={title || 'Curso Prático'}
        currentContent={`Título: ${landingHeroTitle}\nSubtítulo: ${landingHeroSubtitle}\nPreço: ${landingPriceDisplay}\nDestaques:\n${landingHighlights.map((h) => `- ${h}`).join('\n')}`}
        title="IA Master · Gerador de Página de Vendas"
        description="Gere uma copy irresistível para a landing page do curso. Você pode editar o texto antes de aplicar."
        onApply={(refined) => {
          // Toda copy que entra passa por limpeza de markdown (texto puro)
          const clean = stripMarkdown(refined)
          const lines = clean.split('\n').filter((l) => l.trim().length > 0)
          const firstLine = lines[0] ? lines[0].trim() : ''
          if (firstLine && firstLine.length < 80) {
            setLandingHeroTitle(firstLine)
          }

          // Procurar destaques com bullets
          const bulletHighlights = lines
            .filter((l) => /^[-•*]/.test(l.trim()))
            .map((l) => l.replace(/^[-•*]\s*/, '').trim())
            .filter((l) => l.length > 5)

          if (bulletHighlights.length > 0) {
            setLandingHighlights(bulletHighlights.slice(0, 6))
          }

          // Restante para subtítulo explicativo
          const restText = lines
            .filter((l) => !/^[-•*]/.test(l.trim()) && l !== lines[0])
            .join(' ')
            .trim()

          if (restText) {
            setLandingHeroSubtitle(restText.slice(0, 320))
          }

          toast({
            title: 'Copy aplicada na Landing Page!',
            description: 'Título, subtítulo e destaques foram atualizados com a versão editada.',
          })
        }}
      />
    </div>
  )
}
export default CourseSetupWizardModal
