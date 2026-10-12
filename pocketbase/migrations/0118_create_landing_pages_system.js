// pocketbase/migrations/0118_create_landing_pages_system.js
migrate(
  (app) => {
    // 1. Coleção landing_pages
    if (!app.hasTable('landing_pages')) {
      const landingPagesCol = new Collection({
        name: 'landing_pages',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'nome', type: 'text', required: true },
          { name: 'slug', type: 'text', required: true },
          {
            name: 'tipo',
            type: 'select',
            required: true,
            values: ['personalizada', 'vendas', 'leads', 'webinar'],
            maxSelect: 1,
          },
          {
            name: 'curso_id',
            type: 'text',
          },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['rascunho', 'publicada'],
            maxSelect: 1,
          },
          {
            name: 'config',
            type: 'json',
          },
          {
            name: 'views_count',
            type: 'number',
          },
          {
            name: 'leads_count',
            type: 'number',
          },
          {
            name: 'clicks_count',
            type: 'number',
          },
          {
            name: 'owner',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_landing_pages_slug ON landing_pages (slug)',
          'CREATE INDEX idx_landing_pages_status ON landing_pages (status)',
          'CREATE INDEX idx_landing_pages_curso ON landing_pages (curso_id)',
        ],
      })
      app.save(landingPagesCol)
    }

    // 2. Coleção landing_leads
    if (!app.hasTable('landing_leads')) {
      const landingCol = app.findCollectionByNameOrId('landing_pages')
      const leadsCol = new Collection({
        name: 'landing_leads',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: '', // público para capturar leads na LP
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'landing',
            type: 'relation',
            collectionId: landingCol.id,
            maxSelect: 1,
            required: true,
            cascadeDelete: true,
          },
          { name: 'nome', type: 'text', required: true },
          { name: 'email', type: 'email', required: true },
          { name: 'whatsapp', type: 'text' },
          { name: 'origem', type: 'text' },
          { name: 'utm_source', type: 'text' },
          { name: 'utm_medium', type: 'text' },
          { name: 'utm_campaign', type: 'text' },
          { name: 'metadata', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_landing_leads_landing ON landing_leads (landing)',
          'CREATE INDEX idx_landing_leads_email ON landing_leads (email)',
          'CREATE INDEX idx_landing_leads_created ON landing_leads (created DESC)',
        ],
      })
      app.save(leadsCol)
    }

    // 3. Coleção followup_sequences
    if (!app.hasTable('followup_sequences')) {
      const landingCol = app.findCollectionByNameOrId('landing_pages')
      const seqCol = new Collection({
        name: 'followup_sequences',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'landing',
            type: 'relation',
            collectionId: landingCol.id,
            maxSelect: 1,
            required: true,
            cascadeDelete: true,
          },
          { name: 'segmento', type: 'text', required: true },
          { name: 'ativo', type: 'bool' },
          { name: 'emails', type: 'json' }, // array de { delay_days, etapa, assunto, preview, corpo, cta_text, cta_url, scheduled_for }
          { name: 'stats', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_followup_seq_landing ON followup_sequences (landing)'],
      })
      app.save(seqCol)
    }

    // 4. Semear landing de exemplo "EMPRESTE LUCRES" (slug: "e") das capturas de tela do usuário
    try {
      const landingPagesCol = app.findCollectionByNameOrId('landing_pages')
      const existing = app.findRecordsByFilter('landing_pages', "slug = 'e'", '-created', 1, 0)
      let landingRecord = null

      const empresteLucresConfig = {
        hero: {
          headline: 'EMPRESTE LUCRES — Domine o Mercado de Crédito e Fature Alto',
          subheadline:
            'Aprenda a operar no mercado financeiro com segurança e chancela do MEC. Sem precisar de capital próprio.',
          cta_text: 'QUERO COMEÇAR AGORA',
          badge: 'CERTIFICAÇÃO RECONHECIDA PELO MEC',
          hero_image:
            'https://img.usecurling.com/p/1280/720?q=credit%20finance%20investment%20banking&color=purple',
        },
        leads: {
          form_title: 'Garanta Seu Acesso ao Guia Empreste Lucres',
          form_subtitle:
            'Preencha os dados abaixo e receba o material instantaneamente em seu e-mail e WhatsApp.',
          button_text: 'ACESSAR MEU MATERIAL AGORA',
          fields: ['nome', 'email', 'whatsapp'],
          success_message:
            'Parabéns! Seu material foi liberado com sucesso. Verifique sua caixa de entrada.',
        },
        pagamento: {
          price_display: 'R$ 497,00 ou 12x de R$ 49,90',
          checkout_url: '/matricula/serpro',
          garantia_dias: 7,
        },
        visual: {
          show_hero: true,
          show_benefits: true,
          show_testimonials: true,
          show_form: true,
          show_faq: true,
          benefits: [
            {
              icon: 'CheckCircle2',
              title: 'Chancela e Reconhecimento MEC',
              desc: 'Certificado de autoridade máxima que abre portas em cooperativas, bancos e correspondentes.',
            },
            {
              icon: 'TrendingUp',
              title: 'Sem Necessidade de Capital Próprio',
              desc: 'Você opera e comissiona direto nas operações de crédito autorizadas pelo Banco Central.',
            },
            {
              icon: 'ShieldCheck',
              title: 'Método Validado por +2.500 Alunos',
              desc: 'Passo a passo testado que permitiu alunos faturarem R$ 5k a R$ 15k logo nos primeiros 60 dias.',
            },
          ],
          testimonials: [
            {
              name: 'João Pedro Silveira',
              role: 'Correspondente Bancário Certificado',
              text: 'Faturei R$ 5.200 logo no primeiro mês aplicando o método Empreste Lucres da Mudar Curso. A chancela do MEC fez toda a diferença com meus primeiros clientes.',
              avatar: 'https://img.usecurling.com/ppl/medium?gender=male&seed=42',
            },
          ],
        },
        tema: {
          primaryColor: '#8b5cf6',
          accentColor: '#7c3aed',
          fontFamily: 'Inter',
          darkMode: false,
        },
        html: {
          custom_head: '',
          custom_css: '',
          custom_body: '',
        },
        seo: {
          keywords: [
            'empreste lucres',
            'correspondente bancario',
            'mercado de credito',
            'certificacao mec credito',
            'como lucrar com emprestimos',
          ],
          metaTitle: 'Empreste Lucres | Método Oficial e Certificação MEC em Crédito',
          metaDescription:
            'Tudo o que você precisa para dominar o mercado de crédito e lucrar alto com certificação reconhecida pelo MEC. Garanta sua vaga hoje.',
          ogImage:
            'https://img.usecurling.com/p/1200/630?q=credit%20banking%20finance%20mudarcurso',
        },
        ab_test: {
          enabled: false,
          variants: [],
        },
        embeds: [
          {
            id: 'pesquisa-mudarcurso',
            titulo: 'Pesquisa Oficial MudarCurso',
            codigo:
              '<iframe src="https://www.mudarcurso.com.br/pesquisa/a2b26e99-13ff-40c3-8fc8-7fb1067b6111?embed=true&theme=auto" width="100%" height="500px" frameborder="0" loading="lazy"></iframe>',
            posicao: 'bottom',
          },
        ],
      }

      if (existing.length === 0) {
        landingRecord = new Record(landingPagesCol, {
          nome: 'EMPRESTE LUCRES',
          slug: 'e',
          tipo: 'leads',
          status: 'publicada',
          config: empresteLucresConfig,
          views_count: 142,
          leads_count: 38,
          clicks_count: 57,
        })
        app.save(landingRecord)
      } else {
        landingRecord = existing[0]
      }

      // Criar a régua de follow-up fiel à Captura 1
      const seqCol = app.findCollectionByNameOrId('followup_sequences')
      const existingSeq = app.findRecordsByFilter(
        'followup_sequences',
        `landing = '${landingRecord.id}'`,
        '-created',
        1,
        0,
      )
      if (existingSeq.length === 0) {
        const emailSequence = [
          {
            delay_days: 0,
            etapa: 'D+0 | Boas-vindas',
            assunto: '✅ Acesso liberado: Guia Empreste Lucres',
            preview:
              'Tudo o que você precisa para dominar o mercado de crédito e lucrar alto com certificação.',
            corpo:
              'Olá!\nParabéns por dar o primeiro passo. Você acaba de garantir acesso ao método Empreste Lucres da Mudar Curso.\nAqui você aprende a operar no mercado financeiro com segurança e chancela do MEC. Milhares de alunos já estão faturando alto comissões de crédito sem precisar de capital próprio.',
            cta_text: 'CTA: ACESSAR MEU MATERIAL AGORA',
            cta_url: 'https://www.mudarcurso.com.br/aluno/acesso-guia-empreste-lucres',
            horario_sugerido: '12/10/2026, 12:52:06',
          },
          {
            delay_days: 2,
            etapa: 'D+2 | Prova social',
            assunto: '🚀 Como o João lucrou R$ 5k no primeiro mês 🚀',
            preview:
              'Veja como a certificação MEC da Mudar Curso abre portas reais no mercado de crédito.',
            corpo:
              'Muitos duvidam se é possível lucrar com empréstimos sem ter capital próprio. O João, nosso aluno, aplicou o método Empreste Lucres e faturou R$ 5.200 logo no primeiro mês.\nNossa certificação MEC garante a autoridade que você precisa para fechar negócios. Não é sorte, é método e credibilidade....',
            cta_text: 'CTA: VER DEPOIMENTO COMPLETO DO JOÃO',
            cta_url: 'https://www.mudarcurso.com.br/casos-de-sucesso/joao-5k',
            horario_sugerido: '14/10/2026, 12:52:06',
          },
          {
            delay_days: 4,
            etapa: 'D+4 | Oferta especial',
            assunto: '⚡ Últimas vagas com condição exclusiva da turma MEC ⚡',
            preview: 'Oportunidade limitada para garantir sua mentoria e certificação completa.',
            corpo:
              'Não deixe passar o momento de entrar no mercado de crédito com acompanhamento direto e emissão acelerada de certificado MEC.\nCondição exclusiva liberada por apenas 48 horas para a sua turma.',
            cta_text: 'CTA: GARANTIR MINHA VAGA COM DESCONTO',
            cta_url: 'https://www.mudarcurso.com.br/matricula/serpro',
            horario_sugerido: '16/10/2026, 12:52:06',
          },
        ]

        const seqRecord = new Record(seqCol, {
          landing: landingRecord.id,
          segmento: 'Leads · EMPRESTE LUCRES',
          ativo: true,
          emails: emailSequence,
          stats: {
            enviados: 24,
            abertos: 19,
            clicados: 11,
          },
        })
        app.save(seqRecord)
      }
    } catch (seedErr) {
      console.log(
        'Aviso ao semear EMPRESTE LUCRES:',
        String(seedErr && (seedErr.message || seedErr)),
      )
    }
  },
  (app) => {
    try {
      const seqCol = app.findCollectionByNameOrId('followup_sequences')
      app.delete(seqCol)
    } catch (_) {}
    try {
      const leadsCol = app.findCollectionByNameOrId('landing_leads')
      app.delete(leadsCol)
    } catch (_) {}
    try {
      const landingPagesCol = app.findCollectionByNameOrId('landing_pages')
      app.delete(landingPagesCol)
    } catch (_) {}
  },
)
