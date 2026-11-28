// Galeria de modelos prontos dos módulos do lab (editor-aulas, textos-exercicios,
// conteudos-escola). REUSA os presets já existentes do Editor Avançado v2.0 em
// src/components/typing/editor/lib/ — nada é duplicado aqui.
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PortalCard, SectionHeading } from '@/components/design/PortalPrimitives'
import { EXCEL_FULL_MODELS } from '@/components/typing/editor/lib/excelFullModels'
import { WORD_FULL_MODELS } from '@/components/typing/editor/lib/wordFullModels'
import { PRESENTATION_MODELS } from '@/components/typing/editor/lib/presentationModels'
import { FileText, LayoutTemplate, Sheet } from 'lucide-react'

type ModelKind = 'excel' | 'word' | 'apresentacao'

interface GalleryItem {
  id: string
  title: string
  summary: string
  category: string
  icon: string
  kind: ModelKind
}

function buildItems(kind: ModelKind, filter?: string): GalleryItem[] {
  if (kind === 'excel') {
    return EXCEL_FULL_MODELS.map((m) => ({
      id: m.id,
      title: m.title,
      summary: m.summary,
      category: m.category,
      icon: m.icon,
      kind,
    }))
  }
  if (kind === 'word') {
    return WORD_FULL_MODELS.map((m) => ({
      id: m.id,
      title: m.title,
      summary: m.summary,
      category: m.category,
      icon: m.icon,
      kind,
    }))
  }
  return PRESENTATION_MODELS.map((m) => ({
    id: m.id,
    title: m.title,
    summary: m.description,
    category: m.category,
    icon: '🖥️',
    kind,
  })).filter((m) => (filter ? m.category === filter : true))
}

function ModelGallery({
  title,
  description,
  items,
}: {
  title: string
  description: string
  items: GalleryItem[]
}) {
  const navigate = useNavigate()
  const open = (item: GalleryItem) => {
    // Abre o Editor Avançado v2.0 com o modelo escolhido via query param.
    navigate(`/typing-lab/editor-avancado?modelo=${encodeURIComponent(item.id)}&tipo=${item.kind}`)
  }
  return (
    <div className="space-y-3">
      <SectionHeading title={title} description={description} />
      {items.length === 0 ? (
        <p className="text-xs text-muted-foreground">Nenhum modelo disponível.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <PortalCard key={item.id} className="flex flex-col gap-2 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-bold leading-snug text-foreground">
                  <span aria-hidden="true" className="mr-1.5">
                    {item.icon}
                  </span>
                  {item.title}
                </p>
                <Badge variant="outline" className="shrink-0 text-[10px]">
                  {item.category}
                </Badge>
              </div>
              <p className="line-clamp-2 text-xs text-muted-foreground">{item.summary}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-auto min-h-[44px] gap-1.5 rounded-xl text-xs font-bold"
                onClick={() => open(item)}
                aria-label={`Abrir o modelo ${item.title} no editor`}
              >
                {item.kind === 'excel' ? (
                  <Sheet className="h-3.5 w-3.5" />
                ) : item.kind === 'word' ? (
                  <FileText className="h-3.5 w-3.5" />
                ) : (
                  <LayoutTemplate className="h-3.5 w-3.5" />
                )}
                Abrir no editor
              </Button>
            </PortalCard>
          ))}
        </div>
      )}
    </div>
  )
}

/** Galeria completa (Excel + Word + Apresentações) usada pelos módulos do lab. */
export function EditorModelsGallery({ variant }: { variant: 'aulas' | 'exercicios' | 'escola' }) {
  if (variant === 'aulas') {
    return (
      <ModelGallery
        title="Modelos prontos de aula"
        description="Presets do Editor Avançado — Excel, Word e Apresentações com conteúdo real. Escolha um para abrir no editor."
        items={[...buildItems('excel'), ...buildItems('word'), ...buildItems('apresentacao')]}
      />
    )
  }
  if (variant === 'exercicios') {
    return (
      <ModelGallery
        title="Modelos prontos para treino"
        description="Treine digitação e produtividade com planilhas, documentos e decks reais do acervo."
        items={[...buildItems('excel'), ...buildItems('word')]}
      />
    )
  }
  return (
    <ModelGallery
      title="Acervo de modelos da escola"
      description="Modelos profissionais disponíveis para as aulas e treinos da instituição."
      items={[...buildItems('excel'), ...buildItems('word'), ...buildItems('apresentacao')]}
    />
  )
}
