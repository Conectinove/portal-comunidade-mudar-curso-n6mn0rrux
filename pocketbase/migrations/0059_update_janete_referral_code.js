migrate(
  (app) => {
    // 1. Atualizar o código da Janete Muller Henz para o código exato solicitado: JMHENZ-Y0ZQ
    try {
      const janete = app.findFirstRecordByData('users', 'email', 'janete.henz@mudarcurso.com.br')
      janete.set('referral_code', 'JMHENZ-Y0ZQ')
      app.save(janete)
    } catch (_) {
      try {
        const records = app.findRecordsByFilter('users', "name ~ 'Janete'", 'created', 1, 0)
        if (records.length > 0) {
          records[0].set('referral_code', 'JMHENZ-Y0ZQ')
          app.save(records[0])
        }
      } catch (__) {}
    }

    // 2. Garantir que todos os usuários tenham um referral_code válido no formato INICIAIS-SUFIXO
    try {
      const allUsers = app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
      for (const u of allUsers) {
        const currentCode = u.getString('referral_code')
        if (
          u.getString('email') === 'janete.henz@mudarcurso.com.br' ||
          currentCode === 'JMHENZ-Y0ZQ'
        ) {
          continue
        }

        // Se o usuário não tiver referral_code, gerar um
        if (!currentCode) {
          const rawName = u.getString('name') || u.getString('email') || 'Membro'
          const parts = rawName.trim().toUpperCase().split(/\s+/)
          let prefix = ''
          if (parts.length >= 2) {
            // Iniciais do primeiro e do meio/último
            prefix = parts
              .map((p) => p.replace(/[^A-Z0-9]/g, '').slice(0, 3))
              .join('')
              .slice(0, 6)
          } else {
            prefix = parts[0].replace(/[^A-Z0-9]/g, '').slice(0, 6)
          }
          if (!prefix) prefix = 'MUDAR'
          const suffix = $security.randomString(4).toUpperCase()
          u.set('referral_code', prefix + '-' + suffix)
          app.save(u)
        }
      }
    } catch (_) {}
  },
  (app) => {
    // down rollback
  },
)
