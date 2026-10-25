import React, { useState, useEffect } from 'react'
import {
  MessageSquare,
  Pin,
  Lock,
  Eye,
  Heart,
  Plus,
  ArrowLeft,
  Send,
  CornerDownRight,
  Shield,
  Search,
  CheckCircle2,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useToast } from '@/hooks/use-toast'
import { usePortalConfig } from '@/hooks/usePortalConfig'
import {
  fetchForumCategories,
  fetchForumThreads,
  getForumThread,
  createForumThread,
  togglePinThread,
  toggleLockThread,
  toggleLikeThread,
  fetchForumReplies,
  createForumReply,
  toggleLikeReply,
  deleteForumThread,
  type ForumCategory,
  type ForumThread,
  type ForumReply,
} from '@/services/forumService'
import { awardUserXpAction } from '@/services/xpService'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'

export const ForumPage: React.FC = () => {
  const { user } = useAuth()
  const { toast } = useToast()
  const { config: portalConfig } = usePortalConfig()

  const [categories, setCategories] = useState<ForumCategory[]>([])
  const [selectedCategory, setSelectedCategory] = useState<ForumCategory | null>(null)
  const [threads, setThreads] = useState<ForumThread[]>([])
  const [activeThread, setActiveThread] = useState<ForumThread | null>(null)
  const [replies, setReplies] = useState<ForumReply[]>([])

  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortOption, setSortOption] = useState<string>('recents')

  // Modais e inputs
  const [newThreadModalOpen, setNewThreadModalOpen] = useState(false)
  const [newThreadTitle, setNewThreadTitle] = useState('')
  const [newThreadContent, setNewThreadContent] = useState('')
  const [newThreadCatId, setNewThreadCatId] = useState('')
  const [submittingThread, setSubmittingThread] = useState(false)

  // Resposta rápida / em árvore
  const [replyContent, setReplyContent] = useState('')
  const [replyingToId, setReplyingToId] = useState<string | null>(null)
  const [submittingReply, setSubmittingReply] = useState(false)

  const isStaff = user?.role === 'admin_master' || user?.role === 'professor'

  // Carrega categorias iniciais
  useEffect(() => {
    loadCategories()
  }, [])

  const loadCategories = async () => {
    setLoading(true)
    try {
      const cats = await fetchForumCategories()
      setCategories(cats)
      // Carrega tópicos gerais
      loadThreads(null)
    } catch (err: any) {
      toast({
        title: 'Erro ao carregar fórum',
        description: err?.message,
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  const loadThreads = async (cat: ForumCategory | null) => {
    try {
      const sort = sortOption === 'views' ? '-views,-created' : '-pinned,-created'
      const data = await fetchForumThreads({
        categoriaId: cat?.id,
        sort,
        search: searchTerm,
      })
      setThreads(data)
    } catch (err: any) {
      console.warn('Erro ao carregar tópicos:', err)
    }
  }

  // Ao mudar de categoria ou ordenação
  useEffect(() => {
    if (!activeThread) {
      loadThreads(selectedCategory)
    }
  }, [selectedCategory, sortOption, searchTerm])

  const handleSelectThread = async (t: ForumThread) => {
    setLoading(true)
    try {
      const full = await getForumThread(t.id)
      setActiveThread(full || t)
      const rep = await fetchForumReplies(t.id)
      setReplies(rep)
    } catch (err: any) {
      toast({ title: 'Erro ao abrir tópico', description: err.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateThread = async () => {
    if (!user?.id) {
      toast({
        title: 'Login necessário',
        description: 'Você precisa entrar para postar.',
        variant: 'destructive',
      })
      return
    }
    const catId = newThreadCatId || selectedCategory?.id || categories[0]?.id
    if (!catId || !newThreadTitle.trim() || !newThreadContent.trim()) {
      toast({
        title: 'Campos incompletos',
        description: 'Título e conteúdo são obrigatórios.',
        variant: 'destructive',
      })
      return
    }

    setSubmittingThread(true)
    try {
      const created = await createForumThread({
        categoria: catId,
        titulo: newThreadTitle.trim(),
        conteudo: newThreadContent.trim(),
        autor: user.id,
      })

      // Pontuação de XP por criar tópico
      try {
        await awardUserXpAction(user.id, 'forum_post', {
          referenceId: created.id,
          description: `Novo tópico criado no Fórum: ${created.titulo}`,
        })
        toast({
          title: '🏆 +15 XP Concedidos!',
          description: 'Obrigado por enriquecer a comunidade.',
        })
      } catch {
        /* intentionally ignored */
      }

      toast({ title: 'Tópico publicado com sucesso!' })
      setNewThreadModalOpen(false)
      setNewThreadTitle('')
      setNewThreadContent('')
      loadThreads(selectedCategory)
      handleSelectThread(created)
    } catch (err: any) {
      toast({ title: 'Erro ao publicar tópico', description: err.message, variant: 'destructive' })
    } finally {
      setSubmittingThread(false)
    }
  }

  const handleSendReply = async () => {
    if (!user?.id || !activeThread) {
      toast({
        title: 'Login necessário',
        description: 'Você precisa estar logado para responder.',
        variant: 'destructive',
      })
      return
    }
    if (activeThread.locked && !isStaff) {
      toast({
        title: 'Tópico trancado',
        description: 'Este tópico não aceita novas respostas.',
        variant: 'destructive',
      })
      return
    }
    if (!replyContent.trim()) return

    setSubmittingReply(true)
    try {
      const newRep = await createForumReply({
        thread: activeThread.id,
        autor: user.id,
        conteudo: replyContent.trim(),
        resposta_a: replyingToId || undefined,
      })

      // Pontuação de XP por resposta
      try {
        await awardUserXpAction(user.id, 'forum_reply', {
          referenceId: newRep.id,
          description: `Resposta no Fórum no tópico: ${activeThread.titulo}`,
        })
        toast({
          title: '✍️ +8 XP Concedidos!',
          description: 'Sua resposta apoia a jornada de outros alunos.',
        })
      } catch {
        /* intentionally ignored */
      }

      // Recarrega respostas
      const rep = await fetchForumReplies(activeThread.id)
      setReplies(rep)
      setReplyContent('')
      setReplyingToId(null)
      toast({ title: 'Resposta publicada!' })
    } catch (err: any) {
      toast({ title: 'Erro ao enviar resposta', description: err.message, variant: 'destructive' })
    } finally {
      setSubmittingReply(false)
    }
  }

  const handleToggleLike = async (t: ForumThread) => {
    if (!user?.id) {
      toast({
        title: 'Login necessário',
        description: 'Faça login para curtir.',
        variant: 'destructive',
      })
      return
    }
    try {
      const res = await toggleLikeThread(t.id, user.id)
      setActiveThread((prev) => (prev ? { ...prev, likes: res.likes } : null))
      setThreads((prev) =>
        prev.map((item) => (item.id === t.id ? { ...item, likes: res.likes } : item)),
      )
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleToggleLikeReply = async (rep: ForumReply) => {
    if (!user?.id) return
    try {
      const res = await toggleLikeReply(rep.id, user.id)
      setReplies((prev) =>
        prev.map((item) => (item.id === rep.id ? { ...item, likes: res.likes } : item)),
      )
    } catch {
      /* intentionally ignored */
    }
  }

  const handlePin = async (t: ForumThread) => {
    if (!isStaff) return
    try {
      const updated = await togglePinThread(t.id, !t.pinned)
      setActiveThread(updated)
      loadThreads(selectedCategory)
      toast({ title: updated.pinned ? 'Tópico fixado no topo' : 'Tópico desfixado' })
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleLock = async (t: ForumThread) => {
    if (!isStaff) return
    try {
      const updated = await toggleLockThread(t.id, !t.locked)
      setActiveThread(updated)
      loadThreads(selectedCategory)
      toast({ title: updated.locked ? 'Tópico trancado para respostas' : 'Tópico destrancado' })
    } catch (err: any) {
      toast({ title: 'Erro', description: err.message, variant: 'destructive' })
    }
  }

  const handleDelete = async (t: ForumThread) => {
    if (!confirm('Deseja realmente excluir este tópico e todas as suas respostas?')) return
    try {
      await deleteForumThread(t.id)
      toast({ title: 'Tópico excluído' })
      setActiveThread(null)
      loadThreads(selectedCategory)
    } catch (err: any) {
      toast({ title: 'Erro ao excluir', description: err.message, variant: 'destructive' })
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-6 animate-in fade-in-50 duration-300">
      {/* Top Banner Fórum Personalizado */}
      <div
        className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-900 via-indigo-950 to-slate-900 text-white p-6 md:p-8 shadow-xl"
        style={{
          borderBottom: portalConfig?.forum?.accentColor
            ? `3px solid ${portalConfig.forum.accentColor}`
            : undefined,
        }}
      >
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-xs font-semibold text-purple-200">
              <MessageSquare className="w-3.5 h-3.5 text-purple-300" />
              Espaço de Troca & Dúvidas
            </div>
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
              {portalConfig?.forum?.bannerTitle || 'Fórum da Comunidade MudarCurso'}
            </h1>
            <p className="text-sm md:text-base text-purple-200/80 max-w-xl">
              {portalConfig?.forum?.bannerSubtitle ||
                'Compartilhe experiências, tire dúvidas sobre as aulas, mostre seus projetos e receba orientações diretas de professores e colegas.'}
            </p>
          </div>

          <Button
            onClick={() => {
              setNewThreadCatId(selectedCategory?.id || categories[0]?.id || '')
              setNewThreadModalOpen(true)
            }}
            style={{
              backgroundColor: portalConfig?.forum?.accentColor || '#6B03ED',
            }}
            className="hover:opacity-90 text-white font-semibold text-xs gap-1.5 h-10 px-4 shadow-lg shrink-0"
          >
            <Plus className="w-4 h-4" /> Criar Novo Tópico
          </Button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* TELA DE DETALHES DO TÓPICO ATIVO */}
      {/* ============================================================== */}
      {activeThread ? (
        <div className="space-y-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setActiveThread(null)}
            className="text-xs gap-1.5 text-muted-foreground hover:text-foreground pl-0"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar aos tópicos
          </Button>

          {/* Card Principal do Tópico */}
          <Card className="border shadow-xs overflow-hidden">
            <CardHeader className="p-6 pb-4 bg-muted/10 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {activeThread.pinned && (
                      <Badge className="bg-amber-600 text-[10px] gap-1">
                        <Pin className="w-3 h-3" /> Fixado
                      </Badge>
                    )}
                    {activeThread.locked && (
                      <Badge variant="destructive" className="text-[10px] gap-1">
                        <Lock className="w-3 h-3" /> Trancado
                      </Badge>
                    )}
                    {activeThread.expand?.categoria && (
                      <Badge variant="outline" className="text-[10px]">
                        {activeThread.expand.categoria.icone} {activeThread.expand.categoria.nome}
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-xl font-extrabold text-foreground leading-snug">
                    {activeThread.titulo}
                  </CardTitle>
                </div>

                {/* Ações de Moderação */}
                {isStaff && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 gap-1"
                      onClick={() => handlePin(activeThread)}
                    >
                      <Pin className="w-3.5 h-3.5" />
                      {activeThread.pinned ? 'Desafixar' : 'Fixar'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8 gap-1"
                      onClick={() => handleLock(activeThread)}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {activeThread.locked ? 'Destrancar' : 'Trancar'}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs h-8 text-destructive hover:bg-destructive/10"
                      onClick={() => handleDelete(activeThread)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                )}
              </div>

              {/* Autor e data */}
              <div className="flex items-center justify-between pt-3 text-xs text-muted-foreground border-t">
                <div className="flex items-center gap-2.5">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={activeThread.expand?.autor?.avatar} />
                    <AvatarFallback>
                      {activeThread.expand?.autor?.name?.charAt(0) || 'A'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <span className="font-semibold text-foreground">
                      {activeThread.expand?.autor?.name || 'Membro da Comunidade'}
                    </span>
                    <span className="text-[11px] text-muted-foreground ml-2">
                      {new Date(activeThread.created).toLocaleString('pt-BR')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {activeThread.views || 0}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleToggleLike(activeThread)}
                    className={`flex items-center gap-1 font-semibold transition-colors ${
                      user?.id && (activeThread.likes || []).includes(user.id)
                        ? 'text-rose-600'
                        : 'hover:text-rose-600'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        user?.id && (activeThread.likes || []).includes(user.id)
                          ? 'fill-rose-600'
                          : ''
                      }`}
                    />
                    {(activeThread.likes || []).length}
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6 text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
              {activeThread.conteudo}
            </CardContent>
          </Card>

          {/* Seção de Respostas */}
          <div className="space-y-4">
            <h3 className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-600" />
              Respostas ({replies.length})
            </h3>

            {/* Caixa de Nova Resposta */}
            {!activeThread.locked || isStaff ? (
              <Card className="p-4 border bg-card">
                {replyingToId && (
                  <div className="flex items-center justify-between text-xs text-purple-600 bg-purple-500/10 p-2 rounded-md mb-2">
                    <span className="flex items-center gap-1">
                      <CornerDownRight className="w-3.5 h-3.5" /> Respondendo em árvore a um
                      comentário
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyingToId(null)}
                      className="font-bold hover:underline"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
                <Textarea
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                  placeholder="Escreva sua resposta para contribuir com a discussão..."
                  rows={3}
                  className="text-xs mb-2"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">
                    Sua contribuição rende +8 XP na comunidade.
                  </span>
                  <Button
                    size="sm"
                    onClick={handleSendReply}
                    disabled={submittingReply || !replyContent.trim()}
                    className="bg-purple-600 hover:bg-purple-500 text-white text-xs gap-1.5 h-8 px-4"
                  >
                    <Send className="w-3 h-3" />
                    {submittingReply ? 'Enviando...' : 'Responder'}
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="rounded-xl p-4 bg-muted/40 border text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                <Lock className="w-4 h-4 text-muted-foreground" />
                Este tópico foi trancado pela moderação e não aceita mais respostas.
              </div>
            )}

            {/* Lista de Respostas (com suporte a árvore visual) */}
            {replies.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground border rounded-xl border-dashed">
                Seja o primeiro a responder a este tópico!
              </div>
            ) : (
              <div className="space-y-3">
                {replies.map((rep) => {
                  const isNested = Boolean(rep.resposta_a)
                  const liked = user?.id && (rep.likes || []).includes(user.id)
                  return (
                    <Card
                      key={rep.id}
                      className={`p-4 border transition-colors ${
                        isNested
                          ? 'ml-6 sm:ml-10 border-l-2 border-l-purple-500 bg-muted/20'
                          : 'bg-card'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs pb-2 border-b">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={rep.expand?.autor?.avatar} />
                            <AvatarFallback>
                              {rep.expand?.autor?.name?.charAt(0) || 'U'}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-semibold text-foreground">
                            {rep.expand?.autor?.name || 'Membro'}
                          </span>
                          {rep.expand?.autor?.role === 'admin_master' && (
                            <Badge className="bg-purple-600 text-[9px] px-1.5 py-0">Admin</Badge>
                          )}
                          {rep.expand?.autor?.role === 'professor' && (
                            <Badge className="bg-indigo-600 text-[9px] px-1.5 py-0">
                              Professor
                            </Badge>
                          )}
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(rep.created).toLocaleString('pt-BR')}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleLikeReply(rep)}
                            className={`flex items-center gap-1 text-[11px] font-semibold ${
                              liked ? 'text-rose-600' : 'text-muted-foreground hover:text-rose-600'
                            }`}
                          >
                            <Heart className={`w-3 h-3 ${liked ? 'fill-rose-600' : ''}`} />
                            {(rep.likes || []).length}
                          </button>

                          {(!activeThread.locked || isStaff) && (
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingToId(rep.id)
                                window.scrollTo({ top: 300, behavior: 'smooth' })
                              }}
                              className="text-[11px] text-muted-foreground hover:text-purple-600 flex items-center gap-0.5"
                            >
                              <CornerDownRight className="w-3 h-3" /> Responder
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed">
                        {rep.conteudo}
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ============================================================== */
        /* TELA DE LISTA DE CATEGORIAS E TÓPICOS */
        /* ============================================================== */
        <div className="space-y-6">
          {/* Categorias em Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={`p-4 rounded-xl border text-left transition-all ${
                selectedCategory === null
                  ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                  : 'bg-card hover:bg-muted/40'
              }`}
            >
              <div className="text-2xl mb-1">🌟</div>
              <div className="font-bold text-sm">Todos os Tópicos</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Visão consolidada de todas as discussões
              </div>
            </button>

            {categories.map((c) => {
              const isSelected = selectedCategory?.id === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c)}
                  className={`p-4 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'border-purple-600 bg-purple-500/10 ring-1 ring-purple-600'
                      : 'bg-card hover:bg-muted/40'
                  }`}
                >
                  <div className="text-2xl mb-1">{c.icone || '💬'}</div>
                  <div className="font-bold text-sm truncate">{c.nome}</div>
                  <div className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {c.descricao}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Barra de Filtros e Busca de Tópicos */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar tópicos por palavras-chave..."
                className="pl-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={sortOption === 'recents' ? 'default' : 'outline'}
                onClick={() => setSortOption('recents')}
                className="text-xs h-8"
              >
                Mais Recentes
              </Button>
              <Button
                size="sm"
                variant={sortOption === 'views' ? 'default' : 'outline'}
                onClick={() => setSortOption('views')}
                className="text-xs h-8 gap-1"
              >
                <TrendingUp className="w-3.5 h-3.5" /> Mais Vistos
              </Button>
            </div>
          </div>

          {/* Lista de Tópicos */}
          <Card>
            <CardHeader className="p-4 pb-2 border-b">
              <CardTitle className="text-sm font-bold flex items-center justify-between">
                <span>
                  {selectedCategory
                    ? `${selectedCategory.icone || '💬'} ${selectedCategory.nome}`
                    : 'Todos os Tópicos Recentes'}
                </span>
                <span className="text-xs text-muted-foreground font-normal">
                  {threads.length} {threads.length === 1 ? 'discussão' : 'discussões'}
                </span>
              </CardTitle>
            </CardHeader>

            <CardContent className="p-0">
              {loading ? (
                <div className="text-center py-12 text-xs text-muted-foreground">
                  Carregando discussões...
                </div>
              ) : threads.length === 0 ? (
                <div className="text-center py-12 text-xs text-muted-foreground space-y-2">
                  <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground/50" />
                  <div>Nenhum tópico encontrado nesta categoria.</div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setNewThreadModalOpen(true)}
                    className="text-xs mt-2"
                  >
                    Iniciar primeira discussão
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {threads.map((t) => {
                    const isCompact = portalConfig?.forum?.cardStyle === 'compacto'
                    const showReplies = portalConfig?.forum?.showRepliesCount ?? true
                    const showLikes = portalConfig?.forum?.showLikesCount ?? true
                    const showViews = portalConfig?.forum?.showViewsCount ?? true

                    return (
                      <div
                        key={t.id}
                        onClick={() => handleSelectThread(t)}
                        className={`hover:bg-muted/40 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isCompact ? 'p-2.5 sm:p-3' : 'p-4'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            {t.pinned && (
                              <Badge className="bg-amber-600 text-[10px] gap-1">
                                <Pin className="w-3 h-3" /> Fixado
                              </Badge>
                            )}
                            {t.locked && (
                              <Badge variant="destructive" className="text-[10px] gap-1">
                                <Lock className="w-3 h-3" /> Trancado
                              </Badge>
                            )}
                            {t.expand?.categoria && (
                              <Badge variant="outline" className="text-[10px]">
                                {t.expand.categoria.nome}
                              </Badge>
                            )}
                            <h4
                              className="font-bold text-sm text-foreground transition-colors"
                              style={{
                                color: undefined,
                              }}
                            >
                              {t.titulo}
                            </h4>
                          </div>

                          {!isCompact && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {t.conteudo}
                            </p>
                          )}

                          <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                            <span>
                              Por <strong>{t.expand?.autor?.name || 'Membro'}</strong>
                            </span>
                            <span>·</span>
                            <span>{new Date(t.created).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3.5 text-xs text-muted-foreground shrink-0 sm:self-center">
                          {showReplies && (
                            <span className="flex items-center gap-1 font-medium">
                              <MessageSquare
                                className="w-3.5 h-3.5"
                                style={{ color: portalConfig?.forum?.accentColor || '#6B03ED' }}
                              />
                              {t.replies_count || 0}
                            </span>
                          )}
                          {showLikes && (
                            <span className="flex items-center gap-1 font-medium">
                              <Heart className="w-3.5 h-3.5 text-rose-500" />
                              {(t.likes || []).length}
                            </span>
                          )}
                          {showViews && (
                            <span className="flex items-center gap-1 font-medium">
                              <Eye className="w-3.5 h-3.5" />
                              {t.views || 0}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal Criar Novo Tópico */}
      <Dialog open={newThreadModalOpen} onOpenChange={setNewThreadModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-purple-600" />
              Criar Novo Tópico no Fórum
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Categoria da Discussão</Label>
              <select
                value={newThreadCatId}
                onChange={(e) => setNewThreadCatId(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icone} {c.nome}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Título do Tópico *</Label>
              <Input
                value={newThreadTitle}
                onChange={(e) => setNewThreadTitle(e.target.value)}
                placeholder="Ex: Qual a melhor fórmula para conciliar estudos com trabalho?"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Conteúdo da Mensagem *</Label>
              <Textarea
                value={newThreadContent}
                onChange={(e) => setNewThreadContent(e.target.value)}
                rows={5}
                placeholder="Descreva seu caso, dúvida ou projeto com detalhes para ajudar a comunidade a interagir..."
              />
            </div>

            <div className="p-2.5 rounded-lg bg-purple-500/10 text-[11px] text-purple-700 dark:text-purple-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Ao publicar este tópico, você ganha <strong>+15 XP</strong> de contribuição na
              plataforma.
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setNewThreadModalOpen(false)}>
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleCreateThread}
              disabled={submittingThread || !newThreadTitle.trim() || !newThreadContent.trim()}
              className="bg-purple-600 hover:bg-purple-500 text-white"
            >
              {submittingThread ? 'Publicando...' : 'Publicar Tópico'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
export default ForumPage
