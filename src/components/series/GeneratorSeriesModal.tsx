import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sparkles, Loader2 } from 'lucide-react'
import { GenerateSeriesAiParams, CreateThematicSeriesPayload } from '@/types/thematicSeries'
import { generateLocalSeriesSkeleton, createThematicSeries } from '@/services/thematicSeries'
import { toast } from 'sonner'
import { ThematicSeriesRecord } from '@/types/thematicSeries'

interface GeneratorSeriesModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onGenerated: (series: ThematicSeriesRecord) => void
}

const PRESET_CHIPS = [
  { label: 'Trilha para iniciante', theme: 'Trilha para iniciante em Tecnologia 2026' },
  { label: 'Guia definitivo', theme: 'Guia definitivo de Transição de Carreira' },
  { label: 'Estudo de caso', theme: 'Estudo de caso: Como profissionais dobram a renda com IA' },
  { label: 'Newsletter semanal', theme: 'Newsletter semanal: Tendências de Trabalho e Futuro' },
]

export function GeneratorSeriesModal({
  open,
  onOpenChange,
  onGenerated,
}: GeneratorSeriesModalProps) {
  const [theme, setTheme] = useState('')
  const [targetAudience, setTargetAudience] = useState(
    'profissionais brasileiros em transição de carreira',
  )
  const [tone, setTone] = useState('direto e inspirador')
  const [level, setLevel] = useState('todos')
  const [category, setCategory] = useState('tendencias')
  const [articlesCount, setArticlesCount] = useState<number>(5)
  const [loading, setLoading] = useState(false)

  const handleApplyPreset = (presetTheme: string) => {
    setTheme(presetTheme)
  }

  const handleGenerate = async () => {
    if (!theme.trim()) {
      toast.error('Informe o tema da série.')
      return
    }

    try {
      setLoading(true)
      const params: GenerateSeriesAiParams = {
        theme: theme.trim(),
        targetAudience: targetAudience.trim(),
        tone: tone.trim(),
        level,
        category,
        articlesCount: Number(articlesCount) || 5,
      }

      // 1. Gera esqueleto inteligente local com artigos coerentes
      const skeleton = generateLocalSeriesSkeleton(params)

      // 2. Persiste imediatamente no PocketBase
      const payload: CreateThematicSeriesPayload = {
        title: skeleton.title,
        subtitle: skeleton.subtitle,
        badge: skeleton.badge,
        icon: skeleton.icon,
        category: skeleton.category,
        level: skeleton.level,
        gradient: skeleton.gradient,
        featured: skeleton.featured,
        articles: skeleton.articles,
        cta: skeleton.cta,
        published: true,
      }

      const created = await createThematicSeries(payload)
      toast.success('Série gerada com sucesso! Ajuste os detalhes na Edição Avançada.')
      onGenerated(created)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
      toast.error('Erro ao gerar série temática.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-w-[95vw] rounded-2xl p-6 sm:p-7 border-purple-100 dark:border-purple-950/60 shadow-2xl">
        <DialogHeader className="text-left space-y-1.5 pb-2">
          <DialogTitle className="flex items-center gap-2 text-xl font-black text-slate-900 dark:text-slate-50">
            <span className="text-purple-600 text-2xl">🧬</span>
            <span>Gerador de Séries Temáticas</span>
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Crie uma coleção curada de artigos com um prompt de tema. Você pode editar tudo depois.
          </DialogDescription>
        </DialogHeader>

        {/* Chips de preset */}
        <div className="flex flex-wrap gap-2 pt-1 pb-2">
          {PRESET_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => handleApplyPreset(chip.theme)}
              className="rounded-full border border-purple-300 dark:border-purple-700/60 bg-purple-50/50 hover:bg-purple-100/80 dark:bg-purple-950/30 dark:hover:bg-purple-900/40 px-3.5 py-1 text-xs font-semibold text-purple-700 dark:text-purple-300 transition-colors"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Formulário */}
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label
              htmlFor="series-theme"
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Tema da série
            </Label>
            <Input
              id="series-theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="Ex.: Transição para tech em 2026"
              className="rounded-xl border-slate-200 dark:border-slate-800 h-11 text-sm shadow-xs focus-visible:ring-purple-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label
                htmlFor="series-audience"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Público-alvo
              </Label>
              <Input
                id="series-audience"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs focus-visible:ring-purple-500"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="series-tone"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Tom
              </Label>
              <Input
                id="series-tone"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs focus-visible:ring-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label
                htmlFor="series-level"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Nível
              </Label>
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger
                  id="series-level"
                  className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs"
                >
                  <SelectValue placeholder="Selecione o nível" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os níveis</SelectItem>
                  <SelectItem value="iniciante">Iniciante</SelectItem>
                  <SelectItem value="intermediario">Intermediário</SelectItem>
                  <SelectItem value="avancado">Avançado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="series-category"
                className="text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Categoria do blog
              </Label>
              <Input
                id="series-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="tendencias"
                className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs focus-visible:ring-purple-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="series-articles-count"
              className="text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              Nº de artigos ({articlesCount})
            </Label>
            <Input
              id="series-articles-count"
              type="number"
              min={2}
              max={10}
              value={articlesCount}
              onChange={(e) => setArticlesCount(Number(e.target.value))}
              className="rounded-xl border-slate-200 dark:border-slate-800 h-10 text-xs shadow-xs w-28 focus-visible:ring-purple-500"
            />
          </div>
        </div>

        {/* Botão de ação */}
        <div className="pt-3">
          <Button
            type="button"
            disabled={loading || !theme.trim()}
            onClick={handleGenerate}
            className="w-full sm:w-auto rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold h-11 px-6 shadow-md shadow-purple-500/20 gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gerando artigos da série...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>✨ Gerar série</span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
