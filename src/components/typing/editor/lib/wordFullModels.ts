// src/components/typing/editor/lib/wordFullModels.ts
// 20 Modelos Word completos em Português Brasileiro com conteúdo de exemplo REAL para o Editor Avançado v2.0.
// Fiel à captura 2: Carta Comercial, Currículo Profissional, Ata de Reunião, Relatório Técnico,
// Contrato de Prestação de Serviços, Ofício Formal, Memorando Interno, Declaração, Proposta Comercial,
// Plano de Negócios, Termo de Responsabilidade, Newsletter / E-mail Marketing, Manual de Procedimentos,
// Plano de Aula, Recibo de Pagamento, Regulamento Interno, Briefing de Projeto, Checklist de Entrega,
// Ordem de Serviço, Plano de Aula (Semanal).

export interface WordFullModel {
  id: string
  title: string
  icon: string
  category: string
  summary: string
  html: string
}

export const WORD_FULL_MODELS: WordFullModel[] = [
  {
    id: 'word-carta-comercial',
    title: 'Carta Comercial',
    icon: '✉️',
    category: 'Comunicação Empresarial',
    summary: 'Apresentação formal de proposta corporativa com dados reais de empresa e contato.',
    html: `<p style="text-align:right; color:#64748b; font-size:13px; margin-bottom:24px;">Porto Velho - RO, 24 de Outubro de 2026</p>

<p style="margin-bottom:4px;"><strong>À Diretoria de Operações e Novos Negócios</strong></p>
<p style="margin-bottom:4px;"><strong>TecnoSoluções Amazônia S.A.</strong></p>
<p style="margin-bottom:4px;">A/C: Dra. Mariana Vasconcelos — Diretora de Gestão</p>
<p style="color:#64748b; font-size:13px; margin-bottom:24px;">Av. Presidente Dutra, 1820 — Centro Empresarial Rio Madeira, Sala 402 — Porto Velho/RO</p>

<p style="margin-bottom:16px;"><strong>Assunto:</strong> Apresentação de Solução Integrada de Capacitação Digital e Automação de Processos</p>

<p style="margin-bottom:14px; text-indent:32px;">Prezada Diretora Mariana,</p>

<p style="margin-bottom:14px; text-indent:32px; line-height:1.7;">
  É com grande satisfação que apresentamos a proposta de parceria entre o <strong>Portal MudarCurso</strong> e a <strong>TecnoSoluções Amazônia</strong>. Acompanhamos a recente expansão das operações de sua empresa no estado de Rondônia e identificamos uma oportunidade estratégica de acelerar a produtividade das equipes operacionais e administrativas por meio de nossa plataforma de capacitação prática e certificação contínua.
</p>

<p style="margin-bottom:14px; text-indent:32px; line-height:1.7;">
  Nosso programa corporativo já capacitou mais de 1.400 profissionais no setor de serviços e tecnologia neste ano, proporcionando um aumento médio de <strong>38% na velocidade de processamento de documentos</strong> e uma redução de <strong>27% em retrabalhos operacionais</strong>. O modelo inclui diagnósticos personalizados por turma, trilhas práticas em digitação ABNT2, ferramentas de produtividade e relatórios executivos em tempo real para o setor de Recursos Humanos.
</p>

<p style="margin-bottom:14px; text-indent:32px; line-height:1.7;">
  Gostaríamos de agendar uma breve reunião demonstrativa de 20 minutos na próxima quinta-feira, às 10h00, presencialmente em sua sede ou via videoconferência, para apresentar o diagnóstico preliminar sem qualquer compromisso financeiro.
</p>

<p style="margin-bottom:24px; text-indent:32px;">Na certeza de podermos construir uma frutífera colaboração mútua, renovamos nossos protestos de elevada estima e consideração.</p>

<p style="margin-bottom:32px;">Cordialmente,</p>

<div style="border-top:1px solid #cbd5e1; width:280px; padding-top:8px; margin-top:40px;">
  <p style="margin:0; font-weight:bold; color:#0f172a;">Lucas Andrade Silva</p>
  <p style="margin:0; font-size:13px; color:#64748b;">Coordenador de Parcerias Corporativas</p>
  <p style="margin:0; font-size:13px; color:#64748b;">Portal MudarCurso Educacional Ltda.</p>
  <p style="margin:0; font-size:12px; color:#475569;">📞 (69) 3224-8800 | ✉️ parcerias@mudarcurso.com.br</p>
</div>`,
  },
  {
    id: 'word-curriculo-profissional',
    title: 'Currículo Profissional',
    icon: '👤',
    category: 'Carreira & RH',
    summary: 'Estrutura profissional pronta com resumo executivo, histórico e competências reais.',
    html: `<div style="text-align:center; border-bottom:2px solid #8b5cf6; padding-bottom:16px; margin-bottom:20px;">
  <h1 style="margin:0; font-size:26px; color:#1e1b4b; text-transform:uppercase; letter-spacing:1px;">Beatriz Carvalho Menezes</h1>
  <p style="margin:6px 0 0; font-size:14px; color:#6d28d9; font-weight:600;">Analista de Operações e Gestão de Documentos</p>
  <p style="margin:6px 0 0; font-size:12px; color:#64748b;">
    Porto Velho/RO • (69) 99345-2108 • beatriz.menezes@email.com.br • linkedin.com/in/beatriz-menezes
  </p>
</div>

<h2 style="font-size:14px; color:#6d28d9; text-transform:uppercase; border-bottom:1px solid #e2e8f0; padding-bottom:4px; margin:16px 0 8px;">Resumo Profissional</h2>
<p style="font-size:13px; line-height:1.6; color:#334155; margin-bottom:16px;">
  Profissional com mais de 5 anos de experiência em gestão de rotinas administrativas, controle de contratos e fluxo de documentos corporativos. Especialista em redação oficial, digitação de alta velocidade (72 WPM com 98,5% de precisão ABNT2) e automação de planilhas de controle financeiro. Foco contínuo em otimização de prazos e excelência operacional.
</p>

<h2 style="font-size:14px; color:#6d28d9; text-transform:uppercase; border-bottom:1px solid #e2e8f0; padding-bottom:4px; margin:16px 0 8px;">Experiência Profissional</h2>

<div style="margin-bottom:14px;">
  <div style="display:flex; justify-content:space-between; align-items:baseline;">
    <strong style="color:#0f172a; font-size:13px;">Analista Administrativa Sênior — Grupo Rondon Logística</strong>
    <span style="font-size:12px; color:#64748b;">Mar/2023 – Atual</span>
  </div>
  <ul style="margin:6px 0 0 20px; font-size:12.5px; color:#475569; line-height:1.6;">
    <li>Coordenação do arquivo digital e fluxo de mais de 1.800 notas fiscais e ordens de frete mensais;</li>
    <li>Redução do tempo de resposta aos clientes corporativos de 48h para 8h úteis via automação de modelos;</li>
    <li>Supervisão de equipe de 4 assistentes administrativos com foco em controle de qualidade.</li>
  </ul>
</div>

<div style="margin-bottom:14px;">
  <div style="display:flex; justify-content:space-between; align-items:baseline;">
    <strong style="color:#0f172a; font-size:13px;">Assistente de Controladoria — Norte Agroindustrial S.A.</strong>
    <span style="font-size:12px; color:#64748b;">Jan/2021 – Fev/2023</span>
  </div>
  <ul style="margin:6px 0 0 20px; font-size:12.5px; color:#475569; line-height:1.6;">
    <li>Elaboração de relatórios semanais de fluxo de caixa e conciliação bancária de 6 contas correntes;</li>
    <li>Padronização dos modelos de contratos de prestação de serviços com fornecedores regionais.</li>
  </ul>
</div>

<h2 style="font-size:14px; color:#6d28d9; text-transform:uppercase; border-bottom:1px solid #e2e8f0; padding-bottom:4px; margin:16px 0 8px;">Formação Acadêmica</h2>
<div style="margin-bottom:8px;">
  <strong style="color:#0f172a; font-size:13px;">Bacharelado em Administração de Empresas</strong> — UNIR (2017 – 2021)<br>
  <span style="font-size:12px; color:#64748b;">Pós-Graduação em Gestão de Processos e Produtividade (Em andamento)</span>
</div>

<h2 style="font-size:14px; color:#6d28d9; text-transform:uppercase; border-bottom:1px solid #e2e8f0; padding-bottom:4px; margin:16px 0 8px;">Competências & Idiomas</h2>
<p style="font-size:12.5px; color:#334155; line-height:1.6; margin:0;">
  <strong>Sistemas:</strong> Pacote Office Avançado (Excel fórmulas e dashboards, Word e PowerPoint), Google Workspace, ERP Protheus.<br>
  <strong>Técnicas:</strong> Redação Empresarial ABNT, Digitação Rápida (Certificação Ouro CtLabs — 72 WPM), Gestão Eletrônica de Documentos (GED).<br>
  <strong>Idiomas:</strong> Português (Nativo) e Inglês Intermediário para Leitura Técnica.
</p>`,
  },
  {
    id: 'word-ata-reuniao',
    title: 'Ata de Reunião',
    icon: '📋',
    category: 'Governança & Gestão',
    summary: 'Ata completa com participantes, pauta, deliberações e assinaturas formais.',
    html: `<div style="text-align:center; margin-bottom:20px;">
  <h2 style="margin:0; font-size:18px; color:#0f172a; text-transform:uppercase; letter-spacing:0.5px;">Ata da 14ª Reunião Ordinária da Diretoria Executiva</h2>
  <p style="margin:4px 0 0; font-size:13px; color:#64748b;">Exercício de 2026 — Conselho de Gestão Estratégica</p>
</div>

<p style="font-size:13px; line-height:1.7; text-align:justify; margin-bottom:14px;">
  Aos vinte e quatro dias do mês de outubro do ano de dois mil e vinte e seis, com início pontualmente às quatorze horas, reuniu-se na Sala de Reuniões Principal da sede institucional, localizada na Av. Rio Madeira, nº 3.200, a Diretoria Executiva, com a presença dos seguintes membros: <strong>Dr. Fernando Alencar</strong> (Diretor-Presidente), <strong>Sra. Camila Siqueira</strong> (Diretora Financeira), <strong>Sr. Eduardo Barreto</strong> (Diretor Pedagógico e de Tecnologia) e <strong>Sra. Juliana Pires</strong> (Secretária da Mesa Diretora).
</p>

<h3 style="font-size:13px; color:#0f172a; text-transform:uppercase; margin:14px 0 6px;">1. Ordem do Dia (Pauta)</h3>
<ol style="margin:0 0 14px 20px; font-size:13px; color:#334155; line-height:1.6;">
  <li>Apresentação dos resultados de engajamento dos alunos no 3º Trimestre de 2026;</li>
  <li>Aprovação da expansão do Laboratório Prático de Digitação e Simulação ABNT2;</li>
  <li>Homologação da nova política de bolsas de estudo e descontos para servidores públicos conveniados;</li>
  <li>Assuntos gerais e calendário das avaliações institucionais.</li>
</ol>

<h3 style="font-size:13px; color:#0f172a; text-transform:uppercase; margin:14px 0 6px;">2. Deliberações e Decisões Tomadas</h3>
<p style="font-size:13px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>Item 1:</strong> O Diretor Pedagógico apresentou relatório demonstrando um índice de conclusão de 84,6% nas turmas do curso profissionalizante, com aumento de 32% no uso espontâneo do Editor Avançado de documentos. A Diretoria acolheu os indicadores com voto de louvor à equipe docente.
</p>
<p style="font-size:13px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>Item 2:</strong> Aprovado por unanimidade o investimento de R$ 45.000,00 na modernização dos terminais do laboratório de informática presencial e na contratação de 2 novos monitores pedagógicos com início em 01/11/2026.
</p>
<p style="font-size:13px; line-height:1.7; text-align:justify; margin-bottom:14px;">
  <strong>Item 3:</strong> Homologado o desconto padrão de 25% para os dependentes de associados dos órgãos públicos conveniados, condicionado à comprovação semestral de regularidade.
</p>

<h3 style="font-size:13px; color:#0f172a; text-transform:uppercase; margin:14px 0 6px;">3. Encerramento</h3>
<p style="font-size:13px; line-height:1.7; text-align:justify; margin-bottom:28px;">
  Nada mais havendo a tratar, o Diretor-Presidente declarou encerrada a reunião às dezesseis horas e quinze minutos. Eu, Juliana Pires, Secretária da Mesa, lavrei a presente ata que, após lida e achada conforme por todos os presentes, segue assinada eletronicamente.
</p>

<table style="width:100%; border:none; margin-top:30px;">
  <tr>
    <td style="width:50%; text-align:center; padding:10px;">
      <div style="border-top:1px solid #475569; width:80%; margin:0 auto; padding-top:6px;">
        <strong style="font-size:12px; color:#0f172a;">Fernando Alencar</strong><br>
        <span style="font-size:11px; color:#64748b;">Diretor-Presidente</span>
      </div>
    </td>
    <td style="width:50%; text-align:center; padding:10px;">
      <div style="border-top:1px solid #475569; width:80%; margin:0 auto; padding-top:6px;">
        <strong style="font-size:12px; color:#0f172a;">Camila Siqueira</strong><br>
        <span style="font-size:11px; color:#64748b;">Diretora Financeira</span>
      </div>
    </td>
  </tr>
</table>`,
  },
  {
    id: 'word-relatorio-tecnico',
    title: 'Relatório Técnico',
    icon: '📊',
    category: 'Técnico & Operações',
    summary: 'Relatório estruturado com sumário, diagnóstico, dados quantitativos e recomendações.',
    html: `<div style="border-bottom:3px solid #0284c7; padding-bottom:12px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#0284c7; text-transform:uppercase; letter-spacing:1px;">Relatório de Auditoria e Desempenho Operacional</span>
  <h1 style="margin:4px 0 0; font-size:22px; color:#0f172a;">Modernização da Infraestrutura de Laboratórios Práticos</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Documento Técnico Nº 042/2026 — Departamento de Tecnologia Educacional</p>
</div>

<h3 style="font-size:13px; color:#0369a1; text-transform:uppercase; margin:16px 0 6px;">1. Objetivo do Documento</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  Este relatório apresenta o diagnóstico técnico, métricas de capacidade e plano de ação para a infraestrutura dos laboratórios de informática prática do <strong>Portal MudarCurso</strong>. O objetivo é assegurar disponibilidade de 99,8% e tempo de resposta inferior a 250ms nas avaliações cronometradas de digitação.
</p>

<h3 style="font-size:13px; color:#0369a1; text-transform:uppercase; margin:16px 0 6px;">2. Métricas Consolidadas (Período: Jul–Set/2026)</h3>
<table style="width:100%; border-collapse:collapse; margin-bottom:16px; font-size:12.5px;">
  <thead>
    <tr style="background:#f0f9ff; border-bottom:2px solid #bae6fd;">
      <th style="padding:8px; text-align:left; color:#0369a1;">Indicador de Performance</th>
      <th style="padding:8px; text-align:center; color:#0369a1;">Meta Contratual</th>
      <th style="padding:8px; text-align:center; color:#0369a1;">Realizado</th>
      <th style="padding:8px; text-align:center; color:#0369a1;">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px;">Disponibilidade dos Terminais (SLA)</td>
      <td style="padding:8px; text-align:center;">99,5%</td>
      <td style="padding:8px; text-align:center; font-weight:bold;">99,85%</td>
      <td style="padding:8px; text-align:center; color:#16a34a; font-weight:bold;">✓ Em conformidade</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px;">Velocidade Média dos Alunos (Turmas Regulares)</td>
      <td style="padding:8px; text-align:center;">45 WPM</td>
      <td style="padding:8px; text-align:center; font-weight:bold;">52,4 WPM</td>
      <td style="padding:8px; text-align:center; color:#16a34a; font-weight:bold;">✓ Superada (+16%)</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px;">Índice Médio de Precisão ABNT2</td>
      <td style="padding:8px; text-align:center;">95,0%</td>
      <td style="padding:8px; text-align:center; font-weight:bold;">96,8%</td>
      <td style="padding:8px; text-align:center; color:#16a34a; font-weight:bold;">✓ Em conformidade</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px;">Chamados de Manutenção Técnica por Mês</td>
      <td style="padding:8px; text-align:center;">&le; 10</td>
      <td style="padding:8px; text-align:center; font-weight:bold;">4</td>
      <td style="padding:8px; text-align:center; color:#16a34a; font-weight:bold;">✓ Excelente</td>
    </tr>
  </tbody>
</table>

<h3 style="font-size:13px; color:#0369a1; text-transform:uppercase; margin:16px 0 6px;">3. Conclusão e Recomendações</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:8px;">
  1. Manter o ciclo preventivo quinzenal de higienização dos teclados mecânicos ABNT2;<br>
  2. Implementar espelhamento local do banco de testes de digitação para garantir redundância total contra quedas transitórias de internet;<br>
  3. Expandir a capacidade física de 30 para 45 estações no polo central até novembro de 2026.
</p>

<p style="margin-top:24px; font-size:12px; color:#64748b;">
  Elaborado por: <strong>Eng. Rodrigo Fonseca (CREA 14.820-D/RO)</strong> — Especialista em Infraestrutura de TI
</p>`,
  },
  {
    id: 'word-contrato-prestacao-servicos',
    title: 'Contrato de Prestação de Serviços',
    icon: '📄',
    category: 'Jurídico & Contratos',
    summary:
      'Contrato formal completo com 6 cláusulas essenciais, valores reais e foro competente.',
    html: `<div style="text-align:center; margin-bottom:20px;">
  <h2 style="margin:0; font-size:17px; color:#0f172a; text-transform:uppercase;">Instrumento Particular de Prestação de Serviços Educacionais</h2>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Contrato Nº 2026/CT-088 • Chave de Autenticação Digital: MUDAR-8821-RO</p>
</div>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:12px;">
  Pelo presente instrumento particular, de um lado, <strong>MudarCurso Cursos e Treinamentos Ltda.</strong>, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº 38.412.980/0001-45, com sede na Av. Calama, nº 2.450 — Bairro São João Bosco, Porto Velho/RO, representada neste ato por seu Diretor Executivo, adiante designada simplesmente <strong>CONTRATADA</strong>; e, de outro lado:
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:16px;">
  <strong>CONTRATANTE:</strong> <strong>Marcos Aurélio dos Santos Silveira</strong>, brasileiro, solteiro, analista de suporte, portador da Cédula de Identidade RG nº 1.482.930 SSP/RO e inscrito no CPF sob o nº 842.193.042-88, residente e domiciliado na Rua das Palmeiras, nº 420, Bairro Embratel, Porto Velho/RO.
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:12px;">
  Têm entre si, justo e acordado, o presente contrato mediante as seguintes cláusulas:
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>CLÁUSULA 1ª — DO OBJETO:</strong> O presente contrato tem por objeto a prestação de serviços de capacitação profissional no programa <em>"Formação Completa em Digitação, Redação Empresarial e Produtividade Operacional"</em>, com carga horária de 120 horas e acesso irrestrito ao Laboratório Virtual e aos simuladores práticos de teclado.
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>CLÁUSULA 2ª — DO VALOR E FORMA DE PAGAMENTO:</strong> Pela prestação dos serviços objeto deste contrato, o CONTRATANTE pagará à CONTRATADA o valor total de <strong>R$ 890,00 (oitocentos e noventa reais)</strong>, dividido em 5 (cinco) parcelas mensais e sucessivas de R$ 178,00, com vencimento no dia 10 de cada mês, via boleto bancário ou PIX identificado.
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>CLÁUSULA 3ª — DA VIGÊNCIA E CANCELAMENTO:</strong> O contrato vigorará por 12 (doze) meses a partir da data de assinatura. O cancelamento sem ônus poderá ser formalizado em até 7 (sete) dias corridos da contratação, conforme preconiza o Art. 49 do Código de Defesa do Consumidor.
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>CLÁUSULA 4ª — DA CERTIFICAÇÃO:</strong> A CONTRATADA expedirá o Certificado Oficial de Conclusão com QR Code de verificação mediante aproveitamento mínimo de 75% e alcance comprovado de no mínimo 50 WPM no exame prático de digitação.
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:20px;">
  <strong>CLÁUSULA 5ª — DO FORO:</strong> Para dirimir quaisquer litígios oriundos deste instrumento, as partes elegem o Foro da Comarca de Porto Velho, Estado de Rondônia, com expressa renúncia de qualquer outro, por mais privilegiado que seja.
</p>

<p style="font-size:12.5px; margin-bottom:32px;">Porto Velho/RO, 24 de Outubro de 2026.</p>

<table style="width:100%; border:none;">
  <tr>
    <td style="width:50%; text-align:center; padding:10px;">
      <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:6px;">
        <strong style="font-size:12px;">MudarCurso Treinamentos Ltda.</strong><br>
        <span style="font-size:11px; color:#64748b;">CONTRATADA (CNPJ 38.412.980/0001-45)</span>
      </div>
    </td>
    <td style="width:50%; text-align:center; padding:10px;">
      <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:6px;">
        <strong style="font-size:12px;">Marcos Aurélio dos Santos Silveira</strong><br>
        <span style="font-size:11px; color:#64748b;">CONTRATANTE (CPF 842.193.042-88)</span>
      </div>
    </td>
  </tr>
</table>`,
  },
  {
    id: 'word-oficio-formal',
    title: 'Ofício Formal',
    icon: '🏛️',
    category: 'Setor Público & Oficial',
    summary:
      'Padrão do Manual de Redação da Presidência da República com numeração e fecho oficial.',
    html: `<div style="text-align:center; margin-bottom:24px;">
  <p style="margin:0; font-size:13px; font-weight:bold; letter-spacing:1px; text-transform:uppercase;">ESTADO DE RONDÔNIA</p>
  <p style="margin:2px 0 0; font-size:14px; font-weight:bold; color:#1e3a8a;">INSTITUTO DE EDUCAÇÃO PROFISSIONAL MUDARCURSO</p>
  <p style="margin:2px 0 0; font-size:11px; color:#64748b;">Diretoria de Articulação Institucional e Governança</p>
</div>

<p style="text-align:right; font-size:13px; color:#475569; margin-bottom:24px;">Porto Velho/RO, 24 de Outubro de 2026</p>

<p style="margin-bottom:4px; font-weight:bold; font-size:13px;">OFÍCIO Nº 182/2026/DIR-MUDAR</p>
<p style="margin-bottom:4px; font-size:13px;">A Sua Senhoria o Senhor</p>
<p style="margin-bottom:2px; font-weight:bold; font-size:13px;">Dr. Carlos Henrique Antunes</p>
<p style="margin-bottom:2px; font-size:13px; color:#475569;">Secretário Municipal de Administração e Gestão de Pessoas</p>
<p style="margin-bottom:2px; font-size:13px; color:#475569;">Prefeitura Municipal de Porto Velho</p>
<p style="margin-bottom:20px; font-size:12px; color:#64748b;">Rua Dom Pedro II, nº 826 — Centro — CEP 76801-010 — Porto Velho/RO</p>

<p style="margin-bottom:16px;"><strong>Assunto:</strong> Solicitação de Acordo de Cooperação Técnica para Capacitação Digital de Servidores Públicos</p>

<p style="margin-bottom:14px; text-indent:32px; font-size:13px; line-height:1.7;">Senhor Secretário,</p>

<p style="margin-bottom:14px; text-indent:32px; font-size:13px; line-height:1.7;">
  1. Cumprimentando-o cordialmente, venho por meio deste submeter à criteriosa apreciação de Vossa Senhoria a minuta do Termo de Cooperação Técnica mútua, com a finalidade de capacitar gratuitamente 200 (duzentos) servidores públicos municipais das áreas de atendimento ao cidadão e protocolo nas oficinas de redação oficial e digitação técnica ABNT2.
</p>

<p style="margin-bottom:14px; text-indent:32px; font-size:13px; line-height:1.7;">
  2. As turmas serão ministradas em ambiente híbrido (aulas remotas interativas e suporte em laboratório presencial no contraturno), sem qualquer repasse de recursos financeiros por parte da administração pública municipal, cabendo à nossa instituição fornecer toda a plataforma, corpo docente e materiais didáticos.
</p>

<p style="margin-bottom:14px; text-indent:32px; font-size:13px; line-height:1.7;">
  3. Certo de contarmos com a costumeira atenção e apoio de Vossa Senhoria em iniciativas voltadas ao aprimoramento dos serviços públicos prestados à sociedade rondoniense, coloco nossa equipe técnica à inteira disposição para o agendamento da reunião de assinatura do instrumento.
</p>

<p style="margin-bottom:32px; text-indent:32px; font-size:13px;">Respeitosamente,</p>

<div style="border-top:1px solid #475569; width:300px; padding-top:8px; margin-top:30px;">
  <p style="margin:0; font-weight:bold; font-size:13px;">Prof. Dr. Marcelo Vasconcelos</p>
  <p style="margin:0; font-size:12px; color:#64748b;">Diretor-Geral Institucional</p>
  <p style="margin:0; font-size:12px; color:#64748b;">Instituto MudarCurso de Educação Profissional</p>
</div>`,
  },
  {
    id: 'word-memorando-interno',
    title: 'Memorando Interno',
    icon: '📝',
    category: 'Comunicação Interna',
    summary: 'Comunicação interna ágil e objetiva entre setores da instituição com prazos e ações.',
    html: `<div style="background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #8b5cf6; padding:16px; margin-bottom:20px; border-radius:6px;">
  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
    <strong style="font-size:16px; color:#6d28d9; text-transform:uppercase;">Memorando Interno Nº 084/2026</strong>
    <span style="font-size:12px; color:#64748b;">Data: 24/10/2026</span>
  </div>
  <table style="width:100%; font-size:13px; border-collapse:collapse;">
    <tr>
      <td style="width:120px; font-weight:bold; color:#475569; padding:3px 0;">PARA:</td>
      <td style="color:#0f172a;">Todas as Coordenações Pedagógicas e Docentes do Typing Lab</td>
    </tr>
    <tr>
      <td style="font-weight:bold; color:#475569; padding:3px 0;">DE:</td>
      <td style="color:#0f172a;">Coordenação de Ensino e Avaliação Técnica</td>
    </tr>
    <tr>
      <td style="font-weight:bold; color:#475569; padding:3px 0;">ASSUNTO:</td>
      <td style="color:#6d28d9; font-weight:bold;">Aplicação do Novo Simulado Cronometrado de Digitação (Edição Novembro/2026)</td>
    </tr>
  </table>
</div>

<p style="font-size:13px; line-height:1.7; margin-bottom:12px;">
  Prezados Coordenadores e Professores,
</p>

<p style="font-size:13px; line-height:1.7; text-indent:24px; margin-bottom:12px;">
  Informamos que a partir do dia <strong>03 de novembro de 2026</strong> entrará em vigor o novo protocolo de avaliação prática para os módulos de digitação avançada e digitação rápida. A principal alteração consiste na obrigatoriedade do uso do <strong>Editor Avançado v2.0</strong> para a elaboração e submissão dos modelos de documentos oficiais por parte dos estudantes.
</p>

<p style="font-size:13px; line-height:1.7; font-weight:bold; color:#0f172a; margin-bottom:8px;">
  Ações Imediatas Requeridas:
</p>
<ul style="margin:0 0 16px 20px; font-size:13px; color:#334155; line-height:1.7;">
  <li><strong>Treinamento Docente:</strong> Sessão prática online no dia 28/10, às 19h, pelo link da Sala Virtual de Professores;</li>
  <li><strong>Verificação de Terminais:</strong> Checar se todos os teclados físicos possuem layout ABNT2 com a tecla "Ç" e os acentos funcionando perfeitamente;</li>
  <li><strong>Prazo de Envio das Notas:</strong> O lançamento das médias parciais deverá ocorrer impreterivelmente até 15/11 no módulo Gestão.</li>
</ul>

<p style="font-size:13px; line-height:1.7; margin-bottom:24px;">
  Contamos com o compromisso e a dedicação de todos para garantir que a transição ocorra de maneira fluida e proveitosa aos nossos alunos.
</p>

<p style="font-size:13px; color:#0f172a; margin:0;">
  Atenciosamente,<br>
  <strong>Profª. Renata Brandão</strong><br>
  <span style="font-size:12px; color:#64748b;">Coordenadora Pedagógica Geral • Ramal 214</span>
</p>`,
  },
  {
    id: 'word-declaracao',
    title: 'Declaração',
    icon: '📜',
    category: 'Documentos Pessoais & Oficiais',
    summary: 'Declaração oficial de matrícula e frequência com código de validação e fé pública.',
    html: `<div style="text-align:center; border-bottom:2px solid #0f172a; padding-bottom:14px; margin-bottom:28px;">
  <h1 style="margin:0; font-size:22px; color:#0f172a; letter-spacing:2px; text-transform:uppercase;">DECLARAÇÃO OFICIAL</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Protocolo Acadêmico Nº 2026.8841-DEC • Emissão em 24/10/2026</p>
</div>

<p style="font-size:14px; line-height:2; text-align:justify; text-indent:40px; color:#1e293b; margin-bottom:24px;">
  Declaramos, para os devidos fins de direito, comprovação de vínculo escolar e atendimento a exigências legais perante órgãos públicos, empresas empregadoras ou instituições de ensino superior, que o(a) estudante <strong>GABRIEL NOGUEIRA CAVALCANTE</strong>, brasileiro(a), solteiro(a), portador(a) do documento de identidade RG nº 2.894.102 SSP/RO e inscrito(a) no CPF sob o nº <strong>045.892.142-99</strong>, é aluno(a) regularmente matriculado(a) no curso de <strong>Informática Essencial, Redação Técnica e Digitação Profissional</strong>, sob o registro acadêmico nº <strong>2026-CT-0942</strong>.
</p>

<p style="font-size:14px; line-height:2; text-align:justify; text-indent:40px; color:#1e293b; margin-bottom:24px;">
  Informamos ainda que o(a) referido(a) estudante frequenta as atividades pedagógicas e práticas com índice global de assiduidade de <strong>94,5% (noventa e quatro vírgula cinco por cento)</strong> e média de aproveitamento de <strong>9,2 (nove vírgula dois)</strong>, mantendo conduta disciplinar exemplar nas dependências do laboratório de capacitação tecnológica.
</p>

<p style="font-size:14px; line-height:2; text-align:justify; text-indent:40px; color:#1e293b; margin-bottom:32px;">
  Por ser a mais límpida expressão da verdade e a pedido do(a) interessado(a), firmo a presente declaração para que produza todos os efeitos jurídicos e administrativos pertinentes.
</p>

<p style="font-size:13px; text-align:right; color:#475569; margin-bottom:48px;">Porto Velho/RO, 24 de Outubro de 2026.</p>

<div style="text-align:center; width:340px; margin:0 auto; border-top:1px solid #0f172a; padding-top:8px;">
  <strong style="font-size:13px; color:#0f172a;">Profª. Helena Dornelles Albuquerque</strong><br>
  <span style="font-size:12px; color:#64748b;">Secretária-Geral de Registro Acadêmico</span><br>
  <span style="font-size:11px; color:#94a3b8;">Portaria de Nomeação Nº 014/2024 — Reg. MEC 84.192</span>
</div>`,
  },
  {
    id: 'word-proposta-comercial',
    title: 'Proposta Comercial',
    icon: '💼',
    category: 'Vendas & Negócios',
    summary:
      'Proposta B2B completa com escopo, plano de investimento, entregáveis e aceite comercial.',
    html: `<div style="background:linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color:#ffffff; padding:24px; border-radius:10px; margin-bottom:24px;">
  <span style="font-size:12px; text-transform:uppercase; letter-spacing:1px; opacity:0.9;">Proposta Comercial Nº 2026/PROP-142</span>
  <h1 style="margin:6px 0 0; font-size:24px; font-weight:800;">Programa Corporativo de Produtividade & Digitação Ágil</h1>
  <p style="margin:6px 0 0; font-size:13px; opacity:0.95;">Preparada com exclusividade para: <strong>Construtora & Incorporadora Rio Madeira Ltda.</strong></p>
</div>

<div style="display:flex; justify-content:space-between; font-size:12px; color:#64748b; margin-bottom:20px; border-bottom:1px solid #e2e8f0; padding-bottom:8px;">
  <span><strong>Emissão:</strong> 24/10/2026</span>
  <span><strong>Validade da Proposta:</strong> 15 dias corridos (até 08/11/2026)</span>
  <span><strong>Consultor Responsável:</strong> Thiago Lacerda</span>
</div>

<h3 style="font-size:14px; color:#4338ca; text-transform:uppercase; margin:18px 0 6px;">1. Diagnóstico e Necessidade do Cliente</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  Com o crescimento no volume de obras e contratos de fornecedores, a equipe administrativa da CONTRATANTE identificou gargalos no tempo de emissão de relatórios de medição e no cadastro de ordens de serviço. Nossa solução reduzirá em até 40% esse tempo por meio de treinamento técnico imersivo e padronização digital de minutas.
</p>

<h3 style="font-size:14px; color:#4338ca; text-transform:uppercase; margin:18px 0 6px;">2. Escopo dos Serviços & Entregáveis</h3>
<ul style="margin:0 0 16px 20px; font-size:13px; color:#334155; line-height:1.7;">
  <li>Capacitação prática presencial e online para <strong>35 colaboradores</strong> dos setores de Suprimentos, Engenharia e Administrativo;</li>
  <li>Acesso por 12 meses à plataforma CtLabs com módulo de digitação rápida, editor avançado e biblioteca de modelos;</li>
  <li>Auditoria quinzenal com relatórios individuais de evolução (WPM, acurácia e taxa de erro) enviados ao RH;</li>
  <li>Certificado profissional reconhecido para cada colaborador aprovado no exame final (mínimo de 50 WPM).</li>
</ul>

<h3 style="font-size:14px; color:#4338ca; text-transform:uppercase; margin:18px 0 6px;">3. Tabela de Investimento e Condições</h3>
<table style="width:100%; border-collapse:collapse; margin-bottom:18px; font-size:13px;">
  <thead>
    <tr style="background:#eef2ff; border-bottom:2px solid #c7d2fe;">
      <th style="padding:10px; text-align:left; color:#3730a3;">Item</th>
      <th style="padding:10px; text-align:center; color:#3730a3;">Qtd.</th>
      <th style="padding:10px; text-align:right; color:#3730a3;">Valor Unit.</th>
      <th style="padding:10px; text-align:right; color:#3730a3;">Subtotal</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px;">Licença Corporativa Anual — Typing Lab + Editor Avançado</td>
      <td style="padding:8px 10px; text-align:center;">35</td>
      <td style="padding:8px 10px; text-align:right;">R$ 180,00</td>
      <td style="padding:8px 10px; text-align:right;">R$ 6.300,00</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px 10px;">Oficinas Práticas Presenciais In-Company (4 encontros de 3h)</td>
      <td style="padding:8px 10px; text-align:center;">1 turma</td>
      <td style="padding:8px 10px; text-align:right;">R$ 2.400,00</td>
      <td style="padding:8px 10px; text-align:right;">R$ 2.400,00</td>
    </tr>
    <tr style="background:#eef2ff; font-weight:bold;">
      <td colspan="3" style="padding:10px; text-align:right; color:#312e81;">Investimento Total:</td>
      <td style="padding:10px; text-align:right; color:#312e81; font-size:15px;">R$ 8.700,00</td>
    </tr>
  </tbody>
</table>

<p style="font-size:12px; color:#64748b; margin-bottom:20px;">
  <strong>Condição de Pagamento:</strong> Entrada de 40% no aceite e o saldo restante em 2 parcelas iguais com 30 e 60 dias (NF de Serviços com retenções fiscais inclusas).
</p>

<div style="border:1px dashed #6366f1; background:#f8fafc; padding:16px; border-radius:8px; margin-top:20px;">
  <p style="margin:0 0 12px; font-weight:bold; font-size:13px; color:#1e1b4b;">Termo de Aceite e Aprovação da Proposta:</p>
  <div style="display:flex; justify-content:space-between; align-items:flex-end;">
    <div style="width:60%;">
      <p style="font-size:12px; color:#64748b; margin:0 0 4px;">Assinatura do Responsável Legal:</p>
      <div style="border-bottom:1px solid #475569; height:24px;"></div>
      <p style="font-size:11px; color:#64748b; margin:4px 0 0;">Nome Completo / Cargo / Data do Aceite</p>
    </div>
    <div style="font-size:12px; color:#4338ca; font-weight:bold;">
      ✓ Proposta Homologada pelo MudarCurso
    </div>
  </div>
</div>`,
  },
  {
    id: 'word-plano-de-negocios',
    title: 'Plano de Negócios',
    icon: '📈',
    category: 'Estratégia & Empreendedorismo',
    summary: 'Estrutura executiva com proposta de valor, análise de mercado e projeção financeira.',
    html: `<div style="text-align:center; border-bottom:3px solid #10b981; padding-bottom:16px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#059669; text-transform:uppercase; letter-spacing:1.5px;">Documento Estratégico de Empreendimento</span>
  <h1 style="margin:6px 0 0; font-size:24px; color:#064e3b;">Plano de Negócios — Hub Educacional de Tecnologia Norte</h1>
  <p style="margin:4px 0 0; font-size:13px; color:#64748b;">Versão 3.2 — Porto Velho/RO — Outubro de 2026</p>
</div>

<h3 style="font-size:13.5px; color:#047857; text-transform:uppercase; margin:16px 0 6px;">1. Sumário Executivo</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  O <strong>Hub Educacional de Tecnologia Norte</strong> nasce para suprir o déficit de mão de obra qualificada nas áreas de automação administrativa, suporte em TI e gestão digital de processos no estado de Rondônia. Com metodologia centrada na prática (<em>learning by doing</em>) e uso extensivo de laboratórios virtuais, o projeto projeta capacitar 600 alunos no primeiro ano fiscal.
</p>

<h3 style="font-size:13.5px; color:#047857; text-transform:uppercase; margin:16px 0 6px;">2. Mercado e Análise da Concorrência</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  Pesquisa local com 84 empresas do setor agroindustrial, cooperativas de crédito e órgãos públicos revelou que <strong>73% dos gestores</strong> apontam a lentidão e os erros de redação técnica como o principal gargalo nas contratações de nível júnior. Nossos diferenciais competitivos incluem simuladores de digitação integrados ao portal e certificação emitida no mesmo dia da conclusão.
</p>

<h3 style="font-size:13.5px; color:#047857; text-transform:uppercase; margin:16px 0 6px;">3. Projeção Financeira e Retorno (Primeiro Ano)</h3>
<table style="width:100%; border-collapse:collapse; margin-bottom:16px; font-size:12.5px;">
  <thead>
    <tr style="background:#ecfdf5; border-bottom:2px solid #a7f3d0;">
      <th style="padding:8px 10px; text-align:left; color:#065f46;">Indicador Financeiro</th>
      <th style="padding:8px 10px; text-align:right; color:#065f46;">Valor Estimado</th>
      <th style="padding:8px 10px; text-align:left; color:#065f46;">Observações</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px;">Investimento Inicial (CAPEX)</td>
      <td style="padding:8px 10px; text-align:right; font-weight:bold;">R$ 95.000,00</td>
      <td style="padding:8px 10px;">Reforma, 30 terminais e servidores locais</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px 10px;">Custo Operacional Mensal (OPEX)</td>
      <td style="padding:8px 10px; text-align:right; font-weight:bold;">R$ 18.500,00</td>
      <td style="padding:8px 10px;">Folha, aluguel, links dedicados e marketing</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px;">Faturamento Médio Mensal (Mês 6 em diante)</td>
      <td style="padding:8px 10px; text-align:right; font-weight:bold; color:#059669;">R$ 42.000,00</td>
      <td style="padding:8px 10px;">120 alunos ativos com ticket médio de R$ 350</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px 10px;">Ponto de Equilíbrio (Break-Even Point)</td>
      <td style="padding:8px 10px; text-align:right; font-weight:bold;">5º Mês</td>
      <td style="padding:8px 10px;">Com 65 alunos matriculados</td>
    </tr>
  </tbody>
</table>

<p style="font-size:12px; color:#64748b;">
  Elaborado por: <strong>Equipe de Planejamento e Estratégia MudarCurso</strong> • Contato: diretoria@mudarcurso.com.br
</p>`,
  },
  {
    id: 'word-termo-responsabilidade',
    title: 'Termo de Responsabilidade',
    icon: '⚖️',
    category: 'Segurança & Patrimônio',
    summary:
      'Termo de entrega e cautela de bens e equipamentos tecnológicos com inventário detalhado.',
    html: `<div style="text-align:center; border-bottom:2px solid #b45309; padding-bottom:14px; margin-bottom:20px;">
  <h2 style="margin:0; font-size:18px; color:#78350f; text-transform:uppercase;">Termo de Responsabilidade e Cautela de Equipamentos</h2>
  <p style="margin:4px 0 0; font-size:12px; color:#92400e;">Patrimônio Institucional • Departamento de TI e Infraestrutura</p>
</div>

<p style="font-size:13px; line-height:1.7; text-align:justify; margin-bottom:14px;">
  Pelo presente termo, eu, <strong>Juliano Ramos Vasconcelos</strong>, brasileiro, portador da Cédula de Identidade RG nº 3.190.482 SSP/RO, inscrito no CPF sob o nº <strong>712.493.012-34</strong>, ocupante da função de <strong>Monitor de Laboratório de Informática</strong>, declaro para os devidos fins ter recebido da empresa <strong>MudarCurso Cursos e Treinamentos Ltda.</strong>, a título de cautela de trabalho, em perfeito estado de conservação e pleno funcionamento, os seguintes bens patrimoniados:
</p>

<table style="width:100%; border-collapse:collapse; margin-bottom:16px; font-size:12.5px;">
  <thead>
    <tr style="background:#fef3c7; border-bottom:2px solid #fde68a;">
      <th style="padding:8px; text-align:center; color:#78350f;">Tombo/Patrimônio</th>
      <th style="padding:8px; text-align:left; color:#78350f;">Descrição Detalhada do Item</th>
      <th style="padding:8px; text-align:center; color:#78350f;">Nº de Série</th>
      <th style="padding:8px; text-align:center; color:#78350f;">Estado de Uso</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px; text-align:center; font-weight:bold;">PAT-2026-0412</td>
      <td style="padding:8px;">Notebook Dell Vostro 3520 Core i5 16GB SSD 512GB</td>
      <td style="padding:8px; text-align:center; font-family:monospace;">BR-8821940-X</td>
      <td style="padding:8px; text-align:center; color:#15803d; font-weight:bold;">Novo / Excelente</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px; text-align:center; font-weight:bold;">PAT-2026-0413</td>
      <td style="padding:8px;">Teclado Mecânico ABNT2 USB Redragon Kumara</td>
      <td style="padding:8px; text-align:center; font-family:monospace;">RD-5510-RO</td>
      <td style="padding:8px; text-align:center; color:#15803d; font-weight:bold;">Novo / Excelente</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px; text-align:center; font-weight:bold;">PAT-2026-0414</td>
      <td style="padding:8px;">Headset Profissional com Cancelamento de Ruído JBL</td>
      <td style="padding:8px; text-align:center; font-family:monospace;">JB-77042-BR</td>
      <td style="padding:8px; text-align:center; color:#15803d; font-weight:bold;">Novo / Excelente</td>
    </tr>
  </tbody>
</table>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  Comprometo-me expressamente a:
</p>
<ul style="margin:0 0 16px 20px; font-size:12.5px; color:#334155; line-height:1.6;">
  <li>Zelar pela guarda, integridade e correto manuseio de todos os itens acima relacionados;</li>
  <li>Utilizar os equipamentos única e exclusivamente no exercício das minhas funções institucionais;</li>
  <li>Comunicar imediatamente à gerência de TI qualquer anomalia física, defeito elétrico ou extravio;</li>
  <li>Devolver os bens de forma imediata quando solicitado ou por ocasião do término do vínculo funcional.</li>
</ul>

<p style="font-size:13px; margin-bottom:32px;">Porto Velho/RO, 24 de Outubro de 2026.</p>

<table style="width:100%; border:none;">
  <tr>
    <td style="width:50%; text-align:center; padding:10px;">
      <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:6px;">
        <strong style="font-size:12px;">Juliano Ramos Vasconcelos</strong><br>
        <span style="font-size:11px; color:#64748b;">Colaborador Responsável (CPF 712.493.012-34)</span>
      </div>
    </td>
    <td style="width:50%; text-align:center; padding:10px;">
      <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:6px;">
        <strong style="font-size:12px;">Rodrigo Fonseca</strong><br>
        <span style="font-size:11px; color:#64748b;">Gerente de Infraestrutura e TI (MudarCurso)</span>
      </div>
    </td>
  </tr>
</table>`,
  },
  {
    id: 'word-newsletter-email',
    title: 'Newsletter / E-mail Marketing',
    icon: '📬',
    category: 'Comunicação & Marketing',
    summary: 'Boletim digital com chamada de impacto, novidades da semana e botão de ação.',
    html: `<div style="max-width:600px; margin:0 auto; border:1px solid #e2e8f0; border-radius:12px; overflow:hidden; font-family:Arial, sans-serif;">
  <div style="background:#7c3aed; color:#ffffff; padding:24px; text-align:center;">
    <span style="font-size:11px; text-transform:uppercase; letter-spacing:2px; opacity:0.85;">Boletim Semanal de Tecnologia & Carreira</span>
    <h1 style="margin:8px 0 0; font-size:22px; font-weight:800;">Portal MudarCurso — Edição #42</h1>
    <p style="margin:4px 0 0; font-size:13px; opacity:0.9;">As melhores dicas para turbinar sua digitação e conquistar sua vaga dos sonhos</p>
  </div>

  <div style="padding:24px; color:#334155; line-height:1.6; font-size:13.5px;">
    <p style="margin-top:0;">Olá, <strong>Lucas</strong>! Tudo bem por aí? 👋</p>

    <p>
      Você sabia que um profissional que digita acima de <strong>60 palavras por minuto (WPM)</strong> economiza em média <strong>21 dias úteis por ano</strong> em rotinas de redação e resposta a e-mails?
    </p>

    <div style="background:#f5f3ff; border-left:4px solid #7c3aed; padding:12px 16px; margin:20px 0; border-radius:0 8px 8px 0;">
      <strong style="color:#6d28d9; font-size:14px;">🚀 Destaque da Semana:</strong>
      <p style="margin:4px 0 0; font-size:13px; color:#4c1d95;">
        O <strong>Editor Avançado v2.0</strong> já está liberado no seu painel de estudos com mais de 20 modelos profissionais prontos para edição no Word e planilhas dinâmicas em Excel.
      </p>
    </div>

    <h3 style="color:#1e1b4b; font-size:15px; margin:20px 0 8px;">O que rolou de novo no laboratório:</h3>
    <ul style="margin:0 0 20px 20px; padding:0;">
      <li style="margin-bottom:6px;"><strong>Novo Simulado ABNT2:</strong> treine pontuação complexa e caracteres especiais sem travar;</li>
      <li style="margin-bottom:6px;"><strong>Ranking Semanal:</strong> veja sua posição no ranking geral de velocidade contra outros alunos;</li>
      <li style="margin-bottom:6px;"><strong>Certificação Relâmpago:</strong> alcance 50 WPM e emita seu certificado digital na hora.</li>
    </ul>

    <div style="text-align:center; margin:30px 0 20px;">
      <a href="#lab-pratico" style="background:#7c3aed; color:#ffffff; padding:12px 28px; text-decoration:none; border-radius:8px; font-weight:bold; font-size:14px; display:inline-block;">
        Acessar Meu Treino Agora ⚡
      </a>
    </div>

    <p style="font-size:12px; color:#64748b; margin-top:24px; border-top:1px solid #e2e8f0; padding-top:16px;">
      Bons estudos e conte sempre com nossa equipe pedagógica!<br>
      <strong>Equipe MudarCurso</strong> • WhatsApp Pedagógico: (69) 99268-0811
    </p>
  </div>
</div>`,
  },
  {
    id: 'word-manual-procedimentos',
    title: 'Manual de Procedimentos',
    icon: '📚',
    category: 'Processos & Qualidade',
    summary:
      'Procedimento Operacional Padrão (POP) detalhado com passo a passo e controle de revisão.',
    html: `<div style="border-bottom:3px solid #6366f1; padding-bottom:12px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#4f46e5; text-transform:uppercase; letter-spacing:1px;">Procedimento Operacional Padrão (POP-TI-012)</span>
  <h1 style="margin:4px 0 0; font-size:20px; color:#1e1b4b;">Protocolo de Início de Aula e Calibração dos Teclados no Typing Lab</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Responsável Técnico: Equipe de Monitores • Revisão: 04 • Vigência: 2026/2027</p>
</div>

<h3 style="font-size:13px; color:#4338ca; text-transform:uppercase; margin:16px 0 6px;">1. Finalidade</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  Padronizar a rotina de abertura, teste funcional dos periféricos e liberação das estações de trabalho para as turmas presenciais do Laboratório Prático de Digitação do Portal MudarCurso.
</p>

<h3 style="font-size:13px; color:#4338ca; text-transform:uppercase; margin:16px 0 6px;">2. Sequência Operacional Passo a Passo</h3>
<ol style="margin:0 0 16px 20px; font-size:13px; color:#334155; line-height:1.8;">
  <li><strong>15 minutos antes da aula:</strong> Ligar a régua principal de alimentação das 30 estações e verificar se os switches de rede estão sincronizados (LEDs verdes contínuos);</li>
  <li><strong>Higienização:</strong> Passar pano de microfibra levemente umedecido em álcool isopropílico 70% sobre as superfícies dos teclados mecânicos e apoios de pulso;</li>
  <li><strong>Teste de Disposição ABNT2:</strong> Abrir o terminal de teste rápido e conferir o acionamento das teclas críticas: "Ç", "~", "^", "Alt Gr" e barra de espaço;</li>
  <li><strong>Inicialização da Aplicação:</strong> Abrir o navegador Google Chrome no endereço oficial <code>/typing-lab/editor-avancado</code> em modo tela cheia (F11);</li>
  <li><strong>Acolhimento da Turma:</strong> Orientar os estudantes a posicionarem os dedos nas teclas-guia <strong>F</strong> e <strong>J</strong> antes de clicar em "Iniciar Simulado".</li>
</ol>

<h3 style="font-size:13px; color:#4338ca; text-transform:uppercase; margin:16px 0 6px;">3. Tratamento de Não Conformidades</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:8px;">
  Caso qualquer teclado apresente teclas travando ou tempo de resposta inconsistente, o monitor deverá substituir imediatamente pelo periférico reserva (Armário B2) e etiquetar a peça avariada para manutenção preventiva.
</p>

<p style="margin-top:24px; font-size:12px; color:#64748b;">
  Homologado pela Coordenação Pedagógica em 15/10/2026.
</p>`,
  },
  {
    id: 'word-plano-de-aula',
    title: 'Plano de Aula',
    icon: '🎓',
    category: 'Pedagógico & Ensino',
    summary:
      'Planejamento didático alinhado com BNCC/ABNT, competências, recursos e critérios de avaliação.',
    html: `<div style="border-left:5px solid #ec4899; padding-left:16px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#db2777; text-transform:uppercase; letter-spacing:1px;">Plano de Aula Pedagógico Individual</span>
  <h1 style="margin:4px 0 0; font-size:20px; color:#0f172a;">Módulo 03: Domínio da Linha Central e Acurácia na Digitação ABNT2</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Curso: Informática & Digitação Profissional • Turma 2026.2 • Duração: 2 horas/aula</p>
</div>

<table style="width:100%; border-collapse:collapse; margin-bottom:16px; font-size:12.5px;">
  <tr style="border-bottom:1px solid #e2e8f0;">
    <td style="padding:6px 0; font-weight:bold; width:140px; color:#475569;">Professor Regente:</td>
    <td style="color:#0f172a;">Prof. Anderson Figueiredo de Oliveira</td>
  </tr>
  <tr style="border-bottom:1px solid #e2e8f0;">
    <td style="padding:6px 0; font-weight:bold; color:#475569;">Carga Horária:</td>
    <td style="color:#0f172a;">120 minutos (40 min teoria e postura + 80 min prática no simulador)</td>
  </tr>
  <tr style="border-bottom:1px solid #e2e8f0;">
    <td style="padding:6px 0; font-weight:bold; color:#475569;">Público-Alvo:</td>
    <td style="color:#0f172a;">Jovens e adultos em preparação para o primeiro emprego e concursos públicos</td>
  </tr>
</table>

<h3 style="font-size:13px; color:#db2777; text-transform:uppercase; margin:16px 0 6px;">1. Objetivos de Aprendizagem</h3>
<ul style="margin:0 0 14px 20px; font-size:13px; color:#334155; line-height:1.7;">
  <li>Fixar a postura ergonômica correta (antebraços a 90º, coluna reta e punhos suspensos);</li>
  <li>Memorizar a digitação tátil das 8 teclas da linha-guia (A-S-D-F e J-K-L-Ç) sem olhar para o teclado;</li>
  <li>Alcançar velocidade mínima individual de 28 WPM com precisão igual ou superior a 96%.</li>
</ul>

<h3 style="font-size:13px; color:#db2777; text-transform:uppercase; margin:16px 0 6px;">2. Roteiro e Cronograma da Sessão</h3>
<ol style="margin:0 0 14px 20px; font-size:13px; color:#334155; line-height:1.7;">
  <li><strong>00–20 min:</strong> Aquecimento digital, ginástica laboral para punhos e demonstração no projetor;</li>
  <li><strong>20–60 min:</strong> Bateria prática 1 — Exercícios de repetição fonética e combinações da linha média;</li>
  <li><strong>60–70 min:</strong> Intervalo pedagógico e hidratação;</li>
  <li><strong>70–110 min:</strong> Bateria prática 2 — Texto contextualizado no Editor Avançado v2.0 (Carta Comercial de exemplo);</li>
  <li><strong>110–120 min:</strong> Feedback individual, registro dos WPMs no portal e tarefas para a próxima aula.</li>
</ol>

<h3 style="font-size:13px; color:#db2777; text-transform:uppercase; margin:16px 0 6px;">3. Instrumentos de Avaliação</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin:0;">
  Avaliação formativa ao vivo pelo painel do professor, com extração automática da taxa de erros, velocidade em palavras por minuto (WPM) e regularidade no ritmo dos toques.
</p>`,
  },
  {
    id: 'word-recibo-pagamento',
    title: 'Recibo de Pagamento',
    icon: '🧾',
    category: 'Financeiro & Pagamentos',
    summary:
      'Comprovante com quitação rasa, valores por extenso, discriminação do serviço e assinatura.',
    html: `<div style="border:2px solid #0f172a; padding:24px; border-radius:8px; max-width:680px; margin:0 auto; background:#ffffff;">
  <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:16px;">
    <div>
      <h2 style="margin:0; font-size:20px; color:#0f172a; text-transform:uppercase; letter-spacing:1px;">RECIBO DE PAGAMENTO</h2>
      <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Nº 2026/0891 • 1ª Via do Pagador</p>
    </div>
    <div style="background:#f1f5f9; border:2px solid #0f172a; padding:8px 16px; border-radius:6px; text-align:right;">
      <span style="font-size:11px; font-weight:bold; color:#475569; text-transform:uppercase;">VALOR TOTAL:</span><br>
      <strong style="font-size:20px; color:#0f172a;">R$ 1.350,00</strong>
    </div>
  </div>

  <p style="font-size:13.5px; line-height:1.9; text-align:justify; color:#1e293b; margin-bottom:16px;">
    Recebi(emos) de <strong>CONSTRUTORA E URBANIZADORA RIO MADEIRA LTDA.</strong>, inscrita no CNPJ sob o nº <strong>04.819.240/0001-92</strong>, com sede na Av. Tiradentes, nº 1.400, Bairro Industrial, Porto Velho/RO, a importância líquida de <strong>R$ 1.350,00 (um mil, trezentos e cinquenta reais)</strong>, pago em moeda corrente nacional através de transferência bancária via PIX identificado (Chave: 69992680811).
  </p>

  <div style="background:#f8fafc; border:1px solid #cbd5e1; padding:12px; border-radius:6px; margin-bottom:18px;">
    <strong style="font-size:12.5px; color:#334155;">Referente a:</strong>
    <p style="margin:4px 0 0; font-size:12.5px; color:#475569; line-height:1.6;">
      Serviços técnicos de treinamento corporativo, calibração ergonômica de postos de trabalho e aplicação de exames práticos de digitação para a turma de 15 operadores administrativos, referente ao mês de Outubro/2026.
    </p>
  </div>

  <p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:28px;">
    Para maior clareza e firmeza do que aqui consta, firmo o presente recibo dando ao pagador plena, rasa, geral e irrevogável quitação de todo o valor discriminado acima.
  </p>

  <p style="font-size:13px; color:#475569; margin-bottom:40px; text-align:right;">
    Porto Velho/RO, 24 de Outubro de 2026.
  </p>

  <div style="width:340px; margin-left:auto; text-align:center; border-top:1px solid #0f172a; padding-top:8px;">
    <strong style="font-size:13px; color:#0f172a;">MudarCurso Cursos e Treinamentos Ltda.</strong><br>
    <span style="font-size:12px; color:#64748b;">CNPJ: 38.412.980/0001-45</span><br>
    <span style="font-size:11px; color:#94a3b8;">Emitido eletronicamente via Sistema Financeiro Integrado</span>
  </div>
</div>`,
  },
  {
    id: 'word-regulamento-interno',
    title: 'Regulamento Interno',
    icon: '📗',
    category: 'Regulatório & Compliance',
    summary: 'Normas de convivência, uso dos laboratórios, frequência e diretrizes de conduta.',
    html: `<div style="text-align:center; border-bottom:2px solid #059669; padding-bottom:14px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#059669; text-transform:uppercase; letter-spacing:1px;">Normativa Institucional Nº 02/2026</span>
  <h1 style="margin:4px 0 0; font-size:20px; color:#064e3b;">Regulamento Interno de Uso dos Laboratórios Práticos</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Aprovado pela Diretoria Geral • Aplicável a Alunos, Professores e Visitantes</p>
</div>

<h3 style="font-size:13px; color:#047857; text-transform:uppercase; margin:16px 0 4px;">Capítulo I — Das Disposições Gerais</h3>
<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>Art. 1º</strong> Os Laboratórios de Informática e Digitação Técnica CtLabs destinam-se exclusivamente ao desenvolvimento de atividades acadêmicas, simulações de digitação rápida e exames oficiais de proficiência.
</p>

<h3 style="font-size:13px; color:#047857; text-transform:uppercase; margin:16px 0 4px;">Capítulo II — Dos Direitos dos Alunos</h3>
<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>Art. 2º</strong> São direitos assegurados a todos os estudantes regularmente matriculados:<br>
  I. Acesso a computadores atualizados com teclado mecânico ergonômico padrão ABNT2;<br>
  II. Apoio contínuo de monitores pedagógicos durante o horário de plantão presencial;<br>
  III. Acompanhamento transparente de suas métricas no histórico individual de digitação.
</p>

<h3 style="font-size:13px; color:#047857; text-transform:uppercase; margin:16px 0 4px;">Capítulo III — Dos Deveres e Vedações</h3>
<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:10px;">
  <strong>Art. 3º</strong> É terminantemente proibido nas dependências dos laboratórios:<br>
  a) O consumo de alimentos ou bebidas abertas próximo às bancadas de computadores;<br>
  b) A alteração de configurações de rede ou instalação de softwares não autorizados;<br>
  c) A desconexão ou troca voluntária de periféricos entre diferentes estações sem autorização do monitor.
</p>

<h3 style="font-size:13px; color:#047857; text-transform:uppercase; margin:16px 0 4px;">Capítulo IV — Das Penalidades</h3>
<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:14px;">
  <strong>Art. 4º</strong> O descumprimento das normas sujeitará o infrator às sanções de advertência verbal, advertência formal por escrito e, em caso de reincidência com dano material doloso, suspensão temporária com obrigação de ressarcimento do bem avariado.
</p>

<p style="font-size:12px; color:#64748b; margin-top:20px;">
  Porto Velho/RO, 10 de Outubro de 2026 • Diretoria de Compliance e Gestão Pedagógica.
</p>`,
  },
  {
    id: 'word-briefing-projeto',
    title: 'Briefing de Projeto',
    icon: '🎯',
    category: 'Projetos & Inovação',
    summary: 'Briefing de alinhamento com escopo, persona, tom de voz, entregáveis e cronograma.',
    html: `<div style="background:#fdf2f8; border:1px solid #fbcfe8; border-left:5px solid #db2777; padding:18px; border-radius:8px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#be185d; text-transform:uppercase;">Briefing Estratégico de Projeto Nº 2026/04</span>
  <h1 style="margin:4px 0 0; font-size:22px; color:#831843;">Novo Portal do Aluno & Editor Avançado v2.0</h1>
  <p style="margin:4px 0 0; font-size:12.5px; color:#9d174d;">Cliente Interno: Coordenação Pedagógica • Execução: Squad Tecnologia MudarCurso</p>
</div>

<h3 style="font-size:13.5px; color:#9d174d; text-transform:uppercase; margin:16px 0 6px;">1. Objetivo Geral do Projeto</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  Proporcionar aos alunos do laboratório uma experiência de edição de documentos rica, fluida e 100% prática, com templates reais em português (Word e Excel) que reproduzam com extrema fidelidade as demandas do mercado de trabalho moderno.
</p>

<h3 style="font-size:13.5px; color:#9d174d; text-transform:uppercase; margin:16px 0 6px;">2. Público-Alvo e Persona</h3>
<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:12px;">
  Jovens e adultos entre 16 e 45 anos que buscam qualificação profissional rápida em Rondônia, com foco em rotinas de escritório, redação comercial assertiva e preenchimento ágil de planilhas de controle financeiro.
</p>

<h3 style="font-size:13.5px; color:#9d174d; text-transform:uppercase; margin:16px 0 6px;">3. Entregáveis Essenciais</h3>
<ul style="margin:0 0 16px 20px; font-size:13px; color:#334155; line-height:1.7;">
  <li><strong>20 Modelos Word Completos:</strong> documentos formatados com conteúdo realista editável;</li>
  <li><strong>17 Modelos Excel Dinâmicos:</strong> planilhas com fórmulas ativas (=SUM, médias, projeções e cálculos);</li>
  <li><strong>Função Inserir vs Substituir:</strong> capacidade de anexar o modelo ao documento já aberto;</li>
  <li><strong>Exportação Multi-formato:</strong> suporte a HTML, CSV e prévia de impressão A4.</li>
</ul>

<h3 style="font-size:13.5px; color:#9d174d; text-transform:uppercase; margin:16px 0 6px;">4. Marcos e Prazos</h3>
<p style="font-size:12.5px; line-height:1.7; color:#475569;">
  • <strong>Etapa 1:</strong> Modelagem dos dados e fórmulas — <em>24/10/2026 (Concluído)</em><br>
  • <strong>Etapa 2:</strong> Validação com os professores do Typing Lab — <em>28/10/2026</em><br>
  • <strong>Etapa 3:</strong> Lançamento para 100% da base de estudantes — <em>01/11/2026</em>
</p>`,
  },
  {
    id: 'word-checklist-entrega',
    title: 'Checklist de Entrega',
    icon: '✅',
    category: 'Qualidade & Auditoria',
    summary:
      'Relação de itens verificados, validação técnica, aprovação de cliente e assinatura de aceite.',
    html: `<div style="border-bottom:2px solid #16a34a; padding-bottom:12px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#15803d; text-transform:uppercase;">Protocolo de Controle de Qualidade</span>
  <h1 style="margin:4px 0 0; font-size:20px; color:#14532d;">Checklist Oficial de Entrega de Projeto Educacional</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Projeto: Implantação do Typing Lab Corporativo • Cliente: Grupo Amazônia Logística</p>
</div>

<p style="font-size:13px; line-height:1.7; color:#334155; margin-bottom:14px;">
  Todos os itens abaixo foram conferidos presencialmente e validados em conformidade com o Termo de Referência Técnica:
</p>

<table style="width:100%; border-collapse:collapse; margin-bottom:18px; font-size:13px;">
  <thead>
    <tr style="background:#f0fdf4; border-bottom:2px solid #bbf7d0;">
      <th style="padding:8px 10px; text-align:center; width:40px; color:#166534;">Status</th>
      <th style="padding:8px 10px; text-align:left; color:#166534;">Etapa / Item Auditado</th>
      <th style="padding:8px 10px; text-align:center; color:#166534;">Data</th>
      <th style="padding:8px 10px; text-align:center; color:#166534;">Auditor Responsável</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px; text-align:center; font-size:15px; color:#16a34a;">☑</td>
      <td style="padding:8px 10px;">Instalação física e cabeamento estruturado das 25 estações</td>
      <td style="padding:8px 10px; text-align:center;">20/10/2026</td>
      <td style="padding:8px 10px; text-align:center;">Eng. Rodrigo F.</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px 10px; text-align:center; font-size:15px; color:#16a34a;">☑</td>
      <td style="padding:8px 10px;">Calibração dos teclados mecânicos ABNT2 com teste de digitação</td>
      <td style="padding:8px 10px; text-align:center;">21/10/2026</td>
      <td style="padding:8px 10px; text-align:center;">Mon. Juliano R.</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px; text-align:center; font-size:15px; color:#16a34a;">☑</td>
      <td style="padding:8px 10px;">Acesso individual configurado para os 35 colaboradores cadastrados</td>
      <td style="padding:8px 10px; text-align:center;">22/10/2026</td>
      <td style="padding:8px 10px; text-align:center;">Profª. Renata B.</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#fafafa;">
      <td style="padding:8px 10px; text-align:center; font-size:15px; color:#16a34a;">☑</td>
      <td style="padding:8px 10px;">Oficina inaugural de alinhamento com a diretoria de Recursos Humanos</td>
      <td style="padding:8px 10px; text-align:center;">23/10/2026</td>
      <td style="padding:8px 10px; text-align:center;">Dr. Fernando A.</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px; text-align:center; font-size:15px; color:#16a34a;">☑</td>
      <td style="padding:8px 10px;">Entrega do manual de operações e credenciais de administrador</td>
      <td style="padding:8px 10px; text-align:center;">24/10/2026</td>
      <td style="padding:8px 10px; text-align:center;">Lucas A.</td>
    </tr>
  </tbody>
</table>

<div style="background:#f8fafc; border:1px solid #e2e8f0; padding:16px; border-radius:8px; margin-top:20px;">
  <p style="margin:0 0 16px; font-weight:bold; font-size:13px; color:#0f172a;">Homologação Final da Entrega:</p>
  <table style="width:100%; border:none;">
    <tr>
      <td style="width:50%; text-align:center; padding:8px;">
        <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:6px;">
          <strong style="font-size:12px;">Lucas Andrade Silva</strong><br>
          <span style="font-size:11px; color:#64748b;">Gestor de Projetos — MudarCurso</span>
        </div>
      </td>
      <td style="width:50%; text-align:center; padding:8px;">
        <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:6px;">
          <strong style="font-size:12px;">Mariana Vasconcelos</strong><br>
          <span style="font-size:11px; color:#64748b;">Representante do Cliente (Aceite Definitivo)</span>
        </div>
      </td>
    </tr>
  </table>
</div>`,
  },
  {
    id: 'word-ordem-de-servico',
    title: 'Ordem de Serviço',
    icon: '🔧',
    category: 'Operações & TI',
    summary:
      'OS formal de suporte, manutenção técnica, peças utilizadas e assinatura de conclusão.',
    html: `<div style="border:2px solid #0f172a; padding:20px; border-radius:8px; background:#ffffff;">
  <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0f172a; padding-bottom:10px; margin-bottom:14px;">
    <div>
      <h2 style="margin:0; font-size:18px; color:#0f172a; text-transform:uppercase;">ORDEM DE SERVIÇO Nº 2026/OS-0512</h2>
      <p style="margin:2px 0 0; font-size:12px; color:#64748b;">Departamento de Suporte e Infraestrutura de TI</p>
    </div>
    <div style="text-align:right;">
      <span style="background:#fee2e2; color:#b91c1c; font-weight:bold; font-size:11px; padding:4px 8px; border-radius:4px; text-transform:uppercase;">Prioridade: Alta</span><br>
      <span style="font-size:11px; color:#64748b;">Abertura: 24/10/2026 às 08h30</span>
    </div>
  </div>

  <table style="width:100%; border-collapse:collapse; margin-bottom:14px; font-size:12.5px;">
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:6px 0; font-weight:bold; width:130px; color:#475569;">Solicitante:</td>
      <td style="color:#0f172a;">Profª. Camila Siqueira (Coordenação de Laboratórios)</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:6px 0; font-weight:bold; color:#475569;">Local do Atendimento:</td>
      <td style="color:#0f172a;">Laboratório de Digitação 01 — Bancadas 08 a 12</td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:6px 0; font-weight:bold; color:#475569;">Técnico Responsável:</td>
      <td style="color:#0f172a;">Rodrigo Fonseca — Matrícula TI-882</td>
    </tr>
  </table>

  <h3 style="font-size:12.5px; color:#0f172a; text-transform:uppercase; margin:12px 0 4px;">1. Diagnóstico do Problema Relatado</h3>
  <p style="font-size:12.5px; line-height:1.6; color:#334155; margin-bottom:12px;">
    Cinco estações de trabalho apresentaram intermitência na conexão com a rede local durante a realização de testes de velocidade, além de resposta travada em duas teclas do terminal nº 09.
  </p>

  <h3 style="font-size:12.5px; color:#0f172a; text-transform:uppercase; margin:12px 0 4px;">2. Serviços Executados e Peças Substituídas</h3>
  <ul style="margin:0 0 14px 20px; font-size:12.5px; color:#334155; line-height:1.6;">
    <li>Climpagem e substituição de 3 conectores RJ45 categoria 6 do switch principal;</li>
    <li>Substituição dos switches mecânicos Outemu Blue das teclas "L" e "Enter" na estação 09;</li>
    <li>Limpeza interna dos contatos e teste de latência (ping estável a 1ms sem perda de pacotes).</li>
  </ul>

  <h3 style="font-size:12.5px; color:#0f172a; text-transform:uppercase; margin:12px 0 4px;">3. Conclusão e Liberação Técnica</h3>
  <p style="font-size:12.5px; line-height:1.6; color:#15803d; font-weight:bold; margin-bottom:24px;">
    ✓ Equipamentos testados, calibrados e liberados para uso dos alunos às 11h15 do dia 24/10/2026.
  </p>

  <table style="width:100%; border:none;">
    <tr>
      <td style="width:50%; text-align:center; padding:6px;">
        <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:4px;">
          <strong style="font-size:11px;">Rodrigo Fonseca</strong><br>
          <span style="font-size:10.5px; color:#64748b;">Técnico Responsável pela Execução</span>
        </div>
      </td>
      <td style="width:50%; text-align:center; padding:6px;">
        <div style="border-top:1px solid #475569; width:85%; margin:0 auto; padding-top:4px;">
          <strong style="font-size:11px;">Camila Siqueira</strong><br>
          <span style="font-size:10.5px; color:#64748b;">Aceite da Coordenação Solicitante</span>
        </div>
      </td>
    </tr>
  </table>
</div>`,
  },
  {
    id: 'word-plano-de-aula-semanal',
    title: 'Plano de Aula (Semanal)',
    icon: '🗓️',
    category: 'Pedagógico & Ensino',
    summary: 'Cronograma pedagógico semanal com objetivos diários de segunda a sexta-feira.',
    html: `<div style="border-bottom:3px solid #f59e0b; padding-bottom:12px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#d97706; text-transform:uppercase; letter-spacing:1px;">Planejamento Pedagógico Semanal</span>
  <h1 style="margin:4px 0 0; font-size:20px; color:#78350f;">Cronograma de Treinamento e Imersão Prática em Digitação</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Semana 42 (26 a 30 de Outubro de 2026) • Turma: Manhã (08h00 às 10h00)</p>
</div>

<div style="display:flex; flex-direction:column; gap:12px; font-size:12.5px;">
  <div style="background:#fffbeb; border:1px solid #fde68a; padding:12px; border-radius:6px;">
    <strong style="color:#b45309;">SEGUNDA-FEIRA — Diagnóstico Inicial e Linha Superior do Teclado (Q-W-E-R-T-Y)</strong>
    <p style="margin:4px 0 0; color:#475569; line-height:1.6;">
      Atividade: Teste de velocidade de 3 minutos para aferir o ponto de partida individual. Exercícios de alcance dos dedos indicadores e médios para as teclas superiores. Meta da sessão: 30 WPM.
    </p>
  </div>

  <div style="background:#f8fafc; border:1px solid #e2e8f0; padding:12px; border-radius:6px;">
    <strong style="color:#1e293b;">TERÇA-FEIRA — Domínio da Linha Inferior (Z-X-C-V-B-N-M) e Pontuação</strong>
    <p style="margin:4px 0 0; color:#475569; line-height:1.6;">
      Atividade: Exercícios de flexão dos dedos mínimos e anelares para vírgula, ponto e barra. Treino específico de digitação de parágrafos sem recuo de mão.
    </p>
  </div>

  <div style="background:#fffbeb; border:1px solid #fde68a; padding:12px; border-radius:6px;">
    <strong style="color:#b45309;">QUARTA-FEIRA — Números, Símbolos Corporativos e Tecla Shift</strong>
    <p style="margin:4px 0 0; color:#475569; line-height:1.6;">
      Atividade: Prática com a linha numérica superior e caracteres @, #, $, %, &, *, parênteses e aspas. Simulação de preenchimento de cadastro de clientes com CPF e CNPJ.
    </p>
  </div>

  <div style="background:#f8fafc; border:1px solid #e2e8f0; padding:12px; border-radius:6px;">
    <strong style="color:#1e293b;">QUINTA-FEIRA — Redação Prática no Editor Avançado (Carta Comercial e Ata)</strong>
    <p style="margin:4px 0 0; color:#475569; line-height:1.6;">
      Atividade: Produção de documentos formais completos utilizando os modelos nativos do portal. Foco em formatação, revisão ortográfica e rapidez no teclado.
    </p>
  </div>

  <div style="background:#f0fdf4; border:1px solid #bbf7d0; padding:12px; border-radius:6px;">
    <strong style="color:#15803d;">SEXTA-FEIRA — Grande Simulado Cronometrado e Emissão de Certificados</strong>
    <p style="margin:4px 0 0; color:#166534; line-height:1.6;">
      Atividade: Avaliação oficial de 10 minutos com contagem em tempo real de WPM e precisão ABNT2. Publicação no ranking semanal e entrega dos certificados aos aprovados (meta &ge; 45 WPM).
    </p>
  </div>
</div>

<p style="margin-top:20px; font-size:12px; color:#64748b;">
  Docente Responsável: <strong>Prof. Anderson Figueiredo de Oliveira</strong> • Aprovado pela Coordenação Pedagógica.
</p>`,
  },
  {
    id: 'word-email-formal',
    title: 'E-mail Formal Corporativo',
    icon: '✉️',
    category: 'Comunicação Empresarial',
    summary:
      'Estrutura formal de correspondência eletrônica com cabeçalho, saudação, justificativa e assinatura corporativa.',
    html: `<div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; padding:20px; font-family:Inter, sans-serif;">
  <div style="border-bottom:1px solid #e2e8f0; padding-bottom:12px; margin-bottom:16px; font-size:13px; color:#334155; line-height:1.8;">
    <div><strong>De:</strong> diretoria.academica@mudarcurso.com.br</div>
    <div><strong>Para:</strong> coordenacao.pedagogica@mudarcurso.com.br</div>
    <div><strong>Cc:</strong> professores@mudarcurso.com.br</div>
    <div><strong>Assunto:</strong> [Oficial] Alinhamento do Novo Ciclo de Simulados e Laboratório Avançado 2026</div>
  </div>

  <p style="font-size:13.5px; color:#0f172a; margin-bottom:14px;">Prezados Coordenadores e Docentes,</p>

  <p style="font-size:13px; line-height:1.7; color:#334155; text-align:justify; margin-bottom:14px;">
    Escrevo para formalizar as diretrizes do início do 4º ciclo letivo de 2026. Com a entrega do Editor Avançado v2.0 e dos simuladores interativos de teclado, todas as turmas de formação técnica passarão a realizar as avaliações práticas diretamente na plataforma integrada.
  </p>

  <p style="font-size:13px; line-height:1.7; color:#334155; text-align:justify; margin-bottom:14px;">
    Pedimos especial atenção aos seguintes pontos operacionais:
  </p>

  <ul style="margin:0 0 16px 20px; font-size:13px; color:#334155; line-height:1.7;">
    <li>Confirmação da presença dos alunos no sistema até 15 minutos após o início da sessão;</li>
    <li>Aplicação do exame cronometrado de proficiência de 50 WPM para liberação de certificado;</li>
    <li>Registro dos feedbacks pedagógicos na aba de acompanhamento da turma.</li>
  </ul>

  <p style="font-size:13px; line-height:1.7; color:#334155; text-align:justify; margin-bottom:20px;">
    Permanecemos à disposição para dirimir eventuais dúvidas na reunião pedagógica de sexta-feira, às 17h.
  </p>

  <p style="font-size:13px; color:#334155; margin-bottom:18px;">Atenciosamente,</p>

  <div style="border-top:1px solid #cbd5e1; padding-top:8px; font-size:12.5px; color:#0f172a;">
    <strong>Prof. Marcos Vinícius Mendonça</strong><br>
    <span style="color:#64748b;">Diretor Acadêmico & Inovação Educacional</span><br>
    <span style="color:#7c3aed; font-weight:bold;">Portal Comunidade MudarCurso</span> · (69) 3224-8800
  </div>
</div>`,
  },
  {
    id: 'word-cronograma-gantt-textual',
    title: 'Cronograma Executivo (Gantt Textual)',
    icon: '📊',
    category: 'Gestão de Projetos',
    summary:
      'Linha do tempo estruturada por fases, marcos críticos, entregáveis e responsáveis com status visual.',
    html: `<div style="border-bottom:2px solid #3b82f6; padding-bottom:12px; margin-bottom:20px;">
  <span style="font-size:11px; font-weight:bold; color:#2563eb; text-transform:uppercase;">Planejamento de Entregas & Prazos</span>
  <h1 style="margin:4px 0 0; font-size:20px; color:#1e3a8a;">Cronograma Geral de Implantação — Projeto CtLabs v2</h1>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Período: Outubro a Dezembro de 2026 · Metodologia Ágil por Sprints</p>
</div>

<table style="width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:20px;">
  <thead>
    <tr style="background:#eff6ff; border-bottom:2px solid #bfdbfe; color:#1e40af;">
      <th style="padding:8px 10px; text-align:left;">Fase / Atividade</th>
      <th style="padding:8px 10px; text-align:center; width:90px;">Início</th>
      <th style="padding:8px 10px; text-align:center; width:90px;">Término</th>
      <th style="padding:8px 10px; text-align:center; width:100px;">Responsável</th>
      <th style="padding:8px 10px; text-align:center; width:90px;">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr style="border-bottom:1px solid #e2e8f0; background:#f8fafc;">
      <td style="padding:8px 10px; font-weight:bold;">Fase 1: Diagnóstico e Compra de Equipamentos</td>
      <td style="padding:8px 10px; text-align:center;">01/10</td>
      <td style="padding:8px 10px; text-align:center;">10/10</td>
      <td style="padding:8px 10px; text-align:center;">Adm. Carlos</td>
      <td style="padding:8px 10px; text-align:center;"><span style="background:#dcfce7; color:#166534; font-size:10px; font-weight:bold; padding:2px 6px; rounded:4px;">CONCLUÍDO</span></td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px; font-weight:bold;">Fase 2: Instalação de Rede & Teclados Mecânicos</td>
      <td style="padding:8px 10px; text-align:center;">11/10</td>
      <td style="padding:8px 10px; text-align:center;">22/10</td>
      <td style="padding:8px 10px; text-align:center;">Eng. Rodrigo</td>
      <td style="padding:8px 10px; text-align:center;"><span style="background:#dcfce7; color:#166534; font-size:10px; font-weight:bold; padding:2px 6px; rounded:4px;">CONCLUÍDO</span></td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#f8fafc;">
      <td style="padding:8px 10px; font-weight:bold;">Fase 3: Calibração dos Modelos Word e Excel</td>
      <td style="padding:8px 10px; text-align:center;">23/10</td>
      <td style="padding:8px 10px; text-align:center;">31/10</td>
      <td style="padding:8px 10px; text-align:center;">Profª. Janete</td>
      <td style="padding:8px 10px; text-align:center;"><span style="background:#fef3c7; color:#92400e; font-size:10px; font-weight:bold; padding:2px 6px; rounded:4px;">EM CURSO</span></td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0;">
      <td style="padding:8px 10px; font-weight:bold;">Fase 4: Integração de Nuvem e Apresentações</td>
      <td style="padding:8px 10px; text-align:center;">01/11</td>
      <td style="padding:8px 10px; text-align:center;">15/11</td>
      <td style="padding:8px 10px; text-align:center;">Dev Lead</td>
      <td style="padding:8px 10px; text-align:center;"><span style="background:#f1f5f9; color:#475569; font-size:10px; font-weight:bold; padding:2px 6px; rounded:4px;">A INICIAR</span></td>
    </tr>
    <tr style="border-bottom:1px solid #e2e8f0; background:#f8fafc;">
      <td style="padding:8px 10px; font-weight:bold;">Fase 5: Formação dos Alunos e Cerimônia</td>
      <td style="padding:8px 10px; text-align:center;">16/11</td>
      <td style="padding:8px 10px; text-align:center;">10/12</td>
      <td style="padding:8px 10px; text-align:center;">Diretoria</td>
      <td style="padding:8px 10px; text-align:center;"><span style="background:#f1f5f9; color:#475569; font-size:10px; font-weight:bold; padding:2px 6px; rounded:4px;">PLANEJADO</span></td>
    </tr>
  </tbody>
</table>

<div style="background:#eff6ff; border:1px solid #bfdbfe; padding:12px; border-radius:6px; font-size:12px; color:#1e40af;">
  <strong>Nota de Governança:</strong> As alterações de cronograma superiores a 5 dias úteis exigem aprovação formal da Coordenação de Projetos.
</div>`,
  },
  {
    id: 'word-quadro-de-aviso',
    title: 'Quadro de Avisos & Comunicado Interno',
    icon: '📢',
    category: 'Comunicação Empresarial',
    summary:
      'Aviso visual para mural físico ou intranet sobre regras de horário, feriado ou manutenção.',
    html: `<div style="border:3px solid #7c3aed; border-radius:10px; padding:24px; background:#faf5ff; font-family:Inter, sans-serif;">
  <div style="text-align:center; border-bottom:2px dashed #c084fc; padding-bottom:14px; margin-bottom:18px;">
    <span style="background:#7c3aed; color:#ffffff; font-size:11px; font-weight:900; padding:4px 10px; border-radius:12px; text-transform:uppercase; letter-spacing:1px;">COMUNICADO OFICIAL</span>
    <h1 style="margin:10px 0 0; font-size:24px; color:#581c87; text-transform:uppercase;">Horário Especial dos Laboratórios de Prática</h1>
    <p style="margin:4px 0 0; font-size:12.5px; color:#7e22ce;">Válido para o Período de Avaliações Semestrais · Novembro/2026</p>
  </div>

  <p style="font-size:13.5px; line-height:1.7; color:#3b0764; text-align:justify; margin-bottom:16px;">
    Informamos a toda a comunidade discente e docente que, a fim de viabilizar a conclusão dos projetos práticos e o alcance das metas de digitação rápida, os laboratórios CtLabs operarão em <strong>regime estendido de plantão</strong> nas seguintes condições:
  </p>

  <div style="background:#ffffff; border:1px solid #e9d5ff; border-radius:8px; padding:14px; margin-bottom:18px;">
    <div style="font-size:13px; color:#581c87; margin-bottom:8px;">
      ⏰ <strong>De Segunda a Sexta:</strong> das 07h30 às 22h00 ininterruptamente.
    </div>
    <div style="font-size:13px; color:#581c87; margin-bottom:8px;">
      ⏰ <strong>Aos Sábados:</strong> das 08h00 às 17h00 com apoio de 3 monitores credenciados.
    </div>
    <div style="font-size:13px; color:#581c87;">
      🎯 <strong>Simulados Livres:</strong> liberação sem fila para exames acima de 45 WPM.
    </div>
  </div>

  <p style="font-size:12.5px; line-height:1.6; color:#6b21a8; margin-bottom:20px;">
    Lembramos que é obrigatório o uso de crachá de identificação e o respeito às normas de silêncio e conservação do espaço.
  </p>

  <div style="text-align:center; font-size:12px; color:#9333ea; border-top:1px solid #e9d5ff; padding-top:10px;">
    Porto Velho/RO, 26 de Outubro de 2026 · Coordenação de Atendimento ao Aluno MudarCurso
  </div>
</div>`,
  },
  {
    id: 'word-convite-oficial',
    title: 'Convite Oficial para Cerimônia',
    icon: '💌',
    category: 'Eventos & Solenidades',
    summary:
      'Convite solene para formatura, colação de grau ou inauguração de laboratório com RSVP.',
    html: `<div style="border:2px double #b45309; padding:28px; background:#fffbeb; border-radius:12px; text-align:center; font-family:Georgia, serif;">
  <p style="font-size:12px; text-transform:uppercase; letter-spacing:2px; color:#92400e; margin:0 0 8px 0;">INSTITUTO MUDARCURSO</p>
  <h1 style="font-size:26px; color:#78350f; font-weight:normal; margin:0 0 16px 0;">Solenidade Oficial de Certificação</h1>
  <p style="font-size:14px; color:#b45309; margin:0 0 24px 0; font-style:italic;">Turma Pioneira de Formação Prática em Digitação & Produtividade Digital</p>

  <div style="width:60px; height:2px; background:#d97706; margin:0 auto 24px;"></div>

  <p style="font-size:14px; line-height:1.8; color:#451a03; max-width:540px; margin:0 auto 24px; text-align:justify;">
    A Diretoria Geral e o Corpo Docente do Instituto MudarCurso têm a honra de convidar Vossa Senhoria e digníssima família para a Cerimônia de Entrega dos Certificados de Proficiência Profissional, a realizar-se no dia <strong>12 de Dezembro de 2026</strong>, às <strong>19 horas e 30 minutos</strong>.
  </p>

  <div style="background:#ffffff; border:1px solid #fde68a; border-radius:8px; padding:14px; max-width:440px; margin:0 auto 24px; font-family:Inter, sans-serif; font-size:12.5px; color:#78350f;">
    📍 <strong>Local:</strong> Auditório Nobre MudarCurso — Av. Calama, 2.450 — Porto Velho/RO<br>
    👔 <strong>Traje:</strong> Passeio Completo / Social<br>
    📩 <strong>Confirmação de Presença (RSVP):</strong> eventos@mudarcurso.com.br até 05/12
  </div>

  <p style="font-size:12px; color:#92400e; font-style:italic; margin:0;">
    Sua presença será motivo de grande honra e júbilo para os formandos.
  </p>
</div>`,
  },
  {
    id: 'word-instrucao-pop',
    title: 'Procedimento Operacional Padrão (POP)',
    icon: '📘',
    category: 'Regulatório & Compliance',
    summary:
      'Instrução normalizada ISO/ABNT com objetivo, escopo, materiais, passo a passo e controle de revisão.',
    html: `<div style="border:1px solid #0284c7; border-radius:6px; overflow:hidden; font-family:Inter, sans-serif;">
  <div style="background:#0284c7; color:#ffffff; padding:12px 16px; display:flex; justify-content:space-between; align-items:center;">
    <div>
      <h2 style="margin:0; font-size:16px; font-weight:bold;">POP Nº 014 — PROCEDIMENTO OPERACIONAL PADRÃO</h2>
      <p style="margin:2px 0 0; font-size:11px; opacity:0.9;">Processo: Calibração e Higienização de Teclados Mecânicos</p>
    </div>
    <div style="text-align:right; font-size:11px;">
      <div>Versão: 2.1</div>
      <div>Revisão: Out/2026</div>
    </div>
  </div>

  <div style="padding:16px; background:#ffffff;">
    <h3 style="font-size:13px; color:#0369a1; text-transform:uppercase; margin:0 0 6px 0;">1. Objetivo</h3>
    <p style="font-size:12.5px; line-height:1.6; color:#334155; margin-bottom:14px;">
      Padronizar a rotina de manutenção preventiva, troca de switches defeituosos e sanitização dos periféricos de digitação em todos os laboratórios da instituição.
    </p>

    <h3 style="font-size:13px; color:#0369a1; text-transform:uppercase; margin:0 0 6px 0;">2. Materiais Necessários</h3>
    <ul style="margin:0 0 14px 20px; font-size:12.5px; color:#334155; line-height:1.6;">
      <li>Pincel antiestático ESD de cerdas macias;</li>
      <li>Álcool isopropílico 99.8% com pulverizador controlado;</li>
      <li>Extrator de keycaps e pinça de extração de switches hotswap;</li>
      <li>Flanela de microfibra estéril e ar comprimido seco.</li>
    </ul>

    <h3 style="font-size:13px; color:#0369a1; text-transform:uppercase; margin:0 0 6px 0;">3. Execução Passo a Passo</h3>
    <ol style="margin:0 0 14px 20px; font-size:12.5px; color:#334155; line-height:1.7;">
      <li>Desconectar o cabo USB do computador e sinalizar a estação como "Em Manutenção";</li>
      <li>Remover cuidadosamente as teclas das linhas A, S, D, F, J, K, L e Ç com o extrator;</li>
      <li>Aplicar jato de ar comprimido a 45º para expelir partículas sólidas do prato metálico;</li>
      <li>Testar acionamento elétrico de cada switch via software testador de digitação;</li>
      <li>Finalizar com pano umedecido em álcool isopropílico e reconectar a porta de dados.</li>
    </ol>

    <div style="background:#f0f9ff; border:1px solid #bae6fd; padding:10px; border-radius:4px; font-size:11.5px; color:#0369a1;">
      <strong>Responsável Técnico:</strong> Mon. Juliano Resende · Registro de Qualidade QA-088.
    </div>
  </div>
</div>`,
  },
  {
    id: 'word-ata-de-eleicao',
    title: 'Ata de Eleição & Posse',
    icon: '🗳️',
    category: 'Setor Público & Oficial',
    summary:
      'Ata formal de votação, apuração de votos, proclamação de chapa eleita e termo de posse dos membros.',
    html: `<div style="text-align:center; border-bottom:2px solid #0f172a; padding-bottom:12px; margin-bottom:18px;">
  <h2 style="margin:0; font-size:17px; color:#0f172a; text-transform:uppercase;">ATA DA ASSEMBLEIA GERAL ORDINÁRIA DE ELEIÇÃO E POSSE</h2>
  <p style="margin:4px 0 0; font-size:12px; color:#64748b;">Comissão Eleitoral Discente • Mandato Biênio 2026/2028</p>
</div>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:12px; text-indent:30px;">
  Aos vinte e quatro dias do mês de outubro do ano de dois mil e vinte e seis, às dezenove horas, no auditório central da instituição situado na Av. Calama, 2.450, em Porto Velho/RO, reuniu-se a Assembleia Geral de Alunos e Monitores para eleição da Diretoria do Grêmio Estudantil de Tecnologia e Produtividade. A mesa diretora dos trabalhos foi presidida pelo Prof. Marcelo Bittencourt, tendo como secretária a aluna Fabiana Alencar.
</p>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:12px; text-indent:30px;">
  Instalada a sessão, constatou-se a presença de 142 (cento e quarenta e dois) estudantes aptos a votar. Procedeu-se à votação nominal por escrutínio eletrônico através dos terminais do laboratório. Encerrada a coleta de votos às 20h45, a comissão apurou o seguinte resultado oficial:
</p>

<table style="width:100%; border-collapse:collapse; margin-bottom:14px; font-size:12.5px;">
  <tr style="background:#f1f5f9; border-bottom:1px solid #cbd5e1;">
    <td style="padding:6px 10px; font-weight:bold;">Chapa 1 — "Inovação & Prática Conectada"</td>
    <td style="padding:6px 10px; text-align:right; font-weight:bold; color:#15803d;">98 votos (69,0%)</td>
  </tr>
  <tr style="border-bottom:1px solid #cbd5e1;">
    <td style="padding:6px 10px;">Chapa 2 — "Voz Ativa dos Estudantes"</td>
    <td style="padding:6px 10px; text-align:right;">39 votos (27,5%)</td>
  </tr>
  <tr style="border-bottom:1px solid #cbd5e1;">
    <td style="padding:6px 10px;">Votos Brancos e Nulos</td>
    <td style="padding:6px 10px; text-align:right;">5 votos (3,5%)</td>
  </tr>
</table>

<p style="font-size:12.5px; line-height:1.7; text-align:justify; margin-bottom:24px; text-indent:30px;">
  Diante do resultado apurado, o Presidente proclamou eleita a Chapa 1 e deu posse imediata à Presidente Eleita, Srta. <strong>Renata Albuquerque de Souza</strong>, que prestou o compromisso solene de cumprir o estatuto. Nada mais havendo a tratar, lavrou-se a presente ata que vai assinada pelos membros da mesa e eleitos.
</p>

<table style="width:100%; border:none; font-size:12px;">
  <tr>
    <td style="width:50%; text-align:center; padding:8px;">
      <div style="border-top:1px solid #475569; width:80%; margin:0 auto; padding-top:4px;">
        <strong>Prof. Marcelo Bittencourt</strong><br>
        <span style="color:#64748b;">Presidente da Mesa</span>
      </div>
    </td>
    <td style="width:50%; text-align:center; padding:8px;">
      <div style="border-top:1px solid #475569; width:80%; margin:0 auto; padding-top:4px;">
        <strong>Renata Albuquerque</strong><br>
        <span style="color:#64748b;">Presidente Eleita empossada</span>
      </div>
    </td>
  </tr>
</table>`,
  },
]
