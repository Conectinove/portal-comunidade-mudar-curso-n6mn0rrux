migrate(
  (app) => {
    // 1. Criar coleção checkout_settings
    const collection = new Collection({
      name: 'checkout_settings',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        { name: 'slug', type: 'text', required: true },
        // Topo & Selos
        { name: 'header_title', type: 'text' },
        { name: 'show_social_proof', type: 'bool' },
        { name: 'social_proof_text', type: 'text' },
        { name: 'show_security_badge', type: 'bool' },
        { name: 'security_badge_text', type: 'text' },
        { name: 'show_promo_banner', type: 'bool' },
        { name: 'promo_banner_text', type: 'text' },
        // Produto
        { name: 'course_slug', type: 'text' },
        { name: 'badge_category', type: 'text' },
        { name: 'badge_discount', type: 'text' },
        { name: 'product_title', type: 'text' },
        { name: 'product_description', type: 'text' },
        { name: 'product_image_url', type: 'text' },
        { name: 'product_image_file', type: 'file', maxSelect: 1, maxSize: 5242880 },
        { name: 'benefits', type: 'json' },
        // Preço
        { name: 'original_price', type: 'number' },
        { name: 'promo_price', type: 'number' },
        // Parcelamento
        { name: 'max_installments', type: 'number' },
        { name: 'interest_free_installments', type: 'number' },
        { name: 'monthly_interest_rate', type: 'number' },
        { name: 'bank_slip_note', type: 'text' },
        // Order Bump
        { name: 'bump_enabled', type: 'bool' },
        { name: 'bump_badge', type: 'text' },
        { name: 'bump_title', type: 'text' },
        { name: 'bump_description', type: 'text' },
        { name: 'bump_price', type: 'number' },
        { name: 'bump_highlight_tag', type: 'text' },
        // Garantia
        { name: 'warranty_enabled', type: 'bool' },
        { name: 'warranty_days', type: 'number' },
        { name: 'warranty_title', type: 'text' },
        { name: 'warranty_text', type: 'text' },
        // Contagem regressiva
        { name: 'countdown_enabled', type: 'bool' },
        { name: 'countdown_label', type: 'text' },
        { name: 'countdown_duration_minutes', type: 'number' },
        { name: 'countdown_target_date', type: 'date' },
        // Autodate
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_checkout_settings_slug ON checkout_settings (slug)'],
    })
    app.save(collection)

    // 2. Seed padrão com configuração para o curso SERPRÓ
    const defaultBenefits = [
      'Acesso vitalício a todas as aulas gravadas e materiais',
      'Exercícios práticos com feedback personalizado',
      'Comunidade exclusiva de alunos e professores',
      'Certificado oficial de conclusão autenticado',
      'Suporte direto com o instrutor e mentores',
    ]

    const seedRecord = new Record(collection)
    seedRecord.set('slug', 'serpro')
    seedRecord.set('header_title', 'Checkout Seguro')
    seedRecord.set('show_social_proof', true)
    seedRecord.set('social_proof_text', '47 comprando agora')
    seedRecord.set('show_security_badge', true)
    seedRecord.set('security_badge_text', 'Dados protegidos')
    seedRecord.set('show_promo_banner', true)
    seedRecord.set(
      'promo_banner_text',
      '🎉 Oferta especial · Grátis · Assinatura · PIX · Cartão · Boleto — todas as formas de pagamento em um só lugar',
    )
    seedRecord.set('course_slug', 'serpro-capacitacao')
    seedRecord.set('badge_category', 'Curso')
    seedRecord.set('badge_discount', '-50% OFF')
    seedRecord.set('product_title', 'Atendente de Farmácia - SERPRÓ')
    seedRecord.set(
      'product_description',
      'Sobre nosso curso de Atendente de Farmácia - SERPRÓ: De: Donna Simpática. Para: Você, que quer trabalhar em farmácias, drogarias e clínicas com certificado oficial. Assunto: Atendente de Farmácia (92h) — teoria + prática com estágio supervisionado. 📍 Não é só curso online.',
    )
    seedRecord.set(
      'product_image_url',
      'https://img.usecurling.com/p/800/600?q=pharmacy%20pharmacist%20team&color=violet',
    )
    seedRecord.set('benefits', defaultBenefits)
    seedRecord.set('original_price', 597.0)
    seedRecord.set('promo_price', 297.0)
    seedRecord.set('max_installments', 10)
    seedRecord.set('interest_free_installments', 6)
    seedRecord.set('monthly_interest_rate', 1.99)
    seedRecord.set(
      'bank_slip_note',
      '1 boleto à vista, vencimento em 3 dias úteis. Acesso após compensação.',
    )
    seedRecord.set('bump_enabled', true)
    seedRecord.set('bump_badge', 'Oferta Especial')
    seedRecord.set('bump_title', 'Leve Junto')
    seedRecord.set(
      'bump_description',
      'Adicione uma sessão estratégica de 1h para transformar o curso em um plano de ação.',
    )
    seedRecord.set('bump_price', 9.9)
    seedRecord.set('bump_highlight_tag', 'Pdf Explicado')
    seedRecord.set('warranty_enabled', true)
    seedRecord.set('warranty_days', 7)
    seedRecord.set('warranty_title', 'Garantia de 7 dias')
    seedRecord.set('warranty_text', 'Se não gostar, devolvemos 100% do valor. Sem perguntas.')
    seedRecord.set('countdown_enabled', true)
    seedRecord.set('countdown_label', 'Oferta expira em:')
    seedRecord.set('countdown_duration_minutes', 15)

    app.save(seedRecord)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('checkout_settings')
      app.delete(col)
    } catch (_) {}
  },
)
