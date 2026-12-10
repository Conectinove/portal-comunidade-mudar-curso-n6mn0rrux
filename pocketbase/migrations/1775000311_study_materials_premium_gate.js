/// <reference path="../pb_data/types.d.ts" />
// migração 1775000311 — F1: gate de conteúdo premium em materiais
// adiciona is_premium (bool, default false) e premium_teaser (text) em study_materials.
// premium_teaser guarda a mensagem curta exibida no cartão bloqueado (sem revelar conteúdo).

migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('study_materials')

    if (!collection.fields.getByName('is_premium')) {
      collection.fields.add(
        new Field({
          name: 'is_premium',
          type: 'bool',
          required: false,
          presentable: false,
        }),
      )
    }

    if (!collection.fields.getByName('premium_teaser')) {
      collection.fields.add(
        new Field({
          name: 'premium_teaser',
          type: 'text',
          required: false,
          presentable: false,
        }),
      )
    }

    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('study_materials')
    const f1 = collection.fields.getByName('is_premium')
    if (f1) collection.fields.removeByName('is_premium')
    const f2 = collection.fields.getByName('premium_teaser')
    if (f2) collection.fields.removeByName('premium_teaser')
    app.save(collection)
  },
)
