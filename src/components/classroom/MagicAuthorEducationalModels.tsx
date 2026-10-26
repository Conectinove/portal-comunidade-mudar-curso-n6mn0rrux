import React, { useState } from 'react'
import { Eye, Check, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { MagicAuthorBlock } from '@/types/community'

export interface EducationalModel {
  id: string
  title: string
  subtitle: string
  icon: string
  blocks: Omit<MagicAuthorBlock, 'id'>[]
}

export const EDUCATIONAL_MODELS: EducationalModel[] = [
  {
    id: 'plano-de-aula',
    title: 'Plano de Aula',
    subtitle: 'Estrutura completa para planejar aulas',
    icon: '🎓',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Plano de Aula: Objetivos & Metodologia',
        subtitle: 'Estrutura pedagógica completa para condução da sessão prática.',
      },
      {
        type: 'callout',
        calloutVariant: 'info',
        calloutTitle: 'Competências a Desenvolver',
        calloutText:
          '1. Domínio da ferramenta e atalhos operacionais.\n2. Raciocínio crítico para resolução de erros.\n3. Construção de artefato para o portfólio.',
      },
      {
        type: 'table',
        tableData: {
          headers: ['Momento', 'Duração', 'Atividade', 'Recurso'],
          rows: [
            ['Abertura', '10 min', 'Acolhimento e gancho prático', 'Slide / Vídeo'],
            ['Desenvolvimento', '30 min', 'Execução orientada no software', 'Laboratório'],
            ['Fechamento', '10 min', 'Checklist e conferência', 'Ficha de Avaliação'],
          ],
        },
      },
      {
        type: 'task_list',
        title: 'Checklist do Instrutor',
        taskItems: [
          { id: 'p1', text: 'Preparar arquivos base no portal', completed: true },
          { id: 'p2', text: 'Validar laboratório prático e gabarito', completed: true },
          { id: 'p3', text: 'Registrar frequência dos alunos', completed: false },
        ],
      },
    ],
  },
  {
    id: 'roteiro-de-curso',
    title: 'Roteiro de Curso',
    subtitle: 'Esqueleto de módulos e lições',
    icon: '📋',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Roteiro e Matriz Curricular da Formação',
        subtitle: 'Visão macro das competências distribuídas em módulos sequenciais.',
      },
      {
        type: 'columns2',
        title: 'Estrutura Modular',
        columnLeftContent:
          '**Etapa 1: Fundamentos**\n- Módulo 1: Setup & Ambiente\n- Módulo 2: Técnicas Centrais\n- Módulo 3: Boas Práticas',
        columnRightContent:
          '**Etapa 2: Aceleração**\n- Módulo 4: Projetos Práticos\n- Módulo 5: Portfólio de Mercado\n- Módulo 6: Avaliação Final',
      },
      {
        type: 'divider',
        dividerVariant: 'gradient',
      },
      {
        type: 'subscriber_pause',
        title: 'Dica Pedagógica',
        content:
          'Mantenha cada módulo com 3 a 5 aulas focadas para garantir taxa máxima de conclusão.',
      },
    ],
  },
  {
    id: 'ficha-de-exercicios',
    title: 'Ficha de Exercícios',
    subtitle: 'Template para exercícios práticos',
    icon: '✍️',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Ficha de Exercícios Práticos',
        subtitle: 'Treinamento intensivo guiado pelo Método Conectinove.',
      },
      {
        type: 'paragraph',
        content:
          'Leia atentamente cada enunciado antes de iniciar a execução prática no ambiente. Anote suas dúvidas e compare com o gabarito ao final.',
      },
      {
        type: 'task_list',
        title: 'Exercícios a Executar',
        taskItems: [
          {
            id: 'ex1',
            text: 'Exercício 1: Parametrização e importação da base de dados',
            completed: false,
          },
          {
            id: 'ex2',
            text: 'Exercício 2: Aplicação das rotinas e filtros estruturados',
            completed: false,
          },
          { id: 'ex3', text: 'Exercício 3: Exportação do relatório consolidado', completed: false },
        ],
      },
      {
        type: 'callout',
        calloutVariant: 'success',
        calloutTitle: 'Critério de Sucesso',
        calloutText:
          'O exercício será considerado concluído com acurácia acima de 90% no checklist.',
      },
    ],
  },
  {
    id: 'relatorio-de-progresso',
    title: 'Relatório de Progresso',
    subtitle: 'Modelo para acompanhamento de alunos',
    icon: '📊',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Relatório Individual de Progresso do Aluno',
        subtitle: 'Acompanhamento de assiduidade, notas práticas e engajamento.',
      },
      {
        type: 'table',
        tableData: {
          headers: ['Módulo', 'Aulas Concluídas', 'Nota Lab', 'Status'],
          rows: [
            ['Módulo 1: Fundamentos', '100%', '95 / 100', 'Aprovado'],
            ['Módulo 2: Técnicas Centrais', '100%', '90 / 100', 'Aprovado'],
            ['Módulo 3: Prática Avançada', '60%', 'Em andamento', 'Cursando'],
          ],
        },
      },
      {
        type: 'quote',
        content:
          'O acompanhamento contínuo previne a evasão e assegura o aprendizado prático duradouro.',
        quoteAuthor: 'Setor Pedagógico',
      },
    ],
  },
  {
    id: 'guia-de-referencia',
    title: 'Guia de Referência',
    subtitle: 'Quick reference card',
    icon: '📖',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Guia Rápido de Referência · Quick Reference Card',
        subtitle: 'Principais comandos, atalhos e protocolos de bolso para consulta ágil.',
      },
      {
        type: 'code',
        codeLanguage: 'text',
        codeSnippet: `ATALHOS ESSENCIAIS DE PRODUTIVIDADE:
- Ctrl + S: Salvar progresso
- Ctrl + Z: Desfazer alteração
- Ctrl + Shift + Z: Refazer alteração
- Digitar / : Abrir menu de blocos inteligentes`,
      },
      {
        type: 'columns2',
        title: 'Regras de Ouro',
        columnLeftContent:
          '**Boas Práticas**\n- Salvar versões a cada etapa\n- Conferir checklist antes do envio\n- Padronizar nomenclaturas',
        columnRightContent:
          '**Evitar**\n- Pular etapas do roteiro\n- Deixar campos obrigatórios vazios\n- Arquivos sem backup',
      },
    ],
  },
  {
    id: 'avaliacao-prova',
    title: 'Avaliação / Prova',
    subtitle: 'Modelo para avaliações formativas',
    icon: '📝',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Avaliação Formativa de Competências',
        subtitle: 'Instrumento avaliativo individual com critérios auditáveis.',
      },
      {
        type: 'callout',
        calloutVariant: 'warning',
        calloutTitle: 'Orientações Gerais da Avaliação',
        calloutText:
          '- Tempo estimado de realização: 45 minutos.\n- Prova com consulta liberada apenas aos manuais oficiais.\n- Média mínima para certificação: 70%.',
      },
      {
        type: 'quiz',
        quizTitle: 'Simulado Prático de Avaliação',
        quizXpReward: 100,
        quizQuestions: [
          {
            id: 'q-mod-1',
            statement:
              'Qual é o primeiro passo para garantir a integridade dos dados na rotina estudada?',
            options: [
              { id: 'a', text: 'Auditar o layout de entrada e aplicar validação de campos.' },
              { id: 'b', text: 'Pular a conferência inicial e ir direto para a impressão.' },
              { id: 'c', text: 'Desativar o salvamento automático.' },
              { id: 'd', text: 'Apagar o arquivo modelo.' },
            ],
            correct_option: 'a',
            explanation: 'A validação prévia previne inconsistências e retrabalho.',
          },
        ],
      },
    ],
  },
  {
    id: 'projeto-pratico',
    title: 'Projeto Prático',
    subtitle: 'Briefing para projetos de alunos',
    icon: '🚀',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Briefing do Projeto Prático de Conclusão',
        subtitle: 'Desenvolvimento de uma entrega real para apresentação a clientes.',
      },
      {
        type: 'paragraph',
        content:
          'O aluno atuará como consultor responsável por resolver um problema operacional autêntico, entregando artefatos executivos documentados.',
      },
      {
        type: 'columns2',
        title: 'Escopo do Projeto',
        columnLeftContent:
          '**Entregas Obrigatórias**\n1. Diagnóstico do cenário atual\n2. Solução técnica implementada\n3. Relatório em PDF com sumário',
        columnRightContent:
          '**Critérios de Sucesso**\n- Rigor na aplicação dos padrões\n- Clareza visual e tipográfica\n- Apresentação executiva',
      },
      {
        type: 'cta',
        ctaLabel: 'Submeter Artefato no Portfólio',
        ctaUrl: '#',
        ctaDescription: 'Envie seu projeto final para validação e emissão do certificado',
      },
    ],
  },
  {
    id: 'estudo-de-caso',
    title: 'Estudo de Caso',
    subtitle: 'Estrutura para estudos de caso',
    icon: '🔍',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Estudo de Caso: Transformação e Resultados Reais',
        subtitle: 'Análise aprofundada de um desafio prático solucionado com sucesso.',
      },
      {
        type: 'callout',
        calloutVariant: 'info',
        calloutTitle: '1. O Desafio',
        calloutText:
          'Uma organização enfrentava atrasos recorrentes no fechamento de suas rotinas devido a processos manuais e falta de padronização.',
      },
      {
        type: 'paragraph',
        content:
          '**2. A Intervenção Aplicada:**\nImplementação dos protocolos ensinados no curso, automação de planilhas e capacitação contínua da equipe.',
      },
      {
        type: 'callout',
        calloutVariant: 'success',
        calloutTitle: '3. Resultados Alcançados',
        calloutText:
          'Redução de 65% no tempo de fechamento, eliminação de erros manuais e criação de relatórios em tempo real.',
      },
    ],
  },
  {
    id: 'rubrica-de-avaliacao',
    title: 'Rubrica de Avaliação',
    subtitle: 'Critérios detalhados de avaliação',
    icon: '📏',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Rubrica e Critérios Detalhados de Avaliação',
        subtitle: 'Matriz transparente de níveis de proficiência para correção justa.',
      },
      {
        type: 'table',
        tableData: {
          headers: ['Critério', 'Insuficiente (1-2)', 'Regular (3)', 'Excelente (4-5)'],
          rows: [
            [
              'Técnica',
              'Erros estruturais graves',
              'Aplica parcialmente',
              'Domínio pleno sem falhas',
            ],
            [
              'Organização',
              'Desordenado e sem padrão',
              'Razoavelmente claro',
              'Layout executivo impecável',
            ],
            [
              'Pontualidade',
              'Entrega fora do prazo',
              'Entregue com atraso justificado',
              'Entregue rigorosamente no prazo',
            ],
          ],
        },
      },
    ],
  },
  {
    id: 'cronograma',
    title: 'Cronograma',
    subtitle: 'Planejamento temporal de atividades',
    icon: '📅',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Cronograma Semanal de Atividades & Prazos',
        subtitle: 'Distribuição organizada dos blocos de estudo e entregas obrigatórias.',
      },
      {
        type: 'table',
        tableData: {
          headers: ['Semana', 'Tópicos Abordados', 'Entrega Prática', 'Data Limite'],
          rows: [
            [
              'Semana 1',
              'Introdução & Setup de Ferramentas',
              'Exercício de Configuração',
              'Domingo 23:59',
            ],
            ['Semana 2', 'Técnicas Intermediárias', 'Laboratório Prático 1', 'Domingo 23:59'],
            [
              'Semana 3',
              'Aplicações Avançadas de Mercado',
              'Laboratório Prático 2',
              'Domingo 23:59',
            ],
            [
              'Semana 4',
              'Projeto Final & Certificação',
              'Artefato de Portfólio',
              'Sexta-feira 18:00',
            ],
          ],
        },
      },
    ],
  },
  {
    id: 'modelo-de-certificado',
    title: 'Modelo de Certificado',
    subtitle: 'Template editável de certificado',
    icon: '🏆',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Certificado de Conclusão e Habilitação Prática',
        subtitle: 'Documento oficial comprovando competências desenvolvidas.',
      },
      {
        type: 'quote',
        content:
          'Certificamos que {{aluno.nome}} concluiu com êxito a formação prática de {{curso.nome}}, com aproveitamento de excelência e cumprimento de todas as exigências curriculares.',
        quoteAuthor: 'Diretoria de Ensino & Coordenação MudarCurso',
      },
      {
        type: 'table',
        tableData: {
          headers: ['Carga Horária', 'Registro / Livro', 'Data de Emissão', 'Autenticidade'],
          rows: [['60 horas', 'Livro 12 · Folha 45', 'Hoje', 'Código Hash Válido']],
        },
      },
    ],
  },
  {
    id: 'diario-de-bordo',
    title: 'Diário de Bordo',
    subtitle: 'Registro reflexivo do aluno',
    icon: '📓',
    blocks: [
      {
        type: 'heading',
        level: 1,
        title: 'Diário de Bordo & Autoavaliação Reflexiva',
        subtitle: 'Espaço individual para registro de aprendizados, dúvidas e insights.',
      },
      {
        type: 'paragraph',
        content:
          'Reserve 5 minutos ao final de cada sessão para registrar o que você aprendeu, os desafios superados e como você aplicará esta habilidade no seu trabalho.',
      },
      {
        type: 'task_list',
        title: 'Reflexões da Sessão',
        taskItems: [
          {
            id: 'd1',
            text: 'Qual foi o principal conceito ou atalho que aprendi hoje?',
            completed: false,
          },
          {
            id: 'd2',
            text: 'Em qual projeto ou rotina do meu trabalho posso usar isso amanhã?',
            completed: false,
          },
          {
            id: 'd3',
            text: 'Ficou alguma dúvida para esclarecer com o instrutor?',
            completed: false,
          },
        ],
      },
    ],
  },
]

export interface MagicAuthorEducationalModelsProps {
  onApplyModel: (blocks: Omit<MagicAuthorBlock, 'id'>[]) => void
}

export function MagicAuthorEducationalModels({ onApplyModel }: MagicAuthorEducationalModelsProps) {
  const [selectedModelId, setSelectedModelId] = useState<string>('projeto-pratico')
  const [previewModalOpen, setPreviewModalOpen] = useState(false)
  const [confirmReplaceModalOpen, setConfirmReplaceModalOpen] = useState(false)
  const [modelToApply, setModelToApply] = useState<EducationalModel | null>(null)

  const selectedModel =
    EDUCATIONAL_MODELS.find((m) => m.id === selectedModelId) || EDUCATIONAL_MODELS[0]

  const handleApplyClick = (model: EducationalModel) => {
    setModelToApply(model)
    setConfirmReplaceModalOpen(true)
  }

  const handleConfirmApply = () => {
    if (!modelToApply) return
    onApplyModel(modelToApply.blocks)
    setConfirmReplaceModalOpen(false)
    setModelToApply(null)
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header idêntico à captura CtLabs */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-black text-slate-800 dark:text-white flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <span>Modelos Educacionais</span>
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Clique em um modelo para aplicá-lo ao editor. O conteúdo atual será substituído.
        </p>
      </div>

      {/* Grade em 2 colunas exatamente com os 12 modelos da captura */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {EDUCATIONAL_MODELS.map((model) => {
          const isSelected = selectedModelId === model.id
          return (
            <div
              key={model.id}
              onClick={() => setSelectedModelId(model.id)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                isSelected
                  ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40 ring-2 ring-violet-500/40 shadow-sm'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-300 dark:hover:border-violet-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-2xl shrink-0">{model.icon}</span>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {model.title}
                  </h4>
                  <p className="text-xs text-muted-foreground truncate">{model.subtitle}</p>
                </div>
              </div>

              {/* Botões Ver (olho) e Aplicar (check) se selecionado ou no hover */}
              {isSelected ? (
                <div
                  className="flex items-center gap-1.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewModalOpen(true)}
                    className="h-8 px-2.5 rounded-xl border-slate-300 text-xs font-bold gap-1 shadow-2xs"
                    title="Visualizar modelo"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Ver</span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleApplyClick(model)}
                    className="h-8 px-3 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-black gap-1 shadow-xs"
                    title="Aplicar modelo ao editor"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                    <span>Aplicar</span>
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setSelectedModelId(model.id)
                  }}
                  className="text-xs text-muted-foreground hover:text-violet-600 font-bold px-2 py-1"
                >
                  Selecionar
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* Modal de Pré-visualização do Modelo */}
      <Dialog open={previewModalOpen} onOpenChange={setPreviewModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <span>{selectedModel.icon}</span>
              <span>{selectedModel.title}</span>
            </DialogTitle>
            <DialogDescription>{selectedModel.subtitle}</DialogDescription>
          </DialogHeader>

          <div className="py-3 space-y-3">
            <div className="text-xs font-bold text-muted-foreground">
              Estrutura de blocos que será injetada ({selectedModel.blocks.length} blocos):
            </div>
            <div className="space-y-2 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 max-h-96 overflow-y-auto">
              {selectedModel.blocks.map((blk, idx) => (
                <div
                  key={idx}
                  className="pb-2 border-b border-slate-200 dark:border-slate-800 last:border-none text-xs"
                >
                  <span className="font-bold uppercase text-[10px] text-violet-600 block">
                    Bloco {idx + 1}: {blk.type}
                  </span>
                  {blk.title && (
                    <p className="font-bold text-slate-800 dark:text-slate-100">{blk.title}</p>
                  )}
                  {blk.content && (
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-3">
                      {blk.content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewModalOpen(false)}
              className="rounded-xl"
            >
              Fechar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setPreviewModalOpen(false)
                handleApplyClick(selectedModel)
              }}
              className="bg-violet-700 hover:bg-violet-800 text-white font-bold rounded-xl gap-1.5"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Aplicar este modelo</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Confirmação para Substituir Conteúdo */}
      <Dialog open={confirmReplaceModalOpen} onOpenChange={setConfirmReplaceModalOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600 font-black text-base">
              <AlertTriangle className="h-5 w-5" />
              <span>Substituir conteúdo atual?</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 dark:text-slate-300 pt-2 leading-relaxed">
              Você está prestes a aplicar o modelo{' '}
              <strong>&quot;{modelToApply?.title}&quot;</strong>. Os blocos atuais deste módulo
              serão substituídos por esta nova grade pedagógica.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmReplaceModalOpen(false)}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmApply}
              className="bg-violet-700 hover:bg-violet-800 text-white font-black text-xs rounded-xl shadow-md gap-1"
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" />
              <span>Confirmar & Aplicar</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
