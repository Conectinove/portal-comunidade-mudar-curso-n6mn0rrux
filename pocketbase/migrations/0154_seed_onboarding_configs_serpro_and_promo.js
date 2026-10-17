migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('onboarding_configs')
    if (!col) return

    // 1) Onboarding do CURSO SERPRÓ (scope_type="course", scope_id="18e6ascmpbtb1gf")
    let existingCourse = null
    try {
      existingCourse = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'course', sid: '18e6ascmpbtb1gf' },
      )
    } catch (_) {}

    if (!existingCourse) {
      const courseRec = new Record(col)
      courseRec.set('scope_type', 'course')
      courseRec.set('scope_id', '18e6ascmpbtb1gf')
      courseRec.set('title', 'Bem-vindo ao SERPRÓ! 🎯')
      courseRec.set('subtitle', 'Seu caminho até a aprovação começa aqui')
      courseRec.set(
        'welcome_message',
        'Seja muito bem-vindo à Formação SERPRÓ! Aqui você terá uma preparação estratégica e completa, unindo informática avançada, métodos comprovados de estudo e encontros de mentoria ao vivo. Siga cada passo do checklist abaixo para entrar no ritmo ideal de aprendizado desde o primeiro dia!',
      )
      courseRec.set('checklist_items', [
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
      ])
      courseRec.set('active', true)
      app.save(courseRec)
    }

    // 2) Onboarding da PROMOÇÃO SERPRO10 (scope_type="promotion", scope_id="jhriqxemrk1b6ae")
    let existingPromo = null
    try {
      existingPromo = app.findFirstRecordByFilter(
        'onboarding_configs',
        'scope_type = {:st} && scope_id = {:sid}',
        { st: 'promotion', sid: 'jhriqxemrk1b6ae' },
      )
    } catch (_) {}

    if (!existingPromo) {
      const promoRec = new Record(col)
      promoRec.set('scope_type', 'promotion')
      promoRec.set('scope_id', 'jhriqxemrk1b6ae')
      promoRec.set('title', 'Oferta exclusiva SERPRÓ')
      promoRec.set('subtitle', 'Cupom SERPRO10 — 10% de desconto')
      promoRec.set('promo_badge', '-10%')
      promoRec.set(
        'promo_banner_text',
        'Use o cupom SERPRO10 e garanta 10% de desconto na sua inscrição no SERPRÓ — vaga limitada.',
      )
      promoRec.set('promo_cta_text', 'Quero meu desconto')
      promoRec.set('promo_cta_url', '/matricula/serpro')
      promoRec.set('active', true)
      app.save(promoRec)
    }
  },
  (app) => {
    try {
      const records = app.findRecordsByFilter(
        'onboarding_configs',
        'scope_id = "18e6ascmpbtb1gf" || scope_id = "jhriqxemrk1b6ae"',
        '',
        10,
        0,
      )
      if (records) {
        for (let i = 0; i < records.length; i++) {
          app.delete(records[i])
        }
      }
    } catch (_) {}
  },
)
