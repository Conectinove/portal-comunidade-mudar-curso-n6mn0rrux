/// <reference path="../pb_data/types.d.ts" />

// 0273 — Envio de certificado automático/manual por curso.
// - courses.certificate_delivery: 'auto' (padrão) | 'manual' — escolha do admin master.
// - course_certificates.emailed_at: quando o e-mail do certificado foi enviado.
migrate((app) => {
  // 1. Campo de configuração por curso
  try {
    const courses = app.findCollectionByNameOrId('courses')
    let hasDelivery = false
    courses.fields.forEach((f) => {
      if (f.name === 'certificate_delivery') hasDelivery = true
    })
    if (!hasDelivery) {
      courses.fields.add(
        new SelectField({
          name: 'certificate_delivery',
          values: ['auto', 'manual'],
          maxSelect: 1,
        }),
      )
      app.save(courses)
      console.log('[0273] campo certificate_delivery adicionado em courses')
    }
  } catch (err) {
    console.warn('[0273] Erro ao atualizar courses:', err)
  }

  // 2. Controle de envio de e-mail no certificado
  try {
    const certs = app.findCollectionByNameOrId('course_certificates')
    let hasEmailed = false
    certs.fields.forEach((f) => {
      if (f.name === 'emailed_at') hasEmailed = true
    })
    if (!hasEmailed) {
      certs.fields.add(new TextField({ name: 'emailed_at' }))
      app.save(certs)
      console.log('[0273] campo emailed_at adicionado em course_certificates')
    }
  } catch (err) {
    console.warn('[0273] Erro ao atualizar course_certificates:', err)
  }
})
