/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775000304 — garante a coleção `banners` COM autodate created/updated.
 *
 * Contexto: as migrações 1775000302/1775000303 estão marcadas como aplicadas,
 * mas a coleção `banners` NÃO existe no banco live (confirmado por
 * db_show_schema e db_query, ambos respondendo "collection not found" / 400).
 * Consultas com sort `-created` (portal do aluno /aluno, position topo/sidebar)
 * e `sort: 'sort,created'` (bannersService.getActiveBanners) falham com 400.
 *
 * Idempotente: cria a coleção se ausente; se presente, apenas garante campos,
 * autodate e regras (nunca apaga dados).
 *
 * Regras: leitura PÚBLICA (list/view liberados — o portal consulta banners sem
 * login) e escrita só admin_master.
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
      // Já existe: garante campos, autodate e regras sem sobrescrever dados.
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
