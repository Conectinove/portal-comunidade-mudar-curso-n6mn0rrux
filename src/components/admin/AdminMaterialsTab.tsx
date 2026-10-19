import { useEffect, useState } from 'react'
import {
  Download,
  FileDown,
  FileText,
  Filter,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import {
  createStudyMaterial,
  deleteStudyMaterial,
  fileUrl,
  listStudyMaterials,
  updateStudyMaterial,
  listCourseClasses,
  listClassLessons,
} from '@/services/community'
import type {
  StudyMaterialRecord,
  StudyMaterialTrack,
  StudyMaterialType,
  CourseClassRecord,
  ClassLessonRecord,
} from '@/types/community'
import { Paperclip } from 'lucide-react'

const TRACK_OPTIONS: StudyMaterialTrack[] = [
  'Português',
  'Matemática',
  'Redação',
  'Informática',
  'Metodologia & Rotina',
  'Geral',
]

export function AdminMaterialsTab() {
  const { user } = useAuth()
  const [materials, setMaterials] = useState<StudyMaterialRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filterTrack, setFilterTrack] = useState('todas')

  // Turmas e Aulas para vínculo
  const [classes, setClasses] = useState<CourseClassRecord[]>([])
  const [selectedClassFilter, setSelectedClassFilter] = useState('')
  const [lessons, setLessons] = useState<ClassLessonRecord[]>([])

  // Modal de criação / edição
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<StudyMaterialRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Confirmação destrutiva
  const [materialToDelete, setMaterialToDelete] = useState<StudyMaterialRecord | null>(null)
  const [fileToRemoveFromMaterial, setFileToRemoveFromMaterial] =
    useState<StudyMaterialRecord | null>(null)
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false)

  // Campos do formulário
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [track, setTrack] = useState<StudyMaterialTrack>('Português')
  const [type, setType] = useState<StudyMaterialType>('PDF')
  const [status, setStatus] = useState<'ativo' | 'rascunho'>('ativo')
  const [lessonId, setLessonId] = useState('')
  const [externalUrl, setExternalUrl] = useState('')
  const [fileSizeFormatted, setFileSizeFormatted] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isDirty, setIsDirty] = useState(false)

  const loadData = async () => {
    try {
      const [data, classList] = await Promise.all([
        listStudyMaterials(),
        listCourseClasses().catch(() => [] as CourseClassRecord[]),
      ])
      setMaterials(data)
      setClasses(classList)
      if (classList.length > 0) {
        const allLessons: ClassLessonRecord[] = []
        for (const c of classList.slice(0, 10)) {
          const l = await listClassLessons(c.id).catch(() => [])
          allLessons.push(...l)
        }
        setLessons(allLessons)
      }
    } catch {
      toast.error('Erro ao carregar materiais de apoio.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const handleOpenCreate = () => {
    setEditingItem(null)
    setTitle('')
    setDescription('')
    setTrack('Português')
    setType('PDF')
    setStatus('ativo')
    setLessonId('')
    setExternalUrl('')
    setFileSizeFormatted('1.5 MB')
    setSelectedFile(null)
    setIsDirty(false)
    setModalOpen(true)
  }

  const handleOpenEdit = (item: StudyMaterialRecord) => {
    setEditingItem(item)
    setTitle(item.title)
    setDescription(item.description || '')
    setTrack(item.track)
    setType(item.type)
    setStatus(item.status || 'ativo')
    setLessonId(item.lesson || '')
    setExternalUrl(item.external_url || '')
    setFileSizeFormatted(item.file_size_formatted || '1.5 MB')
    setSelectedFile(null)
    setIsDirty(false)
    setModalOpen(true)
  }

  const handleRequestCloseModal = () => {
    if (isDirty) {
      setDiscardConfirmOpen(true)
    } else {
      setModalOpen(false)
    }
  }

  const handleDelete = async (item: StudyMaterialRecord) => {
    setMaterialToDelete(item)
  }

  const confirmDeleteMaterial = async () => {
    if (!materialToDelete) return
    try {
      await deleteStudyMaterial(materialToDelete.id)
      setMaterials((prev) => prev.filter((m) => m.id !== materialToDelete.id))
      toast.success(`Material "${materialToDelete.title}" removido com sucesso!`)
    } catch {
      toast.error('Não foi possível remover o material.')
    } finally {
      setMaterialToDelete(null)
    }
  }

  const confirmRemoveAttachment = async () => {
    if (!fileToRemoveFromMaterial) return
    try {
      const updated = await updateStudyMaterial(fileToRemoveFromMaterial.id, {
        file: undefined as any,
        file_size_bytes: 0,
        file_size_formatted: '',
      })
      setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
      toast.success(`Anexo removido de "${fileToRemoveFromMaterial.title}".`)
    } catch {
      toast.error('Não foi possível desanexar o arquivo.')
    } finally {
      setFileToRemoveFromMaterial(null)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      toast.error('O título do material é obrigatório.')
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', title.trim())
      formData.append('description', description.trim())
      formData.append('track', track)
      formData.append('type', type)
      formData.append('status', status)
      formData.append('external_url', externalUrl.trim())
      if (lessonId) {
        formData.append('lesson', lessonId)
      }

      if (selectedFile) {
        formData.append('file', selectedFile)
        formData.append('file_size_bytes', String(selectedFile.size))
        const mb = (selectedFile.size / (1024 * 1024)).toFixed(1)
        formData.append('file_size_formatted', `${mb} MB`)
      } else {
        formData.append('file_size_formatted', fileSizeFormatted || '1.5 MB')
      }

      if (user?.id) {
        formData.append('uploaded_by', user.id)
      }

      if (editingItem) {
        const updated = await updateStudyMaterial(editingItem.id, formData)
        setMaterials((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
        toast.success(`Material "${updated.title}" atualizado com sucesso!`)
      } else {
        const created = await createStudyMaterial(formData)
        setMaterials((prev) => [created, ...prev])
        toast.success(`Material "${created.title}" cadastrado com sucesso!`)
      }

      setIsDirty(false)
      setModalOpen(false)
    } catch (err) {
      toast.error('Erro ao salvar material. Confira os campos preenchidos.')
    } finally {
      setSubmitting(false)
    }
  }

  const filteredMaterials = materials.filter((m) => {
    if (filterTrack !== 'todas' && m.track !== filterTrack) return false
    if (search.trim()) {
      const q = search.toLowerCase()
      const matchTitle = (m.title || '').toLowerCase().includes(q)
      const matchDesc = (m.description || '').toLowerCase().includes(q)
      if (!matchTitle && !matchDesc) return false
    }
    return true
  })

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <Surface className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-violet-50/50 to-pink-50/40 dark:from-violet-950/20 dark:to-pink-950/10">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet-600 text-white shadow-sm">
            <FileDown className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-black text-sm">Biblioteca de Materiais para Download</h4>
            <p className="text-xs text-muted-foreground">
              Cadastre resumos e PDFs com upload direto no PocketBase e vincule à Sala de Aula.
            </p>
          </div>
        </div>
        <Button
          onClick={handleOpenCreate}
          className="gradient-button rounded-full text-xs font-black shadow-xs shrink-0"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Novo Material
        </Button>
      </Surface>

      {/* Controles de Filtro */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar material no painel…"
            className="rounded-2xl pl-10 text-xs h-9 bg-background font-semibold"
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-violet-600 dark:text-violet-400 shrink-0" />
          <select
            value={filterTrack}
            onChange={(e) => setFilterTrack(e.target.value)}
            className="w-full sm:w-48 rounded-2xl border border-violet-200 bg-background px-3 py-1.5 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
          >
            <option value="todas">Todas as Trilhas</option>
            {TRACK_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabela / Cards de Materiais */}
      {loading ? (
        <div className="py-12 text-center text-xs text-muted-foreground">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-violet-600 mb-2" />
          Carregando materiais…
        </div>
      ) : filteredMaterials.length === 0 ? (
        <Surface className="p-8 text-center">
          <Layers className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
          <h3 className="text-sm font-black">Nenhum material encontrado</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Cadastre seu primeiro PDF ou resumo clicando no botão acima.
          </p>
        </Surface>
      ) : (
        <div className="space-y-3">
          {filteredMaterials.map((m) => (
            <Surface
              key={m.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[10px] font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    {m.track}
                  </span>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold text-muted-foreground border border-violet-100 dark:bg-white/5 dark:border-white/10">
                    {m.type === 'PDF' ? '📄 PDF' : '💡 Resumo'}
                  </span>
                  <Badge
                    className={cn(
                      'text-[10px] font-black uppercase py-0',
                      m.status === 'rascunho'
                        ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300',
                    )}
                  >
                    {m.status === 'rascunho' ? 'Rascunho' : 'Ativo'}
                  </Badge>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    {m.file_size_formatted || '1.5 MB'} · {m.downloads_count || 0} downloads
                  </span>
                </div>
                <h4 className="text-sm font-black text-foreground truncate">{m.title}</h4>
                {m.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{m.description}</p>
                )}
                {m.lesson && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 dark:text-violet-400">
                    <Paperclip className="h-3 w-3" />
                    Vinculado à aula: {lessons.find((l) => l.id === m.lesson)?.title || m.lesson}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {m.file && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(fileUrl(m, m.file!), '_blank')}
                      className="rounded-full text-xs font-bold h-8 px-2.5"
                      title="Baixar arquivo anexado"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setFileToRemoveFromMaterial(m)}
                      className="rounded-full text-xs font-bold h-8 px-2 text-amber-600 hover:bg-amber-50 dark:text-amber-400"
                      title="Remover anexo (mantendo o registro)"
                    >
                      Remover anexo
                    </Button>
                  </>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenEdit(m)}
                  className="rounded-full text-xs font-bold h-8 px-3"
                >
                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleDelete(m)}
                  className="rounded-full text-xs font-bold text-rose-600 hover:bg-rose-50 h-8 px-2.5 dark:text-rose-400"
                  title={`Excluir ${m.title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* Modal CRUD com detecção de alterações não salvas */}
      <Dialog
        open={modalOpen}
        onOpenChange={(next) => {
          if (!next) {
            handleRequestCloseModal()
          } else {
            setModalOpen(true)
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-3xl border-violet-100 dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-base font-black">
              {editingItem ? 'Editar Material de Apoio' : 'Novo Material de Apoio'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Preencha o título, visibilidade e vincule à aula da turma Conectinove.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Título do Material *
              </label>
              <Input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  setIsDirty(true)
                }}
                placeholder="Ex: Apostila Aula 01 - Fundamentos"
                className="rounded-2xl text-xs h-9 font-semibold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">Trilha *</label>
                <select
                  value={track}
                  onChange={(e) => {
                    setTrack(e.target.value as StudyMaterialTrack)
                    setIsDirty(true)
                  }}
                  className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
                >
                  {TRACK_OPTIONS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Tipo de Conteúdo *
                </label>
                <select
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value as StudyMaterialType)
                    setIsDirty(true)
                  }}
                  className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
                >
                  <option value="PDF">PDF (Apostila/Caderno)</option>
                  <option value="Resumo">Resumo (Esquema/Mapa)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Visibilidade (Status)
                </label>
                <select
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value as 'ativo' | 'rascunho')
                    setIsDirty(true)
                  }}
                  className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
                >
                  <option value="ativo">Ativo (Visível aos Alunos)</option>
                  <option value="rascunho">Rascunho (Oculto)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Vincular à Aula da Turma
                </label>
                <select
                  value={lessonId}
                  onChange={(e) => {
                    setLessonId(e.target.value)
                    setIsDirty(true)
                  }}
                  className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
                >
                  <option value="">Sem vínculo com aula</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>
                      Aula #{l.order}: {l.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Descrição</label>
              <Textarea
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value)
                  setIsDirty(true)
                }}
                placeholder="Explique os principais pontos abordados neste material…"
                className="rounded-2xl text-xs resize-none h-20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Upload de Arquivo (PDF / ZIP / Imagem)
              </label>
              <div className="flex items-center gap-2">
                <Input
                  type="file"
                  accept=".pdf,.zip,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] || null)
                    setIsDirty(true)
                  }}
                  className="rounded-2xl text-xs h-9 file:mr-2 file:rounded-xl file:border-0 file:bg-violet-100 file:px-2.5 file:py-1 file:text-xs file:font-black file:text-violet-700"
                />
              </div>
              {selectedFile && (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Arquivo selecionado: <strong>{selectedFile.name}</strong> (
                  {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Tamanho Indicativo
                </label>
                <Input
                  value={fileSizeFormatted}
                  onChange={(e) => {
                    setFileSizeFormatted(e.target.value)
                    setIsDirty(true)
                  }}
                  placeholder="Ex: 2.4 MB"
                  className="rounded-2xl text-xs h-9"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-foreground mb-1">
                  Link Alternativo / Externo
                </label>
                <Input
                  type="url"
                  value={externalUrl}
                  onChange={(e) => {
                    setExternalUrl(e.target.value)
                    setIsDirty(true)
                  }}
                  placeholder="https://..."
                  className="rounded-2xl text-xs h-9"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleRequestCloseModal}
                className="rounded-full text-xs font-bold"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="gradient-button rounded-full text-xs font-black shadow-xs"
              >
                {submitting ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                {editingItem ? 'Salvar Alterações' : 'Cadastrar Material'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmação Destrutiva de Exclusão de Material */}
      <AlertDialog
        open={Boolean(materialToDelete)}
        onOpenChange={(v) => !v && setMaterialToDelete(null)}
      >
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black">
              Excluir material "{materialToDelete?.title}"?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Tem certeza de que deseja excluir permanentemente o material de apoio{' '}
              <strong className="text-foreground">{materialToDelete?.title}</strong>? Essa ação é
              irreversível e removerá o arquivo para todos os alunos da comunidade.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl text-xs font-bold">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteMaterial}
              className="rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white"
            >
              Sim, Excluir Material
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmação de Remoção de Anexo */}
      <AlertDialog
        open={Boolean(fileToRemoveFromMaterial)}
        onOpenChange={(v) => !v && setFileToRemoveFromMaterial(null)}
      >
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black">
              Remover anexo do material?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Deseja remover o arquivo anexado ao material{' '}
              <strong className="text-foreground">{fileToRemoveFromMaterial?.title}</strong>? O
              registro e as informações descritivas continuarão salvos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl text-xs font-bold">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRemoveAttachment}
              className="rounded-2xl text-xs font-black bg-amber-600 hover:bg-amber-700 text-white"
            >
              Remover Anexo
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Prevenção de perda de dados: Confirmação de descarte de alterações */}
      <AlertDialog open={discardConfirmOpen} onOpenChange={setDiscardConfirmOpen}>
        <AlertDialogContent className="rounded-3xl border-violet-100 dark:border-violet-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black">
              Descartar alterações não salvas?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs">
              Você tem alterações não salvas neste formulário. Se fechar agora, as modificações
              serão perdidas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl text-xs font-bold">
              Continuar Editando
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setIsDirty(false)
                setDiscardConfirmOpen(false)
                setModalOpen(false)
              }}
              className="rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white"
            >
              Descartar e Fechar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
