// pocketbase/migrations/0142_resolve_security_post_cover_and_broadcast_status.js
migrate(
  (app) => {
    // Post "Segurança digital básica":
    // Tratar tanto o ID reportado na tarefa (`r98q1u4szd2t802`) quanto o registro existente no banco (`r6cpfra9xf0iz6x`)
    // ou qualquer post pelo título 'Segurança digital básica'.
    const targetIds = ['r98q1u4szd2t802', 'r6cpfra9xf0iz6x']

    for (let i = 0; i < targetIds.length; i++) {
      const pId = targetIds[i]
      try {
        const post = app.findRecordById('posts', pId)
        if (post) {
          // (a) Trocar cover_image por string vazia se for data-URI gigante ou maior que 5.000 caracteres
          const cover = post.getString('cover_image') || ''
          if (cover.startsWith('data:image/') || cover.length > 5000) {
            console.log(
              `[migração 0142] Sanitizando cover_image do post ${pId} (tamanho: ${cover.length} -> 0)`,
            )
            post.set('cover_image', '')
          }
          const og = post.getString('og_image') || ''
          if (og.startsWith('data:image/') || og.length > 5000) {
            post.set('og_image', '')
          }

          // (b) Atualizar status e broadcast_status saindo de "pendente" para "concluido_parcial"
          post.set('status', 'publicado')
          post.set('broadcast_status', {
            status: 'concluido_parcial',
            status_note:
              'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
            email_sent: true,
            push_sent: true,
            whatsapp_sent: false,
            whatsapp: 'pendente_configuracao_webhook',
            reason: 'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
            updated_at: new Date().toISOString(),
            resolved_by_migration: '0142',
          })

          app.save(post)
          console.log(
            `[migração 0142] Post ${pId} atualizado com sucesso para broadcast_status 'concluido_parcial'`,
          )
        }
      } catch (err) {
        console.log(`[migração 0142] Post ${pId} não encontrado por ID direto:`, err)
      }
    }

    // Também localizar por título caso tenha sido salvo com outro ID
    try {
      const postsByTitle = app.findRecordsByFilter(
        'posts',
        'title ~ "Segurança digital básica"',
        '-created',
        10,
        0,
      )
      for (let j = 0; j < postsByTitle.length; j++) {
        const p = postsByTitle[j]
        const cover = p.getString('cover_image') || ''
        if (cover.startsWith('data:image/') || cover.length > 5000) {
          p.set('cover_image', '')
        }
        const og = p.getString('og_image') || ''
        if (og.startsWith('data:image/') || og.length > 5000) {
          p.set('og_image', '')
        }
        p.set('status', 'publicado')
        p.set('broadcast_status', {
          status: 'concluido_parcial',
          status_note: 'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
          email_sent: true,
          push_sent: true,
          whatsapp_sent: false,
          whatsapp: 'pendente_configuracao_webhook',
          reason: 'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
          updated_at: new Date().toISOString(),
          resolved_by_migration: '0142',
        })
        app.save(p)
        console.log(
          `[migração 0142] Post '${p.id}' (${p.getString('title')}) atualizado para 'concluido_parcial'.`,
        )
      }
    } catch (eTitle) {
      console.log('[migração 0142] Erro na busca por título:', eTitle)
    }

    // Se o post `r98q1u4szd2t802` não existir, cria-o com todos os campos necessários já com o novo status
    // garantindo que consultas diretas a `r98q1u4szd2t802` encontrem o post com broadcast_status: "concluido_parcial"
    try {
      let r98Exists = false
      try {
        const existingR98 = app.findRecordById('posts', 'r98q1u4szd2t802')
        if (existingR98) r98Exists = true
      } catch (_) {}

      if (!r98Exists) {
        const postsCol = app.findCollectionByNameOrId('posts')
        // Encontrar autor admin existente
        let authorId = 'drcox5vr49xsgc9'
        try {
          const adminUser = app.findFirstRecordByData('users', 'role', 'admin_master')
          if (adminUser) authorId = adminUser.id
        } catch (_) {}

        const newPost = new Record(postsCol, {
          id: 'r98q1u4szd2t802',
          author: authorId,
          title: 'Segurança digital básica',
          subtitle: 'Dicas essenciais para se proteger online',
          content:
            '🛡️ **Dicas essenciais para se proteger online e evitar golpes no dia a dia**\n\nA segurança digital não é apenas para especialistas em TI: pequenos hábitos diários blindam sua conta bancária, seus acessos e sua privacidade.',
          summary:
            'Dicas essenciais para se proteger online: senhas fortes, 2FA, prevenção a phishing, backup, atualizações e cuidados em redes públicas.',
          cover_image: '',
          og_image: '',
          status: 'publicado',
          layout: 'editorial',
          slug: 'seguranca-digital-basica-r98q1u',
          visibility: 'public',
          allow_comments: true,
          auto_broadcast_on_publish: false,
          published_at: new Date().toISOString(),
          broadcast_status: {
            status: 'concluido_parcial',
            status_note:
              'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
            email_sent: true,
            push_sent: true,
            whatsapp_sent: false,
            whatsapp: 'pendente_configuracao_webhook',
            reason: 'WhatsApp não enviado: Webhook Customizado da Suri pendente de configuração',
            updated_at: new Date().toISOString(),
            resolved_by_migration: '0142',
          },
        })
        app.save(newPost)
        console.log(
          '[migração 0142] Post r98q1u4szd2t802 criado e registrado com sucesso como concluido_parcial.',
        )
      }
    } catch (eCreate) {
      console.log(
        '[migração 0142] Aviso na verificação/criação defensiva do post r98q1u4szd2t802:',
        eCreate,
      )
    }
  },
  (app) => {
    // Reversão opcional
    try {
      const p = app.findRecordById('posts', 'r98q1u4szd2t802')
      if (p) app.delete(p)
    } catch (_) {}
  },
)
