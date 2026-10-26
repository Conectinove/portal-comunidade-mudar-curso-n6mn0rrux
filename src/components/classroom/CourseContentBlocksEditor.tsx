import React, { useState } from 'react'
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Type,
  List,
  Minus,
  Image as ImageIcon,
  Video,
  Music,
  Code2,
  ArrowRight,
  AlertCircle,
  Quote,
  Shield,
  Layers,
  FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { sanitizeRawIframe } from '@/lib/embedTransforms'
import type { MagicAuthorBlock } from '@/types/community'

export interface CourseContentBlocksEditorProps {
  blocks: MagicAuthorBlock[]
  onChange: (blocks: MagicAuthorBlock[]) => void
  disabled?: boolean
}

export function CourseContentBlocksEditor({
  blocks = [],
  onChange,
  disabled = false,
}: CourseContentBlocksEditorProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    'todos' | 'texto' | 'estrutura' | 'divisores' | 'midias' | 'cta'
  >('todos')

  // Gerador de ID único
  const generateBlockId = () => `blk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`

  // Adicionar novo bloco
  const handleAddBlock = (template: Partial<MagicAuthorBlock>) => {
    const newBlock: MagicAuthorBlock = {
      id: generateBlockId(),
      type: template.type || 'paragraph',
      content: template.content || '',
      ...template,
    }
    onChange([...blocks, newBlock])
  }

  // Atualizar campo de um bloco
  const handleUpdateBlock = (id: string, updates: Partial<MagicAuthorBlock>) => {
    onChange(
      blocks.map((b) => {
        if (b.id !== id) return b
        // Sanitização especial para blocos embed
        if (updates.embedCode !== undefined) {
          const sanitized = sanitizeRawIframe(updates.embedCode) || updates.embedCode
          return { ...b, ...updates, embedCode: sanitized }
        }
        return { ...b, ...updates }
      }),
    )
  }

  // Remover bloco
  const handleRemoveBlock = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id))
  }

  // Mover bloco para cima/baixo
  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= blocks.length) return
    const updated = [...blocks]
    const temp = updated[index]
    updated[index] = updated[targetIndex]
    updated[targetIndex] = temp
    onChange(updated)
  }

  return (
    <div className="space-y-6">
      {/* Aviso de exclusividade Admin Master */}
      <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-pink-500/10 p-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-violet-600 text-white shadow-xs shrink-0 mt-0.5">
          <Shield className="h-5 w-5" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-black text-foreground">
              Editor de Blocos de Conteúdo Avançado
            </h4>
            <Badge className="bg-gradient-to-r from-violet-600 to-pink-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
              Exclusivo Admin Master
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Monte a estrutura didática e institucional do curso através de blocos modulares
            persistidos em{' '}
            <code className="text-violet-600 dark:text-violet-400 font-mono">content_blocks</code>.
            Estes blocos são renderizados na visão pública e no portal de aprendizagem.
          </p>
        </div>
      </div>

      {/* Barra de Adição Rápida de Blocos */}
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Plus className="h-3.5 w-3.5 text-violet-600" />
            Adicionar Novo Bloco Didático
          </span>

          {/* Filtro de Categoria da Barra */}
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                { id: 'todos', label: 'Todos' },
                { id: 'texto', label: 'Texto' },
                { id: 'estrutura', label: 'Estrutura' },
                { id: 'divisores', label: 'Divisores' },
                { id: 'midias', label: 'Mídias' },
                { id: 'cta', label: 'CTA & Destaques' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-muted/70 hover:bg-muted text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Botões de inserção por template */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
          {/* Texto */}
          {(selectedCategory === 'todos' || selectedCategory === 'texto') && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'paragraph',
                    content: 'Insira o parágrafo explicativo da formação aqui...',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Type className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                <span>Parágrafo</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'heading',
                    level: 1,
                    title: 'Título Principal H1',
                    subtitle: 'Subtítulo explicativo com escopo didático',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Type className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                <span>Título H1</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'heading',
                    level: 2,
                    title: 'Seção H2',
                    subtitle: 'Objetivo de aprendizagem',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Type className="h-3.5 w-3.5 text-purple-500 shrink-0" />
                <span>Título H2</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'heading',
                    level: 3,
                    title: 'Subtópico H3',
                    subtitle: '',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Type className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span>Título H3</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'quote',
                    content:
                      'O conhecimento transforma vidas quando alinhado com prática diária e determinação.',
                    quoteAuthor: 'Método MUDAR',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Quote className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Citação</span>
              </Button>
            </>
          )}

          {/* Estrutura */}
          {(selectedCategory === 'todos' || selectedCategory === 'estrutura') && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'list',
                    listType: 'bullet',
                    listItems: [
                      'Metodologia 100% prática orientada a resultados',
                      'Suporte tira-dúvidas direto com os professores',
                      'Acesso ilimitado à gravação das aulas e simulados',
                    ],
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <List className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Lista com Marcadores</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'list',
                    listType: 'ordered',
                    listItems: [
                      'Passo 1: Fundamentos teóricos e ambientação',
                      'Passo 2: Exercícios práticos e laboratórios guiados',
                      'Passo 3: Prova prática e certificação oficial',
                    ],
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <List className="h-3.5 w-3.5 text-teal-500 shrink-0" />
                <span>Passos Numerados</span>
              </Button>
            </>
          )}

          {/* Divisores */}
          {(selectedCategory === 'todos' || selectedCategory === 'divisores') && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'divider',
                    dividerVariant: 'simple',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Minus className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>Linha Simples</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'spacer',
                    dividerVariant: 'gradient',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Sparkles className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                <span>Linha Gradiente</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'spacer',
                    dividerVariant: 'spacer',
                    spacerHeight: 'md',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Layers className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                <span>Espaço em Branco</span>
              </Button>
            </>
          )}

          {/* Mídias */}
          {(selectedCategory === 'todos' || selectedCategory === 'midias') && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'image',
                    url: 'https://img.usecurling.com/p/800/450?q=education',
                    caption: 'Infográfico do método de aprendizagem',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <ImageIcon className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>Imagem</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'video',
                    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    caption: 'Vídeo de apresentação oficial do curso',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Video className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <span>Vídeo</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'audio',
                    url: 'https://example.com/audio-intro.mp3',
                    caption: 'Podcast de boas-vindas do instrutor',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Music className="h-3.5 w-3.5 text-cyan-500 shrink-0" />
                <span>Áudio</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'embed',
                    title: 'Material Externo',
                    embedCode:
                      "<iframe src='https://www.youtube.com/embed/dQw4w9WgXcQ' width='100%' height='350' frameborder='0'></iframe>",
                    embedHeight: '350px',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <Code2 className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                <span>Embed Sanitizado</span>
              </Button>
            </>
          )}

          {/* CTA & Callout */}
          {(selectedCategory === 'todos' || selectedCategory === 'cta') && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'cta',
                    ctaLabel: 'Garantir Vaga por R$ 497',
                    ctaUrl: '/checkout/',
                    ctaDescription: 'Inscrições abertas com acesso imediato e certificado.',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <ArrowRight className="h-3.5 w-3.5 text-pink-500 shrink-0" />
                <span>Botão / CTA</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={disabled}
                onClick={() =>
                  handleAddBlock({
                    type: 'callout',
                    calloutVariant: 'info',
                    calloutTitle: 'Dica do Professor',
                    calloutText:
                      'Recomendamos dedicar pelo menos 30 minutos diários para fixação dos exercícios práticos.',
                  })
                }
                className="justify-start gap-1.5 text-xs font-semibold h-9 rounded-xl hover:border-violet-400"
              >
                <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Callout / Aviso</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Lista de Blocos Cadastrados */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-foreground">
              Blocos Configurados ({blocks.length})
            </span>
            <Badge variant="outline" className="text-[10px] font-mono">
              JSON Array
            </Badge>
          </div>
          {blocks.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => {
                if (window.confirm('Deseja realmente limpar todos os blocos deste curso?')) {
                  onChange([])
                }
              }}
              className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 h-8"
            >
              Limpar Todos
            </Button>
          )}
        </div>

        {blocks.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-border/80 p-8 text-center space-y-2 bg-muted/20">
            <div className="mx-auto w-10 h-10 rounded-full bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center text-violet-600">
              <FileText className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-foreground">Nenhum bloco cadastrado ainda</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Utilize os botões acima para adicionar títulos, parágrafos, listas estruturadas,
              mídias ou botões de conversão ao conteúdo do curso.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {blocks.map((block, idx) => {
              return (
                <div
                  key={block.id || idx}
                  className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-xs hover:border-violet-400/50 transition-all"
                >
                  {/* Cabeçalho do Bloco com Controles de Posição */}
                  <div className="flex items-center justify-between gap-2 border-b border-border/50 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <Badge className="text-[10px] font-bold uppercase tracking-wider bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 hover:bg-violet-100">
                        {block.type}
                      </Badge>
                      {block.level && (
                        <span className="text-[10px] font-bold text-muted-foreground">
                          H{block.level}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={disabled || idx === 0}
                        onClick={() => handleMoveBlock(idx, 'up')}
                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                        title="Mover para cima"
                      >
                        <ChevronUp className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={disabled || idx === blocks.length - 1}
                        onClick={() => handleMoveBlock(idx, 'down')}
                        className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
                        title="Mover para baixo"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={disabled}
                        onClick={() => handleRemoveBlock(block.id)}
                        className="h-7 w-7 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Remover bloco"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Campos Específicos por Tipo de Bloco */}
                  {/* Parágrafo */}
                  {block.type === 'paragraph' && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-bold text-muted-foreground">
                        Texto do Parágrafo:
                      </label>
                      <Textarea
                        value={block.content || ''}
                        disabled={disabled}
                        onChange={(e) => handleUpdateBlock(block.id, { content: e.target.value })}
                        rows={3}
                        className="text-xs rounded-xl"
                        placeholder="Escreva o texto explicativo..."
                      />
                    </div>
                  )}

                  {/* Títulos H1, H2, H3 */}
                  {block.type === 'heading' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Título (H{block.level || 2}):
                        </label>
                        <Input
                          value={block.title || ''}
                          disabled={disabled}
                          onChange={(e) => handleUpdateBlock(block.id, { title: e.target.value })}
                          className="text-xs rounded-xl h-9 font-bold"
                          placeholder="Título da seção..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Subtítulo (Opcional):
                        </label>
                        <Input
                          value={block.subtitle || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { subtitle: e.target.value })
                          }
                          className="text-xs rounded-xl h-9"
                          placeholder="Subtítulo ou resumo..."
                        />
                      </div>
                    </div>
                  )}

                  {/* Citação */}
                  {block.type === 'quote' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Texto da Citação:
                        </label>
                        <Textarea
                          value={block.content || ''}
                          disabled={disabled}
                          onChange={(e) => handleUpdateBlock(block.id, { content: e.target.value })}
                          rows={2}
                          className="text-xs rounded-xl"
                          placeholder="Texto que merece destaque..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Autor da Citação:
                        </label>
                        <Input
                          value={block.quoteAuthor || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { quoteAuthor: e.target.value })
                          }
                          className="text-xs rounded-xl h-9"
                          placeholder="Ex: Metodologia MUDAR"
                        />
                      </div>
                    </div>
                  )}

                  {/* Listas e Passos */}
                  {block.type === 'list' && (
                    <div className="space-y-2">
                      <label className="text-[11px] font-bold text-muted-foreground">
                        Itens da Lista ({block.listType === 'ordered' ? 'Numerada' : 'Marcadores'} -
                        um por linha):
                      </label>
                      <Textarea
                        value={(block.listItems || []).join('\n')}
                        disabled={disabled}
                        onChange={(e) =>
                          handleUpdateBlock(block.id, {
                            listItems: e.target.value.split('\n'),
                          })
                        }
                        rows={3}
                        className="text-xs rounded-xl font-sans"
                        placeholder="Item 1&#10;Item 2&#10;Item 3"
                      />
                    </div>
                  )}

                  {/* Divisores */}
                  {(block.type === 'divider' || block.type === 'spacer') && (
                    <div className="p-3 rounded-xl bg-muted/40 text-xs text-muted-foreground flex items-center justify-between">
                      <span>
                        Variante:{' '}
                        <strong className="text-foreground uppercase">
                          {block.dividerVariant || 'simple'}
                        </strong>
                      </span>
                      {block.dividerVariant === 'gradient' ? (
                        <div className="w-32 h-1 rounded-full bg-gradient-to-r from-violet-500 to-pink-500" />
                      ) : (
                        <div className="w-32 h-px bg-border" />
                      )}
                    </div>
                  )}

                  {/* Mídias (Imagem, Vídeo, Áudio) */}
                  {(block.type === 'image' || block.type === 'video' || block.type === 'audio') && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          URL da Mídia ({block.type}):
                        </label>
                        <Input
                          value={block.url || ''}
                          disabled={disabled}
                          onChange={(e) => handleUpdateBlock(block.id, { url: e.target.value })}
                          className="text-xs rounded-xl h-9"
                          placeholder="https://..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Legenda / Descrição:
                        </label>
                        <Input
                          value={block.caption || ''}
                          disabled={disabled}
                          onChange={(e) => handleUpdateBlock(block.id, { caption: e.target.value })}
                          className="text-xs rounded-xl h-9"
                          placeholder="Legenda da mídia..."
                        />
                      </div>
                    </div>
                  )}

                  {/* Embed Sanitizado */}
                  {block.type === 'embed' && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Título do Embed:
                          </label>
                          <Input
                            value={block.title || ''}
                            disabled={disabled}
                            onChange={(e) => handleUpdateBlock(block.id, { title: e.target.value })}
                            className="text-xs rounded-xl h-9"
                            placeholder="Ex: Apresentação Interativa"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-bold text-muted-foreground">
                            Altura Recomendada:
                          </label>
                          <Input
                            value={block.embedHeight || '400px'}
                            disabled={disabled}
                            onChange={(e) =>
                              handleUpdateBlock(block.id, { embedHeight: e.target.value })
                            }
                            className="text-xs rounded-xl h-9"
                            placeholder="Ex: 400px"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground flex items-center justify-between">
                          <span>Código Iframe ou URL Externa (Sanitizado Automaticamente):</span>
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                            Filtro XSS Ativo
                          </span>
                        </label>
                        <Textarea
                          value={block.embedCode || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { embedCode: e.target.value })
                          }
                          rows={2}
                          className="text-xs font-mono rounded-xl"
                          placeholder="<iframe src='...' ...></iframe>"
                        />
                      </div>
                    </div>
                  )}

                  {/* CTA / Botão de Ação */}
                  {block.type === 'cta' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Texto do Botão:
                        </label>
                        <Input
                          value={block.ctaLabel || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { ctaLabel: e.target.value })
                          }
                          className="text-xs rounded-xl h-9 font-bold"
                          placeholder="Garantir Vaga..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          URL de Destino:
                        </label>
                        <Input
                          value={block.ctaUrl || ''}
                          disabled={disabled}
                          onChange={(e) => handleUpdateBlock(block.id, { ctaUrl: e.target.value })}
                          className="text-xs rounded-xl h-9"
                          placeholder="/checkout/... ou https://"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Descrição / Apoio:
                        </label>
                        <Input
                          value={block.ctaDescription || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { ctaDescription: e.target.value })
                          }
                          className="text-xs rounded-xl h-9"
                          placeholder="Acesso imediato..."
                        />
                      </div>
                    </div>
                  )}

                  {/* Callout / Aviso */}
                  {block.type === 'callout' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Título do Aviso:
                        </label>
                        <Input
                          value={block.calloutTitle || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { calloutTitle: e.target.value })
                          }
                          className="text-xs rounded-xl h-9 font-bold"
                          placeholder="Importante..."
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          Mensagem do Alerta:
                        </label>
                        <Input
                          value={block.calloutText || ''}
                          disabled={disabled}
                          onChange={(e) =>
                            handleUpdateBlock(block.id, { calloutText: e.target.value })
                          }
                          className="text-xs rounded-xl h-9"
                          placeholder="Orientações e avisos importantes..."
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
