import React, { useState, useRef, useEffect } from 'react'
import {
  UploadCloud,
  FileText,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Clock,
  Layers,
  Sparkles,
  BookOpen,
  ArrowRight,
  Database,
  History,
  XCircle,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export interface ParsedActivity {
  external_activity_key: string
  course_key: string
  course_title: string
  stage_code: string
  stage_title: string
  title: string
  type: string
  instructions: string
  expected_evidence?: string
  suggested_weight?: number
  status: string
}

export interface ParsedCourse {
  key: string
  title: string
  area?: string
  phasesCount: number
  activitiesCount: number
}

export interface ImportPreviewData {
  fileName: string
  format: 'json' | 'csv'
  courses: ParsedCourse[]
  activities: ParsedActivity[]
  validationErrors: string[]
}

export interface ImportHistoryRecord {
  id: string
  timestamp: string
  fileName: string
  format: 'json' | 'csv'
  totalCourses: number
  totalActivities: number
  coursesCreated: number
  coursesUpdated: number
  coursesIgnored: number
  activitiesCreated: number
  activitiesUpdated: number
  activitiesIgnored: number
  status: 'concluido' | 'erro' | 'parcial'
  errorsCount: number
}

const STORAGE_HISTORY_KEY = 'mudar_catalog_import_history_v1'

export function MudarCourseImporterTab() {
  const [file, setFile] = useState<File | null>(null)
  const [parsing, setParsing] = useState(false)
  const [preview, setPreview] = useState<ImportPreviewData | null>(null)
  const [importing, setImporting] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusMessage, setStatusMessage] = useState('')
  const [resultSummary, setResultSummary] = useState<ImportHistoryRecord | null>(null)
  const [history, setHistory] = useState<ImportHistoryRecord[]>([])
  const [activeSubTab, setActiveSubTab] = useState<'upload' | 'history'>('upload')

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_HISTORY_KEY)
      if (stored) {
        setHistory(JSON.parse(stored))
      }
    } catch (e) {
      console.warn('Erro ao carregar histórico de importações', e)
    }
  }, [])

  const saveHistoryRecord = (record: ImportHistoryRecord) => {
    try {
      const updated = [record, ...history].slice(0, 30)
      setHistory(updated)
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(updated))
    } catch (e) {
      console.warn('Erro ao salvar histórico de importação', e)
    }
  }

  // Parser de CSV simples e robusto com suporte a aspas duplas
  const parseCSV = (
    text: string,
  ): { courses: ParsedCourse[]; activities: ParsedActivity[]; errors: string[] } => {
    const lines: string[] = []
    let currentLine = ''
    let insideQuote = false

    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      if (char === '"') {
        insideQuote = !insideQuote
        currentLine += char
      } else if ((char === '\n' || char === '\r') && !insideQuote) {
        if (currentLine.trim()) {
          lines.push(currentLine)
        }
        currentLine = ''
        if (char === '\r' && text[i + 1] === '\n') {
          i++
        }
      } else {
        currentLine += char
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine)
    }

    if (lines.length < 2) {
      return {
        courses: [],
        activities: [],
        errors: ['O arquivo CSV está vazio ou possui apenas cabeçalho.'],
      }
    }

    const parseLine = (line: string): string[] => {
      const values: string[] = []
      let cur = ''
      let inQ = false
      for (let i = 0; i < line.length; i++) {
        const c = line[i]
        if (c === '"') {
          if (inQ && line[i + 1] === '"') {
            cur += '"'
            i++
          } else {
            inQ = !inQ
          }
        } else if (c === ',' && !inQ) {
          values.push(cur.trim())
          cur = ''
        } else {
          cur += c
        }
      }
      values.push(cur.trim())
      return values
    }

    const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/^["']|["']$/g, ''))
    const errors: string[] = []

    const colIndex = (names: string[]) => headers.findIndex((h) => names.includes(h))

    const idxIdCatalogo = colIndex(['id_catalogo', 'id', 'catalogo_id'])
    const idxCurso = colIndex(['curso', 'course', 'nome_curso', 'titulo_curso'])
    const idxArea = colIndex(['area', 'categoria', 'trilha'])
    const idxModulo = colIndex(['modulo', 'fase', 'etapa', 'stage'])
    const idxAtividadeId = colIndex([
      'atividade_id',
      'id_atividade',
      'external_activity_key',
      'chave_atividade',
    ])
    const idxTipo = colIndex(['tipo', 'type'])
    const idxTitulo = colIndex(['titulo', 'title', 'nome'])
    const idxEnunciado = colIndex(['enunciado', 'instrucoes', 'descricao', 'instructions'])
    const idxEvidencia = colIndex(['evidencia_esperada', 'evidencia', 'expected_evidence'])
    const idxPeso = colIndex(['peso_sugerido', 'peso', 'weight'])
    const idxStatus = colIndex(['status'])

    if (idxCurso === -1 && idxIdCatalogo === -1) {
      errors.push('Coluna do nome do curso ou id_catalogo não encontrada no cabeçalho do CSV.')
    }
    if (idxAtividadeId === -1 && idxTitulo === -1) {
      errors.push('Coluna atividade_id ou titulo não encontrada no cabeçalho do CSV.')
    }

    if (errors.length > 0) {
      return { courses: [], activities: [], errors }
    }

    const courseMap = new Map<string, ParsedCourse>()
    const activities: ParsedActivity[] = []

    for (let i = 1; i < lines.length; i++) {
      const row = parseLine(lines[i])
      if (row.length === 0 || (row.length === 1 && !row[0])) continue

      const courseName =
        (idxCurso >= 0 ? row[idxCurso] : '') ||
        (idxIdCatalogo >= 0 ? `Curso #${row[idxIdCatalogo]}` : 'Curso Geral')
      const courseIdCat = idxIdCatalogo >= 0 ? row[idxIdCatalogo] : ''
      const courseKey = courseIdCat ? `CAT-${courseIdCat}` : courseName.trim().toLowerCase()
      const area = idxArea >= 0 ? row[idxArea] : 'Geral'
      const modulo = (idxModulo >= 0 ? row[idxModulo] : '') || 'Geral'
      const atividadeId = (idxAtividadeId >= 0 ? row[idxAtividadeId] : '') || `ACT-${i}`
      const tipo = (idxTipo >= 0 ? row[idxTipo] : 'pratica') || 'pratica'
      const titulo = (idxTitulo >= 0 ? row[idxTitulo] : '') || `Atividade ${atividadeId}`
      const enunciado = (idxEnunciado >= 0 ? row[idxEnunciado] : '') || ''
      const evidencia = (idxEvidencia >= 0 ? row[idxEvidencia] : '') || ''
      const peso = idxPeso >= 0 ? Number(row[idxPeso]) || 30 : 30
      const status = (idxStatus >= 0 ? row[idxStatus] : 'rascunho') || 'rascunho'

      if (!courseMap.has(courseKey)) {
        courseMap.set(courseKey, {
          key: courseKey,
          title: courseName,
          area,
          phasesCount: 0,
          activitiesCount: 0,
        })
      }

      const cObj = courseMap.get(courseKey)!
      cObj.activitiesCount++

      activities.push({
        external_activity_key: atividadeId,
        course_key: courseKey,
        course_title: courseName,
        stage_code: modulo.slice(0, 1).toUpperCase(),
        stage_title: modulo,
        title: titulo,
        type: tipo,
        instructions: enunciado,
        expected_evidence: evidencia,
        suggested_weight: peso,
        status: status.toLowerCase() === 'publicado' ? 'draft' : 'draft', // Regra: tudo importado como rascunho
      })
    }

    return {
      courses: Array.from(courseMap.values()),
      activities,
      errors,
    }
  }

  // Parser de JSON portátil (formato mudar-portable-course-import)
  const parsePortableJSON = (
    data: any,
  ): { courses: ParsedCourse[]; activities: ParsedActivity[]; errors: string[] } => {
    const errors: string[] = []

    if (!data || typeof data !== 'object') {
      return { courses: [], activities: [], errors: ['Arquivo JSON inválido ou vazio.'] }
    }

    const records = Array.isArray(data.records)
      ? data.records
      : Array.isArray(data.courses)
        ? data.courses
        : Array.isArray(data)
          ? data
          : []

    if (records.length === 0) {
      errors.push('Nenhum registro de curso encontrado na chave "records" ou "courses".')
      return { courses: [], activities: [], errors }
    }

    const courses: ParsedCourse[] = []
    const activities: ParsedActivity[] = []

    records.forEach((rec: any, recIdx: number) => {
      const courseTitle = rec.title || rec.course_title || rec.nome || `Curso #${recIdx + 1}`
      const courseKey = rec.slug || rec.id || rec.id_catalogo || courseTitle.trim().toLowerCase()
      const area = rec.suggested_catalog_area || rec.area || rec.category || 'Geral'
      const phases = Array.isArray(rec.phases)
        ? rec.phases
        : Array.isArray(rec.stages)
          ? rec.stages
          : []

      let courseActsCount = 0

      phases.forEach((phase: any, pIdx: number) => {
        const stageCode = phase.code || phase.codigo || String.fromCharCode(65 + pIdx)
        const stageTitle = phase.title || phase.titulo || `Fase ${stageCode}`
        const phaseActs = Array.isArray(phase.activities)
          ? phase.activities
          : Array.isArray(phase.atividades)
            ? phase.atividades
            : []

        phaseActs.forEach((act: any, aIdx: number) => {
          courseActsCount++
          const key =
            act.external_activity_key ||
            act.atividade_id ||
            act.id ||
            `${courseKey}-${stageCode}-${aIdx + 1}`
          const additional = act.additional_source_fields || {}

          activities.push({
            external_activity_key: key,
            course_key: courseKey,
            course_title: courseTitle,
            stage_code: stageCode,
            stage_title: stageTitle,
            title: act.title || act.titulo || `Atividade ${stageCode}`,
            type: act.type || act.tipo || 'pratica',
            instructions: act.instructions || act.enunciado || act.descricao || '',
            expected_evidence: additional.evidencia_esperada || act.expected_evidence || '',
            suggested_weight: additional.peso_sugerido_percentual || act.suggested_weight || 30,
            status: 'draft', // Regra mandatória: sempre rascunho/draft
          })
        })
      })

      courses.push({
        key: courseKey,
        title: courseTitle,
        area,
        phasesCount: phases.length,
        activitiesCount: courseActsCount,
      })
    })

    return { courses, activities, errors }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (!selected) return

    setFile(selected)
    setParsing(true)
    setResultSummary(null)
    setStatusMessage('Lendo e validando estrutura do arquivo...')

    try {
      const text = await selected.text()
      const ext = selected.name.toLowerCase().endsWith('.csv') ? 'csv' : 'json'

      let parsed: { courses: ParsedCourse[]; activities: ParsedActivity[]; errors: string[] }

      if (ext === 'csv') {
        parsed = parseCSV(text)
      } else {
        try {
          const json = JSON.parse(text)
          parsed = parsePortableJSON(json)
        } catch (jsonErr: any) {
          parsed = {
            courses: [],
            activities: [],
            errors: [`JSON com sintaxe inválida: ${jsonErr.message}`],
          }
        }
      }

      setPreview({
        fileName: selected.name,
        format: ext,
        courses: parsed.courses,
        activities: parsed.activities,
        validationErrors: parsed.errors,
      })

      if (parsed.errors.length > 0) {
        toast.error('O arquivo contém pendências de validação. Veja os detalhes abaixo.')
      } else {
        toast.success(
          `Prévia carregada: ${parsed.courses.length} cursos e ${parsed.activities.length} atividades detectados.`,
        )
      }
    } catch (err: any) {
      toast.error(`Falha ao ler arquivo: ${err.message}`)
      setPreview(null)
    } finally {
      setParsing(false)
      setStatusMessage('')
    }
  }

  // Executa importação com idempotência no PocketBase
  const handleExecuteImport = async () => {
    if (!preview || preview.validationErrors.length > 0 || preview.activities.length === 0) {
      toast.error('Corrija os erros de validação antes de prosseguir com a importação.')
      return
    }

    setImporting(true)
    setProgress(5)
    setStatusMessage('Iniciando sincronização idempotente com o banco de dados...')

    let coursesCreated = 0
    let coursesUpdated = 0
    let coursesIgnored = 0
    let activitiesCreated = 0
    let activitiesUpdated = 0
    let activitiesIgnored = 0
    let errorsCount = 0

    try {
      // 1. Carrega cursos existentes para mapeamento idempotente
      setStatusMessage('Consultando catálogo de cursos existente...')
      const existingCourses = await pb.collection('courses').getFullList({
        fields: 'id,title,slug,external_source_key,content_blocks',
      })

      const courseMapByTitle = new Map<string, any>()
      const courseMapByExtKey = new Map<string, any>()

      existingCourses.forEach((c) => {
        if (c.title) courseMapByTitle.set(c.title.trim().toLowerCase(), c)
        if (c.external_source_key) courseMapByExtKey.set(c.external_source_key, c)
      })

      setProgress(20)

      // 2. Itera sobre os cursos do pacote
      const totalCourses = preview.courses.length
      const courseIdLookup = new Map<string, string>()

      for (let i = 0; i < totalCourses; i++) {
        const c = preview.courses[i]
        setStatusMessage(`Processando curso ${i + 1} de ${totalCourses}: ${c.title}...`)

        const normTitle = c.title.trim().toLowerCase()
        const matched = courseMapByExtKey.get(c.key) || courseMapByTitle.get(normTitle)

        if (matched) {
          // Atualiza dados caso necessário (idempotente)
          courseIdLookup.set(c.key, matched.id)
          try {
            await pb.collection('courses').update(matched.id, {
              suggested_catalog_area: c.area || matched.suggested_catalog_area,
              external_source_key: c.key,
              import_status: 'sincronizado_mudar',
            })
            coursesUpdated++
          } catch {
            coursesIgnored++
          }
        } else {
          // Cria novo curso com status draft / não publicado
          try {
            const slug = `${c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`
            const created = await pb.collection('courses').create({
              title: c.title,
              slug,
              description: `Curso importado via pacote MUDAR: ${c.title}. Categoria: ${c.area || 'Geral'}.`,
              category: c.area || 'Geral',
              suggested_catalog_area: c.area || 'Geral',
              external_source_key: c.key,
              is_published: false,
              import_status: 'rascunho_importado',
              active: true,
            })
            courseIdLookup.set(c.key, created.id)
            courseMapByTitle.set(normTitle, created)
            courseMapByExtKey.set(c.key, created)
            coursesCreated++
          } catch (e) {
            console.error('Erro ao criar curso:', e)
            errorsCount++
          }
        }

        setProgress(20 + Math.round(((i + 1) / totalCourses) * 30))
      }

      // 3. Itera sobre atividades com idempotência por external_activity_key
      setStatusMessage('Processando atividades vinculadas às etapas MUDAR...')
      const totalActs = preview.activities.length

      // Verifica se a coleção activities existe no PB; se não existir, usa course_modules ou classroom_lessons
      let targetCollection = 'activities'
      try {
        await pb.collection('activities').getList(1, 1)
      } catch {
        // Fallback: classroom_lessons
        targetCollection = 'classroom_lessons'
      }

      for (let j = 0; j < totalActs; j++) {
        const act = preview.activities[j]
        const courseId = courseIdLookup.get(act.course_key)

        if (j % 5 === 0) {
          setStatusMessage(
            `Gravando atividade ${j + 1} de ${totalActs} (${act.external_activity_key})...`,
          )
          setProgress(50 + Math.round(((j + 1) / totalActs) * 45))
        }

        try {
          if (targetCollection === 'activities') {
            // Busca por external_activity_key
            const existingAct = await pb
              .collection('activities')
              .getList(1, 1, {
                filter: `external_activity_key = "${act.external_activity_key}"`,
              })
              .catch(() => null)

            const payload = {
              title: act.title,
              type: act.type,
              instructions: act.instructions,
              external_activity_key: act.external_activity_key,
              status: 'draft',
              course_id: courseId,
              stage_code: act.stage_code,
              expected_evidence: act.expected_evidence,
              suggested_weight: act.suggested_weight,
            }

            if (existingAct && existingAct.items.length > 0) {
              await pb.collection('activities').update(existingAct.items[0].id, payload)
              activitiesUpdated++
            } else {
              await pb.collection('activities').create(payload)
              activitiesCreated++
            }
          } else {
            // Gravação no classroom_lessons como aula/atividade prática em rascunho
            const existingLesson = await pb
              .collection('classroom_lessons')
              .getList(1, 1, {
                filter: `title ~ "${act.title.slice(0, 30)}" && course_id = "${courseId}"`,
              })
              .catch(() => null)

            const lessonPayload = {
              title: `[${act.stage_code}] ${act.title}`,
              description: act.instructions,
              content: act.instructions,
              course_id: courseId,
              published: false,
              track: 'Metodologia & Rotina',
              order: j + 1,
              tags: [act.stage_code, act.type, act.external_activity_key],
              admin_notes: `Chave externa: ${act.external_activity_key} | Evidência: ${act.expected_evidence}`,
            }

            if (existingLesson && existingLesson.items.length > 0) {
              await pb
                .collection('classroom_lessons')
                .update(existingLesson.items[0].id, lessonPayload)
              activitiesUpdated++
            } else {
              await pb.collection('classroom_lessons').create(lessonPayload)
              activitiesCreated++
            }
          }
        } catch (actErr) {
          console.warn(`Erro na atividade ${act.external_activity_key}:`, actErr)
          activitiesIgnored++
          errorsCount++
        }
      }

      setProgress(100)
      setStatusMessage('Importação concluída com sucesso!')

      const historyEntry: ImportHistoryRecord = {
        id: `IMP-${Date.now()}`,
        timestamp: new Date().toLocaleString('pt-BR'),
        fileName: preview.fileName,
        format: preview.format,
        totalCourses: preview.courses.length,
        totalActivities: preview.activities.length,
        coursesCreated,
        coursesUpdated,
        coursesIgnored,
        activitiesCreated,
        activitiesUpdated,
        activitiesIgnored,
        status: errorsCount === 0 ? 'concluido' : 'parcial',
        errorsCount,
      }

      setResultSummary(historyEntry)
      saveHistoryRecord(historyEntry)

      toast.success(
        `Importação finalizada! Cursos: ${coursesCreated} novos, ${coursesUpdated} atualizados. Atividades: ${activitiesCreated} novas, ${activitiesUpdated} atualizadas.`,
      )
    } catch (mainErr: any) {
      toast.error(`Falha crítica na importação: ${mainErr.message}`)
      errorsCount++
    } finally {
      setImporting(false)
    }
  }

  const resetUpload = () => {
    setFile(null)
    setPreview(null)
    setResultSummary(null)
    setProgress(0)
    setStatusMessage('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      {/* Header com Abas de Ação */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-xs">
              <Database className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-black text-foreground">Importar Cursos (Pacote MUDAR)</h2>
              <p className="text-xs text-muted-foreground">
                Importador genérico em runtime: envie pacotes em JSON (.json) ou CSV (.csv) com
                prévia e garantia de idempotência.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={activeSubTab === 'upload' ? 'default' : 'outline'}
            onClick={() => setActiveSubTab('upload')}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Nova Importação
          </Button>
          <Button
            size="sm"
            variant={activeSubTab === 'history' ? 'default' : 'outline'}
            onClick={() => setActiveSubTab('history')}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <History className="h-3.5 w-3.5" />
            Histórico ({history.length})
          </Button>
        </div>
      </div>

      {activeSubTab === 'history' ? (
        <Card className="rounded-3xl border-border shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-black flex items-center gap-2">
              <History className="h-4 w-4 text-violet-600" />
              Histórico de Lotes Importados
            </CardTitle>
            <CardDescription className="text-xs">
              Registros das importações efetuadas com idempotência, contagem de criados/atualizados
              e status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-xs">
                Nenhum lote importado ainda. Realize o upload do seu arquivo .csv ou .json para
                iniciar.
              </div>
            ) : (
              <div className="rounded-2xl border border-border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="text-xs font-bold">Data / Lote</TableHead>
                      <TableHead className="text-xs font-bold">Arquivo</TableHead>
                      <TableHead className="text-xs font-bold">Cursos</TableHead>
                      <TableHead className="text-xs font-bold">Atividades</TableHead>
                      <TableHead className="text-xs font-bold">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map((item) => (
                      <TableRow key={item.id} className="text-xs">
                        <TableCell className="font-semibold text-foreground">
                          {item.timestamp}
                          <span className="block text-[10px] text-muted-foreground">{item.id}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-[11px]">{item.fileName}</span>
                          <Badge variant="outline" className="ml-1.5 text-[9px] uppercase">
                            {item.format}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-[11px] space-y-0.5">
                            <span className="text-emerald-600 font-bold">
                              +{item.coursesCreated} novos
                            </span>
                            <span className="text-blue-600 block">
                              {item.coursesUpdated} atualizados
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-[11px] space-y-0.5">
                            <span className="text-emerald-600 font-bold">
                              +{item.activitiesCreated} novas
                            </span>
                            <span className="text-blue-600 block">
                              {item.activitiesUpdated} atualizadas
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              item.status === 'concluido'
                                ? 'bg-emerald-600 text-white text-[10px]'
                                : item.status === 'parcial'
                                  ? 'bg-amber-500 text-white text-[10px]'
                                  : 'bg-red-600 text-white text-[10px]'
                            }
                          >
                            {item.status === 'concluido'
                              ? 'Concluído 100%'
                              : item.status === 'parcial'
                                ? 'Com alertas'
                                : 'Erro'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Card de Upload */}
          {!preview && (
            <Card className="rounded-3xl border-dashed border-2 border-violet-200 dark:border-violet-900/60 bg-violet-50/20 dark:bg-violet-950/10 shadow-xs">
              <CardContent className="pt-6 pb-8 text-center space-y-4">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 dark:bg-violet-900/50 text-violet-600 dark:text-violet-300">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-black text-foreground">
                    Selecione o arquivo de Cursos (.json ou .csv)
                  </h3>
                  <p className="text-xs text-muted-foreground max-w-lg mx-auto">
                    Suporta pacotes portáteis MUDAR em JSON (formato{' '}
                    <code>mudar-portable-course-import</code>) ou tabelas CSV com colunas de
                    catálogo, cursos e atividades.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,.csv"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <Button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={parsing}
                    className="rounded-2xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs gap-2 px-6 h-11"
                  >
                    {parsing ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <UploadCloud className="h-4 w-4" />
                    )}
                    {parsing ? 'Processando arquivo...' : 'Escolher Arquivo do Computador'}
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-xl mx-auto pt-3 text-left">
                  <div className="p-3 rounded-xl bg-card border border-border text-xs space-y-1">
                    <span className="font-bold flex items-center gap-1.5 text-violet-700 dark:text-violet-300">
                      <FileText className="h-3.5 w-3.5" />
                      JSON Portátil (MUDAR)
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Contém <code>records</code> com fases (M/U/D/A/R) e atividades com{' '}
                      <code>external_activity_key</code>.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-card border border-border text-xs space-y-1">
                    <span className="font-bold flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      Planilha CSV
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      Colunas:{' '}
                      <code>id_catalogo, curso, area, modulo, atividade_id, tipo, titulo</code>...
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Prévia da Importação */}
          {preview && (
            <div className="space-y-6">
              {/* Barra de Status e Ações */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-card border border-border">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                    {preview.format === 'csv' ? (
                      <FileSpreadsheet className="h-5 w-5" />
                    ) : (
                      <FileText className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <h4 className="text-sm font-black text-foreground">{preview.fileName}</h4>
                    <p className="text-[11px] text-muted-foreground">
                      Formato detectado: <strong>{preview.format.toUpperCase()}</strong> •
                      Idempotência ativa por chave externa
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetUpload}
                    disabled={importing}
                    className="rounded-xl text-xs font-bold"
                  >
                    Trocar Arquivo
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleExecuteImport}
                    disabled={importing || preview.validationErrors.length > 0}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5"
                  >
                    {importing ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    {importing ? 'Importando...' : 'Confirmar e Importar para o Catálogo'}
                  </Button>
                </div>
              </div>

              {/* Erros de Validação se houver */}
              {preview.validationErrors.length > 0 && (
                <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 space-y-2">
                  <span className="text-xs font-black text-red-700 dark:text-red-300 flex items-center gap-1.5">
                    <XCircle className="h-4 w-4" />
                    Pendências de Validação Detectadas:
                  </span>
                  <ul className="text-xs text-red-600 dark:text-red-400 space-y-1 list-disc list-inside">
                    {preview.validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Progresso de Execução */}
              {importing && (
                <Card className="p-5 rounded-2xl border-violet-200 dark:border-violet-900/60 bg-violet-50/30 dark:bg-violet-950/20 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-violet-700 dark:text-violet-300 flex items-center gap-2">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      {statusMessage || 'Processando importação...'}
                    </span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </Card>
              )}

              {/* Resumo pós-execução */}
              {resultSummary && (
                <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                    <strong className="text-sm font-black text-emerald-800 dark:text-emerald-200">
                      Importação Finalizada com Idempotência!
                    </strong>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-card border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                        Cursos Novos
                      </span>
                      <strong className="text-base text-emerald-600 font-black">
                        +{resultSummary.coursesCreated}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                        Cursos Atualizados
                      </span>
                      <strong className="text-base text-blue-600 font-black">
                        {resultSummary.coursesUpdated}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                        Atividades Novas
                      </span>
                      <strong className="text-base text-emerald-600 font-black">
                        +{resultSummary.activitiesCreated}
                      </strong>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold block">
                        Atividades Atualizadas
                      </span>
                      <strong className="text-base text-blue-600 font-black">
                        {resultSummary.activitiesUpdated}
                      </strong>
                    </div>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Todos os itens foram importados com status <strong>rascunho/draft</strong> e
                    estão protegidos contra duplicidades em reimportações futuras.
                  </p>
                </div>
              )}

              {/* Métricas de Prévia */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Card className="rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-muted-foreground font-bold uppercase block">
                    Cursos Detectados
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-foreground">
                      {preview.courses.length}
                    </span>
                    <span className="text-xs text-muted-foreground">cursos únicos</span>
                  </div>
                </Card>
                <Card className="rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-muted-foreground font-bold uppercase block">
                    Atividades MUDAR
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-black text-violet-600">
                      {preview.activities.length}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      atividades teóricas/práticas
                    </span>
                  </div>
                </Card>
                <Card className="rounded-2xl p-4 space-y-1">
                  <span className="text-[11px] text-muted-foreground font-bold uppercase block">
                    Política de Publicação
                  </span>
                  <div className="flex items-baseline gap-2">
                    <Badge className="bg-amber-500 text-white text-[11px] font-bold">
                      Rascunho / Draft
                    </Badge>
                    <span className="text-[11px] text-muted-foreground">
                      Não pública automaticamente
                    </span>
                  </div>
                </Card>
              </div>

              {/* Tabela com Amostra das Primeiras Linhas */}
              <Card className="rounded-3xl border-border shadow-xs">
                <CardHeader>
                  <CardTitle className="text-sm font-black flex items-center gap-2">
                    <Eye className="h-4 w-4 text-violet-600" />
                    Amostra das Primeiras Atividades Detectadas (Primeiras 15)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Confira a estrutura das colunas mapeadas antes de efetivar a gravação no
                    PocketBase.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-2xl border border-border overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead className="text-xs font-bold">Chave Externa</TableHead>
                          <TableHead className="text-xs font-bold">Curso</TableHead>
                          <TableHead className="text-xs font-bold">Fase MUDAR</TableHead>
                          <TableHead className="text-xs font-bold">Tipo</TableHead>
                          <TableHead className="text-xs font-bold">Título da Atividade</TableHead>
                          <TableHead className="text-xs font-bold">Peso</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {preview.activities.slice(0, 15).map((act, idx) => (
                          <TableRow key={idx} className="text-xs">
                            <TableCell className="font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300">
                              {act.external_activity_key}
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate font-medium">
                              {act.course_title}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-[10px] font-bold">
                                {act.stage_code} — {act.stage_title}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  act.type === 'portfolio'
                                    ? 'bg-purple-600 text-white text-[10px]'
                                    : act.type === 'pratica'
                                      ? 'bg-blue-600 text-white text-[10px]'
                                      : 'bg-emerald-600 text-white text-[10px]'
                                }
                              >
                                {act.type}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-[250px] truncate">{act.title}</TableCell>
                            <TableCell className="font-bold">
                              {act.suggested_weight || 30}%
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
