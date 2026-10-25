import React from 'react'
import {
  Image as ImageIcon,
  FileText,
  Code2,
  Table,
  Braces,
  DollarSign,
  Clock,
  ShieldAlert,
  Radio,
  ShoppingBag,
  HeartHandshake,
  Share2,
  Tv,
  HelpCircle,
  BarChart3,
  Sparkles,
} from 'lucide-react'
import { CentralBlockType } from '@/services/centralNewsletterService'

export interface SlashMenuItem {
  type: CentralBlockType
  label: string
  icon: React.ComponentType<{ className?: string }>
  description?: string
  badge?: string
  category: 'padrao' | 'dados' | 'conversoes' | 'incorporacoes' | 'interativos'
}

export const SLASH_MENU_ITEMS: SlashMenuItem[] = [
  // Primeiras entradas
  {
    type: 'image',
    label: 'Imagem',
    icon: ImageIcon,
    description: 'Carregue ou insira uma imagem por URL',
    category: 'padrao',
  },
  {
    type: 'file',
    label: 'Arquivo',
    icon: FileText,
    description: 'Anexe um documento ou material para download',
    category: 'padrao',
  },
  {
    type: 'code',
    label: 'Bloco de código',
    icon: Code2,
    description: 'Adicione trecho de código com formatação',
    category: 'padrao',
  },

  // Seção "Dados"
  {
    type: 'table',
    label: 'Mesa',
    icon: Table,
    description: 'Insira uma tabela estruturada de linhas e colunas',
    category: 'dados',
  },
  {
    type: 'merge_tags',
    label: 'Mesclar tags',
    icon: Braces,
    description: 'Tags dinâmicas de personalização ({{nome}}, {{email}})',
    category: 'dados',
  },
  {
    type: 'money_tags',
    label: 'Etiquetas de dinheiro',
    icon: DollarSign,
    description: 'Valores monetários, preços de planos e descontos',
    category: 'dados',
  },

  // Seção "Conversões"
  {
    type: 'subscribe_break',
    label: 'Intervalo para assin...',
    icon: Clock,
    description: 'Chamada para inscrição no meio do texto da newsletter',
    category: 'conversoes',
  },
  {
    type: 'paywall_break',
    label: 'Quebra de payw...',
    icon: ShieldAlert,
    description: 'Bloqueio de conteúdo exclusivo para assinantes pagos',
    badge: 'PLANO',
    category: 'conversoes',
  },
  {
    type: 'ad_network',
    label: 'Rede de anúncios',
    icon: Radio,
    description: 'Bloco de monetização patrocinado beehiiv Ads',
    category: 'conversoes',
  },
  {
    type: 'products',
    label: 'Produtos',
    icon: ShoppingBag,
    description: 'Vitrine de cursos, livros e infoprodutos',
    category: 'conversoes',
  },
  {
    type: 'recommendations',
    label: 'Recomendações',
    icon: HeartHandshake,
    description: 'Divulgue newsletters e parceiros recomendados',
    category: 'conversoes',
  },
  {
    type: 'referral_program',
    label: 'Programa de enc...',
    icon: Share2,
    description: 'Programa de indicação e recompensas para leitores',
    badge: 'PLANO',
    category: 'conversoes',
  },

  // Seção "Incorporações"
  {
    type: 'embed',
    label: 'Incorporação (Embed)',
    icon: Tv,
    description: 'YouTube, Vimeo, Instagram, X/Twitter, Spotify ou link',
    category: 'incorporacoes',
  },

  // Estruturais & Novos Blocos pedidos
  {
    type: 'header_block',
    label: 'Cabeçalho Institucional',
    icon: Sparkles,
    description: 'Faixa com logo MudarCurso, cor mestre e título',
    badge: 'NOVO',
    category: 'padrao',
  },
  {
    type: 'footer_newsletter',
    label: 'Rodapé de Newsletter',
    icon: Sparkles,
    description: 'Faixa de links, compartilhamento e rodapé violeta beehiiv',
    badge: 'NOVO',
    category: 'padrao',
  },

  // E pedido explícito do usuário: Pesquisa e Enquete
  {
    type: 'survey',
    label: 'Pesquisa',
    icon: BarChart3,
    description: 'Formulário interativo com pergunta e opções de resposta',
    category: 'interativos',
  },
  {
    type: 'poll',
    label: 'Enquete',
    icon: HelpCircle,
    description: 'Votação rápida de múltipla escolha para leitores',
    badge: 'ALUNO',
    category: 'interativos',
  },
]

interface CentralSlashMenuProps {
  onSelect: (type: CentralBlockType) => void
  onClose: () => void
  searchFilter?: string
}

export function CentralSlashMenu({ onSelect, onClose, searchFilter = '' }: CentralSlashMenuProps) {
  const filter = searchFilter.toLowerCase().trim()

  const items = SLASH_MENU_ITEMS.filter(
    (item) =>
      !filter ||
      item.label.toLowerCase().includes(filter) ||
      (item.description && item.description.toLowerCase().includes(filter)),
  )

  const padrao = items.filter((i) => i.category === 'padrao')
  const dados = items.filter((i) => i.category === 'dados')
  const conversoes = items.filter((i) => i.category === 'conversoes')
  const incorporacoes = items.filter((i) => i.category === 'incorporacoes')
  const interativos = items.filter((i) => i.category === 'interativos')

  return (
    <div
      className="w-80 max-h-96 overflow-y-auto rounded-2xl border border-border/90 bg-white dark:bg-card shadow-2xl p-2 z-50 text-foreground animate-in fade-in zoom-in-95 duration-150"
      role="menu"
    >
      {/* Primeiras entradas */}
      {padrao.length > 0 && (
        <div className="grid grid-cols-2 gap-1 mb-2">
          {padrao.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => {
                  onSelect(item.type)
                  onClose()
                }}
                className="flex items-center gap-2 p-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold transition group"
              >
                <div className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-violet-600 group-hover:bg-violet-100 transition">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </div>
      )}

      {/* Seção "Dados" */}
      {dados.length > 0 && (
        <div className="mb-2">
          <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Dados
          </div>
          <div className="grid grid-cols-2 gap-1">
            {dados.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    onSelect(item.type)
                    onClose()
                  }}
                  className="flex items-center gap-2 p-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold transition group"
                >
                  <div className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-violet-600 group-hover:bg-violet-100 transition">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Seção "Conversões" */}
      {conversoes.length > 0 && (
        <div className="mb-2">
          <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Conversões
          </div>
          <div className="grid grid-cols-2 gap-1">
            {conversoes.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    onSelect(item.type)
                    onClose()
                  }}
                  className="flex items-center justify-between gap-1 p-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold transition group"
                >
                  <div className="flex items-center gap-2 truncate">
                    <div className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-violet-600 group-hover:bg-violet-100 transition shrink-0">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="h-3.5 w-3.5 rounded-full bg-violet-600/20 text-violet-700 dark:text-violet-300 text-[8px] font-black flex items-center justify-center shrink-0">
                      ⚙
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Seção "Incorporações" */}
      {incorporacoes.length > 0 && (
        <div className="mb-2">
          <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            Incorporações
          </div>
          <div className="space-y-0.5">
            {incorporacoes.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    onSelect(item.type)
                    onClose()
                  }}
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold transition group"
                >
                  <div className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-violet-600 group-hover:bg-violet-100 transition shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="truncate">
                    <span className="block truncate">{item.label}</span>
                    <span className="block text-[10px] text-muted-foreground font-normal truncate">
                      {item.description}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Seção "Interativos" (Pesquisa e Enquete pedidos explicitamente) */}
      {interativos.length > 0 && (
        <div>
          <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-violet-600" />
            <span>Interativos & Engajamento</span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {interativos.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    onSelect(item.type)
                    onClose()
                  }}
                  className="flex items-center gap-2 p-2 rounded-xl text-left hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold transition group"
                >
                  <div className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-muted-foreground group-hover:text-violet-600 group-hover:bg-violet-100 transition shrink-0">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="truncate">{item.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
