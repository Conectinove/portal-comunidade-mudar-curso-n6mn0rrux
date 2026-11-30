// 1775000100 — goodbarber_settings: adiciona a API key do módulo "My App"
// (Builder API, autenticação Bearer). Idempotente; nunca altera as regras
// de acesso da coleção (permanecem nulas — só hooks/superuser).
migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('goodbarber_settings')
      if (!col.fields.getByName('myapp_api_key')) {
        col.fields.add(new TextField({ name: 'myapp_api_key', required: false }))
        app.save(col)
      }
    } catch (_) {
      // Coleção ainda não existe: a migração 1775000020 a cria com o campo
      // de token; a key do My App é opcional e será adicionada por aqui
      // quando a coleção existir. Nada a fazer agora.
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('goodbarber_settings')
      if (col.fields.getByName('myapp_api_key')) {
        col.fields.removeByName('myapp_api_key')
        app.save(col)
      }
    } catch (_) {}
  },
)
