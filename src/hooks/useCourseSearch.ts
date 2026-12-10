import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { formatBRL } from '@/lib/utils'
import type { CourseRecord, PostContentType } from '@/types/community'
import { detectTrackForCourse } from '@/components/classroom/StandardizeCatalogModal'
import {
  courseMatchesContentTypes,
  getCourseContentTypesFromLesson,
  unionContentTypes,
} from '@/lib/courseContentTypes'

/** Faixas de preço do filtro — derivadas dos preços reais dos cursos carregados. */
export interface PriceRange {
  id: string
  label: string
  test: (price: number) => boolean
}

export function buildPriceRanges(courses: CourseRecord[]): PriceRange[] {
  const prices = courses.map((c) => Number(c.price || 0))
  if (prices.length === 0) return []
  const max = Math.max(...prices)
  const ranges: PriceRange[] = [{ id: 'free', label: 'Gratuito', test: (p) => p === 0 }]
  if (max > 0) {
    ranges.push({ id: 'ate-100', label: 'Até R$ 100', test: (p) => p > 0 && p <= 100 })
    if (max > 100) {
      ranges.push({ id: '100-500', label: 'R$ 100 – R$ 500', test: (p) => p > 100 && p <= 500 })
    }
    if (max > 500) {
      ranges.push({ id: '500-mais', label: 'Acima de R$ 500', test: (p) => p > 500 })
    }
  }
  return ranges
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

/**
 * Busca por nome/descrição/instrutor + filtros combináveis (categoria e faixa de preço),
 * usando apenas campos reais da coleção courses (title, category, price, rating).
 */
export function useCourseSearch(courses: CourseRecord[]) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('todas')
  const [priceRangeId, setPriceRangeId] = useState('todas')
  const [onlyRated, setOnlyRated] = useState(false)
  // Chips de tipo de conteúdo (Tudo/Texto/Imagem/Vídeo/Enquete/Conquista/Curso) —
  // mesmo padrão do feed. Filtro 100% client-side (a cláusula 'texto' do PocketBase
  // era a fonte do 400 na 0.0.1013 — nunca filtrar server-side).
  const [contentTypes, setContentTypes] = useState<PostContentType[]>([])
  const [typesByCourse, setTypesByCourse] = useState<Record<string, PostContentType[]> | null>(null)

  // Deriva os tipos de cada curso a partir das aulas (classroom_lessons), por course_id.
  // 1 request por lote de 100 aulas; recalcula só quando a composição de cursos muda.
  useEffect(() => {
    const courseIds = courses.map((c) => c.id)
    if (courseIds.length === 0) {
      setTypesByCourse({})
      return
    }
    let cancelled = false
    const load = async () => {
      const acc: Record<string, PostContentType[]> = {}
      try {
        let page = 1
        for (;;) {
          const batch = await pb
            .collection('classroom_lessons')
            .getList<Record<string, unknown>>(page, 100, {
              filter: `course_id != ""`,
              fields: 'id,course_id,video_url,video_file,embeds,quiz_config,content_blocks',
              requestKey: null,
            })
          for (const lesson of batch.items) {
            const cid = String((lesson as { course_id?: string }).course_id || '')
            if (!cid || !courseIds.includes(cid)) continue
            acc[cid] = unionContentTypes(acc[cid], getCourseContentTypesFromLesson(lesson))
          }
          if (batch.items.length < 100 || page >= (batch.totalPages || 1)) break
          page += 1
        }
      } catch {
        // Sem permissão de list ou rede instável: mapa fica parcial/vazio e os chips
        // continuam passando tudo (courseMatchesContentTypes trata null/parcial).
      }
      if (!cancelled) setTypesByCourse(acc)
    }
    void load()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    courses
      .map((c) => c.id)
      .sort()
      .join(','),
  ])

  const categories = Array.from(
    new Set(courses.map((c) => (c.category || '').trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  const priceRanges = buildPriceRanges(courses)

  const filtered = courses.filter((course) => {
    // 1) Busca textual (nome, descrição e instrutor, sem acento)
    const q = normalize(query.trim())
    if (q) {
      const haystack = normalize(
        [course.title, course.description, course.instructor_name].filter(Boolean).join(' '),
      )
      if (!haystack.includes(q)) return false
    }
    // 2) Filtro por categoria real do schema
    if (category !== 'todas' && (course.category || '') !== category) return false
    // 3) Filtro por faixa de preço derivada dos cursos reais
    if (priceRangeId !== 'todas') {
      const range = priceRanges.find((r) => r.id === priceRangeId)
      if (!range || !range.test(Number(course.price || 0))) return false
    }
    // 4) Somente cursos avaliados (nota média > 0)
    if (onlyRated && !(typeof course.rating === 'number' && course.rating > 0)) return false
    // 5) Chips de tipo de conteúdo — client-side sobre o mapa derivado das aulas
    if (!courseMatchesContentTypes(course, contentTypes, typesByCourse)) return false
    return true
  })

  const hasActiveFilters =
    query.trim() !== '' ||
    category !== 'todas' ||
    priceRangeId !== 'todas' ||
    onlyRated ||
    contentTypes.length > 0

  const clearFilters = () => {
    setQuery('')
    setCategory('todas')
    setPriceRangeId('todas')
    setOnlyRated(false)
    setContentTypes([])
  }

  const toggleContentType = (type: PostContentType) => {
    setContentTypes((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type],
    )
  }

  return {
    query,
    setQuery,
    category,
    setCategory,
    priceRangeId,
    setPriceRangeId,
    onlyRated,
    setOnlyRated,
    contentTypes,
    toggleContentType,
    categories,
    priceRanges,
    filtered,
    hasActiveFilters,
    clearFilters,
  }
}

/** Nota média via expand de reviews? — não; média já vive em courses.rating (mantida pelo serviço de reviews). */
export function courseRatingLabel(course: CourseRecord): string | null {
  const rating = Number(course.rating || 0)
  return rating > 0 ? rating.toFixed(1).replace('.', ',') : null
}

export { formatBRL }
export const _pb = pb
