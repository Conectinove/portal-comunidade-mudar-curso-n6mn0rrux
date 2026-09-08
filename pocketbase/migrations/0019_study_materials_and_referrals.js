migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')

    // 1. Adicionar campo 'referral_code' na coleção 'users' (único por usuário)
    if (!usersCol.fields.getByName('referral_code')) {
      usersCol.fields.add(
        new TextField({
          name: 'referral_code',
          required: false,
        }),
      )
      app.save(usersCol)
    }

    // Adicionar índice em referral_code se não existir
    usersCol.addIndex('idx_users_referral_code', false, 'referral_code', '')
    app.save(usersCol)

    // Preencher códigos para os usuários já existentes caso estejam sem código
    const allUsers = app.findRecordsByFilter('users', "id != ''", 'created', 200, 0)
    for (const u of allUsers) {
      if (!u.getString('referral_code')) {
        const emailPrefix = (u.getString('email') || 'membro')
          .split('@')[0]
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 8)
          .toUpperCase()
        const code = (emailPrefix || 'MUDAR') + '-' + u.id.slice(-4).toUpperCase()
        u.set('referral_code', code)
        app.save(u)
      }
    }

    // 2. Criar coleção 'study_materials' (Materiais de Apoio & Resumos para Download)
    try {
      app.findCollectionByNameOrId('study_materials')
    } catch (_) {
      const studyMaterials = new Collection({
        name: 'study_materials',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'title', type: 'text', required: true },
          { name: 'description', type: 'text', required: false },
          {
            name: 'track',
            type: 'select',
            required: true,
            values: [
              'Português',
              'Matemática',
              'Redação',
              'Informática',
              'Metodologia & Rotina',
              'Geral',
            ],
            maxSelect: 1,
          },
          {
            name: 'type',
            type: 'select',
            required: true,
            values: ['PDF', 'Resumo'],
            maxSelect: 1,
          },
          {
            name: 'file',
            type: 'file',
            required: false,
            maxSelect: 1,
            maxSize: 52428800, // 50MB
            mimeTypes: [
              'application/pdf',
              'application/zip',
              'application/x-zip-compressed',
              'image/png',
              'image/jpeg',
            ],
          },
          { name: 'external_url', type: 'url', required: false },
          { name: 'file_size_bytes', type: 'number', required: false, min: 0 },
          { name: 'file_size_formatted', type: 'text', required: false },
          { name: 'downloads_count', type: 'number', required: false, min: 0 },
          {
            name: 'uploaded_by',
            type: 'relation',
            collectionId: usersCol.id,
            required: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_study_materials_track ON study_materials (track)',
          'CREATE INDEX idx_study_materials_type ON study_materials (type)',
        ],
      })
      app.save(studyMaterials)
    }

    // 3. Criar coleção 'referrals' (Programa de Indicação)
    try {
      app.findCollectionByNameOrId('referrals')
    } catch (_) {
      const referrals = new Collection({
        name: 'referrals',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (referrer = @request.auth.id || referred = @request.auth.id || @request.auth.role = 'admin')",
        viewRule:
          "@request.auth.id != '' && (referrer = @request.auth.id || referred = @request.auth.id || @request.auth.role = 'admin')",
        createRule: null, // Criado via endpoint backend exclusivo com validações de segurança
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'referrer',
            type: 'relation',
            collectionId: usersCol.id,
            required: true,
            maxSelect: 1,
          },
          {
            name: 'referred',
            type: 'relation',
            collectionId: usersCol.id,
            required: true,
            maxSelect: 1,
          },
          { name: 'referral_code', type: 'text', required: true },
          { name: 'xp_referrer', type: 'number', required: false, min: 0 },
          { name: 'xp_referred', type: 'number', required: false, min: 0 },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['concluido', 'cancelado'],
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_referrals_referrer ON referrals (referrer)',
          'CREATE UNIQUE INDEX idx_referrals_referred ON referrals (referred)',
        ],
      })
      app.save(referrals)
    }

    // 4. Semear materiais de estudo demonstrativos ricos em todas as trilhas
    const materialsCol = app.findCollectionByNameOrId('study_materials')
    const ronaldo = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
    const adminId = ronaldo ? ronaldo.id : null

    const initialMaterials = [
      {
        title: 'Guia Definitivo de Crase & Regência Verbal',
        description:
          'Esquema mnemônico com casos proibidos, facultativos e obrigatórios de crase para concursos e vestibulares.',
        track: 'Português',
        type: 'PDF',
        file_size_bytes: 2450000,
        file_size_formatted: '2.4 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 142,
      },
      {
        title: 'Mapa Mental: Figuras de Linguagem e Coesão',
        description:
          'Resumo visual completo das principais figuras de pensamento, sintaxe e tropos mais cobrados em provas.',
        track: 'Português',
        type: 'Resumo',
        file_size_bytes: 1250000,
        file_size_formatted: '1.2 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 98,
      },
      {
        title: 'Formulário Rápido de Matemática e Raciocínio Lógico',
        description:
          'Compêndio de fórmulas: regra de três, porcentagem, análise combinatória, juros simples e compostos.',
        track: 'Matemática',
        type: 'PDF',
        file_size_bytes: 3100000,
        file_size_formatted: '3.1 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 175,
      },
      {
        title: 'Resumo Prático: Análise Combinatória Sem Decoreba',
        description:
          'Passo a passo definitivo para diferenciar quando usar arranjo, combinação ou permutação.',
        track: 'Matemática',
        type: 'Resumo',
        file_size_bytes: 890000,
        file_size_formatted: '890 KB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 112,
      },
      {
        title: 'Manual da Redação Nota 1000: Esqueleto & Conectivos',
        description:
          'Modelos de introdução por repertório, desenvolvimentos por causa-efeito e proposta de intervenção com 5 elementos.',
        track: 'Redação',
        type: 'PDF',
        file_size_bytes: 4200000,
        file_size_formatted: '4.2 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 260,
      },
      {
        title: 'Repertório Coringa: 30 Citações Filosóficas e Sociológicas',
        description:
          'Frases-chave explicadas de Zygmunt Bauman, Hannah Arendt, Gilberto Dimenstein e Thomas Hobbes com aplicações.',
        track: 'Redação',
        type: 'Resumo',
        file_size_bytes: 1540000,
        file_size_formatted: '1.5 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 210,
      },
      {
        title: 'Cartilha de Segurança da Informação & Atalhos de Teclado',
        description:
          'Diferença entre ransomware, phishing, trojans e spyware + tabela completa de atalhos Windows e navegadores.',
        track: 'Informática',
        type: 'PDF',
        file_size_bytes: 1980000,
        file_size_formatted: '1.9 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 88,
      },
      {
        title: 'Resumo Executivo: Redes de Computadores e Protocolos TCP/IP',
        description:
          'Camadas OSI, portas fundamentais (80, 443, 21, 22), DNS, DHCP e conceitos de computação em nuvem.',
        track: 'Informática',
        type: 'Resumo',
        file_size_bytes: 1100000,
        file_size_formatted: '1.1 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 73,
      },
      {
        title: 'Planner 360: Caderno de Ciclos e Ofensiva de Estudos',
        description:
          'Template imprimível em alta resolução com rastreador de horas líquidas, checklist semanal e mapa de revisão.',
        track: 'Metodologia & Rotina',
        type: 'PDF',
        file_size_bytes: 5400000,
        file_size_formatted: '5.4 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 340,
      },
      {
        title: 'Guia do Estudante Antiprocrastinação & Técnica Pomodoro Ativa',
        description:
          'Método de blocos de foco de 45 minutos com intervalos ativos e gestão de estresse pré-exame.',
        track: 'Metodologia & Rotina',
        type: 'Resumo',
        file_size_bytes: 950000,
        file_size_formatted: '950 KB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 184,
      },
      {
        title: 'Checklist Geral de Edital e Cronograma de Revisão Reta Final',
        description:
          'Planilha e roteiro em PDF para simular dias de prova, controle de acertos por simulado e descanso prévio.',
        track: 'Geral',
        type: 'PDF',
        file_size_bytes: 2800000,
        file_size_formatted: '2.8 MB',
        external_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        downloads_count: 156,
      },
    ]

    for (const m of initialMaterials) {
      try {
        app.findFirstRecordByData('study_materials', 'title', m.title)
      } catch (_) {
        const r = new Record(materialsCol)
        r.set('title', m.title)
        r.set('description', m.description)
        r.set('track', m.track)
        r.set('type', m.type)
        r.set('file_size_bytes', m.file_size_bytes)
        r.set('file_size_formatted', m.file_size_formatted)
        r.set('external_url', m.external_url)
        r.set('downloads_count', m.downloads_count)
        if (adminId) r.set('uploaded_by', adminId)
        app.save(r)
      }
    }

    // 5. Semear pelo menos uma indicação concluída de demonstração para Ronaldo
    if (ronaldo) {
      try {
        const referralsCol = app.findCollectionByNameOrId('referrals')
        const friend = app.findFirstRecordByData('users', 'email', 'carlos.seed@mudarcurso.com.br')
        if (friend) {
          try {
            app.findFirstRecordByData('referrals', 'referred', friend.id)
          } catch (_) {
            const refRecord = new Record(referralsCol)
            refRecord.set('referrer', ronaldo.id)
            refRecord.set('referred', friend.id)
            refRecord.set('referral_code', ronaldo.getString('referral_code') || 'RONALDO-0001')
            refRecord.set('xp_referrer', 30)
            refRecord.set('xp_referred', 20)
            refRecord.set('status', 'concluido')
            app.save(refRecord)
          }
        }
      } catch (_) {}
    }
  },
  (app) => {
    try {
      const referrals = app.findCollectionByNameOrId('referrals')
      app.delete(referrals)
    } catch (_) {}

    try {
      const studyMaterials = app.findCollectionByNameOrId('study_materials')
      app.delete(studyMaterials)
    } catch (_) {}

    try {
      const usersCol = app.findCollectionByNameOrId('users')
      if (usersCol.fields.getByName('referral_code')) {
        usersCol.fields.removeByName('referral_code')
        app.save(usersCol)
      }
    } catch (_) {}
  },
)
