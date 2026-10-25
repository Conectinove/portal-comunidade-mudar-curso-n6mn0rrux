import React from 'react'
import {
  Type,
  Heading1,
  Heading2,
  Quote,
  Image as ImageIcon,
  Video,
  List,
  Minus,
  AlertCircle,
  ExternalLink,
  HelpCircle,
  BarChart3,
  Sparkles,
  LayoutTemplate,
  Footprints,
  Table as TableIcon,
  Code2,
  DollarSign,
  Radio,
  ShoppingBag,
  Share2,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import { CentralBlockType } from '@/services/centralNewsletterService'

export interface BlockOption {
  type: CentralBlockType
  label: string
  icon: React.ComponentType<{ className?: string }>
  description: string
  badge?: string
}

export const AVAILABLE_BLOCK_OPTIONS: {
  category: string
  items: BlockOption[]
}[] = [
  {
    category: 'Estruturais & Institucionais',
    items: [
      {
        type: 'header_block',
        label: 'Cabeçalho Institucional',
        icon: LayoutTemplate,
        description: 'Faixa superior com logo MudarCurso, cor mestre e título',
        badge: 'Novo',
      },
      {
        type: 'footer_newsletter',
        label: 'Rodapé de Newsletter',
        icon: Footprints,
        description: 'Faixa de links, compartilhamento e rodapé institucional',
        badge: 'Novo',
      },
    ],
  },
  {
    category: 'Texto & Conteúdo',
    items: [
      {
        type: 'heading',
        label: 'Título (H1)',
        icon: Heading1,
        description: 'Título grande para seções principais',
      },
      {
        type: 'subtitle',
        label: 'Subtítulo (H2)',
        icon: Heading2,
        description: 'Subtítulo complementar de seção',
      },
      {
        type: 'paragraph',
        label: 'Parágrafo',
        icon: Type,
        description: 'Texto corrido padrão com tipografia editável',
      },
      {
        type: 'quote',
        label: 'Citação em Destaque',
        icon: Quote,
        description: 'Frase ou reflexão com barra lateral colorida',
      },
      {
        type: 'list',
        label: 'Lista de Itens',
        icon: List,
        description: 'Lista ordenada ou bullet points',
      },
      {
        type: 'divider',
        label: 'Divisor de Seção',
        icon: Minus,
        description: 'Linha sutil divisória entre blocos',
      },
      {
        type: 'callout',
        label: 'Callout / Aviso',
        icon: AlertCircle,
        description: 'Caixa de atenção colorida com ícone',
      },
      {
        type: 'cta_button',
        label: 'Botão / CTA',
        icon: ExternalLink,
        description: 'Botão de ação com link configurável',
      },
    ],
  },
  {
    category: 'Interatividade & Engajamento',
    items: [
      {
        type: 'poll',
        label: 'Enquete Interativa',
        icon: HelpCircle,
        description: 'Votação rápida com contagem e porcentagem ao vivo',
        badge: 'Aluno',
      },
      {
        type: 'survey',
        label: 'Pesquisa / Formulário',
        icon: BarChart3,
        description: 'Perguntas com estrelas ou campos de texto',
      },
      {
        type: 'embed',
        label: 'Incorporação (Embed)',
        icon: Video,
        description: 'YouTube, Vimeo, Instagram, Spotify ou página web',
      },
      {
        type: 'image',
        label: 'Imagem',
        icon: ImageIcon,
        description: 'Foto em alta resolução com legenda',
      },
      {
        type: 'code',
        label: 'Bloco de Código',
        icon: Code2,
        description: 'Trechos de script com destaque de sintaxe',
      },
      {
        type: 'table',
        label: 'Tabela de Dados',
        icon: TableIcon,
        description: 'Colunas e linhas estruturadas',
      },
    ],
  },
  {
    category: 'Monetização & Conversão',
    items: [
      {
        type: 'ad_network',
        label: 'Rede de Anúncios',
        icon: Radio,
        description: 'Patrocinador oficial ou anúncio da newsletter',
      },
      {
        type: 'products',
        label: 'Vitrine de Produtos',
        icon: ShoppingBag,
        description: 'Cursos e materiais recomendados',
      },
      {
        type: 'money_tags',
        label: 'Etiquetas de Preço',
        icon: DollarSign,
        description: 'Preços de planos e valores monetários',
      },
      {
        type: 'referral_program',
        label: 'Programa de Indicação',
        icon: Share2,
        description: 'Convite para indicar amigos e ganhar prêmios',
      },
    ],
  },
]

interface BlockInsertMenuProps {
  onInsertBlock: (type: CentralBlockType) => void
  triggerClassName?: string
  buttonText?: string
}

export function BlockInsertMenu({
  onInsertBlock,
  triggerClassName,
  buttonText = '+ Inserir Bloco',
}: BlockInsertMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={
            triggerClassName ||
            'rounded-xl text-xs font-bold gap-1.5 border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 shadow-2xs'
          }
        >
          <Sparkles className="h-3.5 w-3.5 text-violet-600" />
          <span>{buttonText}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-80 max-h-[85vh] overflow-y-auto rounded-2xl p-2 z-50 text-xs shadow-2xl"
      >
        {AVAILABLE_BLOCK_OPTIONS.map((group, groupIdx) => (
          <DropdownMenuGroup key={groupIdx}>
            {groupIdx > 0 && <DropdownMenuSeparator />}
            <DropdownMenuLabel className="text-[10px] font-black uppercase tracking-wider text-muted-foreground px-2 py-1">
              {group.category}
            </DropdownMenuLabel>
            {group.items.map((item) => {
              const Icon = item.icon
              return (
                <DropdownMenuItem
                  key={item.type}
                  onClick={() => onInsertBlock(item.type)}
                  className="flex items-start gap-2.5 p-2 rounded-xl cursor-pointer hover:bg-violet-50 dark:hover:bg-violet-950/40 transition"
                >
                  <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-violet-600 shrink-0 mt-0.5">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-foreground text-xs truncate">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className="px-1.5 py-0.2 rounded-md bg-violet-600 text-white font-black text-[9px] uppercase">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate leading-snug">
                      {item.description}
                    </p>
                  </div>
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuGroup>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default BlockInsertMenu
