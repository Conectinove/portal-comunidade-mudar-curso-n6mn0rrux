/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775000306 — garante a coleção `banners` COM autodate created/updated.
 *
 * Situação real confirmada no live (db_show_schema + logs): as migrações
 * 1775000302/0304/0305 estão MARCADAS como aplicadas, mas a coleção `banners`
 * NÃO existe no banco (o marcador ficou stale — lição das migs
 * 1775000000-0304 aplicadas antes do commit). Como o runner pula o que já está
 * marcado, esta nova migração executa o "garantir" de verdade.
 *
 * Idempotente e segura:
 *  - coleção ausente  -> CRIA completa (com autodate created/updated);
 *  - coleção presente -> apenas garante campos/autodate/regras faltantes;
 *  - NUNCA deleta nem recria a coleção (dados preservados).
 *
 * Regras: leitura PÚBLICA (o portal /aluno consulta banners sem login) e
 * escrita apenas admin_master.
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
      // Já existe: garante campos (incl. autodate) e regras sem tocar em dados.
      FIELDS.forEach((field) => {
        try {
          banners.fields.getByName(field.name)
        } catch (e) {
          banners.fields.add(field)
        }
      })
      if (banners.listRule === null) banners.listRule = READ_RULES.listRule
      if (banners.viewRule === null) banners.viewRule = READ_RULES.viewRule
      if (banners.createRule === null) banners.createRule = READ_RULES.createRule
      if (banners.updateRule === null) banners.updateRule = READ_RULES.updateRule
      if (banners.deleteRule === null) banners.deleteRule = READ_RULES.deleteRule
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
    // Down: não destrói dados — remove a coleção apenas se estiver vazia.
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
