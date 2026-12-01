// Migração 1775000308 — garante os campos autodate created/updated na coleção
// banners EXISTENTE (nunca deletar/recriar). As migrações anteriores
// (1775000304-1775000307) foram marcadas como aplicadas mas o autodate não
// persistiu no live (sort=-created dá 400); esta versão revalida os campos
// no caminho "coleção existe" e também cobre o caminho de criação.
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('banners')
    } catch {
      collection = null
    }

    if (!collection) {
      // Coleção não existe: cria com autodate created/updated já embutidos.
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

    // Coleção existe: garante created/updated autodate sem tocar no resto.
    let createdField = null
    let updatedField = null
    try {
      createdField = collection.fields.getByName('created')
    } catch {
      createdField = null
    }
    try {
      updatedField = collection.fields.getByName('updated')
    } catch {
      updatedField = null
    }

    let dirty = false
    if (!createdField) {
      collection.fields.add(new AutodateField({ name: 'created', onCreate: true }))
      dirty = true
    } else if (createdField.get('onCreate') !== true) {
      createdField.set({ onCreate: true })
      dirty = true
    }
    if (!updatedField) {
      collection.fields.add(new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }))
      dirty = true
    } else if (updatedField.get('onUpdate') !== true) {
      updatedField.set({ onUpdate: true })
      dirty = true
    }

    if (dirty) {
      app.save(collection)
    }
  },
  (app) => {
    // Down: no-op seguro — não remove campos de uma coleção que pode ser usada.
  },
)
