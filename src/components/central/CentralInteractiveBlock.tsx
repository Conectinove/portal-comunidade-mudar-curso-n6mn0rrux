import React, { useState } from 'react'
import {
  HelpCircle,
  BarChart3,
  Tv,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  Lock,
  Sparkles,
  Layers,
  Table as TableIcon,
  ShoppingBag,
  HeartHandshake,
  Share2,
  DollarSign,
  Braces,
  Radio,
  FileText,
  Image as ImageIcon,
  Code2,
} from 'lucide-react'
import { CentralBlock, CentralParagraphStyles } from '@/services/centralNewsletterService'
import { convertCommonLinkToNativeEmbed } from '@/lib/embedTransforms'
import { PostHeaderBlock, type PostHeaderBlockData } from '@/components/central/PostHeaderBlock'
import {
  NewsletterFooterBlock,
  type NewsletterFooterData,
} from '@/components/central/NewsletterFooterBlock'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { CentralMonetizationBlockRenderer } from '@/components/central/CentralMonetizationBlockRenderer'
import type { ProductCheckoutItem } from '@/components/central/CentralProductCheckoutModal'

interface CentralInteractiveBlockProps {
  block: CentralBlock
  isEditing: boolean
  onUpdateBlock: (patch: Partial<CentralBlock>) => void
  onSelectBlock?: () => void
  isSelected?: boolean
  inheritedStyles?: CentralParagraphStyles
  postId?: string
  onCheckoutProduct?: (item: ProductCheckoutItem) => void
}

export function CentralInteractiveBlock({
  block,
  isEditing,
  onUpdateBlock,
  onSelectBlock,
  isSelected,
  inheritedStyles,
  postId,
  onCheckoutProduct,
}: CentralInteractiveBlockProps) {
  // Aplicar estilos mesclados
  const mergedStyles: CentralParagraphStyles = {
    fontFamily: block.styles?.fontFamily || inheritedStyles?.fontFamily || 'Raleway',
    fontWeight: block.styles?.fontWeight || inheritedStyles?.fontWeight || 'Regular',
    fontSizePx: block.styles?.fontSizePx || inheritedStyles?.fontSizePx || 18,
    lineHeightEm: block.styles?.lineHeightEm || inheritedStyles?.lineHeightEm || 1.5,
    color: block.styles?.color || inheritedStyles?.color || '#532299',
    gapPx: block.styles?.gapPx || inheritedStyles?.gapPx || 6,
  }

  // Bloco Especial: CABEÇALHO DO POST
  if (block.type === 'header_block') {
    const headerData: PostHeaderBlockData = block.meta?.headerData || {
      title: block.content || 'SUCESSO EXIGE UM PLANO APLICADO',
      subtitle:
        block.meta?.subtitle ||
        'Boletim oficial com orientações práticas para sua carreira e estudos.',
      badgeText: block.meta?.badgeText || 'Boletim Oficial MudarCurso',
      showBadge: true,
      showLogo: true,
    }

    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'transition-all my-2 rounded-2xl relative',
          isSelected ? 'ring-2 ring-violet-500 ring-offset-2' : '',
        )}
      >
        <PostHeaderBlock
          data={headerData}
          isEditing={isEditing}
          onChange={(next) => {
            onUpdateBlock({
              content: next.title || '',
              meta: {
                ...block.meta,
                headerData: next,
                subtitle: next.subtitle,
                badgeText: next.badgeText,
              },
            })
          }}
        />
      </div>
    )
  }

  // Bloco Especial: RODAPÉ DE NEWSLETTER (Captura 1 beehiiv)
  if (block.type === 'footer_newsletter') {
    const footerData: NewsletterFooterData = block.meta?.footerData || {
      headline: block.content || 'SUCESSO EXIGE UM PLANO APLICADO',
      navLinks: block.meta?.navLinks || [
        { label: 'ANUNCIE', url: 'https://mudarcurso.com.br/anuncie' },
        { label: 'APRENDA', url: 'https://mudarcurso.com.br/catalogo' },
        { label: 'INVESTA', url: 'https://mudarcurso.com.br/carreiras' },
        { label: 'COMPRE', url: 'https://mudarcurso.com.br/checkout' },
      ],
      copyrightText: block.meta?.copyrightText || '© 2026 MudarCurso.com.br',
      addressLine1: block.meta?.addressLine1 || 'Rua Guaporé, 5333',
      addressLine2: block.meta?.addressLine2 || 'Rolim de Moura, RO 76940-000, Brazil',
      badgeText: 'Enviado via MudarCurso',
      backgroundColor: '#9B2CFA',
    }

    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'transition-all my-2 rounded-2xl relative',
          isSelected ? 'ring-2 ring-violet-500 ring-offset-2' : '',
        )}
      >
        <NewsletterFooterBlock
          data={footerData}
          isEditing={isEditing}
          onChange={(next) => {
            onUpdateBlock({
              content: next.headline || '',
              meta: {
                ...block.meta,
                footerData: next,
              },
            })
          }}
        />
      </div>
    )
  }

  // Bloco 1: ENQUETE (Poll) — Pedido explícito do usuário (com estilo fiel à Prévia do Aluno)
  if (block.type === 'poll') {
    const question =
      block.meta?.question || block.content || 'Qual tema você quer ver na próxima edição?'
    const options: { id: string; text: string; votes?: number }[] = block.meta?.options || [
      { id: 'opt-1', text: 'Inteligência Artificial e Produtividade', votes: 42 },
      { id: 'opt-2', text: 'Carreiras Tech e Salários no Brasil', votes: 68 },
      { id: 'opt-3', text: 'Redação Nota 1000 e Concursos', votes: 29 },
    ]
    const totalVotes = options.reduce((acc, cur) => acc + (cur.votes || 0), 0) || 1

    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border p-4 sm:p-5 transition-all my-3 bg-white/70 dark:bg-card/70 backdrop-blur-sm',
          isSelected
            ? 'border-violet-500 shadow-md ring-2 ring-violet-400/30'
            : 'border-violet-200 dark:border-violet-800/60',
        )}
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-violet-600/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <HelpCircle className="h-4 w-4" />
            </div>
            <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Enquete Interativa
            </span>
          </div>
          <Badge variant="outline" className="text-[10px] font-bold border-violet-200">
            {options.length} opções
          </Badge>
        </div>

        {/* Pergunta */}
        {isEditing ? (
          <Input
            value={question}
            onChange={(e) => {
              onUpdateBlock({
                content: e.target.value,
                meta: { ...block.meta, question: e.target.value, options },
              })
            }}
            placeholder="Digite a pergunta da enquete..."
            className="font-bold text-sm mb-3 bg-white dark:bg-card"
          />
        ) : (
          <h4
            className="font-bold text-sm sm:text-base mb-3 text-foreground"
            style={{ color: mergedStyles.color }}
          >
            {question}
          </h4>
        )}

        {/* Opções de Resposta */}
        <div className="space-y-2">
          {options.map((opt, idx) => {
            const pct = Math.round(((opt.votes || 0) / totalVotes) * 100)
            return (
              <div key={opt.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold gap-2">
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-1">
                      <span className="font-mono text-muted-foreground text-[10px] w-4">
                        {idx + 1}.
                      </span>
                      <Input
                        value={opt.text}
                        onChange={(e) => {
                          const newOpts = [...options]
                          newOpts[idx] = { ...opt, text: e.target.value }
                          onUpdateBlock({
                            meta: { ...block.meta, question, options: newOpts },
                          })
                        }}
                        className="h-8 text-xs bg-white dark:bg-card"
                      />
                      {options.length > 2 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            const newOpts = options.filter((_, i) => i !== idx)
                            onUpdateBlock({
                              meta: { ...block.meta, question, options: newOpts },
                            })
                          }}
                          className="h-7 w-7 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="w-full text-left p-2.5 rounded-xl border border-violet-200/80 dark:border-violet-800 hover:bg-violet-50 dark:hover:bg-violet-950/30 transition flex items-center justify-between group"
                    >
                      <span className="font-medium text-xs">{opt.text}</span>
                      <span className="text-[11px] font-mono text-muted-foreground group-hover:text-violet-600">
                        {pct}%
                      </span>
                    </button>
                  )}
                </div>

                {!isEditing && (
                  <div className="h-1.5 w-full rounded-full bg-violet-100 dark:bg-violet-950 overflow-hidden">
                    <div
                      className="h-full bg-violet-600 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Adicionar opção se editando */}
        {isEditing && (
          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const newOpts = [
                  ...options,
                  { id: `opt-${Date.now()}`, text: `Nova opção ${options.length + 1}`, votes: 0 },
                ]
                onUpdateBlock({
                  meta: { ...block.meta, question, options: newOpts },
                })
              }}
              className="text-xs font-bold gap-1 rounded-xl"
            >
              <Plus className="h-3 w-3" />
              Adicionar opção
            </Button>
          </div>
        )}
      </div>
    )
  }

  // Bloco 2: PESQUISA (Survey) — Pedido explícito do usuário
  if (block.type === 'survey') {
    const title = block.meta?.title || block.content || 'Pesquisa de Satisfação dos Leitores'
    const description =
      block.meta?.description ||
      'Queremos saber sua opinião para melhorar o boletim informativo da semana.'
    const fields: {
      id: string
      label: string
      placeholder?: string
      type: 'text' | 'rating' | 'textarea'
    }[] = block.meta?.fields || [
      { id: 'f-1', label: 'Como você avalia a edição de hoje?', type: 'rating' },
      {
        id: 'f-2',
        label: 'O que você mais gostou ou gostaria de ver diferente?',
        type: 'textarea',
      },
    ]

    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border p-4 sm:p-5 transition-all my-3 bg-white/70 dark:bg-card/70 backdrop-blur-sm space-y-3',
          isSelected
            ? 'border-violet-500 shadow-md ring-2 ring-violet-400/30'
            : 'border-violet-200 dark:border-violet-800/60',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-pink-600/10 text-pink-600 dark:text-pink-400 flex items-center justify-center">
              <BarChart3 className="h-4 w-4" />
            </div>
            <span className="text-xs font-black uppercase tracking-wider text-pink-700 dark:text-pink-300">
              Pesquisa / Formulário de Leitor
            </span>
          </div>
          <Badge className="bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300 border-0 text-[10px] font-bold">
            Survey Interativa
          </Badge>
        </div>

        {isEditing ? (
          <div className="space-y-2">
            <Input
              value={title}
              onChange={(e) => {
                onUpdateBlock({
                  content: e.target.value,
                  meta: { ...block.meta, title: e.target.value, description, fields },
                })
              }}
              placeholder="Título da pesquisa..."
              className="font-bold text-sm bg-white dark:bg-card"
            />
            <Input
              value={description}
              onChange={(e) => {
                onUpdateBlock({
                  meta: { ...block.meta, title, description: e.target.value, fields },
                })
              }}
              placeholder="Instruções ou descrição..."
              className="text-xs text-muted-foreground bg-white dark:bg-card"
            />
          </div>
        ) : (
          <div className="space-y-1">
            <h4 className="font-bold text-sm sm:text-base text-foreground">{title}</h4>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
        )}

        {/* Campos de pesquisa */}
        <div className="space-y-3 pt-1 border-t border-border/60">
          {fields.map((f, i) => (
            <div key={f.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>{f.label}</span>
                {isEditing && fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const newF = fields.filter((_, idx) => idx !== i)
                      onUpdateBlock({ meta: { ...block.meta, title, description, fields: newF } })
                    }}
                    className="h-6 w-6 text-rose-500"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                )}
              </div>
              {f.type === 'rating' ? (
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="h-8 w-8 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-card hover:bg-violet-600 hover:text-white transition font-bold text-xs"
                    >
                      {n}
                    </button>
                  ))}
                  <span className="text-[10px] text-muted-foreground ml-2 font-medium">
                    1 = Ruim, 5 = Excelente
                  </span>
                </div>
              ) : (
                <Input
                  disabled={isEditing}
                  placeholder="Escreva sua resposta sincera..."
                  className="h-9 text-xs bg-white dark:bg-card"
                />
              )}
            </div>
          ))}
        </div>

        {isEditing && (
          <div className="pt-2 flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const newF = [
                  ...fields,
                  {
                    id: `f-${Date.now()}`,
                    label: `Pergunta ${fields.length + 1}`,
                    type: 'text' as const,
                  },
                ]
                onUpdateBlock({ meta: { ...block.meta, title, description, fields: newF } })
              }}
              className="text-xs font-bold gap-1 rounded-xl"
            >
              <Plus className="h-3 w-3" />
              Adicionar pergunta
            </Button>
          </div>
        )}
      </div>
    )
  }

  // Bloco 3: EMBED (YouTube, Vimeo, Spotify, Instagram, TikTok, X, Canva, SlideShare, CodePen, etc.)
  if (block.type === 'embed') {
    const rawUrl = block.meta?.url || block.content || ''
    const embedResult = convertCommonLinkToNativeEmbed(rawUrl, block.meta?.title)

    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border p-4 transition-all my-3 bg-white/70 dark:bg-card/70 backdrop-blur-sm space-y-3',
          isSelected
            ? 'border-violet-500 shadow-md ring-2 ring-violet-400/30'
            : 'border-violet-200 dark:border-violet-800/60',
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-violet-600/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Tv className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
                {embedResult ? embedResult.providerLabel : 'Incorporar / Embed'}
              </span>
              {embedResult?.cardNativePreview?.badge && (
                <Badge variant="outline" className="text-[9px] py-0 h-4 border-violet-300">
                  {embedResult.cardNativePreview.badge}
                </Badge>
              )}
            </div>
          </div>
          {rawUrl && (
            <a
              href={rawUrl.startsWith('http') ? rawUrl : '#'}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-bold text-violet-600 hover:underline inline-flex items-center gap-1"
            >
              <span>Abrir Fonte</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {isEditing && (
          <div className="space-y-2">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-foreground">
                URL do Conteúdo ou Código &lt;iframe&gt;
              </label>
              <Input
                type="text"
                placeholder="Cole a URL (YouTube, Vimeo, Spotify, Instagram, TikTok, X, Canva, CodePen) ou <iframe...>"
                value={rawUrl}
                onChange={(e) => {
                  const val = e.target.value
                  onUpdateBlock({
                    content: val,
                    meta: { ...block.meta, url: val },
                  })
                }}
                className="text-xs h-9 bg-white dark:bg-card font-mono"
              />
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              💡 <strong>Suporte completo:</strong> YouTube, Vimeo, Spotify, Instagram, TikTok,
              X/Twitter, Canva, SlideShare, CodePen, Google Maps, Tally, Typeform e código
              &lt;iframe&gt; sanitizado contra scripts inseguros.
            </p>
          </div>
        )}

        {/* Preview do Embed */}
        {embedResult ? (
          <div className="space-y-2">
            <div
              className="rounded-xl overflow-hidden border border-border shadow-xs bg-black/5"
              dangerouslySetInnerHTML={{ __html: embedResult.iframeHtml }}
            />
            {embedResult.cardNativePreview?.description && (
              <p className="text-[11px] text-muted-foreground italic px-1">
                {embedResult.cardNativePreview.description}
              </p>
            )}
          </div>
        ) : rawUrl ? (
          <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground bg-muted/20">
            <p className="font-semibold text-foreground">URL ou código inserido:</p>
            <p className="font-mono text-[11px] text-violet-600 truncate mt-1">{rawUrl}</p>
            <p className="text-[10px] text-muted-foreground mt-2">
              (Caso o provedor bloqueie iframes remotos, um preview seguro de link será exibido aos
              leitores)
            </p>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-violet-200 dark:border-violet-900/60 p-6 text-center text-xs text-muted-foreground bg-violet-50/30 dark:bg-violet-950/20">
            Insira uma URL de mídia, rede social ou código iframe acima para incorporar conteúdo
            interativo ao post.
          </div>
        )}
      </div>
    )
  }

  // Bloco 4: MESCLAR TAGS (Merge Tags)
  if (block.type === 'merge_tags') {
    const tag = block.meta?.tag || '{{primeiro_nome}}'
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-violet-300 bg-violet-50/80 dark:bg-violet-950/40 text-violet-800 dark:text-violet-200 text-xs font-mono font-bold my-1',
          isSelected ? 'ring-2 ring-violet-500' : '',
        )}
      >
        <Braces className="h-3.5 w-3.5 text-violet-600" />
        <span>{tag}</span>
        {isEditing && (
          <select
            value={tag}
            onChange={(e) => onUpdateBlock({ meta: { ...block.meta, tag: e.target.value } })}
            className="text-[10px] font-sans font-bold bg-white dark:bg-card rounded-md border border-border px-1 py-0.5 ml-1"
          >
            <option value="{{primeiro_nome}}">Nome do Assinante ({'{{primeiro_nome}}'})</option>
            <option value="{{email}}">E-mail do Assinante ({'{{email}}'})</option>
            <option value="{{data_atual}}">Data de Envio ({'{{data_atual}}'})</option>
            <option value="{{total_indicacoes}}">
              Total de Indicações ({'{{total_indicacoes}}'})
            </option>
          </select>
        )}
      </div>
    )
  }

  // Bloco 6: MESA (Tabela)
  if (block.type === 'table') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border p-4 my-3 bg-white/70 dark:bg-card/70 overflow-x-auto',
          isSelected ? 'border-violet-500 shadow-md ring-2 ring-violet-400/30' : 'border-border',
        )}
      >
        <div className="flex items-center gap-2 mb-2">
          <TableIcon className="h-4 w-4 text-violet-600" />
          <span className="text-xs font-black uppercase tracking-wider text-muted-foreground">
            Tabela de Dados
          </span>
        </div>
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/40 font-bold">
              <th className="p-2 text-left">Módulo</th>
              <th className="p-2 text-left">Tema</th>
              <th className="p-2 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border/60">
              <td className="p-2 font-medium">Semana 1</td>
              <td className="p-2">Comunicação e Redação</td>
              <td className="p-2 text-emerald-600 font-bold">Liberado</td>
            </tr>
            <tr className="border-b border-border/60">
              <td className="p-2 font-medium">Semana 2</td>
              <td className="p-2">Informática & Lógica</td>
              <td className="p-2 text-emerald-600 font-bold">Liberado</td>
            </tr>
            <tr>
              <td className="p-2 font-medium">Semana 3</td>
              <td className="p-2">Marketing & Negócios</td>
              <td className="p-2 text-amber-600 font-bold">Em breve</td>
            </tr>
          </tbody>
        </table>
      </div>
    )
  }

  // Bloco 7: INTERVALO PARA ASSINATURA (Subscribe Break)
  if (block.type === 'subscribe_break') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border border-dashed border-violet-400 bg-violet-50/60 dark:bg-violet-950/30 p-5 my-4 text-center space-y-2',
          isSelected ? 'ring-2 ring-violet-500' : '',
        )}
      >
        <Sparkles className="h-5 w-5 text-violet-600 mx-auto" />
        <h4 className="text-sm font-black text-foreground">Gostando desta edição?</h4>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          Receba doses diárias de conhecimento e estratégias no seu e-mail antes de todo mundo.
        </p>
        <div className="pt-1 flex items-center justify-center gap-2">
          <Input
            placeholder="seu@email.com"
            className="max-w-xs h-9 text-xs bg-white dark:bg-card"
          />
          <Button
            size="sm"
            className="h-9 rounded-xl bg-violet-600 text-white font-black text-xs px-4"
          >
            Inscreva-se
          </Button>
        </div>
      </div>
    )
  }

  // Bloco 8: QUEBRA DE PAYWALL (Paywall Break)
  if (block.type === 'paywall_break') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border-2 border-violet-500 bg-gradient-to-r from-violet-600/10 via-pink-600/10 to-violet-600/10 p-6 my-4 text-center space-y-3 relative overflow-hidden',
          isSelected ? 'ring-2 ring-violet-600' : '',
        )}
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-600 text-white font-black text-[10px] uppercase tracking-wider">
          <Lock className="h-3 w-3" />
          <span>Exige um plano aplicado</span>
        </div>
        <h4 className="text-base font-black text-foreground">Conteúdo exclusivo para assinantes</h4>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          O restante deste artigo está protegido pelo paywall da newsletter.
        </p>
      </div>
    )
  }

  // Bloco 9: REDE DE ANÚNCIOS (Ad Network) - Render Funcional com rastreamento
  if (block.type === 'ad_network') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn('relative', isSelected ? 'ring-2 ring-violet-500 rounded-2xl' : '')}
      >
        <CentralMonetizationBlockRenderer
          block={block}
          isEditing={isEditing}
          postId={postId}
          onUpdateBlock={onUpdateBlock}
        />
      </div>
    )
  }

  // Bloco 10: PRODUTOS (Products) - Render Funcional com Checkout Asaas
  if (block.type === 'products') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn('relative', isSelected ? 'ring-2 ring-violet-500 rounded-2xl' : '')}
      >
        <CentralMonetizationBlockRenderer
          block={block}
          isEditing={isEditing}
          postId={postId}
          onUpdateBlock={onUpdateBlock}
          onCheckoutProduct={onCheckoutProduct}
        />
      </div>
    )
  }

  // Bloco 10.1: TAG DE PREÇO (Money Tags) - Render Funcional com Checkout Asaas
  if (block.type === 'money_tags') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn('relative', isSelected ? 'ring-2 ring-violet-500 rounded-2xl' : '')}
      >
        <CentralMonetizationBlockRenderer
          block={block}
          isEditing={isEditing}
          postId={postId}
          onUpdateBlock={onUpdateBlock}
          onCheckoutProduct={onCheckoutProduct}
        />
      </div>
    )
  }

  // Bloco 11: RECOMENDAÇÕES (Recommendations)
  if (block.type === 'recommendations') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border border-border bg-white/70 dark:bg-card/70 p-4 my-3 space-y-2',
          isSelected ? 'ring-2 ring-violet-500' : '',
        )}
      >
        <div className="flex items-center gap-2 text-xs font-black text-muted-foreground">
          <HeartHandshake className="h-4 w-4 text-pink-600" />
          <span>Recomendações da Semana</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Descubra newsletters parceiras e criadores de conteúdo com curadoria exclusiva.
        </p>
      </div>
    )
  }

  // Bloco 12: PROGRAMA DE ENCAMINHAMENTO (Referral Program)
  if (block.type === 'referral_program') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border border-violet-300 dark:border-violet-700 bg-violet-50/50 dark:bg-violet-950/30 p-4 my-3 flex items-center justify-between gap-4',
          isSelected ? 'ring-2 ring-violet-500' : '',
        )}
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h5 className="font-black text-xs text-foreground">Indique amigos e ganhe prêmios</h5>
              <Badge className="bg-violet-600 text-white text-[9px] font-bold">PLANO</Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Compartilhe seu link exclusivo de indicação.
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Bloco 13: IMAGEM
  if (block.type === 'image') {
    const src =
      block.meta?.url || block.content || 'https://img.usecurling.com/p/800/400?q=newsletter'
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl overflow-hidden border my-3 space-y-2 bg-white/40 dark:bg-black/20 p-2',
          isSelected ? 'ring-2 ring-violet-500 border-violet-500' : 'border-border',
        )}
      >
        <img
          src={src}
          alt="Post illustration"
          className="w-full rounded-xl object-cover max-h-80"
        />
        {isEditing && (
          <Input
            value={src}
            onChange={(e) =>
              onUpdateBlock({
                content: e.target.value,
                meta: { ...block.meta, url: e.target.value },
              })
            }
            placeholder="URL da imagem (https://...)"
            className="text-xs h-8 bg-white dark:bg-card"
          />
        )}
      </div>
    )
  }

  // Bloco 14: ARQUIVO
  if (block.type === 'file') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border p-4 my-3 bg-white/70 dark:bg-card/70 flex items-center justify-between gap-3',
          isSelected ? 'ring-2 ring-violet-500 border-violet-500' : 'border-border',
        )}
      >
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950 flex items-center justify-center text-violet-600">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h5 className="font-bold text-xs text-foreground">
              {block.content || 'Material_Apoio_Newsletter.pdf'}
            </h5>
            <span className="text-[10px] text-muted-foreground font-mono">1.4 MB • PDF</span>
          </div>
        </div>
        <Button size="sm" variant="outline" className="h-8 rounded-xl text-xs font-bold">
          Download
        </Button>
      </div>
    )
  }

  // Bloco 16: TÍTULO (H1)
  if (block.type === 'heading') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'my-3 p-2 rounded-xl transition-all',
          isSelected ? 'bg-violet-500/10 ring-1 ring-violet-500/40' : 'hover:bg-black/5',
        )}
      >
        {isEditing ? (
          <Input
            value={block.content || ''}
            onChange={(e) => onUpdateBlock({ content: e.target.value })}
            placeholder="Título da seção..."
            className="text-2xl font-black bg-transparent border-0 p-0 focus:outline-none focus:ring-0 text-foreground"
          />
        ) : (
          <h2 className="text-2xl font-black text-foreground tracking-tight">
            {block.content || 'Título da seção'}
          </h2>
        )}
      </div>
    )
  }

  // Bloco 17: SUBTÍTULO (H2)
  if (block.type === 'subtitle') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'my-2 p-2 rounded-xl transition-all',
          isSelected ? 'bg-violet-500/10 ring-1 ring-violet-500/40' : 'hover:bg-black/5',
        )}
      >
        {isEditing ? (
          <Input
            value={block.content || ''}
            onChange={(e) => onUpdateBlock({ content: e.target.value })}
            placeholder="Subtítulo da seção..."
            className="text-lg font-bold text-pink-600 dark:text-pink-400 bg-transparent border-0 p-0 focus:outline-none focus:ring-0"
          />
        ) : (
          <h3 className="text-lg font-bold text-pink-600 dark:text-pink-400">
            {block.content || 'Subtítulo da seção'}
          </h3>
        )}
      </div>
    )
  }

  // Bloco 18: DIVISOR (Divider)
  if (block.type === 'divider') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'py-3 my-2 cursor-pointer',
          isSelected ? 'ring-2 ring-violet-500 rounded-lg p-1' : '',
        )}
      >
        <div className="h-px w-full bg-border/80 border-t border-dashed border-violet-300 dark:border-violet-800" />
      </div>
    )
  }

  // Bloco 19: CALLOUT / AVISO
  if (block.type === 'callout') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'p-4 rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 my-3 flex items-start gap-3',
          isSelected ? 'ring-2 ring-amber-500' : '',
        )}
      >
        <div className="h-7 w-7 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <textarea
              rows={2}
              value={block.content || ''}
              onChange={(e) => onUpdateBlock({ content: e.target.value })}
              placeholder="Digite o texto de destaque ou callout..."
              className="w-full bg-transparent border-0 p-0 text-xs font-semibold text-amber-900 dark:text-amber-200 focus:outline-none resize-none"
            />
          ) : (
            <p className="text-xs font-semibold text-amber-900 dark:text-amber-200 leading-relaxed">
              {block.content || 'Destaque importante para orientar o leitor.'}
            </p>
          )}
        </div>
      </div>
    )
  }

  // Bloco 20: BOTÃO / CTA
  if (block.type === 'cta_button') {
    const btnLabel = block.content || 'Acessar Conteúdo Agora'
    const btnUrl = block.meta?.url || 'https://mudarcurso.com.br'

    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'my-4 p-2 text-center rounded-2xl',
          isSelected ? 'ring-2 ring-violet-500 bg-violet-500/5' : '',
        )}
      >
        {isEditing ? (
          <div className="space-y-2 max-w-sm mx-auto p-3 rounded-xl border border-border bg-white dark:bg-card">
            <Input
              value={btnLabel}
              onChange={(e) => onUpdateBlock({ content: e.target.value })}
              placeholder="Texto do botão..."
              className="text-xs font-bold"
            />
            <Input
              value={btnUrl}
              onChange={(e) => onUpdateBlock({ meta: { ...block.meta, url: e.target.value } })}
              placeholder="URL de destino (https://...)"
              className="text-xs"
            />
          </div>
        ) : (
          <a
            href={btnUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-black text-xs sm:text-sm shadow-md transition"
          >
            <span>{btnLabel}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    )
  }

  // Bloco 15: CÓDIGO
  if (block.type === 'code') {
    return (
      <div
        onClick={onSelectBlock}
        className={cn(
          'rounded-2xl border my-3 bg-[#0d1117] text-[#c9d1d9] p-4 font-mono text-xs overflow-x-auto',
          isSelected ? 'ring-2 ring-violet-500 border-violet-500' : 'border-black/20',
        )}
      >
        <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-2 pb-1 border-b border-white/10">
          <span className="flex items-center gap-1">
            <Code2 className="h-3 w-3" />
            <span>Código</span>
          </span>
          <span>TypeScript / JS</span>
        </div>
        <pre className="whitespace-pre-wrap">
          {block.content ||
            '// Exemplo de script integrado\nexport function run() {\n  return "beehiiv active";\n}'}
        </pre>
      </div>
    )
  }

  // Bloco padrão: PARÁGRAFO ou CITAÇÃO
  const isQuote = block.type === 'quote'
  return (
    <div
      onClick={onSelectBlock}
      style={{
        fontFamily: mergedStyles.fontFamily,
        fontWeight:
          mergedStyles.fontWeight === 'Bold'
            ? 700
            : mergedStyles.fontWeight === 'SemiBold'
              ? 600
              : 400,
        fontSize: `${mergedStyles.fontSizePx}px`,
        lineHeight: mergedStyles.lineHeightEm,
        color: mergedStyles.color,
        marginBottom: `${mergedStyles.gapPx}px`,
        textAlign: mergedStyles.textAlign || 'left',
      }}
      className={cn(
        'transition-all cursor-text rounded-xl p-2 relative group',
        isQuote ? 'border-l-4 border-violet-500 pl-4 italic bg-white/30 dark:bg-black/10' : '',
        block.enabled === false ? 'opacity-40 grayscale line-through' : '',
        isSelected
          ? 'bg-violet-500/10 ring-1 ring-violet-500/40'
          : 'hover:bg-black/5 dark:hover:bg-white/5',
      )}
    >
      {isEditing ? (
        <textarea
          rows={Math.max(2, Math.ceil((block.content?.length || 10) / 60))}
          value={block.content || ''}
          onChange={(e) => onUpdateBlock({ content: e.target.value })}
          className="w-full bg-transparent border-0 p-0 focus:outline-none focus:ring-0 resize-none text-inherit font-inherit"
          placeholder="Digite o texto do parágrafo aqui..."
        />
      ) : (
        <p className="whitespace-pre-wrap">
          {block.content || 'Clique para escrever seu parágrafo...'}
        </p>
      )}

      {block.comment && (
        <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-semibold">
          <span>💬 {block.comment}</span>
        </div>
      )}
    </div>
  )
}
