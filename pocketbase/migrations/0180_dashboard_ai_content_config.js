// pocketbase/migrations/0180_dashboard_ai_content_config.js

migrate(
  (app) => {
    const defaultData = {
      section_title: 'Recomendado pela IA',
      section_subtitle:
        'Sugestões personalizadas geradas com base no seu perfil, ritmo e histórico',
      ai_prompt_hint:
        'Gere recomendações focadas em concursos públicos, tecnologia, redação e produtividade',
      cards: [
        {
          id: 'rec-1',
          title: 'Português & Sintaxe Aplicada',
          category: 'Comunicação & Escrita',
          match: 96,
          description:
            'O aluno demonstrou forte interesse em Redação e Português. Esta trilha aprofunda regência verbal e crase, acelerando o fechamento do edital.',
          link: '/comunidade/sala-de-aula',
        },
        {
          id: 'rec-2',
          title: 'Segurança da Informação e Redes',
          category: 'Tecnologia & Inovação',
          match: 94,
          description:
            'Baseado no seu desempenho nos simulados de informática, este módulo fecha as 3 lacunas mais frequentes em provas de tecnologia.',
          link: '/comunidade/sala-de-aula',
        },
        {
          id: 'rec-3',
          title: 'Gestão do Tempo e Método 360',
          category: 'Alta Performance',
          match: 91,
          description:
            'Otimize sua rotina de estudos com blocos de foco de 45 minutos e revisões espaçadas, reduzindo o cansaço diário.',
          link: '/comunidade/metas',
        },
      ],
      updated_at: new Date().toISOString(),
    }

    try {
      let existing = null
      try {
        existing = app.findFirstRecordByData('app_settings', 'key', 'dashboard_ai_recommendations')
      } catch {
        existing = null
      }

      if (existing) {
        if (!existing.get('value_text')) {
          existing.set('value_text', JSON.stringify(defaultData))
          existing.set('value_bool', true)
          app.save(existing)
        }
      } else {
        const appSettings = app.findCollectionByNameOrId('app_settings')
        const record = new Record(appSettings)
        record.set('key', 'dashboard_ai_recommendations')
        record.set(
          'description',
          'Cards e textos de recomendação por IA da Central do Aluno (/comunidade/dashboard), editáveis por admin_master.',
        )
        record.set('value_bool', true)
        record.set('value_text', JSON.stringify(defaultData))
        app.save(record)
      }
    } catch (err) {
      console.log('0180: Aviso ao inicializar dashboard_ai_recommendations:', err)
    }
  },
  (app) => {
    try {
      const existing = app.findFirstRecordByData(
        'app_settings',
        'key',
        'dashboard_ai_recommendations',
      )
      if (existing) {
        app.delete(existing)
      }
    } catch {
      // noop
    }
  },
)
