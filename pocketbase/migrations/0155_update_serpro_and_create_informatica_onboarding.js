migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('onboarding_configs')
    if (!col) return

    // 1) ATUALIZA (upsert por scope_type=course + scope_id='18e6ascmpbtb1gf') o registro do SERPRÓ
    let serproRecord = null
    try {
      serproRecord = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'course', sid: '18e6ascmpbtb1gf' },
      )
    } catch (_) {}

    const serproChecklist = [
      {
        id: 'serpro_step_1',
        title: 'Complete seu perfil e ative as notificações',
        desc: 'Atualize seus dados, configure seus alertas de aulas e personalize sua jornada.',
        icon: 'user',
        link: '/comunidade/perfil',
        target_url: '/comunidade/perfil',
      },
      {
        id: 'serpro_step_2',
        title: 'Assista à primeira aula do Módulo 1 e marque como concluída',
        desc: 'Inicie os fundamentos de infraestrutura e edital do SERPRÓ na Sala de Aula.',
        icon: 'play',
        link: '/comunidade/sala-de-aula',
        target_url: '/comunidade/sala-de-aula',
      },
      {
        id: 'serpro_step_3',
        title: 'Se apresente no Chat da Turma',
        desc: 'Conecte-se com seus colegas e tutores no chat oficial da Turma SERPRÓ.',
        icon: 'users',
        link: '/comunidade/grupos',
        target_url: '/comunidade/grupos',
      },
      {
        id: 'serpro_step_4',
        title: 'Participe da próxima chamada ao vivo — terça e quinta, 19h',
        desc: 'Tire dúvidas diretamente com os instrutores nas transmissões interativas.',
        icon: 'video',
        link: '/comunidade/eventos',
        target_url: '/comunidade/eventos',
      },
    ]

    const serproTitle = 'Bem-vindo ao SERPRÓ! 🎯'
    const serproSubtitle = 'Sua aprovação começa com o primeiro clique'
    const serproWelcomeMessage =
      'Que alegria ter você aqui! 🎉 O SERPRÓ foi feito para quem quer mudar de curso e mudar de vida: informática avançada na prática, método de estudo comprovado e mentoria ao vivo duas vezes por semana. Você não vai estudar sozinho — aqui é comunidade, é passo a passo e é pra frente. Comece pelo primeiro passo abaixo e sinta a diferença já na primeira semana.'

    if (serproRecord) {
      serproRecord.set('title', serproTitle)
      serproRecord.set('subtitle', serproSubtitle)
      serproRecord.set('welcome_message', serproWelcomeMessage)
      serproRecord.set('active', true)
      // Preservar checklist existente ou atualizar se vazio
      const currentChecklist = serproRecord.get('checklist_items')
      if (!currentChecklist || (Array.isArray(currentChecklist) && currentChecklist.length === 0)) {
        serproRecord.set('checklist_items', serproChecklist)
      }
      app.save(serproRecord)
    } else {
      const newSerpro = new Record(col)
      newSerpro.set('scope_type', 'course')
      newSerpro.set('scope_id', '18e6ascmpbtb1gf')
      newSerpro.set('title', serproTitle)
      newSerpro.set('subtitle', serproSubtitle)
      newSerpro.set('welcome_message', serproWelcomeMessage)
      newSerpro.set('checklist_items', serproChecklist)
      newSerpro.set('active', true)
      app.save(newSerpro)
    }

    // 2) CRIA (se não existir, verificando por scope_type=course + scope_id='rquat03qlyrt9pz') o onboarding de Informática Essencial
    let infoRecord = null
    try {
      infoRecord = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'course', sid: 'rquat03qlyrt9pz' },
      )
    } catch (_) {}

    const infoChecklist = [
      {
        id: 'info_step_1',
        title: 'Complete seu perfil e ative as notificações',
        desc: 'Atualize seus dados e receba avisos das próximas aulas.',
        icon: 'user',
        link: '/comunidade/perfil',
        target_url: '/comunidade/perfil',
      },
      {
        id: 'info_step_2',
        title: 'Conclua sua primeira aula',
        desc: 'Comece pelo Módulo 1 e marque como concluída — a sequência destrava a próxima.',
        icon: 'play',
        link: '/comunidade/sala-de-aula',
        target_url: '/comunidade/sala-de-aula',
      },
      {
        id: 'info_step_3',
        title: 'Se apresente no Chat da Turma',
        desc: 'Diga olá! Estudar em comunidade acelera tudo.',
        icon: 'message',
        link: '/comunidade/grupos',
        target_url: '/comunidade/grupos',
      },
      {
        id: 'info_step_4',
        title: 'Explore o lab de digitação',
        desc: 'Meça sua velocidade e acompanhe seu progresso.',
        icon: 'keyboard',
        link: '/comunidade/sala-de-aula',
        target_url: '/comunidade/sala-de-aula',
      },
    ]

    const infoTitle = 'Bem-vindo à Informática Essencial! 💻'
    const infoSubtitle = 'Do zero ao domínio do computador, no seu ritmo'
    const infoWelcomeMessage =
      'Bem-vindo à formação que já ajudou quem nunca tinha ligado um computador a dominar o Pacote Office! Aqui você aprende fazendo: aulas curtas, prática guiada e um portfólio real no final. Marque os passos abaixo conforme avança — e lembre-se: todo especialista um dia foi iniciante.'

    if (infoRecord) {
      infoRecord.set('title', infoTitle)
      infoRecord.set('subtitle', infoSubtitle)
      infoRecord.set('welcome_message', infoWelcomeMessage)
      infoRecord.set('checklist_items', infoChecklist)
      infoRecord.set('active', true)
      app.save(infoRecord)
    } else {
      const newInfo = new Record(col)
      newInfo.set('scope_type', 'course')
      newInfo.set('scope_id', 'rquat03qlyrt9pz')
      newInfo.set('title', infoTitle)
      newInfo.set('subtitle', infoSubtitle)
      newInfo.set('welcome_message', infoWelcomeMessage)
      newInfo.set('checklist_items', infoChecklist)
      newInfo.set('active', true)
      app.save(newInfo)
    }
  },
  (app) => {
    // Reverter Informática Essencial criado por esta migração
    try {
      const infoRec = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'course', sid: 'rquat03qlyrt9pz' },
      )
      if (infoRec) {
        app.delete(infoRec)
      }
    } catch (_) {}

    // Reverter textos do SERPRÓ para o estado anterior da migração 0154
    try {
      const serproRec = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'course', sid: '18e6ascmpbtb1gf' },
      )
      if (serproRec) {
        serproRec.set('title', 'Bem-vindo ao SERPRÓ! 🎯')
        serproRec.set('subtitle', 'Seu caminho até a aprovação começa aqui')
        serproRec.set(
          'welcome_message',
          'Seja muito bem-vindo à Formação SERPRÓ! Aqui você terá uma preparação estratégica e completa, unindo informática avançada, métodos comprovados de estudo e encontros de mentoria ao vivo. Siga cada passo do checklist abaixo para entrar no ritmo ideal de aprendizado desde o primeiro dia!',
        )
        app.save(serproRec)
      }
    } catch (_) {}
  },
)
