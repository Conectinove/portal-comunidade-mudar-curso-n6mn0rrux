import React from 'react'
import {
  Sparkles,
  CheckCircle2,
  X,
  FileSpreadsheet,
  Code2,
  Briefcase,
  Layers,
  ArrowRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { LessonLabConfig } from '@/types/community'
import { toast } from 'sonner'

export interface LabTemplatesModalProps {
  open: boolean
  onClose: () => void
  lessonTitle: string
  currentConfig: LessonLabConfig
  onApplyTemplate: (newConfig: LessonLabConfig, templateName: string) => void
}

interface TemplatePreset {
  id: string
  name: string
  badge: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  color: string
  build: (lessonTitle: string) => LessonLabConfig
}

export const LAB_TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 'pratica_completa',
    name: 'Aula Prática Completa',
    badge: '100 Pts · Setup/Aplicação/Validação',
    description:
      'Estrutura com 3 tarefas guiadas, foco em checklist prático, entrega de planilha/relatório e métricas comerciais.',
    icon: FileSpreadsheet,
    color: 'from-emerald-500 to-teal-600',
    build: (title: string): LessonLabConfig => ({
      enabled: true,
      title: `Laboratório Prático: ${title}`,
      description: `Atividade prática orientada para aplicação direta das rotinas operacionais e técnicas de ${title}.`,
      instructions: `### Instruções Gerais\n1. Baixe o arquivo modelo e abra na ferramenta indicada.\n2. Execute as 3 tarefas em ordem sequencial.\n3. Valide os cálculos e os resultados com o checklist antes da entrega.\n\n### Checklist de Qualidade\n- [ ] Parâmetros e dados iniciais configurados\n- [ ] Rotina técnica executada sem erros\n- [ ] Relatório consolidado e conferido`,
      estimated_minutes: 25,
      tasks: [
        {
          id: 'task-1-setup',
          title: '1. Setup e Parametrização Inicial',
          instruction:
            'Abra a ferramenta e prepare as referências, colunas e parâmetros iniciais da rotina.',
          expected_result: 'Ambiente preparado e padronizado sem inconsistências.',
          points: 30,
        },
        {
          id: 'task-2-aplicacao',
          title: '2. Aplicação Técnica Central',
          instruction:
            'Execute os comandos e operações centrais demonstrados na aula, registrando as etapas.',
          expected_result: 'Rotina executada e processamentos finalizados com 100% de sucesso.',
          points: 40,
        },
        {
          id: 'task-3-validacao',
          title: '3. Validação Executiva e Entrega',
          instruction:
            'Confira pelo checklist de qualidade, formate o artefato final e gere o arquivo de validação.',
          expected_result: 'Arquivo final validado pronto para envio e nota máxima.',
          points: 30,
        },
      ],
      starter_code_or_data: `// Dados Base do Laboratório (${title})\n[ID, Descrição, Categoria, Quantidade, Valor Unitário, Status]\n101, Item A, Periféricos, 14, R$ 120.00, Ativo\n102, Item B, Sistemas, 08, R$ 340.00, Ativo\n103, Item C, Suporte, 25, R$ 75.00, Pendente`,
      solution_notes: `Gabarito e Critérios de Avaliação (100 pts):\n1. Setup (30 pts): Verificar organização e ausência de dados corrompidos.\n2. Técnica Central (40 pts): Verificar aplicação correta das rotinas sem desvios.\n3. Validação (30 pts): Checagem de totais e formatação padrão do Método Conectinove.`,
      technical_skills: {
        meta: `Dominar a execução prática das rotinas técnicas de ${title}.`,
        descricao: `Capacitação para aplicar procedimentos com rigor técnico, organização e velocidade.`,
        tarefas: [
          'Configurar parâmetros e dados essenciais',
          'Executar a rotina principal com consistência',
          'Auditar resultados com checklist de qualidade',
        ],
      },
      commercial_application: {
        meta: `Gerar valor percebido imediato e melhoria de processos em ${title}.`,
        descricao: `Aplicação direta para reduzir retrabalho e aumentar a produtividade operacional.`,
        tarefas: [
          'Mapear gargalos e propor melhoria contínua',
          'Apresentar proposta de valor para liderança/cliente',
          'Acompanhar indicadores de resultado prático',
        ],
      },
      portfolio_asset: {
        entrega_principal: `Relatório Executivo e Artefato Prático Final de ${title}`,
        tarefas: [
          'Consolidar os dados levantados em formato executivo',
          'Formatar com identidade visual profissional',
          'Exportar PDF com comprovantes de execução',
        ],
        entregas_adicionais: [
          'Planilha com fórmulas auditadas',
          'Checklist de boas práticas operacionais',
        ],
      },
      scripts_templates: {
        script_whatsapp: `Olá! Finalizei a entrega prática de ${title}. Segue o resumo executivo para validação!`,
        modelo_proposta: `PROPOSTA EXECUTIVA: Otimização de Processos baseada em ${title}.\n- Objetivo: Redução de 20% no tempo operacional\n- Entregas: Checklist + Automação de rotinas.`,
        roteiro_reels: `[GANCHO]: Você ainda perde tempo com isso em ${title}?\n[CONTEÚDO]: 3 passos simples para automatizar e ganhar horas na sua semana.\n[CTA]: Comente 'AULA' para o material completo!`,
        texto_card: `Domine ${title} na prática: passo a passo definitivo para acelerar seus resultados. Salve para consultar!`,
        mensagem_padrao: `Prezado(a), segue a documentação referente ao laboratório de ${title}.`,
        bio_sugerida: `Especialista em ${title} | Produtividade e Processos Práticos 🚀`,
      },
      weekly_pace: '2 horas de prática semanal divididas em 3 blocos de foco de 40 minutos.',
      bonus_content: [
        {
          id: 'bonus-1',
          titulo: `Planilha de Diagnóstico — ${title}`,
          descricao: 'Matriz com fórmulas automatizadas para cálculo de métricas.',
          tipo: 'Planilha Excel / Sheets',
          link_ou_anexo: '',
        },
      ],
      advanced_content: [
        {
          id: 'adv-1',
          titulo: `Guia de Automação e Escala para ${title}`,
          conteudo: 'Estratégias avançadas para integração com ferramentas modernas.',
          tipo: 'Artigo Técnico / Estudo de Caso',
          url: '',
        },
      ],
    }),
  },
  {
    id: 'scripts_venda',
    name: 'Aula com Scripts Comerciais e Venda',
    badge: 'Comercial · WhatsApp / Proposta / Redes',
    description:
      'Foco na monetização do conhecimento: geração de propostas comerciais, abordagem no WhatsApp, roteiros de Reels e copywriting.',
    icon: Briefcase,
    color: 'from-violet-500 to-indigo-600',
    build: (title: string): LessonLabConfig => ({
      enabled: true,
      title: `Laboratório Comercial & Scripts: ${title}`,
      description: `Laboratório com foco na aplicação comercial e geração de oportunidades de negócio a partir de ${title}.`,
      instructions: `### Instruções do Laboratório Comercial\n1. Adapte os modelos de mensagem e proposta para o seu nicho de atuação.\n2. Realize a simulação de abordagem com 3 potenciais clientes ou colegas.\n3. Registre os feedbacks e prepare a versão final dos scripts.\n\n### Checklist Comercial\n- [ ] Script de WhatsApp personalizado com gatilho claro\n- [ ] Modelo de proposta executiva com precificação definida\n- [ ] Roteiro de vídeo curto pronto para gravação`,
      estimated_minutes: 30,
      tasks: [
        {
          id: 'task-1-abordagem',
          title: '1. Personalização dos Scripts de Abordagem',
          instruction:
            'Ajuste os textos de contato no WhatsApp e mensagem padrão para o perfil do seu público-alvo.',
          expected_result:
            'Scripts personalizados com gatilhos de autoridade e chamada para ação (CTA).',
          points: 30,
        },
        {
          id: 'task-2-proposta',
          title: '2. Estruturação da Proposta Comercial',
          instruction:
            'Preencha o modelo de proposta executiva detalhando entregáveis, prazos e investimento sugerido.',
          expected_result: 'Documento de proposta pronto para envio em PDF.',
          points: 40,
        },
        {
          id: 'task-3-conteudo',
          title: '3. Criação do Conteúdo de Atração (Reels / Post)',
          instruction:
            'Grave ou rascunhe o roteiro de Reels e o texto do card para divulgação nas redes.',
          expected_result: 'Post pronto para publicação nas redes sociais.',
          points: 30,
        },
      ],
      starter_code_or_data: `// Briefing do Cliente para Prática Comercial:\n- Segmento: Prestação de Serviços Locais\n- Dor Principal: Dificuldade em apresentar valor e cobrar preços justos\n- Meta Comercial: Fechar 2 novos clientes nos próximos 15 dias`,
      solution_notes: `Critérios de Avaliação Comercial:\n1. Clareza e personalização dos scripts (30 pts)\n2. Estrutura profissional da proposta com prazos e entregáveis (40 pts)\n3. Roteiro dinâmico com gancho forte nos primeiros 3 segundos (30 pts)`,
      technical_skills: {
        meta: `Dominar técnicas de comunicação executiva e estruturação de ofertas em ${title}.`,
        descricao: `Desenvolvimento de competência em copywriting persuasivo e negociação.`,
        tarefas: [
          'Escrever abordagens com foco no problema do cliente',
          'Definir escopo claro de projeto com entregáveis mensuráveis',
          'Conduzir o fluxo de fechamento comercial',
        ],
      },
      commercial_application: {
        meta: `Monetizar as competências de ${title} através de serviços consultivos.`,
        descricao: `Geração de renda imediata através da venda de soluções baseadas no conteúdo da aula.`,
        tarefas: [
          'Mapear lista de 10 clientes potenciais',
          'Disparar abordagem consultiva via WhatsApp',
          'Apresentar proposta personalizada para os interessados',
        ],
      },
      portfolio_asset: {
        entrega_principal: `Kit Comercial Completo de ${title}`,
        tarefas: [
          'Montar PDF da proposta de serviços',
          'Registrar métricas de conversão das abordagens',
        ],
        entregas_adicionais: [
          'Matriz de respostas para contorno de objeções',
          'Contrato padrão simplificado de prestação de serviços',
        ],
      },
      scripts_templates: {
        script_whatsapp: `Olá [Nome], tudo bem? Vi sua atuação no mercado e notei uma oportunidade clara em ${title} que pode aumentar seus resultados este mês. Podemos trocar 5 minutos de ideia?`,
        modelo_proposta: `PROPOSTA COMERCIAL: Implementação de Soluções em ${title}\n- Escopo: Diagnóstico, estruturação do fluxo e treinamento da equipe\n- Prazo: 3 semanas\n- Investimento: R$ 1.500,00 ou 3x de R$ 550,00`,
        roteiro_reels: `[GANCHO]: Se você ainda não usa isso em ${title}, está deixando dinheiro na mesa!\n[PROBLEMA]: A maioria tenta fazer manualmente e gasta horas.\n[SOLUÇÃO]: O método correto em 3 passos rápidos.\n[CTA]: Comente 'PROPOSTA' para receber meu modelo exclusivo!`,
        texto_card: `Como fechar seus primeiros clientes com ${title}: o guia definitivo de 4 passos. Arraste para o lado 👉`,
        mensagem_padrao: `Prezado(a) parceiro(a), segue a documentação comercial com o cronograma detalhado de execução.`,
        bio_sugerida: `Consultor em ${title} | Ajudando empresas a faturar mais com processos validados 💼`,
      },
      weekly_pace: '3 horas semanais dedicadas a prospecção e produção de conteúdo.',
      bonus_content: [
        {
          id: 'bonus-scripts',
          titulo: 'Checklist de Contorno de Objeções em Vendas',
          descricao: 'As 10 objeções mais comuns de clientes e como responder cada uma.',
          tipo: 'Apostila PDF',
        },
      ],
    }),
  },
  {
    id: 'workshop_portfolio',
    name: 'Workshop de Portfólio',
    badge: 'Ativo Real · Vitrine Profissional',
    description:
      'Gera um artefato de alto impacto para o portfólio do aluno: relatório executivo, apresentação com identidade visual e documentação de projeto.',
    icon: Layers,
    color: 'from-pink-500 to-rose-600',
    build: (title: string): LessonLabConfig => ({
      enabled: true,
      title: `Workshop de Portfólio: ${title}`,
      description: `Desenvolvimento de um artefato profissional de alto impacto visual e técnico para composição do portfólio do aluno em ${title}.`,
      instructions: `### Instruções do Workshop de Portfólio\n1. Escolha um caso de estudo real ou hipotético para contextualizar o artefato.\n2. Siga as 3 etapas de produção: Estrutura, Design Executivo e Publicação.\n3. Adicione o artefato ao seu perfil ou repositório profissional.\n\n### Checklist de Portfólio\n- [ ] Problema de negócio claramente definido\n- [ ] Solução técnica documentada com comprovantes visuais\n- [ ] Conclusão com métricas de impacto e aprendizados`,
      estimated_minutes: 35,
      tasks: [
        {
          id: 'task-1-caso',
          title: '1. Definição do Estudo de Caso e Dados',
          instruction:
            'Descreva o problema do cliente ou da empresa que será resolvido pela atividade.',
          expected_result: 'Briefing detalhado com escopo e indicadores de sucesso.',
          points: 30,
        },
        {
          id: 'task-2-artefato',
          title: '2. Construção do Artefato Principal',
          instruction:
            'Desenvolva a planilha, código ou documento aplicando as melhores práticas visuais e técnicas.',
          expected_result: 'Artefato consolidado com layout executivo e padrão profissional.',
          points: 40,
        },
        {
          id: 'task-3-apresentacao',
          title: '3. Publicação e Documentação para Portfólio',
          instruction:
            'Exporte o PDF executivo e monte o texto descritivo para LinkedIn ou vitrine profissional.',
          expected_result: 'Post e artefato prontos para exibição no portfólio.',
          points: 30,
        },
      ],
      starter_code_or_data: `// Template de Estrutura de Portfólio:\n# Título do Projeto: Implementação de ${title}\n- Autor: [Seu Nome]\n- Desafio: Automatizar processos e elevar a taxa de conformidade para 98%\n- Metodologia: Método Conectinove 360`,
      solution_notes: `Critérios de Avaliação do Portfólio:\n1. Relevância do estudo de caso e clareza do escopo (30 pts)\n2. Qualidade visual e precisão técnica do artefato principal (40 pts)\n3. Capacidade de sintetizar o impacto gerado para o cliente (30 pts)`,
      technical_skills: {
        meta: `Construir projetos completos e documentados que comprovem domínio técnico em ${title}.`,
        descricao: `Desenvolvimento de repertório prático com entregáveis reais de mercado.`,
        tarefas: [
          'Documentar decisões técnicas tomadas ao longo do projeto',
          'Formatar apresentações com estética profissional',
          'Sintetizar aprendizados em estudos de caso auditáveis',
        ],
      },
      commercial_application: {
        meta: `Utilizar o portfólio como ferramenta primária de atração de oportunidades em ${title}.`,
        descricao: `Comprovação prática de autoridade e capacidade de execução para empregadores e clientes.`,
        tarefas: [
          'Publicar o projeto no LinkedIn com marcação de palavras-chave',
          'Enviar o artefato como demonstração de competência em candidaturas',
          'Apresentar como caso de sucesso em reuniões comerciais',
        ],
      },
      portfolio_asset: {
        entrega_principal: `Estudo de Caso Publicável de ${title}`,
        tarefas: [
          'Exportar apresentação executiva em PDF de alta qualidade',
          'Criar resumo visual em carrossel ou imagem única',
        ],
        entregas_adicionais: [
          'Repositório ou pasta pública com todos os arquivos abertos',
          'Depoimento ou autoavaliação com lições aprendidas',
        ],
      },
      scripts_templates: {
        script_whatsapp: `Olá! Acabei de publicar um novo estudo de caso sobre ${title}. Gostaria muito da sua opinião técnica!`,
        modelo_proposta: `PORTFÓLIO & SERVIÇOS: Casos de Sucesso em ${title}.\nConheça as entregas realizadas e como podemos aplicar o mesmo padrão à sua organização.`,
        roteiro_reels: `[GANCHO]: Como resolvi esse problema de ${title} do zero!\n[PROCESSO]: Os bastidores da construção do projeto.\n[RESULTADO]: O artefato final funcionando.\n[CTA]: Link do projeto completo na bio!`,
        texto_card: `Estudo de Caso: do briefing à entrega final em ${title}. Veja os bastidores deste projeto.`,
        mensagem_padrao: `Prezados, segue o link para visualização do artefato de portfólio finalizado.`,
        bio_sugerida: `Portfólio Ativo em ${title} | Criando soluções reais para negócios 🎨🚀`,
      },
      weekly_pace: '2h30 semanais divididas entre produção e refinamento do artefato.',
      bonus_content: [
        {
          id: 'bonus-portfolio',
          titulo: 'Guia de Apresentação de Projetos em Entrevistas',
          descricao: 'Como contar a história do seu projeto e encantar recrutadores e clientes.',
          tipo: 'Apostila PDF',
        },
      ],
    }),
  },
]

export const LabTemplatesModal: React.FC<LabTemplatesModalProps> = ({
  open,
  onClose,
  lessonTitle,
  currentConfig,
  onApplyTemplate,
}) => {
  if (!open) return null

  const handleApply = (preset: TemplatePreset) => {
    // Checar se já tem conteúdo
    const hasExistingContent =
      Boolean(currentConfig?.title) ||
      (currentConfig?.tasks && currentConfig.tasks.length > 0) ||
      Boolean(currentConfig?.technical_skills?.meta)

    if (hasExistingContent) {
      const confirm = window.confirm(
        `A aula já possui configurações de laboratório. Deseja aplicar o template "${preset.name}" e mesclar/substituir o conteúdo atual?`,
      )
      if (!confirm) return
    }

    const built = preset.build(lessonTitle || 'Aula')
    onApplyTemplate(built, preset.name)
    toast.success(`Template "${preset.name}" aplicado com sucesso!`)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-violet-200 max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden text-neutral-800">
        {/* Cabeçalho */}
        <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-neutral-900">
                  Templates Estruturados de Laboratório
                </h3>
                <Badge className="bg-purple-100 text-purple-700 border-purple-200 text-[10px] font-bold">
                  Método Conectinove
                </Badge>
              </div>
              <p className="text-[11px] text-neutral-500">
                Escolha um modelo pedagógico validado para preencher metas, tarefas, ativos de
                portfólio e scripts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo com Cards dos Templates */}
        <div className="p-5 overflow-y-auto flex-1 space-y-3.5">
          {LAB_TEMPLATE_PRESETS.map((preset) => {
            const Icon = preset.icon
            return (
              <div
                key={preset.id}
                className="p-4 rounded-xl border border-neutral-200 bg-white hover:border-violet-400 hover:shadow-md transition space-y-2.5 group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${preset.color} text-white flex items-center justify-center shrink-0 shadow-sm`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-neutral-900 group-hover:text-violet-700 transition">
                        {preset.name}
                      </h4>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-bold border-violet-200 text-violet-700 bg-violet-50/50 mt-0.5"
                      >
                        {preset.badge}
                      </Badge>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleApply(preset)}
                    className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-8 px-3.5 rounded-lg shrink-0 shadow-sm"
                  >
                    <span>Aplicar</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>

                <p className="text-xs text-neutral-600 leading-relaxed">{preset.description}</p>

                <div className="pt-2 border-t border-neutral-100 flex items-center gap-4 text-[11px] text-neutral-500 flex-wrap">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Checklist de 100 pontos
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Métricas e Scripts
                  </span>
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Ativo de Portfólio
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Rodapé */}
        <div className="p-4 border-t border-neutral-100 bg-neutral-50 flex items-center justify-between">
          <p className="text-[11px] text-neutral-400">
            Você poderá editar qualquer detalhe após aplicar o template na etapa "2. Editar".
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs border-neutral-300"
          >
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  )
}
