/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração CORRETIVA da coleção `banners`.
 *
 * A 1775000302 ficou marcada como aplicada mas NUNCA rodou de fato nesta
 * instância (coleção ausente no banco live, confirmado por show_schema e
 * db_query). Esta migração é idempotente: cria a coleção se ela não existir
 * e, se existir, apenas garante campos/regras (nunca apaga dados).
 *
 * Regras: leitura PÚBLICA (list/view liberados — o feed /comunidade consulta
 * banners sem login para visitantes) e escrita só admin_master.
 *
 * Campos alinhados ao contrato de src/services/bannersService.ts:
 * getActiveBanners consulta `active = true && position = "topo|sidebar|feed"`
 * com `sort: 'sort,created'` → autodate created/updated obrigatórios, senão 400.
 */
migrate(
  (app) => {
    let banners = null
    try {
      banners = app.findCollectionByNameOrId('banners')
    } catch (e) {
      banners = null
    }

    const FIELDS = [
      { name: 'title', type: 'text', required: true, presentable: true },
      { name: 'subtitle', type: 'text' },
      { name: 'image_url', type: 'url' },
      { name: 'link_url', type: 'url' },
      {
        name: 'position',
        type: 'select',
        required: true,
        maxSelect: 1,
        values: ['topo', 'sidebar', 'feed'],
      },
      { name: 'active', type: 'bool' },
      { name: 'sort', type: 'number', onlyInt: true },
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
    ]

    const READ_RULES = {
      listRule: '',
      viewRule: '',
      createRule: '@request.auth.role = "admin_master"',
      updateRule: '@request.auth.role = "admin_master"',
      deleteRule: '@request.auth.role = "admin_master"',
    }

    if (banners) {
      // Já existe: garante campos e regras sem sobrescrever dados.
      const ensureField = (field) => {
        try {
          banners.fields.getByName(field.name)
        } catch (e) {
          banners.fields.add(field)
        }
      }
      FIELDS.forEach(ensureField)
      banners.listRule = READ_RULES.listRule
      banners.viewRule = READ_RULES.viewRule
      banners.createRule = READ_RULES.createRule
      banners.updateRule = READ_RULES.updateRule
      banners.deleteRule = READ_RULES.deleteRule
      app.save(banners)
      return
    }

    const collection = new Collection({
      name: 'banners',
      type: 'base',
      ...READ_RULES,
      fields: FIELDS,
    })
    app.save(collection)
  },
  (app) => {
    // Down: só remove a coleção se ainda estiver vazia (nunca apagar dados reais).
    try {
      const banners = app.findCollectionByNameOrId('banners')
      const hasRecords = app.findRecordsByFilter('banners', 'id != ""', '-created', 1, 0).length > 0
      if (!hasRecords) {
        app.delete(banners)
      }
    } catch (e) {
      // coleção não existe — nada a fazer
    }
  },
)
