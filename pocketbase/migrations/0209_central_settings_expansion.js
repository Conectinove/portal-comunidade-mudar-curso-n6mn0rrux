migrate(
  (app) => {
    const settingsCol = app.findCollectionByNameOrId('app_settings')

    const defaultSettings = [
      {
        key: 'central_socio_page_active',
        value_bool: true,
        value_text: 'true',
        description: 'Página de resultados em tempo real para sócios e investidores ativa',
      },
      {
        key: 'central_socio_token',
        value_bool: false,
        value_text: 'mc_socio_8f93e2b17a',
        description: 'Token de segurança para visualização da página de sócios e investidores',
      },
      {
        key: 'central_boletim_monthly_active',
        value_bool: true,
        value_text: 'true',
        description: 'Disparo automático de boletim escolar consolidado no início de cada mês',
      },
      {
        key: 'central_boletim_100pct_active',
        value_bool: true,
        value_text: 'true',
        description: 'Disparo automático de boletim de conclusão ao atingir 100% de um curso',
      },
      {
        key: 'central_boletim_visual_model',
        value_bool: false,
        value_text: 'colorido',
        description: 'Modelo visual padrão do boletim (colorido, formal ou clean)',
      },
      {
        key: 'central_boletim_header_text',
        value_bool: false,
        value_text: 'Boletim Escolar Oficial · Portal MudarCurso',
        description: 'Cabeçalho oficial exibido nos disparos de boletim',
      },
      {
        key: 'central_boletim_opening_msg',
        value_bool: false,
        value_text:
          'Olá! Segue o relatório consolidado do seu desempenho acadêmico, horas de estudo e progresso no Portal.',
        description: 'Mensagem de abertura personalizada nos boletins',
      },
      {
        key: 'central_boletim_footer_text',
        value_bool: false,
        value_text: 'Portal MudarCurso · Educação que transforma e gera resultados práticos.',
        description: 'Rodapé institucional exibido nos boletins escolares',
      },
      {
        key: 'central_modulos_sala_aula',
        value_bool: true,
        value_text: 'true',
        description: 'Módulo Sala de Aula EAD ativo no portal',
      },
      {
        key: 'central_modulos_comunidade',
        value_bool: true,
        value_text: 'true',
        description: 'Módulo Comunidade e Feed social ativo',
      },
      {
        key: 'central_modulos_typing_lab',
        value_bool: true,
        value_text: 'true',
        description: 'Módulo TypingLab (Digitação Profissional) ativo',
      },
      {
        key: 'central_modulos_simulados',
        value_bool: true,
        value_text: 'true',
        description: 'Módulo de Simulados e Provas ativo',
      },
      {
        key: 'central_modulos_carreiras',
        value_bool: true,
        value_text: 'true',
        description: 'Módulo de Carreiras e Vagas ativo',
      },
      {
        key: 'central_whatsapp_enabled',
        value_bool: true,
        value_text: 'true',
        description: 'Notificações automáticas via WhatsApp (Suri AI)',
      },
      {
        key: 'central_email_enabled',
        value_bool: true,
        value_text: 'true',
        description: 'Notificações automáticas via E-mail transacional',
      },
      {
        key: 'central_pedagogico_presenca_minima',
        value_bool: false,
        value_text: '75',
        description: 'Percentual mínimo de frequência/presença para aprovação',
      },
      {
        key: 'central_pedagogico_nota_aprovacao',
        value_bool: false,
        value_text: '70',
        description: 'Nota mínima nos simulados/provas para certificação',
      },
      {
        key: 'central_carreiras_mural_publico',
        value_bool: true,
        value_text: 'true',
        description: 'Mural de vagas acessível para alunos e visitantes',
      },
      {
        key: 'central_carreiras_quiz_ativo',
        value_bool: true,
        value_text: 'true',
        description: 'Teste Vocacional e Quiz de Carreiras ativo',
      },
    ]

    for (const item of defaultSettings) {
      try {
        const existing = app.findFirstRecordByFilter('app_settings', 'key = {:key}', {
          key: item.key,
        })
        if (!existing) {
          const record = new Record(settingsCol)
          record.set('key', item.key)
          record.set('value_bool', item.value_bool)
          record.set('value_text', item.value_text)
          record.set('description', item.description)
          app.save(record)
        }
      } catch (_) {
        try {
          const record = new Record(settingsCol)
          record.set('key', item.key)
          record.set('value_bool', item.value_bool)
          record.set('value_text', item.value_text)
          record.set('description', item.description)
          app.save(record)
        } catch (err) {
          console.warn('Erro ao criar app_setting ' + item.key + ':', err)
        }
      }
    }
  },
  (app) => {
    // rollback opcional sem apagar chaves existentes
  },
)
