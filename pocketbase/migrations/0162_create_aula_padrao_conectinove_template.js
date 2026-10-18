// pocketbase/migrations/0162_create_aula_padrao_conectinove_template.js
migrate(
  (app) => {
    console.log('Migração 0162: Criando template "Aula Padrão Conectinove" em lesson_templates...')

    if (!app.hasTable('lesson_templates')) {
      console.warn('Migração 0162: Coleção lesson_templates não encontrada.')
      return
    }

    const lessonTemplatesCol = app.findCollectionByNameOrId('lesson_templates')

    // Idempotência: verificar se já existe template com o mesmo nome
    const templateName = 'Aula Padrão Conectinove'
    try {
      const existing = app.findFirstRecordByFilter('lesson_templates', 'name = {:name}', {
        name: templateName,
      })
      if (existing) {
        console.log(
          `Migração 0162: Template "${templateName}" já existe (${existing.id}). Operação idempotente no-op.`,
        )
        return
      }
    } catch (_) {}

    // Definição dos blocos do template no padrão MagicAuthor / templates oficiais
    const blocks = [
      {
        id: 'b_hd_padrao_1',
        type: 'heading',
        level: 1,
        title: 'Bem-vindo à Aula',
        subtitle: 'Vamos juntos nesta etapa',
      },
      {
        id: 'b_callout_padrao_1',
        type: 'callout',
        calloutVariant: 'info',
        calloutType: 'info',
        calloutTitle: 'Objetivo da Aula',
        calloutText:
          'Objetivo desta aula: ao final, você será capaz de aplicar o conteúdo na prática.',
        content: 'Objetivo desta aula: ao final, você será capaz de aplicar o conteúdo na prática.',
      },
      {
        id: 'b_p_padrao_1',
        type: 'paragraph',
        content:
          'Seja muito bem-vindo a este módulo! Cada conceito que você aprender aqui foi desenhado para transformar a sua rotina e acelerar o seu crescimento profissional. Dedique-se, confie no processo e lembre-se: estamos juntos nesta caminhada para o seu próximo nível!',
      },
      {
        id: 'b_hd_padrao_2',
        type: 'heading',
        level: 2,
        title: 'Videoaula',
        subtitle: 'Espaço reservado para o vídeo da aula',
      },
      {
        id: 'b_callout_padrao_2',
        type: 'callout',
        calloutVariant: 'warning',
        calloutType: 'warning',
        calloutTitle: 'Atenção e Prática',
        calloutText: 'Lembre-se: pratique logo após assistir — o conhecimento fixa com execução.',
        content: 'Lembre-se: pratique logo após assistir — o conhecimento fixa com execução.',
      },
      {
        id: 'b_hd_padrao_3',
        type: 'heading',
        level: 2,
        title: 'Quiz de Fixação',
        subtitle: 'Responda para validar seu aprendizado',
      },
    ]

    const quizConfig = {
      enabled: true,
      passing_score_percent: 75,
      questions: [
        {
          id: 'q_padrao_1',
          statement: 'Qual a melhor estratégia para fixar o aprendizado desta aula?',
          options: [
            { id: 'a', text: 'Assistir à videoaula com foco e aplicar a prática imediatamente' },
            { id: 'b', text: 'Pular a aula prática e apenas responder ao quiz no final' },
            { id: 'c', text: 'Apenas salvar o material complementar sem ler ou praticar' },
          ],
          correct_option: 'a',
          explanation:
            'A combinação de foco na explicação teórica com execução prática imediata garante a retenção máxima do conteúdo.',
        },
      ],
    }

    const labConfig = { enabled: false }

    const embeds = [
      {
        id: 'emb_padrao_1',
        type: 'youtube',
        title: 'Videoaula da Aula',
        url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      },
    ]

    const materials = [
      {
        id: 'mat_padrao_1',
        title: 'Material de Apoio da Aula (PDF)',
        type: 'pdf',
        url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
      },
    ]

    const record = new Record(lessonTemplatesCol, {
      name: templateName,
      category: 'teorica',
      is_official: false,
      duration_minutes: 25,
      tags: ['Padrão', 'Conectinove', 'Aula Completa'],
      description:
        'O formato padrão de aula do portal: boas-vindas, objetivo, videoaula, notas do professor, quiz de fixação e material de apoio.',
      blocks: blocks,
      content:
        '<h2>Bem-vindo à Aula</h2><p>Vamos juntos nesta etapa. Ao final desta aula, você será capaz de aplicar o conteúdo na prática.</p><h3>Videoaula</h3><p>Assista atentamente ao vídeo e pratique logo em seguida.</p>',
      quiz_config: quizConfig,
      lab_config: labConfig,
      embeds: embeds,
      materials: materials,
      created_by: '',
    })

    app.save(record)
    console.log(`Migração 0162: Template "${templateName}" gravado com sucesso! ID: ${record.id}`)
  },
  (app) => {
    try {
      const rec = app.findFirstRecordByFilter('lesson_templates', 'name = {:name}', {
        name: 'Aula Padrão Conectinove',
      })
      if (rec) {
        app.delete(rec)
        console.log('Migração 0162 (reversão): Template "Aula Padrão Conectinove" removido.')
      }
    } catch (_) {}
  },
)
