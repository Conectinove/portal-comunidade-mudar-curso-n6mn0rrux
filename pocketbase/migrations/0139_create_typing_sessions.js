migrate(
  (app) => {
    // 1. Criar coleção typing_sessions para registrar histórico de práticas de digitação
    const sessionsCol = new Collection({
      name: 'typing_sessions',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'user_email', type: 'text' },
        { name: 'user_name', type: 'text' },
        { name: 'turma', type: 'text' },
        { name: 'programa', type: 'text' },
        { name: 'modulo', type: 'text' },
        { name: 'licao', type: 'text' },
        { name: 'material_id', type: 'text' },
        { name: 'wpm', type: 'number' },
        { name: 'wpm_peak', type: 'number' },
        { name: 'accuracy', type: 'number' },
        { name: 'errors', type: 'number' },
        { name: 'correct_chars', type: 'number' },
        { name: 'total_chars', type: 'number' },
        { name: 'duration_seconds', type: 'number' },
        { name: 'completed', type: 'bool' },
        { name: 'speed_timeline', type: 'json' },
        { name: 'typed_text', type: 'text' },
        { name: 'xp_earned', type: 'number' },
        { name: 'is_personal_best', type: 'bool' },
        { name: 'sent_to_teacher', type: 'bool' },
        { name: 'teacher_notes', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_typing_sessions_user ON typing_sessions (user)',
        'CREATE INDEX idx_typing_sessions_created ON typing_sessions (created DESC)',
        'CREATE INDEX idx_typing_sessions_wpm ON typing_sessions (wpm DESC)',
        'CREATE INDEX idx_typing_sessions_turma ON typing_sessions (turma)',
      ],
    })
    app.save(sessionsCol)

    // 2. Garantir materiais padrão adicionais de prática de digitação
    try {
      const materialsCol = app.findCollectionByNameOrId('lab_practice_materials')
      const existing = app.findRecordsByFilter(
        'lab_practice_materials',
        'lab_slug = "digitacao"',
        'order',
        50,
        0,
      )

      const hasManifesto = existing.some((r) =>
        r.getString('title').toLowerCase().includes('manifesto'),
      )

      if (!hasManifesto) {
        const rec = new Record(materialsCol)
        rec.set('lab_slug', 'digitacao')
        rec.set('title', 'Manifesto — Por que existimos')
        rec.set('category', 'Textos Inspirados')
        rec.set('program_name', 'Manifesto & Movimento')
        rec.set('level', 'iniciante')
        rec.set(
          'content',
          'Transformar paixão em negócio vivo. Menos promessa, mais prática. Valor que aparece no mundo e volta como renda.',
        )
        rec.set('min_wpm', 25)
        rec.set('min_accuracy', 90)
        rec.set('active', true)
        rec.set('order', 1)
        app.save(rec)
      }
    } catch (seedErr) {
      console.log('Aviso ao semear materiais:', seedErr)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('typing_sessions')
      app.delete(col)
    } catch (err) {
      // ignora se nao existir
    }
  },
)
