import React, { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { CareerAiAdvisor } from '@/components/common/CareerAiAdvisor'
import {
  Compass,
  Search,
  Sparkles,
  ArrowRight,
  Filter,
  Layers,
  ChevronRight,
  RotateCcw,
  BookOpen,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { BrandLogo } from '@/components/common/BrandLogo'
import { PROFISSOES_DATA, CATEGORIAS_PROFISSOES, type ProfissaoItem } from '@/data/profissoesData'

export default function ExplorarCarreirasPublica() {
  const [busca, setBusca] = useState('')
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>('Todas')
  const [modalidade, setModalidade] = useState<'todas' | 'remoto' | 'freelancer' | 'clt_pj'>(
    'todas',
  )

  const categorias = ['Todas', ...CATEGORIAS_PROFISSOES]

  // SEO: Metadados dinâmicos e Schema JSON-LD com ItemList e BreadcrumbList
  useEffect(() => {
    document.title = 'Explorar Carreiras Criativas — Catálogo Completo de Profissões | MudarCurso'

    const scriptId = 'json-ld-explorar-carreiras'
    let jsonLdScript = document.getElementById(scriptId) as HTMLScriptElement | null
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script')
      jsonLdScript.id = scriptId
      jsonLdScript.type = 'application/ld+json'
      document.head.appendChild(jsonLdScript)
    }

    const itemsSample = PROFISSOES_DATA.slice(0, 15).map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: p.nome,
      description: p.descricao,
      url: `https://comunidade.mudarcurso.com.br/explorar-carreiras?busca=${encodeURIComponent(p.nome)}`,
    }))

    const schemaData = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Início',
              item: 'https://comunidade.mudarcurso.com.br/',
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Carreiras Criativas',
              item: 'https://comunidade.mudarcurso.com.br/carreiras-criativas',
            },
            {
              '@type': 'ListItem',
              position: 3,
              name: 'Explorar Profissões',
              item: 'https://comunidade.mudarcurso.com.br/explorar-carreiras',
            },
          ],
        },
        {
          '@type': 'ItemList',
          name: 'Catálogo de Carreiras Criativas MudarCurso',
          numberOfItems: PROFISSOES_DATA.length,
          itemListElement: itemsSample,
        },
      ],
    }

    jsonLdScript.textContent = JSON.stringify(schemaData)

    return () => {
      const el = document.getElementById(scriptId)
      if (el) el.remove()
    }
  }, [])

  const profissoesFiltradas = useMemo(() => {
    return PROFISSOES_DATA.filter((item) => {
      const matchCategoria = categoriaAtiva === 'Todas' || item.categoria === categoriaAtiva

      let matchModalidade = true
      if (modalidade === 'remoto') {
        matchModalidade =
          item.descricao.toLowerCase().includes('remoto') ||
          item.nicho.toLowerCase().includes('online') ||
          item.categoria === 'Tecnologia & Dados' ||
          item.ticket >= 350
      } else if (modalidade === 'freelancer') {
        matchModalidade =
          item.descricao.toLowerCase().includes('freelancer') ||
          item.categoria === 'Economia Criativa & Arte' ||
          item.categoria === 'Digital & E-commerce'
      } else if (modalidade === 'clt_pj') {
        matchModalidade = item.ticket >= 700 || item.categoria === 'Administração & Finanças'
      }

      const query = busca.trim().toLowerCase()
      const matchBusca =
        !query ||
        item.nome.toLowerCase().includes(query) ||
        item.descricao.toLowerCase().includes(query) ||
        item.ferramentas.toLowerCase().includes(query) ||
        item.nicho.toLowerCase().includes(query) ||
        item.categoria.toLowerCase().includes(query) ||
        item.trilhaSugerida.toLowerCase().includes(query)

      return matchCategoria && matchModalidade && matchBusca
    })
  }, [busca, categoriaAtiva, modalidade])

  return (
    <div className="min-h-screen bg-[#faf8ff] text-slate-900 selection:bg-violet-600 selection:text-white font-sans">
      {/* Header Público */}
      <header className="sticky top-0 z-50 border-b border-violet-100/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <BrandLogo variant="responsive" size="md" interactive={true} />
            <span className="hidden lg:block text-[10px] font-bold text-muted-foreground -mt-4 tracking-wide border-l pl-2.5">
              107+ Carreiras Criativas
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-600">
            <Link to="/carreiras-criativas" className="hover:text-violet-600 transition">
              Carreiras Criativas (Início)
            </Link>
            <Link
              to="/explorar-carreiras"
              className="text-violet-700 font-black border-b-2 border-violet-600 pb-0.5"
            >
              Explorar Profissões
            </Link>
            <Link to="/quiz-carreira" className="hover:text-violet-600 transition">
              Quiz de Carreira
            </Link>
            <Link to="/catalogo" className="hover:text-violet-600 transition">
              Cursos
            </Link>
            <Link to="/comunidade/feed" className="hover:text-violet-600 transition">
              Comunidade
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/quiz-carreira">
              <Button
                size="sm"
                className="rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black shadow-xs gap-1.5"
              >
                <span>Fazer Quiz</span>
                <Sparkles className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Consultor de Carreiras, Trabalho & Empregos IA */}
        <section id="consultor-ia" className="pt-2">
          <CareerAiAdvisor />
        </section>

        {/* Banner Superior */}
        <div className="rounded-3xl bg-gradient-to-br from-violet-950 via-purple-900 to-indigo-950 p-6 sm:p-10 text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-bold text-violet-200">
              <Compass className="h-3.5 w-3.5 text-pink-400" />
              Catálogo Vocacional & Indústrias Criativas
            </span>
            <h1 className="text-2xl sm:text-4xl font-black font-display tracking-tight">
              Explorar Profissões Criativas & Digitais
            </h1>
            <p className="text-xs sm:text-sm text-violet-100/90 leading-relaxed font-medium">
              Conheça 107+ funções que movimentam os setores de Design, Tecnologia, Audiovisual,
              Games, Áudio, Moda e Marketing com salários estimados e trilhas formativas.
            </p>
          </div>
        </div>

        {/* Barra de Filtros e Busca */}
        <div className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por profissão, ferramenta (ex: Figma, Premiere, Python) ou nicho..."
                className="pl-10 h-11 rounded-2xl border-slate-200 text-xs bg-slate-50/50"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button
                variant={modalidade === 'todas' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setModalidade('todas')}
                className={`rounded-xl text-xs font-bold h-9 ${modalidade === 'todas' ? 'bg-violet-600 text-white' : ''}`}
              >
                Todas
              </Button>
              <Button
                variant={modalidade === 'remoto' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setModalidade('remoto')}
                className={`rounded-xl text-xs font-bold h-9 ${modalidade === 'remoto' ? 'bg-violet-600 text-white' : ''}`}
              >
                Remoto
              </Button>
              <Button
                variant={modalidade === 'freelancer' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setModalidade('freelancer')}
                className={`rounded-xl text-xs font-bold h-9 ${modalidade === 'freelancer' ? 'bg-violet-600 text-white' : ''}`}
              >
                Freelance
              </Button>
            </div>
          </div>

          {/* Categorias */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {categorias.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaAtiva(cat)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                  categoriaAtiva === cat
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-violet-50 text-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grade de Profissões */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 px-1">
            <span>
              Mostrando <strong>{profissoesFiltradas.length}</strong> de {PROFISSOES_DATA.length}{' '}
              profissões
            </span>
            {(busca || categoriaAtiva !== 'Todas' || modalidade !== 'todas') && (
              <button
                type="button"
                onClick={() => {
                  setBusca('')
                  setCategoriaAtiva('Todas')
                  setModalidade('todas')
                }}
                className="text-violet-600 hover:underline flex items-center gap-1"
              >
                <RotateCcw className="h-3 w-3" /> Limpar filtros
              </button>
            )}
          </div>

          {profissoesFiltradas.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-violet-200 bg-white p-12 text-center max-w-md mx-auto">
              <Compass className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-700">Nenhuma profissão encontrada.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Tente ajustar seus termos de busca.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {profissoesFiltradas.map((item) => (
                <div
                  key={item.id}
                  className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge
                        variant="secondary"
                        className="text-[10px] bg-violet-50 text-violet-700 border-violet-200"
                      >
                        {item.categoria}
                      </Badge>
                      <span className="text-[11px] font-black text-emerald-600">
                        R$ {item.ticket} / projeto
                      </span>
                    </div>

                    <h3 className="text-base font-black text-violet-950 mt-1">{item.nome}</h3>
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {item.descricao}
                    </p>

                    <div className="mt-4 pt-3 border-t border-violet-100 space-y-1.5">
                      <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400">
                        Ferramentas principais
                      </span>
                      <p className="text-xs text-slate-700 font-medium line-clamp-1">
                        {item.ferramentas}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-violet-100 flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">
                      Trilha: <strong>{item.trilhaSugerida}</strong>
                    </span>
                    <Link to="/quiz-carreira">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="rounded-xl text-violet-700 hover:bg-violet-50 text-xs font-bold gap-1"
                      >
                        Avaliar Perfil <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
