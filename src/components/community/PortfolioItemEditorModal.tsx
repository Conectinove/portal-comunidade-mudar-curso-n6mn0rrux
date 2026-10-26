import React, { useState, useEffect, useRef } from 'react'
import {
  FileText,
  Flame,
  Globe,
  LoaderCircle,
  Paperclip,
  Plus,
  Share2,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
  Video,
  Wand2,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  createPortfolioItem,
  getPortfolioItemImageUrl,
  getPortfolioItemPdfUrl,
  updatePortfolioItem,
  type PortfolioContentType,
  type PortfolioItemRecord,
} from '@/services/portfolio'
import { generateImage } from '@/lib/proceduralImageGenerator'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'
import { cn } from '@/lib/utils'

export interface PortfolioItemEditorModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  portfolioId: string
  courses: Array<{ id: string; title: string; slug: string; accent_color?: string }>
  editingItem: PortfolioItemRecord | null
  presetCourseId?: string
  onSaved: (item: PortfolioItemRecord, isNew: boolean) => void
}

export function PortfolioItemEditorModal({
  open,
  onOpenChange,
  portfolioId,
  courses,
  editingItem,
  presetCourseId,
  onSaved,
}: PortfolioItemEditorModalProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const pdfInputRef = useRef<HTMLInputElement>(null)
  const attachmentsInputRef = useRef<HTMLInputElement>(null)

  const [courseId, setCourseId] = useState<string>('geral')
  const [courseTitle, setCourseTitle] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [link, setLink] = useState('')
  const [contentType, setContentType] = useState<PortfolioContentType>('projeto')
  const [embedUrl, setEmbedUrl] = useState('')
  const [price, setPrice] = useState<string>('')
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')
  const [isPublished, setIsPublished] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)
  const [postToFeed, setPostToFeed] = useState(false)
  const [feedPostContent, setFeedPostContent] = useState('')

  // Arquivos
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [removeImage, setRemoveImage] = useState(false)

  const [pdfFile, setPdfFile] = useState<File | null>(null)
  const [existingPdfUrl, setExistingPdfUrl] = useState<string | null>(null)
  const [removePdf, setRemovePdf] = useState(false)

  const [attachments, setAttachments] = useState<File[]>([])
  const [existingAttachmentsCount, setExistingAttachmentsCount] = useState(0)
  const [removeAttachments, setRemoveAttachments] = useState(false)

  const [saving, setSaving] = useState(false)
  const [generatingImage, setGeneratingImage] = useState(false)

  // Carrega ou reseta os dados do item
  useEffect(() => {
    if (editingItem) {
      setCourseId(editingItem.course || 'geral')
      setCourseTitle(editingItem.course_title || '')
      setTitle(editingItem.title || '')
      setDescription(editingItem.description || '')
      setLink(editingItem.link || '')
      setContentType(editingItem.content_type || 'projeto')
      setEmbedUrl(editingItem.embed_url || '')
      setPrice(
        typeof editingItem.price === 'number' && editingItem.price > 0
          ? String(editingItem.price)
          : '',
      )
      setTags(Array.isArray(editingItem.tags) ? editingItem.tags : [])
      setIsPublished(editingItem.is_published !== false)
      setIsFeatured(!!editingItem.is_featured)
      setPostToFeed(false)
      setFeedPostContent('')

      setImageFile(null)
      setImagePreview(getPortfolioItemImageUrl(editingItem))
      setRemoveImage(false)

      setPdfFile(null)
      setExistingPdfUrl(getPortfolioItemPdfUrl(editingItem))
      setRemovePdf(false)

      setAttachments([])
      setExistingAttachmentsCount(editingItem.attachments?.length || 0)
      setRemoveAttachments(false)
    } else {
      const initialCourse = presetCourseId && presetCourseId !== 'geral' ? presetCourseId : 'geral'
      setCourseId(initialCourse)
      if (initialCourse !== 'geral') {
        const found = courses.find((c) => c.id === initialCourse)
        setCourseTitle(found?.title || '')
      } else {
        setCourseTitle('Projetos Práticos Gerais')
      }
      setTitle('')
      setDescription('')
      setLink('')
      setContentType('projeto')
      setEmbedUrl('')
      setPrice('')
      setTags([])
      setIsPublished(true)
      setIsFeatured(false)
      setPostToFeed(false)
      setFeedPostContent('')

      setImageFile(null)
      setImagePreview(null)
      setRemoveImage(false)
      setPdfFile(null)
      setExistingPdfUrl(null)
      setRemovePdf(false)
      setAttachments([])
      setExistingAttachmentsCount(0)
      setRemoveAttachments(false)
    }
  }, [editingItem, presetCourseId, courses, open])

  // Adicionar Tag
  const handleAddTag = (e?: React.KeyboardEvent) => {
    if (e && e.key !== 'Enter' && e.key !== ',') return
    if (e) e.preventDefault()
    const clean = tagInput.trim().replace(/^#/, '')
    if (!clean) return
    if (!tags.includes(clean)) {
      setTags((prev) => [...prev, clean])
    }
    setTagInput('')
  }

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove))
  }

  // Gerador de IA de Imagem
  const handleGenerateImage = () => {
    const theme = title.trim() || courseTitle.trim() || 'Portfólio Vitrine MudarCurso'
    setGeneratingImage(true)
    generateImage({ theme })
      .then((generated) => {
        setImageFile(generated.file)
        setRemoveImage(false)
        setImagePreview(generated.dataUrl)
        toast.success('Imagem gerada com sucesso via IA! 🎨')
      })
      .catch((err) => {
        console.error('Erro ao gerar imagem:', err)
        toast.error('Não foi possível gerar imagem com IA.')
      })
      .finally(() => setGeneratingImage(false))
  }

  // Embed preview
  const embedPreview = embedUrl ? convertCommonLinkToNativeEmbed(embedUrl, title) : null

  // Salvar
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error('Informe o título do trabalho ou item da vitrine.')
      return
    }

    setSaving(true)
    try {
      const parsedPrice = price.trim() ? parseFloat(price.replace(',', '.')) : null
      const selectedCourseId = courseId === 'geral' ? null : courseId
      const finalCourseTitle =
        courseTitle ||
        (selectedCourseId
          ? courses.find((c) => c.id === selectedCourseId)?.title
          : 'Projetos Práticos Gerais')

      if (editingItem) {
        const updated = await updatePortfolioItem(editingItem.id, {
          courseId: selectedCourseId,
          courseTitle: finalCourseTitle,
          title: title.trim(),
          description: description.trim(),
          link: link.trim(),
          contentType,
          embedUrl: embedUrl.trim(),
          image: imageFile,
          removeImage,
          pdfFile,
          removePdf,
          attachments,
          removeAttachments,
          price: parsedPrice,
          tags,
          isPublished,
          isFeatured,
          postToFeed,
          feedPostContent,
        })
        onSaved(updated, false)
        toast.success('Item da vitrine atualizado com sucesso!')
      } else {
        const created = await createPortfolioItem({
          portfolioId,
          courseId: selectedCourseId,
          courseTitle: finalCourseTitle,
          title: title.trim(),
          description: description.trim(),
          link: link.trim(),
          contentType,
          embedUrl: embedUrl.trim(),
          image: imageFile,
          pdfFile,
          attachments,
          price: parsedPrice,
          tags,
          isPublished,
          isFeatured,
          postToFeed,
          feedPostContent,
        })
        onSaved(created, true)
        toast.success(
          postToFeed
            ? 'Item criado e publicado no Feed da Comunidade!'
            : 'Novo item adicionado à vitrine com sucesso!',
        )
      }
      onOpenChange(false)
    } catch (err: any) {
      console.error('Erro ao salvar item do portfólio:', err)
      toast.error('Erro ao salvar item. Verifique os campos preenchidos.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-[28px] p-6 space-y-6">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <Store className="h-4 w-4" />
            </span>
            <DialogTitle className="text-lg font-black text-foreground">
              {editingItem ? 'Editar Item da Vitrine / Loja' : 'Novo Item na Vitrine & Portfólio'}
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Cadastre seu trabalho com opções avançadas de mídia (Embed, PDF, Anexos), preço de
            vitrine e publicação automática no Feed.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSave} className="space-y-5">
          {/* SELEÇÃO DO TIPO DE CONTEÚDO (4 TIPOS) */}
          <div className="space-y-2">
            <label className="text-xs font-black text-foreground flex items-center justify-between">
              <span>Tipo de Conteúdo Principal *</span>
              <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
                Selecione o formato de entrega
              </span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setContentType('embed')}
                className={cn(
                  'flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition',
                  contentType === 'embed'
                    ? 'border-violet-600 bg-violet-50 text-violet-900 ring-2 ring-violet-500/20 dark:bg-violet-950/50 dark:text-violet-200'
                    : 'border-violet-100 hover:border-violet-300 dark:border-white/5',
                )}
              >
                <Video className="h-5 w-5 text-sky-500 mb-1" />
                <span className="text-xs font-black">Embed</span>
                <span className="text-[10px] text-muted-foreground">Figma, Vídeo, Áudio</span>
              </button>

              <button
                type="button"
                onClick={() => setContentType('pdf')}
                className={cn(
                  'flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition',
                  contentType === 'pdf'
                    ? 'border-violet-600 bg-violet-50 text-violet-900 ring-2 ring-violet-500/20 dark:bg-violet-950/50 dark:text-violet-200'
                    : 'border-violet-100 hover:border-violet-300 dark:border-white/5',
                )}
              >
                <FileText className="h-5 w-5 text-rose-500 mb-1" />
                <span className="text-xs font-black">PDF</span>
                <span className="text-[10px] text-muted-foreground">Documento / Ebook</span>
              </button>

              <button
                type="button"
                onClick={() => setContentType('anexos')}
                className={cn(
                  'flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition',
                  contentType === 'anexos'
                    ? 'border-violet-600 bg-violet-50 text-violet-900 ring-2 ring-violet-500/20 dark:bg-violet-950/50 dark:text-violet-200'
                    : 'border-violet-100 hover:border-violet-300 dark:border-white/5',
                )}
              >
                <Paperclip className="h-5 w-5 text-emerald-500 mb-1" />
                <span className="text-xs font-black">Anexar</span>
                <span className="text-[10px] text-muted-foreground">Arquivos & Imagens</span>
              </button>

              <button
                type="button"
                onClick={() => setContentType('post')}
                className={cn(
                  'flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition',
                  contentType === 'post' || contentType === 'projeto'
                    ? 'border-violet-600 bg-violet-50 text-violet-900 ring-2 ring-violet-500/20 dark:bg-violet-950/50 dark:text-violet-200'
                    : 'border-violet-100 hover:border-violet-300 dark:border-white/5',
                )}
              >
                <Share2 className="h-5 w-5 text-violet-500 mb-1" />
                <span className="text-xs font-black">Postar / Projeto</span>
                <span className="text-[10px] text-muted-foreground">Feed & Vitrine</span>
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Curso Vinculado */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Curso de Origem</label>
              <Select
                value={courseId}
                onValueChange={(val) => {
                  setCourseId(val)
                  if (val === 'geral') {
                    setCourseTitle('Projetos Práticos Gerais')
                  } else {
                    const c = courses.find((crs) => crs.id === val)
                    setCourseTitle(c?.title || '')
                  }
                }}
              >
                <SelectTrigger className="rounded-xl text-xs font-bold">
                  <SelectValue placeholder="Selecione o curso" />
                </SelectTrigger>
                <SelectContent className="rounded-xl max-h-56">
                  <SelectItem value="geral">Projetos Práticos Gerais (Sem curso fixo)</SelectItem>
                  {courses.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Título do Trabalho */}
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">
                Título do Item / Trabalho *
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Identidade Visual para Empresa de Tech"
                required
                className="rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-foreground">Descrição do Item</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Explique o objetivo, processo de criação, ferramentas utilizadas..."
              className="rounded-xl text-xs font-medium"
            />
          </div>

          {/* CONTEÚDO ESPECÍFICO DO TIPO SELECIONADO */}
          {contentType === 'embed' && (
            <div className="rounded-2xl border border-sky-100 bg-sky-50/40 p-4 space-y-3 dark:border-sky-950/40 dark:bg-sky-950/20">
              <div className="space-y-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <Video className="h-4 w-4 text-sky-600" /> URL de Embed Sanitizado
                </label>
                <p className="text-[11px] text-muted-foreground">
                  Cole o link de compartilhamento do <strong>YouTube</strong>,{' '}
                  <strong>Vimeo</strong>, <strong>Spotify</strong>, <strong>Figma</strong> ou{' '}
                  <strong>Canva</strong>.
                </p>
              </div>
              <Input
                type="url"
                value={embedUrl}
                onChange={(e) => setEmbedUrl(e.target.value)}
                placeholder="https://www.figma.com/design/... ou https://youtu.be/..."
                className="rounded-xl text-xs font-bold bg-white dark:bg-card"
              />
              {embedPreview && (
                <div className="text-xs font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5 pt-1">
                  ✓ Reconhecido com sucesso: <strong>{embedPreview.providerLabel}</strong>
                </div>
              )}
            </div>
          )}

          {contentType === 'pdf' && (
            <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 space-y-3 dark:border-rose-950/40 dark:bg-rose-950/20">
              <div className="space-y-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-rose-600" /> Upload de Arquivo PDF
                </label>
                <p className="text-[11px] text-muted-foreground">
                  Faça o upload do documento PDF (até 50MB) para visualização integrada no
                  portfólio.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => pdfInputRef.current?.click()}
                  className="rounded-xl text-xs font-bold border-rose-200 hover:bg-rose-100/60 dark:border-rose-900"
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5 text-rose-600" />
                  {pdfFile || existingPdfUrl ? 'Trocar PDF' : 'Selecionar arquivo PDF'}
                </Button>

                {pdfFile && (
                  <span className="text-xs font-bold text-foreground">
                    {pdfFile.name} ({(pdfFile.size / 1024 / 1024).toFixed(1)} MB)
                  </span>
                )}
                {!pdfFile && existingPdfUrl && !removePdf && (
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    PDF atual gravado no PocketBase
                  </span>
                )}

                {(pdfFile || existingPdfUrl) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPdfFile(null)
                      setExistingPdfUrl(null)
                      setRemovePdf(true)
                    }}
                    className="text-xs font-bold text-red-500 h-8"
                  >
                    Remover PDF
                  </Button>
                )}

                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) {
                      setPdfFile(f)
                      setRemovePdf(false)
                    }
                  }}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {contentType === 'anexos' && (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-3 dark:border-emerald-950/40 dark:bg-emerald-950/20">
              <div className="space-y-1">
                <label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <Paperclip className="h-4 w-4 text-emerald-600" /> Múltiplos Arquivos & Anexos
                </label>
                <p className="text-[11px] text-muted-foreground">
                  Adicione imagens de apoio, pacotes ZIP ou planilhas (até 10 anexos).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => attachmentsInputRef.current?.click()}
                  className="rounded-xl text-xs font-bold border-emerald-200 hover:bg-emerald-100/60 dark:border-emerald-900"
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  Selecionar anexos
                </Button>

                {attachments.length > 0 && (
                  <span className="text-xs font-bold text-foreground">
                    {attachments.length} novo(s) arquivo(s) selecionado(s)
                  </span>
                )}
                {existingAttachmentsCount > 0 && !removeAttachments && (
                  <span className="text-xs font-bold text-muted-foreground">
                    ({existingAttachmentsCount} gravados)
                  </span>
                )}

                {(attachments.length > 0 || existingAttachmentsCount > 0) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAttachments([])
                      setExistingAttachmentsCount(0)
                      setRemoveAttachments(true)
                    }}
                    className="text-xs font-bold text-red-500 h-8"
                  >
                    Limpar anexos
                  </Button>
                )}

                <input
                  ref={attachmentsInputRef}
                  type="file"
                  multiple
                  onChange={(e) => {
                    const files = Array.from(e.target.files || [])
                    if (files.length > 0) {
                      setAttachments(files)
                      setRemoveAttachments(false)
                    }
                  }}
                  className="hidden"
                />
              </div>
            </div>
          )}

          {/* CAPA DO ITEM (Imagem principal para a grade de vitrine) */}
          <div className="space-y-2 pt-1">
            <label className="text-xs font-black text-foreground">
              Capa da Vitrine (Card / Loja)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Prévia da capa"
                  className="h-16 w-24 rounded-xl object-cover border border-violet-100 shadow-2xs"
                />
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={generatingImage}
                onClick={handleGenerateImage}
                className="rounded-xl text-xs font-bold gap-1.5 border-fuchsia-200 text-fuchsia-600 hover:bg-fuchsia-50 dark:border-fuchsia-900/50 dark:text-fuchsia-300"
              >
                {generatingImage ? (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                Gerar Capa com IA
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => imageInputRef.current?.click()}
                className="rounded-xl text-xs font-bold border-violet-200 hover:bg-violet-50 dark:border-violet-800"
              >
                <Upload className="mr-1.5 h-3.5 w-3.5" />
                {imagePreview ? 'Trocar capa' : 'Enviar imagem'}
              </Button>

              {imagePreview && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setImageFile(null)
                    setImagePreview(null)
                    setRemoveImage(true)
                  }}
                  className="rounded-xl text-xs font-bold text-red-500"
                >
                  Remover
                </Button>
              )}

              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) {
                    setImageFile(f)
                    setRemoveImage(false)
                    setImagePreview(URL.createObjectURL(f))
                  }
                }}
                className="hidden"
              />
            </div>
          </div>

          {/* CAMPOS ESTILO LOJA / VITRINE: Preço e Link */}
          <div className="grid gap-4 sm:grid-cols-2 pt-1 border-t border-violet-100 dark:border-white/5">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground flex items-center justify-between">
                <span>Preço Opcional (R$)</span>
                <span className="text-[10px] font-bold text-muted-foreground">
                  Em branco = Portfólio aberto
                </span>
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Ex: 97.00 (deixe vazio se não for venda)"
                className="rounded-xl text-xs font-bold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-foreground">Link Externo / Compra</label>
              <Input
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                className="rounded-xl text-xs font-bold"
              />
            </div>
          </div>

          {/* TAGS / CATEGORIAS */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-foreground">
              Tags / Categorias da Vitrine
            </label>
            <div className="flex items-center gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder="Digite uma tag e aperte Enter (ex: Design, React, Copywriting)"
                className="rounded-xl text-xs font-bold"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddTag()}
                className="rounded-xl text-xs font-bold shrink-0"
              >
                <Plus className="h-3.5 w-3.5 mr-1" /> Tag
              </Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300"
                  >
                    <Tag className="h-2.5 w-2.5 opacity-60" />
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-1 text-violet-500 hover:text-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* TOGGLES: Publicado, Destaque e Postar no Feed */}
          <div className="space-y-3 pt-2 border-t border-violet-100 dark:border-white/5">
            <div className="flex items-center justify-between p-3 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-foreground">
                  Publicar na Vitrine
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Se desativado, o item fica salvo como rascunho.
                </span>
              </div>
              <Switch checked={isPublished} onCheckedChange={setIsPublished} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40">
              <div className="space-y-0.5">
                <span className="block text-xs font-black text-amber-950 dark:text-amber-200 flex items-center gap-1">
                  <Flame className="h-3.5 w-3.5 text-amber-500 fill-current" /> Item em Destaque
                </span>
                <span className="text-[11px] text-amber-900/80 dark:text-amber-300/80">
                  Aparece no topo da sua vitrine com borda iluminada.
                </span>
              </div>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>

            {/* OPÇÃO DE POSTAR NO FEED DA COMUNIDADE */}
            <div className="rounded-2xl bg-gradient-to-r from-violet-500/10 via-pink-500/10 to-transparent p-3.5 border border-violet-200/80 dark:border-violet-900/50 space-y-2">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <span className="block text-xs font-black text-foreground flex items-center gap-1.5">
                    <Share2 className="h-3.5 w-3.5 text-violet-600" /> Publicar também no Feed da
                    Comunidade
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Gera um post vinculado no mural comunitário convidando membros a ver sua
                    entrega.
                  </span>
                </div>
                <Switch checked={postToFeed} onCheckedChange={setPostToFeed} />
              </div>

              {postToFeed && (
                <div className="pt-2 animate-in fade-in space-y-1.5">
                  <label className="text-[11px] font-bold text-foreground">
                    Texto do Post no Feed (opcional)
                  </label>
                  <Textarea
                    value={feedPostContent}
                    onChange={(e) => setFeedPostContent(e.target.value)}
                    rows={2}
                    placeholder={`Acabei de publicar "${title || 'um novo trabalho'}" no meu portfólio!`}
                    className="rounded-xl text-xs"
                  />
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="pt-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-violet-600 text-xs font-black text-white hover:bg-violet-700 shadow-md"
            >
              {saving ? (
                <>
                  <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> Salvando…
                </>
              ) : editingItem ? (
                'Salvar Alterações'
              ) : (
                'Adicionar à Vitrine'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
