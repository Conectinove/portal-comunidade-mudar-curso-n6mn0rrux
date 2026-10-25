// src/components/admin/marketing/MarketingKeywordsTab.tsx
import { useState } from 'react'
import { Target, Search, Plus, Trash2, TrendingUp, Sparkles, RefreshCw } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export interface TrackedKeywordItem {
  id: string
  kw: string
  pos: string
  posNum: number
  vol: string
  diff: 'Baixa' | 'Média' | 'Alta'
  pageTarget: string
  change: string
}

const INITIAL_KEYWORDS: TrackedKeywordItem[] = [
  {
    id: 'kw-1',
    kw: 'comunidade de cursos e debates',
    pos: '#1',
    posNum: 1,
    vol: '4.800/mês',
    diff: 'Baixa',
    pageTarget: '/comunidade/feed',
    change: '+3',
  },
  {
    id: 'kw-2',
    kw: 'feed de artigos mudarcurso',
    pos: '#1',
    posNum: 1,
    vol: '1.900/mês',
    diff: 'Baixa',
    pageTarget: '/comunidade/feed',
    change: '0',
  },
  {
    id: 'kw-3',
    kw: 'curso serpro presencial',
    pos: '#2',
    posNum: 2,
    vol: '1.400/mês',
    diff: 'Média',
    pageTarget: '/curso/serpro',
    change: '+1',
  },
  {
    id: 'kw-4',
    kw: 'redação nota 1000 curso',
    pos: '#3',
    posNum: 3,
    vol: '2.800/mês',
    diff: 'Baixa',
    pageTarget: '/catalogo',
    change: '+2',
  },
  {
    id: 'kw-5',
    kw: 'pacote office certificado',
    pos: '#4',
    posNum: 4,
    vol: '3.200/mês',
    diff: 'Alta',
    pageTarget: '/catalogo',
    change: '-1',
  },
  {
    id: 'kw-6',
    kw: 'teste vocacional 101 profissoes',
    pos: '#2',
    posNum: 2,
    vol: '5.100/mês',
    diff: 'Média',
    pageTarget: '/quiz-carreira',
    change: '+4',
  },
]

export function MarketingKeywordsTab() {
  const [keywords, setKeywords] = useState<TrackedKeywordItem[]>(INITIAL_KEYWORDS)
  const [newKw, setNewKw] = useState('')
  const [newTarget, setNewTarget] = useState('/comunidade/feed')
  const [newVol, setNewVol] = useState('1.500/mês')
  const [newDiff, setNewDiff] = useState<'Baixa' | 'Média' | 'Alta'>('Média')

  const handleAddKeyword = () => {
    if (!newKw.trim()) {
      toast.error('Informe a palavra-chave desejada.')
      return
    }

    const newItem: TrackedKeywordItem = {
      id: `kw-${Date.now()}`,
      kw: newKw.trim(),
      pos: '#5',
      posNum: 5,
      vol: newVol.trim() || '1.000/mês',
      diff: newDiff,
      pageTarget: newTarget.trim() || '/comunidade/feed',
      change: 'Novo',
    }

    setKeywords([newItem, ...keywords])
    setNewKw('')
    toast.success(`Palavra-chave "${newItem.kw}" adicionada ao monitoramento!`)
  }

  const handleDeleteKeyword = (id: string) => {
    setKeywords(keywords.filter((k) => k.id !== id))
    toast.success('Palavra-chave removida.')
  }

  return (
    <Card className="rounded-[20px] border-border shadow-sm">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <Target className="h-5 w-5 text-violet-600" />
              Monitoramento de Palavras-Chave & Rank Tracker
            </CardTitle>
            <CardDescription className="text-xs">
              Acompanhe a posição orgânica no Google com foco na página de divulgação do Feed e
              cursos.
            </CardDescription>
          </div>
          <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-mono text-xs font-bold self-start sm:self-auto">
            {keywords.length} monitoradas
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Adicionar nova palavra-chave */}
        <div className="rounded-2xl border border-border p-4 bg-muted/20 space-y-3">
          <span className="text-xs font-black text-foreground flex items-center gap-1.5">
            <Plus className="h-4 w-4 text-violet-600" /> Adicionar Palavra-Chave ao Monitoramento
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="sm:col-span-2">
              <Input
                placeholder="Ex: comunidade de tecnologia e estudos"
                value={newKw}
                onChange={(e) => setNewKw(e.target.value)}
                className="h-10 rounded-xl text-xs"
              />
            </div>
            <div>
              <Input
                placeholder="Rota alvo: /comunidade/feed"
                value={newTarget}
                onChange={(e) => setNewTarget(e.target.value)}
                className="h-10 rounded-xl text-xs font-mono"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={newDiff}
                onChange={(e) => setNewDiff(e.target.value as any)}
                className="h-10 rounded-xl border border-input bg-background px-3 text-xs font-bold"
              >
                <option value="Baixa">Dificuldade Baixa</option>
                <option value="Média">Dificuldade Média</option>
                <option value="Alta">Dificuldade Alta</option>
              </select>
              <Button
                onClick={handleAddKeyword}
                className="h-10 rounded-xl gradient-button text-white font-black text-xs px-4"
              >
                Adicionar
              </Button>
            </div>
          </div>
        </div>

        {/* Grade de Palavras-chave */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {keywords.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-2xl border border-border bg-card hover:border-violet-300 transition-all space-y-2 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <strong className="text-xs font-black text-foreground leading-snug">
                    {item.kw}
                  </strong>
                  <Badge
                    className={cn(
                      'font-mono text-xs font-black shrink-0',
                      item.posNum <= 3 ? 'bg-emerald-600 text-white' : 'bg-violet-600 text-white',
                    )}
                  >
                    {item.pos}
                  </Badge>
                </div>

                <div className="text-[11px] text-muted-foreground flex items-center justify-between">
                  <span>Vol: {item.vol}</span>
                  <span
                    className={cn(
                      'font-bold',
                      item.diff === 'Baixa'
                        ? 'text-emerald-600'
                        : item.diff === 'Média'
                          ? 'text-amber-600'
                          : 'text-rose-600',
                    )}
                  >
                    Dif: {item.diff}
                  </span>
                </div>

                <div className="pt-1 border-t text-[10px] font-mono text-violet-600 truncate">
                  Alvo: {item.pageTarget}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t">
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <TrendingUp className="h-3 w-3" /> Variação: {item.change}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteKeyword(item.id)}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
export default MarketingKeywordsTab
