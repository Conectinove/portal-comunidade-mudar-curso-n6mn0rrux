/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // 1. Garante que course_mindmaps e magic_casts tenham regras de acesso abertas para authenticated/público leitura
    try {
      const mindmapCol = app.findCollectionByNameOrId('course_mindmaps')
      mindmapCol.listRule = ''
      mindmapCol.viewRule = ''
      mindmapCol.createRule = '@request.auth.id != ""'
      mindmapCol.updateRule = '@request.auth.id != ""'
      app.save(mindmapCol)
    } catch (e) {
      console.log('Aviso ao ajustar regras de course_mindmaps:', e)
    }

    try {
      const castCol = app.findCollectionByNameOrId('magic_casts')
      castCol.listRule = ''
      castCol.viewRule = ''
      castCol.createRule = '@request.auth.id != ""'
      castCol.updateRule = '@request.auth.id != ""'
      app.save(castCol)
    } catch (e) {
      console.log('Aviso ao ajustar regras de magic_casts:', e)
    }

    // 2. Semeia o Mapa Mental oficial para Informática Essencial (slugs domine-informatica e informatica-essencial)
    try {
      const mindCol = app.findCollectionByNameOrId('course_mindmaps')
      const slugsToSeed = ['domine-informatica', 'informatica-essencial']

      for (let s = 0; s < slugsToSeed.length; s++) {
        const targetSlug = slugsToSeed[s]
        const existing = app.findRecordsByFilter(
          'course_mindmaps',
          `course_slug = "${targetSlug}"`,
          '-updated',
          1,
          0,
        )

        let rec = null
        if (existing && existing.length > 0) {
          rec = existing[0]
        } else {
          rec = new Record(mindCol)
          rec.set('course_slug', targetSlug)
        }

        rec.set('course_title', 'Informática Essencial')
        rec.set('title', 'Mapa Mental: Informática Essencial')
        rec.set('central_node', {
          id: 'root',
          title: 'Informática Essencial',
          type: 'central',
          summary:
            'Visão integrada das competências digitais fundamentais, abrangendo hardware, sistemas operacionais, navegação e ferramentas corporativas de escritório.',
        })
        rec.set('nodes', [
          {
            id: 'c-1',
            title: 'Fundamentos do Computador & Hardware',
            type: 'concept',
            parentId: 'root',
            moduleId: 'm1',
            sourceModule: 'M1: Fundamentos do Computador',
            summary:
              'Anatomia da máquina, teclado, mouse, ergonomia e rotinas seguras de inicialização e desligamento.',
            details: [
              {
                id: 'd-1-1',
                title: 'Gabinete, Teclado & Mouse',
                type: 'detail',
                parentId: 'c-1',
                moduleId: 'm1',
                sourceModule: 'M1: Fundamentos do Computador',
                summary:
                  'Identificação dos componentes físicos essenciais, portas USB e boas práticas ergonômicas.',
              },
              {
                id: 'd-1-2',
                title: 'Inicialização & Desligamento Seguro',
                type: 'detail',
                parentId: 'c-1',
                moduleId: 'm1',
                sourceModule: 'M1: Fundamentos do Computador',
                summary:
                  'Fluxos adequados de ligar, suspender e desligar para preservação dos dados e integridade do SO.',
              },
            ],
          },
          {
            id: 'c-2',
            title: 'Windows & Organização de Arquivos',
            type: 'concept',
            parentId: 'root',
            moduleId: 'm2',
            sourceModule: 'M2: Windows & Organização de Arquivos',
            summary:
              'Estrutura hierárquica de diretórios, nomenclatura empresarial, atalhos do teclado e rotinas de backup.',
            details: [
              {
                id: 'd-2-1',
                title: 'Árvore de Pastas & Nomenclatura',
                type: 'detail',
                parentId: 'c-2',
                moduleId: 'm2',
                sourceModule: 'M2: Windows & Organização de Arquivos',
                summary:
                  'Organização por departamentos, versionamento de planilhas e busca instantânea de documentos.',
              },
              {
                id: 'd-2-2',
                title: 'Pen Drive, Lixeira & Backup',
                type: 'detail',
                parentId: 'c-2',
                moduleId: 'm2',
                sourceModule: 'M2: Windows & Organização de Arquivos',
                summary:
                  'Cópia de segurança para mídias externas e recuperação de arquivos na lixeira.',
              },
            ],
          },
          {
            id: 'c-3',
            title: 'Navegador & Internet sem Medo',
            type: 'concept',
            parentId: 'root',
            moduleId: 'm3',
            sourceModule: 'M3: Navegador & Internet sem Medo',
            summary:
              'Busca profissional no Google, favoritos corporativos, download de arquivos e navegação protegida.',
            details: [
              {
                id: 'd-3-1',
                title: 'Pesquisa Assertiva & Filtros',
                type: 'detail',
                parentId: 'c-3',
                moduleId: 'm3',
                sourceModule: 'M3: Navegador & Internet sem Medo',
                summary:
                  'Uso de operadores avançados para encontrar leis, manuais e listas de preços confiáveis.',
              },
              {
                id: 'd-3-2',
                title: 'Downloads & Boas Práticas',
                type: 'detail',
                parentId: 'c-3',
                moduleId: 'm3',
                sourceModule: 'M3: Navegador & Internet sem Medo',
                summary:
                  'Cuidados com anexos desconhecidos e identificação visual de páginas seguras (HTTPS).',
              },
            ],
          },
          {
            id: 'c-4',
            title: 'E-mail Profissional & Comunicação',
            type: 'concept',
            parentId: 'root',
            moduleId: 'm4',
            sourceModule: 'M4: E-mail Profissional & Comunicação',
            summary:
              'Redação executiva polida, anexos corporativos, assinatura formal e tempo de resposta comercial.',
            details: [
              {
                id: 'd-4-1',
                title: 'Estrutura do E-mail Formal',
                type: 'detail',
                parentId: 'c-4',
                moduleId: 'm4',
                sourceModule: 'M4: E-mail Profissional & Comunicação',
                summary:
                  'Assunto conciso, introdução cortês, mensagem clara e fechamento profissional padronizado.',
              },
              {
                id: 'd-4-2',
                title: 'Anexos, Cópia Oculta (CCO)',
                type: 'detail',
                parentId: 'c-4',
                moduleId: 'm4',
                sourceModule: 'M4: E-mail Profissional & Comunicação',
                summary:
                  'Envio ético de comunicados em massa sem expor os contatos da base de clientes.',
              },
            ],
          },
          {
            id: 'c-5',
            title: 'Word & Documentos Comerciais',
            type: 'concept',
            parentId: 'root',
            moduleId: 'm5',
            sourceModule: 'M5: Word & Edição de Textos',
            summary:
              'Formatação de textos, margens ABNT, tabelas de orçamento e exportação direta em formato PDF imutável.',
            details: [
              {
                id: 'd-5-1',
                title: 'Padronização & Estilos Tipográficos',
                type: 'detail',
                parentId: 'c-5',
                moduleId: 'm5',
                sourceModule: 'M5: Word & Edição de Textos',
                summary:
                  'Fontes corporativas legíveis, parágrafos justificados e espaçamento padrão de leitura rápida.',
              },
              {
                id: 'd-5-2',
                title: 'Exportação em PDF Imutável',
                type: 'detail',
                parentId: 'c-5',
                moduleId: 'm5',
                sourceModule: 'M5: Word & Edição de Textos',
                summary:
                  'Fechamento seguro de documentos para clientes sem risco de alteração acidental de layout.',
              },
            ],
          },
          {
            id: 'c-6',
            title: 'Excel & Planilhas de Controle',
            type: 'concept',
            parentId: 'root',
            moduleId: 'm6',
            sourceModule: 'M6: Planilhas Básicas & Cálculos',
            summary:
              'Operações aritméticas automáticas, controle de fluxo financeiro e formatação monetária clara.',
            details: [
              {
                id: 'd-6-1',
                title: 'Fórmulas Básicas Essenciais',
                type: 'detail',
                parentId: 'c-6',
                moduleId: 'm6',
                sourceModule: 'M6: Planilhas Básicas & Cálculos',
                summary:
                  'Aplicações práticas da fórmula =SOMA, médias e conferência ágil de valores de fechamento.',
              },
              {
                id: 'd-6-2',
                title: 'Formatação de Moeda & Tabelas Visuais',
                type: 'detail',
                parentId: 'c-6',
                moduleId: 'm6',
                sourceModule: 'M6: Planilhas Básicas & Cálculos',
                summary:
                  'Apresentação limpa de orçamentos e relatórios semanais com números destacados.',
              },
            ],
          },
        ])

        app.save(rec)
      }
    } catch (mindErr) {
      console.log('Aviso ao semear mapa mental de Informática:', mindErr)
    }

    // 3. Semeia o Script e Áudio inicial do MagicCast para Informática Essencial
    try {
      const castCol = app.findCollectionByNameOrId('magic_casts')
      const slugsToSeed = ['domine-informatica', 'informatica-essencial']

      for (let s = 0; s < slugsToSeed.length; s++) {
        const targetSlug = slugsToSeed[s]
        const existing = app.findRecordsByFilter(
          'magic_casts',
          `course_slug = "${targetSlug}"`,
          '-updated',
          1,
          0,
        )

        let rec = null
        if (existing && existing.length > 0) {
          rec = existing[0]
        } else {
          rec = new Record(castCol)
          rec.set('course_slug', targetSlug)
        }

        rec.set('course_title', 'Informática Essencial')
        rec.set('title', 'MagicCast — Informática Essencial')
        rec.set('hosts', [
          { id: 'ana', name: 'Ana', avatar: 'A', role: 'pt-BR-FranciscaNeural' },
          { id: 'pedro', name: 'Pedro', avatar: 'P', role: 'pt-BR-AntonioNeural' },
        ])
        rec.set('dialogue', [
          {
            id: 'line-1',
            speaker: 'Ana',
            avatar: 'A',
            text: 'E aí, galera da comunidade! Sejam bem-vindos ao MagicCast sobre Informática Essencial! Eu sou a Ana e hoje a conversa vai ferver de ideias boas!',
          },
          {
            id: 'line-2',
            speaker: 'Pedro',
            avatar: 'P',
            text: 'Fala, pessoal! Aqui é o Pedro! Já coloca o fone no ouvido, ajeita a postura porque o conteúdo de hoje vai direto ao ponto, sem enrolação!',
          },
          {
            id: 'line-3',
            speaker: 'Ana',
            avatar: 'A',
            text: 'Adoro essa energia! O mais legal deste módulo é que qualquer pessoa consegue aplicar já no primeiro dia e ver o resultado acontecendo.',
          },
          {
            id: 'line-4',
            speaker: 'Pedro',
            avatar: 'P',
            text: 'Com certeza! Nada de teoria chata: é abrir o computador, seguir os passos e comemorar as primeiras conquistas no feed da comunidade!',
          },
          {
            id: 'line-5',
            speaker: 'Ana',
            avatar: 'A',
            text: 'Bora acelerar juntos! Salve este áudio na sua rotina e pratique o laboratório de hoje com foco total!',
          },
          {
            id: 'line-6',
            speaker: 'Pedro',
            avatar: 'P',
            text: 'Tamo junto nessa jornada! Grande abraço e até o próximo episódio do MagicCast!',
          },
        ])
        rec.set('duration_seconds', 90)
        rec.set('audio_status', 'pronto')

        app.save(rec)
      }
    } catch (castErr) {
      console.log('Aviso ao semear MagicCast de Informática:', castErr)
    }
  },
  (app) => {
    // Revert opcional
  },
)
