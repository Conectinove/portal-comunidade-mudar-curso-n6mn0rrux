/// <reference path="../pb_data/types.d.ts" />
// Migração Frente 2 — Lista de desejos de cursos (course_wishlist)
// Regras owner-only: cada usuário gerencia apenas os próprios favoritos.
// Frente 3 — campo opcional "course" em study_materials para o instrutor
// vincular o material a um curso. A validação "é o instrutor do curso?" é
// feita no client (o professor só vê seus cursos no seletor) e as regras
// create/update existentes já restringem material a professor/admin_master.

migrate(
  (app) => {
    // 1) Coleção course_wishlist
    let wishlist
    try {
      wishlist = app.findCollectionByNameOrId('course_wishlist')
    } catch (_) {
      wishlist = null
    }
    if (!wishlist) {
      const collection = new Collection({
        name: 'course_wishlist',
        type: 'base',
        listRule: '@request.auth.id != "" && user = @request.auth.id',
        viewRule: '@request.auth.id != "" && user = @request.auth.id',
        createRule:
          '@request.auth.id != "" && @request.body.user = @request.auth.id && @request.body.course != ""',
        updateRule: '@request.auth.id != "" && user = @request.auth.id',
        deleteRule: '@request.auth.id != "" && user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
          },
          {
            name: 'course',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: app.findCollectionByNameOrId('courses').id,
            cascadeDelete: true,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_course_wishlist_user_course ON course_wishlist (user, course)',
        ],
      })
      app.save(collection)
    }

    // 2) Campo opcional "course" em study_materials
    const materials = app.findCollectionByNameOrId('study_materials')
    const hasCourseField = (materials.fields || []).some((f) => f.name === 'course')
    if (!hasCourseField) {
      materials.fields.add(
        new Field({
          name: 'course',
          type: 'relation',
          required: false,
          maxSelect: 1,
          collectionId: app.findCollectionByNameOrId('courses').id,
          cascadeDelete: false,
        }),
      )
      app.save(materials)
    }
  },
  (app) => {
    try {
      const wishlist = app.findCollectionByNameOrId('course_wishlist')
      app.delete(wishlist)
    } catch (_) {}
    try {
      const materials = app.findCollectionByNameOrId('study_materials')
      const idx = (materials.fields || []).findIndex((f) => f.name === 'course')
      if (idx >= 0) {
        materials.fields.remove(idx)
        app.save(materials)
      }
    } catch (_) {}
  },
)
