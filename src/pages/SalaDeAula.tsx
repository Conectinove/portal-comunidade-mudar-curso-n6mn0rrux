import { useEffect, useMemo, useState } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Confetti, LoadingState } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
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
      setAllCourses(fetchedAllCourses)

      // Filtrar os módulos vinculados ao curso de Informática Essencial ou com identificador do curso
      const informaticaCourseId = 'rquat03qlyrt9pz'
      const onlyInformaticaModules = fetchedModules.filter((m) => {
        if (!m.course || m.course === informaticaCourseId) return true
        return false
      })

      setCourseModules(onlyInformaticaModules.length > 0 ? onlyInformaticaModules : fetchedModules)
      if (fetchedHeader) setHeaderSettings(fetchedHeader)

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
        await refreshUser()
      } else if (status === 'em_andamento') {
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

  if (loading) return <LoadingState label="Preparando sua Sala de Aula Planner 360…" />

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
      <div
        className="mx-auto max-w-6xl space-y-6"
        style={{
          backgroundColor: headerSettings.page_bg_color || undefined,
          color: headerSettings.page_text_color || undefined,
        }}
      >
        {/* Cabeçalho do Perfil do Aluno */}
        <StudentProfileHeader />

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
            lessons={lessons}
            progressMap={progressMap}
            headerSettings={headerSettings}
            isAdmin={canManageCourse}
            onToggleLessonComplete={async (lessonId, currentStatus) => {
              const nextStatus = currentStatus === 'concluida' ? 'nao_iniciada' : 'concluida'
              await handleStatusChange(lessonId, nextStatus)
            }}
            onSaveHeaderSettings={handleSaveHeaderSettings}
            onSaveModuleConectinove={handleSaveModuleConectinove}
            onReloadLessons={() => void loadData()}
            onOpenCertificate={() => navigate('/certificados')}
            onOpenCarteirinha={() => navigate('/minha-conta')}
            onOpenLab={() => navigate('/simulado')}
            onOpenAdvancedEditor={(lesson) => openAdvancedEditor(lesson, 'incorporar')}
            onPlayLesson={(lesson) => openPlayer(lesson)}
            onOpenMagicAuthor={() => setMagicAuthorOpen(true)}
            onOpenCourseSettings={() => setCourseSettingsModalOpen(true)}
            onOpenLabPractical={() => setLabPracticalConfigOpen(true)}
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
