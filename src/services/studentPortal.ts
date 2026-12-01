import pb from '@/lib/pocketbase/client'

// 1. Types
export interface StudentShortcutItem {
  id: string
  title: string
  url: string
  icon: string
  color: string
  description?: string
}

export interface StudentShortcutsConfig {
  id: string
  user: string
  shortcuts: StudentShortcutItem[]
  widget_visibility: Record<string, boolean>
  [key: string]: any
}

export interface StudentLessonReminder {
  id: string
  user: string
  title: string
  scheduled_datetime: string
  channel: 'push' | 'email' | 'push_email'
  confirmed: boolean
  [key: string]: any
}

export interface TutorialProject {
  id: string
  user: string
  title: string
  scenes_count: number
  duration_seconds: number
  status: 'pronto' | 'em_edicao' | 'planejado'
  [key: string]: any
}

export type PlaybookArea =
  | 'Administrativo'
  | 'Saúde'
  | 'Estética'
  | 'Técnica'
  | 'Vendas'
  | 'Design'
  | 'Tecnologia'
  | 'Marketing'
  | 'Outro'

export interface PlaybookLessonNote {
  id: string
  aula_id?: string
  titulo: string
  status: 'pendente' | 'em_andamento' | 'concluido'
  ideias_chave: string[]
  como_aplicar_7_dias: string
  exemplo_pratico: string
  anotacoes_livres: string
  data_conclusao?: string
}

export interface PlaybookModuleNote {
  id: string
  modulo_real_id?: string
  modulo_numero: number
  modulo_titulo: string
  data: string
  prioridade: 'Alta' | 'Media' | 'Baixa'
  status: 'pendente' | 'em_andamento' | 'concluido'
  is_favorito: boolean
  ideias_chave: string[]
  como_aplicar_7_dias: string
  exemplo_pratico: string
  anotacoes_livres: string
  conceitos_chave: string
  insights_praticos: string
  acao_imediata: string
  aulas: PlaybookLessonNote[]
}

export interface PlaybookInitialData {
  nome_projeto: string
  nome_curso: string
  data_inicio: string
  carga_horaria: string
  area: PlaybookArea
  por_que_escolhi: string
  minha_meta: string
  objetivo_principal: string
  publico_alvo: string
  dor_a_resolver: string
  proposta_valor: string
}

export interface PlaybookHabilidadesFerramentas {
  tecnicas: string[]
  comportamentais: string[]
  ferramentas_digitais: string[]
}

export interface PlaybookPlanoAcaoItem {
  id: string
  fase: string
  dias: string
  descricao: string
  concluido: boolean
}

export interface PlaybookMicroHabito {
  id: string
  habito: string
  duracao_minutos: number
  frequencia: string
  gatilho: string
}

export interface StudentPlaybook {
  id: string
  user: string
  title: string
  current_step: string
  dados_iniciais: PlaybookInitialData
  anotacoes_modulos: PlaybookModuleNote[]
  habilidades_ferramentas: PlaybookHabilidadesFerramentas
  plano_acao_60_dias: PlaybookPlanoAcaoItem[]
  micro_habitos: PlaybookMicroHabito[]
  reflexao_final: string
  nota_importa: string
  is_public?: boolean
  share_token?: string
  last_autosaved_at?: string
  [key: string]: any
}

// 2. Shortcuts API

export const DEFAULT_SHORTCUTS: StudentShortcutItem[] = [
  {
    id: 'sc-1',
    title: 'Sala de Aula',
    url: '/comunidade/sala-de-aula',
    icon: 'GraduationCap',
    color: '#8b5cf6',
    description: 'Acesse suas aulas e trilhas',
  },
  {
    id: 'sc-2',
    title: 'Simulados',
    url: '/comunidade/simulado',
    icon: 'Zap',
    color: '#ec4899',
    description: 'Pratique com quizzes',
  },
  {
    id: 'sc-3',
    title: 'Materiais',
    url: '/comunidade/materiais',
    icon: 'FileDown',
    color: '#f59e0b',
    description: 'Resumos e PDFs para download',
  },
  {
    id: 'sc-4',
    title: 'Ranking',
    url: '/comunidade/ranking',
    icon: 'Trophy',
    color: '#10b981',
    description: 'Veja sua posição no ranking',
  },
]

export const DEFAULT_WIDGET_VISIBILITY: Record<string, boolean> = {
  shortcuts: true,
  reminders: true,
  tutorial_projects: true,
  playbook: true,
  orbit_performance: true,
}

// --- Endpoints / funções de atalhos (student_shortcuts) ---

export async function getStudentShortcuts(userId: string): Promise<StudentShortcutsConfig> {
  const masterList = DEFAULT_SHORTCUTS
  try {
    const record = await pb
      .collection('student_shortcuts')
      .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
    return record
  } catch {
    const initial: Partial<StudentShortcutsConfig> = {
      user: userId,
      shortcuts: masterList,
      widget_visibility: DEFAULT_WIDGET_VISIBILITY,
    }
    try {
      const created = await pb
        .collection('student_shortcuts')
        .create<StudentShortcutsConfig>(initial)
      return created
    } catch {
      // Corrida de upsert: outra chamada pode ter criado o registro entre o
      // getFirstListItem e o create (índice único por `user` → 400). Reencontra
      // e devolve o registro real em vez de cair no fallback local.
      try {
        const raced = await pb
          .collection('student_shortcuts')
          .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
        return raced
      } catch {
        return {
          id: 'local-temp',
          user: userId,
          shortcuts: masterList,
          widget_visibility: DEFAULT_WIDGET_VISIBILITY,
        }
      }
    }
  }
}

export async function updateStudentShortcuts(
  id: string,
  data: Partial<StudentShortcutsConfig>,
): Promise<StudentShortcutsConfig> {
  if (id === 'local-temp') {
    // Registro em modo local (id sentinela do fallback silencioso): resolve o
    // registro real do usuário — reencontra por `user` e atualiza, ou cria —
    // em vez de criar direto (que viola o índice único de `user` quando o
    // registro já existe, gerando "Failed to create record"/404 no /aluno).
    const userId = (data.user as string) || pb.authStore.model?.id
    if (userId) {
      const payload = {
        user: userId,
        shortcuts: data.shortcuts || DEFAULT_SHORTCUTS,
        widget_visibility: data.widget_visibility || DEFAULT_WIDGET_VISIBILITY,
      }
      try {
        const existing = await pb
          .collection('student_shortcuts')
          .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
        return await pb
          .collection('student_shortcuts')
          .update<StudentShortcutsConfig>(existing.id, payload)
      } catch {
        /* registro ainda não existe: segue para criar */
      }
      try {
        return await pb.collection('student_shortcuts').create<StudentShortcutsConfig>(payload)
      } catch {
        /* sem permissão de create: mantém estado local honesto */
      }
    }
    return {
      id: 'local-temp',
      user: userId || '',
      shortcuts: data.shortcuts || DEFAULT_SHORTCUTS,
      widget_visibility: data.widget_visibility || DEFAULT_WIDGET_VISIBILITY,
    }
  }
  try {
    return await pb.collection('student_shortcuts').update<StudentShortcutsConfig>(id, data)
  } catch {
    // Upsert à prova de corrida: o registro pode não existir mais (ou nunca ter
    // existido com esse id). Reencontra por `user` e atualiza; sem registro,
    // cria — evitando 400 do índice único e 404 de update.
    const userId =
      (data.user as string) ||
      (typeof pb.authStore.model?.id === 'string' ? (pb.authStore.model?.id as string) : '')
    if (!userId) throw new Error('Usuário não autenticado para salvar atalhos.')
    const payload = {
      user: userId,
      shortcuts: data.shortcuts || DEFAULT_SHORTCUTS,
      widget_visibility: data.widget_visibility || DEFAULT_WIDGET_VISIBILITY,
    }
    try {
      const existing = await pb
        .collection('student_shortcuts')
        .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
      return await pb.collection('student_shortcuts').update<StudentShortcutsConfig>(existing.id, {
        ...payload,
        shortcuts: data.shortcuts || existing.shortcuts || DEFAULT_SHORTCUTS,
        widget_visibility: data.widget_visibility || existing.widget_visibility,
      })
    } catch {
      try {
        return await pb.collection('student_shortcuts').create<StudentShortcutsConfig>(payload)
      } catch {
        // Corrida de create (índice único por `user`): reencontra o registro
        const raced = await pb
          .collection('student_shortcuts')
          .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
        return raced
      }
    }
  }
}

// 3. Lesson Reminders API
export async function listStudentReminders(userId: string): Promise<StudentLessonReminder[]> {
  try {
    const list = await pb
      .collection('student_lesson_reminders')
      .getFullList<StudentLessonReminder>({
        filter: `user="${userId}"`,
        sort: '-created',
      })
    return list
  } catch (err) {
    // Sem lembretes = lista vazia real; nunca inventar lembrete fictício.
    console.warn('[studentPortal] listStudentReminders erro:', err)
    return []
  }
}

export async function createStudentReminder(
  userId: string,
  data: {
    title: string
    scheduled_datetime: string
    channel: 'push' | 'email' | 'push_email'
    confirmed?: boolean
  },
): Promise<StudentLessonReminder> {
  return await pb.collection('student_lesson_reminders').create<StudentLessonReminder>({
    user: userId,
    title: data.title,
    scheduled_datetime: data.scheduled_datetime,
    channel: data.channel,
    confirmed: data.confirmed ?? true,
  })
}

export async function toggleReminderConfirmation(id: string, confirmed: boolean): Promise<void> {
  await pb.collection('student_lesson_reminders').update(id, { confirmed })
}

export async function deleteStudentReminder(id: string): Promise<void> {
  await pb.collection('student_lesson_reminders').delete(id)
}

// 4. Tutorial Projects API
export async function listTutorialProjects(userId: string): Promise<TutorialProject[]> {
  try {
    const list = await pb.collection('tutorial_projects').getFullList<TutorialProject>({
      filter: `user="${userId}"`,
      sort: '-created',
    })
    return list
  } catch (err) {
    // Sem projetos = lista vazia real; nunca inventar projeto fictício.
    console.warn('[studentPortal] listTutorialProjects erro:', err)
    return []
  }
}

export async function createTutorialProject(
  userId: string,
  data: {
    title: string
    scenes_count?: number
    duration_seconds?: number
    status?: 'pronto' | 'em_edicao' | 'planejado'
  },
): Promise<TutorialProject> {
  return await pb.collection('tutorial_projects').create<TutorialProject>({
    user: userId,
    title: data.title,
    scenes_count: data.scenes_count || 3,
    duration_seconds: data.duration_seconds || 15,
    status: data.status || 'planejado',
  })
}

// 5. Playbook API
export const PLAYBOOK_AREAS: PlaybookArea[] = [
  'Administrativo',
  'Saúde',
  'Estética',
  'Técnica',
  'Vendas',
  'Design',
  'Tecnologia',
  'Marketing',
  'Outro',
]

export const NOTA_QUE_IMPORTA_OFICIAL =
  'Conhecimento sem prática vira peso. Faça uma escolha pequena e consistente hoje — a soma dessas escolhas é o que cria resultado. Você tem mais potência do que imagina; só falta transformar o impulso em rotina.'

export const DEFAULT_PLAYBOOK_DATA: Omit<StudentPlaybook, 'id' | 'user'> = {
  title: 'Playbook - Método MUDAR',
  current_step: '1',
  dados_iniciais: {
    nome_projeto: 'Minha Transição de Carreira & Domínio Prático',
    nome_curso: 'Gestão em Tecnologia & Método MUDAR',
    data_inicio: '15/09/2026',
    carga_horaria: '120h',
    area: 'Tecnologia',
    por_que_escolhi:
      'Para estruturar minha metodologia de trabalho, dominar ferramentas digitais e conquistar reconhecimento profissional de alto impacto.',
    minha_meta:
      'Concluir os 4 módulos essenciais, preencher o playbook de cada aula e publicar meu portfólio prático nos próximos 60 dias.',
    objetivo_principal:
      'Conquistar minha primeira oportunidade profissional estruturada aplicando o Método MUDAR.',
    publico_alvo:
      'Empresas de tecnologia, agências criativas e clientes de serviços de alto valor.',
    dor_a_resolver: 'Falta de portfólio prático comprovado e rotina de estudos consistente.',
    proposta_valor:
      'Entrega ágil, domínio das ferramentas essenciais e metodologia validada de execução.',
  },
  anotacoes_modulos: [
    {
      id: 'mod-1',
      modulo_numero: 1,
      modulo_titulo: 'Módulo 1: Fundamentos & Diagnóstico',
      data: '20/09/2026',
      prioridade: 'Alta',
      status: 'concluido',
      is_favorito: true,
      ideias_chave: [
        'Autoavaliação e mapeamento de lacunas operacionais',
        'Eliminar excesso de teoria focando em 1 projeto prático semanal',
        'Rotina de foco sem distrações usando blocos de tempo',
      ],
      como_aplicar_7_dias:
        'Mapear as 3 habilidades prioritárias para desenvolver nos próximos 15 dias.',
      exemplo_pratico: 'Criar uma planilha de diagnóstico e auditar o tempo gasto em estudos.',
      anotacoes_livres: 'A clareza do diagnóstico define a velocidade do progresso.',
      conceitos_chave: 'Autoavaliação, mapeamento de lacunas, rotina de foco sem distrações.',
      insights_praticos: 'Eliminar o excesso de teoria; focar em 1 projeto prático por semana.',
      acao_imediata: 'Mapear 3 habilidades prioritárias para desenvolver nos próximos 15 dias.',
      aulas: [
        {
          id: 'les-1-1',
          titulo: 'Aula 1: O Método MUDAR e a Jornada do Aluno',
          status: 'concluido',
          ideias_chave: [
            'As 5 etapas: Mapear, Unir, Desenvolver, Apresentar, Realizar',
            'Como transformar aprendizado passivo em execução diária',
            'O valor da evidência sobre a opinião',
          ],
          como_aplicar_7_dias: 'Definir meu horário diário sagrado de estudos.',
          exemplo_pratico: 'Montar meu espaço de estudo livre de celular.',
          anotacoes_livres: 'Começar pelo diagnóstico da minha rotina atual.',
        },
        {
          id: 'les-1-2',
          titulo: 'Aula 2: Diagnóstico de Competências e Metas 360',
          status: 'concluido',
          ideias_chave: [
            'Matriz de competências técnicas vs comportamentais',
            'Como identificar meus pontos fortes aceleradores',
            'Evitar a armadilha de estudar apenas o que já domino',
          ],
          como_aplicar_7_dias: 'Preencher a autoavaliação inicial do curso.',
          exemplo_pratico: 'Listar 3 feedbacks recebidos recentemente.',
          anotacoes_livres: 'Focar em suprir a lacuna mais crítica primeiro.',
        },
      ],
    },
    {
      id: 'mod-2',
      modulo_numero: 2,
      modulo_titulo: 'Módulo 2: Arquitetura do Portfólio',
      data: '28/09/2026',
      prioridade: 'Alta',
      status: 'em_andamento',
      is_favorito: true,
      ideias_chave: [
        'Cases reais com problema, solução, métricas e comprovação técnica',
        'Documentar o processo decisório, não apenas o produto final',
        'Estruturação em narrativa clara para recrutadores e clientes',
      ],
      como_aplicar_7_dias:
        'Construir a estrutura do primeiro case no Typing Lab e Portfólio MudarCurso.',
      exemplo_pratico: 'Montar um mini-projeto reproduzindo uma demanda profissional real.',
      anotacoes_livres: 'Quem documenta o processo prova competência sem precisar insistir.',
      conceitos_chave: 'Cases reais com problema, solução, métricas e comprovação técnica.',
      insights_praticos: 'Documentar o processo decisório, não apenas o resultado final.',
      acao_imediata: 'Construir a estrutura do primeiro case no Typing Lab e Portfólio MudarCurso.',
      aulas: [
        {
          id: 'les-2-1',
          titulo: 'Aula 1: A Anatomia de um Case Irresistível',
          status: 'concluido',
          ideias_chave: [
            'Contextualizar o problema com dados reais',
            'Explicar o racional da solução adotada',
            'Evidenciar os resultados e lições aprendidas',
          ],
          como_aplicar_7_dias: 'Escrever o resumo do meu primeiro case.',
          exemplo_pratico: 'Estruturar o case no formato Problema-Solução-Resultado.',
          anotacoes_livres: 'Evidências concretas superam promessas.',
        },
      ],
    },
    {
      id: 'mod-3',
      modulo_numero: 3,
      modulo_titulo: 'Módulo 3: Ferramentas & Agilidade com IA',
      data: '08/10/2026',
      prioridade: 'Media',
      status: 'em_andamento',
      is_favorito: false,
      ideias_chave: [
        'Donna Explica e copilotos no-code na prática diária',
        'Automação de tarefas repetitivas para focar no raciocínio crítico',
        'Prompts estruturados para revisão, síntese e ideação',
      ],
      como_aplicar_7_dias: 'Configurar meus prompts diários de estudo e revisão ativa.',
      exemplo_pratico: 'Usar Donna IA para gerar 5 flashcards da última aula assistida.',
      anotacoes_livres: 'A IA não substitui quem pensa; substitui quem apenas copia.',
      conceitos_chave: 'Donna Explica, copilotos no-code, automação de tarefas repetitivas.',
      insights_praticos: 'Usar IA para revisar rascunhos, gerar flashcards e simular entrevistas.',
      acao_imediata: 'Configurar meus prompts diários de estudo e revisão ativa.',
      aulas: [],
    },
    {
      id: 'mod-4',
      modulo_numero: 4,
      modulo_titulo: 'Módulo 4: Apresentação & Posicionamento de Mercado',
      data: '20/10/2026',
      prioridade: 'Alta',
      status: 'pendente',
      is_favorito: false,
      ideias_chave: [
        'Pitch de 60 segundos com proposta clara de valor',
        'LinkedIn otimizado focado em palavras-chave e projetos reais',
        'Abordagem consultiva e postura profissional proativa',
      ],
      como_aplicar_7_dias: 'Publicar o resumo do meu playbook no feed oficial da comunidade.',
      exemplo_pratico: 'Gravar meu pitch de 60 segundos e avaliar clareza e ritmo.',
      anotacoes_livres:
        'Posicionamento é a soma da sua competência com a sua coragem de se mostrar.',
      conceitos_chave: 'Pitch de 60 segundos, LinkedIn otimizado, abordagem consultiva.',
      insights_praticos: 'Conectar-se com mentores e participar dos duelos de XP na comunidade.',
      acao_imediata: 'Publicar o resumo do meu primeiro módulo no feed oficial.',
      aulas: [],
    },
  ],
  habilidades_ferramentas: {
    tecnicas: [
      'Planejamento de Estudos 360',
      'Metodologia MUDAR (Mapear, Unir, Desenvolver, Apresentar, Realizar)',
      'Construção de Portfólio Baseado em Evidências',
      'Digitação Rápida e Produtividade Operacional',
    ],
    comportamentais: [
      'Disciplina e Gestão do Tempo',
      'Comunicação Assertiva com Equipes',
      'Resolução Prática de Problemas',
      'Aprendizado Contínuo (Lifelong Learning)',
    ],
    ferramentas_digitais: [
      'Plataforma MudarCurso (Sala do Aluno, Flashcards, Simulados)',
      'Donna Copiloto de IA',
      'Google Workspace / Pacote Office',
      'Canva & Packs Profissionais',
    ],
  },
  plano_acao_60_dias: [
    {
      id: 'act-1',
      fase: 'Dias 1 a 15',
      dias: '1–15',
      descricao:
        'Concluir os tutoriais essenciais, configurar perfil completo e validar metas semanais no Planner 360.',
      concluido: true,
    },
    {
      id: 'act-2',
      fase: 'Dias 16 a 30',
      dias: '16–30',
      descricao:
        'Finalizar a primeira trilha de cursos prioritária e acumular 500 XP em simulados e exercícios.',
      concluido: false,
    },
    {
      id: 'act-3',
      fase: 'Dias 31 a 45',
      dias: '31–45',
      descricao:
        'Desenvolver o primeiro projeto do portfólio prático e submeter para revisão na comunidade.',
      concluido: false,
    },
    {
      id: 'act-4',
      fase: 'Dias 46 a 60',
      dias: '46–60',
      descricao:
        'Emitir o primeiro certificado oficial, gerar resumo PDF e iniciar contatos profissionais qualificados.',
      concluido: false,
    },
  ],
  micro_habitos: [
    {
      id: 'hab-1',
      habito: 'Revisão ativa de 10 flashcards no MudarCurso',
      duracao_minutos: 5,
      frequencia: 'Diária (manhã)',
      gatilho: 'Após o café da manhã',
    },
    {
      id: 'hab-2',
      habito: '1 aula cronometrada ou prática no Typing Lab',
      duracao_minutos: 15,
      frequencia: 'Segunda a Sexta',
      gatilho: 'Ao abrir o computador para estudar',
    },
    {
      id: 'hab-3',
      habito: '1 pergunta estratégica ao Donna Copiloto de IA',
      duracao_minutos: 5,
      frequencia: 'Diária',
      gatilho: 'Durante as anotações do módulo',
    },
    {
      id: 'hab-4',
      habito: 'Interação construtiva no Feed ou grupo de estudos',
      duracao_minutos: 10,
      frequencia: '3x por semana',
      gatilho: 'No encerramento da sessão de estudos',
    },
  ],
  reflexao_final:
    'O sucesso no Método MUDAR não depende de genialidade, mas de consistência diária e aplicação prática imediata de cada conhecimento absorvido.',
  nota_importa: NOTA_QUE_IMPORTA_OFICIAL,
}

export async function getStudentPlaybook(userId: string): Promise<StudentPlaybook> {
  try {
    const record = await pb
      .collection('student_playbooks')
      .getFirstListItem<StudentPlaybook>(`user="${userId}"`)

    // Normalização das anotações de módulos para garantir que 'aulas' e os novos campos existam
    const normalizedModulos: PlaybookModuleNote[] = (
      Array.isArray(record.anotacoes_modulos) && record.anotacoes_modulos.length > 0
        ? record.anotacoes_modulos
        : DEFAULT_PLAYBOOK_DATA.anotacoes_modulos
    ).map((m: any, idx: number) => ({
      id: m.id || `mod-${idx + 1}`,
      modulo_numero: m.modulo_numero || idx + 1,
      modulo_titulo: m.modulo_titulo || `Módulo ${idx + 1}`,
      modulo_real_id: m.modulo_real_id,
      data: m.data || '',
      prioridade: m.prioridade || 'Media',
      status: m.status || 'pendente',
      is_favorito: Boolean(m.is_favorito),
      ideias_chave: Array.isArray(m.ideias_chave)
        ? m.ideias_chave
        : m.conceitos_chave
          ? [m.conceitos_chave]
          : ['', '', ''],
      como_aplicar_7_dias: m.como_aplicar_7_dias || m.acao_imediata || '',
      exemplo_pratico: m.exemplo_pratico || m.insights_praticos || '',
      anotacoes_livres: m.anotacoes_livres || '',
      conceitos_chave: m.conceitos_chave || '',
      insights_praticos: m.insights_praticos || '',
      acao_imediata: m.acao_imediata || '',
      aulas: Array.isArray(m.aulas)
        ? m.aulas.map((l: any, lIdx: number) => ({
            id: l.id || `les-${idx + 1}-${lIdx + 1}`,
            aula_id: l.aula_id,
            titulo: l.titulo || `Aula ${lIdx + 1}`,
            status: l.status || 'pendente',
            ideias_chave: Array.isArray(l.ideias_chave) ? l.ideias_chave : ['', '', ''],
            como_aplicar_7_dias: l.como_aplicar_7_dias || '',
            exemplo_pratico: l.exemplo_pratico || '',
            anotacoes_livres: l.anotacoes_livres || '',
            data_conclusao: l.data_conclusao || '',
          }))
        : [],
    }))

    // Normalização dos dados iniciais
    const dadosIniciais: PlaybookInitialData = {
      ...DEFAULT_PLAYBOOK_DATA.dados_iniciais,
      ...(record.dados_iniciais || {}),
      nome_projeto:
        record.dados_iniciais?.nome_projeto || DEFAULT_PLAYBOOK_DATA.dados_iniciais.nome_projeto,
      nome_curso:
        record.dados_iniciais?.nome_curso || DEFAULT_PLAYBOOK_DATA.dados_iniciais.nome_curso,
      data_inicio:
        record.dados_iniciais?.data_inicio || DEFAULT_PLAYBOOK_DATA.dados_iniciais.data_inicio,
      carga_horaria:
        record.dados_iniciais?.carga_horaria || DEFAULT_PLAYBOOK_DATA.dados_iniciais.carga_horaria,
      area:
        (record.dados_iniciais?.area as PlaybookArea) || DEFAULT_PLAYBOOK_DATA.dados_iniciais.area,
      por_que_escolhi:
        record.dados_iniciais?.por_que_escolhi ||
        DEFAULT_PLAYBOOK_DATA.dados_iniciais.por_que_escolhi,
      minha_meta:
        record.dados_iniciais?.minha_meta || DEFAULT_PLAYBOOK_DATA.dados_iniciais.minha_meta,
      objetivo_principal:
        record.dados_iniciais?.objetivo_principal ||
        DEFAULT_PLAYBOOK_DATA.dados_iniciais.objetivo_principal,
    }

    return {
      ...record,
      dados_iniciais: dadosIniciais,
      anotacoes_modulos: normalizedModulos,
      habilidades_ferramentas:
        record.habilidades_ferramentas || DEFAULT_PLAYBOOK_DATA.habilidades_ferramentas,
      plano_acao_60_dias:
        Array.isArray(record.plano_acao_60_dias) && record.plano_acao_60_dias.length > 0
          ? record.plano_acao_60_dias
          : DEFAULT_PLAYBOOK_DATA.plano_acao_60_dias,
      micro_habitos:
        Array.isArray(record.micro_habitos) && record.micro_habitos.length > 0
          ? record.micro_habitos
          : DEFAULT_PLAYBOOK_DATA.micro_habitos,
      reflexao_final: record.reflexao_final || DEFAULT_PLAYBOOK_DATA.reflexao_final,
      // Garante a Nota que Importa oficial conforme requisito
      nota_importa: record.nota_importa || NOTA_QUE_IMPORTA_OFICIAL,
    }
  } catch {
    const initial: Partial<StudentPlaybook> = {
      user: userId,
      ...DEFAULT_PLAYBOOK_DATA,
      is_public: false,
      share_token: `playbook-${userId.slice(0, 8)}-${Date.now()}`,
    }
    try {
      const created = await pb.collection('student_playbooks').create<StudentPlaybook>(initial)
      return created
    } catch {
      return {
        id: 'local-temp',
        user: userId,
        ...DEFAULT_PLAYBOOK_DATA,
      }
    }
  }
}

export async function saveStudentPlaybook(
  id: string,
  data: Partial<StudentPlaybook>,
): Promise<StudentPlaybook> {
  // Remove campos readonly/sistema que o PocketBase rejeita (a página salva o objeto completo)
  const {
    id: _ignoredId,
    created: _ignoredCreated,
    updated: _ignoredUpdated,
    ...rest
  } = data as Record<string, unknown>
  const payload: Record<string, unknown> = {
    ...rest,
    last_autosaved_at: new Date().toISOString(),
  }

  // Registro em modo local (id sentinela 'local-temp', fallback silencioso do
  // getStudentPlaybook): resolve o registro real do usuário — reencontra por
  // `user` e atualiza, ou cria — em vez de dar PATCH em id inexistente (erro
  // "resource wasn't found" / 404 ao salvar o Playbook em /aluno/playbook).
  if (id === 'local-temp') {
    const userId = data.user || pb.authStore.model?.id
    if (!userId) {
      throw new Error('Usuário não autenticado: não foi possível salvar o Playbook.')
    }
    try {
      const existing = await pb
        .collection('student_playbooks')
        .getFirstListItem<StudentPlaybook>(`user="${userId}"`)
      return await pb.collection('student_playbooks').update<StudentPlaybook>(existing.id, payload)
    } catch {
      /* registro ainda não existe: segue para criar */
    }
    return await pb.collection('student_playbooks').create<StudentPlaybook>({
      ...payload,
      user: userId,
    })
  }

  const updated = await pb.collection('student_playbooks').update<StudentPlaybook>(id, payload)
  return updated
}

/**
 * Busca aulas reais em classroom_lessons vinculadas a um curso ou módulo
 */
export async function listRealLessonsForCourseOrModule(options?: {
  moduleId?: string
  courseId?: string
}): Promise<
  { id: string; title: string; order: number; module_id?: string; duration_minutes?: number }[]
> {
  try {
    const filters: string[] = ['published = true']
    if (options?.moduleId) {
      filters.push(`module_id = "${options.moduleId}"`)
    } else if (options?.courseId) {
      filters.push(`course_id = "${options.courseId}"`)
    }

    const lessons = await pb.collection('classroom_lessons').getFullList<{
      id: string
      title: string
      order: number
      module_id?: string
      duration_minutes?: number
    }>({
      filter: filters.join(' && '),
      sort: 'order',
      requestKey: null,
    })
    return lessons
  } catch (err) {
    console.warn('listRealLessonsForCourseOrModule non-fatal:', err)
    return []
  }
}

/**
 * Busca lista de cursos disponíveis para seleção nos dados iniciais
 */
export async function listAvailableCourses(): Promise<
  { id: string; title: string; track?: string }[]
> {
  try {
    const records = await pb
      .collection('courses')
      .getFullList<{ id: string; title: string; slug?: string }>({
        filter: 'active = true || is_published = true',
        fields: 'id,title,slug',
        sort: 'title',
        requestKey: null,
      })
    return records.map((c) => ({
      id: c.id,
      title: c.title,
      track: c.title.includes('Redação') ? 'Redação' : 'Tecnologia',
    }))
  } catch (err) {
    console.warn('listAvailableCourses fetch notice:', err)
  }

  // Sem cursos publicados no banco = lista vazia real; nunca inventar cursos.
  return []
}

/**
 * Busca todos os módulos e aulas reais de um curso para vincular ao Playbook
 */
export async function listCourseStructureWithLessons(courseId?: string): Promise<{
  modules: {
    id: string
    title: string
    order: number
    lessons: { id: string; title: string; order: number; duration_minutes?: number }[]
  }[]
}> {
  try {
    let moduleFilter = ''
    let lessonFilter = 'published = true'

    if (courseId) {
      moduleFilter = `course = "${courseId}" || course_id = "${courseId}"`
      lessonFilter = `published = true && (course_id = "${courseId}" || course = "${courseId}")`
    }

    const [modulesRes, lessonsRes] = await Promise.all([
      pb
        .collection('course_modules')
        .getFullList<{ id: string; title: string; order?: number }>({
          filter: moduleFilter || undefined,
          sort: 'order',
          requestKey: null,
        })
        .catch(() => []),
      pb
        .collection('classroom_lessons')
        .getFullList<{
          id: string
          title: string
          order: number
          module_id?: string
          duration_minutes?: number
        }>({
          filter: lessonFilter,
          sort: 'order',
          requestKey: null,
        })
        .catch(() => []),
    ])

    const grouped: {
      id: string
      title: string
      order: number
      lessons: { id: string; title: string; order: number; duration_minutes?: number }[]
    }[] = []

    if (modulesRes.length > 0) {
      modulesRes.forEach((m, idx) => {
        const mLessons = lessonsRes
          .filter((l) => l.module_id === m.id)
          .map((l, lIdx) => ({
            id: l.id,
            title: l.title || `Aula ${lIdx + 1}`,
            order: l.order || lIdx + 1,
            duration_minutes: l.duration_minutes,
          }))

        grouped.push({
          id: m.id,
          title: m.title || `Módulo ${idx + 1}`,
          order: m.order || idx + 1,
          lessons: mLessons,
        })
      })
    } else if (lessonsRes.length > 0) {
      // Se não houver course_modules cadastrados separadamente, agrupa por módulo lógico ou exibe todas no primeiro
      grouped.push({
        id: 'mod-real-default',
        title: 'Módulo Principal',
        order: 1,
        lessons: lessonsRes.map((l, lIdx) => ({
          id: l.id,
          title: l.title,
          order: l.order || lIdx + 1,
          duration_minutes: l.duration_minutes,
        })),
      })
    }

    return { modules: grouped }
  } catch (err) {
    console.warn('listCourseStructureWithLessons non-fatal:', err)
    return { modules: [] }
  }
}

// 6. Onboarding Progress API (student_onboarding_progress — índice único por `user`)

export interface StudentOnboardingProgress {
  id: string
  user?: string
  watched_tutorials?: string[]
  completed_missions?: string[]
  claimed_xp_missions?: string[]
  total_xp_earned?: number
  guided_tour_done?: boolean
  enrollment_type?: string
  course_title?: string
  step_timeline?: unknown[]
  skipped?: boolean
  completed?: boolean
  completed_at?: string
  [key: string]: any
}

export async function getStudentOnboardingProgress(
  userId: string,
): Promise<StudentOnboardingProgress> {
  try {
    return await pb
      .collection('student_onboarding_progress')
      .getFirstListItem<StudentOnboardingProgress>(`user="${userId}"`)
  } catch (err: any) {
    // 404 (sem registro) → cria com defaults. Upsert à prova de corrida:
    // o índice único por `user` pode devolver 400 se outra chamada criar
    // o registro entre o get e o create — nesse caso reencontra.
    const isNotFound =
      err?.status === 404 || /not found|doesn't exist|não existe/i.test(String(err?.message || err))
    if (!isNotFound) throw err
    const defaults: Partial<StudentOnboardingProgress> = {
      user: userId,
      watched_tutorials: [],
      completed_missions: [],
      claimed_xp_missions: [],
      total_xp_earned: 0,
      guided_tour_done: false,
      skipped: false,
      completed: false,
      step_timeline: [],
    }
    try {
      return await pb
        .collection('student_onboarding_progress')
        .create<StudentOnboardingProgress>(defaults)
    } catch {
      try {
        return await pb
          .collection('student_onboarding_progress')
          .getFirstListItem<StudentOnboardingProgress>(`user="${userId}"`)
      } catch (retryErr) {
        console.warn('[studentPortal] getStudentOnboardingProgress erro:', retryErr)
        throw retryErr
      }
    }
  }
}

export async function updateStudentOnboardingProgress(
  id: string,
  data: Partial<StudentOnboardingProgress>,
): Promise<StudentOnboardingProgress> {
  return await pb
    .collection('student_onboarding_progress')
    .update<StudentOnboardingProgress>(id, data)
}

export async function creditUserXp(userId: string, amount: number): Promise<void> {
  try {
    const user = await pb
      .collection('users')
      .getOne<{ xp_total?: number; xp_month?: number }>(userId)
    const xpTotal = (typeof user.xp_total === 'number' ? user.xp_total : 0) + amount
    const xpMonth = (typeof user.xp_month === 'number' ? user.xp_month : 0) + amount
    await pb.collection('users').update(userId, {
      xp_total: xpTotal,
      xp_month: xpMonth,
    })
  } catch (err) {
    console.warn('[studentPortal] creditUserXp erro:', err)
  }
}

// 7. Atalhos mestre: persiste a lista mestra de atalhos (update-first por
// `user`, create em 404 — mesmo padrão upsert de updateStudentShortcuts)
export async function saveMasterShortcuts(masterList: StudentShortcutItem[]): Promise<void> {
  const userId = pb.authStore.model?.id as string | undefined
  if (!userId) throw new Error('Usuário não autenticado para salvar atalhos.')
  const payload = { user: userId, shortcuts: masterList }
  try {
    const existing = await pb
      .collection('student_shortcuts')
      .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
    await pb.collection('student_shortcuts').update<StudentShortcutsConfig>(existing.id, {
      ...payload,
      widget_visibility: existing.widget_visibility || DEFAULT_WIDGET_VISIBILITY,
    })
  } catch {
    try {
      await pb.collection('student_shortcuts').create<StudentShortcutsConfig>({
        ...payload,
        widget_visibility: DEFAULT_WIDGET_VISIBILITY,
      })
    } catch {
      // Corrida de create (índice único por `user`): reencontra e atualiza.
      const raced = await pb
        .collection('student_shortcuts')
        .getFirstListItem<StudentShortcutsConfig>(`user="${userId}"`)
      await pb.collection('student_shortcuts').update<StudentShortcutsConfig>(raced.id, {
        ...payload,
        widget_visibility: raced.widget_visibility || DEFAULT_WIDGET_VISIBILITY,
      })
    }
  }
}

// 8. Ordem padrão de renderização dos widgets do portal do aluno (/aluno).
// Consumida por src/pages/StudentPortal.tsx — os ids seguem exatamente a
// sequência dos blocos renderizados por aquele componente.
export const DEFAULT_WIDGETS_ORDER = [
  'atalhos',
  'lembretes',
  'metricas_topo',
  'atividades_recentes',
] as const
