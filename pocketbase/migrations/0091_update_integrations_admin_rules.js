migrate(
  (app) => {
    // 0091: Ajustar regras RLS de integrations_settings e whatsapp_messages
    // para aceitar admin ou admin_master
    const adminRule =
      "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')"

    try {
      const intCol = app.findCollectionByNameOrId('integrations_settings')
      intCol.listRule = adminRule
      intCol.viewRule = adminRule
      intCol.createRule = adminRule
      intCol.updateRule = adminRule
      intCol.deleteRule = adminRule
      app.save(intCol)
    } catch (e1) {
      console.warn('Erro ao atualizar regras de integrations_settings:', e1)
    }

    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      msgCol.listRule = adminRule
      msgCol.viewRule = adminRule
      msgCol.createRule = adminRule
      msgCol.updateRule = adminRule
      msgCol.deleteRule = adminRule
      app.save(msgCol)
    } catch (e2) {
      console.warn('Erro ao atualizar regras de whatsapp_messages:', e2)
    }
  },
  (app) => {},
)
