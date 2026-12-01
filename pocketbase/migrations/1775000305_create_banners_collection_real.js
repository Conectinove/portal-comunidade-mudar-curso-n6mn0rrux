/// <reference path="../pb_data/types.d.ts" />
/**
 * Criação REAL da coleção `banners` no banco live.
 *
 * Causa raiz investigada: as migrações 1775000000/1775000300/1775000301/
 * 1775000302/1775000303/1775000304 estão marcadas como aplicadas, mas o corpo
 * delas NUNCA persistiu neste banco — o marcador é stale (o mesmo sintoma
 * ocorre com os autodate de central_post_events). O runner de migrações casa
 * por número de versão e PULA tudo que já está marcado, então editar/recriar
 * aqueles arquivos é inócuo. A correção é um número de migração NOVO.
 *
 * Campos alinhados ao contrato de src/services/bannersService.ts
 * (getActiveBanners consulta `active = true && position = "topo|sidebar|feed"`
 * com `sort = sort,created` → autodate created/updated obrigatórios, senão 400).
 *
 * Idempotente: findCollectionByNameOrId LANÇA 'sql: no rows in result set'
 * quando a coleção não existe — a checagem é sempre em try/catch (JSVM).
 */
migrate(
  (app) => {
    let banners = null
    try {
      banners = app.findCollectionByNameOrId('banners')
    } catch (e) {
      banners = null
    }

    if (banners) {
      // Coleção já existe: apenas garante os campos/Regras no contrato esperado.
      const ensureField = (field) => {
        try {
          banners.fields.getByName(field.name)
        } catch (e) {
          banners.fields.add(field)
        }
      }
      ensureField({ name: 'title', type: 'text', required: true, presentable: true })
      ensureField({ name: 'subtitle', type: 'text' })
      ensureField({ name: 'image_url', type: 'url' })
      ensureField({ name: 'link_url', type: 'url' })
      ensureField({
        name: 'position',
        type: 'select',
        required: true,
        maxSelect: 1,
        values: ['topo', 'sidebar', 'feed'],
      })
      ensureField({ name: 'active', type: 'bool' })
      ensureField({ name: 'sort', type: 'number', onlyInt: true })
      ensureField({ name: 'created', type: 'autodate', onCreate: true, onUpdate: false })
      ensureField({ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true })

      // Regras: leitura pública (frontend do portal é anônimo), escrita admin.
      banners.listRule = ''
      banners.viewRule = ''
      banners.createRule = '@request.auth.role = "admin_master"'
      banners.updateRule = '@request.auth.role = "admin_master"'
      banners.deleteRule = '@request.auth.role = "admin_master"'

      app.save(banners)
      return
    }

    const collection = new Collection({
      name: 'banners',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: '@request.auth.role = "admin_master"',
      updateRule: '@request.auth.role = "admin_master"',
      deleteRule: '@request.auth.role = "admin_master"',
      fields: [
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
      ],
      indexes: ['CREATE INDEX idx_banners_active_position ON banners (active, position)'],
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
