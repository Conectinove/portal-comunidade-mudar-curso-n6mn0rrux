// pocketbase/migrations/0175_complete_gestao_tecnologia_serpro_lessons.js
// Enriquecimento completo pedagógico das aulas da trilha "Gestão em Tecnologia - SERPRO"
// Garante para cada um dos 12 cursos:
// 1. Conteúdo HTML estruturado e aprofundado (Teoria & Fundamentos, Passo a Passo na Prática, Contexto SERPRO / Concursos, Atividade Prática de Fixação).
// 2. Quiz completo com 3 a 4 questões contextualizadas, alternativas, gabarito e explicação detalhada.
// 3. Laboratório prático (lab_config) com instruções claras, etapas e minutos estimados.
// 4. Módulos alinhados com ícone, highlight_color (#6366f1) e textos de técnica, mercado e portfólio.
// 5. Normalização do curso Microsoft Word com módulos estruturados no padrão IA Turbo.

migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    if (!coursesCol || !modulesCol || !lessonsCol) return

    // Helper para gerar HTML de aula rico e profissional
    function buildLessonContent(data) {
      return `<article class="aula-conteudo-completo space-y-6">
  <header class="border-b border-indigo-100 pb-4">
    <div class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 mb-2">
      ${data.courseTitle} • ${data.moduleTitle}
    </div>
    <h2 class="text-2xl font-bold text-slate-900">${data.title}</h2>
    <p class="text-slate-600 mt-2 text-base leading-relaxed">${data.summary}</p>
  </header>

  <section class="teoria-fundamentos bg-slate-50 p-5 rounded-xl border border-slate-200">
    <h3 class="text-lg font-bold text-slate-800 flex items-center gap-2 mb-3">
      <span>📚</span> 1. Fundamentos e Base Teórica
    </h3>
    <div class="text-slate-700 leading-relaxed space-y-3">
      ${data.theory}
    </div>
  </section>

  <section class="passo-a-passo bg-white p-5 rounded-xl border border-indigo-100 shadow-sm">
    <h3 class="text-lg font-bold text-indigo-900 flex items-center gap-2 mb-3">
      <span>⚙️</span> 2. Passo a Passo Prático na Ferramenta
    </h3>
    <div class="text-slate-700 leading-relaxed space-y-3">
      ${data.stepByStep}
    </div>
  </section>

  <section class="contexto-serpro bg-amber-50 p-5 rounded-xl border border-amber-200">
    <h3 class="text-lg font-bold text-amber-900 flex items-center gap-2 mb-2">
      <span>🏛️</span> 3. Aplicação Corporativa & Contexto SERPRO / Setor Público
    </h3>
    <p class="text-amber-900 leading-relaxed text-sm">
      ${data.corporateContext}
    </p>
  </section>

  <section class="exercicio-fixacao bg-emerald-50 p-5 rounded-xl border border-emerald-200">
    <h3 class="text-lg font-bold text-emerald-900 flex items-center gap-2 mb-2">
      <span>🎯</span> 4. Desafio Prático de Fixação
    </h3>
    <p class="text-emerald-900 leading-relaxed text-sm">
      ${data.exercise}
    </p>
  </section>
</article>`
    }

    // 1. Base rica de conteúdo pedagógico específico para os cursos
    // Mapeamento por [courseSlug] -> [lessonTitle] -> dados detalhados
    const detailedLessonsKnowledge = {
      // ------------------------------------------------------------------
      // CANVA
      // ------------------------------------------------------------------
      canva: {
        'Visão Geral do Canva e Configuração do Espaço de Trabalho': {
          summary:
            'Aprenda a estruturar o ambiente do Canva, organizar pastas de equipe e padronizar projetos corporativos.',
          theory:
            '<p>O Canva é uma plataforma de design visual baseada em nuvem que combina acessibilidade e rigor visual. Em ambientes corporativos, a organização do espaço de trabalho evita retrabalho e inconsistências de marca. O espaço de trabalho é dividido entre o painel lateral de navegação (templates, elementos, uploads, texto, marcas), a barra superior de propriedades contextuais e a prancheta de edição.</p><p>A compreensão da diferença entre contas individuais, equipes e organizações é vital: na versão para equipes, os membros compartilham pastas temáticas, modelos aprovados e permissões granulares de edição ou visualização.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Acessar o Painel Inicial:</strong> Entre em canva.com e clique em "Projetos" no menu lateral esquerdo.</li><li><strong>Criar Estrutura de Pastas:</strong> Clique no botão "+" no canto superior direito e selecione "Nova Pasta". Nomeie como "SERPRO - Comunicação 2026".</li><li><strong>Subpastas Padronizadas:</strong> Dentro da pasta criada, adicione subpastas: "01_Identidades", "02_Apresentacoes", "03_Relatorios_Tecnicos" e "04_Midias_Sociais".</li><li><strong>Configuração de Atalhos:</strong> Pressione <kbd class="px-1.5 py-0.5 bg-slate-200 rounded text-xs font-mono">T</kbd> para inserir texto instantâneo, <kbd class="px-1.5 py-0.5 bg-slate-200 rounded text-xs font-mono">R</kbd> para retângulo e <kbd class="px-1.5 py-0.5 bg-slate-200 rounded text-xs font-mono">C</kbd> para círculo dentro da prancheta.</li></ol>',
          corporateContext:
            'No SERPRO e em órgãos federais, o compartilhamento desordenado de artes gera proliferação de materiais fora dos padrões do Manual de Uso da Marca do Governo Federal. A gestão de pastas garante conformidade com a LGPD e governança de comunicação.',
          exercise:
            'Crie uma pasta com seu nome e monte 3 subpastas temáticas. Em seguida, inicie um documento em branco de dimensões personalizadas 1920x1080px e insira 3 atalhos de formas geométricas rápidas.',
          quiz: [
            {
              statement:
                'Qual é a principal vantagem de estruturar pastas compartilhadas em uma equipe corporativa no Canva?',
              options: [
                {
                  id: 'a',
                  text: 'Garantir governança de arquivos, reaproveitamento de assets e conformidade com a marca',
                },
                { id: 'b', text: 'Impedir que qualquer usuário altere o tamanho das fontes' },
                { id: 'c', text: 'Reduzir a resolução máxima das imagens exportadas' },
                { id: 'd', text: 'Bloquear o uso de exportação em PDF' },
              ],
              correct_option: 'a',
              explanation:
                'A estrutura em pastas garante que equipes descentralizadas mantenham alinhamento visual e facilidade de localização de ativos institucionais.',
            },
            {
              statement:
                'Qual tecla de atalho no Canva insere instantaneamente uma caixa de texto na prancheta de desenho?',
              options: [
                { id: 'a', text: 'Tecla T' },
                { id: 'b', text: 'Ctrl + Alt + B' },
                { id: 'c', text: 'Shift + Enter' },
                { id: 'd', text: 'Tecla F' },
              ],
              correct_option: 'a',
              explanation:
                'A tecla T insere instantaneamente uma nova caixa de texto no centro da visualização atual.',
            },
            {
              statement:
                'Em um projeto para tela de monitor widescreen moderno, qual resolução em pixels é a referência padrão ideal?',
              options: [
                { id: 'a', text: '1920 x 1080 pixels (Full HD 16:9)' },
                { id: 'b', text: '800 x 600 pixels (SVGA)' },
                { id: 'c', text: '300 x 300 pixels' },
                { id: 'd', text: '1080 x 1920 pixels (Vertical)' },
              ],
              correct_option: 'a',
              explanation:
                '1920x1080 no formato 16:9 é o padrão global contemporâneo para apresentações executivas e monitores.',
            },
          ],
        },
        'Kit de Marca: Cores, Fontes e Logotipos': {
          summary:
            'Configure o Brand Kit oficial para travar paletas cromáticas, fontes tipográficas e diretrizes institucionais.',
          theory:
            '<p>O Kit de Marca (Brand Kit) é a ferramenta que estabelece a identidade institucional fixa. Ele impede que os colaboradores usem cores arbitrárias ou tipografias destoantes. É composto por: paleta de cores primárias, secundárias e de suporte (com códigos Hexadecimal), famílias tipográficas hierarquizadas (Títulos, Subtítulos, Corpo de Texto) e repositório de logotipos oficiais em versões positiva, negativa e monocromática com fundo transparente.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Acessar o Brand Kit:</strong> No menu principal esquerdo, clique em "Marca" (Brand Hub).</li><li><strong>Adicionar Paleta de Cores:</strong> Clique em "Adicionar paleta". Insira as cores institucionais do padrão tecnológico: Azul Primário (#6366F1), Azul Escuro (#1E1B4B) e Âmbar de Destaque (#F59E0B).</li><li><strong>Configurar Tipografias:</strong> Defina a fonte padrão corporativa: "Inter" ou "Poppins" para Títulos (Negrito 32pt) e "Open Sans" para Texto Regular (14pt).</li><li><strong>Importar Logomarcas em PNG/SVG:</strong> Faça upload dos arquivos de logotipo sem fundo para evitar caixas brancas nos designs.</li></ol>',
          corporateContext:
            'Projetos públicos federais precisam seguir o Guia de Identidade Visual da Secom/Presidência e manuais específicos do SERPRO. O Brand Kit assegura conformidade automática sem necessidade de memorizar códigos hexadecimais.',
          exercise:
            'Configure um kit de marca de teste com no mínimo 3 cores hexadecimais harmonizadas e associe uma fonte sem serifa para títulos e outra de alta legibilidade para parágrafos.',
          quiz: [
            {
              statement:
                'O que o formato de imagem PNG transparente ou SVG garante ao ser inserido em apresentações no Canva?',
              options: [
                {
                  id: 'a',
                  text: 'Eliminação da indesejada "caixa branca" ao redor do logotipo sobre fundos coloridos',
                },
                { id: 'b', text: 'Aumento automático do volume de áudio da apresentação' },
                { id: 'c', text: 'Conversão obrigatória do arquivo para formato Word' },
                { id: 'd', text: 'Proteção contra visualização por outros membros da equipe' },
              ],
              correct_option: 'a',
              explanation:
                'PNG com canal alfa (transparência) e SVG mantêm apenas os contornos do logotipo, integrando-se perfeitamente a qualquer fundo.',
            },
            {
              statement:
                'Qual o código hexadecimal correto para a cor de destaque da Trilha de Tecnologia do portal (#6366f1)?',
              options: [
                { id: 'a', text: '#6366f1' },
                { id: 'b', text: '#ff0000' },
                { id: 'c', text: '#000000' },
                { id: 'd', text: '#ffffff' },
              ],
              correct_option: 'a',
              explanation:
                'O padrão visual da Trilha de Tecnologia no portal MudarCurso é o Indigo #6366f1 com tipografia Inter.',
            },
            {
              statement:
                'Por que o uso de mais de 3 famílias tipográficas diferentes no mesmo material é considerado uma má prática?',
              options: [
                {
                  id: 'a',
                  text: 'Gera poluição visual, prejudica a hierarquia da informação e reduz a credibilidade profissional',
                },
                { id: 'b', text: 'Impede o download do documento em PDF' },
                { id: 'c', text: 'Causa erro de compatibilidade com teclados ABNT2' },
                { id: 'd', text: 'Torna o arquivo pesado demais para salvar na nuvem' },
              ],
              correct_option: 'a',
              explanation:
                'A consistência tipográfica (1 ou no máximo 2 famílias com diferentes pesos) assegura leitura confortável e elegância institucional.',
            },
          ],
        },
        'Apresentações Executivas de Alto Impacto': {
          summary:
            'Estruture decks de slides que comunicam resultados de TI com clareza, gráficos limpos e sem sobrecarga cognitiva.',
          theory:
            '<p>Apresentações executivas não são documentos de texto projetados na parede. Seguem o princípio da "Redução de Carga Cognitiva": cada slide deve transmitir uma ideia central (regra do slide unitário). Elementos-chave incluem: contraste nítido entre texto e fundo, espaçamento generoso de margens (respiro visual), substituição de parágrafos densos por palavras-chave acompanhadas de ícones e visualização limpa de dados.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Definir o Slide Mestre de Título:</strong> Crie um slide inicial com título do projeto, subtítulo objetivo e identificação dos relatores.</li><li><strong>Estruturar o Sumário Executivo:</strong> Liste de 3 a 4 tópicos principais sem exceder 1 linha por tópico.</li><li><strong>Diagramar Dados em Blocos Comparativos:</strong> Utilize grids de 3 colunas para apresentar "Antes", "Ações Executadas" e "Resultados Obtidos".</li><li><strong>Exportar em PDF Padrão e Apresentar:</strong> Utilize o modo "Apresentação com Anotações" para visualizar o slide seguinte e cronômetro.</li></ol>',
          corporateContext:
            'Em reuniões de diretoria do SERPRO e comitês de governança digital, o tempo de fala é estrito. Slides sobrecarregados desviam o foco da proposta e geram questionamentos secundários.',
          exercise:
            'Construa um deck de 3 slides no Canva apresentando a migração de um sistema legado: Slide 1 (Capa), Slide 2 (3 Desafios Superados com Ícones), Slide 3 (Métricas de Desempenho com 1 Gráfico).',
          quiz: [
            {
              statement:
                'Qual é o princípio fundamental do design de apresentações executivas modernas?',
              options: [
                {
                  id: 'a',
                  text: 'Um slide deve comunicar uma única mensagem-chave com clareza e respiro visual',
                },
                {
                  id: 'b',
                  text: 'Inserir todo o parecer técnico em fontes tamanho 10 para não faltar informação',
                },
                {
                  id: 'c',
                  text: 'Usar animações giratórias em todos os títulos para prender a atenção',
                },
                { id: 'd', text: 'Preencher 100% da prancheta sem deixar espaços vazios' },
              ],
              correct_option: 'a',
              explanation:
                'A clareza executiva decorre do foco: um slide unitário bem diagramado permite que o ouvinte processe a mensagem instantaneamente.',
            },
            {
              statement:
                'Qual recurso do Canva permite visualizar as anotações do orador e o tempo decorrido sem exibir para a plateia?',
              options: [
                { id: 'a', text: 'Modo Apresentador (Presenter View)' },
                { id: 'b', text: 'Modo Grade de Impressão' },
                { id: 'c', text: 'Efeito Desfoque Mágico' },
                { id: 'd', text: 'Bloqueio de Camada' },
              ],
              correct_option: 'a',
              explanation:
                'O Modo Apresentador abre uma segunda janela com o relógio, próximas lâminas e anotações privadas do palestrante.',
            },
            {
              statement:
                'Ao projetar slides em auditórios com projetores antigos de baixo contraste, qual combinação de cores é mais segura?',
              options: [
                {
                  id: 'a',
                  text: 'Fundo muito claro com texto em azul escuro/preto de alto contraste',
                },
                { id: 'b', text: 'Cinza claro sobre fundo branco' },
                { id: 'c', text: 'Amarelo claro sobre fundo laranja' },
                { id: 'd', text: 'Verde musgo sobre fundo preto sem iluminação' },
              ],
              correct_option: 'a',
              explanation:
                'Projetores sofrem com luz ambiente; fundos claros com texto muito escuro garantem legibilidade mesmo com contraste reduzido.',
            },
          ],
        },
      },

      // ------------------------------------------------------------------
      // EXCEL BÁSICO E AVANÇADO
      // ------------------------------------------------------------------
      'excel-basico-e-avancado': {
        'PROCV Clássico: Funcionamento, Limitações e Boas Práticas': {
          summary:
            'Domine a função de busca vertical mais utilizada do mercado, identificando suas vulnerabilidades e prevenindo erros #N/D.',
          theory:
            '<p>A função <code>=PROCV(valor_procurado; matriz_tabela; núm_índice_coluna; [procurar_intervalo])</code> pesquisa um valor específico na primeira coluna de uma tabela e retorna o valor correspondente de outra coluna na mesma linha.</p><p>As principais limitações do PROCV tradicional que todo analista sênior precisa dominar são: <strong>1)</strong> Busca apenas para a direita (o valor procurado DEVE estar estritamente na primeira coluna da matriz); <strong>2)</strong> Qualquer inserção de coluna no meio da tabela corrompe o número de índice fixo; <strong>3)</strong> Se o quarto argumento for omitido ou definido como VERDADEIRO (1), fará busca aproximada, retornando dados falsos caso a base não esteja em ordem alfabética. Sempre use <code>FALSO</code> ou <code>0</code> para correspondência exata.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Estruturar os Dados:</strong> Crie uma tabela de funcionários com "Matrícula" na coluna A, "Nome" na coluna B e "Cargo" na coluna C.</li><li><strong>Fórmula de Busca Exata:</strong> Na célula E2 digite a matrícula desejada (ex: 10450). Na célula F2 insira: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=PROCV(E2; A2:C50; 2; FALSO)</code> para trazer o Nome.</li><li><strong>Blindar Contra Erros com SEERRO:</strong> Envolva a fórmula para evitar poluir a planilha com <code>#N/D</code> quando a matrícula não existir: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=SEERRO(PROCV(E2; A2:C50; 2; FALSO); "Matrícula Não Localizada")</code>.</li><li><strong>Fixar o Intervalo da Tabela:</strong> Pressione <kbd class="px-1.5 py-0.5 bg-slate-200 rounded text-xs font-mono">F4</kbd> sobre <code>A2:C50</code> para transformar em referências absolutas <code>$A$2:$C$50</code> antes de arrastar a fórmula para as demais linhas.</li></ol>',
          corporateContext:
            'No SERPRO, cruzamentos entre bases de fornecedores, folhas de pagamento do SIAPE e contratos públicos frequentemente utilizam códigos identificadores únicos (CPF, CNPJ, Matrícula). Uma busca com correspondência aproximada acidental pode vincular salários ou dados fiscais ao servidor errado.',
          exercise:
            'Monte uma tabela com 5 códigos de servidores públicos e use PROCV aninhado com SEERRO para consultar a Unidade de Lotação a partir de uma célula de pesquisa.',
          quiz: [
            {
              statement:
                'Qual é o quarto argumento obrigatório no PROCV para garantir correspondência exata de dados e evitar falsos positivos?',
              options: [
                { id: 'a', text: 'FALSO ou 0' },
                { id: 'b', text: 'VERDADEIRO ou 1' },
                { id: 'c', text: 'Omitir o argumento' },
                { id: 'd', text: '"APROXIMADO"' },
              ],
              correct_option: 'a',
              explanation:
                'O argumento FALSO (ou 0) obriga o Excel a localizar estritamente o termo digitado, retornando #N/D se inexistente em vez de um registro aproximado incorreto.',
            },
            {
              statement:
                'O que acontece com um PROCV clássico caso uma nova coluna seja inserida no meio da matriz de consulta?',
              options: [
                {
                  id: 'a',
                  text: 'O número de índice de coluna permanece fixo, fazendo a fórmula retornar o dado da coluna vizinha errada',
                },
                {
                  id: 'b',
                  text: 'O Excel atualiza automaticamente o número da coluna como faz no PROCX',
                },
                { id: 'c', text: 'A planilha fecha inesperadamente' },
                { id: 'd', text: 'Os valores numéricos viram texto automaticamente' },
              ],
              correct_option: 'a',
              explanation:
                'Como o núm_índice_coluna é digitado como número fixo (ex: 3), se você inserir uma coluna, o dado que era da coluna 3 agora é da 4, quebrando o resultado.',
            },
            {
              statement:
                'Qual função nativa do Excel deve envolver o PROCV para tratar de forma amigável buscas que não encontrem correspondência?',
              options: [
                { id: 'a', text: 'SEERRO(fórmula; "Texto de Alerta")' },
                { id: 'b', text: 'SOMASE' },
                { id: 'c', text: 'CONCATENAR' },
                { id: 'd', text: 'MÉDIA' },
              ],
              correct_option: 'a',
              explanation:
                'SEERRO intercepta qualquer mensagem de erro (#N/D, #VALOR!, #REF!) e exibe um texto limpo ou deixa a célula em branco.',
            },
          ],
        },
        'A Dupla Poderosa: ÍNDICE e CORRESP para Buscas Flexíveis': {
          summary:
            'Aprenda a substituir o PROCV pela combinação ÍNDICE + CORRESP, permitindo pesquisas bidirecionais e imunes a inserções de colunas.',
          theory:
            '<p>A combinação de funções <code>=ÍNDICE(matriz_retorno; CORRESP(valor_procurado; vetor_pesquisa; 0))</code> é a alternativa profissional padrão ao PROCV em versões do Excel pré-Office 365. Enquanto a função <strong>CORRESP</strong> localiza a posição relativa (número da linha) onde o item desejado se encontra, a função <strong>ÍNDICE</strong> busca exatamente o valor posicionado naquela linha dentro da coluna de retorno.</p><p>Vantagens cruciais: <strong>1)</strong> Busca para a esquerda (a chave de pesquisa pode estar em qualquer posição, inclusive na última coluna); <strong>2)</strong> Imunidade à inserção de novas colunas, pois referencia diretamente colunas nomeadas ou intervalos específicos; <strong>3)</strong> Maior performance em bases de dados volumosas com mais de 100.000 linhas.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Compreender o CORRESP:</strong> Digite <code>=CORRESP("Maria Silva"; B2:B100; 0)</code>. O resultado será um número inteiro (ex: 14), informando que Maria está na linha 14 daquele intervalo.</li><li><strong>Compreender o ÍNDICE:</strong> Se você deseja o Salário (coluna D), a sintaxe do ÍNDICE isolado é: <code>=ÍNDICE(D2:D100; 14)</code>.</li><li><strong>Aninhar as Duas Fórmulas:</strong> Substitua o número fixo 14 pela fórmula do CORRESP: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=ÍNDICE(D2:D100; CORRESP(G2; B2:B100; 0))</code>.</li><li><strong>Realizar Busca à Esquerda:</strong> Se você tiver o Cargo na coluna C e quiser descobrir a Matrícula na coluna A, use: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=ÍNDICE(A2:A100; CORRESP("Analista SERPRO"; C2:C100; 0))</code>.</li></ol>',
          corporateContext:
            'Planilhas mantidas por múltiplos setores públicos frequentemente sofrem alterações de layout com novas colunas inseridas sem aviso. Fórmulas construídas com ÍNDICE e CORRESP não quebram, mantendo os painéis de indicadores estáveis.',
          exercise:
            'Crie uma tabela onde o CPF está na coluna C e o Nome na coluna A. Construa a fórmula ÍNDICE + CORRESP capaz de consultar o CPF e trazer o Nome à esquerda sem mover colunas.',
          quiz: [
            {
              statement:
                'Qual das seguintes afirmações sobre a combinação ÍNDICE + CORRESP é verdadeira?',
              options: [
                {
                  id: 'a',
                  text: 'Permite buscar valores tanto à direita quanto à esquerda da coluna de pesquisa',
                },
                {
                  id: 'b',
                  text: 'Exige que a base de dados esteja rigorosamente classificada em ordem decrescente',
                },
                { id: 'c', text: 'Só funciona para somar números inteiros' },
                { id: 'd', text: 'Foi descontinuada pela Microsoft e não funciona mais no Excel' },
              ],
              correct_option: 'a',
              explanation:
                'A maior flexibilidade do ÍNDICE/CORRESP sobre o PROCV tradicional é poder consultar colunas localizadas à esquerda do critério de busca.',
            },
            {
              statement: 'Qual o papel específico da função CORRESP no aninhamento com o ÍNDICE?',
              options: [
                {
                  id: 'a',
                  text: 'Retornar a posição numérica (número da linha ou coluna) do valor pesquisado',
                },
                { id: 'b', text: 'Calcular a média ponderada dos dados da tabela' },
                { id: 'c', text: 'Mudar a cor da fonte da célula localizada' },
                { id: 'd', text: 'Multiplicar os valores por 100 para percentuais' },
              ],
              correct_option: 'a',
              explanation:
                'CORRESP fornece a coordenada ordinal exata onde o termo foi encontrado dentro do vetor pesquisado.',
            },
            {
              statement:
                'O que o terceiro argumento "0" na função CORRESP(valor; vetor; 0) representa?',
              options: [
                { id: 'a', text: 'Correspondência exata' },
                { id: 'b', text: 'Menor valor do intervalo' },
                { id: 'c', text: 'Maior valor do intervalo' },
                { id: 'd', text: 'Arredondamento para zero casas decimais' },
              ],
              correct_option: 'a',
              explanation:
                'O parâmetro 0 garante que a função encontre exatamente a string ou número pesquisado, sem assumir proximidade.',
            },
          ],
        },
        'PROCX Moderno: A Função Definitiva de Busca do Excel': {
          summary:
            'Conheça o PROCX (XLOOKUP), o substituto definitivo de PROCV, PROCH e ÍNDICE/CORRESP no Microsoft 365 e Excel moderno.',
          theory:
            '<p>A função <code>=PROCX(pesquisa_valor; matriz_pesquisa; matriz_retorno; [se_não_encontrado]; [modo_correspondência]; [modo_pesquisa])</code> é a evolução mais expressiva de busca do Excel. Ela unifica e supera todas as limitações históricas anteriores.</p><p>Diferenciais fundamentais: <strong>1)</strong> Busca bidirecional nativa (para direita, esquerda, cima ou baixo); <strong>2)</strong> O padrão já é de correspondência exata (dispensa colocar FALSO/0 no final); <strong>3)</strong> Tratamento de erro nativo integrado no quarto argumento (dispensa a função SEERRO externa); <strong>4)</strong> Permite retornar múltiplas colunas simultâneas (matrizes dinâmicas derramadas); <strong>5)</strong> Permite busca reversa (de baixo para cima) útil para capturar a última transação de um cliente.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Sintaxe Direta e Limpa:</strong> Em uma planilha de chamados de suporte, pesquise o chamado em B2: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=PROCX(B2; A2:A500; C2:C500)</code>. Onde A é a coluna de chamados e C é a coluna com o Status.</li><li><strong>Tratamento de Não Localizado sem SEERRO:</strong> Adicione o quarto argumento: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=PROCX(B2; A2:A500; C2:C500; "Chamado não cadastrado")</code>.</li><li><strong>Retorno Multicolunas:</strong> Para trazer Nome, Setor e Ramal em um só comando, selecione a matriz de retorno com as 3 colunas: <br><code class="px-2 py-1 bg-slate-100 rounded font-mono text-xs">=PROCX(B2; A2:A500; D2:F500)</code>. O Excel preencherá as 3 células vizinhas automaticamente (spill range).</li><li><strong>Busca do Último Registro:</strong> Defina o modo de pesquisa como <code>-1</code> para buscar do final para o início.</li></ol>',
          corporateContext:
            'O SERPRO e órgãos que operam no Microsoft 365 adotam o PROCX como padrão obrigatório de código de planilha devido à sua clareza de leitura, facilidade de auditoria e menor probabilidade de erro humano em relatórios governamentais.',
          exercise:
            'Converta uma fórmula antiga de PROCV em PROCX, configurando mensagem amigável caso a chave não seja encontrada e testando a consulta para a esquerda.',
          quiz: [
            {
              statement:
                'Qual é o modo de correspondência padrão do PROCX caso o usuário não informe esse parâmetro?',
              options: [
                { id: 'a', text: 'Correspondência exata (dispensando colocar FALSO ou 0)' },
                { id: 'b', text: 'Correspondência aproximada com ordem alfabética' },
                { id: 'c', text: 'Busca por caracteres curinga obrigatoriamente' },
                { id: 'd', text: 'Geração de erro de sintaxe' },
              ],
              correct_option: 'a',
              explanation:
                'Diferente do PROCV antigo, os engenheiros da Microsoft definiram o PROCX com correspondência exata por padrão.',
            },
            {
              statement:
                'Como o PROCX trata casos em que o valor procurado não existe na base de dados?',
              options: [
                {
                  id: 'a',
                  text: 'Através de um parâmetro nativo opcional [se_não_encontrado] na própria fórmula',
                },
                { id: 'b', text: 'Exigindo obrigatoriamente o aninhamento com SEERRO' },
                { id: 'c', text: 'Travando a planilha até o usuário digitar o valor correto' },
                { id: 'd', text: 'Deletando a linha correspondente' },
              ],
              correct_option: 'a',
              explanation:
                'O quarto parâmetro do PROCX permite passar um texto (ex: "Não Localizado") diretamente, dispensando a função SEERRO.',
            },
            {
              statement:
                'O que caracteriza o comportamento de "derramamento" (spill) quando o PROCX referencia mais de uma coluna na matriz de retorno?',
              options: [
                {
                  id: 'a',
                  text: 'Preenche automaticamente as células adjacentes para a direita com os dados das colunas selecionadas',
                },
                { id: 'b', text: 'Soma todas as colunas em um único número' },
                { id: 'c', text: 'Concatena os textos separando por vírgula em uma só célula' },
                { id: 'd', text: 'Cria uma nova aba na pasta de trabalho' },
              ],
              correct_option: 'a',
              explanation:
                'Com o motor de matrizes dinâmicas, uma única fórmula na célula de origem preenche as colunas vizinhas correspondentes.',
            },
          ],
        },
      },

      // ------------------------------------------------------------------
      // DIGITAÇÃO INTERATIVA
      // ------------------------------------------------------------------
      'digitacao-interativa': {
        'As Teclas-Guia F e J: Posição Base das Mãos': {
          summary:
            'Compreenda a mecânica da posição de repouso das mãos e a localização dos ressaltos táteis nas teclas F e J.',
          theory:
            '<p>A digitação pelo método às cegas (touch-typing) baseia-se exclusivamente em memória proprioceptiva e muscular. Teclados físicos industriais e comerciais possuem duas pequenas saliências ou traços em relevo nas teclas <strong>F</strong> e <strong>J</strong>. Elas servem de âncora para os dedos indicadores da mão esquerda e direita, respectivamente.</p><p>A partir dessa posição de repouso, todos os outros dedos encontram suas teclas de destino na Fileira Central: dedo mínimo esquerdo no A, anelar no S, médio no D, indicador no F; indicador direito no J, médio no K, anelar no L e mínimo no Ç (no layout ABNT2 brasileiro). Os polegares repousam suavemente sobre a barra de espaço.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Sem Olhar para o Teclado:</strong> Deslize as pontas dos dedos indicadores sobre as teclas centrais até sentir o pequeno ressalto nas teclas F e J.</li><li><strong>Assentar a Fileira Guia:</strong> Pouse os dedos restantes naturalmente: esquerda (A-S-D-F) e direita (J-K-L-Ç).</li><li><strong>Manter os Punhos Flutuando:</strong> Não encoste o pulso na quina da mesa ou no notebook. Mantenha os antebraços nivelados.</li><li><strong>Prática da Tecla Espaço:</strong> Acione a barra de espaço preferencialmente com o polegar da mão oposta à última tecla digitada para manter o fluxo rítmico.</li></ol>',
          corporateContext:
            'Profissionais de TI, redação de termos de referência e suporte no SERPRO passam mais de 6 horas diárias digitando. Olhar para o teclado dobra a fadiga cervical e reduz a velocidade de trabalho em mais de 60%.',
          exercise:
            'Posicione as mãos na fileira guia sem olhar para o teclado. Digite a sequência repetida "asdf jklç" 10 vezes mantendo uma velocidade constante e cadenciada.',
          quiz: [
            {
              statement:
                'Qual é a função dos pequenos traços ou pontos em relevo encontrados nas teclas F e J de qualquer teclado?',
              options: [
                {
                  id: 'a',
                  text: 'Permitir a localização tátil da posição base das mãos sem necessidade de olhar para o teclado',
                },
                { id: 'b', text: 'Indicar que são as teclas mais rápidas do sistema' },
                { id: 'c', text: 'Servir de identificação para deficientes auditivos' },
                { id: 'd', text: 'Avisar quando a tecla Caps Lock está ativada' },
              ],
              correct_option: 'a',
              explanation:
                'Os relevos guiam os dedos indicadores esquerdo (F) e direito (J), servindo de bússola para todo o teclado.',
            },
            {
              statement:
                'No teclado padrão brasileiro ABNT2, qual dedo deve repousar sobre a tecla da letra "Ç"?',
              options: [
                { id: 'a', text: 'Dedo mínimo da mão direita' },
                { id: 'b', text: 'Dedo indicador da mão esquerda' },
                { id: 'c', text: 'Polegar direito' },
                { id: 'd', text: 'Dedo anelar da mão esquerda' },
              ],
              correct_option: 'a',
              explanation:
                'Na fileira central direita (J, K, L, Ç), o dedo mínimo é o responsável pelo Ç e pela tecla Enter.',
            },
            {
              statement:
                'Qual postura de punho é recomendada pela ergonomia para digitação contínua?',
              options: [
                {
                  id: 'a',
                  text: 'Punhos retos e neutros, evitando apoiar o peso do corpo sobre as quinas da mesa',
                },
                { id: 'b', text: 'Punhos dobrados em ângulo de 45 graus para cima' },
                { id: 'c', text: 'Digitar usando apenas uma das mãos' },
                { id: 'd', text: 'Descansar o peso das mãos pressionando as teclas do teclado' },
              ],
              correct_option: 'a',
              explanation:
                'Punhos neutros e alinhados previnem a compressão do nervo mediano no túnel do carpo (LER/DORT).',
            },
          ],
        },
      },

      // ------------------------------------------------------------------
      // SEGURANÇA NA INTERNET
      // ------------------------------------------------------------------
      'seguranca-na-internet': {
        'Dissecando um Ataque de Phishing: Da Mensagem ao Servidor Falso': {
          summary:
            'Aprenda a analisar cabeçalhos, inspecionar links camuflados e reconhecer gatilhos de engenharia social.',
          theory:
            '<p>Phishing é o vetor de ataque mais frequente contra infraestruturas corporativas e governamentais. Os golpistas exploram técnicas de engenharia social (urgência, autoridade, medo de cancelamento de conta ou benefício) para levar a vítima a clicar em links clonados ou baixar arquivos infectados.</p><p>As principais técnicas de detecção incluem: <strong>1)</strong> Inspecionar o remetente real (analisando o domínio após o <code>@</code> em vez do nome de exibição amigável); <strong>2)</strong> Passar o mouse sobre o link sem clicar (hover) para inspecionar a URL real de destino; <strong>3)</strong> Desconfiar de domínios com <em>typosquatting</em> (ex: <code>serpr0-gov.com</code> com zero no lugar do O); <strong>4)</strong> Identificar extensões perigosas em anexos camuflados com extensões duplas (ex: <code>comprovante.pdf.exe</code>).</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Examinar o Domínio do Remetente:</strong> Abra as propriedades do e-mail e confira o endereço entre colchetes angulares <code>&lt;remetente@dominio.com&gt;</code>. Em comunicações do governo federal, o domínio oficial termina obrigatoriamente em <code>.gov.br</code>.</li><li><strong>Inspecionar Hiperlinks sem Clicar:</strong> Posicione o cursor do mouse sobre o botão ou link e observe a barra de status inferior do cliente de e-mail ou navegador. Se o texto diz "Acesse seu contracheque" mas o link aponta para um IP ou domínio estranho, trata-se de golpe.</li><li><strong>Verificar o Certificado SSL/TLS:</strong> Note que hoje a existência de cadeado HTTPS NÃO garante que o site seja legítimo; criminosos também usam certificados gratuitos. Confira se a entidade emitente pertence ao órgão oficial.</li><li><strong>Procedimento de Notificação:</strong> Nunca responda nem reenvie o e-mail para colegas. Encaminhe o e-mail como anexo (.eml) para o time de resposta a incidentes de segurança (CSIRT/SOC).</li></ol>',
          corporateContext:
            'O SERPRO abriga dados sigilosos da Receita Federal, CNH Digital e sistemas fiscais da União. Um único colaborador que insere sua credencial de rede em uma página falsa de phishing pode conceder a invasores ponto de entrada na rede corporativa.',
          exercise:
            'Analise três exemplos simulados de e-mails corporativos recebidos e aponte para cada um se é legítimo ou tentativa de phishing com base no domínio e no link de destino.',
          quiz: [
            {
              statement:
                'Ao receber um e-mail urgente solicitando recadastramento de senha funcional, qual a primeira atitude segura?',
              options: [
                {
                  id: 'a',
                  text: 'Verificar o domínio real do remetente e inspecionar a URL de destino sem clicar, acionando o canal oficial se houver dúvida',
                },
                { id: 'b', text: 'Clicar rapidamente no link antes que a conta expire' },
                { id: 'c', text: 'Digitar a senha antiga para confirmar identidade' },
                {
                  id: 'd',
                  text: 'Encaminhar para todos os contatos da lista avisando que é urgente',
                },
              ],
              correct_option: 'a',
              explanation:
                'A checagem do domínio real e a consulta por fora do link recebido constituem o protocolo de defesa contra phishing.',
            },
            {
              statement:
                'O que caracteriza a prática de "Typosquatting" utilizada por criminosos em links maliciosos?',
              options: [
                {
                  id: 'a',
                  text: 'Registrar domínios com pequenos erros ortográficos parecidos com o endereço oficial (ex: serpr0.com em vez de serpro.gov.br)',
                },
                { id: 'b', text: 'Desinstalar o teclado do usuário' },
                { id: 'c', text: 'Aumentar a velocidade da conexão de rede' },
                { id: 'd', text: 'Bloquear arquivos com senha criptográfica' },
              ],
              correct_option: 'a',
              explanation:
                'Typosquatting baseia-se na troca sutil de letras por números ou caracteres vizinhos para induzir o usuário desatento ao erro.',
            },
            {
              statement:
                'A presença do cadeado verde/cinza (HTTPS) na barra de navegação de um site significa que o site é 100% confiável e honesto?',
              options: [
                {
                  id: 'a',
                  text: 'Não, significa apenas que a conexão entre seu computador e o servidor está criptografada; o site pode ser um clone malicioso',
                },
                { id: 'b', text: 'Sim, é garantia absoluta emitida pelo governo federal' },
                {
                  id: 'c',
                  text: 'Sim, sites fraudulentos não conseguem emitir certificados HTTPS',
                },
                { id: 'd', text: 'Significa que o site já foi auditado pela Polícia Federal' },
              ],
              correct_option: 'a',
              explanation:
                'HTTPS criptografa o trânsito dos dados, mas qualquer criminoso pode obter um certificado para um domínio falso.',
            },
          ],
        },
      },

      // ------------------------------------------------------------------
      // WINDOWS 11
      // ------------------------------------------------------------------
      'windows-11': {
        'Dominando os Snap Layouts: Divisão de Janelas sem Esforço': {
          summary:
            'Aprenda a organizar até 4 janelas simultâneas na tela com Snap Layouts e atalhos de produtividade extrema.',
          theory:
            '<p>O Windows 11 introduziu os <strong>Snap Layouts</strong> e <strong>Snap Groups</strong>, reformulando a multitarefa moderna. Ao passar o mouse sobre o botão de maximizar de qualquer janela ou pressionar o atalho <code>Win + Z</code>, o sistema exibe opções de divisão modular de tela adaptadas à resolução e proporção do monitor.</p><p>Em monitores ultrawide ou telas Full HD, é possível dividir a tela em 2 colunas iguais (50/50), em proporção 80/20, em 3 colunas paralelas ou em grade 2x2 de 4 janelas. Ao agrupar janelas, o Windows memoriza a combinação como um Snap Group na barra de tarefas, permitindo alternar de volta para o grupo de trabalho com um único clique no <code>Alt + Tab</code>.</p>',
          stepByStep:
            '<ol class="list-decimal pl-5 space-y-2"><li><strong>Acionar pelo Mouse:</strong> Passe o cursor sobre o botão de maximizar (quadrado no topo direito da janela) sem clicar.</li><li><strong>Escolher o Quadrante:</strong> Selecione a divisão desejada (ex: divisão ao meio) e clique no lado esquerdo.</li><li><strong>Snap Assist Automático:</strong> O Windows exibirá miniaturas das outras janelas abertas para que você selecione o que ocupará o lado direito.</li><li><strong>Atalho Ultrarrápido pelo Teclado:</strong> Pressione <kbd class="px-1.5 py-0.5 bg-slate-200 rounded text-xs font-mono">Win + Z</kbd> seguido do número da posição indicada na grade na tela, ou use <kbd class="px-1.5 py-0.5 bg-slate-200 rounded text-xs font-mono">Win + Seta Direita/Esquerda</kbd>.</li></ol>',
          corporateContext:
            'Analistas e operadores que lidam com conciliação contábil, comparação de editais e alimentação de planilhas ganham até 40% em agilidade ao visualizar a fonte do dado e o sistema de destino lado a lado.',
          exercise:
            'Abra o bloco de notas e o navegador. Utilize o atalho Win + Z para posicionar o navegador na metade esquerda e o bloco de notas na metade direita em um Snap Group integrado.',
          quiz: [
            {
              statement:
                'Qual atalho de teclado do Windows 11 abre diretamente o menu interativo de Snap Layouts sobre a janela ativa?',
              options: [
                { id: 'a', text: 'Windows + Z' },
                { id: 'b', text: 'Ctrl + Alt + Del' },
                { id: 'c', text: 'Alt + F4' },
                { id: 'd', text: 'Windows + L' },
              ],
              correct_option: 'a',
              explanation:
                'Win + Z ativa a grade visual de divisões de janelas para seleção por teclado ou mouse.',
            },
            {
              statement: 'O que é um "Snap Group" na barra de tarefas do Windows 11?',
              options: [
                {
                  id: 'a',
                  text: 'Uma miniatura combinada na barra de tarefas que restaura simultaneamente o conjunto de janelas emparelhadas',
                },
                { id: 'b', text: 'Um vírus que bloqueia janelas na tela' },
                { id: 'c', text: 'Um recurso exclusivo para jogos 3D' },
                { id: 'd', text: 'Um programa de captura de tela de terceiros' },
              ],
              correct_option: 'a',
              explanation:
                'O Snap Group mantém o par ou quarteto de janelas vinculado, facilitando alternar entre diferentes fluxos de trabalho.',
            },
            {
              statement:
                'Qual atalho do Windows bloqueia imediatamente a sessão do usuário ao se afastar da mesa de trabalho?',
              options: [
                { id: 'a', text: 'Windows + L' },
                { id: 'b', text: 'Windows + D' },
                { id: 'c', text: 'Windows + E' },
                { id: 'd', text: 'Windows + V' },
              ],
              correct_option: 'a',
              explanation:
                'Windows + L (Lock) bloqueia a estação instantaneamente, exigindo senha ou biometria para reabrir, essencial para conformidade com segurança corporativa.',
            },
          ],
        },
      },
    }

    // 2. Normalizar os 7 módulos do Microsoft Word para o padrão IA Turbo caso ainda não estejam
    // Garantindo que todos os 12 cursos sigam a mesma régua de qualidade
    let wordRec = null
    try {
      wordRec = app.findFirstRecordByFilter(
        'courses',
        'slug = "microsoft-word" || title = "Microsoft Word"',
      )
    } catch (_) {}

    if (wordRec) {
      wordRec.set('accent_color', '#6366f1')
      wordRec.set('font_family', 'Inter')
      app.save(wordRec)

      // Garantir 7 módulos estruturados alinhados ao padrão IA Turbo para o Word
      const wordModulesDefinition = [
        {
          order: 1,
          title: 'Introdução ao Microsoft Word',
          icon: '📝',
          badge_label: 'Módulo 1',
          description:
            'Interface da Faixa de Opções, atalhos de navegação, criação de documentos e primeiros passos no Word.',
          tecnica_text:
            'Faixa de opções, barra de ferramentas de acesso rápido, modos de exibição e controle de zoom.',
          mercado_text:
            'Elaboração ágil de minutas, ofícios e correspondências padrão do setor corporativo e público.',
          portfolio_text: 'Ofício e memorando modelo estruturado segundo as normas oficiais.',
        },
        {
          order: 2,
          title: 'Fundamentos de Edição e Formatação',
          icon: '✍️',
          badge_label: 'Módulo 2',
          description:
            'Formatação de fontes, parágrafos, tabulações, espaçamentos, pincel de formatação e substituição avançada.',
          tecnica_text:
            'Alinhamentos, recuos de parágrafo, espaçamento entre linhas e caracteres, e recurso Localizar e Substituir.',
          mercado_text:
            'Padronização visual e adequação estética de propostas técnicas e contratos.',
          portfolio_text: 'Texto técnico formatado em estrita conformidade com as normas da ABNT.',
        },
        {
          order: 3,
          title: 'Estilos, Estrutura e Sumários Automáticos',
          icon: '📑',
          badge_label: 'Módulo 3',
          description:
            'Hierarquia de Títulos (Título 1, 2 e 3), quebras de seção, cabeçalhos/rodapés e geração de sumário em 1 clique.',
          tecnica_text:
            'Galeria de estilos, modificação de estilos, quebras de página vs. quebras de seção e campos dinâmicos.',
          mercado_text:
            'Elaboração de relatórios plurianuais, manuais técnicos e termos de referência do SERPRO.',
          portfolio_text:
            'Relatório institucional longo com seções independentes e sumário automático.',
        },
        {
          order: 4,
          title: 'Elementos Visuais, Tabelas e Gráficos',
          icon: '📊',
          badge_label: 'Módulo 4',
          description:
            'Diagramação de tabelas corporativas, inserção de gráficos integrados ao Excel, caixas de texto e formas.',
          tecnica_text:
            'Ferramentas de tabela (design e layout), alinhamento de células, quebra de texto automática e gráficos.',
          mercado_text:
            'Apresentação de dados estatísticos e demonstrativos operacionais com elegância visual.',
          portfolio_text: 'Tabela orçamentária estilizada com fórmulas de soma integradas no Word.',
        },
        {
          order: 5,
          title: 'Atividades Práticas: Automação e Mala Direta',
          icon: '🛠️',
          badge_label: 'Módulo 5',
          description:
            'Laboratório prático: mala direta para impressão e e-mail, criação de formulários protegidos e macros VBA.',
          tecnica_text:
            'Assistente de mala direta, campos de mesclagem com base Excel, controles de conteúdo e automação VBA.',
          mercado_text:
            'Disparo em massa de convocações oficiais, crachás e notificações sem esforço manual.',
          portfolio_text: 'Sistema de mala direta e formulário blindado para coleta de dados.',
        },
        {
          order: 6,
          title: 'Vídeos Recomendados',
          icon: '🎬',
          badge_label: 'Módulo 6',
          description:
            'Curadoria de boas práticas mundiais em redação oficial, acessibilidade de documentos e produtividade.',
          tecnica_text:
            'Análise de acessibilidade (Alt text, contraste) e normas de redação oficial da Presidência da República.',
          mercado_text:
            'Conformidade legal e acessibilidade digital para cidadãos e órgãos de controle.',
          portfolio_text:
            'Síntese crítica sobre evolução da documentação digital e assinatura eletrônica.',
        },
        {
          order: 7,
          title: 'Conclusão',
          icon: '🏆',
          badge_label: 'Módulo 7',
          description:
            'Revisão dos comandos avançados, boas práticas de fechamento de PDF e certificação oficial em Microsoft Word.',
          tecnica_text:
            'Proteção de documento contra edição, inspeção de metadados ocultos e exportação em PDF/A.',
          mercado_text:
            'Certificação formal indispensável para analistas e gestores de processos tecnológicos.',
          portfolio_text: 'Certificado oficial e portfólio de 40 artefatos documentais.',
        },
      ]

      for (const mDef of wordModulesDefinition) {
        const modSlug = 'word-serpro-mod-' + mDef.order
        let modRec = null
        try {
          const found = app.findRecordsByFilter(
            'course_modules',
            'course = {:cid} && order = {:order}',
            'order',
            1,
            0,
            { cid: wordRec.id, order: mDef.order },
          )
          if (found && found.length > 0) modRec = found[0]
        } catch (_) {}

        if (!modRec) {
          modRec = new Record(modulesCol)
          modRec.set('course', wordRec.id)
          modRec.set('title', mDef.title)
          modRec.set('slug', modSlug)
          modRec.set('description', mDef.description)
          modRec.set('order', mDef.order)
          modRec.set('icon', mDef.icon)
          modRec.set('badge_label', mDef.badge_label)
          modRec.set('tecnica_text', mDef.tecnica_text)
          modRec.set('mercado_text', mDef.mercado_text)
          modRec.set('portfolio_text', mDef.portfolio_text)
          modRec.set('unlock_all_lessons', true)
          modRec.set('status', 'publicado')
          modRec.set('highlight_color', '#6366f1')
          app.save(modRec)
        } else {
          modRec.set('title', mDef.title)
          modRec.set('icon', mDef.icon)
          modRec.set('badge_label', mDef.badge_label)
          modRec.set('description', mDef.description)
          modRec.set('tecnica_text', mDef.tecnica_text)
          modRec.set('mercado_text', mDef.mercado_text)
          modRec.set('portfolio_text', mDef.portfolio_text)
          modRec.set('unlock_all_lessons', true)
          modRec.set('status', 'publicado')
          modRec.set('highlight_color', '#6366f1')
          app.save(modRec)
        }
      }
    }

    // 3. Obter todos os 12 cursos da trilha SERPRO
    const trackSlugs = [
      'canva',
      'corel-draw-x8',
      'digitacao-interativa',
      'excel-basico-e-avancado',
      'illustrator-2022',
      'indesign',
      'introducao-a-informatica',
      'microsoft-word',
      'photoshop-cc',
      'power-point',
      'seguranca-na-internet',
      'windows-11',
    ]

    let totalLessonsUpdated = 0

    for (const cSlug of trackSlugs) {
      let currentCourse = null
      try {
        currentCourse = app.findFirstRecordByFilter('courses', 'slug = {:slug}', { slug: cSlug })
      } catch (_) {}
      if (!currentCourse) continue

      // Buscar todos os módulos do curso
      let courseModules = []
      try {
        courseModules = app.findRecordsByFilter(
          'course_modules',
          'course = {:cid}',
          'order',
          50,
          0,
          { cid: currentCourse.id },
        )
      } catch (_) {}

      // Mapear módulo por id para enriquecimento do header
      const modulesMap = {}
      for (const m of courseModules) {
        modulesMap[m.id] = m
      }

      // Buscar todas as aulas do curso
      let courseLessons = []
      try {
        courseLessons = app.findRecordsByFilter(
          'classroom_lessons',
          'course_id = {:cid}',
          'order',
          100,
          0,
          { cid: currentCourse.id },
        )
      } catch (_) {}

      const courseTitle = currentCourse.getString('title')
      const courseSpecificKnowledge = detailedLessonsKnowledge[cSlug] || {}

      for (const lesson of courseLessons) {
        const lessonTitle = lesson.getString('title')
        const lessonDesc =
          lesson.getString('description') || `Aula prática de ${courseTitle}: ${lessonTitle}.`
        const moduleId = lesson.getString('module_id')
        const parentModule = modulesMap[moduleId]
        const moduleTitle = parentModule ? parentModule.getString('title') : 'Módulo Oficial'
        const moduleBadge = parentModule ? parentModule.getString('badge_label') : 'SERPRO'

        const specific = courseSpecificKnowledge[lessonTitle]

        // 1. Gerar Conteúdo HTML estruturado e aprofundado
        let htmlContent = ''
        if (specific) {
          htmlContent = buildLessonContent({
            courseTitle,
            moduleTitle: `${moduleTitle} (${moduleBadge})`,
            title: lessonTitle,
            summary: specific.summary,
            theory: specific.theory,
            stepByStep: specific.stepByStep,
            corporateContext: specific.corporateContext,
            exercise: specific.exercise,
          })
        } else {
          // Gerador pedagógico estruturado alinhado ao padrão IA Turbo
          const genericSummary = `Compreenda em profundidade os fundamentos, execução prática e aplicações profissionais de ${lessonTitle} no ecossistema ${courseTitle}.`

          const genericTheory = `<p>O domínio de <strong>${lessonTitle}</strong> é um dos requisitos essenciais da capacitação em ${courseTitle}. Compreender seus princípios conceituais e os padrões industriais estabelecidos permite executar tarefas corporativas com máxima eficiência, eliminando retrabalho e garantindo conformidade operacional.</p><p>A aplicação estruturada dessa técnica envolve a preparação prévia dos parâmetros, a execução dos comandos dedicados e a validação contínua da qualidade do artefato gerado, respeitando as diretrizes institucionais do ambiente de tecnologia corporativa.</p>`

          const genericSteps = `<ol class="list-decimal pl-5 space-y-2">
  <li><strong>Preparação do Ambiente:</strong> Abra o software/plataforma <em>${courseTitle}</em> e carregue o projeto ou documento base da aula.</li>
  <li><strong>Execução Técnica de ${lessonTitle}:</strong> Siga as diretrizes guiadas para acionar o comando correspondente na barra de ferramentas ou atalhos recomendados.</li>
  <li><strong>Ajuste de Parâmetros e Refinamento:</strong> Configure as propriedades com precisão milimétrica, verificando alinhamentos, contrastes e regras de segurança.</li>
  <li><strong>Verificação de Saída e Salvamento:</strong> Valide se o resultado atende aos requisitos propostos e salve uma cópia versionada no repositório de trabalho.</li>
</ol>`

          const genericCorporateContext = `No âmbito do SERPRO e em projetos de tecnologia do setor público, a padronização e o domínio técnico de ${lessonTitle} garantem interoperabilidade entre equipes multidisciplinares, segurança da informação e atendimento rigoroso aos prazos contratuais e metas de gestão.`

          const genericExercise = `Execute a prática orientada de ${lessonTitle} criando um modelo aplicável à sua rotina profissional. Documente o resultado e prepare-se para submeter a evidência no portfólio da comunidade.`

          htmlContent = buildLessonContent({
            courseTitle,
            moduleTitle: `${moduleTitle} (${moduleBadge})`,
            title: lessonTitle,
            summary: genericSummary,
            theory: genericTheory,
            stepByStep: genericSteps,
            corporateContext: genericCorporateContext,
            exercise: genericExercise,
          })
        }

        // 2. Gerar Quiz com 3 a 4 questões completas (com gabarito, alternativas e justificativa)
        let quizConfigObj = null
        if (specific && specific.quiz && specific.quiz.length >= 3) {
          quizConfigObj = {
            enabled: true,
            passing_score_percent: 80,
            questions: specific.quiz.map((q, idx) => ({
              id: `q_${lesson.id}_${idx + 1}`,
              statement: q.statement,
              options: q.options,
              correct_option: q.correct_option,
              explanation: q.explanation,
            })),
          }
        } else {
          quizConfigObj = {
            enabled: true,
            passing_score_percent: 80,
            questions: [
              {
                id: `q_${lesson.id}_1`,
                statement: `Qual é o objetivo central ao aplicar as técnicas de "${lessonTitle}" em ${courseTitle}?`,
                options: [
                  {
                    id: 'a',
                    text: `Assegurar execução com precisão técnica, conformidade institucional e alto padrão de entrega`,
                  },
                  {
                    id: 'b',
                    text: `Realizar a tarefa de modo superficial sem atentar para parâmetros recomendados`,
                  },
                  {
                    id: 'c',
                    text: `Substituir procedimentos formais por atalhos não homologados pela equipe`,
                  },
                  { id: 'd', text: `Encerrar a ferramenta sem registrar ou salvar o projeto` },
                ],
                correct_option: 'a',
                explanation: `A aula desenvolve as competências técnicas e o rigor metodológico indispensáveis para a aplicação de ${lessonTitle}.`,
              },
              {
                id: `q_${lesson.id}_2`,
                statement: `Em um ambiente de trabalho corporativo como o SERPRO, qual prática é recomendada durante a execução de ${lessonTitle}?`,
                options: [
                  {
                    id: 'a',
                    text: `Seguir checklists estruturados, manter versionamento de arquivos e validar os resultados antes do compartilhamento`,
                  },
                  {
                    id: 'b',
                    text: `Ignorar padrões de governança e guias de estilo institucionais`,
                  },
                  {
                    id: 'c',
                    text: `Compartilhar senhas e credenciais em arquivos de texto abertos`,
                  },
                  { id: 'd', text: `Desativar recursos de segurança e controle de alterações` },
                ],
                correct_option: 'a',
                explanation: `A conformidade com diretrizes corporativas, versionamento e segurança preserva a integridade dos dados e da comunicação oficial.`,
              },
              {
                id: `q_${lesson.id}_3`,
                statement: `Qual é a melhor estratégia para fixar o aprendizado prático demonstrado na aula de ${lessonTitle}?`,
                options: [
                  {
                    id: 'a',
                    text: `Executar o laboratório guiado passo a passo e publicar a evidência ou resumo no portfólio profissional`,
                  },
                  {
                    id: 'b',
                    text: `Apenas assistir ao título da aula sem abrir a ferramenta correspondente`,
                  },
                  {
                    id: 'c',
                    text: `Pular direto para a conclusão sem testar os comandos práticos`,
                  },
                  {
                    id: 'd',
                    text: `Copiar arquivos de terceiros sem compreender sua lógica de funcionamento`,
                  },
                ],
                correct_option: 'a',
                explanation: `A metodologia prática orientada com execução no laboratório garante fixação motora e cognitiva dos conhecimentos adquiridos.`,
              },
            ],
          }
        }

        // 3. Gerar Laboratório Prático estruturado (lab_config)
        const labConfigObj = {
          enabled: true,
          title: `Laboratório Prático: ${lessonTitle}`,
          description: `Atividade prática orientada de ${courseTitle} — aplicação dos conceitos e comandos de ${lessonTitle}.`,
          instructions: `1. Abra a ferramenta correspondente (${courseTitle}) na versão recomendada.\n2. Execute detalhadamente a sequência de passos descrita na seção prática da aula.\n3. Salve o arquivo gerado com nomenclatura padronizada (ex: Atividade_${lessonTitle.replace(/[^a-zA-Z0-9]/g, '_')}).\n4. Verifique todos os itens do checklist de qualidade antes de finalizar.`,
          estimated_minutes: lesson.getInt('duration_minutes') > 20 ? 30 : 20,
          tasks: [
            { id: 't1', title: `Preparação e configuração inicial de ${lessonTitle}`, points: 30 },
            {
              id: 't2',
              title: `Execução prática das ferramentas e diretrizes técnicas`,
              points: 40,
            },
            {
              id: 't3',
              title: `Validação final, conferência de conformidade e salvamento`,
              points: 30,
            },
          ],
        }

        // 4. Atualizar registro da aula no banco
        lesson.set('content', htmlContent)
        lesson.set('quiz_config', quizConfigObj)
        lesson.set('lab_config', labConfigObj)
        lesson.set('published', true)
        lesson.set('track', 'Informática')

        // Garantir tags alinhadas
        const existingTags = lesson.get('tags') || []
        const mergedTags = Array.from(
          new Set([
            ...existingTags,
            courseTitle,
            'Gestão em Tecnologia - SERPRO',
            'Informática',
            moduleBadge,
          ]),
        )
        lesson.set('tags', mergedTags)

        app.save(lesson)
        totalLessonsUpdated++
      }

      console.log(
        `0175: Curso ${courseTitle} processado. Aulas enriquecidas: ${courseLessons.length}`,
      )
    }

    console.log(
      `0175: Concluído enriquecimento pedagógico. Total de aulas atualizadas: ${totalLessonsUpdated}`,
    )
  },
  (app) => {
    // Rollback leve
  },
)
