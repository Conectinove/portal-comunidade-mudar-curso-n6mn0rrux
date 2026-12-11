// Migração: campos do envio por WhatsApp de certificados.
// - users.whatsapp (text): telefone WhatsApp do aluno — lido pela rota admin
//   /backend/v1/certificates/whatsapp em certificates_delivery.js. É o MESMO campo
//   que o Perfil do aluno edita (fonte: migração 0025_whatsapp_integration).
// - course_certificates.whatsapp_sent_at (text): marcação ISO de quando o admin
//   enviou o link do certificado por WhatsApp (exibida no histórico da Gestão).
// Idempotente: só adiciona o campo se ele ainda não existir.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    if (!users.fields.getByName('whatsapp')) {
      users.fields.add(new TextField({ name: 'whatsapp', max: 40 }))
      app.save(users)
    }

    const certs = app.findCollectionByNameOrId('course_certificates')
    if (!certs.fields.getByName('whatsapp_sent_at')) {
      certs.fields.add(new TextField({ name: 'whatsapp_sent_at', max: 40 }))
      app.save(certs)
    }
  },
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    if (users.fields.getByName('whatsapp')) {
      users.fields.removeByName('whatsapp')
      app.save(users)
    }

    const certs = app.findCollectionByNameOrId('course_certificates')
    if (certs.fields.getByName('whatsapp_sent_at')) {
      certs.fields.removeByName('whatsapp_sent_at')
      app.save(certs)
    }
  },
)
