import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Briefcase,
  Search,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Award,
  Layers,
  GraduationCap,
  ExternalLink,
  ChevronRight,
  Filter,
} from 'lucide-react'
import { Surface, PageHeader, EmptyState } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  PROFISSOES_DATA,
  CATEGORIAS_PROFISSOES,
  type ProfissaoItem,
  type CategoriaProfissao,
} from '@/data/profissoesData'

export default function Carreiras() {
  const [busca, setBusca] = useState('')
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>('Todas')
  const [selectedProfissao, setSelectedProfissao] = useState<ProfissaoItem | null>(null)

  const categorias = ['Todas', ...CATEGORIAS_PROFISSOES]

  const profissoesFiltradas = useMemo(() => {
    return PROFISSOES_DATA.filter((item) => {
      const matchCategoria = categoriaAtiva === 'Todas' || item.categoria === categoriaAtiva
      const matchBusca =
        !busca.trim() ||
        item.nome.toLowerCase().includes(busca.toLowerCase()) ||
        item.descricao.toLowerCase().includes(busca.toLowerCase()) ||
        item.ferramentas.toLowerCase().includes(busca.toLowerCase()) ||
        item.nicho.toLowerCase().includes(busca.toLowerCase())

      return matchCategoria && matchBusca
    })
  }, [busca, categoriaAtiva])

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        eyebrow="101 Profissões Lucrativas"
        title="Guia de Carreiras & Profissões do Futuro"
        description="Explore o catálogo completo com 101 profissões lucrativas em 11 categorias de mercado pelo Método Conectinove. Encontre sua vocação, ferramentas essenciais e valores médios por serviço."
      />

      {/* Barra de Filtros e Busca */}
      <Surface className="p-4 sm:p-5 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por profissão, ferramenta ou nicho..."
              className="pl-10 h-11 rounded-2xl border-violet-200 dark:border-violet-800 bg-background text-xs font-medium focus-visible:ring-violet-500"
            />
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground">
            <Briefcase className="h-4 w-4 text-violet-600 dark:text-violet-400" />
            <span>
              Mostrando <strong className="text-foreground">{profissoesFiltradas.length}</strong> de{' '}
              {PROFISSOES_DATA.length} profissões
            </span>
          </div>
        </div>

        {/* Pílulas de Categorias (11 categorias) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
          {categorias.map((cat) => {
            const isActive = categoriaAtiva === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaAtiva(cat)}
                className={`whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs'
                    : 'bg-violet-50 text-violet-800 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 dark:hover:bg-violet-900/60'
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </Surface>

      {/* Grid de Profissões */}
      {profissoesFiltradas.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-6 w-6 text-violet-600" />}
          title="Nenhuma profissão encontrada"
          description="Tente ajustar os termos de busca ou selecione outra categoria."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setBusca('')
                setCategoriaAtiva('Todas')
              }}
              className="rounded-2xl border-violet-300 text-violet-700 dark:border-violet-700 dark:text-violet-300 text-xs font-bold"
            >
              Limpar Filtros
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {profissoesFiltradas.map((item) => (
            <Surface
              key={item.id}
              className="p-5 rounded-3xl border border-violet-100/90 dark:border-violet-900/40 flex flex-col justify-between hover:border-violet-300 dark:hover:border-violet-700 transition shadow-2xs group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 text-[10px] font-extrabold uppercase tracking-wide border-0">
                    {item.categoria}
                  </Badge>
                  <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg">
                    R$ {item.ticket}
                    <small className="font-normal text-[10px] text-muted-foreground ml-0.5">
                      médio
                    </small>
                  </span>
                </div>

                <div>
                  <h3 className="font-black text-base text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                    {item.nome}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                    {item.descricao}
                  </p>
                </div>

                <div className="pt-2 border-t border-violet-100/60 dark:border-violet-900/30 space-y-1.5 text-[11px]">
                  <div>
                    <span className="font-bold text-foreground">🛠 Ferramentas: </span>
                    <span className="text-muted-foreground">{item.ferramentas}</span>
                  </div>
                  <div>
                    <span className="font-bold text-foreground">🎯 Nicho: </span>
                    <span className="text-muted-foreground">{item.nicho}</span>
                  </div>
                  <div>
                    <span className="font-bold text-foreground">📚 Trilha Recomendada: </span>
                    <span className="text-violet-600 dark:text-violet-400 font-semibold">
                      {item.trilhaSugerida}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-4 mt-3 flex items-center justify-between gap-2">
                <Link
                  to="/comunidade/sala-de-aula"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Estudar na Sala</span>
                </Link>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedProfissao(item)}
                  className="rounded-xl border-violet-200 text-violet-700 dark:border-violet-800 dark:text-violet-300 text-[11px] font-bold h-7 px-2.5 gap-1"
                >
                  Detalhes
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {/* Modal de Detalhes da Profissão */}
      {selectedProfissao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <Surface className="w-full max-w-lg rounded-3xl border border-violet-200 dark:border-violet-800 p-6 shadow-2xl space-y-5 bg-background">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge className="bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300 text-[10px] font-bold uppercase mb-1">
                  {selectedProfissao.categoria}
                </Badge>
                <h3 className="text-lg font-black text-foreground">{selectedProfissao.nome}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfissao(null)}
                className="h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-900/60 flex items-center justify-center text-violet-700 dark:text-violet-300 font-bold hover:opacity-80 transition"
              >
                ✕
              </button>
            </div>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {selectedProfissao.descricao}
            </p>

            <div className="p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/50 space-y-2 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-violet-200/50 dark:border-violet-900/50">
                <span className="font-bold text-foreground">Ticket Médio Estimado:</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-black text-sm">
                  R$ {selectedProfissao.ticket},00
                </span>
              </div>
              <div>
                <span className="font-bold text-foreground block">Ferramentas Essenciais:</span>
                <span className="text-muted-foreground">{selectedProfissao.ferramentas}</span>
              </div>
              <div>
                <span className="font-bold text-foreground block">Público / Nicho de Atuação:</span>
                <span className="text-muted-foreground">{selectedProfissao.nicho}</span>
              </div>
              <div>
                <span className="font-bold text-foreground block">
                  Trilha de Formação Recomendada:
                </span>
                <span className="text-violet-700 dark:text-violet-300 font-bold">
                  {selectedProfissao.trilhaSugerida} (Método Conectinove)
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedProfissao(null)}
                className="rounded-xl text-xs font-bold"
              >
                Fechar
              </Button>
              <Link to="/comunidade/sala-de-aula">
                <Button
                  type="button"
                  className="gradient-button rounded-xl text-xs font-black gap-1.5"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  Ir para Sala de Aula
                </Button>
              </Link>
            </div>
          </Surface>
        </div>
      )}
    </div>
  )
}
