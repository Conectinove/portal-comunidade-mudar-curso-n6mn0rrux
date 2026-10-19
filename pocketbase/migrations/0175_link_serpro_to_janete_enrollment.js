// pocketbase/migrations/0175_link_serpro_to_janete_enrollment.js
migrate(
  (app) => {
    console.log('Migração 0175: Vinculando trilha SERPRO à matrícula CTR-202608-N4UCS1...')

    if (!app.hasTable('enrollments')) {
      console.warn('0175: Tabela enrollments não encontrada.')
      return
    }

    // 1. Localizar matrícula CTR-202608-N4UCS1
    let enrollment = null
    try {
      enrollment = app.findFirstRecordByData('enrollments', 'access_code', 'CTR-202608-N4UCS1')
    } catch (_) {
      try {
        const found = app.findRecordsByFilter(
          'enrollments',
          'access_code = "CTR-202608-N4UCS1"',
          'created',
          1,
          0,
        )
        if (found && found.length > 0) enrollment = found[0]
      } catch (err) {
        console.warn('0175: Erro ao buscar matrícula:', err)
      }
    }

    if (enrollment) {
      enrollment.set('payment_status', 'paga')
      enrollment.set('status_aluno', 'ATIVO')
      enrollment.set('paid_at', new Date().toISOString().replace('T', ' ').substring(0, 19) + 'Z')
      try {
        app.save(enrollment)
        console.log('0175: Matrícula CTR-202608-N4UCS1 atualizada para ATIVO/paga.')
      } catch (err) {
        console.warn('0175: Erro ao salvar matrícula CTR-202608-N4UCS1:', err)
      }
    }

    // 2. Garantir que o contrato associado esteja assinado / ativo
    try {
      const contract = app.findFirstRecordByData(
        'student_contracts',
        'contract_number',
        'CTR-202608-N4UCS1',
      )
      if (contract) {
        contract.set('status', 'assinado')
        contract.set('terms_accepted', true)
        app.save(contract)
        console.log('0175: Contrato CTR-202608-N4UCS1 marcado como assinado.')
      }
    } catch (_) {}
  },
  () => {
    // Reversão no-op segura
  },
)
