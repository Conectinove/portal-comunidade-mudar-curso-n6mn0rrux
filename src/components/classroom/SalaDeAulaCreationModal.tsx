import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import client from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import { Sparkles, BookOpen, Layers, GraduationCap, FolderPlus, Compass } from 'lucide-react'
import type { CourseRecord, CourseModuleRecord } from '@/types/community'
import {
  createLearningTrack,
  createCourse,
  createClassroomLessonForModule,
} from '@/services/community'

interface SalaDeAulaCreationModalProps {
  open: boolean
  onClose: () => void
  onSuccess: (type: 'trilha' | 'curso' | 'modulo' | 'aula', newId?: string) => void
  availableCourses?: CourseRecord[]
  availableModules?: CourseModuleRecord[]
  defaultCourseId?: string
  defaultModuleId?: string
}

export function SalaDeAulaCreationModal({
  open,
  onClose,
  onSuccess,
  availableCourses = [],
  availableModules = [],
  defaultCourseId = '',
  defaultModuleId = '',
}: SalaDeAulaCreationModalProps) {
  const [activeTab, setActiveTab] = useState<'trilha' | 'curso' | 'modulo' | 'aula'>('trilha')
  const [loading, setLoading] = useState(false)

  // 1. FORM TRILHA
  const [trackTitle, setTrackTitle] = useState('')
  const [trackDesc, setTrackDesc] = useState('')
  const [trackCategory, setTrackCategory] = useState('Informática')
  const [trackColor, setTrackColor] = useState('#6366f1')
  const [trackFont, setTrackFont] = useState('Inter')

  // 2. FORM CURSO
  const [courseTitle, setCourseTitle] = useState('')
  const [courseSlug, setCourseSlug] = useState('')
  const [courseDesc, setCourseDesc] = useState('')
  const [courseHours, setCourseHours] = useState('15')
  const [courseCategory, setCourseCategory] = useState('Informática')
  const [courseColor, setCourseColor] = useState('#6366f1')
  const [courseFont, setCourseFont] = useState('Inter')
  const [courseSelo, setCourseSelo] = useState('Oficial Conectinove')
  const [courseSequential, setCourseSequential] = useState(true)
  const [coursePublished, setCoursePublished] = useState(true)

  // 3. FORM MÓDULO
  const [modCourseId, setModCourseId] = useState(defaultCourseId || '')
  const [modTitle, setModTitle] = useState('')
  const [modDesc, setModDesc] = useState('')
  const [modOrder, setModOrder] = useState<number>(1)
  const [modIcon, setModIcon] = useState('💻')
  const [modBadge, setModBadge] = useState('Módulo 1')
  const [modUnlockAll, setModUnlockAll] = useState(false) // padrão é sequencial estrito

  // 4. FORM AULA
  const [lessonCourseId, setLessonCourseId] = useState(defaultCourseId || '')
  const [lessonModuleId, setLessonModuleId] = useState(defaultModuleId || '')
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonType, setLessonType] = useState<'video' | 'texto' | 'pratica' | 'simulado'>('video')
  const [lessonDuration, setLessonDuration] = useState('15')
  const [lessonOrder, setLessonOrder] = useState<number>(1)
  const [lessonVideoUrl, setLessonVideoUrl] = useState('')
  const [lessonContent, setLessonContent] = useState('')
  const [lessonTag, setLessonTag] = useState('')

  useEffect(() => {
    if (defaultCourseId) {
      setModCourseId(defaultCourseId)
      setLessonCourseId(defaultCourseId)
    }
  }, [defaultCourseId])

  useEffect(() => {
    if (defaultModuleId) {
      setLessonModuleId(defaultModuleId)
    }
  }, [defaultModuleId])

  // Filtrar módulos do curso selecionado para a criação de aula
  const filteredModulesForLesson = availableModules.filter(
    (m) =>
      !lessonCourseId || m.course === lessonCourseId || (m as any).course_id === lessonCourseId,
  )

  const autoGenerateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
  }

  // Submit Trilha
  const handleCreateTrack = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!trackTitle.trim()) {
      toast.error('Informe o nome da Trilha.')
      return
    }
    setLoading(true)
    try {
      const newTrack = await createLearningTrack({
        title: trackTitle.trim(),
        description: trackDesc.trim(),
        category: trackCategory,
        level: 'Do Zero ao Profissional',
        target_audience: 'Estudantes e Profissionais',
        courses: [],
        status: 'em_andamento',
      })

      toast.success(`Trilha "${trackTitle}" criada com sucesso! 🚀`)
      setTrackTitle('')
      setTrackDesc('')
      onSuccess('trilha', newTrack.id)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao criar trilha: ' + (err.message || 'Verifique as permissões.'))
    } finally {
      setLoading(false)
    }
  }

  // Submit Curso
  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!courseTitle.trim()) {
      toast.error('Informe o título do Curso.')
      return
    }
    const finalSlug = courseSlug.trim() || autoGenerateSlug(courseTitle)
    setLoading(true)
    try {
      const newCourse = await createCourse({
        title: courseTitle.trim(),
        slug: finalSlug,
        description: courseDesc.trim(),
        workload_hours: Number(courseHours) || 15,
        accent_color: courseColor,
        font_family: courseFont,
        active: true,
      })

      // Atualizar campos complementares como badge, navigation_settings, duration_hours e is_published
      try {
        await client.collection('courses').update(newCourse.id, {
          duration_hours: Number(courseHours) || 15,
          badge: courseSelo,
          category: courseCategory,
          is_published: coursePublished,
          published_at: coursePublished ? new Date().toISOString() : null,
          navigation_settings: {
            progression_mode: courseSequential ? 'sequential' : 'free',
            show_durations: true,
            show_progress_bar: true,
            show_next_module_button: true,
          },
        })
      } catch (patchErr) {
        console.warn('Nota sobre campos estendidos de curso:', patchErr)
      }

      toast.success(`Curso "${courseTitle}" criado com sucesso! 🎓`)
      setCourseTitle('')
      setCourseSlug('')
      setCourseDesc('')
      onSuccess('curso', newCourse.id)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao criar curso: ' + (err.message || 'Slug pode já existir.'))
    } finally {
      setLoading(false)
    }
  }

  // Submit Módulo
  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!modTitle.trim()) {
      toast.error('Informe o título do Módulo.')
      return
    }
    const targetCourse = modCourseId || availableCourses[0]?.id
    if (!targetCourse) {
      toast.error('Selecione um curso para vincular o módulo.')
      return
    }

    setLoading(true)
    try {
      const newMod = await client.collection('course_modules').create({
        course: targetCourse,
        title: modTitle.trim(),
        description: modDesc.trim() || undefined,
        order: Number(modOrder) || 1,
        icon: modIcon.trim() || '💻',
        badge_label: modBadge.trim() || `Módulo ${modOrder}`,
        unlock_all_lessons: modUnlockAll,
      })

      toast.success(`Módulo "${modTitle}" adicionado com sucesso! 📦`)
      setModTitle('')
      setModDesc('')
      onSuccess('modulo', newMod.id)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao criar módulo: ' + (err.message || 'Verifique as permissões.'))
    } finally {
      setLoading(false)
    }
  }

  // Submit Aula
  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!lessonTitle.trim()) {
      toast.error('Informe o título da Aula.')
      return
    }
    const targetCourse = lessonCourseId || availableCourses[0]?.id || ''
    const targetMod = lessonModuleId || filteredModulesForLesson[0]?.id || undefined

    setLoading(true)
    try {
      const tagsList = ['Sala de Aula']
      if (lessonType === 'simulado') tagsList.push('Simulado', 'Avaliação')
      if (lessonType === 'pratica') tagsList.push('Prática', 'Laboratório')
      if (lessonTag.trim()) tagsList.push(lessonTag.trim())

      const newLesson = await client.collection('classroom_lessons').create({
        title: lessonTitle.trim(),
        description: lessonContent ? lessonContent.slice(0, 160) : undefined,
        content: lessonContent.trim() || undefined,
        video_url: lessonVideoUrl.trim() || undefined,
        duration_minutes: Number(lessonDuration) || 15,
        course_id: targetCourse,
        module_id: targetMod || null,
        posicao: Number(lessonOrder) || 1,
        track: 'Informática',
        tags: tagsList,
        quiz_config:
          lessonType === 'simulado'
            ? {
                enabled: true,
                min_score: 70,
                questions: [],
              }
            : undefined,
      })

      toast.success(`Aula "${lessonTitle}" criada com sucesso! 🎬`)
      setLessonTitle('')
      setLessonVideoUrl('')
      setLessonContent('')
      onSuccess('aula', newLesson.id)
      onClose()
    } catch (err: any) {
      console.error(err)
      toast.error('Erro ao criar aula: ' + (err.message || 'Verifique as permissões.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border-violet-200 dark:border-violet-900 shadow-2xl p-6 sm:p-7">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-violet-100 dark:border-violet-900/50">
          <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400">
            <Sparkles className="h-5 w-5" />
            <DialogTitle className="text-xl font-black tracking-tight text-foreground">
              Central de Criação Pedagógica
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Crie e estruture a trilha de aprendizado, cursos, módulos sequenciais e aulas
            interativas para a Sala de Aula.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as any)}
          className="w-full pt-2"
        >
          <TabsList className="grid grid-cols-4 w-full h-10 p-1 bg-violet-100/70 dark:bg-violet-950/50 rounded-xl">
            <TabsTrigger
              value="trilha"
              className="text-xs font-black data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900 data-[state=active]:text-violet-700 dark:data-[state=active]:text-white rounded-lg flex items-center gap-1.5"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>1. Trilha</span>
            </TabsTrigger>
            <TabsTrigger
              value="curso"
              className="text-xs font-black data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900 data-[state=active]:text-violet-700 dark:data-[state=active]:text-white rounded-lg flex items-center gap-1.5"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              <span>2. Curso</span>
            </TabsTrigger>
            <TabsTrigger
              value="modulo"
              className="text-xs font-black data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900 data-[state=active]:text-violet-700 dark:data-[state=active]:text-white rounded-lg flex items-center gap-1.5"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>3. Módulo</span>
            </TabsTrigger>
            <TabsTrigger
              value="aula"
              className="text-xs font-black data-[state=active]:bg-white dark:data-[state=active]:bg-violet-900 data-[state=active]:text-violet-700 dark:data-[state=active]:text-white rounded-lg flex items-center gap-1.5"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>4. Aula</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: TRILHA */}
          <TabsContent value="trilha" className="space-y-4 pt-3">
            <form onSubmit={handleCreateTrack} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="track-name" className="text-xs font-bold">
                  Nome da Trilha Oficial *
                </Label>
                <Input
                  id="track-name"
                  placeholder="Ex: Informática do Zero ao Profissional"
                  value={trackTitle}
                  onChange={(e) => setTrackTitle(e.target.value)}
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="track-desc" className="text-xs font-bold">
                  Descrição e Propósito
                </Label>
                <Textarea
                  id="track-desc"
                  placeholder="Ex: Trilha completa de informática básica e profissionalizante com Windows 11, Word e Excel."
                  value={trackDesc}
                  onChange={(e) => setTrackDesc(e.target.value)}
                  rows={3}
                  className="rounded-xl resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Categoria</Label>
                  <select
                    value={trackCategory}
                    onChange={(e) => setTrackCategory(e.target.value)}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  >
                    <option value="Informática">Informática</option>
                    <option value="Tecnologia & Dados">Tecnologia & Dados</option>
                    <option value="Marketing & Vendas">Marketing & Vendas</option>
                    <option value="Administração & Finanças">Administração & Finanças</option>
                    <option value="Redação & Comunicação">Redação & Comunicação</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Cor de Identidade</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={trackColor}
                      onChange={(e) => setTrackColor(e.target.value)}
                      className="h-10 w-12 rounded-lg cursor-pointer border p-0.5"
                    />
                    <span className="text-xs font-mono">{trackColor}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Tipografia</Label>
                  <select
                    value={trackFont}
                    onChange={(e) => setTrackFont(e.target.value)}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  >
                    <option value="Inter">Inter (Informática)</option>
                    <option value="Poppins">Poppins (Marketing)</option>
                    <option value="Lato">Lato (Redação)</option>
                    <option value="Montserrat">Montserrat (Concursos)</option>
                    <option value="Quicksand">Quicksand (Padrão)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl gap-2"
                >
                  <FolderPlus className="h-4 w-4" />
                  <span>{loading ? 'Criando Trilha...' : 'Criar Trilha Oficial'}</span>
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 2: CURSO */}
          <TabsContent value="curso" className="space-y-4 pt-3">
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="course-title" className="text-xs font-bold">
                  Título do Curso *
                </Label>
                <Input
                  id="course-title"
                  placeholder="Ex: Windows 11: Do Básico à Produtividade"
                  value={courseTitle}
                  onChange={(e) => {
                    setCourseTitle(e.target.value)
                    if (!courseSlug) {
                      setCourseSlug(autoGenerateSlug(e.target.value))
                    }
                  }}
                  required
                  className="rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="course-slug" className="text-xs font-bold">
                    Slug na URL (identificador único)
                  </Label>
                  <Input
                    id="course-slug"
                    placeholder="ex: windows-11"
                    value={courseSlug}
                    onChange={(e) => setCourseSlug(e.target.value)}
                    className="rounded-xl font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="course-hours" className="text-xs font-bold">
                    Carga Horária (horas)
                  </Label>
                  <Input
                    id="course-hours"
                    type="number"
                    min="1"
                    value={courseHours}
                    onChange={(e) => setCourseHours(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="course-desc" className="text-xs font-bold">
                  Descrição do Curso
                </Label>
                <Textarea
                  id="course-desc"
                  placeholder="Aprenda o Windows 11 da apresentação ao simulado prático com certificação."
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  rows={2}
                  className="rounded-xl resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Identidade / Cor</Label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={courseColor}
                      onChange={(e) => setCourseColor(e.target.value)}
                      className="h-10 w-12 rounded-lg cursor-pointer border p-0.5"
                    />
                    <span className="text-xs font-mono">{courseColor}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Tipografia</Label>
                  <select
                    value={courseFont}
                    onChange={(e) => setCourseFont(e.target.value)}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  >
                    <option value="Inter">Inter (Informática)</option>
                    <option value="Poppins">Poppins (Marketing)</option>
                    <option value="Lato">Lato (Redação)</option>
                    <option value="Montserrat">Montserrat (Concursos)</option>
                    <option value="Quicksand">Quicksand (Padrão)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Selo / Badge</Label>
                  <Input
                    value={courseSelo}
                    onChange={(e) => setCourseSelo(e.target.value)}
                    placeholder="Oficial Conectinove"
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold cursor-pointer">
                    Sequência Lógica Estrita (progression_mode: sequential)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Alunos devem concluir aula por aula para destravar as próximas e o certificado.
                  </p>
                </div>
                <Switch
                  checked={courseSequential}
                  onCheckedChange={setCourseSequential}
                  className="data-[state=checked]:bg-violet-600"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold cursor-pointer">
                    Status de Publicação (Publicado para alunos)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Quando ativo, o curso aparece com o botão Iniciar Curso e links compartilháveis.
                  </p>
                </div>
                <Switch
                  checked={coursePublished}
                  onCheckedChange={setCoursePublished}
                  className="data-[state=checked]:bg-emerald-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl gap-2"
                >
                  <GraduationCap className="h-4 w-4" />
                  <span>{loading ? 'Criando Curso...' : 'Criar Curso'}</span>
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 3: MÓDULO */}
          <TabsContent value="modulo" className="space-y-4 pt-3">
            <form onSubmit={handleCreateModule} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Curso de Vinculação *</Label>
                <select
                  value={modCourseId}
                  onChange={(e) => setModCourseId(e.target.value)}
                  className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  required
                >
                  <option value="">Selecione o Curso...</option>
                  {availableCourses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="mod-title" className="text-xs font-bold">
                    Título do Módulo *
                  </Label>
                  <Input
                    id="mod-title"
                    placeholder="Ex: Apresentação do Windows 11 e Interface"
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                    required
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-order" className="text-xs font-bold">
                    Posição / Ordem
                  </Label>
                  <Input
                    id="mod-order"
                    type="number"
                    min="1"
                    value={modOrder}
                    onChange={(e) => setModOrder(Number(e.target.value) || 1)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="mod-badge" className="text-xs font-bold">
                    Etiqueta (Badge)
                  </Label>
                  <Input
                    id="mod-badge"
                    placeholder="Ex: Módulo 1"
                    value={modBadge}
                    onChange={(e) => setModBadge(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="mod-icon" className="text-xs font-bold">
                    Ícone Emoji
                  </Label>
                  <Input
                    id="mod-icon"
                    placeholder="💻"
                    value={modIcon}
                    onChange={(e) => setModIcon(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mod-desc" className="text-xs font-bold">
                  Descrição Curta
                </Label>
                <Textarea
                  id="mod-desc"
                  placeholder="Objetivo e tópicos desenvolvidos neste módulo."
                  value={modDesc}
                  onChange={(e) => setModDesc(e.target.value)}
                  rows={2}
                  className="rounded-xl resize-none"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40">
                <div className="space-y-0.5">
                  <Label className="text-xs font-bold cursor-pointer">
                    Liberar todas as aulas sem trava sequencial (unlock_all_lessons)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Desative para manter a sequência obrigatória com cadeados (recomendado).
                  </p>
                </div>
                <Switch
                  checked={modUnlockAll}
                  onCheckedChange={setModUnlockAll}
                  className="data-[state=checked]:bg-emerald-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl gap-2"
                >
                  <Layers className="h-4 w-4" />
                  <span>{loading ? 'Salvando Módulo...' : 'Criar Módulo'}</span>
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 4: AULA */}
          <TabsContent value="aula" className="space-y-4 pt-3">
            <form onSubmit={handleCreateLesson} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Curso *</Label>
                  <select
                    value={lessonCourseId}
                    onChange={(e) => {
                      setLessonCourseId(e.target.value)
                      setLessonModuleId('')
                    }}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                    required
                  >
                    <option value="">Selecione o Curso...</option>
                    {availableCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Módulo *</Label>
                  <select
                    value={lessonModuleId}
                    onChange={(e) => setLessonModuleId(e.target.value)}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  >
                    <option value="">Selecione o Módulo...</option>
                    {filteredModulesForLesson.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.badge_label || `M${m.order}`}: {m.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <Label htmlFor="lesson-title" className="text-xs font-bold">
                    Título da Aula *
                  </Label>
                  <Input
                    id="lesson-title"
                    placeholder="Ex: Conhecendo o Menu Iniciar e Barra de Tarefas"
                    value={lessonTitle}
                    onChange={(e) => setLessonTitle(e.target.value)}
                    required
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Tipo da Aula</Label>
                  <select
                    value={lessonType}
                    onChange={(e) => setLessonType(e.target.value as any)}
                    className="w-full h-10 px-3 text-xs rounded-xl border border-input bg-background font-medium"
                  >
                    <option value="video">Vídeo Aula</option>
                    <option value="pratica">Prática Guiada</option>
                    <option value="simulado">Simulado / Prova</option>
                    <option value="texto">Leitura / Artigo</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="lesson-duration" className="text-xs font-bold">
                    Duração Estimada (minutos)
                  </Label>
                  <Input
                    id="lesson-duration"
                    type="number"
                    min="1"
                    value={lessonDuration}
                    onChange={(e) => setLessonDuration(e.target.value)}
                    className="rounded-xl"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="lesson-order" className="text-xs font-bold">
                    Ordem / Posição na Sequência
                  </Label>
                  <Input
                    id="lesson-order"
                    type="number"
                    min="1"
                    value={lessonOrder}
                    onChange={(e) => setLessonOrder(Number(e.target.value) || 1)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-video" className="text-xs font-bold">
                  URL do Vídeo (YouTube, Vimeo ou Skip Cloud)
                </Label>
                <Input
                  id="lesson-video"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                  className="rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lesson-content" className="text-xs font-bold">
                  Conteúdo / Roteiro da Aula (Markdown e Instruções Práticas)
                </Label>
                <Textarea
                  id="lesson-content"
                  placeholder="Descreva o passo a passo da aula prática e orientações didáticas..."
                  value={lessonContent}
                  onChange={(e) => setLessonContent(e.target.value)}
                  rows={3}
                  className="rounded-xl resize-none font-mono text-xs"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl gap-2"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>{loading ? 'Criando Aula...' : 'Criar Aula'}</span>
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
