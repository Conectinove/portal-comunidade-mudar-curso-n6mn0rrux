import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Loader2, Upload } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { getUserPermissions } from '@/lib/roles'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Award } from 'lucide-react'

const TRACKS = [
  'Português',
  'Matemática',
  'Redação',
  'Informática',
  'Metodologia & Rotina',
  'Geral',
]
const TYPES = ['PDF', 'Resumo', 'Embed', 'HTML']

interface InstructorCourse {
  id: string
  title: string
}

/**
 * Área do instrutor (/instrutor): upload de materiais (study_materials)
 * vinculados aos cursos em que o professor aparece como instructor_name.
 * Acesso: role professor ou admin_master (src/lib/permissions.ts).
 */
export default function InstructorMateriaisPage() {
  const { user } = useAuth()
  const perms = useMemo(() => getUserPermissions(user), [user])
  const [courses, setCourses] = useState<InstructorCourse[]>([])
  const [loadingCourses, setLoadingCourses] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [form, setForm] = useState({
    title: '',
    description: '',
    track: 'Geral',
    type: 'PDF',
    courseId: '',
    isPremium: false,
    file: null as File | null,
  })

  useEffect(() => {
    let cancelled = false
    if (!perms.isProfessor || !user?.id) {
      setLoadingCourses(false)
      return
    }
    ;(async () => {
      try {
        // Cursos onde o professor é o instrutor (instructor_name = nome do usuário)
        const list = await pb.collection('courses').getFullList({
          filter: `instructor_name ~ "${(user.name || '').replace(/"/g, '\\"')}"`,
          fields: 'id,title',
          sort: 'title',
          requestKey: null,
        })
        if (!cancelled) setCourses(list.map((c) => ({ id: c.id, title: (c as any).title })))
      } catch {
        if (!cancelled) setCourses([])
      } finally {
        if (!cancelled) setLoadingCourses(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [perms.isProfessor, user?.id, user?.name])

  if (!user) return null
  if (!perms.isProfessor) {
    return (
      <EmptyState
        icon={<Award className="h-10 w-10" aria-hidden="true" />}
        title="Área do instrutor"
        description="Esta área é exclusiva para instrutores e administradores."
      />
    )
  }

  const metricsUrl = '/instrutor/metricas'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')
    if (!form.title.trim() || !form.file) {
      setErrorMsg('Preencha o título e selecione o arquivo do material.')
      return
    }
    setIsSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('title', form.title.trim())
      fd.append('description', form.description.trim())
      fd.append('track', form.track)
      fd.append('type', form.type)
      fd.append('published', 'true')
      fd.append('is_premium', String(form.isPremium))
      if (form.courseId) {
        // campo "course" adicionado a study_materials pela mig 1775000320
        fd.append('course', form.courseId)
      }
      fd.append('uploaded_by', user.id)
      fd.append('file', form.file)

      await pb.collection('study_materials').create(fd, { requestKey: null })
      setSuccessMsg('Material enviado com sucesso! Ele já aparece em /comunidade/materiais.')
      setForm({
        title: '',
        description: '',
        track: 'Geral',
        type: 'PDF',
        courseId: '',
        isPremium: false,
        file: null,
      })
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `Falha ao enviar: ${err.message}` : 'Falha ao enviar o material.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Área do instrutor</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Envie materiais de estudo vinculados aos seus cursos. Alunos veem tudo em{' '}
            <Link to="/comunidade/materiais" className="font-semibold underline">
              /comunidade/materiais
            </Link>
            .
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="rounded-full font-bold">
          <Link to={metricsUrl}>Ver métricas e alunos</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Upload className="h-5 w-5 text-violet-600" aria-hidden="true" /> Novo material
          </CardTitle>
          <CardDescription>Título, disciplina, formato e arquivo (obrigatórios).</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mat-title">Título do material</Label>
              <Input
                id="mat-title"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                required
                autoComplete="off"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mat-desc">Descrição</Label>
              <Textarea
                id="mat-desc"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={3}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mat-track">Disciplina (trilha)</Label>
                <Select
                  value={form.track}
                  onValueChange={(v) => setForm((f) => ({ ...f, track: v }))}
                >
                  <SelectTrigger id="mat-track">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRACKS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mat-type">Formato</Label>
                <Select
                  value={form.type}
                  onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}
                >
                  <SelectTrigger id="mat-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mat-course">Vincular ao curso</Label>
              {loadingCourses ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Carregando
                  seus cursos…
                </p>
              ) : courses.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Nenhum curso encontrado com seu nome como instrutor. O material será publicado sem
                  vínculo de curso.
                </p>
              ) : (
                <Select
                  value={form.courseId || 'none'}
                  onValueChange={(v) => setForm((f) => ({ ...f, courseId: v === 'none' ? '' : v }))}
                >
                  <SelectTrigger id="mat-course">
                    <SelectValue placeholder="Selecione um curso" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sem vínculo</SelectItem>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor="mat-premium">Conteúdo exclusivo premium</Label>
                <p className="text-xs text-muted-foreground">
                  Só alunos Premium poderão acessar o arquivo completo.
                </p>
              </div>
              <Switch
                id="mat-premium"
                checked={form.isPremium}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isPremium: v }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="mat-file">Arquivo do material</Label>
              <Input
                id="mat-file"
                type="file"
                onChange={(e) => setForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
                required
              />
            </div>

            {errorMsg ? (
              <p
                className="rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300"
                role="alert"
              >
                {errorMsg}
              </p>
            ) : null}
            {successMsg ? (
              <p
                className="rounded-md bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                role="status"
              >
                <CheckCircle2 className="mr-1 inline h-4 w-4" aria-hidden="true" /> {successMsg}
              </p>
            ) : null}

            <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
              {isSubmitting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {isSubmitting ? 'Enviando…' : 'Enviar material'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
