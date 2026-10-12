// src/components/landing/LandingSeoAiTab.tsx
import { useState } from 'react'
import type { LandingSeoConfig } from '@/types/landingPages'
import {
  Search,
  Sparkles,
  Tag,
  FileText,
  Image as ImageIcon,
  Code2,
  BarChart,
  Check,
  Plus,
  Trash2,
  RefreshCw,
  Copy,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { generateSeoWithAi } from '@/services/landingPages'
import { toast } from 'sonner'

interface LandingSeoAiTabProps {
  seo: LandingSeoConfig
  pageName: string
  onChange: (updated: LandingSeoConfig) => void
}

export function LandingSeoAiTab({ seo, pageName, onChange }: LandingSeoAiTabProps) {
  const [subTab, setSubTab] = useState<'keywords' | 'metatags' | 'analise' | 'imagens' | 'schema'>(
    'keywords',
  )
  const [topicInput, setTopicInput] = useState(pageName || 'design gráfico')
  const [newKeywordInput, setNewKeywordInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)

  const keywordsCount = seo.keywords?.length || 0
  const metaTagsCount = (seo.metaTitle ? 1 : 0) + (seo.metaDescription ? 1 : 0)

  // Gerar com IA
  const handleGenerateAi = async () => {
    if (!topicInput.trim()) {
      toast.error('Digite o tema principal para gerar o SEO com IA.')
      return
    }

    setIsGenerating(true)
    try {
      const res = await generateSeoWithAi(topicInput.trim())
      if (res.success) {
        // Unir palavras-chave novas sem duplicados
        const combined = Array.from(new Set([...(seo.keywords || []), ...res.keywords]))
        onChange({
          ...seo,
          keywords: combined,
          metaTitle: seo.metaTitle || res.metaTitle,
          metaDescription: seo.metaDescription || res.metaDescription,
          ogImage:
            seo.ogImage ||
            `https://img.usecurling.com/p/1200/630?q=${encodeURIComponent(
              res.ogImagePrompt || topicInput,
            )}`,
        })
        toast.success('Otimizações de SEO geradas com sucesso pela IA!')
      }
    } catch {
      toast.error('Erro ao gerar SEO com IA.')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAddKeyword = () => {
    if (!newKeywordInput.trim()) return
    const term = newKeywordInput.trim().toLowerCase()
    if (!seo.keywords.includes(term)) {
      onChange({ ...seo, keywords: [...seo.keywords, term] })
    }
    setNewKeywordInput('')
  }

  const handleRemoveKeyword = (index: number) => {
    onChange({
      ...seo,
      keywords: seo.keywords.filter((_, i) => i !== index),
    })
  }

  // Schema.org JSON-LD gerado em tempo real
  const schemaMarkup = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: seo.metaTitle || pageName,
      description: seo.metaDescription || 'Curso com certificação oficial MEC.',
      provider: {
        '@type': 'Organization',
        name: 'Comunidade MudarCurso',
        sameAs: 'https://www.mudarcurso.com.br',
      },
      keywords: seo.keywords?.join(', '),
      inLanguage: 'pt-BR',
    },
    null,
    2,
  )

  const copySchemaToClipboard = () => {
    navigator.clipboard.writeText(schemaMarkup)
    toast.success('Schema.org JSON-LD copiado para a área de transferência!')
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Central de SEO com IA fiel à Captura 2 */}
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Search className="h-5 w-5 text-violet-600" />
          <h3 className="text-base font-black text-foreground tracking-tight">
            Central de SEO com IA
          </h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Otimize suas páginas de vendas para ranquear no Google e aumentar conversões
        </p>
      </div>

      {/* 3 Cards de Métricas Rápidas fiéis à Captura 2 */}
      <div className="grid grid-cols-3 gap-3">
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
      </div>

      {/* Sub-abas de SEO fiéis à Captura 2: Palavras-Chave | Meta Tags | Análise | Imagens | Schema */}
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
          Meta Tags
        </button>
        <button
          type="button"
          onClick={() => setSubTab('analise')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'analise'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <BarChart className="h-3.5 w-3.5" />
          Análise
        </button>
        <button
          type="button"
          onClick={() => setSubTab('imagens')}
          className={`px-3 py-1.5 rounded-full text-xs font-black transition flex items-center gap-1.5 ${
            subTab === 'imagens'
              ? 'bg-violet-600 text-white shadow-xs'
              : 'text-muted-foreground hover:text-foreground bg-gray-100/70 dark:bg-white/5'
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Imagens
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
          Schema
        </button>
      </div>

      {/* SUB-ABA 1: PALAVRAS-CHAVE FIEL À CAPTURA 2 */}
      {subTab === 'keywords' && (
        <div className="space-y-5">
          {/* Card: Gerador de Palavras-Chave com IA */}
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
                placeholder="Digite o tema principal (ex: design gráfico, marketing digital)"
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

          {/* Adicionar palavra-chave manual */}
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

          {/* Lista de Palavras-Chave selecionadas */}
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

      {/* SUB-ABA 2: META TAGS */}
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
              placeholder="Ex: Curso de Design Gráfico Prático | Certificação MEC"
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
              placeholder="Ex: Aprenda design gráfico do zero com didática passo a passo, suporte de mentores e certificação oficial MEC. Inscreva-se hoje!"
              className="text-xs rounded-xl"
            />
          </div>

          {/* Snippet Preview do Google */}
          <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50/60 dark:bg-white/[0.02] dark:border-white/10 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground block mb-1">
              Prévia de Visualização no Google Search:
            </span>
            <div className="text-xs text-emerald-700 font-mono truncate">
              https://mudarcurso.com.br/lp/{pageName.toLowerCase().replace(/\s+/g, '-')}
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

      {/* SUB-ABA 3: ANÁLISE DE SEO */}
      {subTab === 'analise' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl border border-violet-100 bg-white dark:bg-card space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Diagnóstico de Otimização On-Page
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-xl bg-violet-50/50 dark:bg-white/5">
                <span>Comprimento do Meta Title (Recomendado: 40-60 carac.)</span>
                <span
                  className={
                    seo.metaTitle.length >= 30 && seo.metaTitle.length <= 65
                      ? 'text-emerald-600 font-bold'
                      : 'text-amber-600 font-bold'
                  }
                >
                  {seo.metaTitle.length >= 30 && seo.metaTitle.length <= 65
                    ? '✓ Ideal'
                    : '⚠️ Ajustar'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-violet-50/50 dark:bg-white/5">
                <span>Comprimento da Meta Description (120-160 carac.)</span>
                <span
                  className={
                    seo.metaDescription.length >= 100 && seo.metaDescription.length <= 165
                      ? 'text-emerald-600 font-bold'
                      : 'text-amber-600 font-bold'
                  }
                >
                  {seo.metaDescription.length >= 100 && seo.metaDescription.length <= 165
                    ? '✓ Ideal'
                    : '⚠️ Ajustar'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-violet-50/50 dark:bg-white/5">
                <span>Densidade de Palavras-Chave Estratégicas</span>
                <span
                  className={
                    keywordsCount >= 5 ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'
                  }
                >
                  {keywordsCount >= 5 ? `✓ ${keywordsCount} palavras` : '⚠️ Mínimo 5 termos'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-violet-50/50 dark:bg-white/5">
                <span>Open Graph Image configurada para redes sociais</span>
                <span
                  className={
                    seo.ogImage ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'
                  }
                >
                  {seo.ogImage ? '✓ Configurada' : '⚠️ Ausente'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 4: IMAGENS & OPEN GRAPH */}
      {subTab === 'imagens' && (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-foreground mb-1">
              URL da Imagem de Compartilhamento (OG Image - 1200x630)
            </label>
            <Input
              value={seo.ogImage}
              onChange={(e) => onChange({ ...seo, ogImage: e.target.value })}
              placeholder="https://img.usecurling.com/p/1200/630?q=education"
              className="text-xs rounded-xl font-mono"
            />
          </div>

          {seo.ogImage && (
            <div className="rounded-2xl border border-violet-100 overflow-hidden max-w-md shadow-md">
              <img src={seo.ogImage} alt="OG Preview" className="w-full h-auto object-cover" />
            </div>
          )}
        </div>
      )}

      {/* SUB-ABA 5: SCHEMA.ORG JSON-LD */}
      {subTab === 'schema' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground">
              Estrutura Schema.org Course JSON-LD (Rich Snippets Google):
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={copySchemaToClipboard}
              className="rounded-full text-xs font-bold gap-1"
            >
              <Copy className="h-3 w-3" /> Copiar Código
            </Button>
          </div>
          <pre className="p-4 rounded-2xl bg-gray-900 text-emerald-400 font-mono text-[11px] overflow-x-auto max-h-[300px]">
            {schemaMarkup}
          </pre>
        </div>
      )}
    </div>
  )
}
