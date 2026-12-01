// Migração 1775000309 — corretiva: a coleção banners EXISTE no live mas está
// sem os campos de negócio (filter position='topo' e status='active' davam 400;
// apenas title e os autodates responded). Garante TODOS os campos na coleção
// EXISTENTE, sem deletar/recriar nada.
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('banners')
    } catch {
      collection = null
    }

    if (!collection) {
      // Coleção não existe (não deveria acontecer): cria completa.
      collection = new Collection({
        name: 'banners',
        type: 'base',
        listRule: 'position = "topo" || position = "sidebar"',
        viewRule: 'position = "topo" || position = "sidebar"',
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { type: 'autodate', name: 'created', onCreate: true, onUpdate: false },
          { type: 'autodate', name: 'updated', onCreate: true, onUpdate: true },
          { type: 'text', name: 'title', required: true },
          { type: 'text', name: 'subtitle' },
          { type: 'url', name: 'image_url' },
          { type: 'url', name: 'link_url' },
          {
            type: 'select',
            name: 'position',
            values: ['topo', 'sidebar'],
            maxSelect: 1,
            required: true,
          },
          {
            type: 'select',
            name: 'status',
            values: ['active', 'inactive'],
            maxSelect: 1,
            required: true,
          },
          { type: 'number', name: 'display_order', onlyInt: true },
        ],
      })
      app.save(collection)
      return
    }

    // Coleção existe: garante campo a campo, sem tocar no que já está certo.
    const ensureText = (name, required) => {
      let field = null
      try {
        field = collection.fields.getByName(name)
      } catch {
        field = null
      }
      if (!field) {
        collection.fields.add(new TextField({ name, required: !!required }))
        return true
      }
      return false
    }

    const ensureUrl = (name) => {
      let field = null
      try {
        field = collection.fields.getByName(name)
      } catch {
        field = null
      }
      if (!field) {
        collection.fields.add(new URLField({ name }))
        return true
      }
      return false
    }

    const ensureSelect = (name, values, required) => {
      let field = null
      try {
        field = collection.fields.getByName(name)
      } catch {
        field = null
      }
      if (!field) {
        collection.fields.add(
          new SelectField({
            name,
            values,
            maxSelect: 1,
            required: !!required,
          }),
        )
        return true
      }
      return false
    }

    const ensureNumber = (name) => {
      let field = null
      try {
        field = collection.fields.getByName(name)
      } catch {
        field = null
      }
      if (!field) {
        collection.fields.add(new NumberField({ name, onlyInt: true }))
        return true
      }
      return false
    }

    let dirty = false
    dirty = ensureText('title', true) || dirty
    dirty = ensureText('subtitle', false) || dirty
    dirty = ensureUrl('image_url') || dirty
    dirty = ensureUrl('link_url') || dirty
    dirty = ensureSelect('position', ['topo', 'sidebar'], true) || dirty
    dirty = ensureSelect('status', ['active', 'inactive'], true) || dirty
    dirty = ensureNumber('display_order') || dirty

    // Revalida também os autodates (defensivo: 0306/0307 não persistiram).
    const ensureAutodate = (name, onUpdate) => {
      let field = null
      try {
        field = collection.fields.getByName(name)
      } catch {
        field = null
      }
      if (!field) {
        collection.fields.add(new AutodateField({ name, onCreate: true, onUpdate: !!onUpdate }))
        return true
      }
      return false
    }
    dirty = ensureAutodate('created', false) || dirty
    dirty = ensureAutodate('updated', true) || dirty

    if (dirty) {
      app.save(collection)
    }
  },
  (app) => {
    // Down: no-op seguro — não remove campos de uma coleção em uso.
  },
)
