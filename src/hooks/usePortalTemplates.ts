import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import {
  type CatalogCourseInput,
  type CatalogCourseRecord,
  SlugConflictError,
  createCatalogCourse,
  deleteCatalogCourse,
  duplicateCatalogCourse,
  listCatalogCourses,
  reorderCatalogCourses,
  updateCatalogCourse,
} from '@/services/catalogAdmin'
import { toast } from 'sonner'

export const SHARED_TEMPLATE_SCOPES = ['shared', 'ctlabs', 'typing-lab', 'lab-aulas'] as const
export type SharedTemplateScope = (typeof SHARED_TEMPLATE_SCOPES)[number]

export interface PortalTemplateRecord {
  id: string
  name: string
  scope: string
  is_public: boolean
  config: Record<string, unknown> | string | null
  use_count?: number
  created?: string
  updated?: string
  [key: string]: unknown
}

export function isSharedTemplateScope(value: string): value is SharedTemplateScope {
  return (SHARED_TEMPLATE_SCOPES as readonly string[]).includes(value)
}

/**
 * Hook de templates do portal (CtLabs + compartilhados).
 * Usado pelo AdvancedEditorDrawer (CtLabs) e pelo SharedTemplatesDrawer
 * (/typing-lab e Lab Aulas) — mesma coleção `ctlabs_portal_templates`,
 * filtrando por scope IN ('shared','ctlabs','typing-lab','lab-aulas').
 */
export function usePortalTemplates(scope: SharedTemplateScope = 'ctlabs') {
  const [templates, setTemplates] = useState<PortalTemplateRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const requestRef = useRef(0)

  const refresh = useCallback(async () => {
    const myRequest = ++requestRef.current
    setIsLoading(true)
    setError(null)
    try {
      const scopeFilter = SHARED_TEMPLATE_SCOPES.map((s) => `scope = "${s}"`).join(' || ')
      const records = await pb
        .collection('ctlabs_portal_templates')
        .getFullList<PortalTemplateRecord>({
          filter: scopeFilter,
          sort: '-created',
          requestKey: null,
        })
      if (requestRef.current === myRequest) setTemplates(records)
    } catch {
      // Coleção ainda não existe ou leitura falhou — galeria vazia (fallback local).
      if (requestRef.current === myRequest) {
        setTemplates([])
        setError('Galeria compartilhada indisponível — usando modelos locais.')
      }
    } finally {
      if (requestRef.current === myRequest) setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    return () => {
      requestRef.current++
    }
  }, [refresh])

  const saveTemplate = useCallback(
    async (input: {
      id?: string
      name: string
      scope?: string
      config: Record<string, unknown>
    }) => {
      const payload = {
        name: input.name,
        scope: input.scope || scope,
        is_public: true,
        config: input.config,
      }
      if (input.id) {
        await pb
          .collection('ctlabs_portal_templates')
          .update(input.id, payload, { requestKey: null })
      } else {
        await pb.collection('ctlabs_portal_templates').create(payload, { requestKey: null })
      }
      await refresh()
    },
    [scope, refresh],
  )

  const deleteTemplate = useCallback(
    async (id: string) => {
      await pb.collection('ctlabs_portal_templates').delete(id, { requestKey: null })
      await refresh()
    },
    [refresh],
  )

  const duplicateTemplate = useCallback(
    async (template: PortalTemplateRecord): Promise<PortalTemplateRecord> => {
      const baseName = `${template.name || 'Modelo'} (cópia)`
      // slug único para a cópia (reuso do slugifyTemplate do próprio hook)
      const baseSlug = slugifyTemplate(baseName) || `modelo-${Date.now()}`
      let slug = baseSlug
      let attempt = 1
      // índice único de slug na coleção: se conflitar, usa -copia, -copia-2, -3…
      while (attempt < 50) {
        try {
          const found = await pb.collection('ctlabs_portal_templates').getList(1, 1, {
            filter: `slug = "${slug}"`,
            requestKey: null,
          })
          if (found.items.length === 0) break
          slug = `${baseSlug}-${attempt + 1}`
          attempt++
        } catch {
          // campo slug pode não existir na base — segue com o slug base
          break
        }
      }

      const payload: Record<string, unknown> = {
        name: baseName,
        scope: template.scope || scope,
        is_public: false,
        config: template.config ?? {},
      }
      if (template.slug || slug !== baseSlug) payload.slug = slug

      const clone = await pb
        .collection('ctlabs_portal_templates')
        .create<PortalTemplateRecord>(payload, { requestKey: null })
      await refresh()
      return clone
    },
    [scope, refresh],
  )

  const shared = useMemo(
    () => templates.filter((t) => t.scope === 'shared' || t.scope === scope),
    [templates, scope],
  )

  return {
    templates,
    shared,
    isLoading,
    error,
    refresh,
    saveTemplate,
    deleteTemplate,
    duplicateTemplate,
  }
}

export function slugifyTemplate(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

/** Preferência local por portal (scope) — grava em localStorage e devolve o config aplicado. */
export function usePortalTemplateApply(scope: SharedTemplateScope) {
  const storageKey = `portal_template_pref:${scope}`

  const getStored = useCallback((): PortalTemplateRecord | null => {
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? (JSON.parse(raw) as PortalTemplateRecord) : null
    } catch {
      return null
    }
  }, [storageKey])

  const applyTemplate = useCallback(
    (template: PortalTemplateRecord, onApply?: (config: Record<string, unknown>) => void) => {
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ ...template, appliedAt: new Date().toISOString() }),
        )
      } catch {
        /* localStorage indisponível — segue sem persistir a preferência */
      }
      let config: Record<string, unknown> = {}
      if (typeof template.config === 'string') {
        try {
          config = JSON.parse(template.config) as Record<string, unknown>
        } catch {
          config = {}
        }
      } else if (template.config && typeof template.config === 'object') {
        config = template.config as Record<string, unknown>
      }
      onApply?.(config)
      toast.success(`Modelo "${template.name}" aplicado ao portal.`)
    },
    [storageKey],
  )

  const clearTemplate = useCallback(() => {
    try {
      localStorage.removeItem(storageKey)
    } catch {
      /* noop */
    }
  }, [storageKey])

  return { getStored, applyTemplate, clearTemplate }
}

export type CatalogAdminState = {
  courses: CatalogCourseRecord[]
  isLoading: boolean
  error: string | null
  refresh: () => Promise<void>
  create: (input: CatalogCourseInput) => Promise<void>
  update: (id: string, input: Partial<CatalogCourseInput>) => Promise<void>
  duplicate: (
    course: CatalogCourseRecord,
    opts?: { force?: boolean; candidateSlug?: string },
  ) => Promise<void>
  remove: (course: CatalogCourseRecord) => Promise<{ soft: boolean }>
  reorder: (orderedIds: string[]) => Promise<void>
}

/** Hook admin do Catálogo: list + create + update + duplicate + delete + reorder (otimista). */
export function useCatalogAdmin(): CatalogAdminState {
  const [courses, setCourses] = useState<CatalogCourseRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const list = await listCatalogCourses()
      setCourses(list)
    } catch {
      setError('Não foi possível carregar os cursos do catálogo.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const create = useCallback(async (input: CatalogCourseInput) => {
    const created = await createCatalogCourse(input)
    setCourses((prev) => [...prev, created])
    toast.success(`Curso "${created.title}" criado no catálogo!`)
  }, [])

  const update = useCallback(
    async (id: string, input: Partial<CatalogCourseInput>) => {
      // Otimista: aplica local e reverte se o backend recusar
      setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...input } : c)))
      try {
        const updated = await updateCatalogCourse(id, input)
        setCourses((prev) => prev.map((c) => (c.id === id ? updated : c)))
        toast.success('Curso atualizado com sucesso!')
      } catch (err) {
        if (err instanceof SlugConflictError) throw err
        await refresh()
        throw err
      }
    },
    [refresh],
  )

  const duplicate = useCallback(
    async (course: CatalogCourseRecord, opts?: { force?: boolean; candidateSlug?: string }) => {
      const clone = await duplicateCatalogCourse(course, opts)
      setCourses((prev) => [...prev, clone])
      toast.success(`Curso "${clone.title}" duplicado com sucesso!`)
    },
    [],
  )

  const remove = useCallback(async (course: CatalogCourseRecord) => {
    const result = await deleteCatalogCourse(course)
    setCourses((prev) => prev.filter((c) => c.id !== course.id))
    toast.success(
      result.soft
        ? `Curso "${course.title}" ocultado do catálogo (soft-delete).`
        : `Curso "${course.title}" excluído do catálogo.`,
    )
    return result
  }, [])

  const reorder = useCallback(async (orderedIds: string[]) => {
    // Otimista: reordena local, persiste e avisa em caso de erro
    const index = new Map(orderedIds.map((id, i) => [id, i + 1]))
    setCourses((prev) =>
      [...prev].sort((a, b) => (index.get(a.id) ?? 9999) - (index.get(b.id) ?? 9999)),
    )
    try {
      await reorderCatalogCourses(orderedIds)
    } catch {
      toast.error('Não foi possível salvar a nova ordem. Recarregue e tente novamente.')
    }
  }, [])

  return { courses, isLoading, error, refresh, create, update, duplicate, remove, reorder }
}
