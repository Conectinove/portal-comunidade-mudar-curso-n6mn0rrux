import React, { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ThematicSeriesRecord, SeriesArticleItem, SeriesCtaConfig } from '@/types/thematicSeries'
import {
  updateThematicSeries,
  createThematicSeries,
  getSeriesImageUrl,
  publishSeriesToFeed,
} from '@/services/thematicSeries'
import { listCourses } from '@/services/community'
import { CourseRecord } from '@/types/community'
import { toast } from 'sonner'
import { Loader2, Trash2, Plus, ArrowUp, ArrowDown, Upload, Share2, BookOpen } from 'lucide-react'

interface EditSeriesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  series: ThematicSeriesRecord | null
  onSaved: (updatedSeries: ThematicSeriesRecord) => void
}

type TabType = 'identidade' | 'curadoria' | 'cta' | 'artigos'

const GRADIENT_SWATCHES = [
  { id: 0, label: 'Escuro / Ardósia', bg: 'bg-slate-700' },
  { id: 1, label: 'Lilás / Lavanda', bg: 'bg-purple-400' },
  { id: 2, label: 'Roxo / Violeta', bg: 'bg-violet-600' },
  { id: 3, label: 'Teal / Verde', bg: 'bg-teal-500' },
  { id: 4, label: 'Vermelho / Coral / Solar', bg: 'bg-rose-500' },
]

export function EditSeriesModal({ open, onOpenChange, series, onSaved }: EditSeriesModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>('identidade')
  const [loading, setLoading] = useState(false)
  const [publishingFeed, setPublishingFeed] = useState(false)
  const [courses, setCourses] = useState<CourseRecord[]>([])

  // Formulário - Identidade
  const [title, setTitle] = useState('Nova série')
  const [badge, setBadge] = useState('✨ Nova')
  const [subtitle, setSubtitle] = useState('Descreva o que essa série aborda')
  const [icon, setIcon] = useState('Sparkles')
  const [category, setCategory] = useState('tendencias')
  const [level, setLevel] = useState('todos')
  const [gradient, setGradient] = useState<number>(2)
  const [featured, setFeatured] = useState<boolean>(false)
  const [courseId, setCourseId] = useState<string>('')
  const [published, setPublished] = useState<boolean>(true)

  // Upload de imagem própria
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  // CTA
  const [ctaText, setCtaText] = useState('Acessar Coleção')
  const [ctaLink, setCtaLink] = useState('/catalogo')

  // Artigos
  const [articles, setArticles] = useState<SeriesArticleItem[]>([])

  useEffect(() => {
    listCourses()
      .then(setCourses)
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (series) {
      setTitle(series.title || '')
      setBadge(series.badge || '✨ Nova')
      setSubtitle(series.subtitle || '')
      setIcon(series.icon || 'Sparkles')
      setCategory(series.category || 'tendencias')
      setLevel(series.level || 'todos')
      setGradient(series.gradient ?? 2)
      setFeatured(Boolean(series.featured))
      setCourseId(series.course_id || '')
      setPublished(series.published ?? true)
      setCtaText(series.cta?.text || 'Acessar Coleção')
      setCtaLink(series.cta?.link || '/catalogo')
      setArticles(series.articles ? [...series.articles] : [])
      setImageFile(null)
      setImagePreview(getSeriesImageUrl(series))
    } else {
      // Estado inicial limpo
      setTitle('Nova série')
      setBadge('✨ Nova')
      setSubtitle('Descreva o que essa série aborda')
      setIcon('Sparkles')
      setCategory('tendencias')
      setLevel('todos')
      setGradient(2)
      setFeatured(false)
      setCourseId('')
      setPublished(true)
      setCtaText('Acessar Coleção')
      setCtaLink('/catalogo')
      setArticles([])
      setImageFile(null)
      setImagePreview(null)
    }
  }, [series, open])

  // Lidar com seleção de imagem personalizada
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      const previewUrl = URL.createObjectURL(file)
      setImagePreview(previewUrl)
    }
  }

  // Manipulação de artigos
  const handleAddArticle = () => {
    const newIndex = articles.length + 1
    const newArt: SeriesArticleItem = {
      id: `art-${Date.now()}`,
      title: `${newIndex}. Novo Artigo da Série`,
      summary: 'Resumo explicativo do conteúdo deste artigo.',
      slug: `artigo-${newIndex}`,
      duration: '5 min',
      order: newIndex,
    }
    setArticles([...articles, newArt])
  }

  const handleUpdateArticle = (index: number, key: keyof SeriesArticleItem, val: string) => {
    setArticles((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], [key]: val }
      return copy
    })
  }

  const handleDeleteArticle = (index: number) => {
    setArticles((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleMoveArticle = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === articles.length - 1) return

    setArticles((prev) => {
      const copy = [...prev]
      const targetIdx = direction === 'up' ? index - 1 : index + 1
      const temp = copy[index]
      copy[index] = copy[targetIdx]
      copy[targetIdx] = temp
      // reajustar order
      return copy.map((a, i) => ({ ...a, order: i + 1 }))
    })
  }

  // Publicar no Feed da Comunidade
  const handlePublishToFeed = async () => {
    if (!series) {
      toast.error('Salve a série antes de publicar no feed.')
      return
    }
    try {
      setPublishingFeed(true)
      await publishSeriesToFeed({ series })
      toast.success('Série publicada no Feed da Comunidade com capa procedural de IA!')
    } catch (err) {
      console.error(err)
      toast.error('Erro ao publicar série no Feed.')
    } finally {
      setPublishingFeed(false)
    }
  }

  // Salvar tudo no PocketBase
  const handleSave = async () => {
    if (!title.trim()) {
      toast.error('O título da série é obrigatório.')
      return
    }

    try {
      setLoading(true)

      const cta: SeriesCtaConfig = {
        text: ctaText.trim() || 'Acessar Coleção',
        link: ctaLink.trim() || '/catalogo',
      }

      if (series?.id) {
        // Atualização
        const updated = await updateThematicSeries(series.id, {
          title: title.trim(),
          subtitle: subtitle.trim(),
          badge: badge.trim(),
          icon: icon.trim(),
          category,
          level,
          gradient,
          featured,
          course_id: courseId,
          published,
          cta,
          articles,
          image: imageFile || undefined,
        })
        toast.success('Série atualizada com sucesso no banco!')
        onSaved(updated)
      } else {
        // Criação manual
        const created = await createThematicSeries({
          title: title.trim(),
          subtitle: subtitle.trim(),
          badge: badge.trim(),
          icon: icon.trim(),
          category,
          level,
          gradient,
          featured,
          course_id: courseId,
          published,
          cta,
          articles,
          image: imageFile || undefined,
        })
        toast.success('Nova série criada com sucesso no banco!')
        onSaved(created)
      }

      onOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao persistir série temática.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-w-[95vw] rounded-3xl p-6 sm:p-7 border-purple-100 dark:border-purple-950/60 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        <DialogHeader className="text-left space-y-1.5 pb-2 shrink-0">
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-slate-50">
              <span className="text-purple-600 text-2xl">✏️</span>
              <span>Edição avançada da série</span>
            </DialogTitle>
            {series && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={publishingFeed}
                onClick={handlePublishToFeed}
                className="rounded-full text-xs font-bold border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 gap-1.5 h-8"
              >
                {publishingFeed ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}
                <span>Publicar no Feed</span>
              </Button>
            )}
          </div>
          <DialogDescription className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Identidade, curadoria, CTA e artigos — tudo em um lugar. Persistido no banco.
          </DialogDescription>
        </DialogHeader>

        {/* Barra de abas em fundo lilás com pílula branca na ativa */}
        <div className="flex items-center gap-1 p-1 bg-purple-100/70 dark:bg-purple-950/40 rounded-2xl shrink-0 my-2">
          {(
            [
              { id: 'identidade', label: 'Identidade' },
              { id: 'curadoria', label: 'Curadoria' },
              { id: 'cta', label: 'CTA' },
              { id: 'artigos', label: 'Artigos' },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
                  isActive
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Conteúdo com scroll */}
        <div className="flex-1 overflow-y-auto pr-1 py-2 space-y-4">
          {/* ABA 1: IDENTIDADE */}
          {activeTab === 'identidade' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Título
                  </Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Nova série"
                    className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Badge
                  </Label>
                  <Input
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    placeholder="✨ Nova"
                    className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Subtítulo
                </Label>
                <Textarea
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  rows={2}
                  placeholder="Descreva o que essa série aborda"
                  className="rounded-xl border-slate-200 dark:border-slate-800 text-xs shadow-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Ícone (lucide)
                  </Label>
                  <Input
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    placeholder="Sparkles, Cpu, Megaphone, PenTool, Rocket, Zap, Heart..."
                    className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Categoria
                  </Label>
                  <Input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="tendencias, marketing, design, etc"
                    className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                  />
                </div>
              </div>

              {/* Swatches de Gradiente + Upload de Imagem */}
              <div className="space-y-2 pt-1">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Gradiente de fundo
                </Label>
                <div className="flex items-center gap-3">
                  {GRADIENT_SWATCHES.map((swatch) => {
                    const isSelected = gradient === swatch.id
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        title={swatch.label}
                        onClick={() => setGradient(swatch.id)}
                        className={`w-10 h-10 rounded-xl ${swatch.bg} transition-all relative ${
                          isSelected
                            ? 'ring-3 ring-purple-600 ring-offset-2 scale-105'
                            : 'opacity-80 hover:opacity-100 hover:scale-102'
                        }`}
                      />
                    )
                  })}
                </div>
              </div>

              {/* Upload de Imagem Personalizada */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Ou envie uma imagem de fundo (precede o gradiente):
                  </Label>
                  {imagePreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageFile(null)
                        setImagePreview(null)
                      }}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Remover foto
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-purple-300 dark:border-purple-800 bg-purple-50/50 hover:bg-purple-100/60 dark:bg-purple-950/20 cursor-pointer text-xs font-bold text-purple-700 dark:text-purple-300 transition-colors">
                    <Upload className="w-4 h-4" />
                    <span>Selecionar imagem</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                  {imagePreview && (
                    <div className="relative w-20 h-12 rounded-lg overflow-hidden border border-purple-200 shadow-xs">
                      <img
                        src={imagePreview}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Checkbox Destaque */}
              <div className="flex items-center gap-2 pt-2">
                <Checkbox
                  id="featured-check"
                  checked={featured}
                  onCheckedChange={(c) => setFeatured(Boolean(c))}
                />
                <Label
                  htmlFor="featured-check"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Destaque (card grande hero no topo)
                </Label>
              </div>

              {/* Vincular a um Curso */}
              <div className="space-y-1.5 pt-2">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-purple-600" />
                  <span>Vincular a um curso do catálogo (opcional)</span>
                </Label>
                <Select
                  value={courseId || 'nenhum'}
                  onValueChange={(val) => setCourseId(val === 'nenhum' ? '' : val)}
                >
                  <SelectTrigger className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs">
                    <SelectValue placeholder="Selecione um curso para vincular" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nenhum">Nenhum curso vinculado</SelectItem>
                    {courses.map((c) => (
                      <SelectItem key={c.id} value={c.slug || c.id}>
                        {c.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {/* ABA 2: CURADORIA (REORDENAR / EXCLUIR) */}
          {activeTab === 'curadoria' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <span className="text-xs font-bold text-slate-500">
                  Reordene e organize os artigos desta série ({articles.length})
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddArticle}
                  className="h-8 rounded-xl text-xs font-bold border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar artigo</span>
                </Button>
              </div>

              {articles.length === 0 ? (
                <div className="p-8 text-center border border-dashed rounded-2xl border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
                  Nenhum artigo curado nesta série. Adicione novos na aba &quot;Artigos&quot; ou
                  clique acima.
                </div>
              ) : (
                articles.map((art, idx) => (
                  <div
                    key={art.id || idx}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 shadow-2xs gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span className="w-6 h-6 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {art.title}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{art.summary}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={idx === 0}
                        onClick={() => handleMoveArticle(idx, 'up')}
                        className="h-7 w-7 rounded-lg text-slate-500 hover:text-slate-900"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={idx === articles.length - 1}
                        onClick={() => handleMoveArticle(idx, 'down')}
                        className="h-7 w-7 rounded-lg text-slate-500 hover:text-slate-900"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteArticle(idx)}
                        className="h-7 w-7 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ABA 3: CTA (BOTÃO DE AÇÃO DA SÉRIE) */}
          {activeTab === 'cta' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Texto do botão CTA
                </Label>
                <Input
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder="Ex.: Ver Trilha Tech 2026, Quero Começar..."
                  className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Link de destino
                </Label>
                <Input
                  value={ctaLink}
                  onChange={(e) => setCtaLink(e.target.value)}
                  placeholder="Ex.: /catalogo, /comunidade/feed, https://..."
                  className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                />
              </div>

              <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40 text-xs text-purple-900 dark:text-purple-200 space-y-1">
                <p className="font-bold">Prévia do botão de ação:</p>
                <div className="pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-full bg-white/20 border-white/40 text-purple-900 dark:text-white font-bold text-xs px-5 shadow-xs"
                  >
                    {ctaText || 'Acessar Coleção'}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: ARTIGOS (EDITAR CONTEÚDOS DE CADA ARTIGO) */}
          {activeTab === 'artigos' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">
                  Editar título e resumo dos artigos
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddArticle}
                  className="h-8 rounded-xl text-xs font-bold border-purple-200 text-purple-700 hover:bg-purple-50 dark:border-purple-800 gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo artigo</span>
                </Button>
              </div>

              <div className="space-y-3.5">
                {articles.map((art, idx) => (
                  <div
                    key={art.id || idx}
                    className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-purple-600 dark:text-purple-400">
                        Artigo #{idx + 1}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteArticle(idx)}
                        className="h-6 w-6 text-rose-500 hover:text-rose-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Título do artigo
                      </Label>
                      <Input
                        value={art.title}
                        onChange={(e) => handleUpdateArticle(idx, 'title', e.target.value)}
                        className="rounded-xl border-slate-200 dark:border-slate-800 h-9 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                        Resumo
                      </Label>
                      <Textarea
                        value={art.summary}
                        onChange={(e) => handleUpdateArticle(idx, 'summary', e.target.value)}
                        rows={2}
                        className="rounded-xl border-slate-200 dark:border-slate-800 text-xs resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                          Slug
                        </Label>
                        <Input
                          value={art.slug}
                          onChange={(e) => handleUpdateArticle(idx, 'slug', e.target.value)}
                          className="rounded-xl border-slate-200 dark:border-slate-800 h-8 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                          Duração (ex.: 7 min)
                        </Label>
                        <Input
                          value={art.duration || ''}
                          onChange={(e) => handleUpdateArticle(idx, 'duration', e.target.value)}
                          placeholder="7 min"
                          className="rounded-xl border-slate-200 dark:border-slate-800 h-8 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Rodapé fixo conforme print 3 */}
        <DialogFooter className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex sm:flex-row items-center justify-between shrink-0">
          <div className="text-xs font-bold text-slate-400">
            {articles.length} {articles.length === 1 ? 'artigo' : 'artigos'}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl h-10 px-5 text-xs font-bold border-slate-200 dark:border-slate-800"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={loading}
              onClick={handleSave}
              className="rounded-xl h-10 px-6 text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-500/20 gap-1.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Salvando...</span>
                </>
              ) : (
                <>
                  <span>💾 Salvar tudo</span>
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
