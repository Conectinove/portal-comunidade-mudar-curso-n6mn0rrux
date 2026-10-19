// src/data/wordTemplates.ts
// 11 Modelos Avançados de Documentos Word em Português Brasileiro com campos substituíveis [Campo]

export interface WordTemplate {
  id: string
  title: string
  category: string
  description: string
  content: string
}

export const WORD_TEMPLATES: WordTemplate[] = [
  {
    id: 'word-carta-comercial',
    title: 'Carta Comercial',
    category: 'Comunicação Empresarial',
    description: 'Apresentação formal de produtos, serviços ou propostas de parceria corporativa.',
    content: `[Cidade - UF], [Data por extenso, ex: 15 de Outubro de 2026]

À
[Nome da Empresa Destinatária]
A/C: [Nome do Contato ou Departamento Responsável]
[Endereço Completo da Empresa]

Assunto: Apresentação de Soluções Corporativas e Proposta de Parceria

Prezado(a) [Nome do Destinatário],

É com grande satisfação que apresentamos a [Nome da Sua Empresa], organização especializada em [Área de Atuação ou Serviços Principais], comprometida em fornecer soluções inovadoras de alto valor agregado para seus clientes e parceiros.

Acompanhamos o crescimento e a liderança de mercado da [Nome da Empresa Destinatária] e identificamos expressivas oportunidades de cooperação mútua, com o objetivo de otimizar [Processo ou Objetivo Estratégico] e gerar ganhos consistentes de produtividade.

Em anexo, encaminhamos nosso portfólio completo e os indicadores de resultados alcançados em projetos similares. Gostaríamos de agendar uma breve reunião de alinhamento com sua equipe na próxima [Dia da Semana ou Data Sugerida], às [Horário Sugerido].

Permanecemos à inteira disposição para prestar quaisquer esclarecimentos complementares.

Cordialmente,

____________________________________________________
[Seu Nome Completo]
[Seu Cargo / Função]
[Nome da Sua Empresa]
Telefone: [Seu Telefone / WhatsApp Corporativo]
E-mail: [Seu E-mail Corporativo]`,
  },
  {
    id: 'word-curriculo-profissional',
    title: 'Currículo Profissional',
    category: 'Recrutamento & Carreira',
    description:
      'Estrutura moderna para apresentação de perfil profissional, experiências e competências.',
    content: `# [NOME COMPLETO DO CANDIDATO]
[Cidade - UF] • Telefone/WhatsApp: [Telefone] • E-mail: [E-mail]
LinkedIn: linkedin.com/in/[SeuPerfil] • Portfólio: [Link do Portfólio]

---

### OBJETIVO PROFISSIONAL
Atuar como [Cargo Desejado ou Área de Atuação] com foco em [Principais Entregas, ex: otimização de processos, desenvolvimento ágil e inovação pedagógica].

---

### RESUMO DE QUALIFICAÇÕES
- Profissional com [Número] anos de experiência em [Área de Especialidade].
- Domínio prático de ferramentas de produtividade, redação técnica e digitação fluente ABNT2 ([Número] WPM, precisão de [Número]%).
- Histórico comprovado de gestão de metas, comunicação interpessoal assertiva e entrega contínua de resultados.

---

### FORMAÇÃO ACADÊMICA
- **[Nome do Curso / Graduação / Técnico]** — [Nome da Instituição de Ensino] ([Ano de Início] – [Ano de Conclusão])
- **[Pós-Graduação ou Certificação Relevante]** — [Nome da Instituição] ([Ano])

---

### EXPERIÊNCIA PROFISSIONAL

**[Cargo Ocupado]** — [Nome da Empresa]  
*[Mês/Ano de Início] – [Mês/Ano de Saída ou "Atual"] • [Cidade - UF]*  
- [Responsabilidade ou projeto chave 1 com métrica de resultado].
- [Responsabilidade ou melhoria implantada 2].
- [Ferramentas e metodologias utilizadas no dia a dia].

**[Cargo Anterior]** — [Nome da Empresa Anterior]  
*[Mês/Ano de Início] – [Mês/Ano de Término] • [Cidade - UF]*  
- [Responsabilidade e entrega de valor realizada].
- [Colaboração com equipes multidisciplinares].

---

### HABILIDADES & COMPETÊNCIAS
- **Técnicas:** [Software/Ferramenta 1], [Ferramenta 2], Digitação ABNT2 Avançada, Gestão de Documentos Oficiais.
- **Idiomas:** Português (Nativo), [Idioma Adicional] ([Nível de Fluência]).
- **Interpessoais:** Liderança colaborativa, pensamento crítico, resolução de problemas e adaptabilidade.`,
  },
  {
    id: 'word-ata-reuniao',
    title: 'Ata de Reunião',
    category: 'Governança & Gestão',
    description:
      'Registro oficial de pautas, deliberações e plano de ação de reuniões corporativas.',
    content: `ATA DE REUNIÃO ORDINÁRIA Nº [Número da Ata/Ano]
[NOME DO GRUPO, COMITÊ OU EMPRESA]

1. DADOS DA REUNIÃO
Data: [Data da Reunião, ex: 15 de Outubro de 2026]
Horário: Início às [Horário de Início] e término às [Horário de Término]
Local: [Sala de Reuniões / Link da Videoconferência]
Coordenador(a): [Nome do Coordenador]
Secretário(a): [Nome do Responsável pela Redação da Ata]

2. PRESENTES
- [Nome do Participante 1] – [Cargo/Área]
- [Nome do Participante 2] – [Cargo/Área]
- [Nome do Participante 3] – [Cargo/Área]
- [Nome do Participante 4] – [Cargo/Área]

3. PAUTA
1. Avaliação do progresso das metas do trimestre;
2. Implementação das melhorias no laboratório prático de capacitação;
3. Definição do cronograma de entregas e responsáveis.

4. DELIBERAÇÕES & DISCUSSÕES
- Pauta 1: Foram apresentados os indicadores de desempenho, destacando o atingimento de [Percentual]% da meta estabelecida. O grupo deliberou pela manutenção das estratégias atuais.
- Pauta 2: Aprovada por unanimidade a implantação das rotinas de auditoria e das novas preferências de treino de digitação no portal institucional.
- Pauta 3: Acordou-se que as próximas revisões ocorrerão quinzenalmente.

5. PLANO DE AÇÃO
- Ação 1: [Descrição da Tarefa] — Responsável: [Nome] — Prazo: [Data limite]
- Ação 2: [Descrição da Tarefa] — Responsável: [Nome] — Prazo: [Data limite]
- Ação 3: [Descrição da Tarefa] — Responsável: [Nome] — Prazo: [Data limite]

Nada mais havendo a tratar, encerrou-se a presente reunião, da qual lavrou-se esta ata que, lida e achada conforme, vai assinada por todos os participantes.

_____________________________________________
[Nome do Coordenador da Reunião]

_____________________________________________
[Nome do Secretário Responsável]`,
  },
  {
    id: 'word-contrato-prestacao-servicos',
    title: 'Contrato de Prestação de Serviços',
    category: 'Jurídico & Contratos',
    description:
      'Instrumento particular de prestação de serviços técnicos, prazos e obrigações mútuas.',
    content: `INSTRUMENTO PARTICULAR DE PRESTAÇÃO DE SERVIÇOS

Pelo presente instrumento particular, de um lado:

CONTRATANTE: [Razão Social ou Nome Completo do Contratante], inscrito no CNPJ/CPF sob o nº [CNPJ ou CPF do Contratante], com sede/domicílio em [Endereço Completo do Contratante], doravante denominado simplesmente CONTRATANTE;

e, de outro lado:

CONTRATADO: [Razão Social ou Nome do Contratado], inscrito no CNPJ/CPF sob o nº [CNPJ ou CPF do Contratado], com sede/domicílio em [Endereço Completo do Contratado], doravante denominado simplesmente CONTRATADO.

As partes acima identificadas têm, entre si, justo e acertado o presente Contrato de Prestação de Serviços, regido pelas cláusulas e condições seguintes:

CLÁUSULA PRIMEIRA – DO OBJETO
O presente contrato tem por objeto a prestação, pelo CONTRATADO, dos serviços de [Descrição detalhada dos serviços a serem prestados, ex: capacitação em tecnologia, desenvolvimento e suporte técnico].

CLÁUSULA SEGUNDA – DO VALOR E DAS CONDIÇÕES DE PAGAMENTO
Pela prestação dos serviços contratados, o CONTRATANTE pagará ao CONTRATADO a quantia total de R$ [Valor Numérico] ([Valor por Extenso]), a ser quitada da seguinte forma:
- Parcela 1: R$ [Valor da Parcela 1] com vencimento em [Data de Vencimento 1];
- Parcela 2: R$ [Valor da Parcela 2] com vencimento em [Data de Vencimento 2].

CLÁUSULA TERCEIRA – DO PRAZO DE VIGÊNCIA
O presente instrumento vigorará a partir de [Data de Início] até [Data de Término], podendo ser renovado mediante termo aditivo acordado entre as partes.

CLÁUSULA QUARTA – DO FORO
Para dirimir quaisquer controvérsias oriundas deste contrato, as partes elegem o Foro da Comarca de [Cidade da Comarca - UF], com renúncia expressa a qualquer outro.

E, por estarem justos e contratados, assinam o presente instrumento em 2 (duas) vias de igual teor e forma.

[Cidade - UF], [Data de Assinatura].

__________________________________________
[Nome do CONTRATANTE]
CPF/CNPJ: [Número]

__________________________________________
[Nome do CONTRATADO]
CPF/CNPJ: [Número]

TESTEMUNHAS:
1. ___________________________ Nome: [Nome Testemunha 1] CPF: [CPF]
2. ___________________________ Nome: [Nome Testemunha 2] CPF: [CPF]`,
  },
  {
    id: 'word-declaracao',
    title: 'Declaração',
    category: 'Documentos Pessoais & Oficiais',
    description: 'Declaração oficial de cumprimento de requisitos, vínculos ou atividades.',
    content: `DECLARAÇÃO OFICIAL

Declaramos, para os devidos fins de direito e a quem possa interessar, que o(a) Sr.(a) [Nome Completo do Declarado], inscrito(a) no CPF sob o nº [Número do CPF], portador(a) do RG nº [Número do RG], [é aluno(a) regularmente matriculado(a) / colaborou ativamente / participou das atividades práticas] na instituição [Nome da Instituição ou Empresa], no período de [Data de Início] a [Data de Término].

Durante o referido período, o(a) interessado(a) cumpriu satisfatoriamente uma carga horária total de [Carga Horária em Horas, ex: 60] horas de atividades pedagógicas e laboratoriais, demonstrando conduta ilibada, pontualidade e dedicação exemplar.

Por ser a mais absoluta expressão da verdade, firmamos e autenticamos a presente declaração para que surta seus efeitos legais e administrativos.

[Cidade - UF], [Data por extenso, ex: 15 de Outubro de 2026].

____________________________________________________
[Nome do Representante Legal]
[Cargo / Função do Emissor]
[Nome da Instituição ou Empresa]
CNPJ: [Número do CNPJ]`,
  },
  {
    id: 'word-recibo',
    title: 'Recibo',
    category: 'Financeiro & Pagamentos',
    description: 'Comprovante de pagamento e quitação integral ou parcial de valores.',
    content: `RECIBO DE PAGAMENTO Nº [Número do Recibo/Ano]

VALOR: R$ [Valor Numérico, ex: 1.500,00] ([Valor por extenso, ex: Mil e quinhentos reais])

Recebi(emos) de: [Nome do Pagador / Contratante]
Inscrito no CPF/CNPJ sob o nº: [CPF ou CNPJ do Pagador]
A quantia de: R$ [Valor Numérico] ([Valor por Extenso])
Forma de Pagamento: [PIX / Boleto / Transferência / Cartão / Dinheiro]

Referente a:
[Discriminação detalhada do serviço prestado ou produto fornecido, ex: Prestação de serviços de consultoria pedagógica e treinamento prático de digitação corporativa referente ao mês de Outubro/2026].

Pelo presente instrumento, dou(damos) plena, rasa e irrevogável quitação da quantia discriminada acima para nada mais exigir com relação à parcela mencionada.

[Cidade - UF], [Data do Pagamento].

____________________________________________________
[Nome de Quem Recebeu / Emitente]
CPF/CNPJ: [CPF ou CNPJ do Emitente]
Endereço: [Endereço Completo do Emitente]
Telefone: [Telefone de Contato]`,
  },
  {
    id: 'word-proposta-comercial',
    title: 'Proposta Comercial',
    category: 'Vendas & Negócios',
    description:
      'Apresentação detalhada de escopo, investimento, cronograma e condições comerciais.',
    content: `# PROPOSTA COMERCIAL Nº [Número da Proposta/Ano]

**Cliente:** [Nome da Empresa Cliente]  
**A/C:** [Nome do Responsável / Tomador de Decisão]  
**Data de Emissão:** [Data de Emissão]  
**Validade da Proposta:** [Prazo de Validade, ex: 15 dias]

---

### 1. OBJETIVO DO PROJETO
O presente documento tem por objetivo formalizar o plano de trabalho para implantação de [Solução Contratada, ex: Programa Corporativo de Capacitação Tecnológica e Digitação de Alta Performance] na [Nome da Empresa Cliente].

---

### 2. ESCOPO DOS SERVIÇOS
- Diagnóstico de necessidades e mapeamento de competências da equipe;
- Acesso à plataforma interativa com simulador de teclado ABNT2 e métricas em tempo real;
- Acompanhamento semanal de desempenho por meio de relatórios analíticos de WPM e acurácia;
- Certificação oficial de conclusão para os participantes aprovados.

---

### 3. CRONOGRAMA DE EXECUÇÃO
- **Etapa 1:** Planejamento e parametrização inicial — [Duração, ex: 5 dias úteis]
- **Etapa 2:** Treinamento prático e imersão das turmas — [Duração, ex: 4 semanas]
- **Etapa 3:** Auditoria final e entrega dos certificados — [Duração, ex: 5 dias úteis]

---

### 4. INVESTIMENTO E CONDIÇÕES DE PAGAMENTO
- **Investimento Total:** R$ [Valor Total, ex: 4.800,00] ([Valor por extenso])
- **Forma de Pagamento:** [Condição, ex: Entrada de 50% no início e 50% na conclusão via PIX/Boleto]
- **Impostos:** Todos os tributos fiscais aplicáveis já inclusos no valor proposto.

---

Para aprovação desta proposta, solicitamos a assinatura do aceite abaixo e devolução digital deste documento.

De acordo em: _____/_____/_________

____________________________________________________
[Nome do Responsável pelo Aceite]
[Cargo] • [Nome da Empresa Cliente]`,
  },
  {
    id: 'word-atestado-comparecimento',
    title: 'Atestado de Comparecimento',
    category: 'Recursos Humanos & Acadêmico',
    description: 'Comprovação de presença em eventos, treinamentos, exames ou sessões práticas.',
    content: `ATESTADO DE COMPARECIMENTO

Atestamos, para os devidos fins de comprovação junto ao empregador ou instituição de ensino competente, que o(a) Sr.(a) [Nome Completo do Aluno/Colaborador], portador(a) do RG nº [Número do RG] e inscrito(a) no CPF sob o nº [Número do CPF], compareceu às dependências desta instituição no dia [Data do Comparecimento], no período compreendido entre as [Horário Inicial] e as [Horário Final].

Finalidade do comparecimento:
[Descrição do Motivo, ex: Realização de avaliação prática individual no Laboratório de Digitação Profissional CtLabs e participação em treinamento pedagógico presencial].

Ressaltamos que a presença foi devidamente registrada no sistema de frequência e controle acadêmico da instituição sob o protocolo nº [Número de Protocolo].

[Cidade - UF], [Data por extenso, ex: 15 de Outubro de 2026].

____________________________________________________
[Nome do Responsável pela Emissão]
[Cargo ou Departamento Responsável]
[Nome da Instituição]
Telefone de Contato: [Telefone]`,
  },
  {
    id: 'word-requerimento',
    title: 'Requerimento',
    category: 'Administrativo & Jurídico',
    description:
      'Solicitação formal perante órgãos públicos, coordenações acadêmicas ou diretorias.',
    content: `ILUSTRÍSSIMO(A) SENHOR(A) [CARGO DA AUTORIDADE DESTINATÁRIA] DA [NOME DA INSTITUIÇÃO OU EMPRESA]

[Nome Completo do Requerente], nacionalidade [Nacionalidade], estado civil [Estado Civil], profissão [Profissão], portador(a) da Cédula de Identidade RG nº [Número do RG], inscrito(a) no CPF sob o nº [Número do CPF], residente e domiciliado(a) na [Endereço Completo], CEP [CEP], telefone [Telefone], vem, respeitosamente, à presença de Vossa Senhoria, expor e requerer o que se segue:

DOS FATOS E FUNDAMENTOS:
1. O(A) Requerente é [condição, ex: estudante regularmente matriculado no curso X sob a matrícula nº 12345];
2. [Descrever objetivamente a situação fática que motiva o pedido, ex: Por motivo de força maior, necessita de prorrogação de prazo para entrega da atividade prática de laboratório];
3. Tal solicitação ampara-se no regulamento interno e nos critérios pedagógicos vigentes.

DO PEDIDO:
Diante do exposto, requer a Vossa Senhoria que se digne a conceder [especificar o pedido com precisão, ex: a concessão de prazo adicional de 10 dias úteis para submissão final dos exercícios].

Nestes termos,
Pede e espera deferimento.

[Cidade - UF], [Data por extenso].

____________________________________________________
[Assinatura do Requerente]
[Nome Completo do Requerente]`,
  },
  {
    id: 'word-oficio',
    title: 'Ofício',
    category: 'Redação Oficial & Setor Público',
    description:
      'Comunicação oficial externa formal entre autoridades e instituições (Padrão Redação Oficial).',
    content: `OFÍCIO Nº [Número do Ofício]/[Ano] – [Sigla do Setor de Origem]

[Cidade - UF], [Data por extenso, ex: 15 de Outubro de 2026].

A Sua Senhoria o(a) Senhor(a)
[Nome da Autoridade Destinatária]
[Cargo da Autoridade Destinatária]
[Nome do Órgão ou Instituição Destinatária]
[Endereço Completo do Destinatário]
[CEP] – [Cidade - UF]

Assunto: [Assunto do Ofício em formato sucinto, ex: Solicitação de cooperação técnica para capacitação digital]

Senhor(a) [Cargo, ex: Diretor(a)],

1. Cumprimentando-o(a) cordialmente, dirijo-me a Vossa Senhoria para solicitar [descrever o objetivo principal da correspondência oficial, de maneira clara e impessoal].

2. A iniciativa tem por finalidade fortalecer o ecossistema de capacitação profissional e tecnológica na região, viabilizando o acesso de estudantes e trabalhadores a práticas inovadoras no âmbito da capacitação profissional.

3. Diante disso, submetemos à apreciação de Vossa Senhoria a proposta em anexo, colocando nossa equipe técnica à disposição para os alinhamentos operacionais que se fizerem pertinentes.

4. Na expectativa de uma proveitosa parceria em prol do interesse público, renovo protestos de estima e consideração.

Atenciosamente,

____________________________________________________
[Nome da Autoridade Remetente]
[Cargo da Autoridade Remetente]
[Nome da Instituição Remetente]`,
  },
  {
    id: 'word-termo-responsabilidade',
    title: 'Termo de Responsabilidade',
    category: 'Segurança & Patrimônio',
    description:
      'Termo formal de guarda, conservação e uso de equipamentos tecnológicos e laboratórios.',
    content: `TERMO DE RESPONSABILIDADE E COMPROMISSO DE USO

Eu, [Nome Completo do Responsável], inscrito(a) no CPF sob o nº [Número do CPF], portador(a) do RG nº [Número do RG], exercendo a função de [Cargo ou Função / Matrícula], declaro pelo presente instrumento que recebi em perfeitas condições de funcionamento e conservação os seguintes itens patrimoniais pertencentes à [Nome da Instituição ou Empresa]:

RELAÇÃO DOS BENS ENTREGUES:
1. Item: [Descrição do Item 1, ex: Notebook Modelo X, Teclado ABNT2, Mouse óptico] — Patrimônio nº: [Número de Patrimônio]
2. Item: [Descrição do Item 2, ex: Fone de Ouvido com microfone integrado] — Patrimônio nº: [Número de Patrimônio]

Comprometo-me formalmente a:
a) Utilizar os equipamentos exclusivamente para as atividades profissionais e pedagógicas a mim confiadas;
b) Zelar pela segurança, integridade física e manutenção adequada dos bens sob minha custódia;
c) Não transferir, emprestar, ceder ou alienar os equipamentos a terceiros sem prévia autorização por escrito;
d) Comunicar imediatamente à administração qualquer defeito, avaria, furto ou extravio verificado;
e) Restituir os itens descritos no mesmo estado em que os recebi, ressalvado o desgaste natural pelo uso regular, no momento em que for solicitado ou quando do encerramento do vínculo contratual.

Por ser verdade, firmo o presente termo de responsabilidade para que produza os devidos efeitos jurídicos.

[Cidade - UF], [Data por extenso, ex: 15 de Outubro de 2026].

____________________________________________________
[Assinatura do Recebedor Responsável]
[Nome Completo do Recebedor]
CPF: [Número do CPF]`,
  },
]
