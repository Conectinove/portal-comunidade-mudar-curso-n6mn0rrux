import { useEffect, useMemo, useState } from 'react'
import { Plus, Sparkles, Award, Layers, PlusCircle, Compass, Share2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Confetti, LoadingState } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { recordJourneyEvent } from '@/services/studentJourneyService'
import { usePageMeta } from '@/hooks/usePageMeta'
import { cn } from '@/lib/utils'
import {
  createCertificate,
  listCertificates,
  listClassroomLessons,
  listUserLessonProgress,
  updateLessonProgress,
} from '@/services/community'
import { downloadCertificatePdf } from '@/lib/certificatePdf'
import type { ClassroomLessonRecord, LessonProgressRecord } from '@/types/community'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { LessonEditorModal } from '@/components/classroom/LessonEditorModal'
import { LessonPlayerModal } from '@/components/classroom/LessonPlayerModal'
import { LessonAdvancedEditorModal } from '@/components/classroom/LessonAdvancedEditorModal'
import { ExcelCourseLessonListView } from '@/components/classroom/ExcelCourseLessonListView'
import { ModernCourseExperience } from '@/components/classroom/ModernCourseExperience'
import { CourseTurboGeneratorModal } from '@/components/classroom/CourseTurboGeneratorModal'
import { MagicAuthorModal } from '@/components/classroom/MagicAuthorModal'
import { CourseMindMapModal } from '@/components/classroom/CourseMindMapModal'
import { LabPracticalConfigModal } from '@/components/classroom/LabPracticalConfigModal'
import { MagicCastModal } from '@/components/classroom/MagicCastModal'
import { CourseSettingsModal } from '@/components/classroom/CourseSettingsModal'
import { StandardizeCatalogModal } from '@/components/classroom/StandardizeCatalogModal'
import { listCourses } from '@/services/community'
import { CourseRecord } from '@/types/community'
import { LearningTracksView } from '@/components/classroom/LearningTracksView'
import { CoursesCatalogView } from '@/components/classroom/CoursesCatalogView'
import { StudentProfileHeader } from '@/components/community/StudentProfileHeader'
import { RoleBadge } from '@/components/common/RoleBadge'
import { AccessDenied } from '@/components/common/AccessDenied'
import { getUserPermissions } from '@/lib/roles'
import {
  listCourseModules,
  updateCourseModule,
  getCourseHeaderSettings,
  saveCourseHeaderSettings,
} from '@/services/community'
import type { CourseModuleRecord, CourseHeaderSettings } from '@/types/community'
import { DonnaExplicaWidget } from '@/components/classroom/DonnaExplicaWidget'
import { SalaDeAulaCreationModal } from '@/components/classroom/SalaDeAulaCreationModal'
import { CourseCompletionCertificateModal } from '@/components/classroom/CourseCompletionCertificateModal'
import { CourseShareModal } from '@/components/classroom/CourseShareModal'

export default function SalaDeAula() {
  const { user, refreshUser } = useAuth()
  const perms = getUserPermissions(user)
  // Permissão de edição do catálogo/aulas: admin_master e professor
  const canManageCourse = perms.canCreateContent || perms.isAdminMaster || perms.isProfessor
  const isAdmin = canManageCourse
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  usePageMeta({
    title: 'Comunidade MudarCurso — Sala de Aula & Trilhas de Aprendizagem',
    description:
      'Acesse suas aulas, módulos interativos, materiais de estudo e acompanhe seu progresso de aprendizagem na Sala de Aula MudarCurso.',
    canonicalUrl: '/comunidade/sala-de-aula',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Comunidade', path: '/comunidade' },
      { name: 'Sala de Aula', path: '/comunidade/sala-de-aula' },
    ],
  })

  // Controle de Visualização: 'tracks' (Trilhas de Aprendizagem com IA), 'modern' (Módulos), 'excel' ou 'all'
  const [viewMode, setViewMode] = useState<'tracks' | 'modern' | 'excel' | 'all'>('modern')
  const [advancedEditorOpen, setAdvancedEditorOpen] = useState(false)
  const [advancedEditorLesson, setAdvancedEditorLesson] = useState<ClassroomLessonRecord | null>(
    null,
  )
  const [advancedEditorInitialTab, setAdvancedEditorInitialTab] = useState<
    | 'basico'
    | 'ia_import'
    | 'lab'
    | 'quiz'
    | 'scorm'
    | 'links'
    | 'incorporar'
    | 'tags'
    | 'notas'
    | 'premium'
  >('incorporar')

  const [lessons, setLessons] = useState<ClassroomLessonRecord[]>([])
  const [courseModules, setCourseModules] = useState<CourseModuleRecord[]>([])
  const [headerSettings, setHeaderSettings] = useState<CourseHeaderSettings>({
    title: 'Informática Essencial',
    tagline: 'Portfólio + rotinas digitais. Domine o computador do zero!',
    highlightQuote: 'Domine o computador do zero! 💻',
    badgeProgram: '🎓 Programa Completo',
    badgeTrack: '⭐ Freelancer Digital',
    turboBadge: 'IA OFICIAL',
    totalHours: '6h',
    modulesCount: 11,
    lessonsCount: 24,
    bonusInfo: 'Acesso vitalício aos modelos em PDF e tutoriais de apoio',
    customMessage: 'Certificação inclusa reconhecida pelo mercado de trabalho',
    colorPreset: 'roxo-rosa',
    welcomeMessage:
      'Boas-vindas à Sala de Aula! Siga os módulos com constância para conquistar seu certificado.',
    requireSequentialProgress: true,
    sequentialPassingScore: 80,
  })
  const [progressList, setProgressList] = useState<LessonProgressRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [confetti, setConfetti] = useState(false)
  const [selectedCourseId, setSelectedCourseId] = useState<string>('')
  const [creationModalOpen, setCreationModalOpen] = useState(false)
  const [completionCertModalOpen, setCompletionCertModalOpen] = useState(false)
  const [shareModalOpen, setShareModalOpen] = useState(false)

  // Modais de edição e player
  const [courseSettingsModalOpen, setCourseSettingsModalOpen] = useState(false)
  const [standardizeCatalogOpen, setStandardizeCatalogOpen] = useState(false)
  const [allCourses, setAllCourses] = useState<CourseRecord[]>([])
  const [labPracticalConfigOpen, setLabPracticalConfigOpen] = useState(false)
  const [magicAuthorOpen, setMagicAuthorOpen] = useState(false)
  const [turboModalOpen, setTurboModalOpen] = useState(false)
  const [mindMapOpen, setMindMapOpen] = useState(false)
  const [magicCastOpen, setMagicCastOpen] = useState(false)
  const [editorOpen, setEditorOpen] = useState(false)
  const [lessonToEdit, setLessonToEdit] = useState<ClassroomLessonRecord | null>(null)
  const [playerOpen, setPlayerOpen] = useState(false)
  const [lessonToPlay, setLessonToPlay] = useState<ClassroomLessonRecord | null>(null)
  const [certificates, setCertificates] = useState<any[]>([])
  const [issuingTrack, setIssuingTrack] = useState<string | null>(null)

  const loadData = async () => {
    try {
      const [
        fetchedLessons,
        fetchedProgress,
        fetchedCerts,
        fetchedModules,
        fetchedHeader,
        fetchedAllCourses,
      ] = await Promise.all([
        listClassroomLessons(isAdmin),
        listUserLessonProgress(),
        listCertificates(),
        listCourseModules(),
        getCourseHeaderSettings(),
        listCourses().catch(() => []),
      ])
      setLessons(fetchedLessons)
      setProgressList(fetchedProgress)
      setCertificates(fetchedCerts)

      // Alunos comuns só veem cursos publicados (Admin Master/Professor veem todos)
      const visibleCourses = canManageCourse
        ? fetchedAllCourses
        : fetchedAllCourses.filter((c) => c.is_published !== false)
      setAllCourses(visibleCourses)

      // Determinar curso ativo inicial: query param `?curso=...`, ou Windows 11 (bitwkxar7t45g38), ou primeiro curso
      const paramCourse = searchParams.get('curso')
      const windowsCourse = visibleCourses.find(
        (c) => c.slug === 'windows-11' || c.id === 'bitwkxar7t45g38',
      )
      const initialCourse =
        visibleCourses.find((c) => c.id === paramCourse || c.slug === paramCourse) ||
        windowsCourse ||
        visibleCourses[0]

      const activeCourseId = initialCourse?.id || 'bitwkxar7t45g38'
      setSelectedCourseId(activeCourseId)

      // Filtrar módulos do curso ativo (com fallback se vazio)
      const currentCourseModules = fetchedModules
        .filter((m) => m.course === activeCourseId || (m as any).course_id === activeCourseId)
        .sort((a, b) => (a.order || 0) - (b.order || 0))

      setCourseModules(
        currentCourseModules.length > 0
          ? currentCourseModules
          : fetchedModules.filter((m) => !m.course || m.course === 'rquat03qlyrt9pz'),
      )

      if (fetchedHeader) {
        setHeaderSettings({
          ...fetchedHeader,
          title: initialCourse?.title || fetchedHeader.title,
          accent_color: initialCourse?.accent_color || fetchedHeader.accent_color,
          font_family: initialCourse?.font_family || fetchedHeader.font_family,
          totalHours: initialCourse?.duration_hours
            ? `${initialCourse.duration_hours}h`
            : fetchedHeader.totalHours,
          requireSequentialProgress:
            initialCourse?.navigation_settings?.progression_mode === 'free' ? false : true,
        })
      }

      // Auto-abrir player se houver parâmetro `?aula=` na rota
      const targetAulaId = searchParams.get('aula')
      if (targetAulaId) {
        const foundLesson = fetchedLessons.find((l) => l.id === targetAulaId)
        if (foundLesson) {
          setLessonToPlay(foundLesson)
          setPlayerOpen(true)
        }
      }
    } catch {
      toast.error('Não foi possível carregar as aulas da Sala de Aula.')
    } finally {
      setLoading(false)
    }
  }

  const handleSaveHeaderSettings = async (newSettings: CourseHeaderSettings) => {
    const saved = await saveCourseHeaderSettings(newSettings)
    setHeaderSettings(saved || newSettings)
  }

  const handleSaveModuleConectinove = async (
    moduleId: string,
    data: Partial<CourseModuleRecord>,
  ) => {
    const updated = await updateCourseModule(moduleId, data)
    setCourseModules((prev) => prev.map((m) => (m.id === moduleId ? updated : m)))
  }

  useEffect(() => {
    void loadData()
  }, [isAdmin])

  const progressMap = useMemo(() => {
    const map = new Map<string, LessonProgressRecord>()
    for (const p of progressList) {
      map.set(p.lesson, p)
    }
    return map
  }, [progressList])

  const handleStatusChange = async (
    lessonId: string,
    status: 'nao_iniciada' | 'em_andamento' | 'concluida',
  ) => {
    setUpdatingId(lessonId)
    try {
      const res = await updateLessonProgress(lessonId, status)
      setProgressList((prev) => {
        const filtered = prev.filter((item) => item.lesson !== lessonId)
        return [
          ...filtered,
          {
            id: res.progress_id,
            lesson: lessonId,
            user: user?.id || '',
            status: res.status,
            created: new Date().toISOString(),
            updated: new Date().toISOString(),
            collectionId: '',
            collectionName: 'lesson_progress',
          },
        ]
      })

      if (res.completed && res.xp_added > 0) {
        setConfetti(true)
        toast.success(`Parabéns! Aula concluída +${res.xp_added} XP 🎓`, {
          description: 'Seu nível e ranking foram atualizados!',
        })

        if (user?.id) {
          void recordJourneyEvent({
            person_id: user.id,
            course_id: selectedCourseId,
            event_type: 'lesson_completed',
            channel: 'site',
            status: 'completed',
            metadata: { lesson_id: lessonId, xp_earned: res.xp_added },
          })
        }

        await refreshUser()
      } else if (status === 'em_andamento') {
        if (user?.id) {
          void recordJourneyEvent({
            person_id: user.id,
            course_id: selectedCourseId,
            event_type: 'lesson_started',
            channel: 'site',
            metadata: { lesson_id: lessonId },
          })
        }
        toast.info('Aula iniciada! Bons estudos e mantenha o foco 🎯')
      } else {
        toast.info('Status da aula atualizado.')
      }
    } catch (error) {
      toast.error('Não foi possível atualizar o progresso da aula.')
    } finally {
      setUpdatingId(null)
    }
  }

  // Objeto do curso ativo atual (incondicional antes de qualquer return)
  const activeCourse = useMemo(() => {
    return allCourses.find((c) => c.id === selectedCourseId) || allCourses[0] || null
  }, [allCourses, selectedCourseId])

  // Aulas do curso selecionado (se filtradas por curso, caso contrário fallback nas gerais)
  const activeCourseLessons = useMemo(() => {
    if (!selectedCourseId) return lessons
    const filtered = lessons.filter(
      (l) => l.course_id === selectedCourseId || (l as any).course === selectedCourseId,
    )
    return filtered.length > 0 ? filtered : lessons
  }, [lessons, selectedCourseId])

  // Troca de curso selecionado na interface
  const handleSelectCourse = (courseId: string) => {
    setSelectedCourseId(courseId)
    const target = allCourses.find((c) => c.id === courseId)
    if (target) {
      setHeaderSettings((prev) => ({
        ...prev,
        title: target.title,
        accent_color: target.accent_color || prev.accent_color,
        font_family: target.font_family || prev.font_family,
        totalHours: (target as any).duration_hours
          ? `${(target as any).duration_hours}h`
          : prev.totalHours,
        requireSequentialProgress:
          target.navigation_settings?.progression_mode === 'free' ? false : true,
      }))
    }
  }

  const openCreateModal = () => {
    setLessonToEdit(null)
    setEditorOpen(true)
  }

  const openEditModal = (lesson: ClassroomLessonRecord) => {
    setLessonToEdit(lesson)
    setEditorOpen(true)
  }

  const openAdvancedEditor = (
    lesson: ClassroomLessonRecord,
    tab:
      | 'basico'
      | 'ia_import'
      | 'lab'
      | 'quiz'
      | 'scorm'
      | 'links'
      | 'incorporar'
      | 'tags'
      | 'notas'
      | 'premium' = 'incorporar',
  ) => {
    setAdvancedEditorLesson(lesson)
    setAdvancedEditorInitialTab(tab)
    setAdvancedEditorOpen(true)
  }

  const openPlayer = (lesson: ClassroomLessonRecord) => {
    setLessonToPlay(lesson)
    setPlayerOpen(true)
  }

  if (loading) return <LoadingState label="Preparando sua Sala de Aula Planner 360…" />

  // Emissão de Certificado
  const handleIssueCertificate = async (
    trackName: string,
    trackLessons: ClassroomLessonRecord[],
  ) => {
    if (!user) return
    setIssuingTrack(trackName)
    try {
      // Calcular minutos totais
      const totalMinutes = trackLessons.reduce((sum, l) => sum + (l.duration_minutes || 0), 0)
      const hours = Math.max(1, Math.round(totalMinutes / 60))
      const code = `MC-${trackName.slice(0, 3).toUpperCase()}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`
      const dateStr = new Date().toLocaleDateString('pt-BR')

      // 1. Salvar no backend PocketBase se ainda não existir
      let existingCert = certificates.find((c) => c.track === trackName)
      if (!existingCert) {
        existingCert = await createCertificate({
          track: trackName,
          user_name: user.name || 'Estudante MudarCurso',
          duration_hours: hours,
          issued_at: new Date().toISOString(),
          code,
          lessons_count: trackLessons.length,
        })
        setCertificates((prev) => [...prev, existingCert])
      }

      // 2. Gerar e baixar PDF
      downloadCertificatePdf({
        userName: user.name || 'Estudante MudarCurso',
        track: trackName,
        hours: existingCert.duration_hours || hours,
        lessonsCount: trackLessons.length,
        issueDate: dateStr,
        verificationCode: existingCert.code || code,
      })

      setConfetti(true)
      toast.success(`Certificado de ${trackName} emitido com sucesso! 🎓`, {
        description: 'O arquivo PDF foi baixado para o seu dispositivo.',
      })
    } catch (err) {
      toast.error('Não foi possível emitir o certificado no momento.')
    } finally {
      setIssuingTrack(null)
    }
  }

  return (
    <>
      <Confetti active={confetti} onDone={() => setConfetti(false)} />
      <CourseSettingsModal
        open={courseSettingsModalOpen}
        onClose={() => setCourseSettingsModalOpen(false)}
        settings={headerSettings}
        courseSlug="domine-informatica"
        onSave={async (updated) => {
          const merged = { ...headerSettings, ...updated }
          const saved = await saveCourseHeaderSettings(merged)
          setHeaderSettings(saved || merged)
          await loadData()
        }}
      />
      <StandardizeCatalogModal
        open={standardizeCatalogOpen}
        onClose={() => setStandardizeCatalogOpen(false)}
        courses={allCourses}
        onCourseUpdated={() => {
          void loadData()
        }}
      />
      <MagicAuthorModal
        open={magicAuthorOpen}
        onClose={() => setMagicAuthorOpen(false)}
        modules={courseModules}
        lessons={lessons}
        onSave={() => void loadData()}
        onNavigateToCourseHome={() => {
          setViewMode('modern')
          void loadData()
        }}
        onSaveCourseHome={(settings) => {
          if (settings) {
            setHeaderSettings((prev) => ({ ...prev, ...settings }))
          }
          setViewMode('modern')
          void loadData()
        }}
      />
      <CourseTurboGeneratorModal
        open={turboModalOpen}
        onClose={() => setTurboModalOpen(false)}
        onCourseCreated={() => void loadData()}
        onOpenMagicAuthor={(_firstModuleId) => {
          setViewMode('modern')
          setMagicAuthorOpen(true)
        }}
        onOpenMindMap={(courseTitle) => {
          if (courseTitle) {
            setHeaderSettings((prev) => ({ ...prev, title: courseTitle }))
          }
          setMindMapOpen(true)
        }}
        onNavigateToCourseHome={() => {
          setViewMode('modern')
          void loadData()
        }}
      />
      <CourseMindMapModal
        isOpen={mindMapOpen}
        onClose={() => setMindMapOpen(false)}
        courseSlug="domine-informatica"
        courseTitle={headerSettings.title || 'Informática Essencial'}
      />
      <MagicCastModal
        isOpen={magicCastOpen}
        onClose={() => setMagicCastOpen(false)}
        courseSlug="domine-informatica"
        courseTitle={headerSettings.title || 'Informática Essencial'}
      />
      <LessonEditorModal
        open={editorOpen}
        lessonToEdit={lessonToEdit}
        onClose={() => setEditorOpen(false)}
        onSaved={() => void loadData()}
        onOpenAdvancedEditor={(lesson) => {
          setEditorOpen(false)
          openAdvancedEditor(lesson, 'basico')
        }}
      />{' '}
      <LessonAdvancedEditorModal
        open={advancedEditorOpen}
        lesson={advancedEditorLesson}
        allLessons={lessons}
        initialTab={advancedEditorInitialTab}
        onClose={() => setAdvancedEditorOpen(false)}
        onSaved={() => {
          void loadData()
          toast.success('Aula atualizada com sucesso!')
        }}
      />
      <LessonPlayerModal
        open={playerOpen}
        lesson={lessonToPlay}
        onClose={() => setPlayerOpen(false)}
      />
      <LabPracticalConfigModal
        open={labPracticalConfigOpen}
        onClose={() => setLabPracticalConfigOpen(false)}
        onSaved={() => {
          void loadData()
          toast.success('Configurações do Laboratório CtOnline atualizadas!')
        }}
      />
      {/* Modal Unificado de Criação de Trilhas, Cursos, Módulos e Aulas */}
      <SalaDeAulaCreationModal
        open={creationModalOpen}
        onClose={() => setCreationModalOpen(false)}
        availableCourses={allCourses}
        availableModules={courseModules}
        defaultCourseId={selectedCourseId}
        onSuccess={async (type, newId) => {
          await loadData()
          if (type === 'curso' && newId) {
            setSelectedCourseId(newId)
          }
        }}
      />
      {/* Modal de Conclusão e Certificado Oficial com 100% */}
      <CourseCompletionCertificateModal
        open={completionCertModalOpen}
        onClose={() => setCompletionCertModalOpen(false)}
        course={activeCourse}
        lessons={activeCourseLessons}
        progressMap={progressMap}
        userName={user?.name || 'Estudante MudarCurso'}
        onCertificateIssued={(cert) => {
          setCertificates((prev) => [...prev, cert])
          setConfetti(true)
        }}
      />
      {/* Modal de Compartilhamento Avançado do Curso Ativo (Admin Master) */}
      <CourseShareModal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        courseId={activeCourse?.id || selectedCourseId}
        courseTitle={activeCourse?.title || headerSettings.title}
        courseSlug={activeCourse?.slug || ''}
        isPublished={Boolean(activeCourse?.is_published ?? true)}
        onTogglePublished={(newValue) => {
          const targetId = activeCourse?.id || selectedCourseId
          setAllCourses((prev) =>
            prev.map((c) =>
              c.id === targetId
                ? {
                    ...c,
                    is_published: newValue,
                    published_at: newValue ? new Date().toISOString() : c.published_at,
                  }
                : c,
            ),
          )
        }}
      />{' '}
      <div
        className="mx-auto max-w-6xl space-y-6"
        style={{
          backgroundColor: headerSettings.page_bg_color || undefined,
          color: headerSettings.page_text_color || undefined,
        }}
      >
        {/* Cabeçalho do Perfil do Aluno */}
        <StudentProfileHeader />

        {/* Barra de Seleção de Curso & Ações de Criação para Admin */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl sm:rounded-3xl bg-card border border-violet-100 dark:border-violet-900/60 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl sm:text-3xl shrink-0">💻</span>
            <div className="min-w-0">
              <span className="text-[10px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-400">
                Curso em Andamento (Sequência Oficial)
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedCourseId}
                  onChange={(e) => handleSelectCourse(e.target.value)}
                  className="font-black text-sm sm:text-base text-foreground bg-transparent border-0 border-b-2 border-violet-400 dark:border-violet-600 focus:outline-none focus:ring-0 py-0.5 cursor-pointer"
                >
                  {allCourses.map((c) => (
                    <option key={c.id} value={c.id} className="bg-background text-foreground">
                      {c.title} {c.slug === 'windows-11' ? '⭐ (Windows 11)' : ''}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-muted-foreground font-semibold">
                  · {activeCourseLessons.length} aulas · {activeCourse?.duration_hours || 15}h
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            {perms.isAdminMaster && activeCourse && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShareModalOpen(true)}
                className="h-9 px-3.5 rounded-full border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-black gap-1.5 shadow-2xs"
                title="Compartilhar o curso ativo: link público, WhatsApp, QR Code e status Publicado/Privado"
              >
                <Share2 className="h-4 w-4 text-violet-600" />
                <span>Compartilhar</span>
              </Button>
            )}

            {canManageCourse && (
              <Button
                type="button"
                onClick={() => setCreationModalOpen(true)}
                className="h-9 px-4 rounded-full bg-gradient-to-r from-violet-600 to-pink-600 hover:opacity-95 text-white text-xs font-black gap-1.5 shadow-sm"
              >
                <PlusCircle className="h-4 w-4" />
                <span>+ Criar Trilha / Curso / Aula</span>
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => setCompletionCertModalOpen(true)}
              className="h-9 px-3.5 rounded-full border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 hover:bg-amber-100 text-xs font-black gap-1.5 shadow-2xs"
            >
              <Award className="h-4 w-4 text-amber-600" />
              <span>Certificado (100%)</span>
            </Button>
          </div>
        </div>

        {/* Toggle superior com as visões da Sala de Aula e Trilhas com IA */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-violet-100 pb-3 dark:border-violet-900/40">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none sm:flex-wrap">
            <button
              onClick={() => setViewMode('tracks')}
              className={cn(
                'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[38px] touch-target border',
                viewMode === 'tracks'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
              )}
            >
              <span>🧠</span>
              <span>Trilhas com IA</span>
              <span className="rounded-full bg-violet-500/20 px-1.5 py-0.2 text-[9px] font-black uppercase text-current">
                Novo
              </span>
            </button>
            <button
              onClick={() => setViewMode('modern')}
              className={cn(
                'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[38px] touch-target border',
                viewMode === 'modern'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
              )}
            >
              <span>💻</span>
              <span>Módulos</span>
            </button>
            <button
              onClick={() => setViewMode('excel')}
              className={cn(
                'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[38px] touch-target border',
                viewMode === 'excel'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
              )}
            >
              <span>📖</span>
              <span>Excel (Grade)</span>
            </button>
            <button
              onClick={() => setViewMode('all')}
              className={cn(
                'shrink-0 rounded-full px-3.5 sm:px-4 py-2 text-xs font-black transition-all duration-200 flex items-center gap-1.5 shadow-2xs hover:shadow-md min-h-[38px] touch-target border',
                viewMode === 'all'
                  ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                  : 'bg-card border-violet-100 text-violet-700 hover:bg-violet-50 dark:border-white/10 dark:text-violet-300 dark:hover:bg-white/5',
              )}
            >
              <span>📚</span>
              <span>Catálogo ({lessons.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none sm:flex-wrap">
            {canManageCourse && (
              <>
                <Button
                  onClick={() => setLabPracticalConfigOpen(true)}
                  size="sm"
                  className="rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs border border-violet-500/30"
                  title="Configuração do Laboratório de Digitação CtOnline (Labs Prático)"
                >
                  <span className="mr-1.5">⚙️</span>
                  Configuração do Laboratório
                </Button>
                <Button
                  onClick={() => setCourseSettingsModalOpen(true)}
                  size="sm"
                  className="rounded-full bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs"
                  title="Configurações do Curso"
                >
                  <span className="mr-1.5">⚙️</span>
                  Configurações do Curso
                </Button>
                <Button
                  onClick={() => setStandardizeCatalogOpen(true)}
                  size="sm"
                  className="rounded-full bg-fuchsia-600 hover:bg-fuchsia-700 text-white text-xs font-black shadow-xs"
                  title="Padronizar Catálogo de Cursos"
                >
                  <span className="mr-1.5">🎨</span>
                  Padronizar Catálogo
                </Button>
                <Button
                  onClick={() => setMagicAuthorOpen(true)}
                  size="sm"
                  variant="outline"
                  className="rounded-full border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 text-xs font-black shadow-xs hover:opacity-95"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-pink-500" />
                  MagicAuthor
                </Button>
                <Button
                  onClick={() => setTurboModalOpen(true)}
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                >
                  <Sparkles className="mr-1.5 h-3.5 w-3.5 text-violet-600" />
                  Gerador Turbo IA
                </Button>
                <Button
                  onClick={openCreateModal}
                  size="sm"
                  variant="outline"
                  className="rounded-full text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Nova Aula
                </Button>
              </>
            )}
            <Button
              onClick={() => setMindMapOpen(true)}
              size="sm"
              variant="outline"
              className="rounded-full text-xs font-bold border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 gap-1"
              title="Abrir Mapa Mental do Curso"
            >
              <span>🧠</span>
              Mapa Mental
            </Button>
            <Button
              onClick={() => setMagicCastOpen(true)}
              size="sm"
              variant="outline"
              className="rounded-full text-xs font-bold border-indigo-200 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 gap-1"
              title="Abrir MagicCast Podcast Educativo"
            >
              <span>🎙️</span>
              MagicCast
            </Button>
            <span className="soft-badge text-xs">
              <Sparkles className="mr-1 h-3.5 w-3.5 text-violet-600" />
              +20 XP por aula
            </span>
          </div>
        </div>

        {/* =========================================================
            VISÕES DA SALA DE AULA:
            1. 'tracks' (Trilhas Completas de Aprendizagem com IA - 3 Abas)
            2. 'modern' (Módulos, Método Conectinove e Prova)
            3. 'excel' (Captura 3 fiel - Cabeçalho do Curso + Lista de Aulas)
            4. 'all' (Catálogo com filtros e todas as disciplinas)
            ========================================================= */}
        {viewMode === 'tracks' ? (
          <LearningTracksView />
        ) : viewMode === 'excel' ? (
          <ExcelCourseLessonListView
            lessons={lessons}
            headerSettings={headerSettings}
            isAdmin={canManageCourse}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onOpenBasicEditor={(lesson) => openEditModal(lesson)}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onReload={() => void loadData()}
          />
        ) : viewMode === 'modern' ? (
          <ModernCourseExperience
            courseModules={courseModules}
            lessons={activeCourseLessons}
            progressMap={progressMap}
            headerSettings={headerSettings}
            courseSlug={activeCourse?.slug || 'windows-11'}
            currentCourseRecord={activeCourse}
            isAdmin={canManageCourse}
            onToggleLessonComplete={async (lessonId, currentStatus) => {
              const nextStatus = currentStatus === 'concluida' ? 'nao_iniciada' : 'concluida'
              await handleStatusChange(lessonId, nextStatus)
            }}
            onSaveHeaderSettings={handleSaveHeaderSettings}
            onSaveModuleConectinove={handleSaveModuleConectinove}
            onReloadLessons={() => void loadData()}
            onOpenCertificate={() => setCompletionCertModalOpen(true)}
            onOpenCarteirinha={() => navigate('/minha-conta')}
            onOpenLab={() => navigate('/simulado')}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onOpenMagicAuthor={() => setMagicAuthorOpen(true)}
            onOpenCourseSettings={() => setCourseSettingsModalOpen(true)}
            onOpenLabPractical={() => setLabPracticalConfigOpen(true)}
            onOpenCreationModal={() => setCreationModalOpen(true)}
          />
        ) : (
          <CoursesCatalogView
            lessons={lessons}
            progressMap={progressMap}
            isAdmin={canManageCourse}
            updatingId={updatingId}
            issuingTrack={issuingTrack}
            certificates={certificates}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onOpenEditModal={(lesson) => openEditModal(lesson)}
            onStatusChange={handleStatusChange}
            onIssueCertificate={handleIssueCertificate}
          />
        )}

        {/* Agente IA Nativo: Donna Explica — Tutora Pedagógica da Sala de Aula */}
        <DonnaExplicaWidget
          context={{
            courseTitle: headerSettings?.title || 'Informática Essencial',
            moduleTitle: courseModules?.[0]?.title || undefined,
            lessonTitle: lessonToPlay?.title || lessons?.[0]?.title || undefined,
            lessonContent: lessonToPlay?.content || lessons?.[0]?.content || undefined,
          }}
        />
      </div>
    </>
  )
}
