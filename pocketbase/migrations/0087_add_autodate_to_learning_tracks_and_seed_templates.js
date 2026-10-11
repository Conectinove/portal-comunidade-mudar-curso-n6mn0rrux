// 0087_add_autodate_to_learning_tracks_and_seed_templates.js
// Adiciona campos de autodate 'created' e 'updated' na coleção learning_tracks para permitir sort=-created
// e adiciona templates recomendados: "Do Zero ao Excel", "Marketing Digital Iniciante", "Preparação ENEM & SERPRÓ", "Informática Essencial Completa"

migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('learning_tracks')
    } catch {
      col = null
    }

    if (!col) return

    let modified = false

    // 1. Garantir campo 'created'
    if (!col.fields.getByName('created')) {
      col.fields.add(
        new AutodateField({
          name: 'created',
          onCreate: true,
          onUpdate: false,
        }),
      )
      modified = true
    }

    // 2. Garantir campo 'updated'
    if (!col.fields.getByName('updated')) {
      col.fields.add(
        new AutodateField({
          name: 'updated',
          onCreate: true,
          onUpdate: true,
        }),
      )
      modified = true
    }

    // 3. Garantir regras de acesso amplas para consumo dos alunos
    col.listRule = '@request.auth.id != "" || is_template = true'
    col.viewRule = '@request.auth.id != "" || is_template = true'
    col.createRule = '@request.auth.id != ""'
    col.updateRule =
      '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")'
    col.deleteRule =
      '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")'
    modified = true

    if (modified) {
      app.save(col)
    }

    // 4. Buscar cursos reais para associar nos novos templates
    let informaticaCourseId = 'rquat03qlyrt9pz'
    let excelCourseId = 'h2skuc2wpfbdsoh'
    let serproCourseId = '18e6ascmpbtb1gf'
    let marketingCourseId = 'uq1xz1pjm013dcm'

    try {
      const infRec = app.findFirstRecordByFilter('courses', 'slug ~ {:s}', {
        s: 'domine-informatica',
      })
      if (infRec) informaticaCourseId = infRec.id
    } catch (_) {}

    try {
      const excRec = app.findFirstRecordByFilter('courses', 'slug ~ {:s}', { s: 'excel' })
      if (excRec) excelCourseId = excRec.id
    } catch (_) {}

    try {
      const serpRec = app.findFirstRecordByFilter('courses', 'slug ~ {:s}', { s: 'serpro' })
      if (serpRec) serproCourseId = serpRec.id
    } catch (_) {}

    const newTemplates = [
      {
        title: 'Do Zero ao Excel',
        description:
          'Trilha prática de produtividade com planilhas: aprenda formatação de dados, fórmulas essenciais, tabelas dinâmicas e dashboards operacionais para rotinas administrativas.',
        target_audience: 'Jovem Primeiro Emprego',
        level: 'Iniciante',
        category: 'Administração & Finanças',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: excelCourseId, title: 'Excel Essencial para o Trabalho' },
          { id: 'pqgw01gimxuxnx8', title: 'Assistente Administrativo Remoto' },
          { id: 'zb7hw4gnb7fa8or', title: 'BPO Financeiro (MEI/PME)' },
        ],
      },
      {
        title: 'Marketing Digital Iniciante',
        description:
          'Domine a estratégia de presença digital, anúncios, funis de atendimento no WhatsApp, redes sociais e catálogo para alavancar negócios físicos ou digitais.',
        target_audience: 'Empreendedor Iniciante',
        level: 'Iniciante',
        category: 'Marketing & Vendas',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: 'za16ct1g6kxmou3', title: 'Especialista em Atendimento WhatsApp' },
          { id: marketingCourseId, title: 'Analista de Catálogo' },
          { id: 'ru05pqvxaq18p2m', title: 'Gestor(a) de Comunidade de Clientes' },
          { id: 'anexgc7fu6jez7i', title: 'Closer de Vendas' },
        ],
      },
      {
        title: 'Preparação ENEM & SERPRÓ',
        description:
          'Metodologia intensiva de estudos voltada para provas e seleções públicas. Inclui resolução orientada de questões, informática aplicada e plano de retenção.',
        target_audience: 'Estudante Universitário',
        level: 'Completo',
        category: 'Educação & Treinamentos',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: serproCourseId, title: 'SERPRÓ — Tecnologia, Métodos & Carreira Pública' },
          { id: informaticaCourseId, title: 'Informática Essencial' },
          { id: excelCourseId, title: 'Excel Essencial para o Trabalho' },
        ],
      },
      {
        title: 'Informática Essencial Completa',
        description:
          'Formação completa em informática para o trabalho do zero: domine o computador, pacote de aplicativos, segurança digital e inteligência artificial para o dia a dia.',
        target_audience: 'Jovem Primeiro Emprego',
        level: 'Iniciante',
        category: 'Tecnologia & Dados',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: informaticaCourseId, title: 'Informática Essencial' },
          { id: excelCourseId, title: 'Excel Essencial para o Trabalho' },
          { id: 'co62n0nysvayo7s', title: 'Administrador(a) de Sistemas' },
        ],
      },
    ]

    for (const tpl of newTemplates) {
      try {
        const existing = app.findFirstRecordByFilter(
          'learning_tracks',
          'title = {:title} && is_template = true',
          { title: tpl.title },
        )
        if (!existing) {
          const rec = new Record(col)
          rec.set('title', tpl.title)
          rec.set('description', tpl.description)
          rec.set('target_audience', tpl.target_audience)
          rec.set('level', tpl.level)
          rec.set('category', tpl.category)
          rec.set('is_template', true)
          rec.set('is_ai_generated', false)
          rec.set('courses', tpl.courses)
          app.save(rec)
        }
      } catch (_) {
        const rec = new Record(col)
        rec.set('title', tpl.title)
        rec.set('description', tpl.description)
        rec.set('target_audience', tpl.target_audience)
        rec.set('level', tpl.level)
        rec.set('category', tpl.category)
        rec.set('is_template', true)
        rec.set('is_ai_generated', false)
        rec.set('courses', tpl.courses)
        try {
          app.save(rec)
        } catch (err2) {
          console.warn('Erro ao salvar template de trilha:', tpl.title, err2)
        }
      }
    }
  },
  () => {},
)
