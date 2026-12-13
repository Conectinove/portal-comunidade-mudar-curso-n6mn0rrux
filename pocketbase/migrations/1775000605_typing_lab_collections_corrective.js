/// <reference path="../pb_data/types.d.ts" />
// 1775000605 — Correção DEFINITIVA das coleções do Lab de Digitação.
// Diagnóstico: 0600–0604 foram marcadas como aplicadas pelo runner em rodadas
// anteriores (apply antes do commit, rodadas que falharam com budget), mas o
// live nunca recebeu a criação — migrações já registradas são puladas para
// sempre, então só uma migração NOVA resolve. Mecanismo idêntico ao das antigas
// que persistiram (0206/0139): new Collection + app.save, plain objects,
// collectionId '_pb_users_auth_', campos autodate. Schema derivado dos serviços
// cliente reais (typingDailyGoalsService, typingTrainingPlanService,
// customTypingTexts, typingTextsService) — nenhum campo inventado. Idempotente.
migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const classesCol = app.findCollectionByNameOrId('course_classes')

    const exists = (name) => {
      try {
        app.findCollectionByNameOrId(name)
        return true
      } catch (e) {
        return false
      }
    }

    // 1) META DIÁRIA — UMA linha por usuário: type ('sessions'|'minutes') + target.
    if (!exists('typing_daily_goals')) {
      app.save(
        new Collection({
          name: 'typing_daily_goals',
          type: 'base',
          listRule: "@request.auth.id != '' && user = @request.auth.id",
          viewRule: "@request.auth.id != '' && user = @request.auth.id",
          createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
          updateRule: "@request.auth.id != '' && user = @request.auth.id",
          deleteRule: "@request.auth.id != '' && user = @request.auth.id",
          fields: [
            {
              name: 'user',
              type: 'relation',
              required: true,
              collectionId: '_pb_users_auth_',
              cascadeDelete: true,
              maxSelect: 1,
            },
            {
              name: 'type',
              type: 'select',
              required: true,
              maxSelect: 1,
              values: ['sessions', 'minutes'],
            },
            { name: 'target', type: 'number', required: true, onlyInt: true, min: 1, max: 500 },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_typing_daily_goals_user ON typing_daily_goals (user)'],
        }),
      )
      console.log('[mig 0605] typing_daily_goals criada')
    }

    // 2) PLANO DE TREINO — um ativo por vez (o serviço desativa o anterior).
    if (!exists('typing_training_plans')) {
      app.save(
        new Collection({
          name: 'typing_training_plans',
          type: 'base',
          listRule: "@request.auth.id != '' && user = @request.auth.id",
          viewRule: "@request.auth.id != '' && user = @request.auth.id",
          createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
          updateRule: "@request.auth.id != '' && user = @request.auth.id",
          deleteRule: "@request.auth.id != '' && user = @request.auth.id",
          fields: [
            {
              name: 'user',
              type: 'relation',
              required: true,
              collectionId: '_pb_users_auth_',
              cascadeDelete: true,
              maxSelect: 1,
            },
            { name: 'name', type: 'text', required: true, max: 80 },
            { name: 'target_wpm', type: 'number', onlyInt: true, min: 0, max: 500 },
            { name: 'target_accuracy', type: 'number', onlyInt: true, min: 0, max: 100 },
            {
              name: 'duration_days',
              type: 'number',
              required: true,
              onlyInt: true,
              min: 1,
              max: 365,
            },
            { name: 'started_at', type: 'date' },
            { name: 'active', type: 'bool' },
            { name: 'completed', type: 'bool' },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: [
            'CREATE INDEX idx_typing_training_plans_user_active ON typing_training_plans (user, active)',
          ],
        }),
      )
      console.log('[mig 0605] typing_training_plans criada')
    }

    // 3) TEXTOS PERSONALIZADOS do aluno (save/import Drive), compartilháveis
    //    com a turma. Leitura: dono OU matriculado na turma compartilhada
    //    (padrão comprovado da 1775000503 via @collection.enrollments).
    if (!exists('custom_typing_texts')) {
      app.save(
        new Collection({
          name: 'custom_typing_texts',
          type: 'base',
          listRule:
            "@request.auth.id != '' && (user = @request.auth.id || (shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class))",
          viewRule:
            "@request.auth.id != '' && (user = @request.auth.id || (shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class))",
          createRule:
            "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''",
          updateRule: "@request.auth.id != '' && user = @request.auth.id",
          deleteRule: "@request.auth.id != '' && user = @request.auth.id",
          fields: [
            {
              name: 'user',
              type: 'relation',
              required: true,
              collectionId: '_pb_users_auth_',
              cascadeDelete: true,
              maxSelect: 1,
            },
            { name: 'title', type: 'text', required: true, max: 80 },
            { name: 'content', type: 'text', required: true, max: 10000 },
            { name: 'category', type: 'text', max: 40 },
            {
              name: 'shared_with_class',
              type: 'relation',
              collectionId: classesCol.id,
              cascadeDelete: false,
              maxSelect: 1,
              required: false,
            },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: ['CREATE INDEX idx_custom_typing_texts_user ON custom_typing_texts (user)'],
        }),
      )
      console.log('[mig 0605] custom_typing_texts criada')
    }

    // 4) TYPING_TEXTS — biblioteca de material do lab: leitura para
    //    autenticados, escrita para admin_master/professor (o serviço cliente
    //    lista com sort 'order,created'). Com seed APENAS se nascer vazia.
    let seeded = false
    if (!exists('typing_texts')) {
      app.save(
        new Collection({
          name: 'typing_texts',
          type: 'base',
          listRule: "@request.auth.id != ''",
          viewRule: "@request.auth.id != ''",
          createRule: '@request.auth.role = "admin_master" || @request.auth.role = "professor"',
          updateRule: '@request.auth.role = "admin_master" || @request.auth.role = "professor"',
          deleteRule: '@request.auth.role = "admin_master" || @request.auth.role = "professor"',
          fields: [
            { name: 'title', type: 'text', required: true, max: 200 },
            { name: 'content', type: 'text', required: true, max: 20000 },
            {
              name: 'difficulty',
              type: 'select',
              maxSelect: 1,
              values: ['iniciante', 'intermediario', 'avancado'],
            },
            { name: 'language', type: 'text', max: 20 },
            { name: 'topic', type: 'text', max: 120 },
            { name: 'active', type: 'bool' },
            { name: 'order', type: 'number' },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
        }),
      )
      seeded = true
      console.log('[mig 0605] typing_texts criada')
    }

    // Seed inicial dos textos (só quando a coleção acabou de nascer vazia —
    // nunca sobrescreve dados reais). Mesmos textos da 1772622604/fallbacks.
    if (seeded) {
      try {
        const col = app.findCollectionByNameOrId('typing_texts')
        const seeds = [
          {
            title: 'Manifesto MudarCurso',
            difficulty: 'iniciante',
            language: 'pt-BR',
            topic: 'Textos Inspirados',
            order: 1,
            content:
              'Transformar paixao em negocio vivo. Menos promessa, mais pratica. Valor que aparece no mundo e volta como renda. Cada linha digitada aqui e um passo a mais na direcao do seu proprio caminho. Digite com calma, mantenha a postura ereta e deixe o ritmo crescer naturalmente.',
          },
          {
            title: 'Linha Guia ASDF JKLÇ',
            difficulty: 'iniciante',
            language: 'pt-BR',
            topic: 'Fundamentos ABNT2',
            order: 2,
            content:
              'asdf jklç asdf jklç sad flk dad jak fla sad jak flk asd asd jkl jkl casa sola sala falta dados dados flores flores salta pasta massa lata colar daso falha',
          },
          {
            title: 'Dicas de Ergonomia e Postura',
            difficulty: 'intermediario',
            language: 'pt-BR',
            topic: 'Boas Práticas',
            order: 3,
            content:
              'Mantenha os pulsos levemente apoiados e os cotovelos em angulo de noventa graus. Os dedos devem descansar na linha guia e retornar a ela apos cada toque. Olhe para a tela, nao para o teclado. Pausas curtas a cada vinte minutos preservam a concentracao e evitam fadiga muscular.',
          },
          {
            title: 'Contrato de Prestacao de Servicos (Trecho)',
            difficulty: 'avancado',
            language: 'pt-BR',
            topic: 'Normas & Contratos',
            order: 4,
            content:
              'CLASULA 1 - DO OBJETO. O presente contrato tem por objeto a prestacao de servicos educacionais na modalidade de ensino a distancia, contemplando acesso a plataforma, materiais didaticos e acompanhamento pedagogico. CLAUSULA 2 - DA VIGENCIA. O contrato permanece vigente por doze meses, contados da data de assinatura eletronica, prorrogaveis mediante acordo entre as partes.',
          },
          {
            title: 'Números e Símbolos ABNT2',
            difficulty: 'intermediario',
            language: 'pt-BR',
            topic: 'Fundamentos ABNT2',
            order: 5,
            content:
              '1234 5678 9012 3456 7890 10% 20% 30% 40% 50% (1) (2) (3) [a] [b] {c} R$ 1.250,00 R$ 89,90 data: 12/03/2026 e-mail: contato@mudarcurso.com.br',
          },
        ]
        for (const seed of seeds) {
          const rec = new Record(col)
          rec.set('title', seed.title)
          rec.set('content', seed.content)
          rec.set('difficulty', seed.difficulty)
          rec.set('language', seed.language)
          rec.set('topic', seed.topic)
          rec.set('active', true)
          rec.set('order', seed.order)
          app.save(rec)
        }
        console.log('[mig 0605] typing_texts semeada com', seeds.length, 'textos')
      } catch (err) {
        console.warn('[mig 0605] falha no seed de typing_texts:', err)
      }
    }
  },
  (app) => {
    for (const name of [
      'typing_texts',
      'custom_typing_texts',
      'typing_training_plans',
      'typing_daily_goals',
    ]) {
      try {
        app.delete(app.findCollectionByNameOrId(name))
      } catch (e) {
        // não existia — ok no down
      }
    }
  },
)
