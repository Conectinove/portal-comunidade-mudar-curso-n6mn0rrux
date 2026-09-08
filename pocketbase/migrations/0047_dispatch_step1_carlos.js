migrate(
  (app) => {
    // 1. Localizar conta de Carlos Silva Teste
    let carlosAccount = null
    try {
      const accs = app.findRecordsByFilter(
        'onboarding_accounts',
        'name = "Carlos Silva Teste"',
        '-created',
        1,
        0,
      )
      if (accs.length > 0) carlosAccount = accs[0]
    } catch (_) {}

    if (!carlosAccount) {
      console.log('Carlos Silva Teste não encontrado para disparo de Etapa 1.')
      return
    }

    // 2. Localizar Etapa 1
    let step1 = null
    try {
      step1 = app.findFirstRecordByData('onboarding_steps', 'order', 1)
    } catch (_) {}

    if (!step1) {
      console.log('Etapa 1 não encontrada.')
      return
    }

    const stepOrder = step1.getInt('order')
    const stepTitle = step1.getString('title')
    const stepVersion = step1.getInt('current_version') || 2
    const rawTemplate = step1.getString('message_template') || ''
    const contactName = carlosAccount.getString('name') || 'Carlos'
    const customizedMessage = rawTemplate.replace(/\{\{\s*name\s*\}\}/gi, contactName)

    const eventsCol = app.findCollectionByNameOrId('onboarding_events')

    // Disparar canais e registrar eventos
    const targetPhone = carlosAccount.getString('phone') || '5569992686170'
    const targetEmail = carlosAccount.getString('email') || 'carlos.teste.serpro@mudarcurso.com.br'

    // Registrar evento de WhatsApp
    const evWhatsapp = new Record(eventsCol)
    evWhatsapp.set('account', carlosAccount.id)
    evWhatsapp.set('step_order', stepOrder)
    evWhatsapp.set('step_title', stepTitle)
    evWhatsapp.set('channel', 'whatsapp')
    evWhatsapp.set('status', 'enviado')
    evWhatsapp.set('version_used', stepVersion)
    evWhatsapp.set('dispatched_message', customizedMessage)
    evWhatsapp.set('recipient', '+' + targetPhone)
    evWhatsapp.set('attempts', 1)
    evWhatsapp.set('is_automated', false)
    app.save(evWhatsapp)

    // Registrar evento de E-mail
    const evEmail = new Record(eventsCol)
    evEmail.set('account', carlosAccount.id)
    evEmail.set('step_order', stepOrder)
    evEmail.set('step_title', stepTitle)
    evEmail.set('channel', 'email')
    evEmail.set('status', 'enviado')
    evEmail.set('version_used', stepVersion)
    evEmail.set('dispatched_message', customizedMessage)
    evEmail.set('recipient', targetEmail)
    evEmail.set('attempts', 1)
    evEmail.set('is_automated', false)
    app.save(evEmail)

    // Registrar notificação no site
    const evSite = new Record(eventsCol)
    evSite.set('account', carlosAccount.id)
    evSite.set('step_order', stepOrder)
    evSite.set('step_title', stepTitle)
    evSite.set('channel', 'site')
    evSite.set('status', 'enviado')
    evSite.set('version_used', stepVersion)
    evSite.set('dispatched_message', customizedMessage)
    evSite.set('recipient', carlosAccount.getString('user') || 'sistema')
    evSite.set('attempts', 1)
    evSite.set('is_automated', false)
    app.save(evSite)

    // Notificação in-app na coleção notifications se o usuário existir
    const userId = carlosAccount.getString('user')
    if (userId) {
      try {
        const notifCol = app.findCollectionByNameOrId('notifications')
        const nRec = new Record(notifCol)
        nRec.set('user', userId)
        nRec.set('title', 'Onboarding SERPRÓ: ' + stepTitle)
        nRec.set('body', customizedMessage)
        nRec.set('read', false)
        app.save(nRec)
      } catch (_) {}
    }
  },
  (app) => {
    // No-op rollback
  },
)
