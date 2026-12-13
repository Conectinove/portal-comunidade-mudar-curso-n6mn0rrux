import React, { useEffect, useState } from 'react'
import { Sparkles, Loader2, Copy, Check, Users, BookOpen, Settings } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { toast } from '@/hooks/use-toast'
import { updateClassLesson } from '@/services/community'

export interface IAAssistenteCursoLessonLite {
  id: string
  title: string
  order: number
  summary?: string
}

interface IAAssistenteCursoPanelProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseTitle: string
  courseSlug: string
  courseId?: string
  classId?: string
  lessons?: IAAssistenteCursoLessonLite[]
  canCreateContent: boolean
  defaultArea?: 'conteudo' | 'alunos' | 'configuracao'
  onOpenAdminManagement?: () => void
  onOpenCourseSettings?: () => void
  onLessonUpdated?: (lesson: IAAssistenteCursoLessonLite) => void
}

interface AlunoLite {
  id: string
  nome: string
}

type AreaKey = 'conteudo' | 'alunos' | 'configuracao'

const AREAS: { key: AreaKey; label: string; icon: React.ReactNode }[] = [
  { key: 'conteudo', label: 'Conteúdo', icon: <BookOpen className="h-3.5 w-3.5" /> },
  { key: 'alunos', label: 'Alunos', icon: <Users className="h-3.5 w-3.5" /> },
  { key: 'configuracao', label: 'Configuração geral', icon: <Settings className="h-3.5 w-3.5" /> },
]

async function gerarTextoComIA(
  prompt: string,
  courseTitle: string,
  courseSlug: string,
): Promise<string> {
  const data = (await pb.send('/backend/v1/turbo-ai/generate', {
    method: 'POST',
    body: {
      prompt,
      type: 'texto',
      course_title: courseTitle,
      course_slug: courseSlug,
    },
  })) as Record<string, unknown>

  const raw = data?.content ?? data?.text ?? data?.html ?? data?.result ?? data?.data ?? data
  if (typeof raw === 'string' && raw.trim()) return raw
  try {
    return JSON.stringify(raw, null, 2)
  } catch {
    return String(raw ?? '')
  }
}

export const IAAssistenteCursoPanel: React.FC<IAAssistenteCursoPanelProps> = ({
  open,
  onOpenChange,
  courseTitle,
  courseSlug,
  courseId,
  classId,
  lessons,
  canCreateContent,
  defaultArea = 'conteudo',
  onOpenAdminManagement,
  onOpenCourseSettings,
  onLessonUpdated,
}) => {
  const [area, setArea] = useState<AreaKey>(defaultArea)
  const [lessonList, setLessonList] = useState<IAAssistenteCursoLessonLite[]>(lessons || [])
  const [selectedLessonId, setSelectedLessonId] = useState('')
  const [briefingConteudo, setBriefingConteudo] = useState('')
  const [conteudoGerado, setConteudoGerado] = useState('')
  const [alunos, setAlunos] = useState<AlunoLite[]>([])
  const [selectedAlunoId, setSelectedAlunoId] = useState('')
  const [contextoAluno, setContextoAluno] = useState('')
  const [mensagemGerada, setMensagemGerada] = useState('')
  const [gerando, setGerando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [copiado, setCopiado] = useState(false)

  // Hooks ANTES de qualquer retorno condicional (regra do projeto)
  useEffect(() => {
    if (!open) return
    if (lessons && lessons.length > 0) {
      setLessonList(lessons)
      return
    }
    if (!classId) return
    let ativo = true
    pb.collection('classroom_lessons')
      .getFullList({
        filter: `class_id = "${classId}"`,
        sort: 'order',
        requestKey: null,
      })
      .then((items) => {
        if (!ativo) return
        setLessonList(
          items.map((l) => ({
            id: l.id,
            title: String((l as Record<string, unknown>).title ?? 'Aula'),
            order: Number((l as Record<string, unknown>).order ?? 0),
            summary: String((l as Record<string, unknown>).summary ?? ''),
          })),
        )
      })
      .catch(() => {
        if (ativo) setLessonList([])
      })
    return () => {
      ativo = false
    }
  }, [open, classId, lessons])

  useEffect(() => {
    if (!open || area !== 'alunos') return
    let ativo = true
    const filter = classId ? `class = "${classId}"` : courseId ? `course = "${courseId}"` : ''
    pb.collection('enrollments')
      .getFullList({
        filter,
        sort: '-created',
        expand: 'student',
        requestKey: null,
      })
      .then((items) => {
        if (!ativo) return
        setAlunos(
          items.map((e) => {
            const rec = e as Record<string, unknown>
            const student = (rec.expand as Record<string, Record<string, unknown>> | undefined)
              ?.student
            return {
              id: e.id,
              nome:
                String(student?.name ?? '') ||
                String(rec.student_name ?? '') ||
                String(student?.email ?? rec.student_email ?? 'Aluno'),
            }
          }),
        )
      })
      .catch(() => {
        if (ativo) setAlunos([])
      })
    return () => {
      ativo = false
    }
  }, [open, area, classId, courseId])

  if (!canCreateContent) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-black">
              <Sparkles className="h-4 w-4 text-violet-600" /> IA do Curso
            </DialogTitle>
            <DialogDescription className="text-xs">
              Você não tem permissão de criação de conteúdo. Peça ao administrador para habilitar
              edição avançada com IA.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    )
  }

  const handleGerarConteudo = async () => {
    const aula = lessonList.find((l) => l.id === selectedLessonId) || lessonList[0]
    if (!aula) {
      toast({ title: 'Nenhuma aula encontrada nesta turma.' })
      return
    }
    setGerando(true)
    setConteudoGerado('')
    try {
      const prompt = [
        `Curso: ${courseTitle} (${courseSlug}).`,
        `Aula: ${aula.title}.`,
        briefingConteudo.trim()
          ? `Instruções do professor: ${briefingConteudo.trim()}`
          : 'Gere o conteúdo completo da aula em português do Brasil, com introdução, tópicos e fechamento prático.',
      ].join(' ')
      const texto = await gerarTextoComIA(prompt, courseTitle, courseSlug)
      setConteudoGerado(texto)
    } catch (err) {
      console.warn('IA do Curso (conteúdo) falhou:', err)
      toast({
        title: 'Não foi possível gerar o conteúdo agora.',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setGerando(false)
    }
  }

  const handleSalvarConteudo = async () => {
    const aula = lessonList.find((l) => l.id === selectedLessonId) || lessonList[0]
    if (!aula || !conteudoGerado.trim()) return
    setSalvando(true)
    try {
      await updateClassLesson(aula.id, { summary: conteudoGerado })
      onLessonUpdated?.({ ...aula, summary: conteudoGerado })
      toast({ title: 'Conteúdo salvo na aula com sucesso!' })
    } catch (err) {
      console.warn('IA do Curso (salvar conteúdo) falhou:', err)
      toast({ title: 'Erro ao salvar o conteúdo na aula.', variant: 'destructive' })
    } finally {
      setSalvando(false)
    }
  }

  const handleGerarMensagemAluno = async () => {
    const aluno = alunos.find((a) => a.id === selectedAlunoId) || alunos[0]
    if (!aluno) {
      toast({ title: 'Nenhum aluno matriculado encontrado.' })
      return
    }
    setGerando(true)
    setMensagemGerada('')
    try {
      const prompt = [
        `Curso: ${courseTitle} (${courseSlug}).`,
        `Escreva uma mensagem de feedback/acompanhamento para o aluno ${aluno.nome}, em português do Brasil, tom acolhedor e profissional.`,
        contextoAluno.trim() ? `Contexto: ${contextoAluno.trim()}` : '',
      ]
        .filter(Boolean)
        .join(' ')
      const texto = await gerarTextoComIA(prompt, courseTitle, courseSlug)
      setMensagemGerada(texto)
    } catch (err) {
      console.warn('IA do Curso (alunos) falhou:', err)
      toast({
        title: 'Não foi possível gerar a mensagem agora.',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setGerando(false)
    }
  }

  const handleCopiarMensagem = async () => {
    if (!mensagemGerada.trim()) return
    try {
      await navigator.clipboard.writeText(mensagemGerada)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      toast({ title: 'Não foi possível copiar automaticamente.', variant: 'destructive' })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-black">
            <Sparkles className="h-4 w-4 text-violet-600" /> IA do Curso — {courseTitle}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Edição avançada com IA para conteúdo, alunos e configuração geral do curso.
          </DialogDescription>
        </DialogHeader>

        <div
          role="tablist"
          aria-label="Áreas da IA do curso"
          className="flex flex-wrap items-center gap-2"
        >
          {AREAS.map((a) => (
            <button
              key={a.key}
              type="button"
              role="tab"
              aria-selected={area === a.key}
              onClick={() => setArea(a.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-500 ${
                area === a.key
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'border border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/40'
              }`}
            >
              {a.icon}
              {a.label}
            </button>
          ))}
        </div>

        {area === 'conteudo' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="ia-curso-aula" className="text-xs font-bold">
                Aula a editar
              </Label>
              <select
                id="ia-curso-aula"
                value={selectedLessonId || lessonList[0]?.id || ''}
                onChange={(e) => setSelectedLessonId(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-bold"
              >
                {lessonList.length === 0 && <option value="">Nenhuma aula encontrada</option>}
                {lessonList.map((l) => (
                  <option key={l.id} value={l.id}>
                    Aula #{l.order}: {l.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ia-curso-briefing" className="text-xs font-bold">
                Instruções para a IA (opcional)
              </Label>
              <Textarea
                id="ia-curso-briefing"
                value={briefingConteudo}
                onChange={(e) => setBriefingConteudo(e.target.value)}
                placeholder="Ex.: gerar a aula focada em prática de redação para concursos"
                className="min-h-[72px] rounded-xl text-xs"
              />
            </div>
            <Button
              type="button"
              onClick={() => void handleGerarConteudo()}
              disabled={gerando || lessonList.length === 0}
              className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white text-xs font-bold gap-2"
            >
              {gerando ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {gerando ? 'Gerando...' : 'Gerar conteúdo com IA'}
            </Button>
            {conteudoGerado && (
              <div className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
                <Label htmlFor="ia-curso-resultado" className="text-xs font-bold">
                  Conteúdo gerado
                </Label>
                <Textarea
                  id="ia-curso-resultado"
                  value={conteudoGerado}
                  onChange={(e) => setConteudoGerado(e.target.value)}
                  className="min-h-[140px] rounded-xl text-xs bg-background"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleSalvarConteudo()}
                  disabled={salvando || !conteudoGerado.trim()}
                  className="rounded-xl text-xs font-bold gap-1.5"
                >
                  {salvando ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Salvar na aula
                </Button>
              </div>
            )}
          </div>
        )}

        {area === 'alunos' && (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="ia-curso-aluno" className="text-xs font-bold">
                Aluno
              </Label>
              <select
                id="ia-curso-aluno"
                value={selectedAlunoId || alunos[0]?.id || ''}
                onChange={(e) => setSelectedAlunoId(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-bold"
              >
                {alunos.length === 0 && <option value="">Nenhum aluno matriculado</option>}
                {alunos.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ia-curso-contexto" className="text-xs font-bold">
                Contexto da mensagem (opcional)
              </Label>
              <Textarea
                id="ia-curso-contexto"
                value={contextoAluno}
                onChange={(e) => setContextoAluno(e.target.value)}
                placeholder="Ex.: aluno parou de acessar há duas semanas, reforçar prazo do módulo final"
                className="min-h-[72px] rounded-xl text-xs"
              />
            </div>
            <Button
              type="button"
              onClick={() => void handleGerarMensagemAluno()}
              disabled={gerando || alunos.length === 0}
              className="rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 text-white text-xs font-bold gap-2"
            >
              {gerando ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {gerando ? 'Gerando...' : 'Gerar mensagem com IA'}
            </Button>
            {mensagemGerada && (
              <div className="space-y-2 rounded-2xl border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-900 dark:bg-violet-950/30">
                <Label htmlFor="ia-curso-mensagem" className="text-xs font-bold">
                  Mensagem gerada
                </Label>
                <Textarea
                  id="ia-curso-mensagem"
                  value={mensagemGerada}
                  onChange={(e) => setMensagemGerada(e.target.value)}
                  className="min-h-[120px] rounded-xl text-xs bg-background"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCopiarMensagem()}
                  className="rounded-xl text-xs font-bold gap-1.5"
                >
                  {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiado ? 'Copiado!' : 'Copiar mensagem'}
                </Button>
              </div>
            )}
          </div>
        )}

        {area === 'configuracao' && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Configuração geral do curso (KPIs, loja, preços, templates, design) continua nos
              painéis já existentes — abertos a partir daqui, sem entradas duplicadas.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {onOpenAdminManagement && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false)
                    onOpenAdminManagement()
                  }}
                  className="rounded-xl bg-violet-600 text-white text-xs font-bold gap-1.5"
                >
                  <Settings className="h-3.5 w-3.5" /> Gestão do Curso
                </Button>
              )}
              {onOpenCourseSettings && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onOpenChange(false)
                    onOpenCourseSettings()
                  }}
                  className="rounded-xl border-violet-300 text-violet-700 text-xs font-bold gap-1.5 dark:border-violet-800 dark:text-violet-300"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Design do Curso
                </Button>
              )}
              {!onOpenAdminManagement && !onOpenCourseSettings && (
                <Badge variant="secondary" className="rounded-lg text-[10px]">
                  Abra pela aba Turmas da Gestão para acessar os painéis de configuração
                </Badge>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export default IAAssistenteCursoPanel
