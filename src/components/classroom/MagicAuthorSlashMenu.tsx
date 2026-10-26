import React, { useState, useMemo } from 'react'
import {
  List,
  ListOrdered,
  MousePointerClick,
  Image as ImageIcon,
  Code2,
  Table,
  Quote,
  Minus,
  Layers,
  Columns,
  Clock,
  BookOpen,
  Paperclip,
  Tag,
  DollarSign,
  CheckSquare,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  Search,
  Sparkles,
} from 'lucide-react'
import { MagicAuthorBlockType } from '@/types/community'

export interface SlashBlockItem {
  id: string
  label: string
  category: 'basico' | 'cabecalhos'
  icon: React.ComponentType<{ className?: string }>
  blockType: MagicAuthorBlockType
  level?: 1 | 2 | 3 | 4 | 5 | 6
  listType?: 'bullet' | 'ordered'
  description?: string
  defaultPayload?: Record<string, any>
}

export const SLASH_BLOCK_ITEMS: SlashBlockItem[] = [
  // BÁSICO
  {
    id: 'bullet-list',
    label: 'Lista com marcadores',
    category: 'basico',
    icon: List,
    blockType: 'list',
    listType: 'bullet',
    description: 'Lista com tópicos estilizados',
    defaultPayload: {
      type: 'list',
      listType: 'bullet',
      listItems: ['Primeiro tópico essencial', 'Segundo passo da rotina', 'Validação final'],
    },
  },
  {
    id: 'ordered-list',
    label: 'Lista Numerada',
    category: 'basico',
    icon: ListOrdered,
    blockType: 'list',
    listType: 'ordered',
    description: 'Sequência cronológica numerada',
    defaultPayload: {
      type: 'list',
      listType: 'ordered',
      listItems: [
        'Passo 1: Preparação do ambiente',
        'Passo 2: Execução prática',
        'Passo 3: Conferência',
      ],
    },
  },
  {
    id: 'cta-button',
    label: 'Botão CTA',
    category: 'basico',
    icon: MousePointerClick,
    blockType: 'cta',
    description: 'Botão de chamada para ação',
    defaultPayload: {
      type: 'cta',
      ctaLabel: 'Acessar Ferramenta Prática',
      ctaUrl: '#',
      ctaDescription: 'Clique para abrir o simulador ou material complementar',
    },
  },
  {
    id: 'image-block',
    label: 'Imagem',
    category: 'basico',
    icon: ImageIcon,
    blockType: 'image',
    description: 'Imagem por URL, upload ou gerada por IA',
    defaultPayload: {
      type: 'image',
      url: 'https://img.usecurling.com/p/1280/720?q=education%20study&color=purple',
      caption: 'Esquema visual explicativo',
    },
  },
  {
    id: 'code-block',
    label: 'Bloco de código',
    category: 'basico',
    icon: Code2,
    blockType: 'code',
    description: 'Trecho formatado de código/script',
    defaultPayload: {
      type: 'code',
      codeLanguage: 'javascript',
      codeSnippet: `// Exemplo prático de automação\nfunction calcularProgresso(aulas, total) {\n  return Math.round((aulas / total) * 100)\n}`,
    },
  },
  {
    id: 'table-block',
    label: 'Tabela',
    category: 'basico',
    icon: Table,
    blockType: 'table',
    description: 'Grade de linhas e colunas estruturadas',
    defaultPayload: {
      type: 'table',
      tableData: {
        headers: ['Etapa', 'Atividade Principal', 'Tempo Estimado'],
        rows: [
          ['1. Conceito', 'Fundamentos teóricos e demonstração', '15 min'],
          ['2. Laboratório', 'Execução prática orientada', '30 min'],
          ['3. Validação', 'Auditoria pelo checklist', '10 min'],
        ],
      },
    },
  },
  {
    id: 'quote-block',
    label: 'Citação em bloco',
    category: 'basico',
    icon: Quote,
    blockType: 'quote',
    description: 'Destaque editorial com autor',
    defaultPayload: {
      type: 'quote',
      content: 'A consistência diária no método prático supera qualquer atalho.',
      quoteAuthor: 'Coordenação Pedagógica MudarCurso',
    },
  },
  {
    id: 'separator-block',
    label: 'Separador',
    category: 'basico',
    icon: Minus,
    blockType: 'divider',
    description: 'Linha sutil divisória de seção',
    defaultPayload: {
      type: 'divider',
      dividerVariant: 'gradient',
    },
  },
  {
    id: 'section-block',
    label: 'Seção',
    category: 'basico',
    icon: Layers,
    blockType: 'section',
    description: 'Caixa de destaque envolvente',
    defaultPayload: {
      type: 'section',
      title: 'Módulo em Destaque',
      content: 'Este bloco agrupa conteúdos essenciais com moldura especial.',
      sectionVariant: 'card',
    },
  },
  {
    id: 'columns2-block',
    label: 'Colunas (2)',
    category: 'basico',
    icon: Columns,
    blockType: 'columns2',
    description: 'Layout lado a lado em 2 colunas',
    defaultPayload: {
      type: 'columns2',
      title: 'Comparativo Prático',
      columnLeftContent:
        '**Coluna 1: Teoria**\n- Princípios básicos\n- Normas ABNT\n- Conceitos estruturais',
      columnRightContent:
        '**Coluna 2: Aplicação**\n- Prática no software\n- Atalhos de produtividade\n- Entrega de artefato',
    },
  },
  {
    id: 'subscriber-pause',
    label: 'Pausa do Assinante',
    category: 'basico',
    icon: Clock,
    blockType: 'subscriber_pause',
    description: 'Momento de reflexão ou checkpoint para membros',
    defaultPayload: {
      type: 'subscriber_pause',
      title: '⏸️ Pausa do Assinante · Checkpoint',
      content:
        'Pare aqui por 3 minutos: revise o código ou anote a lição principal antes de avançar.',
    },
  },
  {
    id: 'toc-block',
    label: 'Índice (TOC)',
    category: 'basico',
    icon: BookOpen,
    blockType: 'toc',
    description: 'Sumário automático dos cabeçalhos da aula',
    defaultPayload: {
      type: 'toc',
      title: 'Nesta lição você verá:',
    },
  },
  {
    id: 'file-attachment',
    label: 'Anexo de arquivo',
    category: 'basico',
    icon: Paperclip,
    blockType: 'file_attachment',
    description: 'Documento, planilha ou PDF para download',
    defaultPayload: {
      type: 'file_attachment',
      fileName: 'material_complementar_aula.pdf',
      fileSize: '1.4 MB',
      fileType: 'PDF',
      fileUrl: '#',
    },
  },
  {
    id: 'merge-tags',
    label: 'Merge Tags',
    category: 'basico',
    icon: Tag,
    blockType: 'merge_tags',
    description: 'Tags de personalização com dados do aluno',
    defaultPayload: {
      type: 'merge_tags',
      content: 'Olá, {{aluno.nome}}! Bem-vindo à turma {{turma.nome}} de {{curso.nome}}.',
    },
  },
  {
    id: 'price-tag',
    label: 'Etiqueta de preço',
    category: 'basico',
    icon: DollarSign,
    blockType: 'price_tag',
    description: 'Card de plano, valor do curso ou oferta',
    defaultPayload: {
      type: 'price_tag',
      title: 'Acesso Completo à Formação',
      priceValue: 'R$ 497',
      priceOriginal: 'R$ 997',
      pricePeriod: 'pagamento único ou em até 12x',
      priceBadge: '50% OFF',
      priceCtaText: 'Garantir Minha Vaga',
      priceCtaUrl: '/checkout',
    },
  },
  {
    id: 'task-list',
    label: 'Lista de tarefas',
    category: 'basico',
    icon: CheckSquare,
    blockType: 'task_list',
    description: 'Checklist interativo com caixas marcáveis',
    defaultPayload: {
      type: 'task_list',
      title: 'Checklist de Execução',
      taskItems: [
        { id: 't1', text: 'Abrir o software e configurar layout de trabalho', completed: true },
        { id: 't2', text: 'Executar o exercício guiado do passo a passo', completed: false },
        { id: 't3', text: 'Exportar o arquivo final e anexar ao portfólio', completed: false },
      ],
    },
  },

  // CABEÇALHOS
  {
    id: 'heading-1',
    label: 'H1 Cabeçalho 1',
    category: 'cabecalhos',
    icon: Heading1,
    blockType: 'heading',
    level: 1,
    description: 'Título principal da aula ou módulo',
    defaultPayload: {
      type: 'heading',
      level: 1,
      title: 'Título Principal H1',
      subtitle: 'Subtítulo descritivo com objetivos pedagógicos',
    },
  },
  {
    id: 'heading-2',
    label: 'H2 Cabeçalho 2',
    category: 'cabecalhos',
    icon: Heading2,
    blockType: 'heading',
    level: 2,
    description: 'Seção principal do conteúdo',
    defaultPayload: {
      type: 'heading',
      level: 2,
      title: 'Seção Importante H2',
      subtitle: 'Objetivo prático desta etapa',
    },
  },
  {
    id: 'heading-3',
    label: 'H3 Cabeçalho 3',
    category: 'cabecalhos',
    icon: Heading3,
    blockType: 'heading',
    level: 3,
    description: 'Subseção ou etapa técnica',
    defaultPayload: {
      type: 'heading',
      level: 3,
      title: 'Subseção Técnica H3',
    },
  },
  {
    id: 'heading-4',
    label: 'H4 Título 4',
    category: 'cabecalhos',
    icon: Heading4,
    blockType: 'heading',
    level: 4,
    description: 'Título de nível 4 para tópicos detalhados',
    defaultPayload: {
      type: 'heading',
      level: 4,
      title: 'Tópico Específico H4',
    },
  },
  {
    id: 'heading-5',
    label: 'H5 Título 5',
    category: 'cabecalhos',
    icon: Heading5,
    blockType: 'heading',
    level: 5,
    description: 'Título discreto de nível 5',
    defaultPayload: {
      type: 'heading',
      level: 5,
      title: 'Nota Técnica H5',
    },
  },
  {
    id: 'heading-6',
    label: 'H6 Título 6',
    category: 'cabecalhos',
    icon: Heading6,
    blockType: 'heading',
    level: 6,
    description: 'Microcabeçalho de nível 6',
    defaultPayload: {
      type: 'heading',
      level: 6,
      title: 'Microtítulo H6',
    },
  },
]

interface MagicAuthorSlashMenuProps {
  onSelect: (item: SlashBlockItem) => void
  onClose: () => void
  searchFilter?: string
}

export function MagicAuthorSlashMenu({
  onSelect,
  onClose,
  searchFilter = '',
}: MagicAuthorSlashMenuProps) {
  const [internalSearch, setInternalSearch] = useState(searchFilter)

  const activeSearch = (internalSearch || searchFilter).toLowerCase().trim()

  const filteredItems = useMemo(() => {
    if (!activeSearch) return SLASH_BLOCK_ITEMS
    return SLASH_BLOCK_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(activeSearch) ||
        (item.description && item.description.toLowerCase().includes(activeSearch)),
    )
  }, [activeSearch])

  const basicos = filteredItems.filter((i) => i.category === 'basico')
  const cabecalhos = filteredItems.filter((i) => i.category === 'cabecalhos')

  return (
    <div
      className="w-80 sm:w-[360px] max-h-[460px] overflow-y-auto rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-white dark:bg-slate-900 shadow-2xl p-2.5 z-50 text-foreground animate-in fade-in zoom-in-95 duration-150 flex flex-col space-y-2 select-none"
      role="menu"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Campo de Busca Superior "Pesquisar bloco..." idêntico à captura CtLabs */}
      <div className="relative shrink-0">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <input
          type="text"
          autoFocus
          value={internalSearch}
          onChange={(e) => setInternalSearch(e.target.value)}
          placeholder="Pesquisar bloco..."
          className="w-full h-8 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:border-violet-500 text-slate-800 dark:text-slate-100 placeholder:text-muted-foreground"
        />
      </div>

      {filteredItems.length === 0 ? (
        <div className="py-6 text-center text-xs text-muted-foreground">
          Nenhum bloco encontrado para &quot;{activeSearch}&quot;
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto pr-1">
          {/* SEÇÃO BÁSICO (Grade de 3 colunas compacta no estilo CtLabs) */}
          {basicos.length > 0 && (
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground px-1.5 block">
                BÁSICO
              </span>
              <div className="grid grid-cols-3 gap-1">
                {basicos.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelect(item)
                        onClose()
                      }}
                      title={item.description || item.label}
                      className="group flex flex-col items-center justify-center p-2 rounded-xl text-center hover:bg-violet-50 dark:hover:bg-violet-950/40 border border-transparent hover:border-violet-200 dark:hover:border-violet-800 transition-all text-slate-700 dark:text-slate-200"
                    >
                      <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-violet-600 group-hover:text-white flex items-center justify-center transition-colors mb-1 shadow-2xs">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[10px] font-semibold leading-tight line-clamp-2">
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* SEÇÃO CABEÇALHOS (H1..H6 em 2 ou 3 colunas) */}
          {cabecalhos.length > 0 && (
            <div className="space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground px-1.5 block">
                CABEÇALHOS
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {cabecalhos.map((item) => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelect(item)
                        onClose()
                      }}
                      title={item.description || item.label}
                      className="group flex items-center gap-2 p-1.5 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 border border-transparent hover:border-violet-200 dark:hover:border-violet-800 transition-all text-slate-700 dark:text-slate-200"
                    >
                      <div className="h-6 w-6 shrink-0 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-violet-600 group-hover:text-white flex items-center justify-center transition-colors shadow-2xs">
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-[11px] font-semibold leading-tight truncate">
                        {item.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dica de atalho no rodapé */}
      <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-muted-foreground px-1">
        <span className="flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-violet-500" />
          <span>Digite / para abrir a qualquer momento</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-500 hover:text-slate-900 dark:hover:text-white font-bold"
        >
          Esc
        </button>
      </div>
    </div>
  )
}
