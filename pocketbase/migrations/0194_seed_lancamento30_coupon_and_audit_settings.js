migrate(
  (app) => {
    // 1. Coleção coupon_usages para registro detalhado de uso de cupons no checkout
    let usagesCol
    try {
      usagesCol = app.findCollectionByNameOrId('coupon_usages')
    } catch {
      usagesCol = new Collection({
        name: 'coupon_usages',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'coupon_code', type: 'text', required: true },
          { name: 'coupon_id', type: 'text' },
          { name: 'user_name', type: 'text' },
          { name: 'user_email', type: 'text' },
          { name: 'user_cpf', type: 'text' },
          { name: 'product_slug', type: 'text' },
          { name: 'discount_amount', type: 'number' },
          { name: 'original_amount', type: 'number' },
          { name: 'final_amount', type: 'number' },
          { name: 'access_code', type: 'text' },
          { name: 'enrollment_id', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(usagesCol)
    }

    // 2. Criar ou atualizar cupom LANCAMENTO30 de 30% OFF na coleção coupons
    let couponsCol
    try {
      couponsCol = app.findCollectionByNameOrId('coupons')
    } catch {
      couponsCol = null
    }

    if (couponsCol) {
      try {
        const existing = app.findFirstRecordByFilter('coupons', "code = 'LANCAMENTO30'")
        if (existing) {
          existing.set('active', true)
          existing.set('discount_type', 'percentage')
          existing.set('discount_value', 30)
          existing.set('description', 'Cupom de lançamento da Comunidade MudarCurso')
          if (!existing.getString('expires_at')) {
            existing.set('expires_at', '2026-12-31 23:59:59.000Z')
          }
          app.save(existing)
        } else {
          const rec = new Record(couponsCol, {
            code: 'LANCAMENTO30',
            discount_type: 'percentage',
            discount_value: 30,
            active: true,
            description: 'Cupom de lançamento da Comunidade MudarCurso',
            max_uses: 0,
            used_count: 0,
            expires_at: '2026-12-31 23:59:59.000Z',
            course_slug: '',
          })
          app.save(rec)
        }
      } catch {
        const rec = new Record(couponsCol, {
          code: 'LANCAMENTO30',
          discount_type: 'percentage',
          discount_value: 30,
          active: true,
          description: 'Cupom de lançamento da Comunidade MudarCurso',
          max_uses: 0,
          used_count: 0,
          expires_at: '2026-12-31 23:59:59.000Z',
          course_slug: '',
        })
        app.save(rec)
      }
    }

    // 3. Inicializar app_setting para rastreio do estado da Auditoria de Domínio
    try {
      const appSettings = app.findCollectionByNameOrId('app_settings')
      try {
        const existingSetting = app.findFirstRecordByFilter(
          'app_settings',
          "key = 'domain_audit_applied_fixes'",
        )
        if (!existingSetting) {
          const newSetting = new Record(appSettings, {
            key: 'domain_audit_applied_fixes',
            description: 'Registro de correções de meta tags e auditoria de domínio aplicadas',
            value_bool: false,
            value_text: JSON.stringify({
              applied: false,
              applied_at: null,
              applied_by: null,
              fixes: [],
            }),
          })
          app.save(newSetting)
        }
      } catch {
        const newSetting = new Record(appSettings, {
          key: 'domain_audit_applied_fixes',
          description: 'Registro de correções de meta tags e auditoria de domínio aplicadas',
          value_bool: false,
          value_text: JSON.stringify({
            applied: false,
            applied_at: null,
            applied_by: null,
            fixes: [],
          }),
        })
        app.save(newSetting)
      }
    } catch (e) {
      console.log('Aviso ao inicializar domain_audit_applied_fixes:', e)
    }
  },
  (app) => {
    // Reversão opcional
  },
)
