import React, { useState, useEffect } from 'react'
import {
  MessageSquare,
  Search,
  ShieldCheck,
  Send,
  Pin,
  CheckCircle,
  HelpCircle,
  Lightbulb,
  Users,
  Lock,
  Trash2,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import type { CourseForumThreadRecord } from '@/types/community'
import {
  listCourseForumThreads,
  createCourseForumThread,
  deleteCourseForumThread,
} from '@/services/courseForumLabService'
import pb from '@/lib/pocketbase/client'

interface CourseForumViewProps {
  courseId: string
  courseTitle: string
  accentColor: string
  isEnrolled: boolean
  isAdmin: boolean
}

const CATEGORIES = ['Todas', 'Geral', 'Dúvidas', 'Dicas', 'Grupo de Estudo'] as const

const SUGGESTIONS = [
  'Qual é a melhor ordem para praticar as tarefas do Laboratório?',
  'Como vocês estão precificando este serviço para clientes locais?',
  'Alguém quer montar um Grupo de Estudo para revisar os projetos?',
  'Dica prática: atalhos que dobraram minha produtividade na aula 2',
]

export const CourseForumView: React.FC<CourseForumViewProps> = ({
  courseId,
  courseTitle,
  accentColor,
  isEnrolled,
  isAdmin,
}) => {
  const [threads, setThreads] = useState<CourseForumThreadRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas')
  const [searchQuery, setSearchQuery] = useState('')

  // Composer
  const [newTitle, setNewTitle] = useState('')
  const [newContent, setNewContent] = useState('')
  const [newCategory, setNewCategory] = useState<string>('Dúvidas')
  const [submitting, setSubmitting] = useState(false)

  const currentUserId = pb.authStore.record?.id
  const canPost = isEnrolled || isAdmin

  const loadThreads = async () => {
    setLoading(true)
    try {
      const data = await listCourseForumThreads(courseId, selectedCategory)
      setThreads(data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadThreads()
  }, [courseId, selectedCategory])

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canPost) {
      toast({
        variant: 'destructive',
        title: 'Acesso restrito',
        description: 'Matricule-se para publicar a primeira pergunta.',
      })
      return
    }

    if (!newTitle.trim() || !newContent.trim()) {
      toast({
        variant: 'destructive',
        title: 'Campos incompletos',
        description: 'Informe o título e o conteúdo da sua dúvida ou discussão.',
      })
      return
    }

    if (!currentUserId) {
      toast({
        variant: 'destructive',
        title: 'Login necessário',
        description: 'Entre na sua conta para publicar no fórum.',
      })
      return
    }

    setSubmitting(true)
    try {
      const created = await createCourseForumThread({
        course: courseId,
        user: currentUserId,
        title: newTitle.trim(),
        content: newContent.trim(),
        category: newCategory,
      })
      setThreads((prev) => [created, ...prev])
      setNewTitle('')
      setNewContent('')
      toast({
        title: 'Publicado no Fórum! 🎉',
        description: 'Sua pergunta ou dica já está visível para a turma e para o Professor IA.',
      })
    } catch {
      toast({
        variant: 'destructive',
        title: 'Erro ao publicar',
        description: 'Não foi possível gravar seu tópico no fórum. Tente novamente.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (threadId: string) => {
    if (!confirm('Deseja realmente excluir esta discussão do fórum?')) return
    const ok = await deleteCourseForumThread(threadId)
    if (ok) {
      setThreads((prev) => prev.filter((t) => t.id !== threadId))
      toast({
        title: 'Tópico removido',
        description: 'A discussão foi excluída com sucesso.',
      })
    }
  }

  const filteredThreads = threads.filter((t) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase().trim()
    return (
      (t.title || '').toLowerCase().includes(q) ||
      (t.content || '').toLowerCase().includes(q) ||
      (t.category || '').toLowerCase().includes(q)
    )
  })

  // Contagem por categoria
  const getCategoryCount = (cat: string) => {
    if (cat === 'Todas') return threads.length
    return threads.filter((t) => t.category === cat).length
  }

  return (
    <div className="space-y-8">
      {/* Header com Chip Moderador e Busca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-indigo-950 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-xl sm:text-2xl font-black text-white">Fórum de Discussão</h3>
            <Badge className="bg-indigo-950 text-indigo-300 border border-indigo-800 text-[10px] font-bold gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-400" />
              <span>Moderado por Professor IA & Instrutores</span>
            </Badge>
          </div>
          <p className="text-xs text-neutral-400">
            Tire dúvidas sobre os laboratórios, compartilhe resultados e troque experiências com
            outros alunos de {courseTitle}.
          </p>
        </div>

        {/* Busca */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar discussões..."
            className="pl-9 bg-[#1E1B4B]/30 border-indigo-950 text-xs text-white rounded-xl placeholder:text-neutral-500"
          />
        </div>
      </div>

      {/* Chips de Categorias com contagem */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((cat) => {
          const count = getCategoryCount(cat)
          const isSelected = selectedCategory === cat

          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-1.5 border ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-md'
                  : 'bg-[#1E1B4B]/40 text-neutral-300 border-indigo-950 hover:bg-indigo-950/60'
              }`}
            >
              <span>{cat}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  isSelected ? 'bg-indigo-800 text-white' : 'bg-indigo-950 text-indigo-300'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Sugestões de perguntas prontas clicáveis */}
      <div className="p-4 rounded-2xl bg-[#1E1B4B]/30 border border-indigo-950 space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Dúvidas Frequentes & Sugestões Prontas (clique para usar):</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((sug, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setNewTitle(sug)
                if (!newCategory) setNewCategory('Dúvidas')
              }}
              className="text-[11px] px-3 py-1 rounded-lg bg-[#0D091B]/80 hover:bg-indigo-950 border border-indigo-900/60 text-neutral-300 hover:text-white transition text-left"
            >
              💡 {sug}
            </button>
          ))}
        </div>
      </div>

      {/* Composer de Nova Discussão OU Aviso de Matrícula */}
      <div className="rounded-2xl border border-indigo-900/60 bg-[#1E1B4B]/40 p-5 space-y-4">
        {canPost ? (
          <form onSubmit={handleCreateThread} className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-black text-white flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                <span>Nova Pergunta ou Discussão</span>
              </span>

              {/* Seletor de Categoria */}
              <div className="flex items-center gap-1 text-xs">
                <span className="text-[11px] text-neutral-400 mr-1">Categoria:</span>
                {(['Dúvidas', 'Geral', 'Dicas', 'Grupo de Estudo'] as const).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewCategory(c)}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                      newCategory === c
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-indigo-950/60 text-indigo-300 border-indigo-900'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título da dúvida ou assunto..."
              className="bg-[#0D091B]/80 border-indigo-950 text-xs text-white rounded-xl placeholder:text-neutral-500"
            />

            <Textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Descreva detalhadamente o que você precisa ou a dica que deseja compartilhar com a turma..."
              rows={3}
              className="bg-[#0D091B]/80 border-indigo-950 text-xs text-white rounded-xl placeholder:text-neutral-500 resize-none"
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] text-neutral-500">
                A resposta será notificada na sua central de notificações.
              </span>
              <Button
                type="submit"
                disabled={submitting}
                size="sm"
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Publicando...' : 'Publicar no Fórum'}</span>
              </Button>
            </div>
          </form>
        ) : (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-200">
                  Matricule-se para publicar a primeira pergunta.
                </p>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  A leitura das dúvidas é pública, mas a criação de tópicos e respostas é exclusiva
                  para alunos matriculados.
                </p>
              </div>
            </div>
            <a
              href="#checkout"
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs"
            >
              Garantir Minha Vaga
            </a>
          </div>
        )}
      </div>

      {/* Lista de discussões */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center text-xs text-neutral-500">
            Carregando tópicos do fórum...
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#1E1B4B]/20 border border-indigo-950 text-center space-y-2">
            <p className="text-xs text-neutral-400">
              Nenhuma discussão encontrada nesta categoria.
            </p>
            <p className="text-[11px] text-neutral-500">
              Seja o primeiro a publicar sua dúvida ou compartilhar uma dica com a comunidade!
            </p>
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const isOwner = currentUserId && thread.user === currentUserId
            const canDelete = isOwner || isAdmin

            return (
              <div
                key={thread.id}
                className="p-4 sm:p-5 rounded-2xl border border-indigo-950 bg-[#1E1B4B]/30 hover:border-indigo-800/80 transition space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold text-indigo-300 border-indigo-800 bg-indigo-950/60"
                      >
                        {thread.category || 'Geral'}
                      </Badge>
                      {thread.is_pinned && (
                        <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] gap-1">
                          <Pin className="w-2.5 h-2.5" /> Fixado
                        </Badge>
                      )}
                      <h4 className="text-sm font-bold text-white">{thread.title}</h4>
                    </div>
                  </div>

                  {canDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDelete(thread.id)}
                      className="text-neutral-500 hover:text-red-400 h-7 w-7 p-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>

                <p className="text-xs text-neutral-300 whitespace-pre-wrap leading-relaxed">
                  {thread.content}
                </p>

                <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-2 border-t border-indigo-950">
                  <div className="flex items-center gap-2">
                    <span>
                      Publicado por{' '}
                      <span className="text-neutral-300 font-semibold">
                        {(thread as any).expand?.user?.name || 'Aluno MUDAR'}
                      </span>
                    </span>
                    <span>·</span>
                    <span>
                      {thread.created
                        ? new Date(thread.created).toLocaleDateString('pt-BR')
                        : 'Recente'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-indigo-300">
                    <MessageSquare className="w-3 h-3" />
                    <span>{thread.answers_count || 0} respostas</span>
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
export default CourseForumView
