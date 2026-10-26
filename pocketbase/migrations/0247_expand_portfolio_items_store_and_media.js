/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    try {
      const itemsCol = app.findCollectionByNameOrId('portfolio_items')
      if (!itemsCol) {
        console.log('Coleção portfolio_items não encontrada')
        return
      }

      // Adiciona novos campos para suporte a Vitrine / Loja e 4 tipos de conteúdo:
      // content_type: 'embed' | 'pdf' | 'anexos' | 'post' | 'projeto'
      if (!itemsCol.fields.getByName('content_type')) {
        itemsCol.fields.add(
          new SelectField({
            name: 'content_type',
            required: false,
            values: ['embed', 'pdf', 'anexos', 'post', 'projeto'],
          }),
        )
      }

      // embed_url: URL para YouTube, Vimeo, Spotify, Figma, Canva, etc.
      if (!itemsCol.fields.getByName('embed_url')) {
        itemsCol.fields.add(
          new TextField({
            name: 'embed_url',
            required: false,
            max: 2000,
          }),
        )
      }

      // pdf_file: upload de arquivo PDF
      if (!itemsCol.fields.getByName('pdf_file')) {
        itemsCol.fields.add(
          new FileField({
            name: 'pdf_file',
            required: false,
            maxSelect: 1,
            maxSize: 52428800, // 50MB
            mimeTypes: ['application/pdf'],
          }),
        )
      }

      // attachments: múltiplos anexos (imagens, documentos)
      if (!itemsCol.fields.getByName('attachments')) {
        itemsCol.fields.add(
          new FileField({
            name: 'attachments',
            required: false,
            maxSelect: 10,
            maxSize: 52428800, // 50MB
            mimeTypes: [
              'image/jpeg',
              'image/png',
              'image/webp',
              'image/gif',
              'application/pdf',
              'application/zip',
              'application/x-zip-compressed',
              'text/plain',
            ],
          }),
        )
      }

      // price: valor numérico opcional (em branco / 0 = não à venda)
      if (!itemsCol.fields.getByName('price')) {
        itemsCol.fields.add(
          new NumberField({
            name: 'price',
            required: false,
          }),
        )
      }

      // tags: tags / categorias do item
      if (!itemsCol.fields.getByName('tags')) {
        itemsCol.fields.add(
          new JSONField({
            name: 'tags',
            required: false,
          }),
        )
      }

      // is_published: toggle publicado / rascunho
      if (!itemsCol.fields.getByName('is_published')) {
        itemsCol.fields.add(
          new BoolField({
            name: 'is_published',
            required: false,
          }),
        )
      }

      // is_featured: toggle destaque
      if (!itemsCol.fields.getByName('is_featured')) {
        itemsCol.fields.add(
          new BoolField({
            name: 'is_featured',
            required: false,
          }),
        )
      }

      // post_id: ID do post gerado no Feed da comunidade caso tenha sido postado
      if (!itemsCol.fields.getByName('post_id')) {
        itemsCol.fields.add(
          new TextField({
            name: 'post_id',
            required: false,
            max: 100,
          }),
        )
      }

      // Atualiza regras de acesso: leitura pública; criação autenticada;
      // edição e exclusão pelo dono do portfólio ou admin_master
      itemsCol.listRule = ''
      itemsCol.viewRule = ''
      itemsCol.createRule = "@request.auth.id != ''"
      itemsCol.updateRule =
        "@request.auth.id != '' && (portfolio.user = @request.auth.id || @request.auth.role = 'admin_master')"
      itemsCol.deleteRule =
        "@request.auth.id != '' && (portfolio.user = @request.auth.id || @request.auth.role = 'admin_master')"

      app.save(itemsCol)
      console.log('Migração 0247 aplicada com sucesso em portfolio_items')
    } catch (err) {
      console.log('Erro na migração 0247:', err)
      throw err
    }
  },
  (app) => {
    try {
      const itemsCol = app.findCollectionByNameOrId('portfolio_items')
      if (itemsCol) {
        const fieldsToRemove = [
          'content_type',
          'embed_url',
          'pdf_file',
          'attachments',
          'price',
          'tags',
          'is_published',
          'is_featured',
          'post_id',
        ]
        for (const fname of fieldsToRemove) {
          try {
            itemsCol.fields.removeByName(fname)
          } catch (_) {}
        }
        app.save(itemsCol)
      }
    } catch (_) {}
  },
)
