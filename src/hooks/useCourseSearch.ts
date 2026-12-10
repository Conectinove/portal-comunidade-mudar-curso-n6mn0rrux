import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { formatBRL } from '@/lib/utils'
import type { CourseRecord } from '@/types/community'
import { detectTrackForCourse } from '@/components/classroom/StandardizeCatalogModal'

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
    return true
  })

  const hasActiveFilters =
    query.trim() !== '' || category !== 'todas' || priceRangeId !== 'todas' || onlyRated

  const clearFilters = () => {
    setQuery('')
    setCategory('todas')
    setPriceRangeId('todas')
    setOnlyRated(false)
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
