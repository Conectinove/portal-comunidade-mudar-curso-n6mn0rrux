migrate(
  (app) => {
    // 1. Adicionar campo 'published' em checkout_settings se não existir
    const checkoutSettingsCol = app.findCollectionByNameOrId('checkout_settings')
    if (!checkoutSettingsCol.fields.getByName('published')) {
      checkoutSettingsCol.fields.add(
        new BoolField({
          name: 'published',
        }),
      )
      app.save(checkoutSettingsCol)
    }

    // 2. Criar coleção 'coupons'
    const couponsCol = new Collection({
      name: 'coupons',
      type: 'base',
      listRule: '', // Leitura pública para consulta/validação
      viewRule: '',
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        { name: 'code', type: 'text', required: true },
        {
          name: 'discount_type',
          type: 'select',
          required: true,
          values: ['percentage', 'fixed'],
          maxSelect: 1,
        },
        { name: 'discount_value', type: 'number', required: true },
        { name: 'expires_at', type: 'date' },
        { name: 'max_uses', type: 'number' },
        { name: 'used_count', type: 'number' },
        { name: 'active', type: 'bool' },
        { name: 'course_slug', type: 'text' }, // Vazio = válido para todos os produtos
        { name: 'description', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_coupons_code ON coupons (code)',
        'CREATE INDEX idx_coupons_active ON coupons (active)',
        'CREATE INDEX idx_coupons_course_slug ON coupons (course_slug)',
      ],
    })
    app.save(couponsCol)

    // 3. Adicionar campos de cupom e desconto em enrollments (opcionais)
    const enrollmentsCol = app.findCollectionByNameOrId('enrollments')
    if (!enrollmentsCol.fields.getByName('coupon_code')) {
      enrollmentsCol.fields.add(new TextField({ name: 'coupon_code' }))
    }
    if (!enrollmentsCol.fields.getByName('discount_amount')) {
      enrollmentsCol.fields.add(new NumberField({ name: 'discount_amount' }))
    }
    if (!enrollmentsCol.fields.getByName('product_slug')) {
      enrollmentsCol.fields.add(new TextField({ name: 'product_slug' }))
    }
    app.save(enrollmentsCol)

    // 4. Atualizar registro seed do checkout SERPRÓ com textos persuasivos finais, imagem profissional roxo-rosa e published: true
    try {
      const serpro = app.findFirstRecordByData('checkout_settings', 'slug', 'serpro')
      serpro.set('published', true)
      serpro.set(
        'product_image_url',
        'https://img.usecurling.com/p/800/600?q=study%20laptop%20student&color=violet',
      )
      serpro.set(
        'product_description',
        'Formação completa para a carreira pública e tecnologia no SERPRÓ. Você terá acesso a método testado, resolução intensiva de questões comentadas, imersões semanais ao vivo, material didático atualizado em PDF e mentoria contínua da equipe MudarCurso e da Donna Simpática. Não é só um preparatório: é o seu plano de aprovação definitivo.',
      )
      serpro.set('benefits', [
        'Aulas ao vivo + gravações para sempre com acesso vitalício',
        'Materiais e resumos em PDF completos e esquematizados',
        'Certificado oficial com validação pública e carga horária',
        'Comunidade gamificada com ranking, simulados e desafios semanais',
        'Suporte direto no WhatsApp com a Donna Simpática e mentores',
      ])
      serpro.set('bump_badge', 'Oferta Especial')
      serpro.set('bump_title', 'Leve Junto: Guia Estratégico de Estudos + Simulados Comentados')
      serpro.set(
        'bump_description',
        'Por apenas R$ 9,90, adicione o Caderno Exclusivo de Questões Gabaritadas + Cronograma de Estudos Passo a Passo de 30 dias para acelerar sua aprovação.',
      )
      serpro.set('bump_highlight_tag', 'Material Prático em PDF + Planner de Estudos')
      serpro.set('security_badge_text', 'Dados 100% Protegidos & Compra Segura')
      serpro.set('warranty_title', 'Garantia Incondicional de 7 Dias')
      serpro.set(
        'warranty_text',
        'Se você entrar e sentir que o treinamento não é para você, basta solicitar o reembolso em até 7 dias que devolvemos 100% do seu investimento. Sem burocracia.',
      )
      serpro.set('social_proof_text', '47 alunos inscritos nas últimas 24h')
      serpro.set('countdown_label', 'Condição especial expira em:')
      app.save(serpro)
    } catch (err) {
      console.log('Aviso: checkout serpro não encontrado para atualizar na migração 0042:', err)
    }

    // 5. Criar segundo checkout seed "planner360-pro" (rascunho/editável pelo admin)
    try {
      app.findFirstRecordByData('checkout_settings', 'slug', 'planner360-pro')
    } catch (_) {
      const plannerCol = app.findCollectionByNameOrId('checkout_settings')
      const plannerRecord = new Record(plannerCol)
      plannerRecord.set('slug', 'planner360-pro')
      plannerRecord.set('published', false) // Rascunho, admin ativa quando quiser
      plannerRecord.set('header_title', 'Matrícula Oficial — Planner 360 PRO')
      plannerRecord.set('show_social_proof', true)
      plannerRecord.set('social_proof_text', '18 alunos garantiram vaga hoje')
      plannerRecord.set('show_security_badge', true)
      plannerRecord.set('security_badge_text', 'Pagamento Seguro e Criptografado')
      plannerRecord.set('show_promo_banner', true)
      plannerRecord.set(
        'promo_banner_text',
        '🚀 Lançamento Exclusivo Planner 360 PRO · Pagamento no PIX, Cartão em até 10x ou Boleto',
      )
      plannerRecord.set('course_slug', 'planner360-pro')
      plannerRecord.set('badge_category', 'Método & Produtividade')
      plannerRecord.set('badge_discount', '-50% OFF')
      plannerRecord.set('product_title', 'Planner 360 PRO — Metodologia, Foco e Gestão de Metas')
      plannerRecord.set(
        'product_description',
        'Acelere sua organização de rotina, concilie estudos e trabalho com eficiência máxima. O Planner 360 PRO entrega templates prontos, trilhas de execução diária e acompanhamento para você atingir suas metas sem sobrecarga.',
      )
      plannerRecord.set(
        'product_image_url',
        'https://img.usecurling.com/p/800/600?q=planner%20notebook%20desk&color=pink',
      )
      plannerRecord.set('benefits', [
        'Templates digitais prontos e imprimíveis de rotina 360',
        'Aulas gravadas com métodos de gestão de tempo e blocos de foco',
        'Checklists de metas semanais e acompanhamento mensal',
        'Comunidade de membros focados em alta performance',
        'Acesso garantido por 1 ano com todas as atualizações',
      ])
      plannerRecord.set('original_price', 197.0)
      plannerRecord.set('promo_price', 97.0)
      plannerRecord.set('max_installments', 10)
      plannerRecord.set('interest_free_installments', 4)
      plannerRecord.set('monthly_interest_rate', 1.99)
      plannerRecord.set(
        'bank_slip_note',
        '1 boleto à vista, vencimento em 3 dias úteis. Acesso após compensação.',
      )
      plannerRecord.set('bump_enabled', true)
      plannerRecord.set('bump_badge', 'Combo Exclusivo')
      plannerRecord.set('bump_title', 'Adicionar Pack de Rastreadores de Hábitos 360')
      plannerRecord.set(
        'bump_description',
        'Adicione o conjunto completo de planilhas automáticas e rastreadores de hábitos diários por apenas R$ 9,90.',
      )
      plannerRecord.set('bump_price', 9.9)
      plannerRecord.set('bump_highlight_tag', 'Planilhas + PDF Prático')
      plannerRecord.set('warranty_enabled', true)
      plannerRecord.set('warranty_days', 7)
      plannerRecord.set('warranty_title', 'Garantia Total de 7 Dias')
      plannerRecord.set(
        'warranty_text',
        'Experimente o Planner 360 PRO por 7 dias. Se não transformar sua rotina, devolvemos 100% do seu dinheiro.',
      )
      plannerRecord.set('countdown_enabled', true)
      plannerRecord.set('countdown_label', 'Oferta de abertura encerra em:')
      plannerRecord.set('countdown_duration_minutes', 20)
      app.save(plannerRecord)
    }

    // 6. Criar cupons seeds iniciais
    try {
      app.findFirstRecordByData('coupons', 'code', 'SERPRO10')
    } catch (_) {
      const cCol = app.findCollectionByNameOrId('coupons')

      // Cupom 1: SERPRO10 (10% de desconto no SERPRÓ)
      const c1 = new Record(cCol)
      c1.set('code', 'SERPRO10')
      c1.set('discount_type', 'percentage')
      c1.set('discount_value', 10)
      c1.set('active', true)
      c1.set('course_slug', 'serpro')
      c1.set('max_uses', 100)
      c1.set('used_count', 0)
      c1.set('description', '10% de desconto exclusivo para o curso SERPRÓ')
      app.save(c1)

      // Cupom 2: PLANNER20 (R$ 20 de desconto geral)
      const c2 = new Record(cCol)
      c2.set('code', 'PLANNER20')
      c2.set('discount_type', 'fixed')
      c2.set('discount_value', 20)
      c2.set('active', true)
      c2.set('course_slug', '') // Qualquer produto
      c2.set('max_uses', 50)
      c2.set('used_count', 0)
      c2.set('description', 'R$ 20,00 de desconto em qualquer inscrição')
      app.save(c2)

      // Cupom 3: BEMVINDO15 (15% geral)
      const c3 = new Record(cCol)
      c3.set('code', 'BEMVINDO15')
      c3.set('discount_type', 'percentage')
      c3.set('discount_value', 15)
      c3.set('active', true)
      c3.set('course_slug', '')
      c3.set('max_uses', 200)
      c3.set('used_count', 0)
      c3.set('description', '15% de boas-vindas para novos alunos')
      app.save(c3)
    }
  },
  (app) => {
    try {
      const coupons = app.findCollectionByNameOrId('coupons')
      app.delete(coupons)
    } catch (_) {}
  },
)
