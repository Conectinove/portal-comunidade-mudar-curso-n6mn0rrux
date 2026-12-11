import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ExternalLink,
  GraduationCap,
  Map as MapIcon,
  LayoutTemplate,
  Dumbbell,
  FileText,
  Layers,
  Loader2,
  RefreshCcw,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EmptyState, SectionHeading } from '@/components/design/PortalPrimitives'
import { CARD_BASE, FOCUS_RING, TRANSITION } from '@/lib/designTokens'
import type { CourseRecord, ClassroomLessonRecord } from '@/types/community'
import type { LandingPageRecord } from '@/types/landingPages'
import type { PortalCustomPage } from '@/services/portalCustomPagesService'
import { listPublishedPortalCustomPages } from '@/services/portalCustomPagesService'
import { listLabCustomPages, type LabCustomPageRecord } from '@/services/labCustomPagesService'

/**
 * Mapa do Portal (FRENTE 5) — visão de conexões do portal com dados REAIS:
 * cursos, aulas por curso, landings (rascunhos e publicadas), páginas
 * personalizadas (/paginas/:slug) e páginas do Typing Lab. Cada linha é um
 * link funcional para o destino real da rota (App.tsx).
 */

interface ConnectionRow {
  key: string
  icon: React.ReactNode
  title: string
  statusLabel?: string
  isDraft?: boolean
  /** Link principal (destino real). */
  to: string
  /** Rótulo do link principal. */
  linkLabel: string
  /** Ação secundária opcional (ex.: editar no wizard). */
  secondaryTo?: string
  secondaryLabel?: string
}

function RowLink({ row }: { row: ConnectionRow }) {
  return (
    <li
      className={`${CARD_BASE} flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between`}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
          {row.icon}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-bold text-foreground">{row.title}</span>
          <span className="block text-[11px] font-medium text-muted-foreground">
            {row.statusLabel || row.to}
          </span>
        </span>
        {row.isDraft && (
          <Badge variant="secondary" className="shrink-0 text-[10px]">
            rascunho
          </Badge>
        )}
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        <Link
          to={row.to}
          className={`${TRANSITION} inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/5 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10 ${FOCUS_RING}`}
        >
          {row.linkLabel}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </Link>
        {row.secondaryTo && (
          <Link
            to={row.secondaryTo}
            className={`${TRANSITION} inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-muted ${FOCUS_RING}`}
          >
            {row.secondaryLabel}
          </Link>
        )}
      </span>
    </li>
  )
}

function SectionBlock({
  title,
  description,
  rows,
  isLoading,
  emptyTitle,
  emptyDescription,
}: {
  title: string
  description: string
  rows: ConnectionRow[]
  isLoading: boolean
  emptyTitle: string
  emptyDescription: string
}) {
  return (
    <div className="space-y-2">
      <SectionHeading title={title} description={description} />
      {isLoading ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Carregando…
        </p>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Layers className="h-5 w-5" />}
          title={emptyTitle}
          description={emptyDescription}
          className="border-dashed"
        />
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <RowLink key={row.key} row={row} />
          ))}
        </ul>
      )}
    </div>
  )
}

export function PortalConnectionMap() {
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [lessonsByCourse, setLessonsByCourse] = useState<Record<string, ClassroomLessonRecord[]>>(
    {},
  )
  const [landings, setLandings] = useState<LandingPageRecord[]>([])
  const [customPages, setCustomPages] = useState<PortalCustomPage[]>([])
  const [labPages, setLabPages] = useState<LabCustomPageRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)

    const coursesP = pb
      .collection('courses')
      .getFullList<CourseRecord>({
        sort: '-created',
        fields: 'id,title,slug,is_published',
        requestKey: null,
      })
      .catch(() => [] as CourseRecord[])

    const landingsP = pb
      .collection('landing_pages')
      .getFullList<LandingPageRecord>({
        sort: '-created',
        fields: 'id,nome,slug,status,curso_id',
        requestKey: null,
      })
      .catch(() => [] as LandingPageRecord[])

    const pagesP = listPublishedPortalCustomPages().catch(() => [] as PortalCustomPage[])
    const labP = listLabCustomPages(false).catch(() => [] as LabCustomPageRecord[])

    void Promise.all([coursesP, landingsP, pagesP, labP])
      .then(([courseRows, landingRows, pageRows, labRows]) => {
        if (cancelled) return
        setCourses(courseRows)
        setLandings(landingRows)
        setCustomPages(pageRows)
        setLabPages(labRows)

        // Aulas por curso — 1 consulta geral (barata) agrupada no cliente.
        return pb
          .collection('classroom_lessons')
          .getFullList<ClassroomLessonRecord>({
            fields: 'id,title,course_id,published',
            requestKey: null,
          })
          .then((allLessons) => {
            if (cancelled) return
            const grouped: Record<string, ClassroomLessonRecord[]> = {}
            for (const l of allLessons) {
              if (!l.course_id) continue
              ;(grouped[l.course_id] ||= []).push(l)
            }
            setLessonsByCourse(grouped)
          })
          .catch(() => {
            if (!cancelled) setLessonsByCourse({})
          })
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [reloadToken])

  const courseRows: ConnectionRow[] = courses.map((c) => {
    const lessonCount = (lessonsByCourse[c.id] || []).length
    return {
      key: `course-${c.id}`,
      icon: <GraduationCap className="h-4 w-4" aria-hidden="true" />,
      title: c.title || 'Curso sem título',
      statusLabel: `${lessonCount} ${lessonCount === 1 ? 'aula' : 'aulas'} · painel de edição avançada`,
      to: '/planos-e-cursos',
      linkLabel: 'Editar no painel',
      secondaryTo: `/curso/${c.id}`,
      secondaryLabel: 'Página do curso',
    }
  })

  const landingRows: ConnectionRow[] = landings.slice(0, 30).map((lp) => ({
    key: `lp-${lp.id}`,
    icon: <LayoutTemplate className="h-4 w-4" aria-hidden="true" />,
    title: lp.nome || lp.slug || 'Landing sem nome',
    statusLabel: `/lp/${lp.slug}`,
    isDraft: lp.status !== 'published',
    to: `/lp/${lp.slug}`,
    linkLabel: 'Ver landing pública',
    secondaryTo: '/planos-e-cursos',
    secondaryLabel: 'Editar no Wizard',
  }))

  const customPageRows: ConnectionRow[] = customPages.slice(0, 30).map((p) => ({
    key: `page-${p.id}`,
    icon: <FileText className="h-4 w-4" aria-hidden="true" />,
    title: p.name || p.slug,
    statusLabel: `/paginas/${p.slug}`,
    isDraft: p.status === 'draft',
    to: `/paginas/${p.slug}`,
    linkLabel: 'Abrir página',
  }))

  const labPageRows: ConnectionRow[] = labPages.slice(0, 30).map((p) => ({
    key: `lab-${p.id}`,
    icon: <Dumbbell className="h-4 w-4" aria-hidden="true" />,
    title: p.title || p.slug,
    statusLabel: `/typing-lab/${p.slug}`,
    isDraft: p.published === false,
    to: `/typing-lab/${p.slug}`,
    linkLabel: 'Abrir no Lab',
  }))

  return (
    <section
      aria-labelledby="portal-map-title"
      className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2
            id="portal-map-title"
            className="flex items-center gap-2 text-base font-black text-foreground"
          >
            <MapIcon className="h-5 w-5 text-violet-600" aria-hidden="true" />
            Mapa do Portal — conexões reais
          </h2>
          <p className="mt-0.5 text-xs font-medium text-muted-foreground">
            Cada linha leva ao destino real: painel de cursos, wizard, landings e páginas
            publicadas. Dados ao vivo do banco.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="shrink-0 rounded-full font-bold"
          onClick={() => setReloadToken((t) => t + 1)}
          aria-label="Recarregar mapa do portal"
        >
          <RefreshCcw className="h-3.5 w-3.5" aria-hidden="true" /> Atualizar
        </Button>
      </div>

      <div className="space-y-6">
        <SectionBlock
          title={`Cursos (${courses.length})`}
          description="Painel de edição avançada em /planos-e-cursos e página pública de cada curso."
          rows={courseRows}
          isLoading={isLoading}
          emptyTitle="Nenhum curso cadastrado"
          emptyDescription="Crie o primeiro curso pelo wizard em /instrutor/novo-curso."
        />
        <SectionBlock
          title={`Landings (${landings.length})`}
          description="Rascunhos e publicadas da coleção landing_pages — visualização em /lp/:slug e edição na etapa 3 do wizard."
          rows={landingRows}
          isLoading={isLoading}
          emptyTitle="Nenhuma landing page salva"
          emptyDescription="Gere a landing de um curso pelo botão Editar no Wizard do painel."
        />
        <SectionBlock
          title={`Páginas personalizadas (${customPages.length})`}
          description="Publicadas pelo hub /portais — rota pública /paginas/:slug."
          rows={customPageRows}
          isLoading={isLoading}
          emptyTitle="Nenhuma página publicada"
          emptyDescription="Crie páginas no hub /portais para aparecem aqui."
        />
        <SectionBlock
          title={`Páginas do Typing Lab (${labPages.length})`}
          description="Conteúdos do lab — rota pública /typing-lab/:slug."
          rows={labPageRows}
          isLoading={isLoading}
          emptyTitle="Nenhuma página do Lab"
          emptyDescription="Cadastre páginas do Typing Lab para conectá-las aqui."
        />
      </div>
    </section>
  )
}

export default PortalConnectionMap
