/// <reference path="../pb_data/types.d.ts" />
/**
 * Coleção `banners` — nasce VAZIA de propósito (sem seed, nada inventado).
 *
 * Histórico: 1775000000, 1775000300 e 1775000301 estão marcadas como aplicadas,
 * mas a coleção NÃO existe no banco live (confirmado por show_schema e por
 * GET 400 em /aluno). Rodadas anteriores se enganaram com falso "vazio".
 *
 * Campos alinhados ao contrato real de src/services/bannersService.ts
 * (getActiveBanners consulta `active = true && position = "topo|sidebar|feed"`,
 * com `sort=-created` → autodate created/updated obrigatórios, senão 400).
 *
 * Idempotente: findCollectionByNameOrId LANÇA quando a coleção não existe —
 * checagem sempre em try/catch (armadilha conhecida do JSVM).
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
      // Já existe: só garante autodate created/updated (consultas reais usam sort).
      const ensureField = (field) => {
        try {
          banners.fields.getByName(field.name)
        } catch {
          banners.fields.add(field)
        }
      }
      ensureField({
        name: 'created',
        type: 'autodate',
        onCreate: true,
        onUpdate: false,
      })
      ensureField({
        name: 'updated',
        type: 'autodate',
        onCreate: true,
        onUpdate: true,
      })
      app.save(banners)
      return
    }

    const collection = new Collection({
      name: 'banners',
      type: 'base',
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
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
