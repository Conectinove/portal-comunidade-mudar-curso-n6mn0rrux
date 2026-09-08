migrate(
  (app) => {
    // 1. Atualizar coleção contract_settings para suportar os campos do Screenshot 2
    const contractSettingsCol = app.findCollectionByNameOrId('contract_settings')

    if (!contractSettingsCol.fields.getByName('default_model_id')) {
      contractSettingsCol.fields.add(new TextField({ name: 'default_model_id', max: 100 }))
    }
    if (!contractSettingsCol.fields.getByName('validity_days')) {
      contractSettingsCol.fields.add(new NumberField({ name: 'validity_days', min: 1, max: 3650 }))
    }
    if (!contractSettingsCol.fields.getByName('require_digital_signature')) {
      contractSettingsCol.fields.add(new BoolField({ name: 'require_digital_signature' }))
    }
    if (!contractSettingsCol.fields.getByName('send_email_enabled')) {
      contractSettingsCol.fields.add(new BoolField({ name: 'send_email_enabled' }))
    }
    if (!contractSettingsCol.fields.getByName('email_subject')) {
      contractSettingsCol.fields.add(new TextField({ name: 'email_subject', max: 250 }))
    }
    if (!contractSettingsCol.fields.getByName('send_whatsapp_enabled')) {
      contractSettingsCol.fields.add(new BoolField({ name: 'send_whatsapp_enabled' }))
    }
    if (!contractSettingsCol.fields.getByName('whatsapp_contract_message')) {
      contractSettingsCol.fields.add(
        new TextField({ name: 'whatsapp_contract_message', max: 2000 }),
      )
    }

    app.save(contractSettingsCol)

    // Atualizar defaults no registro default_settings
    try {
      const sett = app.findFirstRecordByData('contract_settings', 'setting_key', 'default_settings')
      let changed = false

      if (!sett.getInt('validity_days')) {
        sett.set('validity_days', 365)
        changed = true
      }
      if (
        sett.get('require_digital_signature') === null ||
        sett.get('require_digital_signature') === undefined
      ) {
        sett.set('require_digital_signature', true)
        changed = true
      }
      if (sett.get('send_email_enabled') === null || sett.get('send_email_enabled') === undefined) {
        sett.set('send_email_enabled', true)
        changed = true
      }
      if (!sett.getString('email_subject')) {
        sett.set('email_subject', 'Seu contrato de matrícula - Conectinove')
        changed = true
      }
      if (
        sett.get('send_whatsapp_enabled') === null ||
        sett.get('send_whatsapp_enabled') === undefined
      ) {
        sett.set('send_whatsapp_enabled', true)
        changed = true
      }
      if (!sett.getString('whatsapp_contract_message')) {
        sett.set(
          'whatsapp_contract_message',
          'Olá {{nome}}! 📋 Seu contrato de matrícula está pronto. Acesse o link para visualizar e assinar: {{contract_url}}',
        )
        changed = true
      }
      const eadCurrent = sett.getString('ead_default_url') || ''
      if (!eadCurrent || eadCurrent === 'http://ead.conectinove.com.br') {
        sett.set('ead_default_url', 'https://ead.conectinove.com.br')
        changed = true
      }

      // Procurar primeiro modelo para vincular como modelo padrão
      try {
        const models = app.findRecordsByFilter('contract_models', 'active = true', 'order', 1, 0)
        if (models.length > 0 && !sett.getString('default_model_id')) {
          sett.set('default_model_id', models[0].id)
          changed = true
        }
      } catch (_) {}

      if (changed) {
        app.save(sett)
      }
    } catch (_) {}

    // 2. Criar coleção class_schedules (horários de turmas) para o Screenshot 3 e seleção dinâmica no wizard
    let schedulesCol = null
    try {
      schedulesCol = app.findCollectionByNameOrId('class_schedules')
    } catch (_) {}

    if (!schedulesCol) {
      schedulesCol = new Collection({
        name: 'class_schedules',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        fields: [
          {
            name: 'course',
            type: 'relation',
            collectionId: app.findCollectionByNameOrId('courses').id,
            maxSelect: 1,
          },
          { name: 'course_title', type: 'text', max: 200 },
          {
            name: 'day_of_week',
            type: 'select',
            required: true,
            values: [
              'Domingo',
              'Segunda-feira',
              'Terça-feira',
              'Quarta-feira',
              'Quinta-feira',
              'Sexta-feira',
              'Sábado',
            ],
            maxSelect: 1,
          },
          {
            name: 'modality',
            type: 'select',
            required: true,
            values: ['Presencial', 'EAD', 'Híbrido'],
            maxSelect: 1,
          },
          { name: 'start_time', type: 'text', required: true, max: 10 },
          { name: 'end_time', type: 'text', required: true, max: 10 },
          { name: 'instructor', type: 'text', max: 150 },
          { name: 'room_or_link', type: 'text', max: 250 },
          { name: 'max_students', type: 'number', min: 1, max: 500 },
          { name: 'active', type: 'bool' },
          { name: 'notes', type: 'text', max: 500 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_class_schedules_day ON class_schedules (day_of_week)',
          'CREATE INDEX idx_class_schedules_modality ON class_schedules (modality)',
        ],
      })
      app.save(schedulesCol)

      // Seed de horários iniciais que já apareciam nos slots do sistema
      const initialSchedules = [
        {
          day_of_week: 'Quarta-feira',
          modality: 'Presencial',
          start_time: '19:00',
          end_time: '21:00',
          instructor: 'Prof. Carlos Eduardo',
          room_or_link: 'Laboratório 1',
          max_students: 15,
        },
        {
          day_of_week: 'Quarta-feira',
          modality: 'Presencial',
          start_time: '14:00',
          end_time: '16:00',
          instructor: 'Prof. Carlos Eduardo',
          room_or_link: 'Laboratório 1',
          max_students: 15,
        },
        {
          day_of_week: 'Quarta-feira',
          modality: 'Presencial',
          start_time: '16:30',
          end_time: '18:30',
          instructor: 'Prof. Carlos Eduardo',
          room_or_link: 'Laboratório 1',
          max_students: 15,
        },
        {
          day_of_week: 'Segunda-feira',
          modality: 'Presencial',
          start_time: '19:00',
          end_time: '21:00',
          instructor: 'Profa. Mariana Costa',
          room_or_link: 'Sala 02',
          max_students: 15,
        },
        {
          day_of_week: 'Terça-feira',
          modality: 'Presencial',
          start_time: '19:00',
          end_time: '21:00',
          instructor: 'Prof. Carlos Eduardo',
          room_or_link: 'Laboratório 2',
          max_students: 15,
        },
        {
          day_of_week: 'Quinta-feira',
          modality: 'Presencial',
          start_time: '19:00',
          end_time: '21:00',
          instructor: 'Profa. Mariana Costa',
          room_or_link: 'Sala 02',
          max_students: 15,
        },
        {
          day_of_week: 'Sexta-feira',
          modality: 'Presencial',
          start_time: '19:00',
          end_time: '21:00',
          instructor: 'Prof. Ronaldo',
          room_or_link: 'Auditório Polo',
          max_students: 20,
        },
        {
          day_of_week: 'Sábado',
          modality: 'Presencial',
          start_time: '08:30',
          end_time: '10:30',
          instructor: 'Prof. Ronaldo',
          room_or_link: 'Laboratório 1',
          max_students: 15,
        },
        {
          day_of_week: 'Sábado',
          modality: 'Presencial',
          start_time: '10:45',
          end_time: '12:45',
          instructor: 'Prof. Ronaldo',
          room_or_link: 'Laboratório 1',
          max_students: 15,
        },
      ]

      for (const item of initialSchedules) {
        try {
          const sRec = new Record(schedulesCol)
          sRec.set('course', '')
          sRec.set('course_title', 'Todos os Cursos')
          sRec.set('day_of_week', item.day_of_week)
          sRec.set('modality', item.modality)
          sRec.set('start_time', item.start_time)
          sRec.set('end_time', item.end_time)
          sRec.set('instructor', item.instructor)
          sRec.set('room_or_link', item.room_or_link)
          sRec.set('max_students', item.max_students)
          sRec.set('active', true)
          app.save(sRec)
        } catch (_) {}
      }
    }
  },
  (app) => {
    // Reversão
  },
)
