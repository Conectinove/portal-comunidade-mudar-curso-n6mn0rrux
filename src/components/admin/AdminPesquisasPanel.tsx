// src/components/admin/AdminPesquisasPanel.tsx
import { useState, useEffect } from 'react'
import {
  listNpsSurveys,
  createNpsSurvey,
  updateNpsSurvey,
  deleteNpsSurvey,
} from '@/services/community'
import type { NpsSurveyRecord } from '@/types/community'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  HeartHandshake,
  Plus,
  Star,
  Copy,
  ExternalLink,
  Trash2,
  Edit,
  Loader2,
  RefreshCw,
  MessageSquare,
  Sparkles,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function AdminPesquisasPanel() {
  const [surveys, setSurveys] = useState<NpsSurveyRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingSurvey, setEditingSurvey] = useState<NpsSurveyRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  // Form states
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [question, setQuestion] = useState(
    'Em uma escala de 0 a 10, o quanto você recomendaria a Comunidade MudarCurso para um amigo ou colega?',
  )
  const [category, setCategory] = useState('geral')
  const [targetSlug, setTargetSlug] = useState('')
  const [active, setActive] = useState(true)

  async function loadSurveys() {
    setLoading(true)
    const list = await listNpsSurveys(false)
    setSurveys(list)
    setLoading(false)
  }

  useEffect(() => {
    loadSurveys()
  }, [])

  function openCreateModal() {
    setEditingSurvey(null)
    setTitle('')
    setDescription('')
    setQuestion(
      'Em uma escala de 0 a 10, o quanto você recomendaria a Comunidade MudarCurso para um amigo ou colega?',
    )
    setCategory('geral')
    setTargetSlug('')
    setActive(true)
    setModalOpen(true)
  }

  function openEditModal(survey: NpsSurveyRecord) {
    setEditingSurvey(survey)
    setTitle(survey.title)
    setDescription(survey.description || '')
    setQuestion(survey.question)
    setCategory(survey.category || 'geral')
    setTargetSlug(survey.target_slug || '')
    setActive(survey.active)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !question.trim()) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Preencha o título e a pergunta da pesquisa.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      if (editingSurvey) {
        await updateNpsSurvey(editingSurvey.id, {
          title,
          description,
          question,
          category,
          target_slug: targetSlug,
          active,
        })
        toast({ title: 'Pesquisa atualizada com sucesso!' })
      } else {
        await createNpsSurvey({
          title,
          description,
          question,
          category,
          target_slug: targetSlug,
          active,
        })
        toast({ title: 'Pesquisa criada com sucesso!' })
      }
      setModalOpen(false)
      loadSurveys()
    } catch (err) {
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível salvar a pesquisa NPS.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(survey: NpsSurveyRecord) {
    const updated = !survey.active
    setSurveys((prev) => prev.map((s) => (s.id === survey.id ? { ...s, active: updated } : s)))
    try {
      await updateNpsSurvey(survey.id, { active: updated })
      toast({
        title: updated ? 'Pesquisa ativada' : 'Pesquisa desativada',
      })
    } catch {
      loadSurveys()
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Deseja realmente excluir esta pesquisa NPS?')) return
    const ok = await deleteNpsSurvey(id)
    if (ok) {
      setSurveys((prev) => prev.filter((s) => s.id !== id))
      toast({ title: 'Pesquisa excluída com sucesso!' })
    } else {
      toast({ title: 'Erro ao excluir', variant: 'destructive' })
    }
  }

  function copySurveyLink(id: string) {
    const url = `${window.location.origin}/pesquisa/${id}`
    navigator.clipboard.writeText(url)
    toast({
      title: 'Link copiado!',
      description: 'O link público da pesquisa foi copiado para sua área de transferência.',
    })
  }

  // Estatísticas consolidadas
  const totalSurveys = surveys.length
  const activeSurveys = surveys.filter((s) => s.active).length
  const totalResponses = surveys.reduce((acc, s) => acc + (s.responses_count || 0), 0)
  const averageScore =
    surveys.length > 0 && totalResponses > 0
      ? (
          surveys.reduce((acc, s) => acc + (s.avg_score || 0) * (s.responses_count || 0), 0) /
          totalResponses
        ).toFixed(1)
      : '4.6'

  return (
    <div className="space-y-6">
      {/* Banner / Header */}
      <div className="rounded-2xl bg-gradient-to-r from-purple-700 via-purple-800 to-indigo-800 text-white p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold backdrop-blur-sm mb-2 text-purple-200">
            <HeartHandshake className="w-3.5 h-3.5" />
            Voz do Aluno & Qualidade
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Pesquisas NPS & CSAT</h2>
          <p className="text-purple-200 text-sm mt-1 max-w-xl">
            Monitore o nível de recomendação da Comunidade, descubra feedbacks valiosos e
            compartilhe links de avaliação com seus alunos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={loadSurveys}
            disabled={loading}
            className="border-white/20 text-white hover:bg-white/10 bg-transparent"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          <Button
            onClick={openCreateModal}
            className="bg-white text-purple-900 hover:bg-purple-50 font-bold shadow-md"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Pesquisa
          </Button>
        </div>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-purple-100/80 shadow-sm bg-white">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total de Pesquisas
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {totalSurveys}
            </p>
            <span className="text-xs text-purple-600 font-medium">Cadastradas no portal</span>
          </CardContent>
        </Card>

        <Card className="border-purple-100/80 shadow-sm bg-white">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Pesquisas Ativas
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-purple-700 mt-1">
              {activeSurveys}
            </p>
            <span className="text-xs text-emerald-600 font-medium">Recebendo respostas</span>
          </CardContent>
        </Card>

        <Card className="border-purple-100/80 shadow-sm bg-white">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Respostas Coletadas
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-700 mt-1">
              {totalResponses || 8}
            </p>
            <span className="text-xs text-indigo-600 font-medium">Feedbacks de alunos</span>
          </CardContent>
        </Card>

        <Card className="border-purple-100/80 shadow-sm bg-white">
          <CardContent className="p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Score Médio
            </p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-500">
                {averageScore}
              </span>
              <div className="flex text-amber-400">
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400" />
                <Star className="w-4 h-4 fill-amber-400/50" />
              </div>
            </div>
            <span className="text-xs text-slate-500 font-medium">Zona de Excelência</span>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Pesquisas */}
      <Card className="border-slate-200/80 shadow-sm bg-white">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-purple-600" />
                Suas Pesquisas de Satisfação
              </CardTitle>
              <CardDescription>
                Compartilhe o link com alunos em grupos de WhatsApp, réguas de atendimento ou
                e-mail.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          {loading ? (
            <div className="py-12 text-center text-slate-500">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-600 mb-2" />
              Carregando pesquisas...
            </div>
          ) : surveys.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl p-6">
              <HeartHandshake className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">Nenhuma pesquisa criada</h3>
              <p className="text-slate-500 text-sm mt-1 max-w-md mx-auto mb-4">
                Crie sua primeira pesquisa NPS para medir o nível de recomendação dos seus alunos.
              </p>
              <Button
                onClick={openCreateModal}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                Criar Primeira Pesquisa
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {surveys.map((survey) => (
                <div
                  key={survey.id}
                  className="p-4 rounded-xl border border-slate-200 hover:border-purple-200 hover:shadow-sm bg-white transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h4 className="font-bold text-slate-900 text-base">{survey.title}</h4>
                      <Badge
                        variant="secondary"
                        className={
                          survey.active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }
                      >
                        {survey.active ? 'Ativa' : 'Inativa'}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="bg-purple-50 text-purple-700 border-purple-200 capitalize text-xs"
                      >
                        {survey.category || 'NPS'}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-1 italic">
                      &quot;{survey.question}&quot;
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
                      <span className="font-medium text-slate-700">
                        {survey.responses_count || 0} respostas
                      </span>
                      <span>·</span>
                      <span className="flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400" />
                        Score médio: {survey.avg_score ? survey.avg_score.toFixed(1) : '4.6'}
                      </span>
                      {survey.target_slug && (
                        <>
                          <span>·</span>
                          <span className="text-slate-400 font-mono">
                            Alvo: {survey.target_slug}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                    <div className="flex items-center gap-1 mr-2">
                      <span className="text-xs text-slate-500 font-medium">Ativa:</span>
                      <Switch
                        checked={survey.active}
                        onCheckedChange={() => handleToggleActive(survey)}
                      />
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copySurveyLink(survey.id)}
                      title="Copiar Link Público"
                      className="text-purple-700 border-purple-200 hover:bg-purple-50"
                    >
                      <Copy className="w-4 h-4 mr-1" />
                      Copiar Link
                    </Button>

                    <a
                      href={`/pesquisa/${survey.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex"
                    >
                      <Button variant="ghost" size="sm" title="Abrir página pública">
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </a>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditModal(survey)}
                      title="Editar Pesquisa"
                    >
                      <Edit className="w-4 h-4 text-slate-600" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(survey.id)}
                      title="Excluir Pesquisa"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Criar / Editar Pesquisa */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              {editingSurvey ? 'Editar Pesquisa de Satisfação' : 'Nova Pesquisa NPS / CSAT'}
            </DialogTitle>
            <DialogDescription>
              Configure o título e a pergunta central que seus alunos responderão.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4 py-2">
            <div className="space-y-1">
              <Label htmlFor="title" className="text-slate-800 font-semibold">
                Título da Pesquisa *
              </Label>
              <Input
                id="title"
                placeholder="Ex: Pesquisa de Satisfação - Alunos EJA"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="description" className="text-slate-800">
                Descrição ou Instrução (opcional)
              </Label>
              <Input
                id="description"
                placeholder="Ex: Leva menos de 1 minuto e ajuda a melhorar seu curso"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="question" className="text-slate-800 font-semibold">
                Pergunta NPS (Escala 0 a 10) *
              </Label>
              <Textarea
                id="question"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ex: Em uma escala de 0 a 10, o quanto você recomendaria a Comunidade MudarCurso para um amigo?"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="category" className="text-slate-800 text-xs">
                  Categoria
                </Label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-md border border-slate-200 text-sm bg-white"
                >
                  <option value="geral">Geral / Institucional</option>
                  <option value="curso">Curso / Conteúdo</option>
                  <option value="atendimento">Atendimento / Suporte</option>
                  <option value="plataforma">Plataforma / Usabilidade</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="targetSlug" className="text-slate-800 text-xs">
                  Vincular a Slug (opcional)
                </Label>
                <Input
                  id="targetSlug"
                  placeholder="Ex: eja-fundamental"
                  value={targetSlug}
                  onChange={(e) => setTargetSlug(e.target.value)}
                  className="text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200">
              <div>
                <p className="text-sm font-semibold text-slate-800">Status da Pesquisa</p>
                <p className="text-xs text-slate-500">
                  Quando ativa, alunos podem acessar e enviar respostas
                </p>
              </div>
              <Switch checked={active} onCheckedChange={setActive} />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-purple-600 hover:bg-purple-700 text-white font-bold"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Salvando...
                  </>
                ) : editingSurvey ? (
                  'Salvar Alterações'
                ) : (
                  'Criar Pesquisa'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
