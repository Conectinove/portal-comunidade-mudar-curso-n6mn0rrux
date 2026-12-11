import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Plus, Trash2, BookOpen } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import { getUserPermissions } from '@/lib/roles'

type LessonDraft = { title: string; duration_minutes: number }
type ModuleDraft = { title: string; lessons: LessonDraft[] }

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)

export default function InstructorNovoCurso() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const permissions = useMemo(() => getUserPermissions(pb.authStore.record as any), [])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('497')
  const [category, setCategory] = useState('')
  const [level, setLevel] = useState('')
  const [cover, setCover] = useState('')
  const [published, setPublished] = useState(false)
  const [modules, setModules] = useState<ModuleDraft[]>([
    { title: 'Módulo 1', lessons: [{ title: '', duration_minutes: 0 }] },
  ])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!permissions.isProfessor && !permissions.isAdminMaster) {
    return (
      <div className="container mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Acesso restrito</h1>
        <p className="mt-2 text-muted-foreground">
          Apenas instrutores e administradores podem cadastrar cursos.
        </p>
        <Button asChild className="mt-6">
          <Link to="/planos-e-cursos">Voltar para os cursos</Link>
        </Button>
      </div>
    )
  }

  const updateModule = (mi: number, patch: Partial<ModuleDraft>) =>
    setModules((current) => current.map((m, i) => (i === mi ? { ...m, ...patch } : m)))

  const updateLesson = (mi: number, li: number, patch: Partial<LessonDraft>) =>
    setModules((current) =>
      current.map((m, i) =>
        i === mi
          ? { ...m, lessons: m.lessons.map((l, j) => (j === li ? { ...l, ...patch } : l)) }
          : m,
      ),
    )

  const addModule = () =>
    setModules((current) => [
      ...current,
      { title: '', lessons: [{ title: '', duration_minutes: 0 }] },
    ])

  const removeModule = (mi: number) =>
    setModules((current) => (current.length > 1 ? current.filter((_, i) => i !== mi) : current))

  const addLesson = (mi: number) =>
    updateModule(mi, { lessons: [...modules[mi].lessons, { title: '', duration_minutes: 0 }] })

  const removeLesson = (mi: number, li: number) =>
    updateModule(mi, {
      lessons: modules[mi].lessons.filter((_, j) => j !== li),
    })

  const handleSubmit = async () => {
    setError('')
    if (!title.trim()) {
      setError('Informe o título do curso.')
      return
    }
    const priceNumber = Number(String(price).replace(',', '.')) || 0
    setSaving(true)
    try {
      // 1) Curso (coleção courses — mesmos campos usados em /curso/:id)
      const slugBase = slugify(title) || `curso-${Date.now()}`
      let slug = slugBase
      try {
        await pb.collection('courses').getFirstListItem(`slug = "${slug}"`)
        slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`
      } catch (_) {
        /* slug livre */
      }
      const course = await pb.collection('courses').create({
        title: title.trim(),
        slug,
        description: description.trim(),
        price: priceNumber,
        original_price: priceNumber,
        category: category.trim(),
        level: level.trim(),
        course_cover: cover.trim(),
        is_published: published,
        active: true,
      })

      // 2) Módulos (course_modules) e aulas (classroom_lessons)
      const moduleErrors: string[] = []
      for (let mi = 0; mi < modules.length; mi++) {
        const mod = modules[mi]
        const modTitle = mod.title.trim() || `Módulo ${mi + 1}`
        let moduleId = ''
        try {
          const created = await pb.collection('course_modules').create({
            course: course.id,
            title: modTitle,
            slug: slugify(modTitle) || `modulo-${mi + 1}`,
            order: mi + 1,
          })
          moduleId = created.id
        } catch (err: any) {
          moduleErrors.push(`Módulo "${modTitle}": ${err?.message || 'erro ao criar'}`)
          continue
        }
        for (let li = 0; li < mod.lessons.length; li++) {
          const lesson = mod.lessons[li]
          const lessonTitle = lesson.title.trim()
          if (!lessonTitle) continue
          try {
            await pb.collection('classroom_lessons').create({
              // classroom_lessons vincula por course_id (texto) e module_id (texto),
              // não por relation — ver courseProgressService.ts.
              course_id: course.id,
              module_id: moduleId,
              title: lessonTitle,
              track: 'Metodologia & Rotina',
              published: true,
              order: li + 1,
              duration_minutes: Number(lesson.duration_minutes) || 0,
            })
          } catch (err: any) {
            moduleErrors.push(`Aula "${lessonTitle}": ${err?.message || 'erro ao criar'}`)
          }
        }
      }

      toast({
        title: 'Curso criado!',
        description: moduleErrors.length
          ? `Curso salvo, mas algumas aulas falharam: ${moduleErrors.slice(0, 2).join('; ')}`
          : 'O curso já aparece na lista de cursos.',
      })
      navigate(`/comunidade/curso/${course.id}`)
    } catch (err: any) {
      setError(
        err?.message || 'Não foi possível criar o curso. Verifique os campos e tente novamente.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Link
        to="/instrutor"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar para a Área do instrutor
      </Link>

      <h1 className="mt-4 flex items-center gap-2 text-2xl font-bold">
        <BookOpen className="h-6 w-6 text-violet-600" aria-hidden="true" /> Criar novo curso
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Cadastre o curso com título, preço e capa, e monte a grade com módulos e aulas.
      </p>

      <Card className="mt-6">
        <CardContent className="space-y-5 pt-6">
          <div>
            <Label htmlFor="curso-titulo">Título do curso *</Label>
            <Input
              id="curso-titulo"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Excel Essencial para o Trabalho"
              autoComplete="off"
            />
          </div>
          <div>
            <Label htmlFor="curso-descricao">Descrição</Label>
            <Textarea
              id="curso-descricao"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="O que o aluno vai aprender neste curso"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="curso-preco">Preço (R$)</Label>
              <Input
                id="curso-preco"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                autoComplete="off"
                placeholder="497"
              />
            </div>
            <div>
              <Label htmlFor="curso-categoria">Categoria</Label>
              <Input
                id="curso-categoria"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                autoComplete="off"
                placeholder="Ex.: Tecnologia & Dados"
              />
            </div>
            <div>
              <Label htmlFor="curso-nivel">Nível</Label>
              <Input
                id="curso-nivel"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                autoComplete="off"
                placeholder="Ex.: Iniciante"
              />
            </div>
            <div>
              <Label htmlFor="curso-capa">URL da capa</Label>
              <Input
                id="curso-capa"
                type="url"
                value={cover}
                onChange={(e) => setCover(e.target.value)}
                autoComplete="off"
                placeholder="https://…"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="curso-publicado" checked={published} onCheckedChange={setPublished} />
            <Label htmlFor="curso-publicado" className="cursor-pointer">
              Publicar imediatamente na lista de cursos
            </Label>
          </div>

          {/* Grade de módulos e aulas */}
          <div className="space-y-4 border-t pt-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Grade do curso</h2>
              <Button type="button" variant="outline" size="sm" onClick={addModule}>
                <Plus className="mr-1 h-4 w-4" aria-hidden="true" /> Módulo
              </Button>
            </div>
            {modules.map((mod, mi) => (
              <Card key={mi}>
                <CardContent className="space-y-3 pt-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">Módulo {mi + 1}</Badge>
                    <Input
                      value={mod.title}
                      onChange={(e) => updateModule(mi, { title: e.target.value })}
                      placeholder={`Título do módulo ${mi + 1}`}
                      aria-label={`Título do módulo ${mi + 1}`}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeModule(mi)}
                      disabled={modules.length === 1}
                      aria-label={`Remover módulo ${mi + 1}`}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" aria-hidden="true" />
                    </Button>
                  </div>
                  <ul className="space-y-2">
                    {mod.lessons.map((lesson, li) => (
                      <li key={li} className="flex items-center gap-2">
                        <Input
                          value={lesson.title}
                          onChange={(e) => updateLesson(mi, li, { title: e.target.value })}
                          placeholder={`Aula ${li + 1} — título`}
                          aria-label={`Título da aula ${li + 1} do módulo ${mi + 1}`}
                        />
                        <Input
                          className="w-24"
                          value={lesson.duration_minutes || ''}
                          onChange={(e) =>
                            updateLesson(mi, li, { duration_minutes: Number(e.target.value) || 0 })
                          }
                          inputMode="numeric"
                          placeholder="min"
                          aria-label={`Duração da aula ${li + 1} do módulo ${mi + 1} em minutos`}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeLesson(mi, li)}
                          disabled={mod.lessons.length === 1}
                          aria-label={`Remover aula ${li + 1} do módulo ${mi + 1}`}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addLesson(mi)}
                    className="text-violet-600"
                  >
                    <Plus className="mr-1 h-4 w-4" aria-hidden="true" /> Aula
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button onClick={handleSubmit} disabled={saving} className="w-full" size="lg">
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Criando curso…
              </>
            ) : (
              'Criar curso com a grade'
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
