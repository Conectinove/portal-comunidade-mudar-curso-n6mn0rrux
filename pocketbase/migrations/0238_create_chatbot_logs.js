/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('chatbot_logs')
      if (existing) return
    } catch (_) {}

    const col = new Collection({
      name: 'chatbot_logs',
      type: 'base',
      listRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      viewRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      createRule: '', // permite hooks e chamadas internas registrarem
      updateRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      deleteRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      fields: [
        {
          name: 'canal',
          type: 'select',
          required: true,
          values: ['web', 'whatsapp'],
        },
        { name: 'session_id', type: 'text' },
        { name: 'user_id', type: 'text' },
        { name: 'sender_phone', type: 'text' }, // para whatsapp (armazenar mascarado ou bruto)
        { name: 'pergunta', type: 'text', required: true },
        { name: 'resposta', type: 'text' },
        {
          name: 'categoria',
          type: 'select',
          values: ['cursos', 'precos', 'planner', 'certificado', 'suporte', 'duvida_geral'],
        },
        { name: 'tempo_resposta_ms', type: 'number' },
        { name: 'tokens_estimados', type: 'number' },
        { name: 'resolvido', type: 'bool' },
        { name: 'encaminhado_humano', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [],
    })
    app.save(col)

    // Seed com algumas conversas realistas para visualização imediata do Admin
    const samples = [
      {
        canal: 'web',
        session_id: 'web_session_01',
        user_id: 'anonimo',
        pergunta: 'Quais são os cursos disponíveis e qual o valor da matrícula?',
        resposta:
          'Olá! Temos cursos como Informática Essencial, Redação Nota 1000 e SERPRÓ, com valor oficial de R$ 497 por curso com certificado.',
        categoria: 'precos',
        tempo_resposta_ms: 1240,
        tokens_estimados: 120,
        resolvido: true,
        encaminhado_humano: false,
      },
      {
        canal: 'whatsapp',
        session_id: 'wa_556992680811_02',
        sender_phone: '(69) 9****-**11',
        pergunta: 'Como funciona o simulado cronometrado e a emissão do certificado?',
        resposta:
          'Você pode realizar os simulados direto na plataforma e ao atingir 70% de aproveitamento o certificado é gerado automaticamente com QR Code de validação.',
        categoria: 'certificado',
        tempo_resposta_ms: 1560,
        tokens_estimados: 160,
        resolvido: true,
        encaminhado_humano: false,
      },
      {
        canal: 'web',
        session_id: 'web_session_03',
        user_id: 'aluno_1',
        pergunta: 'Quero falar com a secretaria para trancar meu curso',
        resposta:
          'Entendido. Estou transferindo sua solicitação para a nossa equipe de suporte humano via WhatsApp.',
        categoria: 'suporte',
        tempo_resposta_ms: 980,
        tokens_estimados: 90,
        resolvido: false,
        encaminhado_humano: true,
      },
      {
        canal: 'whatsapp',
        session_id: 'wa_556992680811_04',
        sender_phone: '(11) 9****-**44',
        pergunta: 'Vocês têm curso de redação para concursos públicos?',
        resposta:
          'Sim! Nosso curso Redação 1000 conta com método em 5 etapas, correção assistida por IA e grade completa para concursos e vestibulares.',
        categoria: 'cursos',
        tempo_resposta_ms: 1410,
        tokens_estimados: 145,
        resolvido: true,
        encaminhado_humano: false,
      },
    ]

    for (let i = 0; i < samples.length; i++) {
      try {
        const s = samples[i]
        const rec = new Record(col)
        rec.set('canal', s.canal)
        rec.set('session_id', s.session_id)
        if (s.user_id) rec.set('user_id', s.user_id)
        if (s.sender_phone) rec.set('sender_phone', s.sender_phone)
        rec.set('pergunta', s.pergunta)
        rec.set('resposta', s.resposta)
        rec.set('categoria', s.categoria)
        rec.set('tempo_resposta_ms', s.tempo_resposta_ms)
        rec.set('tokens_estimados', s.tokens_estimados)
        rec.set('resolvido', s.resolvido)
        rec.set('encaminhado_humano', s.encaminhado_humano)
        app.save(rec)
      } catch (_) {}
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('chatbot_logs')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
