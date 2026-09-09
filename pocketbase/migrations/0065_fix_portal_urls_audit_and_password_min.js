migrate(
  (app) => {
    const PORTAL_URL = 'https://portal-comunidade-mudar-curso-93990.goskip.app'

    // 1. Atualizar regra de tamanho mínimo da senha em users (min: 5)
    try {
      const usersCol = app.findCollectionByNameOrId('users')
      const passField = usersCol.fields.getByName('password')
      if (passField) {
        passField.min = 5
        app.save(usersCol)
      }
    } catch (err) {
      console.log('Aviso ao atualizar password min em users:', err)
    }

    // 2. Varrer student_contracts substituindo URLs antigas por PORTAL_URL no contract_html e garantindo ead_url
    try {
      const contracts = app.findRecordsByFilter('student_contracts', "id != ''", 'created', 500, 0)
      for (const contract of contracts) {
        let changed = false
        let html = contract.getString('contract_html') || ''
        const curEad = contract.getString('ead_url') || ''

        if (
          html.includes('http://ead.conectinove.com.br') ||
          html.includes('https://ead.conectinove.com.br')
        ) {
          html = html
            .replace(/https:\/\/ead\.conectinove\.com\.br/g, PORTAL_URL)
            .replace(/http:\/\/ead\.conectinove\.com\.br/g, PORTAL_URL)
          contract.set('contract_html', html)
          changed = true
        }

        if (!curEad || curEad.includes('ead.conectinove.com.br') || curEad !== PORTAL_URL) {
          contract.set('ead_url', PORTAL_URL)
          changed = true
        }

        if (changed) {
          app.save(contract)
        }
      }
    } catch (err) {
      console.log('Aviso ao atualizar student_contracts na migracao:', err)
    }

    // 3. Atualizar modelos de contrato (contract_models) substituindo o link fixo antigo pelo PORTAL_URL
    try {
      const models = app.findRecordsByFilter('contract_models', "id != ''", 'order', 50, 0)
      for (const m of models) {
        let content = m.getString('content') || ''
        if (
          content.includes('http://ead.conectinove.com.br') ||
          content.includes('https://ead.conectinove.com.br')
        ) {
          content = content
            .replace(/https:\/\/ead\.conectinove\.com\.br/g, PORTAL_URL)
            .replace(/http:\/\/ead\.conectinove\.com\.br/g, PORTAL_URL)
          m.set('content', content)
          app.save(m)
        }
      }
    } catch (err) {
      console.log('Aviso ao atualizar contract_models:', err)
    }

    // 4. Atualizar contract_settings
    try {
      const sett = app.findFirstRecordByData('contract_settings', 'setting_key', 'default_settings')
      let templ = sett.getString('contract_template') || ''
      let settChanged = false
      if (
        templ.includes('http://ead.conectinove.com.br') ||
        templ.includes('https://ead.conectinove.com.br')
      ) {
        templ = templ
          .replace(/https:\/\/ead\.conectinove\.com\.br/g, PORTAL_URL)
          .replace(/http:\/\/ead\.conectinove\.com\.br/g, PORTAL_URL)
        sett.set('contract_template', templ)
        settChanged = true
      }
      if (sett.getString('ead_default_url') !== PORTAL_URL) {
        sett.set('ead_default_url', PORTAL_URL)
        settChanged = true
      }
      if (settChanged) {
        app.save(sett)
      }
    } catch (_) {}
  },
  (app) => {
    // Reverter min de senha para 8
    try {
      const usersCol = app.findCollectionByNameOrId('users')
      const passField = usersCol.fields.getByName('password')
      if (passField) {
        passField.min = 8
        app.save(usersCol)
      }
    } catch (_) {}
  },
)
