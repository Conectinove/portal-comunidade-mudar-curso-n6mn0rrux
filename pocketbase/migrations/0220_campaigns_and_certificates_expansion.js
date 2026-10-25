/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Garantir coleção marketing_broadcasts para histórico de campanhas de e-mail marketing
  let broadcastCol = null
  try {
    broadcastCol = app.findCollectionByNameOrId('marketing_broadcasts')
  } catch (_) {
    // não existe, vamos criar
  }

  if (!broadcastCol) {
    const col = new Collection({
      name: 'marketing_broadcasts',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      viewRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
        },
        {
          name: 'subject',
          type: 'text',
          required: true,
        },
        {
          name: 'headline',
          type: 'text',
          required: false,
        },
        {
          name: 'content_html',
          type: 'text',
          required: false,
        },
        {
          name: 'content_text',
          type: 'text',
          required: false,
        },
        {
          name: 'target_audience',
          type: 'select',
          values: ['subscribers', 'all_users', 'students'],
          required: false,
        },
        {
          name: 'status',
          type: 'select',
          values: ['draft', 'sent', 'sending', 'failed'],
          required: true,
        },
        {
          name: 'recipients_count',
          type: 'number',
          required: false,
        },
        {
          name: 'sent_count',
          type: 'number',
          required: false,
        },
        {
          name: 'sent_at',
          type: 'date',
          required: false,
        },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_broadcasts_status ON marketing_broadcasts (status)',
        'CREATE INDEX idx_broadcasts_created ON marketing_broadcasts (created DESC)',
      ],
    })
    app.save(col)
  }

  // 2. Expandir coleção certificates para suporte a curso/trilha oficial, nome do estudante e carga horária
  try {
    const certCol = app.findCollectionByNameOrId('certificates')
    let changed = false

    // Permitir viewRule pública para verificação de autenticidade por qualquer pessoa
    certCol.viewRule = ''
    changed = true

    // Verificar campos adicionais: student_name, course_title
    const fieldNames = certCol.fields.map((f) => f.name)
    if (!fieldNames.includes('student_name')) {
      certCol.fields.add(new TextField({ name: 'student_name', required: false }))
      changed = true
    }
    if (!fieldNames.includes('course_title')) {
      certCol.fields.add(new TextField({ name: 'course_title', required: false }))
      changed = true
    }
    if (!fieldNames.includes('grade_percent')) {
      certCol.fields.add(new NumberField({ name: 'grade_percent', required: false }))
      changed = true
    }

    if (changed) {
      app.save(certCol)
    }
  } catch (err) {
    console.log('[mig 0220] Erro ao atualizar certificates:', err)
  }
})
