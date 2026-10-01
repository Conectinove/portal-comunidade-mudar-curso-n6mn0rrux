import React, { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CourseBonusItem, CourseBonusType } from '@/types/community'
import { generateTurboLessonContent } from '@/services/community'
import { downloadBonusHtml } from '@/lib/bonusExport'
import { toast } from 'sonner'
import {
  Gift,
  Plus,
  Trash2,
  FileText,
  FileSpreadsheet,
  LayoutTemplate,
  Users,
  ExternalLink,
  Edit2,
  Check,
  Sparkles,
  Video,
  CheckSquare,
  Code,
  Globe,
  RotateCcw,
  AlertCircle,
  Download,
  Loader2,
  Eye,
} from 'lucide-react'

export interface LessonMaterialsManagerProps {
  materials: CourseBonusItem[]
  onChange: (updated: CourseBonusItem[]) => void
  lessonTitle: string
  lessonId?: string
  courseId?: string
  disabled?: boolean
}

export const LESSON_MATERIAL_FORMATS: {
  type: CourseBonusType
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { type: 'PDF', label: 'PDF', icon: FileText },
  { type: 'Vídeo', label: 'Vídeo', icon: Video },
  { type: 'Documento', label: 'Documento', icon: FileText },
  { type: 'Template', label: 'Template', icon: LayoutTemplate },
  { type: 'Checklist', label: 'Checklist', icon: CheckSquare },
  { type: 'Embed', label: 'Embed', icon: Code },
  { type: 'Link Externo', label: 'Link Externo', icon: Globe },
]

export const ALL_MATERIAL_TYPES: {
  type: CourseBonusType
  label: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { type: 'PDF', label: 'Apostila / PDF de Apoio', icon: FileText },
  { type: 'Vídeo', label: 'Roteiro de Vídeo / Aula Gravada', icon: Video },
  { type: 'Documento', label: 'Documento Prático / Resumo', icon: FileText },
  { type: 'Template', label: 'Template / Modelo Pronto', icon: LayoutTemplate },
  { type: 'Checklist', label: 'Checklist Operacional da Aula', icon: CheckSquare },
  { type: 'Embed', label: 'Embed / Widget Interativo', icon: Code },
  { type: 'Link Externo', label: 'Link / Recurso Complementar', icon: Globe },
  { type: 'Planilha', label: 'Planilha de Exercício (Excel/Sheets)', icon: FileSpreadsheet },
  { type: 'Comunidade', label: 'Comunidade / Canal de Dúvidas', icon: Users },
  { type: 'Outro', label: 'Outro Material', icon: Gift },
]

export function getMaterialTypeIcon(type: CourseBonusType) {
  switch (type) {
    case 'PDF':
      return <FileText className="h-4 w-4 text-rose-500" />
    case 'Vídeo':
      return <Video className="h-4 w-4 text-amber-500" />
    case 'Documento':
      return <FileText className="h-4 w-4 text-blue-500" />
    case 'Template':
      return <LayoutTemplate className="h-4 w-4 text-violet-500" />
    case 'Checklist':
      return <CheckSquare className="h-4 w-4 text-emerald-500" />
    case 'Embed':
      return <Code className="h-4 w-4 text-cyan-500" />
    case 'Link Externo':
      return <Globe className="h-4 w-4 text-sky-500" />
    case 'Planilha':
      return <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
    case 'Comunidade':
      return <Users className="h-4 w-4 text-fuchsia-500" />
    default:
      return <Gift className="h-4 w-4 text-pink-500" />
  }
}

export const LessonMaterialsManager: React.FC<LessonMaterialsManagerProps> = ({
  materials,
  onChange,
  lessonTitle,
  disabled = false,
}) => {
  // Geração com IA
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiFormat, setAiFormat] = useState<CourseBonusType>('PDF')
  const [generatingAi, setGeneratingAi] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [isAuthExpired, setIsAuthExpired] = useState(false)

  // Modo formulário manual (novo ou edição)
  const [isAddingNew, setIsAddingNew] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState<CourseBonusItem | null>(null)
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formType, setFormType] = useState<CourseBonusType>('PDF')
  const [formLink, setFormLink] = useState('')
  const [formBadge, setFormBadge] = useState('')
  const [formContent, setFormContent] = useState('')
  const [formEmbedCode, setFormEmbedCode] = useState('')

  // Modal de visualização rápida do material
  const [viewingMaterial, setViewingMaterial] = useState<CourseBonusItem | null>(null)

  // Gerar via IA
  const handleGenerateAi = async () => {
    const promptText = aiPrompt.trim() || `Material de apoio para aula: ${lessonTitle || 'Geral'}`
    setGeneratingAi(true)
    setAiError(null)
    setIsAuthExpired(false)

    try {
      const result = await generateTurboLessonContent({
        lesson_title: lessonTitle ? `${lessonTitle} - ${promptText}` : promptText,
        content_type: 'material',
        bonus_format: aiFormat,
        additional_context: `Formato específico requisitado: ${aiFormat}. Crie um material de apoio pedagógico e prático para a aula "${lessonTitle || 'Geral'}" com didática no padrão do Método Conectinove 360.`,
      })

      const generatedContent = result.content || ''
      const promptTitle = promptText.length > 60 ? `${promptText.slice(0, 57)}...` : promptText

      let badgeLabel = `${aiFormat} da Aula`
      if (aiFormat === 'PDF') badgeLabel = 'PDF Conectinove'
      if (aiFormat === 'Checklist') badgeLabel = 'Checklist da Aula'
      if (aiFormat === 'Template') badgeLabel = 'Template da Aula'
      if (aiFormat === 'Vídeo') badgeLabel = 'Roteiro de Apoio'
      if (aiFormat === 'Embed') badgeLabel = 'Widget da Aula'
      if (aiFormat === 'Link Externo') badgeLabel = 'Link de Apoio'

      let initialLink = ''
      let embedCode = ''

      if (aiFormat === 'Embed') {
        const iframeMatch = generatedContent.match(/<iframe[\s\S]*?<\/iframe>/i)
        embedCode = iframeMatch
          ? iframeMatch[0]
          : `<iframe src="https://mudarcurso.com.br" width="100%" height="450" style="border:0; border-radius:12px;"></iframe>`
      } else if (aiFormat === 'Link Externo') {
        const linkMatch = generatedContent.match(/https?:\/\/[^\s)"]+/)
        initialLink = linkMatch ? linkMatch[0] : 'https://www.mudarcurso.com.br'
      }

      const newMaterial: CourseBonusItem = {
        id: `mat_ai_${Date.now()}`,
        title: promptTitle,
        description:
          generatedContent
            .slice(0, 160)
            .replace(/[#*`_]/g, '')
            .trim() + '...',
        type: aiFormat,
        link: initialLink,
        badge: badgeLabel,
        active: true,
        content: generatedContent,
        embed_code: embedCode,
      }

      const updated = [newMaterial, ...materials]
      onChange(updated)
      toast.success(`✨ Material (${aiFormat}) gerado com IA e adicionado à aula!`)
      setAiPrompt('')
    } catch (err: any) {
      console.error('Erro na geração com IA de material da aula:', err)
      const rawMsg = err?.message || ''
      if (
        err?.status === 401 ||
        rawMsg.includes('401') ||
        rawMsg.toLowerCase().includes('não autorizado') ||
        rawMsg.toLowerCase().includes('expirada') ||
        rawMsg.toLowerCase().includes('autenticação')
      ) {
        setIsAuthExpired(true)
        setAiError('Sessão expirada — faça login novamente para gerar com IA.')
        toast.error('Sessão expirada — faça login novamente')
      } else {
        setAiError(rawMsg || 'Falha ao conectar com o serviço de IA. Tente novamente.')
        toast.error(rawMsg || 'Erro ao gerar material com IA')
      }
    } finally {
      setGeneratingAi(false)
    }
  }

  const handleStartAdd = () => {
    setEditingMaterial(null)
    setFormTitle('')
    setFormDesc('')
    setFormType('PDF')
    setFormLink('')
    setFormBadge('PDF da Aula')
    setFormContent('')
    setFormEmbedCode('')
    setIsAddingNew(true)
  }

  const handleStartEdit = (item: CourseBonusItem) => {
    setEditingMaterial(item)
    setFormTitle(item.title)
    setFormDesc(item.description)
    setFormType(item.type)
    setFormLink(item.link || '')
    setFormBadge(item.badge || '')
    setFormContent(item.content || '')
    setFormEmbedCode(item.embed_code || '')
    setIsAddingNew(true)
  }

  const handleCancelForm = () => {
    setEditingMaterial(null)
    setIsAddingNew(false)
  }

  const handleSaveFormItem = () => {
    if (!formTitle.trim()) {
      toast.error('Informe o título do material de apoio')
      return
    }

    if (editingMaterial) {
      const updated = materials.map((m) =>
        m.id === editingMaterial.id
          ? {
              ...m,
              title: formTitle.trim(),
              description: formDesc.trim(),
              type: formType,
              link: formLink.trim(),
              badge: formBadge.trim() || formType,
              content: formContent.trim() || undefined,
              embed_code: formEmbedCode.trim() || undefined,
            }
          : m,
      )
      onChange(updated)
      toast.success('Material de apoio atualizado!')
    } else {
      const newItem: CourseBonusItem = {
        id: `mat_${Date.now()}`,
        title: formTitle.trim(),
        description: formDesc.trim(),
        type: formType,
        link: formLink.trim(),
        badge: formBadge.trim() || formType,
        active: true,
        content: formContent.trim() || undefined,
        embed_code: formEmbedCode.trim() || undefined,
      }
      onChange([newItem, ...materials])
      toast.success('Material de apoio adicionado!')
    }

    setIsAddingNew(false)
    setEditingMaterial(null)
  }

  const handleDeleteItem = (id: string) => {
    const updated = materials.filter((m) => m.id !== id)
    onChange(updated)
    toast.info('Material removido da aula')
  }

  return (
    <div className="space-y-6">
      {/* ========================================================
          PAINEL: ✨ IA PODEROSA — GERAR MATERIAL DE APOIO
          ======================================================== */}
      <div className="rounded-2xl border border-violet-200 bg-gradient-to-b from-purple-50/70 to-violet-50/50 p-5 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-600" />
            <h3 className="text-xs sm:text-sm font-black tracking-tight text-neutral-900">
              IA Poderosa — Gerar Material para esta Aula
            </h3>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 bg-violet-100 px-2 py-0.5 rounded-full">
            7 Formatos Conectinove
          </span>
        </div>

        <p className="text-xs text-neutral-600 leading-relaxed">
          Gere apostilas, checklists, templates, roteiros de vídeo e widgets interativos com um
          clique. O material gerado fica visível para o aluno no player desta aula com botão de
          visualização e download em HTML/PDF.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="sm:col-span-3">
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !generatingAi) {
                  e.preventDefault()
                  void handleGenerateAi()
                }
              }}
              disabled={generatingAi || disabled}
              placeholder={`Ex: Resumo prático e mapa mental de ${lessonTitle || 'conceitos-chave'}...`}
              className="h-11 rounded-xl bg-white text-xs font-medium border-violet-200"
            />
          </div>

          <div className="sm:col-span-1">
            <div className="relative">
              <select
                value={aiFormat}
                onChange={(e) => setAiFormat(e.target.value as CourseBonusType)}
                disabled={generatingAi || disabled}
                className="w-full h-11 appearance-none rounded-xl border border-violet-200 bg-white px-3 pr-8 text-xs font-bold text-neutral-800 focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                {LESSON_MATERIAL_FORMATS.map((opt) => (
                  <option key={opt.type} value={opt.type}>
                    {opt.type === 'PDF' && '📄 '}
                    {opt.type === 'Vídeo' && '🎬 '}
                    {opt.type === 'Documento' && '📝 '}
                    {opt.type === 'Template' && '📋 '}
                    {opt.type === 'Checklist' && '✅ '}
                    {opt.type === 'Embed' && '🔗 '}
                    {opt.type === 'Link Externo' && '🌐 '}
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-neutral-500">
                <svg className="h-4 w-4 fill-current" viewBox="0 0 20 20">
                  <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Banner de Erro com Tentar de Novo / Sessão Expirada */}
        {aiError && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-300 text-xs text-rose-900">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              <span>{aiError}</span>
            </div>
            <div className="flex items-center gap-2">
              {isAuthExpired ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    window.location.href = '/login?redirect=/comunidade/sala-de-aula'
                  }}
                  className="h-8 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs"
                >
                  Fazer Login Novamente
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleGenerateAi()}
                  className="h-8 rounded-lg bg-gradient-to-r from-violet-600 to-rose-600 hover:opacity-90 text-white font-bold text-xs gap-1 shadow-xs"
                >
                  <RotateCcw className="h-3 w-3" />
                  Tentar de novo (↺)
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Botão Principal de Gerar com IA */}
        <Button
          type="button"
          onClick={() => void handleGenerateAi()}
          disabled={generatingAi || disabled}
          className="w-full h-11 rounded-xl bg-gradient-to-r from-[#6f42c1] via-[#8540e7] to-[#b332dc] hover:opacity-95 text-white font-black text-xs sm:text-sm tracking-wide gap-2 shadow-md transition-all disabled:opacity-50"
        >
          {generatingAi ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Gerando {aiFormat} da Aula com IA Turbo...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>✨ Gerar {aiFormat} com IA para esta Aula</span>
            </>
          )}
        </Button>
      </div>

      {/* ========================================================
          MODO FORMULÁRIO MANUAL (NOVO OU EDITAR)
          ======================================================== */}
      {isAddingNew ? (
        <div className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
            <span className="text-xs sm:text-sm font-black text-neutral-900">
              {editingMaterial ? 'Editar Material de Apoio' : '+ Adicionar Material de Apoio'}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCancelForm}
              className="text-xs font-bold text-neutral-500 hover:text-neutral-900"
            >
              Cancelar
            </Button>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-neutral-800">Título do Material *</Label>
            <Input
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              placeholder="Ex: Guia de Atalhos Rápidos da Aula"
              className="h-10 rounded-xl text-xs bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-neutral-800">Descrição Curta</Label>
            <textarea
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              rows={2}
              placeholder="Explique o conteúdo e como o aluno deve utilizar durante a aula..."
              className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs text-neutral-800 placeholder:text-neutral-400 focus-visible:ring-2 focus-visible:ring-violet-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-neutral-800">Formato / Tipo</Label>
              <select
                value={formType}
                onChange={(e) => setFormType(e.target.value as CourseBonusType)}
                className="w-full h-10 rounded-xl border border-neutral-200 bg-white px-3 text-xs font-medium text-neutral-800 focus-visible:ring-2 focus-visible:ring-violet-500"
              >
                {ALL_MATERIAL_TYPES.map((bt) => (
                  <option key={bt.type} value={bt.type}>
                    {bt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-neutral-800">Selo / Etiqueta</Label>
              <Input
                value={formBadge}
                onChange={(e) => setFormBadge(e.target.value)}
                placeholder="Ex: PDF da Aula, Checklist Oficial"
                className="h-10 rounded-xl text-xs bg-white"
              />
            </div>
          </div>

          {formType === 'Embed' ? (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-neutral-800">Código de Embed / iFrame</Label>
              <textarea
                value={formEmbedCode}
                onChange={(e) => setFormEmbedCode(e.target.value)}
                rows={3}
                placeholder='<iframe src="https://..." width="100%" height="400"></iframe>'
                className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs font-mono text-neutral-800 focus-visible:ring-2 focus-visible:ring-violet-500"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-neutral-800">
                Link de Acesso ou Download Externo (Opcional)
              </Label>
              <Input
                value={formLink}
                onChange={(e) => setFormLink(e.target.value)}
                placeholder="https://... ou link de arquivo na nuvem"
                className="h-10 rounded-xl text-xs bg-white"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-neutral-800">
              Conteúdo Textual / Markdown da Aula (Permite salvar/imprimir em PDF)
            </Label>
            <textarea
              value={formContent}
              onChange={(e) => setFormContent(e.target.value)}
              rows={4}
              placeholder="# Título do Material&#10;&#10;Passo a passo, orientações ou texto estruturado..."
              className="w-full rounded-xl border border-neutral-200 bg-white p-2.5 text-xs text-neutral-800 placeholder:text-neutral-400 focus-visible:ring-2 focus-visible:ring-violet-500 font-sans"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleCancelForm}
              className="rounded-xl text-xs font-bold h-9"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={handleSaveFormItem}
              className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-black h-9 px-4"
            >
              <Check className="h-3.5 w-3.5 mr-1" />
              {editingMaterial ? 'Atualizar Material' : 'Adicionar à Aula'}
            </Button>
          </div>
        </div>
      ) : (
        /* ========================================================
            LISTAGEM DOS MATERIAIS DE APOIO DA AULA
            ======================================================== */
        <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-base">📚</span>
              <h3 className="text-xs sm:text-sm font-black text-neutral-900">
                Materiais de Apoio desta Aula ({materials.length})
              </h3>
            </div>
            <Button
              type="button"
              size="sm"
              onClick={handleStartAdd}
              disabled={disabled}
              className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1 shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" />+ Adicionar material
            </Button>
          </div>

          {materials.length === 0 ? (
            <div className="p-8 text-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/50 space-y-2">
              <Gift className="h-8 w-8 text-neutral-400 mx-auto" />
              <p className="text-xs font-bold text-neutral-700">
                Nenhum material de apoio cadastrado para esta aula.
              </p>
              <p className="text-[11px] text-neutral-500 max-w-sm mx-auto">
                Use o painel com IA acima para gerar apostilas nos 7 formatos (PDF, Vídeo,
                Documento, Template, Checklist, Embed, Link) ou clique em "+ Adicionar material"
                para cadastrar manualmente.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleStartAdd}
                className="rounded-xl text-xs font-bold border-violet-200 text-violet-700 hover:bg-violet-50"
              >
                + Adicionar Manualmente
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {materials.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="p-3.5 rounded-2xl border border-neutral-200 bg-white hover:border-violet-300 transition-all flex items-start justify-between gap-3 text-xs shadow-2xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-xl bg-violet-50 flex items-center justify-center shrink-0 border border-violet-100">
                      {getMaterialTypeIcon(item.type)}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-neutral-900 truncate font-bold">
                          {item.title}
                        </strong>
                        <span className="text-[10px] font-black bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full shrink-0">
                          {item.badge || item.type}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-neutral-500 line-clamp-1">
                          {item.description}
                        </p>
                      )}
                      <div className="flex items-center gap-3 pt-0.5">
                        {(item.content || item.embed_code) && (
                          <button
                            type="button"
                            onClick={() => setViewingMaterial(item)}
                            className="inline-flex items-center gap-1 text-[11px] text-violet-700 hover:underline font-bold"
                          >
                            <Eye className="h-3 w-3" />
                            Visualizar
                          </button>
                        )}
                        {item.content && (
                          <button
                            type="button"
                            onClick={() => downloadBonusHtml(item)}
                            className="inline-flex items-center gap-1 text-[11px] text-emerald-700 hover:underline font-black"
                          >
                            <Download className="h-3 w-3" />
                            Baixar .HTML / PDF
                          </button>
                        )}
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-sky-700 hover:underline font-bold"
                          >
                            <ExternalLink className="h-3 w-3" />
                            Link original
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleStartEdit(item)}
                      className="h-8 w-8 p-0 rounded-lg text-neutral-500 hover:text-neutral-900"
                      title="Editar Material"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteItem(item.id)}
                      className="h-8 w-8 p-0 rounded-lg text-rose-500 hover:bg-rose-50"
                      title="Excluir Material"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL DE VISUALIZAÇÃO PRÉVIA DO MATERIAL */}
      {viewingMaterial && (
        <Dialog open={!!viewingMaterial} onOpenChange={(v) => !v && setViewingMaterial(null)}>
          <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto rounded-3xl border border-violet-200 bg-white p-6 shadow-2xl">
            <DialogHeader>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-violet-100 text-violet-700 px-2.5 py-0.5 rounded-full">
                  {viewingMaterial.badge || viewingMaterial.type}
                </span>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => downloadBonusHtml(viewingMaterial)}
                  className="h-8 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-1.5 shadow-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  Baixar .HTML / PDF
                </Button>
              </div>
              <DialogTitle className="text-base font-black text-neutral-900 pt-1">
                {viewingMaterial.title}
              </DialogTitle>
            </DialogHeader>

            {viewingMaterial.embed_code ? (
              <div className="space-y-2 pt-2">
                <div
                  className="overflow-hidden rounded-2xl border border-violet-200"
                  dangerouslySetInnerHTML={{ __html: viewingMaterial.embed_code }}
                />
                {viewingMaterial.description && (
                  <p className="text-[11px] text-neutral-500">{viewingMaterial.description}</p>
                )}
              </div>
            ) : (
              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-800 whitespace-pre-wrap leading-relaxed font-sans">
                  {viewingMaterial.content || viewingMaterial.description}
                </div>
                {viewingMaterial.link && (
                  <div className="pt-1">
                    <a
                      href={viewingMaterial.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-violet-700 font-bold hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Abrir link original
                    </a>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export default LessonMaterialsManager
