/**
 * magicAuthorAiFallback.ts
 * Gerador pedagógico resiliente para o MagicAuthor da Comunidade MudarCurso.
 * Garante que blocos de Texto, Mídias, Interações e Avaliações (Enquete, Quiz, Tarefa, Callout, etc.)
 * gerem dados ricos e válidos, contextualizados ao módulo e ao tema do curso.
 */

export interface GeneratedBlockData {
  text: string
  structured_data?: {
    question?: string
    options?: Array<string | { id: string; text: string }>
    title?: string
    statement?: string
    correct_option?: string
    explanation?: string
    questions?: Array<{
      id: string
      statement: string
      options: Array<{ id: string; text: string }>
      correct_option: string
      explanation: string
    }>
    instructions?: string
    placeholder?: string
    maxScore?: number
    calloutTitle?: string
    text?: string
    variant?: 'info' | 'warning' | 'success'
    items?: string[]
    label?: string
    description?: string
    url?: string
    caption?: string
    keywords?: string
    script?: string
    slides?: Array<{
      title: string
      content: string
      speakerNotes?: string
      bgKeywords?: string
    }>
    subtitle?: string
  }
}

export function generatePedagogicalContentForBlock(params: {
  block_type: string
  current_content?: string
  prompt?: string
  module_title?: string
  course_title?: string
}): GeneratedBlockData {
  const type = (params.block_type || 'paragraph').toLowerCase()
  const rawTitle = (params.module_title || 'Módulo de Aprendizagem').trim()
  const courseTitle = (params.course_title || '').trim()
  // Separar "Curso — Módulo" quando o chamador envia o título composto:
  // o tema do CURSO é o contexto primário para gerar o conteúdo por curso.
  const parts = rawTitle.split('—')
  const title = courseTitle
    ? rawTitle
    : parts.length > 1
      ? `${parts[0].trim()} — ${parts.slice(1).join('—').trim()}`
      : rawTitle
  const current = (params.current_content || '').trim()

  const isWindows = /windows|sistema|computador|desktop|atalho|painel/i.test(title + ' ' + current)
  const isMarketing = /marketing|venda|aida|copy|cliente|tráfego|social|anúncio/i.test(
    title + ' ' + current,
  )
  const isRedacao = /redação|texto|disserta|gramática|argumento|enem/i.test(title + ' ' + current)
  const isConcursos = /concurso|constitucional|administrativo|lei|edital/i.test(
    title + ' ' + current,
  )

  switch (type) {
    case 'poll': {
      if (isWindows) {
        return {
          text: 'Qual recurso do Windows 11 mais aumentou sua produtividade diária?',
          structured_data: {
            question: 'Qual recurso do Windows 11 mais aumentou sua produtividade diária?',
            options: [
              { id: 'opt_1', text: 'Snap Layouts (organização rápida de janelas com Win + Z)' },
              { id: 'opt_2', text: 'Menu Iniciar centralizado com busca instantânea' },
              { id: 'opt_3', text: 'Múltiplas áreas de trabalho virtuais (Win + Tab)' },
              {
                id: 'opt_4',
                text: 'Atalhos de teclado modernos e painel de Configurações Rápidas',
              },
            ],
          },
        }
      }
      if (isMarketing) {
        return {
          text: 'Na sua opinião, qual etapa do funil de vendas é mais desafiadora?',
          structured_data: {
            question: 'Na sua opinião, qual etapa do funil de vendas é mais desafiadora?',
            options: [
              { id: 'opt_1', text: 'Atrair tráfego qualificado (Atenção/Topo)' },
              { id: 'opt_2', text: 'Engajar e reter o interesse (Interesse/Meio)' },
              { id: 'opt_3', text: 'Quebrar objeções e despertar urgência (Desejo)' },
              { id: 'opt_4', text: 'Fechar vendas e converter leads em clientes (Ação)' },
            ],
          },
        }
      }
      return {
        text: `Em relação ao conteúdo de "${title}", qual é sua principal meta de aplicação prática?`,
        structured_data: {
          question: `Em relação ao conteúdo de "${title}", qual é sua principal meta de aplicação prática?`,
          options: [
            { id: 'opt_1', text: 'Dominar os fundamentos e atalhos essenciais' },
            { id: 'opt_2', text: 'Construir meu portfólio profissional com projetos reais' },
            { id: 'opt_3', text: 'Acelerar tarefas do meu trabalho ou negócio' },
            { id: 'opt_4', text: 'Conquistar a certificação e evoluir na carreira' },
          ],
        },
      }
    }

    case 'quiz': {
      if (isWindows) {
        return {
          text: 'Quiz de Fixação: Atalhos e Produtividade no Windows 11',
          structured_data: {
            title: 'Quiz de Fixação: Produtividade no Windows 11',
            questions: [
              {
                id: 'q_win_1',
                statement:
                  'Qual atalho do teclado permite organizar janelas lado a lado utilizando os Snap Layouts no Windows 11?',
                options: [
                  { id: 'a', text: 'Pressionar a tecla Windows + Z sobre uma janela ativa' },
                  { id: 'b', text: 'Pressionar Alt + F4 para reposicionar telas' },
                  { id: 'c', text: 'Pressionar Ctrl + Shift + Esc' },
                  { id: 'd', text: 'Pressionar Windows + D para minimizar tudo' },
                ],
                correct_option: 'a',
                explanation:
                  'O atalho Windows + Z ativa imediatamente o menu de Snap Layouts com esquemas de divisão de tela em 2, 3 ou 4 áreas.',
              },
            ],
          },
        }
      }
      return {
        text: `Quiz de Fixação: ${title}`,
        structured_data: {
          title: `Quiz de Fixação: ${title}`,
          questions: [
            {
              id: 'q_gen_1',
              statement: `Qual é o passo fundamental para validar o aprendizado em "${title}"?`,
              options: [
                {
                  id: 'a',
                  text: 'Aplicar a metodologia prática passo a passo com checklist de verificação',
                },
                { id: 'b', text: 'Apenas ler o material teórico sem realizar exercícios práticos' },
                {
                  id: 'c',
                  text: 'Pular diretamente para o certificado sem revisar os pontos de fixação',
                },
                { id: 'd', text: 'Ignorar as orientações e atalhos recomendados pelo instrutor' },
              ],
              correct_option: 'a',
              explanation:
                'A fixação real acontece quando aliamos teoria objetiva à prática imediata guiada por checklists.',
            },
          ],
        },
      }
    }

    case 'assignment': {
      return {
        text: `Atividade Prática: Desafio em Ação (${title})`,
        structured_data: {
          title: `Atividade Prática: Desafio em Ação (${title})`,
          instructions: `1. Abra as ferramentas apresentadas na aula de "${title}".\n2. Execute a sequência prática demonstrada no passo a passo.\n3. Salve um print ou gere o arquivo final do seu trabalho.\n4. Escreva no campo abaixo um breve relato das etapas realizadas ou anexe o link do seu projeto para receber feedback.`,
          placeholder:
            'Descreva aqui como executou o exercício ou cole o link do seu portfólio/arquivo...',
          maxScore: 100,
        },
      }
    }

    case 'callout': {
      return {
        text: `Dica de Ouro: Aplicação no Mercado de Trabalho`,
        structured_data: {
          title: `Dica Profissional · ${title}`,
          text: `Ao dominar este módulo, você reduz tempo em tarefas manuais e eleva a qualidade visual do seu trabalho. Crie o hábito de documentar cada etapa executada para enriquecer seu portfólio Conectinove 360.`,
          variant: 'info',
        },
      }
    }

    case 'heading': {
      return {
        text: `${title}: Fundamentos e Aplicação Prática`,
        structured_data: {
          title: `${title}: Estratégias e Execução`,
          subtitle: 'Guia definitivo com passo a passo orientado para o mercado profissional',
        },
      }
    }

    case 'list': {
      return {
        text: `Checklist de Execução:\n- Passo 1: Revisão do ambiente de trabalho\n- Passo 2: Aplicação dos atalhos e técnicas centrais\n- Passo 3: Verificação de qualidade e boas práticas\n- Passo 4: Registro no portfólio profissional`,
        structured_data: {
          items: [
            'Configuração inicial e atalhos essenciais',
            'Execução da rotina com foco em agilidade e precisão',
            'Checklist de validação e prevenção de erros comuns',
            'Entrega do resultado final com padrão profissional',
          ],
        },
      }
    }

    case 'quote': {
      return {
        text: 'A excelência não é um ato isolado, mas um hábito diário de aplicar o melhor método em cada detalhe.',
        structured_data: {
          text: 'A excelência não é um ato isolado, mas um hábito diário de aplicar o melhor método em cada detalhe.',
          caption: 'Metodologia de Aprendizagem Ativa MudarCurso',
        },
      }
    }

    case 'cta': {
      return {
        text: 'Acessar Exercício Complementar',
        structured_data: {
          label: 'Acessar Exercício Prático',
          description:
            'Aplique os conhecimentos deste módulo no laboratório prático da plataforma.',
          url: '#',
        },
      }
    }

    case 'magicvideo': {
      return {
        text: `Videoaula Interativa: ${title}`,
        structured_data: {
          title: `Videoaula: ${title}`,
          script: `Olá e seja muito bem-vindo! Neste módulo de ${title}, vamos explorar as técnicas mais valiosas, atalhos de alto impacto e a rotina recomendada para você se destacar. Siga as orientações na tela e pratique cada passo.`,
          slides: [
            {
              title: title,
              content: 'Visão geral, objetivos de aprendizagem e competências a desenvolver.',
              speakerNotes: 'Boas-vindas ao módulo! Vamos direto ao ponto prático.',
            },
            {
              title: 'Execução Técnica',
              content: 'Passo a passo detalhado com métodos recomendados pelo mercado.',
              speakerNotes:
                'Preste atenção especial a estes atalhos para otimizar seu fluxo diário.',
            },
            {
              title: 'Próximos Passos',
              content: 'Conclua a atividade prática e avance para a próxima etapa da jornada.',
              speakerNotes: 'Excelente trabalho! Continue avançando para liberar seu certificado.',
            },
          ],
        },
      }
    }

    default: {
      return {
        text: `Neste tópico de **${title}**, exploramos conceitos fundamentais e ferramentas essenciais para sua evolução.\n\nPratique as ações demonstradas, revise os pontos-chave e realize as interações do módulo para consolidar seu aprendizado. A prática consistente é o diferencial para conquistar resultados de destaque.`,
      }
    }
  }
}
