import { Suspense, lazy, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus,
  Pencil,
  Palette,
  ExternalLink,
  GraduationCap,
  School,
  Wand2,
  ChevronDown,
  ChevronRight,
  LayoutTemplate,
  Map,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'

import pb from '@/lib/pocketbase/client'
import { isMasterAdmin } from '@/lib/roles'
import {
  CourseCertificateLayoutEditorModal,
  type CertificateCustomLayout,
} from '@/components/classroom/CourseCertificateLayoutEditorModal'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { lazyWithRetry } from '@/lib/lazyWithRetry'
import { useAuth } from '@/contexts/AuthContext'
import { canCreateContent } from '@/lib/embedPermissions'
import { createClassroomLessonFull } from '@/services/community'
import type { CourseRecord, ClassroomLessonRecord } from '@/types/community'
import type { LandingPageRecord } from '@/types/landingPages'

// Editor Avançado de Aula — MESMO motor da Sala de Aula (nada de segundo editor)
const LessonAdvancedEditorModal = lazyWithRetry(() =>
  import('@/components/classroom/LessonAdvancedEditorModal').then((m) => ({
    default: m.LessonAdvancedEditorModal,
  })),
)

// Wizard de Configuração do Curso — MESMO da criação (persistência já existente)
const CourseSetupWizardModal = lazyWithRetry(() =>
  import('@/components/classroom/CourseSetupWizardModal').then((m) => ({
    default: m.CourseSetupWizardModal,
  })),
)

// Mapa do Portal (FRENTE 5) — visão de conexões com dados reais
const PortalConnectionMap = lazy(() =>
  import('@/components/classroom/PortalConnectionMap').then((m) => ({
    default: m.PortalConnectionMap,
  })),
)

/**
 * Painel Admin Master em /planos-e-cursos (FRENTE 1):
 * criar novas aulas, editar aulas existentes no Editor Avançado, personalizar a
 * identidade visual do curso pelo wizard e conectar conteúdos/landings.
 * Renderizado apenas para quem pode criar conteúdo — a visão do aluno não muda.
 */
export function PlanosECursosAdminPanel() {
  const { user } = useAuth()
  const canManageCourses = canCreateContent(user?.role)
  // Editor de layout do certificado: exclusivo do admin master
  const isAdminMaster = isMasterAdmin(user)

  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [isExpanded, setIsExpanded] = useState(false)
  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [isLoadingLessons, setIsLoadingLessons] = useState(false)
  const [isCreatingLesson, setIsCreatingLesson] = useState(false)

  // Editor avançado de aula
  const [editorOpen, setEditorOpen] = useState(false)
  const [editorLesson, setEditorLesson] = useState<ClassroomLessonRecord | null>(null)

  // Wizard de configuração do curso (personalização + landing)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1)
  const [wizardLanding, setWizardLanding] = useState<LandingPageRecord | null>(null)
  const [isOpeningWizard, setIsOpeningWizard] = useState(false)
  const [showPortalMap, setShowPortalMap] = useState(false)

  // Modo de envio do certificado por curso: 'auto' (padrão) | 'manual'
  const [savingDelivery, setSavingDelivery] = useState(false)
  const [isSendingCert, setIsSendingCert] = useState(false)
  // Editor de layout do certificado (courses.custom_layout via rota admin)
  const [layoutEditorOpen, setLayoutEditorOpen] = useState(false)
  const [savedLayouts, setSavedLayouts] = useState<Record<string, CertificateCustomLayout | null>>(
    {},
  )

  const selectedCourse = courses.find((c) => c.id === selectedCourseId) || null
  const deliveryMode =
    (selectedCourse as (CourseRecord & { certificate_delivery?: string }) | null)
      ?.certificate_delivery || 'auto'

  useEffect(() => {
    let cancelled = false
    pb.collection('courses')
      .getFullList<CourseRecord>({
        sort: '-created',
        fields:
          'id,title,slug,accent_color,font_family,course_cover,is_published,price,certificate_delivery',
        requestKey: null,
      })
      .then((records) => {
        if (cancelled) return
        setCourses(records)
        if (records.length > 0) setSelectedCourseId((prev) => prev || records[0].id)
      })
      .catch(() => toast.error('Não foi possível carregar a lista de cursos.'))
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!selectedCourseId) return
    let cancelled = false
    setIsLoadingLessons(true)
    pb.collection('classroom_lessons')
      .getFullList<ClassroomLessonRecord>({
        filter: `course_id = "${selectedCourseId}"`,
        sort: 'posicao,order,created',
        requestKey: null,
      })
      .then((records) => {
        if (!cancelled) setLessons(records)
      })
      .catch(() => {
        if (!cancelled) setLessons([])
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLessons(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedCourseId])

  // Bloco (c): personalização via wizard — MESMO da criação, com o curso certo
  const openCustomizeWizard = () => {
    if (!selectedCourse) return
    setWizardLanding(null)
    setWizardStep(1)
    setWizardOpen(true)
  }

  // Bloco (d): atalho de landing — "Editar no Wizard" abre na etapa 3 com o
  // rascunho real de landing_pages do curso (sem link morto a partir de /lp/:slug).
  const handleEditLandingInWizard = async () => {
    if (!selectedCourse) return
    setIsOpeningWizard(true)
    try {
      const lp = await pb
        .collection('landing_pages')
        .getFirstListItem<LandingPageRecord>(`curso_id = "${selectedCourse.id}"`, {
          requestKey: null,
        })
        .catch(() => null)
      setWizardLanding(lp)
      setWizardStep(3)
      setWizardOpen(true)
    } finally {
      setIsOpeningWizard(false)
    }
  }

  // Bloco (a): nova aula → cria o registro e abre o Editor Avançado em cima dele
  const handleCreateLesson = async () => {
    if (!selectedCourse) return
    setIsCreatingLesson(true)
    try {
      const nextOrder = lessons.reduce((max, l) => Math.max(max, l.order || 0), 0) + 1
      const created = await createClassroomLessonFull({
        course_id: selectedCourse.id,
        title: 'Nova aula',
        description: '',
        duration_minutes: 15,
        track: 'Informática',
        order: nextOrder,
        published: true,
        video_url: '',
        material_url: '',
        content: '',
      })
      setLessons((prev) => [...prev, created])
      setEditorLesson(created)
      setEditorOpen(true)
      toast.success(
        `Aula criada e publicada em "${selectedCourse.title}". Já está visível no cronograma.`,
      )
    } catch (err: any) {
      console.error('Erro ao criar aula:', err)
      toast.error(err?.message || 'Erro ao criar a aula.')
    } finally {
      setIsCreatingLesson(false)
    }
  }

  // Bloco (b): editor avançado salva via updateClassroomLessonFull e devolve o registro
  const handleEditorSaved = (updated: ClassroomLessonRecord) => {
    setLessons((prev) => prev.map((l) => (l.id === updated.id ? { ...l, ...updated } : l)))
  }

  // Certificado: alterna o modo de envio do curso (automático ao concluir / manual pelo admin)
  const handleToggleDelivery = async (mode: 'auto' | 'manual') => {
    if (!selectedCourse || mode === deliveryMode || savingDelivery) return
    setSavingDelivery(true)
    try {
      await pb.collection('courses').update(selectedCourse.id, { certificate_delivery: mode })
      setCourses((prev) =>
        prev.map((c) => (c.id === selectedCourse.id ? { ...c, certificate_delivery: mode } : c)),
      )
      toast.success(
        mode === 'auto'
          ? 'Certificado será enviado automaticamente ao concluir 100% do curso.'
          : 'Envio manual ativado — o certificado só sai quando você disparar.',
      )
    } catch (err: any) {
      console.error('[PlanosECursosAdminPanel] Erro ao salvar modo de envio:', err)
      toast.error(err?.message || 'Erro ao salvar o modo de envio do certificado.')
    } finally {
      setSavingDelivery(false)
    }
  }

  // Certificado: emissão manual imediata (rota admin — emite se faltar e envia o e-mail)
  const handleSendCertificate = async () => {
    if (!selectedCourse || !user?.id || isSendingCert) return
    setIsSendingCert(true)
    try {
      const res = await pb.send<{ success: boolean; email_sent?: boolean; email_error?: string }>(
        '/backend/v1/certificates/send',
        { method: 'POST', body: { user_id: user.id, course_id: selectedCourse.id } },
      )
      if (res.email_sent) {
        toast.success('Certificado emitido e e-mail enviado ao aluno!')
      } else if (res.email_error) {
        toast.warning(`Certificado emitido, mas o e-mail falhou: ${res.email_error}`)
      } else {
        toast.success('Certificado emitido!')
      }
    } catch (err: any) {
      console.error('[PlanosECursosAdminPanel] Erro no envio manual:', err)
      toast.error(err?.message || 'Erro ao emitir/enviar o certificado.')
    } finally {
      setIsSendingCert(false)
    }
  }

  // Certificado: abre o editor de layout (o modal em si carrega o layout salvo
  // do curso via GET /certificates/layout — reabrir mostra as personalizações).
  const handleOpenLayoutEditor = () => {
    setLayoutEditorOpen(true)
  }

  // Guarda de permissão — convenção do portal (canCreateContent, NÃO isAdminMaster).
  // Todos os hooks acima já rodaram: nada de early-return antes deles.
  if (!canManageCourses) return null

  return (
    <section
      aria-labelledby="pec-admin-panel-title"
      className="rounded-3xl border-2 border-violet-300/70 bg-gradient-to-br from-violet-50/80 via-white to-fuchsia-50/60 p-5 shadow-md dark:border-violet-800/50 dark:bg-card/90"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          className="flex items-center gap-2 text-left"
          aria-expanded={isExpanded}
        >
          {isExpanded ? (
            <ChevronDown className="h-5 w-5 text-violet-600" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-5 w-5 text-violet-600" aria-hidden="true" />
          )}
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
            <Wand2 className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <span>
            <h2 id="pec-admin-panel-title" className="text-base font-black text-foreground">
              Modo Admin Master — criação e edição
            </h2>
            <p className="text-xs font-semibold text-muted-foreground">
              Criar/editar aulas, personalizar o curso e conectar conteúdos direto daqui.
            </p>
          </span>
        </button>
        <span className="flex shrink-0 flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-full font-bold">
            <Link to="/instrutor/novo-curso">
              <Plus className="mr-1 h-3.5 w-3.5" /> Novo curso (wizard)
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full font-bold"
            onClick={() => setShowPortalMap((v) => !v)}
            aria-expanded={showPortalMap}
          >
            <Map className="mr-1 h-3.5 w-3.5" /> Mapa do Portal
          </Button>
        </span>
      </div>

      {showPortalMap && (
        <Suspense fallback={<p className="mt-4 text-xs text-muted-foreground">Carregando mapa…</p>}>
          <div className="mt-4">
            <PortalConnectionMap />
          </div>
        </Suspense>
      )}

      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Seleção do curso */}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="pec-admin-curso" className="text-xs font-bold">
                Curso a editar
              </Label>
              <select
                id="pec-admin-curso"
                value={selectedCourseId}
                onChange={(ev) => setSelectedCourseId(ev.target.value)}
                className="w-full rounded-full border border-input bg-background px-3 py-2 text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                    {c.is_published === false ? ' (rascunho)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                className="rounded-full font-black"
                onClick={() => void handleCreateLesson()}
                disabled={isCreatingLesson || !selectedCourse}
              >
                <Plus className="mr-1 h-3.5 w-3.5" /> Nova aula
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-full font-bold"
                onClick={openCustomizeWizard}
                disabled={!selectedCourse}
              >
                <Palette className="mr-1 h-3.5 w-3.5" /> Personalizar curso
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-full font-bold"
                onClick={() => void handleEditLandingInWizard()}
                disabled={isOpeningWizard || !selectedCourse}
              >
                <LayoutTemplate className="mr-1 h-3.5 w-3.5" />
                {isOpeningWizard ? 'Abrindo…' : 'Editar no Wizard'}
              </Button>
              <Button asChild size="sm" variant="outline" className="rounded-full font-bold">
                <Link to="/comunidade/sala-de-aula">
                  <School className="mr-1 h-3.5 w-3.5" /> Sala de Aula
                </Link>
              </Button>
              {selectedCourse?.slug && (
                <Button asChild size="sm" variant="outline" className="rounded-full font-bold">
                  <Link to={`/lp/${selectedCourse.slug}`}>
                    <ExternalLink className="mr-1 h-3.5 w-3.5" /> Ver landing
                  </Link>
                </Button>
              )}
            </div>
          </div>

          {/* Certificado: modo de envio (automático/manual) + envio manual agora */}
          <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-3 shadow-xs dark:border-violet-800/60 dark:bg-violet-950/30">
            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  Certificado do curso
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Escolha como o certificado chega ao aluno ao concluir o curso.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full font-bold"
                  variant={deliveryMode === 'auto' ? 'default' : 'outline'}
                  onClick={() => void handleToggleDelivery('auto')}
                  disabled={savingDelivery}
                  aria-pressed={deliveryMode === 'auto'}
                >
                  Envio automático
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full font-bold"
                  variant={deliveryMode === 'manual' ? 'default' : 'outline'}
                  onClick={() => void handleToggleDelivery('manual')}
                  disabled={savingDelivery}
                  aria-pressed={deliveryMode === 'manual'}
                >
                  Envio manual
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="rounded-full font-bold"
                  onClick={() => void handleSendCertificate()}
                  disabled={isSendingCert || !selectedCourse}
                  aria-label={`Emitir e enviar certificado do curso ${selectedCourse?.title || ''} agora`}
                >
                  <Send className="mr-1 h-3.5 w-3.5" />
                  {isSendingCert ? 'Enviando…' : 'Emitir certificado agora'}
                </Button>
                {isAdminMaster && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="rounded-full font-bold"
                    onClick={handleOpenLayoutEditor}
                    disabled={!selectedCourse}
                    aria-label={`Personalizar layout do certificado do curso ${selectedCourse?.title || ''}`}
                  >
                    <LayoutTemplate className="mr-1 h-3.5 w-3.5" />
                    Layout do certificado
                    {savedLayouts[selectedCourse?.id || ''] ? (
                      <Badge variant="secondary" className="ml-1.5 px-1.5 text-[10px]">
                        personalizado
                      </Badge>
                    ) : null}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Lista de aulas do curso selecionado */}
          <div className="rounded-2xl border bg-card/80 p-3 shadow-xs">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-muted-foreground">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Aulas do curso ({lessons.length}) — editar no Editor Avançado
            </p>
            {isLoading ? (
              <p className="text-xs text-muted-foreground">Carregando…</p>
            ) : isLoadingLessons ? (
              <p className="text-xs text-muted-foreground">Carregando aulas…</p>
            ) : lessons.length === 0 ? (
              <EmptyState
                icon={<GraduationCap className="h-5 w-5" />}
                title="Nenhuma aula neste curso ainda"
                description="Crie a primeira aula com o botão Nova aula — ela entra no cronograma da Sala de Aula."
                className="border-dashed"
              />
            ) : (
              <ul className="divide-y">
                {lessons.map((lesson) => (
                  <li key={lesson.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">
                      {lesson.posicao || lesson.order ? `${lesson.posicao || lesson.order}. ` : ''}
                      {lesson.title || 'Sem título'}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      {lesson.published === false && (
                        <Badge variant="secondary" className="text-[10px]">
                          rascunho
                        </Badge>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="rounded-full font-bold text-violet-600 hover:bg-violet-100 dark:hover:bg-violet-900/40"
                        onClick={() => {
                          setEditorLesson(lesson)
                          setEditorOpen(true)
                        }}
                        aria-label={`Editar aula ${lesson.title || 'sem título'} no editor avançado`}
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" /> Editar
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Editor Avançado de Aula (o mesmo da Sala de Aula) */}
      {editorOpen && (
        <Suspense fallback={null}>
          <LessonAdvancedEditorModal
            open={editorOpen}
            lesson={editorLesson}
            allLessons={lessons}
            initialTab="basico"
            onClose={() => setEditorOpen(false)}
            onSaved={handleEditorSaved}
          />
        </Suspense>
      )}

      {/* Editor de layout do certificado (courses.custom_layout via rota admin,
          reabrir mostra as personalizações salvas) */}
      {layoutEditorOpen && selectedCourse && (
        <CourseCertificateLayoutEditorModal
          open={layoutEditorOpen}
          courseId={selectedCourse.id}
          courseTitle={selectedCourse.title}
          onClose={() => setLayoutEditorOpen(false)}
          onSaved={(layout) => {
            setSavedLayouts((prev) => ({ ...prev, [selectedCourse.id]: layout }))
          }}
        />
      )}

      {/* Wizard de Configuração do Curso — o MESMO da criação, com o curso certo
          (etapa 1 = identidade/cor/fonte/capa · etapa 3 = landing) */}
      {wizardOpen && (
        <Suspense fallback={null}>
          <CourseSetupWizardModal
            open={wizardOpen}
            courseId={selectedCourse?.id}
            initialCourse={selectedCourse}
            initialStep={wizardStep}
            initialLanding={wizardLanding}
            onClose={() => {
              setWizardOpen(false)
              setWizardLanding(null)
            }}
            onSaved={(updatedCourse) => {
              setCourses((prev) =>
                prev.map((c) => (c.id === updatedCourse.id ? { ...c, ...updatedCourse } : c)),
              )
              toast.success(`Curso "${updatedCourse.title}" atualizado pelo wizard.`)
            }}
          />
        </Suspense>
      )}
    </section>
  )
}

export default PlanosECursosAdminPanel
