// Migração: campo custom_layout (JSON) na coleção courses.
// Layout customizado do certificado por curso: cores primária/secundária, logotipo (URL),
// texto de assinatura/título e moldura/estilo. Front admin (PlanosECursosAdminPanel +
// CourseCertificateLayoutEditor) grava aqui; hooks (verify/laylout) e telas de aluno consomem.
// Layout ausente/inválido = visual padrão atual (nunca quebra a emissão).
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('courses')
    if (!col.fields.getByName('custom_layout')) {
      col.fields.add(new JSONField({ name: 'custom_layout', max: 2000000 }))
    }
    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('courses')
    if (col.fields.getByName('custom_layout')) {
      col.fields.removeByName('custom_layout')
    }
    app.save(col)
  },
)
