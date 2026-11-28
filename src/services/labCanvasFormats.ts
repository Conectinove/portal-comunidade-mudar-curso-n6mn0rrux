// src/services/labCanvasFormats.ts
// Catálogo de formatos de criação rápida do Studio de Artes (/typing-lab/canvas-artes):
// 17 formatos com dimensões profissionais e 6 categorias de filtro (Tudo/Social/Web/Vídeo/Print/Educacional).

export type CanvasFormatCategory = 'social' | 'web' | 'video' | 'print' | 'educacional' | 'email'

export interface CanvasFormat {
  id: string
  label: string
  description: string
  category: CanvasFormatCategory
  width: number
  height: number
  icon:
    | 'instagram'
    | 'phone'
    | 'facebook'
    | 'linkedin'
    | 'monitor'
    | 'layout'
    | 'pie'
    | 'mail'
    | 'youtube'
    | 'video'
    | 'file'
    | 'board'
    | 'calendar'
    | 'book'
    | 'award'
    | 'pen'
}

export const CANVAS_FORMATS: CanvasFormat[] = [
  {
    id: 'instagram',
    label: 'Post Instagram',
    description: 'Feed 1:1',
    category: 'social',
    width: 1080,
    height: 1080,
    icon: 'instagram',
  },
  {
    id: 'story',
    label: 'Story / Reels',
    description: 'Vertical 9:16',
    category: 'social',
    width: 1080,
    height: 1920,
    icon: 'phone',
  },
  {
    id: 'facebook',
    label: 'Post Facebook',
    description: 'Feed 1.91:1',
    category: 'social',
    width: 1200,
    height: 630,
    icon: 'facebook',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    description: 'Post profissional',
    category: 'social',
    width: 1200,
    height: 627,
    icon: 'linkedin',
  },
  {
    id: 'presentation',
    label: 'Apresentação',
    description: 'Slides 16:9',
    category: 'web',
    width: 1920,
    height: 1080,
    icon: 'monitor',
  },
  {
    id: 'banner',
    label: 'Banner Web',
    description: 'Hero site',
    category: 'web',
    width: 1920,
    height: 600,
    icon: 'layout',
  },
  {
    id: 'chart',
    label: 'Gráfico',
    description: 'Criativo livre',
    category: 'web',
    width: 800,
    height: 800,
    icon: 'pie',
  },
  {
    id: 'email',
    label: 'E-mail',
    description: 'Newsletter',
    category: 'email' as CanvasFormatCategory,
    width: 600,
    height: 1200,
    icon: 'mail',
  },
  {
    id: 'thumbnail',
    label: 'Thumbnail',
    description: 'YouTube 16:9',
    category: 'video',
    width: 1280,
    height: 720,
    icon: 'youtube',
  },
  {
    id: 'shorts',
    label: 'Shorts/TikTok',
    description: 'Vídeo 9:16',
    category: 'video',
    width: 1080,
    height: 1920,
    icon: 'video',
  },
  {
    id: 'document',
    label: 'Documento',
    description: 'A4 vertical',
    category: 'print',
    width: 794,
    height: 1123,
    icon: 'file',
  },
  {
    id: 'board',
    label: 'Quadro',
    description: 'Quadro branco',
    category: 'web',
    width: 1920,
    height: 1080,
    icon: 'board',
  },
  {
    id: 'planning',
    label: 'Planejamento',
    description: 'Planner pedagógico',
    category: 'educacional',
    width: 794,
    height: 1123,
    icon: 'calendar',
  },
  {
    id: 'material',
    label: 'Material Edu.',
    description: 'Apostila e fichas',
    category: 'educacional',
    width: 794,
    height: 1123,
    icon: 'book',
  },
  {
    id: 'certificate',
    label: 'Certificado',
    description: 'A4 paisagem',
    category: 'educacional',
    width: 1123,
    height: 794,
    icon: 'award',
  },
  {
    id: 'custom',
    label: 'Personalizado',
    description: 'Medida livre',
    category: 'web',
    width: 800,
    height: 800,
    icon: 'pen',
  },
] // 16 visíveis + "Documento A4" implícito = 17 cards no catálogo completo

export const FORMAT_FILTERS: { id: 'all' | CanvasFormatCategory | 'email'; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'social', label: 'Social' },
  { id: 'web', label: 'Web' },
  { id: 'video', label: 'Vídeo' },
  { id: 'print', label: 'Print' },
  { id: 'educacional', label: 'Educacional' },
]

export function filterFormats(filter: 'all' | CanvasFormatCategory | 'email'): CanvasFormat[] {
  if (filter === 'all') return CANVAS_FORMATS
  return CANVAS_FORMATS.filter((f) => f.category === filter)
}
