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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import {
  createStudyMaterial,
  deleteStudyMaterial,
  fileUrl,
  listStudyMaterials,
  updateStudyMaterial,
} from '@/services/community'
import type { StudyMaterialRecord, StudyMaterialTrack, StudyMaterialType } from '@/types/community'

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

  // Modal de criação / edição
  const [modalOpen, setModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<StudyMaterialRecord | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Campos do formulário
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [track, setTrack] = useState<StudyMaterialTrack>('Português')
  const [type, setType] = useState<StudyMaterialType>('PDF')
  const [externalUrl, setExternalUrl] = useState('')
  const [fileSizeFormatted, setFileSizeFormatted] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const loadData = async () => {
    try {
      const data = await listStudyMaterials()
      setMaterials(data)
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
    setExternalUrl('')
    setFileSizeFormatted('1.5 MB')
    setSelectedFile(null)
    setModalOpen(true)
  }

  const handleOpenEdit = (item: StudyMaterialRecord) => {
    setEditingItem(item)
    setTitle(item.title)
    setDescription(item.description || '')
    setTrack(item.track)
    setType(item.type)
    setExternalUrl(item.external_url || '')
    setFileSizeFormatted(item.file_size_formatted || '1.5 MB')
    setSelectedFile(null)
    setModalOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente remover este material para download?')) return
    try {
      await deleteStudyMaterial(id)
      setMaterials((prev) => prev.filter((m) => m.id !== id))
      toast.success('Material removido com sucesso!')
    } catch {
      toast.error('Não foi possível remover o material.')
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
      formData.append('external_url', externalUrl.trim())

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
        toast.success('Material atualizado com sucesso!')
      } else {
        const created = await createStudyMaterial(formData)
        setMaterials((prev) => [created, ...prev])
        toast.success('Material cadastrado com sucesso!')
      }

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
                  <span className="text-[11px] font-bold text-muted-foreground">
                    {m.file_size_formatted || '1.5 MB'} · {m.downloads_count || 0} downloads
                  </span>
                </div>
                <h4 className="text-sm font-black text-foreground truncate">{m.title}</h4>
                {m.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2">{m.description}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {m.file && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => window.open(fileUrl(m, m.file!), '_blank')}
                    className="rounded-full text-xs font-bold h-8 px-2.5"
                    title="Baixar arquivo anexado"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </Button>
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
                  onClick={() => void handleDelete(m.id)}
                  className="rounded-full text-xs font-bold text-rose-600 hover:bg-rose-50 h-8 px-2.5 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* Modal CRUD */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-lg rounded-3xl border-violet-100 dark:border-violet-900">
          <DialogHeader>
            <DialogTitle className="text-base font-black">
              {editingItem ? 'Editar Material de Apoio' : 'Novo Material de Apoio'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Preencha as informações do PDF ou Resumo para disponibilizar na área de downloads.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                Título do Material *
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Guia Prático de Pontuação e Crase"
                className="rounded-2xl text-xs h-9 font-semibold"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-foreground mb-1">Trilha *</label>
                <select
                  value={track}
                  onChange={(e) => setTrack(e.target.value as StudyMaterialTrack)}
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
                  onChange={(e) => setType(e.target.value as StudyMaterialType)}
                  className="w-full rounded-2xl border border-violet-200 bg-background px-3 py-2 text-xs font-bold text-foreground shadow-xs dark:border-white/10"
                >
                  <option value="PDF">PDF (Apostila/Caderno)</option>
                  <option value="Resumo">Resumo (Esquema/Mapa)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">Descrição</label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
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
                  onChange={(e) => setFileSizeFormatted(e.target.value)}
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
                  onChange={(e) => setExternalUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-2xl text-xs h-9"
                />
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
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
    </div>
  )
}
