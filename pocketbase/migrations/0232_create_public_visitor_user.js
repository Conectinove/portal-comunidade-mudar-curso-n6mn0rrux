/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    let visitor = null
    try {
      visitor = app.findAuthRecordByEmail('users', 'visitante@mudarcurso.com.br')
    } catch (_) {
      visitor = null
    }

    if (!visitor) {
      const rec = new Record(users)
      rec.setEmail('visitante@mudarcurso.com.br')
      rec.setPassword($security.randomString(28))
      rec.setVerified(true)
      rec.set('name', 'Visitante do Portal')
      rec.set('role', 'visitante')
      rec.set('bio', 'Usuário de atendimento público e visitantes do Portal MudarCurso')
      app.save(rec)
    }
  },
  (app) => {
    try {
      const rec = app.findAuthRecordByEmail('users', 'visitante@mudarcurso.com.br')
      if (rec) {
        app.delete(rec)
      }
    } catch (_) {}
  },
)
