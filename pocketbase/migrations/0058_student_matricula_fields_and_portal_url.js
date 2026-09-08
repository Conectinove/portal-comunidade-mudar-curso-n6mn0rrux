migrate(
  (app) => {
    // 1. Atualizar campos da coleção enrollments
    const enrollments = app.findCollectionByNameOrId('enrollments')

    const newEnrollmentFields = [
      { name: 'responsavel_nome', type: 'text' },
      { name: 'responsavel_rg', type: 'text' },
      { name: 'responsavel_cpf', type: 'text' },
      { name: 'student_sexo', type: 'text' },
      { name: 'polo', type: 'text' },
      { name: 'status_aluno', type: 'text' },
      { name: 'liberar_apostila', type: 'text' },
      { name: 'data_fim_curso', type: 'text' },
      { name: 'vendedor', type: 'text' },
      { name: 'liberacao_certificado', type: 'text' },
      { name: 'aluno_bolsista', type: 'text' },
      { name: 'tipo_acesso', type: 'text' },
      { name: 'student_login', type: 'text' },
      { name: 'student_password', type: 'text' },
    ]

    for (const f of newEnrollmentFields) {
      if (!enrollments.fields.getByName(f.name)) {
        enrollments.fields.add(new TextField({ name: f.name }))
      }
    }

    // Campo file foto de perfil do aluno se não existir
    if (!enrollments.fields.getByName('student_photo')) {
      enrollments.fields.add(
        new FileField({
          name: 'student_photo',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
        }),
      )
    }

    app.save(enrollments)

    // 2. Atualizar campos na coleção student_contracts
    const contracts = app.findCollectionByNameOrId('student_contracts')
    const newContractFields = [
      { name: 'responsavel_nome', type: 'text' },
      { name: 'responsavel_rg', type: 'text' },
      { name: 'responsavel_cpf', type: 'text' },
      { name: 'polo', type: 'text' },
      { name: 'funcionario_emissor', type: 'text' },
      { name: 'aluno_bolsista', type: 'text' },
    ]

    for (const f of newContractFields) {
      if (!contracts.fields.getByName(f.name)) {
        contracts.fields.add(new TextField({ name: f.name }))
      }
    }
    app.save(contracts)

    // 3. Atualizar contract_settings com a URL oficial do portal
    const portalUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app'
    try {
      const settings = app.findFirstRecordByData(
        'contract_settings',
        'setting_key',
        'default_settings',
      )
      settings.set('ead_default_url', portalUrl)
      app.save(settings)
    } catch (_) {}

    // 4. Atualizar contratos existentes com ead_url apontando para o portal se estiver com o endereço antigo
    try {
      const records = app.findRecordsByFilter('student_contracts', "id != ''", 'created', 100, 0)
      for (const rec of records) {
        const curUrl = rec.getString('ead_url')
        if (!curUrl || curUrl.includes('ead.conectinove.com.br')) {
          rec.set('ead_url', portalUrl)
        }
        if (!rec.getString('funcionario_emissor')) {
          rec.set('funcionario_emissor', 'Glesiane Bienow')
        }
        app.save(rec)
      }
    } catch (_) {}
  },
  (app) => {
    // down rollback
  },
)
