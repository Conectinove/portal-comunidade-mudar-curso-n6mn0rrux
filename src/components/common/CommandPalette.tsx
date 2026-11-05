import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  BookOpen,
  GraduationCap,
  Users,
  Sparkles,
  Zap,
  Target,
  FileText,
  Sliders,
  Sun,
  Moon,
  Laptop,
  ArrowRight,
  TrendingUp,
  LayoutDashboard,
  Calendar,
  Layers,
  Award,
  BookOpenCheck,
  ShieldAlert,
  MessageSquare,
  Compass,
} from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { BRAND_ASSETS } from '@/components/common/BrandLogo'
import { useAuth } from '@/contexts/AuthContext'
import { getUserPermissions } from '@/lib/roles'
import pb from '@/lib/pocketbase/client'

export type FilterChip =
  | 'tudo'
  | 'cursos'
  | 'aulas'
  | 'posts'
  | 'eventos'
  | 'grupos'
  | 'membros'
  | 'rotas'

interface CommandItem {
  id: string
  title: string
  subtitle?: string
  category:
    | 'Rotas do Portal'
    | 'Cursos & Programas'
    | 'Aulas (Classroom)'
    | 'Turmas'
    | 'Ações Rápidas'
    | 'Posts'
    | 'Eventos'
    | 'Grupos'
    | 'Membros'
  itemType?: FilterChip
  icon: React.ComponentType<{ className?: string }>
  shortcut?: string
  keywords?: string[]
  action: () => void
}

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  toggleTheme?: () => void
  isDark?: boolean
}

export function CommandPalette({
  open,
  onOpenChange,
  toggleTheme,
  isDark = false,
}: CommandPaletteProps) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const permissions = getUserPermissions(user)

  const [query, setQuery] = useState('')
  const [activeChip, setActiveChip] = useState<FilterChip>('tudo')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [courses, setCourses] = useState<Array<{ id: string; title: string; category?: string }>>(
    [],
  )
  const [lessons, setLessons] = useState<
    Array<{ id: string; title: string; courseId?: string; track?: string; description?: string }>
  >([])
  const [classes, setClasses] = useState<Array<{ id: string; name: string; courseName?: string }>>(
    [],
  )
  const [posts, setPosts] = useState<Array<{ id: string; title: string; communityName?: string }>>(
    [],
  )
  const [events, setEvents] = useState<Array<{ id: string; title: string; date?: string }>>([])
  const [communities, setCommunities] = useState<
    Array<{ id: string; name: string; slug?: string }>
  >([])
  const [members, setMembers] = useState<Array<{ id: string; name: string; role?: string }>>([])

  // Busca cursos, aulas (classroom_lessons), turmas, posts, eventos, comunidades e membros reais quando o modal é aberto
  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveChip('tudo')
      setSelectedIndex(0)
      return
    }

    let isMounted = true
    const fetchData = async () => {
      setLoading(true)
      try {
        const [cList, lList, clsList, pList, eList, commList, mList] = await Promise.allSettled([
          pb.collection('courses').getList(1, 50, {
            fields: 'id,title,category,published',
            sort: 'title',
          }),
          pb.collection('classroom_lessons').getList(1, 50, {
            fields: 'id,title,course_id,track,description',
            sort: '-created',
          }),
          pb.collection('course_classes').getList(1, 30, {
            fields: 'id,name,course,expand.course.title',
            expand: 'course',
            sort: '-created',
          }),
          pb.collection('posts').getList(1, 30, {
            fields: 'id,title,expand.community.display_name',
            expand: 'community',
            sort: '-created',
          }),
          pb.collection('events').getList(1, 20, {
            fields: 'id,title,event_date',
            sort: '-created',
          }),
          pb.collection('communities').getList(1, 20, {
            fields: 'id,display_name,slug',
            sort: 'display_name',
          }),
          pb.collection('users').getList(1, 30, {
            fields: 'id,name,role',
            sort: '-created',
          }),
        ])

        if (!isMounted) return

        if (cList.status === 'fulfilled') {
          setCourses(
            cList.value.items.map((c) => ({
              id: c.id,
              title: c.title || 'Curso sem título',
              category: c.category || 'Geral',
            })),
          )
        }

        if (lList.status === 'fulfilled') {
          setLessons(
            lList.value.items.map((l) => ({
              id: l.id,
              title: l.title || 'Aula sem título',
              courseId: l.course_id || '',
              track: l.track || '',
              description: l.description || '',
            })),
          )
        }

        if (clsList.status === 'fulfilled') {
          setClasses(
            clsList.value.items.map((cl) => {
              const expand = cl.expand as { course?: { title?: string } } | undefined
              return {
                id: cl.id,
                name: cl.name || 'Turma',
                courseName: expand?.course?.title || '',
              }
            }),
          )
        }

        if (pList.status === 'fulfilled') {
          setPosts(
            pList.value.items.map((p) => {
              const expand = p.expand as { community?: { display_name?: string } } | undefined
              return {
                id: p.id,
                title: p.title || 'Post da comunidade',
                communityName: expand?.community?.display_name || 'Comunidade',
              }
            }),
          )
        }

        if (eList.status === 'fulfilled') {
          setEvents(
            eList.value.items.map((ev) => ({
              id: ev.id,
              title: ev.title || 'Evento da Comunidade',
              date: ev.event_date || '',
            })),
          )
        }

        if (commList.status === 'fulfilled') {
          setCommunities(
            commList.value.items.map((cm) => ({
              id: cm.id,
              name: cm.display_name || 'Grupo de Estudos',
              slug: cm.slug || '',
            })),
          )
        }

        if (mList.status === 'fulfilled') {
          setMembers(
            mList.value.items.map((m) => ({
              id: m.id,
              name: m.name || 'Membro da Comunidade',
              role: m.role || 'aluno',
            })),
          )
        }
      } catch (err) {
        console.warn('CommandPalette: Erro ao carregar dados complementares:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void fetchData()

    return () => {
      isMounted = false
    }
  }, [open])

  const executeAndClose = useCallback(
    (action: () => void) => {
      onOpenChange(false)
      action()
    },
    [onOpenChange],
  )

  // Montagem da lista completa de comandos
  const allCommands = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = []

    // 1. AÇÕES RÁPIDAS
    list.push({
      id: 'act-funil',
      title: 'Abrir Funil de Leads (CRM)',
      subtitle: 'Acompanhar pipeline comercial e conversão',
      category: 'Ações Rápidas',
      icon: TrendingUp,
      keywords: ['crm', 'vendas', 'leads', 'matricula', 'comercial', 'pipeline'],
      action: () => navigate('/gestao?tab=matriculas'),
    })

    list.push({
      id: 'act-simulado',
      title: 'Criar Novo Simulado / Questões',
      subtitle: 'Painel pedagógico de simulados e quiz',
      category: 'Ações Rápidas',
      icon: Zap,
      keywords: ['quiz', 'questoes', 'prova', 'teste', 'criar'],
      action: () => navigate('/gestao?tab=simulados'),
    })

    list.push({
      id: 'act-licao',
      title: 'Nova Lição / Gestão de Aulas',
      subtitle: 'Editar grade de turmas e aulas ao vivo',
      category: 'Ações Rápidas',
      icon: BookOpen,
      keywords: ['aula', 'licao', 'grade', 'conteudo', 'planejamento'],
      action: () => navigate('/gestao?tab=turmas'),
    })

    list.push({
      id: 'act-chamada',
      title: 'Registrar Chamada / Presença',
      subtitle: 'Painel de presença e controle de frequência',
      category: 'Ações Rápidas',
      icon: Users,
      keywords: ['presenca', 'frequencia', 'aluno', 'turma', 'chamada'],
      action: () => navigate('/gestao?tab=presenca'),
    })

    if (toggleTheme) {
      list.push({
        id: 'act-theme',
        title: isDark ? 'Alternar para Tema Claro' : 'Alternar para Tema Escuro',
        subtitle: 'Mudar aparência visual do portal',
        category: 'Ações Rápidas',
        icon: isDark ? Sun : Moon,
        keywords: ['tema', 'escuro', 'claro', 'dark', 'light', 'modo'],
        action: toggleTheme,
      })
    }

    // 2. PÁGINAS E ROTAS DO PORTAL
    list.push(
      {
        id: 'route-comunidade',
        title: 'Comunidade Principal',
        subtitle: 'Feed, discussões e canais de interação',
        category: 'Rotas do Portal',
        icon: Users,
        keywords: ['home', 'inicio', 'rede', 'social'],
        action: () => navigate('/comunidade'),
      },
      {
        id: 'route-feed',
        title: 'Feed da Comunidade',
        subtitle: 'Postagens recentes, artigos e notícias',
        category: 'Rotas do Portal',
        icon: Layers,
        keywords: ['posts', 'publicacoes', 'noticias', 'timeline'],
        action: () => navigate('/comunidade/feed'),
      },
      {
        id: 'route-sala-de-aula',
        title: 'Sala de Aula Virtual',
        subtitle: 'Conteúdos interativos e trilhas ativas',
        category: 'Rotas do Portal',
        icon: GraduationCap,
        keywords: ['cursos', 'aulas', 'estudo', 'video'],
        action: () => navigate('/comunidade/sala-de-aula'),
      },
      {
        id: 'route-simulado',
        title: 'Simulados & Quiz (XP)',
        subtitle: 'Exercícios práticos e ganho de pontos',
        category: 'Rotas do Portal',
        icon: Zap,
        keywords: ['questoes', 'provas', 'pontos', 'gamificacao'],
        action: () => navigate('/comunidade/simulado'),
      },
      {
        id: 'route-gestao',
        title: 'Gestão de Turmas & Ao Vivo',
        subtitle: 'Painel operacional, turmas, aulas e presença',
        category: 'Rotas do Portal',
        icon: Sparkles,
        keywords: ['admin', 'aulas', 'professores', 'planejamento'],
        action: () => navigate('/gestao'),
      },
      {
        id: 'route-metas',
        title: 'Metas Mensais (Planner 360)',
        subtitle: 'Planejamento de estudos e hábitos de alta performance',
        category: 'Rotas do Portal',
        icon: Target,
        keywords: ['objetivos', 'habitos', 'planejamento', 'estudos'],
        action: () => navigate('/comunidade/metas'),
      },
      {
        id: 'route-playbook',
        title: 'Playbook Método MUDAR',
        subtitle: 'Metodologia exclusiva de aprendizagem acelerada',
        category: 'Rotas do Portal',
        icon: BookOpenCheck,
        keywords: ['metodo', 'guia', 'manual', 'passo a passo'],
        action: () => navigate('/aluno/playbook'),
      },
      {
        id: 'route-typing-lab',
        title: 'Typing Lab (Laboratório de Digitação)',
        subtitle: 'Prática de digitação veloz e relatórios de PPM',
        category: 'Rotas do Portal',
        icon: Laptop,
        keywords: ['teclado', 'digitacao', 'velocidade', 'wpm', 'ppm'],
        action: () => navigate('/typing-lab'),
      },
      {
        id: 'route-portal-aluno',
        title: 'Portal do Aluno (Dashboard)',
        subtitle: 'Central do estudante, progresso e agenda',
        category: 'Rotas do Portal',
        icon: LayoutDashboard,
        keywords: ['aluno', 'central', 'visao geral', 'progresso'],
        action: () => navigate('/aluno'),
      },
      {
        id: 'route-configuracoes',
        title: 'Configurações do Portal',
        subtitle: 'Preferências de conta, perfil e integrações',
        category: 'Rotas do Portal',
        icon: Sliders,
        keywords: ['ajustes', 'suri', 'whatsapp', 'notificacoes', 'perfil'],
        action: () => navigate('/comunidade/configuracoes'),
      },
    )

    if (permissions.isAdminMaster) {
      list.push(
        {
          id: 'route-central',
          title: 'Central de Comando (Admin)',
          subtitle: 'Visão executiva, métricas e controle geral',
          category: 'Rotas do Portal',
          icon: ShieldAlert,
          keywords: ['master', 'comando', 'ceo', 'gestao'],
          action: () => navigate('/central'),
        },
        {
          id: 'route-admin',
          title: 'Painel Admin Master',
          subtitle: 'Configurações avançadas, kits e landing pages',
          category: 'Rotas do Portal',
          icon: ShieldAlert,
          keywords: ['config', 'sistema', 'usuarios'],
          action: () => navigate('/comunidade/admin'),
        },
      )
    }

    // 3. CURSOS DO CATÁLOGO
    for (const c of courses) {
      list.push({
        id: `course-${c.id}`,
        title: c.title,
        subtitle: `Curso · ${c.category || 'Geral'}`,
        category: 'Cursos & Programas',
        itemType: 'cursos',
        icon: BookOpen,
        keywords: [c.title, c.category || '', 'curso', 'formacao', 'programa', 'trilha', 'redacao'],
        action: () => navigate(`/comunidade/sala-de-aula?courseId=${c.id}`),
      })
    }

    // 3.1. AULAS DO CLASSROOM (classroom_lessons)
    for (const l of lessons) {
      list.push({
        id: `lesson-${l.id}`,
        title: l.title,
        subtitle: `Aula · ${l.track || 'Classroom'}`,
        category: 'Aulas (Classroom)',
        itemType: 'aulas',
        icon: GraduationCap,
        keywords: [
          l.title,
          l.track || '',
          l.description || '',
          'aula',
          'licao',
          'conteudo',
          'classroom',
        ],
        action: () =>
          l.courseId
            ? navigate(`/comunidade/sala-de-aula?courseId=${l.courseId}&lessonId=${l.id}`)
            : navigate(`/comunidade/sala-de-aula?lessonId=${l.id}`),
      })
    }

    // 4. TURMAS
    for (const cl of classes) {
      list.push({
        id: `class-${cl.id}`,
        title: cl.name,
        subtitle: cl.courseName ? `Turma · ${cl.courseName}` : 'Turma do Portal',
        category: 'Turmas',
        itemType: 'cursos',
        icon: GraduationCap,
        keywords: [cl.name, cl.courseName || '', 'turma', 'classe'],
        action: () => navigate(`/gestao?tab=turmas&classId=${cl.id}`),
      })
    }

    // 5. POSTS DA COMUNIDADE
    for (const p of posts) {
      list.push({
        id: `post-${p.id}`,
        title: p.title,
        subtitle: `Post · ${p.communityName || 'Comunidade'}`,
        category: 'Posts',
        itemType: 'posts',
        icon: MessageSquare,
        keywords: [p.title, p.communityName || '', 'post', 'publicacao', 'feed', 'artigo'],
        action: () => navigate(`/comunidade/feed?postId=${p.id}`),
      })
    }

    // 6. EVENTOS DA COMUNIDADE
    for (const ev of events) {
      list.push({
        id: `event-${ev.id}`,
        title: ev.title,
        subtitle: ev.date
          ? `Evento · ${new Date(ev.date).toLocaleDateString('pt-BR')}`
          : 'Evento da Comunidade',
        category: 'Eventos',
        itemType: 'eventos',
        icon: Calendar,
        keywords: [ev.title, 'evento', 'live', 'encontro', 'agenda'],
        action: () => navigate('/comunidade/eventos'),
      })
    }

    // 7. GRUPOS / COMUNIDADES
    for (const cm of communities) {
      list.push({
        id: `group-${cm.id}`,
        title: cm.name,
        subtitle: 'Grupo de Estudos · Comunidade',
        category: 'Grupos',
        itemType: 'grupos',
        icon: Users,
        keywords: [cm.name, cm.slug || '', 'grupo', 'comunidade', 'canal', 'sala'],
        action: () => (cm.slug ? navigate(`/comunidade?sub=${cm.slug}`) : navigate('/comunidade')),
      })
    }

    // 8. MEMBROS DA COMUNIDADE
    for (const m of members) {
      list.push({
        id: `member-${m.id}`,
        title: m.name,
        subtitle: `Membro · ${m.role || 'aluno'}`,
        category: 'Membros',
        itemType: 'membros',
        icon: Compass,
        keywords: [m.name, m.role || '', 'membro', 'usuario', 'aluno', 'colega', 'perfil'],
        action: () => navigate(`/comunidade/membro/${m.id}`),
      })
    }

    return list
  }, [
    navigate,
    courses,
    lessons,
    classes,
    posts,
    events,
    communities,
    members,
    toggleTheme,
    isDark,
    permissions.isAdminMaster,
  ])

  // Função auxiliar para destacar o termo buscado
  const highlightMatch = useCallback((text: string, currentQuery: string) => {
    const q = currentQuery.trim()
    if (!q || !text) return text

    const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    const parts = text.split(regex)

    return parts.map((part, index) =>
      part.toLowerCase() === q.toLowerCase() ? (
        <mark
          key={index}
          className="bg-amber-300/80 dark:bg-amber-400/40 text-foreground rounded-xs px-0.5 font-black not-italic"
        >
          {part}
        </mark>
      ) : (
        part
      ),
    )
  }, [])

  // Filtragem fuzzy simples sobre títulos, subtítulos e palavras-chave + filtro por chip ativo
  const filteredCommands = useMemo(() => {
    // 1. Filtrar pelo chip de categoria se selecionado diferente de 'tudo'
    let baseList = allCommands
    if (activeChip !== 'tudo') {
      baseList = allCommands.filter((item) => {
        if (activeChip === 'posts') {
          return item.itemType === 'posts' || item.category === 'Posts'
        }
        if (activeChip === 'eventos') {
          return item.itemType === 'eventos' || item.category === 'Eventos'
        }
        if (activeChip === 'grupos') {
          return item.itemType === 'grupos' || item.category === 'Grupos'
        }
        if (activeChip === 'cursos') {
          return (
            item.itemType === 'cursos' ||
            item.category === 'Cursos & Programas' ||
            item.category === 'Turmas'
          )
        }
        if (activeChip === 'aulas') {
          return item.itemType === 'aulas' || item.category === 'Aulas (Classroom)'
        }
        if (activeChip === 'membros') {
          return item.itemType === 'membros' || item.category === 'Membros'
        }
        if (activeChip === 'rotas') {
          return item.category === 'Rotas do Portal' || item.category === 'Ações Rápidas'
        }
        return true
      })
    }

    const q = query.trim().toLowerCase()
    if (!q) return baseList

    const terms = q.split(/\s+/).filter(Boolean)

    return baseList.filter((item) => {
      const matchText = [item.title, item.subtitle || '', item.category, ...(item.keywords || [])]
        .join(' ')
        .toLowerCase()

      // Todos os termos digitados devem coincidir em algum lugar
      return terms.every((term) => matchText.includes(term))
    })
  }, [allCommands, query, activeChip])

  // Ajusta o índice selecionado caso a filtragem reduza a lista ou troque de chip
  useEffect(() => {
    setSelectedIndex(0)
  }, [query, activeChip])

  // Navegação por teclado: setas Cima/Baixo, Enter e ESC
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (filteredCommands.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % filteredCommands.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = filteredCommands[selectedIndex]
      if (selected) {
        executeAndClose(selected.action)
      }
    }
  }

  // Agrupamento dos comandos filtrados por categoria
  const groupedCommands = useMemo(() => {
    const groups: Record<string, CommandItem[]> = {}
    for (const item of filteredCommands) {
      if (!groups[item.category]) {
        groups[item.category] = []
      }
      groups[item.category].push(item)
    }
    return groups
  }, [filteredCommands])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-2xl p-0 overflow-hidden rounded-3xl border-violet-200/80 dark:border-violet-900/60 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl shadow-2xl transition-all"
        onKeyDown={handleKeyDown}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Paleta de Comandos do Portal MudarCurso</DialogTitle>
        </DialogHeader>

        {/* Campo de Busca Superior */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-violet-100 dark:border-violet-950/60 bg-muted/20">
          <Search className="h-5 w-5 text-violet-600 shrink-0" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="O que você deseja fazer ou acessar? (ex: SERPRÓ, simulado, leads, tema...)"
            autoFocus
            className="h-9 border-none bg-transparent shadow-none text-sm font-semibold text-foreground placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0 px-0"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs font-bold text-muted-foreground hover:text-foreground px-1.5 py-0.5 rounded-md hover:bg-muted"
            >
              Limpar
            </button>
          )}
          <Badge
            variant="outline"
            className="hidden sm:inline-flex text-[10px] font-mono border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300"
          >
            ESC para fechar
          </Badge>
        </div>

        {/* Chips de Filtro Rápido por Tipo */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border/40 bg-muted/10 overflow-x-auto scrollbar-none">
          {(
            [
              { id: 'tudo', label: 'Tudo', icon: Search },
              { id: 'cursos', label: 'Cursos', icon: BookOpen },
              { id: 'aulas', label: 'Aulas', icon: GraduationCap },
              { id: 'posts', label: 'Posts', icon: MessageSquare },
              { id: 'eventos', label: 'Eventos', icon: Calendar },
              { id: 'grupos', label: 'Grupos', icon: Users },
              { id: 'membros', label: 'Membros', icon: Compass },
              { id: 'rotas', label: 'Páginas/Ações', icon: Layers },
            ] as const
          ).map((chip) => {
            const isActive = activeChip === chip.id
            const ChipIcon = chip.icon
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveChip(chip.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <ChipIcon className={`h-3 w-3 ${isActive ? 'text-white' : 'opacity-70'}`} />
                <span>{chip.label}</span>
              </button>
            )
          })}
        </div>

        {/* Lista de Resultados Agrupados */}
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3.5 scrollbar-thin">
          {loading ? (
            <div className="py-12 text-center text-muted-foreground space-y-3">
              <div className="h-6 w-6 border-2 border-violet-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold">
                Buscando em cursos, aulas, posts, eventos e membros...
              </p>
            </div>
          ) : filteredCommands.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground space-y-2">
              <Search className="h-8 w-8 mx-auto text-violet-400 opacity-60" />
              <p className="text-sm font-bold text-foreground">Nenhum resultado para "{query}"</p>
              <p className="text-xs">
                Tente buscar por termos como "Redação", "Turma", "CRM", "Simulado", "Playbook" ou
                "Sala de Aula".
              </p>
            </div>
          ) : (
            Object.entries(groupedCommands).map(([category, items]) => (
              <div key={category} className="space-y-1">
                <div className="px-3 py-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                  <span>{category}</span>
                  <span className="text-[9px] font-medium opacity-60">{items.length}</span>
                </div>
                {items.map((item) => {
                  const itemIndex = filteredCommands.findIndex((cmd) => cmd.id === item.id)
                  const isSelected = itemIndex === selectedIndex
                  const Icon = item.icon

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => executeAndClose(item.action)}
                      onMouseEnter={() => setSelectedIndex(itemIndex)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-left transition-all ${
                        isSelected
                          ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md'
                          : 'hover:bg-violet-50/80 dark:hover:bg-white/5 text-foreground'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 transition-colors ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-black truncate leading-tight ${
                              isSelected ? 'text-white' : 'text-foreground'
                            }`}
                          >
                            {highlightMatch(item.title, query)}
                          </p>
                          {item.subtitle && (
                            <p
                              className={`text-[11px] truncate mt-0.5 ${
                                isSelected ? 'text-white/80' : 'text-muted-foreground'
                              }`}
                            >
                              {highlightMatch(item.subtitle, query)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <ArrowRight
                          className={`h-3.5 w-3.5 transition-transform ${
                            isSelected
                              ? 'text-white translate-x-0.5'
                              : 'text-muted-foreground opacity-40'
                          }`}
                        />
                      </div>
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        {/* Rodapé Informativo da Paleta de Comandos */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-violet-100 dark:border-violet-950/60 bg-muted/30 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono text-[10px] text-foreground font-bold">
                ↑
              </kbd>
              <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono text-[10px] text-foreground font-bold">
                ↓
              </kbd>
              <span>Navegar</span>
            </span>
            <span className="flex items-center gap-1 font-medium">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono text-[10px] text-foreground font-bold">
                Enter
              </kbd>
              <span>Selecionar</span>
            </span>
            <span className="flex items-center gap-1 font-medium">
              <kbd className="px-1.5 py-0.5 rounded bg-muted border font-mono text-[10px] text-foreground font-bold">
                ESC
              </kbd>
              <span>Fechar</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] font-bold text-violet-700 dark:text-violet-400">
            <img
              src={BRAND_ASSETS.officialLogo}
              alt="MudarCurso"
              className="h-4 w-4 rounded-md object-contain"
            />
            <span>MudarCurso Hub · Ctrl+K</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
