// Endpoint para obter e atualizar a configuração global de Automação de Tempo do Onboarding
// Salva em app_settings a chave 'onboarding_auto_advance_days' e retorna métricas de auto-avanço
routerAdd(
  'GET',
  '/backend/v1/onboarding/auto-advance/settings',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores.')
    }

    let days = 3
    let enabled = true
    try {
      const rec = $app.findFirstRecordByData('app_settings', 'key', 'onboarding_auto_advance_days')
      if (rec) {
        const parsed = parseInt(rec.getString('value_text'), 10)
        if (!isNaN(parsed) && parsed > 0) days = parsed
        enabled = rec.getBool('value_bool')
      }
    } catch (_) {}

    // Contar total de eventos disparados automaticamente pelo cron
    let totalAutomatedEvents = 0
    let automatedAccountsCount = 0
    try {
      const automatedEvents = $app.findRecordsByFilter(
        'onboarding_events',
        'is_automated = true',
        '-created',
        1000,
        0,
      )
      totalAutomatedEvents = automatedEvents.length
      const accSet = {}
      for (const ev of automatedEvents) {
        const aid = ev.getString('account')
        if (aid) accSet[aid] = true
      }
      automatedAccountsCount = Object.keys(accSet).length
    } catch (_) {}

    return e.json(200, {
      days: days,
      enabled: enabled,
      total_automated_events: totalAutomatedEvents,
      automated_accounts_count: automatedAccountsCount,
      cron_schedule: '0 11 * * * (08:00 Horário de Brasília)',
    })
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/onboarding/auto-advance/settings',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores.')
    }

    const body = e.requestInfo().body || {}
    let newDays = parseInt(body.days, 10)
    if (isNaN(newDays) || newDays < 1) {
      newDays = 3
    }

    const enabled = body.enabled !== undefined ? Boolean(body.enabled) : true

    const appSettingsCol = $app.findCollectionByNameOrId('app_settings')
    let rec = null
    try {
      rec = $app.findFirstRecordByData('app_settings', 'key', 'onboarding_auto_advance_days')
    } catch (_) {}

    if (!rec) {
      rec = new Record(appSettingsCol)
      rec.set('key', 'onboarding_auto_advance_days')
      rec.set(
        'description',
        'Intervalo em dias para auto-avanço da etapa no onboarding caso o aluno não tenha interação.',
      )
    }

    rec.set('value_text', String(newDays))
    rec.set('value_bool', enabled)
    $app.save(rec)

    return e.json(200, {
      success: true,
      days: newDays,
      enabled: enabled,
      message: 'Configurações de automação de tempo salvas com sucesso.',
    })
  },
  $apis.requireAuth(),
)
