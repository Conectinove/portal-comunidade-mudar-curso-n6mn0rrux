import React, { useState, useEffect } from 'react'
import { Search, Globe, Save, CheckCircle2, AlertCircle, Eye, Layers, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  getPageSeoOverrides,
  savePageSeoOverrides,
  type PageMetaItem,
} from '@/services/marketingSeoService'
import { toast } from 'sonner'

export function CareerSeoSettings() {
  const [selectedRoute, setSelectedRoute] = useState<
    '/carreiras-criativas' | '/explorar-carreiras'
  >('/carreiras-criativas')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Metadados para /carreiras-criativas
  const [landingMeta, setLandingMeta] = useState<Partial<PageMetaItem>>({
    title: 'Carreiras Criativas — Descubra seu Futuro nas Indústrias Criativas | MudarCurso',
    description:
      'Descubra seu lugar nas Indústrias Criativas: design, tecnologia, audiovisual, games e negócios. Conheça funções, salários e cursos práticos.',
    keywords:
      'indústrias criativas, carreiras criativas, design, audiovisual, games, tecnologia criativa, mudarcurso',
    ogImage: '/og-image.png',
    canonicalUrl: 'https://comunidade.mudarcurso.com.br/carreiras-criativas',
  })

  // Metadados para /explorar-carreiras
  const [catalogMeta, setCatalogMeta] = useState<Partial<PageMetaItem>>({
    title: 'Explorar Carreiras Criativas — Catálogo Completo de Profissões | MudarCurso',
    description:
      'Explore mais de 100 profissões criativas com salários médios, modalidade de trabalho, nível de entrada e cursos recomendados.',
    keywords:
      'profissões criativas, catálogo de carreiras, vagas criativas, salários, formação prática',
    ogImage: '/og-image.png',
    canonicalUrl: 'https://comunidade.mudarcurso.com.br/explorar-carreiras',
  })

  // Carrega overrides persistidos
  useEffect(() => {
    let mounted = true
    getPageSeoOverrides()
      .then((overrides) => {
        if (!mounted) return
        if (overrides['/carreiras-criativas']) {
          setLandingMeta((prev) => ({ ...prev, ...overrides['/carreiras-criativas'] }))
        }
        if (overrides['/explorar-carreiras']) {
          setCatalogMeta((prev) => ({ ...prev, ...overrides['/explorar-carreiras'] }))
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  // Salva no app_settings através do marketingSeoService
  const handleSave = async () => {
    setSaving(true)
    try {
      const currentOverrides = await getPageSeoOverrides()
      const updatedOverrides = {
        ...currentOverrides,
        '/carreiras-criativas': {
          ...currentOverrides['/carreiras-criativas'],
          ...landingMeta,
          path: '/carreiras-criativas',
        },
        '/explorar-carreiras': {
          ...currentOverrides['/explorar-carreiras'],
          ...catalogMeta,
          path: '/explorar-carreiras',
        },
      }

      await savePageSeoOverrides(updatedOverrides)
      toast.success('Configurações de SEO das páginas de Carreiras salvas com sucesso!')
    } catch {
      toast.error('Erro ao salvar metadados de SEO.')
    } finally {
      setSaving(false)
    }
  }

  const activeMeta = selectedRoute === '/carreiras-criativas' ? landingMeta : catalogMeta
  const setActiveMeta = selectedRoute === '/carreiras-criativas' ? setLandingMeta : setCatalogMeta

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-violet-100 pb-5 dark:border-violet-900">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5 text-pink-500" />
            <span>Otimização Orgânica</span>
          </div>
          <h2 className="mt-1 text-2xl font-black text-slate-900 dark:text-white font-display">
            SEO das Páginas de Carreiras
          </h2>
          <p className="text-xs text-muted-foreground">
            Configure Meta Título, Meta Description, Keywords, OG Image e URL canônica com prévia em
            tempo real no Google.
          </p>
        </div>

        <Button
          onClick={handleSave}
          disabled={saving || loading}
          className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold gap-2 shadow-xs"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? 'Salvando...' : 'Salvar Metas de SEO'}</span>
        </Button>
      </div>

      {/* Tabs de Seleção de Página */}
      <Tabs
        value={selectedRoute}
        onValueChange={(val: any) => setSelectedRoute(val)}
        className="space-y-6"
      >
        <TabsList className="bg-violet-50/70 p-1 rounded-2xl border border-violet-100 dark:bg-zinc-900 dark:border-violet-900">
          <TabsTrigger
            value="/carreiras-criativas"
            className="rounded-xl font-black text-xs gap-2 data-[state=active]:bg-violet-600 data-[state=active]:text-white"
          >
            <span>Landing Page</span>
            <span className="text-[10px] opacity-80">/carreiras-criativas</span>
          </TabsTrigger>
          <TabsTrigger
            value="/explorar-carreiras"
            className="rounded-xl font-black text-xs gap-2 data-[state=active]:bg-violet-600 data-[state=active]:text-white"
          >
            <span>Catálogo Completo</span>
            <span className="text-[10px] opacity-80">/explorar-carreiras</span>
          </TabsTrigger>
        </TabsList>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Formulário de Configuração */}
          <div className="lg:col-span-7 space-y-4 rounded-3xl border border-violet-100 bg-white p-6 shadow-xs dark:border-violet-900 dark:bg-card">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
              <Search className="h-4 w-4 text-violet-600" />
              Metadados Configuráveis
            </h3>

            {/* Meta Título */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="meta-title"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Meta Título (Title Tag)
                </Label>
                <span
                  className={`text-[10px] font-bold ${
                    (activeMeta.title || '').length > 65
                      ? 'text-amber-600'
                      : 'text-muted-foreground'
                  }`}
                >
                  {(activeMeta.title || '').length}/60 caracteres
                </span>
              </div>
              <Input
                id="meta-title"
                value={activeMeta.title || ''}
                onChange={(e) => setActiveMeta((prev) => ({ ...prev, title: e.target.value }))}
                className="rounded-xl border-violet-200 text-xs focus:ring-violet-500 font-medium"
                placeholder="Ex.: Carreiras Criativas — Descubra seu Futuro..."
              />
            </div>

            {/* Meta Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="meta-desc"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Meta Descrição (Meta Description)
                </Label>
                <span
                  className={`text-[10px] font-bold ${
                    (activeMeta.description || '').length > 160
                      ? 'text-amber-600'
                      : 'text-muted-foreground'
                  }`}
                >
                  {(activeMeta.description || '').length}/160 caracteres
                </span>
              </div>
              <Textarea
                id="meta-desc"
                rows={3}
                value={activeMeta.description || ''}
                onChange={(e) =>
                  setActiveMeta((prev) => ({ ...prev, description: e.target.value }))
                }
                className="rounded-xl border-violet-200 text-xs focus:ring-violet-500 font-medium resize-none"
                placeholder="Descreva a promessa e conteúdo da página para quem busca no Google..."
              />
            </div>

            {/* Palavras-chave */}
            <div className="space-y-1.5">
              <Label
                htmlFor="meta-kw"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Palavras-chave (Keywords separadas por vírgula)
              </Label>
              <Input
                id="meta-kw"
                value={activeMeta.keywords || ''}
                onChange={(e) => setActiveMeta((prev) => ({ ...prev, keywords: e.target.value }))}
                className="rounded-xl border-violet-200 text-xs focus:ring-violet-500 font-medium"
                placeholder="ex.: indústrias criativas, design gráfico, games, salários"
              />
            </div>

            {/* URL Canônica */}
            <div className="space-y-1.5">
              <Label
                htmlFor="meta-canon"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                URL Canônica (Canonical URL)
              </Label>
              <Input
                id="meta-canon"
                value={activeMeta.canonicalUrl || ''}
                onChange={(e) =>
                  setActiveMeta((prev) => ({ ...prev, canonicalUrl: e.target.value }))
                }
                className="rounded-xl border-violet-200 text-xs focus:ring-violet-500 font-medium"
                placeholder="https://comunidade.mudarcurso.com.br/carreiras-criativas"
              />
            </div>

            {/* OG Image */}
            <div className="space-y-1.5">
              <Label
                htmlFor="meta-og"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Imagem para Redes Sociais (OpenGraph Image)
              </Label>
              <Input
                id="meta-og"
                value={activeMeta.ogImage || ''}
                onChange={(e) => setActiveMeta((prev) => ({ ...prev, ogImage: e.target.value }))}
                className="rounded-xl border-violet-200 text-xs focus:ring-violet-500 font-medium"
                placeholder="/og-image.png ou URL da CDN"
              />
            </div>
          </div>

          {/* Prévia Estilo Google Snippet e Schema JSON-LD */}
          <div className="lg:col-span-5 space-y-6">
            {/* Snippet Google */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs dark:border-violet-900 dark:bg-card">
              <h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground mb-4 flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5 text-violet-600" />
                Prévia Google Snippet (SERP)
              </h3>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 font-sans text-left shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-5 w-5 rounded-full bg-violet-600 text-[10px] font-black text-white flex items-center justify-center">
                    M
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-slate-300 truncate">
                    comunidade.mudarcurso.com.br{' '}
                    <span className="text-slate-400">› {selectedRoute.replace('/', '')}</span>
                  </div>
                </div>

                <h4 className="text-sm font-bold text-[#1a0dab] dark:text-[#8ab4f8] hover:underline cursor-pointer leading-snug line-clamp-2">
                  {activeMeta.title || 'Título da Página'}
                </h4>

                <p className="mt-1 text-xs text-[#4d5156] dark:text-[#bdc1c6] leading-relaxed line-clamp-3">
                  {activeMeta.description || 'Descrição da página no Google.'}
                </p>
              </div>
            </div>

            {/* Schema JSON-LD Ativo */}
            <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs dark:border-violet-900 dark:bg-card">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" />
                  Schema JSON-LD Incorporado
                </h3>
                <span className="text-[10px] font-mono bg-violet-50 text-violet-700 dark:bg-violet-950 px-2 py-0.5 rounded-full border border-violet-200/50">
                  {selectedRoute === '/carreiras-criativas'
                    ? 'EducationalOrganization + FAQPage'
                    : 'ItemList + BreadcrumbList'}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {selectedRoute === '/carreiras-criativas'
                  ? 'Estrutura de dados com dados institucionais, certificações e as perguntas mais frequentes sobre Indústrias Criativas já ativas no código.'
                  : 'Lista estruturada das carreiras mais procuradas com níveis salariais e breadcrumb de navegação para rich snippets no Google.'}
              </p>
            </div>
          </div>
        </div>
      </Tabs>
    </div>
  )
}
