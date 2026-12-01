/// <reference path="../pb_data/types.d.ts" />
/**
 * Correções de runtime (429/400 no feed, painel do aluno e Central):
 * 1. Cria a coleção `banners` (não existia no banco live → GET 400 contínuo em /aluno).
 * 2. `central_post_events`: regras list/view/create vazias negavam tudo → libera
 *    leitura e criação para usuários autenticados (mesmo padrão do fix lab_*).
 * 3. `portal_custom_pages`: libera list/view para autenticados e leitura pública
 *    apenas de páginas com status = "published" (rota pública /paginas/:slug).
 */
migrate(
  (app) => {
    /* ---------- 1. Coleção banners ---------- */
    let banners = null
    try {
      banners = app.findCollectionByNameOrId('banners')
    } catch (e) {
      banners = null
    }
    if (!banners) {
      banners = new Collection({
        name: 'banners',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.role = "admin_master"',
        updateRule: '@request.auth.role = "admin_master"',
        deleteRule: '@request.auth.role = "admin_master"',
        fields: [
          { name: 'title', type: 'text', required: true, presentable: true },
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
        ],
      })
      app.save(banners)
    }

    /* ---------- 2. central_post_events: liberar list/view/create ---------- */
    let events = null
    try {
      events = app.findCollectionByNameOrId('central_post_events')
      events.listRule = '@request.auth.id != ""'
      events.viewRule = '@request.auth.id != ""'
      events.createRule = '@request.auth.id != ""'
      app.save(events)
    } catch (e) {
      console.warn('[migracao] central_post_events não encontrada: ' + e)
    }

    /* ---------- 3. portal_custom_pages: leitura autenticada + público published ---------- */
    let pages = null
    try {
      pages = app.findCollectionByNameOrId('portal_custom_pages')
      pages.listRule = 'status = "published" || @request.auth.id != ""'
      pages.viewRule = 'status = "published" || @request.auth.id != ""'
      app.save(pages)
    } catch (e) {
      console.warn('[migracao] portal_custom_pages não encontrada: ' + e)
    }
  },
  (app) => {
    // Down: restaura o estado anterior (banners removida; regras negadas).
    try {
      const banners = app.findCollectionByNameOrId('banners')
      app.delete(banners)
    } catch (e) {}

    try {
      const events = app.findCollectionByNameOrId('central_post_events')
      events.listRule = ''
      events.viewRule = ''
      events.createRule = ''
      app.save(events)
    } catch (e) {}

    try {
      const pages = app.findCollectionByNameOrId('portal_custom_pages')
      pages.listRule = ''
      pages.viewRule = ''
      app.save(pages)
    } catch (e) {}
  },
)
