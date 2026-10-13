// 0138_seed_pacote_office_presencial_track.js
// Semeia a trilha modelo concluída "Pacote Office para Alunos Presenciais"
// Destinada a alunos presenciais em transição para o digital / iniciantes de informática
// Vinculada ao usuário admin master (Ronaldo Barreto) com choices_confirmed=true e status='concluida'

migrate(
  (app) => {
    const tracksCol = app.findCollectionByNameOrId('learning_tracks')
    if (!tracksCol) return

    // 1. Localizar o usuário admin (Ronaldo Barreto / admin_master)
    let adminUserId = 'drcox5vr49xsgc9'
    try {
      const adminUser = app.findFirstRecordByFilter(
        'users',
        'role = "admin_master" || role = "admin"',
      )
      if (adminUser) {
        adminUserId = adminUser.id
      }
    } catch (_) {
      try {
        const ronaldo = app.findFirstRecordByData('users', 'email', 'ronaldoconectinove@gmail.com')
        if (ronaldo) adminUserId = ronaldo.id
      } catch (_) {}
    }

    // 2. Localizar IDs reais dos cursos do catálogo
    let wordCourseId = 'jnoyltjhva549ra'
    let excelCourseId = 'h2skuc2wpfbdsoh'
    let informaticaCourseId = 'rquat03qlyrt9pz'
    let assistenteCourseId = 'pqgw01gimxuxnx8'
    let biCourseId = '97gnu8mabtcfsfl'

    try {
      const wordRec = app.findFirstRecordByFilter('courses', 'slug = "microsoft-word"')
      if (wordRec) wordCourseId = wordRec.id
    } catch (_) {}

    try {
      const excelRec = app.findFirstRecordByFilter(
        'courses',
        'slug = "excel-essencial-para-o-trabalho"',
      )
      if (excelRec) excelCourseId = excelRec.id
    } catch (_) {}

    try {
      const infRec = app.findFirstRecordByFilter('courses', 'slug = "domine-informatica"')
      if (infRec) informaticaCourseId = infRec.id
    } catch (_) {}

    try {
      const assRec = app.findFirstRecordByFilter(
        'courses',
        'slug = "assistente-administrativo-remoto"',
      )
      if (assRec) assistenteCourseId = assRec.id
    } catch (_) {}

    try {
      const biRec = app.findFirstRecordByFilter('courses', 'slug = "analista-dados-bi"')
      if (biRec) biCourseId = biRec.id
    } catch (_) {}

    const nowIso = new Date().toISOString()

    // 3. Montar lista de cursos com confirmed: true e confirmed_at
    // Cursos reais mapeados:
    // - Informática Essencial (Windows, hardware, navegação, digitação, internet e arquivos)
    // - Microsoft Word (editor de texto, formatação, layout, tabelas e relatórios oficiais)
    // - Excel Essencial para o Trabalho (planilhas, fórmulas essenciais, tabelas dinâmicas)
    // - Assistente Administrativo Remoto (rotinas de escritório, Google Drive, agenda e documentação)
    // Observação inclusa: módulo prático dedicado de PowerPoint & Apresentações Executivas em desenvolvimento
    const coursesList = [
      {
        id: informaticaCourseId,
        title: 'Informática Essencial',
        duration_hours: 40,
        order: 1,
        confirmed: true,
        confirmed_at: nowIso,
      },
      {
        id: wordCourseId,
        title: 'Microsoft Word',
        duration_hours: 10,
        order: 2,
        confirmed: true,
        confirmed_at: nowIso,
      },
      {
        id: excelCourseId,
        title: 'Excel Essencial para o Trabalho',
        duration_hours: 20,
        order: 3,
        confirmed: true,
        confirmed_at: nowIso,
      },
      {
        id: assistenteCourseId,
        title: 'Assistente Administrativo Remoto',
        duration_hours: 15,
        order: 4,
        confirmed: true,
        confirmed_at: nowIso,
      },
      {
        id: biCourseId,
        title: 'Analista de Dados (BI) — Dashboards e Apresentações Executivas',
        duration_hours: 15,
        order: 5,
        confirmed: true,
        confirmed_at: nowIso,
      },
    ]

    const trackTitle = 'Pacote Office para Alunos Presenciais'
    const trackDescription =
      'Formação completa de introdução e domínio do Pacote Office voltada para alunos presenciais em transição para o digital e iniciantes de informática. O programa guia o estudante desde os fundamentos do computador (Windows, digitação e internet básica) até a criação profissional de documentos no Word, planilhas inteligentes no Excel, rotinas de escritório e relatórios executivos para o mercado de trabalho. [Nota pedagógica: Cobre Windows, Word, Excel e rotinas administrativas; curso específico de PowerPoint/Slides avançado mapeado como complemento].'

    const targetAudience =
      'Alunos presenciais em transição para o digital / iniciantes de informática'
    const category = 'Administração & Produtividade'
    const level = 'Iniciante'

    // 4. Verificar se já existe registro com este título para o usuário
    let existingTrack = null
    try {
      const records = app.findRecordsByFilter(
        'learning_tracks',
        `title = "${trackTitle}" && (user = "${adminUserId}" || is_template = false)`,
        '-created',
        1,
        0,
      )
      if (records && records.length > 0) {
        existingTrack = records[0]
      }
    } catch (_) {}

    if (!existingTrack) {
      const rec = new Record(tracksCol)
      rec.set('title', trackTitle)
      rec.set('description', trackDescription)
      rec.set('target_audience', targetAudience)
      rec.set('level', level)
      rec.set('category', category)
      rec.set('is_template', false)
      rec.set('is_ai_generated', true)
      rec.set('choices_confirmed', true)
      rec.set('status', 'concluida')
      rec.set('user', adminUserId)
      rec.set('courses', coursesList)
      app.save(rec)
    } else {
      existingTrack.set('title', trackTitle)
      existingTrack.set('description', trackDescription)
      existingTrack.set('target_audience', targetAudience)
      existingTrack.set('level', level)
      existingTrack.set('category', category)
      existingTrack.set('is_template', false)
      existingTrack.set('is_ai_generated', true)
      existingTrack.set('choices_confirmed', true)
      existingTrack.set('status', 'concluida')
      existingTrack.set('user', adminUserId)
      existingTrack.set('courses', coursesList)
      app.save(existingTrack)
    }
  },
  (app) => {
    try {
      const records = app.findRecordsByFilter(
        'learning_tracks',
        'title = "Pacote Office para Alunos Presenciais"',
        '-created',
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
