/// 0129_attendance_records.js
/// Coleção de chamada/presença por aluno, turma e data.
/// Usada pelo Painel de Presença (Gestão > Chamada & Presença) e pelos hooks de
/// comunicação (attendance_messages.js) que notificam ausências e atrasos.

migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')
    let classesCollection = null
    try {
      classesCollection = app.findCollectionByNameOrId('course_classes')
    } catch (err) {
      classesCollection = null
    }

    let existing = null
    try {
      existing = app.findCollectionByNameOrId('attendance_records')
    } catch (err) {
      existing = null
    }
    if (existing) {
      // Idempotente: já aplicada em execução anterior.
      return
    }

    const canSee =
      '@request.auth.id != "" && (@request.auth.role ?= "admin_master" || @request.auth.role ?= "admin" || @request.auth.role ?= "professor" || user = @request.auth.id)'
    const canManage =
      '@request.auth.id != "" && (@request.auth.role ?= "admin_master" || @request.auth.role ?= "admin" || @request.auth.role ?= "professor")'

    const collection = new Collection({
      type: 'base',
      name: 'attendance_records',
      system: false,
      listRule: canSee,
      viewRule: canSee,
      createRule: canManage,
      updateRule: canManage,
      deleteRule: canManage,
      fields: [
        {
          type: 'relation',
          name: 'user',
          required: true,
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'relation',
          name: 'class',
          required: true,
          collectionId: classesCollection ? classesCollection.id : '',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          type: 'date',
          name: 'date',
          required: true,
        },
        {
          type: 'select',
          name: 'status',
          required: true,
          maxSelect: 1,
          values: ['present', 'absent', 'late'],
        },
        {
          type: 'text',
          name: 'note',
          required: false,
        },
        {
          type: 'relation',
          name: 'recorded_by',
          required: false,
          collectionId: usersCollection.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
      ],
      indexes: [],
    })

    app.save(collection)

    // ------------------------------------------------------------------
    // Seed idempotente em app_settings: gate global do WhatsApp.
    // O envio de WhatsApp só acontece quando ESTA flag global E a flag
    // individual do usuário (user_settings.notify_whatsapp) estiverem ativas.
    // ------------------------------------------------------------------
    const flagKey = 'comms_whatsapp_enabled'
    let flagExists = null
    try {
      flagExists = app.findFirstRecordByFilter('app_settings', 'key = {:key}', { key: flagKey })
    } catch (err) {
      flagExists = null
    }
    if (!flagExists) {
      const settingsCollection = app.findCollectionByNameOrId('app_settings')
      const flagRecord = new Record(settingsCollection)
      flagRecord.set('key', flagKey)
      flagRecord.set('value_bool', false)
      flagRecord.set(
        'description',
        'Gate global de WhatsApp para mensagens de comunicação (ausência/atraso/premiações). Envio real depende também do webhook customizado da Suri.',
      )
      app.save(flagRecord)
    }
  },
  (app) => {
    // Down: remove a coleção (a flag de app_settings permanece — é inofensiva).
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('attendance_records')
    } catch (err) {
      collection = null
    }
    if (collection) {
      app.delete(collection)
    }
  },
)
