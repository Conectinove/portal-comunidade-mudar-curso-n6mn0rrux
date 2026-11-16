/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração idempotente: campos de controle de notificação em `news_items`.
 *  - notified:       bool — disparo de notificações já executado (anti-duplicação)
 *  - notified_at:    date — quando o disparo aconteceu
 *  - notified_count: number — para quantos usuários a notícia foi notificada
 */
migrate(
  (app) => {
    const FIELDS = [
      { name: 'notified', type: 'bool' },
      { name: 'notified_at', type: 'date' },
      { name: 'notified_count', type: 'number' },
    ]

    let col
    try {
      col = app.findCollectionByNameOrId('news_items')
    } catch (_) {
      console.log('0302: coleção news_items não existe, nada a fazer')
      return
    }

    for (const f of FIELDS) {
      let exists = false
      try {
        col.fields.getByName(f.name)
        exists = true
      } catch (_) {}
      if (exists) {
        console.log('0302: campo ' + f.name + ' já existe em news_items')
        continue
      }
      if (f.type === 'bool') {
        col.fields.add(new BoolField({ name: f.name, required: false }))
      } else if (f.type === 'date') {
        col.fields.add(new DateField({ name: f.name, required: false }))
      } else {
        col.fields.add(new NumberField({ name: f.name, required: false, onlyInts: true }))
      }
      console.log('0302: campo ' + f.name + ' adicionado a news_items')
    }

    app.save(col)
    console.log('0302: campos de notificação garantidos em news_items')
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('news_items')
      try {
        col.fields.removeByName('notified')
      } catch (_) {}
      try {
        col.fields.removeByName('notified_at')
      } catch (_) {}
      try {
        col.fields.removeByName('notified_count')
      } catch (_) {}
      app.save(col)
    } catch (_) {
      /* coleção ausente */
    }
  },
)
