// src/components/landing/LandingSeoAiTab.tsx
import React, { useState } from 'react'
import {
  Sparkles,
  Search,
  Tag,
  FileText,
  ImageIcon,
  Check,
  Plus,
  Trash2,
  Copy,
  RefreshCw,
  Globe,
  Share2,
  ShieldAlert,
  Code2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import type { LandingSeoConfig } from '@/types/landingPages'
import { generateSeoWithAi } from '@/services/landingPages'

interface LandingSeoAiTabProps {
  seo: LandingSeoConfig
  pageName: string
  pageSlug?: string
  pagamentoPreco?: number
  onChange: (updatedSeo: LandingSeoConfig) => void
}

export const LandingSeoAiTab: React.FC<LandingSeoAiTabProps> = ({
  seo,
  pageName,
  pageSlug,
  pagamentoPreco,
  onChange,
}) => {
  const [topicInput, setTopicInput] = useState(pageName || '')
  const [isGenerating, setIsGenerating] = useState(false)
  const [newKeywordInput, setNewKeywordInput] = useState('')
  const [subTab, setSubTab] = useState<
    'keywords' | 'metatags' | 'opengraph' | 'social_preview' | 'schema'
  >('keywords')

  const keywordsCount = seo.keywords ? seo.keywords.length : 0
  const metaTagsCount = (seo.metaTitle ? 1 : 0) + (seo.metaDescription ? 1 : 0)
  const resolvedSlug = (pageSlug || pageName || 'pagina-de-vendas')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
  const currentPublicUrl = `https://www.mudarcurso.com.br/lp/${resolvedSlug}`

  // Disparar IA para gerar termos e tags
  const handleGenerateAi = async () => {
    if (!topicInput.trim()) {
      toast.error('Digite um tema para a IA analisar!')
      return
    }
    setIsGenerating(true)
    try {
      const res = await generateSeoWithAi(topicInput)
      if (res && res.keywords) {
        onChange({
          ...seo,
          keywords: Array.from(new Set([...(seo.keywords || []), ...res.keywords])),
          metaTitle: seo.metaTitle || res.metaTitle,
          metaDescription: seo.metaDescription || res.metaDescription,
          ogTitle: seo.ogTitle || res.metaTitle,
          ogDescription: seo.ogDescription || res.metaDescription,
          ogImage:
            seo.ogImage ||
            `https://img.usecurling.com/p/1200/630?q=${encodeURIComponent(
              res.ogImagePrompt || topicInput,
            )}`,
        })
        toast.success('Sugestões de SEO geradas com sucesso!')
      }
    } catch (_) {
      toast.error('Erro ao conectar à IA de SEO.')
    } finally {
      setIsGenerating(false)
    }
  }

  // Adicionar palavra-chave manual
  const handleAddKeyword = () => {
    const clean = newKeywordInput.trim().toLowerCase()
    if (!clean) return
    if (seo.keywords?.includes(clean)) {
      toast.error('Esta palavra-chave já foi adicionada!')
      return
    }
    onChange({
      ...seo,
      keywords: [...(seo.keywords || []), clean],
    })
    setNewKeywordInput('')
  }

  // Remover palavra-chave
  const handleRemoveKeyword = (index: number) => {
    const updated = (seo.keywords || []).filter((_, idx) => idx !== index)
    onChange({ ...seo, keywords: updated })
  }

  // Schema.org JSON-LD gerado em tempo real com suporte a Product ou Course
  const resolvedSchemaType = seo.schemaType || 'Product'
  const schemaMarkupObject =
    resolvedSchemaType === 'Product'
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: seo.metaTitle || pageName,
          description: seo.metaDescription || 'Página de vendas oficial Comunidade MudarCurso',
          image: [seo.ogImage || 'https://img.usecurling.com/p/1200/630?q=education'],
          url: seo.canonicalUrl || currentPublicUrl,
          brand: {
            '@type': 'Brand',
            name: 'Comunidade MudarCurso',
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'BRL',
            price: pagamentoPreco || 297,
            availability: 'https://schema.org/InStock',
            url: currentPublicUrl,
          },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: '4.9',
            reviewCount: '128',
          },
        }
      : {
          '@context': 'https://schema.org',
          '@type': 'Course',
          name: seo.metaTitle || pageName,
          description: seo.metaDescription || 'Curso com certificação oficial MEC.',
          image: seo.ogImage || 'https://img.usecurling.com/p/1200/630?q=education',
          provider: {
            '@type': 'Organization',
            name: 'Comunidade MudarCurso',
            sameAs: 'https://www.mudarcurso.com.br',
          },
          keywords: seo.keywords?.join(', '),
          inLanguage: 'pt-BR',
        }

  const schemaMarkup = JSON.stringify(schemaMarkupObject, null, 2)

  const copySchemaToClipboard = () => {
    navigator.clipboard.writeText(schemaMarkup)
    toast.success('Schema.org JSON-LD copiado para a área de transferência!')
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Central de SEO com IA */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Search className="h-5 w-5 text-violet-600" />
          <h3 className="text-base font-black text-foreground tracking-tight">
            Central de SEO Avançado & IA
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Otimize suas páginas de vendas para ranquear no Google, gerar rich snippets e ter
          compartilhamentos perfeitos no WhatsApp e Instagram
        </p>
      </div>

      {/* Cards de Métricas Rápidas */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Card 1: Palavras-Chave */}
        <div className="p-3 sm:p-4 rounded-2xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center dark:bg-violet-950/60 dark:text-violet-300">
            <Tag className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Palavras-Chave
            </span>
            <strong className="text-lg font-black text-foreground">{keywordsCount}</strong>
          </div>
        </div>

        {/* Card 2: Meta Tags */}
        <div className="p-3 sm:p-4 rounded-2xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-pink-100 text-pink-700 flex items-center justify-center dark:bg-pink-950/60 dark:text-pink-300">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-[11px] font-bold text-muted-foreground">Meta Tags</span>
            <strong className="text-lg font-black text-foreground">{metaTagsCount}/2</strong>
          </div>
        </div>

        {/* Card 3: OG Image */}
        <div className="p-3 sm:p-4 rounded-2xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center dark:bg-indigo-950/60 dark:text-indigo-300">
            <ImageIcon className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-[11px] font-bold text-muted-foreground">OG Image</span>
            <strong className="text-lg font-black text-foreground truncate max-w-[80px]">
              {seo.ogImage ? 'Ativa' : '—'}
            </strong>
          </div>
        </div>

        {/* Card 4: Indexação */}
        <div className="p-3 sm:p-4 rounded-2xl border border-violet-100 bg-white shadow-xs dark:bg-card dark:border-white/10 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center dark:bg-emerald-950/60 dark:text-emerald-300">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <span className="block text-[11px] font-bold text-muted-foreground">
              Robots / Index
            </span>
            <strong className="text-xs font-black text-emerald-600 block truncate">
              {seo.robots || 'index,follow'}
            </strong>
          </div>
        </div>
      </div>

      {/* Sub-abas de SEO */}
      <div className="flex items-center gap-1.5 border-b border-violet-100 pb-2 dark:border-white/10 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSubTab('keywords')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'keywords'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          Palavras-Chave
        </button>

        <button
          type="button"
          onClick={() => setSubTab('metatags')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'metatags'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Meta & Indexação
        </button>

        <button
          type="button"
          onClick={() => setSubTab('opengraph')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'opengraph'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <Share2 className="h-3.5 w-3.5" />
          Open Graph & Twitter
        </button>

        <button
          type="button"
          onClick={() => setSubTab('social_preview')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'social_preview'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Prévia Redes / WhatsApp
        </button>

        <button
          type="button"
          onClick={() => setSubTab('schema')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'schema'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Schema.org JSON-LD
        </button>
      </div>

      {/* SUB-ABA 1: PALAVRAS-CHAVE */}
      {subTab === 'keywords' && (
        <div className="space-y-5">
          <div className="p-4 sm:p-5 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50/70 to-pink-50/40 dark:from-violet-950/20 dark:to-pink-950/10 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <h4 className="text-xs font-black text-foreground">
                ✨ Gerador de Palavras-Chave com IA
              </h4>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Descubra palavras-chave estratégicas para sua landing page
            </p>

            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <Input
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Digite o tema principal (ex: design gráfico, concurso público)"
                className="flex-1 rounded-xl text-xs bg-white dark:bg-card border-violet-200"
              />
              <Button
                type="button"
                onClick={handleGenerateAi}
                disabled={isGenerating}
                className="rounded-xl px-5 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-md gap-1.5 shrink-0"
              >
                {isGenerating ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {isGenerating ? 'Gerando...' : 'Gerar'}
              </Button>
            </div>
          </div>

          <div className="flex gap-2">
            <Input
              value={newKeywordInput}
              onChange={(e) => setNewKeywordInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddKeyword())}
              placeholder="Adicionar palavra-chave manual..."
              className="text-xs rounded-xl"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleAddKeyword}
              className="rounded-xl text-xs font-bold gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> Adicionar
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-muted-foreground px-1">
              <span>Palavras-chave selecionadas</span>
              <span>{keywordsCount} palavras</span>
            </div>

            {keywordsCount === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-dashed border-violet-200 bg-violet-50/20 text-xs text-muted-foreground">
                Nenhuma palavra-chave adicionada ainda. Clique em "Gerar" com a IA ou digite
                manualmente acima.
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {seo.keywords.map((kw, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-violet-100/80 text-violet-800 border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-900"
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveKeyword(idx)}
                      className="hover:text-rose-600 transition"
                      title="Remover palavra-chave"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-ABA 2: META TAGS & INDEXAÇÃO */}
      {subTab === 'metatags' && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-foreground">
                Meta Title (Título na Busca do Google) *
              </label>
              <span
                className={`text-[10px] font-mono ${
                  seo.metaTitle.length > 60 ? 'text-amber-600 font-bold' : 'text-muted-foreground'
                }`}
              >
                {seo.metaTitle.length}/60 caracteres
              </span>
            </div>
            <Input
              value={seo.metaTitle}
              onChange={(e) => onChange({ ...seo, metaTitle: e.target.value })}
              placeholder="Ex: Curso de Assistente Administrativo | Certificação MEC"
              className="text-xs rounded-xl"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-foreground">
                Meta Description (Resumo no Google) *
              </label>
              <span
                className={`text-[10px] font-mono ${
                  seo.metaDescription.length > 160
                    ? 'text-amber-600 font-bold'
                    : 'text-muted-foreground'
                }`}
              >
                {seo.metaDescription.length}/160 caracteres
              </span>
            </div>
            <Textarea
              rows={3}
              value={seo.metaDescription}
              onChange={(e) => onChange({ ...seo, metaDescription: e.target.value })}
              placeholder="Ex: Aprenda com metodologia prática, suporte diário de tutores e certificado válido pelo MEC. Inscreva-se hoje com condição especial!"
              className="text-xs rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Canonical URL (URL Canônica)
              </label>
              <Input
                value={seo.canonicalUrl || ''}
                onChange={(e) => onChange({ ...seo, canonicalUrl: e.target.value })}
                placeholder={currentPublicUrl}
                className="text-xs rounded-xl font-mono"
              />
              <span className="text-[10px] text-muted-foreground mt-1 block">
                Deixe vazio para usar a URL pública oficial automaticamente.
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Diretiva Robots (Indexação)
              </label>
              <select
                value={seo.robots || 'index,follow'}
                onChange={(e) => onChange({ ...seo, robots: e.target.value as any })}
                className="w-full text-xs rounded-xl h-10 px-3 border border-border bg-background focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="index,follow">
                  index, follow (Recomendado - Ranquear no Google)
                </option>
                <option value="noindex,nofollow">
                  noindex, nofollow (Oculto da busca / Privado)
                </option>
                <option value="index,nofollow">
                  index, nofollow (Indexar página, mas não links)
                </option>
                <option value="noindex,follow">
                  noindex, follow (Não indexar página, seguir links)
                </option>
              </select>
            </div>
          </div>

          {/* Snippet Preview do Google */}
          <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50/60 dark:bg-white/[0.02] dark:border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
              Prévia de Visualização no Google Search:
            </span>
            <div className="text-xs text-emerald-700 font-mono truncate">
              {seo.canonicalUrl || currentPublicUrl}
            </div>
            <div className="text-sm font-bold text-blue-700 hover:underline cursor-pointer">
              {seo.metaTitle || 'Título da sua Landing Page aparecerá aqui'}
            </div>
            <div className="text-xs text-muted-foreground line-clamp-2">
              {seo.metaDescription ||
                'A descrição otimizada da sua página de vendas será exibida logo abaixo do título no buscador.'}
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 3: OPEN GRAPH & TWITTER */}
      {subTab === 'opengraph' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200 dark:bg-violet-950/20 text-xs text-violet-950 dark:text-violet-200 flex items-center gap-2">
            <Share2 className="h-4 w-4 text-violet-600 shrink-0" />
            <span>
              Tags Open Graph e Twitter Card controlam como o link aparece quando alguém compartilha
              no WhatsApp, Instagram, Telegram ou Twitter/X.
            </span>
          </div>

          <div>
            <label className="text-xs font-bold text-foreground block mb-1">
              Open Graph Title (og:title)
            </label>
            <Input
              value={seo.ogTitle || ''}
              onChange={(e) => onChange({ ...seo, ogTitle: e.target.value })}
              placeholder={seo.metaTitle || pageName}
              className="text-xs rounded-xl"
            />
            <span className="text-[10px] text-muted-foreground mt-1 block">
              Se deixar vazio, usará o Meta Title acima.
            </span>
          </div>

          <div>
            <label className="text-xs font-bold text-foreground block mb-1">
              Open Graph Description (og:description)
            </label>
            <Textarea
              rows={2}
              value={seo.ogDescription || ''}
              onChange={(e) => onChange({ ...seo, ogDescription: e.target.value })}
              placeholder={seo.metaDescription || 'Descrição personalizada para redes'}
              className="text-xs rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-bold text-foreground block mb-1">
                Tipo Open Graph (og:type)
              </label>
              <select
                value={seo.ogType || 'product'}
                onChange={(e) => onChange({ ...seo, ogType: e.target.value as any })}
                className="w-full text-xs rounded-xl h-10 px-3 border border-border bg-background focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="product">product (Recomendado para Vendas)</option>
                <option value="website">website (Padrão)</option>
                <option value="article">article (Conteúdo/Artigo)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-foreground block mb-1">Twitter Card</label>
              <select
                value={seo.twitterCard || 'summary_large_image'}
                onChange={(e) => onChange({ ...seo, twitterCard: e.target.value as any })}
                className="w-full text-xs rounded-xl h-10 px-3 border border-border bg-background focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                <option value="summary_large_image">
                  summary_large_image (Banner grande - Recomendado)
                </option>
                <option value="summary">summary (Card compacto quadrado)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-foreground block mb-1">
              URL da Imagem de Compartilhamento (og:image / 1200x630)
            </label>
            <Input
              value={seo.ogImage || ''}
              onChange={(e) => onChange({ ...seo, ogImage: e.target.value })}
              placeholder="https://img.usecurling.com/p/1200/630?q=course%20learning"
              className="text-xs rounded-xl font-mono"
            />
          </div>
        </div>
      )}

      {/* SUB-ABA 4: PRÉVIA SOCIAL (WHATSAPP / INSTAGRAM / TWITTER) */}
      {subTab === 'social_preview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card Preview WhatsApp */}
            <div className="p-4 rounded-3xl border border-emerald-200 bg-emerald-50/30 dark:bg-emerald-950/10 space-y-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                💬 Simulação de Link no WhatsApp
              </span>
              <div className="p-3 bg-white dark:bg-card rounded-2xl shadow-md border border-emerald-100 dark:border-white/10 space-y-2 max-w-sm">
                <div className="w-full h-40 rounded-xl overflow-hidden bg-slate-100 relative">
                  {seo.ogImage ? (
                    <img
                      src={seo.ogImage}
                      alt="WhatsApp Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                      Sem imagem configurada
                    </div>
                  )}
                </div>
                <div className="space-y-0.5">
                  <h5 className="font-bold text-xs text-foreground line-clamp-1">
                    {seo.ogTitle || seo.metaTitle || pageName}
                  </h5>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">
                    {seo.ogDescription || seo.metaDescription || 'Descrição para prévia'}
                  </p>
                  <span className="text-[10px] text-emerald-600 font-mono block pt-1">
                    mudarcurso.com.br
                  </span>
                </div>
              </div>
            </div>

            {/* Card Preview Twitter/LinkedIn */}
            <div className="p-4 rounded-3xl border border-sky-200 bg-sky-50/30 dark:bg-sky-950/10 space-y-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                🐦 Simulação no Twitter / Redes
              </span>
              <div className="rounded-2xl border border-sky-100 bg-white dark:bg-card overflow-hidden shadow-md max-w-sm">
                <div className="w-full h-40 bg-slate-100 overflow-hidden">
                  {seo.ogImage ? (
                    <img
                      src={seo.ogImage}
                      alt="Twitter Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">
                      Sem imagem configurada
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground">
                    mudarcurso.com.br
                  </span>
                  <h5 className="font-bold text-xs text-foreground line-clamp-1">
                    {seo.ogTitle || seo.metaTitle || pageName}
                  </h5>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">
                    {seo.ogDescription || seo.metaDescription || ''}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 5: SCHEMA.ORG JSON-LD */}
      {subTab === 'schema' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-foreground block">
                Tipo Estruturado Schema.org:
              </span>
              <p className="text-[11px] text-muted-foreground">
                Injetado automaticamente no head com dados de Produto, Preço e Certificação MEC
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={seo.schemaType || 'Product'}
                onChange={(e) => onChange({ ...seo, schemaType: e.target.value as any })}
                className="text-xs rounded-xl h-9 px-3 border border-border bg-background"
              >
                <option value="Product">Product (Recomendado para Vendas)</option>
                <option value="Course">Course (Curso / Treinamento)</option>
                <option value="Service">Service (Serviço)</option>
                <option value="WebPage">WebPage (Página Institucional)</option>
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copySchemaToClipboard}
                className="rounded-xl text-xs font-bold gap-1 shrink-0"
              >
                <Copy className="h-3 w-3" /> Copiar JSON
              </Button>
            </div>
          </div>

          <pre className="p-4 rounded-2xl bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto max-h-[300px] border border-slate-800">
            {schemaMarkup}
          </pre>
        </div>
      )}
    </div>
  )
}
