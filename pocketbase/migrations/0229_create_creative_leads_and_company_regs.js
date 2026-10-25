migrate(
  (app) => {
    // 1. Coleção creative_leads (Formulário de Materiais Gratuitos: nome + WhatsApp)
    try {
      app.findCollectionByNameOrId('creative_leads')
    } catch {
      const creativeLeads = new Collection({
        name: 'creative_leads',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: '', // público para captura de leads na landing
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'nome', type: 'text', required: true },
          { name: 'whatsapp', type: 'text', required: true },
          { name: 'email', type: 'email' },
          { name: 'material_interesse', type: 'text' },
          { name: 'origem', type: 'text' },
          { name: 'utm_source', type: 'text' },
          { name: 'utm_medium', type: 'text' },
          { name: 'utm_campaign', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(creativeLeads)
    }

    // 2. Coleção company_registrations (Para Empresas, Oportunidades e Parcerias Institucionais)
    try {
      app.findCollectionByNameOrId('company_registrations')
    } catch {
      const companyRegs = new Collection({
        name: 'company_registrations',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: '', // público para cadastro comercial/parcerias
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'tipo', type: 'text', required: true }, // empresa | oportunidade | embaixador | parceria_institucional
          { name: 'nome_contato', type: 'text', required: true },
          { name: 'email', type: 'email', required: true },
          { name: 'telefone', type: 'text', required: true },
          { name: 'empresa_ou_instituicao', type: 'text' },
          { name: 'cargo', type: 'text' },
          { name: 'cidade_uf', type: 'text' },
          { name: 'detalhes', type: 'text' },
          { name: 'status', type: 'text' }, // novo, contatado, em_analise, aprovado
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(companyRegs)
    }
  },
  (app) => {
    try {
      const cl = app.findCollectionByNameOrId('creative_leads')
      app.delete(cl)
    } catch {}
    try {
      const cr = app.findCollectionByNameOrId('company_registrations')
      app.delete(cr)
    } catch {}
  },
)
