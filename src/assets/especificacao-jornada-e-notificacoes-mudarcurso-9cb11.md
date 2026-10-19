# Sistema de Jornada, Atividades e Notificações do Aluno

## Especificação funcional para o Portal MudarCurso.com.br

**Princípio do portal:** Sucesso exige um plano aplicado.  
**Objetivo:** registrar a jornada completa de cada pessoa — da primeira visita ao nível Premium — e transformar cada ação, conquista ou sinal de dificuldade em acompanhamento útil, oportuno e respeitoso.

---

## 1. Visão do sistema

O sistema reúne quatro componentes conectados:

1. **Linha do tempo do aluno:** histórico cronológico de visitas, cadastros, aulas, atividades, contatos, ausências, pagamentos, conquistas e suporte.
2. **Motor de jornada:** identifica a etapa atual, o próximo passo recomendado e os critérios para avançar.
3. **Central de notificações:** envia mensagens ao aluno e alertas internos à equipe conforme eventos e regras configuráveis.
4. **Painel de acompanhamento:** permite que secretaria, pedagogia, consultoria e administração atuem com contexto, prioridade e registro de retorno.

Cada registro deve responder: **quem fez o quê, quando, em qual curso ou contexto, qual foi o resultado e qual é o próximo passo?**

---

## 2. Jornada do visitante ao Premium

| Etapa                           | Entrada / critério                                                     | Ações registradas                                                                                                    | Próximo passo do portal                                                    |
| ------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| **1. Visitante**                | Acessou uma página pública, curso, artigo ou campanha                  | Página, origem/UTM, horário, dispositivo e consentimentos aplicáveis; sem tentar identificar quem não se identificou | Apresentar conteúdo relevante e convite claro para conhecer uma trilha     |
| **2. Interessado**              | Enviou formulário, iniciou conversa ou salvou um curso                 | Dados fornecidos, interesse, canal, origem, consentimento, curso/trilha e preferência de contato                     | Responder, qualificar objetivo e recomendar caminho                        |
| **3. Lead qualificado**         | Informou objetivo, disponibilidade ou necessidade e aceitou orientação | Respostas de qualificação, consultor responsável, prioridade, tentativas e resultado de cada contato                 | Agendar conversa, aula experimental ou matrícula                           |
| **4. Matriculado / onboarding** | Matrícula confirmada                                                   | Curso, turma, status financeiro pertinente, aceite de termos, início previsto e conclusão do onboarding              | Garantir acesso, boas-vindas, primeira aula e primeira entrega             |
| **5. Aluno ativo**              | Iniciou a trilha e mantém atividade                                    | Aulas, tempo/etapas concluídas, tarefas, evidências, frequência, notas e interações de suporte                       | Recomendar próxima aula, prática e meta semanal                            |
| **6. Aluno em atenção**         | Ausência, queda de atividade, bloqueio ou meta vencida                 | Sinal que gerou atenção, tentativas de contato, resposta, plano combinado e data de revisão                          | Oferecer ajuda humana e um passo de retomada pequeno e concreto            |
| **7. Concluinte**               | Cumpriu requisitos acadêmicos da trilha                                | Requisitos concluídos, avaliação, projeto/portfólio, certificado e feedback                                          | Apoiar apresentação do portfólio e próximo objetivo profissional           |
| **8. Alumni / avançado**        | Concluiu uma trilha e segue conectado                                  | Novas trilhas, indicações, participação em comunidade/eventos e resultados informados                                | Sugerir continuidade alinhada ao objetivo declarado                        |
| **9. Premium**                  | Atendeu aos critérios definidos e aceitou os benefícios/termos Premium | Critério de elegibilidade, aceite, plano/benefícios, validade, uso e renovação/cancelamento                          | Ativar benefícios, acompanhamento prioritário e revisão periódica de valor |

**Nota de produto:** Premium deve ser uma categoria baseada em critérios transparentes configurados pela administração (por exemplo, plano contratado, programa específico ou benefícios elegíveis). Conclusão de curso, engajamento ou capacidade financeira não devem, por si sós, ser tratados como autorização para alterar plano ou cobrar.

### Estados e transições

- Uma pessoa pode avançar, pausar, retornar ou estar vinculada a mais de um curso.
- **Etapa da pessoa** e **situação da matrícula** são dimensões separadas. Ex.: aluno ativo em um curso e lead qualificado para outro.
- Registrar a transição com estado anterior, novo estado, data, regra que a originou e ator (pessoa, equipe ou automação).
- Permitir correção manual com justificativa e trilha de auditoria; preservar o evento original.
- Situações da matrícula: `interessado`, `aguardando_pagamento`, `matriculado`, `em_andamento`, `pausado`, `concluido`, `cancelado`, `trancado`.

---

## 3. Registro de atividades (eventos)

### Campos mínimos de todo evento

- `event_id` único e imutável
- `person_id` e, quando aplicável, `enrollment_id`, `course_id`, `class_id`
- `event_type` (vocabulário controlado)
- `occurred_at` em UTC e exibição no fuso local do portal
- `source` (portal, aplicativo, equipe, integração, automação, importação)
- `actor_type` e `actor_id` quando conhecido
- `channel` (site, WhatsApp, e-mail, SMS, aula presencial, telefone, sistema)
- `status` / `outcome`
- `metadata` estruturada, sem dados sensíveis desnecessários
- `correlation_id` para relacionar evento a fluxo, campanha ou sessão
- `consent_context` para registrar preferências e base operacional da comunicação quando pertinente

### Catálogo inicial de eventos

| Grupo                | Eventos sugeridos                                                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Navegação            | `page_viewed`, `course_viewed`, `search_performed`, `cta_clicked`, `enrollment_started`                                                                                                                |
| Relacionamento       | `lead_created`, `qualification_answered`, `contact_requested`, `message_sent`, `message_delivered`, `message_replied`, `consultation_scheduled`, `consultation_completed`                              |
| Matrícula            | `enrollment_created`, `enrollment_confirmed`, `payment_status_changed`, `terms_accepted`, `access_granted`, `onboarding_step_completed`                                                                |
| Aprendizagem         | `course_started`, `lesson_started`, `lesson_completed`, `learning_session_completed`, `assessment_submitted`, `assessment_graded`, `practice_submitted`, `evidence_uploaded`, `portfolio_item_created` |
| Frequência           | `class_scheduled`, `attendance_marked`, `absence_marked`, `late_arrival_marked`, `makeup_requested`, `makeup_scheduled`, `makeup_completed`                                                            |
| Metas e progresso    | `goal_created`, `goal_due_soon`, `goal_completed`, `goal_overdue`, `streak_reached`, `milestone_reached`, `progress_stalled`                                                                           |
| Apoio                | `help_requested`, `support_case_opened`, `support_case_updated`, `support_case_resolved`, `human_followup_recorded`                                                                                    |
| Conclusão e carreira | `course_completed`, `certificate_issued`, `portfolio_shared`, `job_application_recorded`, `service_offer_created`, `career_outcome_updated`                                                            |
| Comunidade           | `community_joined`, `event_registered`, `event_attended`, `referral_submitted`, `feedback_submitted`                                                                                                   |
| Premium              | `premium_eligibility_reached`, `premium_terms_accepted`, `premium_activated`, `premium_benefit_used`, `premium_reviewed`, `premium_renewed`, `premium_cancelled`                                       |
| Preferências         | `notification_preference_updated`, `consent_updated`, `account_deleted_requested`                                                                                                                      |

**Evitar eventos ruidosos:** page views repetidas podem ser agregadas por sessão; não registrar conteúdo digitado em campos de senha, pagamento ou mensagens privadas fora do necessário. Não inferir atenção, saúde, condição financeira ou perfil sensível a partir de comportamento de navegação.

---

## 4. Sistema de metas e progresso

### Tipos de meta

- **Meta de aprendizagem:** concluir aula, módulo, exercício ou avaliação.
- **Meta de aplicação:** executar tarefa prática ou desafio do curso.
- **Meta de portfólio:** produzir evidência visível (arquivo, link, foto, vídeo, relatório ou projeto).
- **Meta de carreira/renda:** ação escolhida pelo aluno, como revisar currículo, apresentar proposta ou publicar portfólio.
- **Meta de frequência:** comparecer ou repor aula.

### Campos da meta

`goal_id`, responsável, curso/trilha, descrição, tipo, critério de conclusão, prazo, status (`planejada`, `em_andamento`, `concluida`, `atrasada`, `cancelada`), evidência opcional, data de conclusão e origem (aluno, professor, plano pedagógico).

### Ciclo semanal recomendado

1. Aluno escolhe ou confirma até três prioridades.
2. Portal converte cada prioridade em ação pequena, com prazo e evidência esperada.
3. Lembrete antes do prazo, ajustável às preferências.
4. Ao concluir, registrar evidência e reconhecer o avanço.
5. Se atrasar, perguntar se o aluno quer ajustar prazo, pedir ajuda ou reduzir o escopo.
6. Revisão semanal com progresso, obstáculos e próximo passo.

O sistema não deve punir automaticamente uma meta atrasada. Meta vencida é convite para revisão, não rótulo de fracasso.

---

## 5. Regras de notificações ao aluno

Cada notificação deve ter: evento disparador, público, canal, atraso, condição, prioridade, texto/modelo, limite de repetição, janela de silêncio, opção de preferência e ação de destino (deep link). A notificação só é enviada se continuar útil no momento do envio; cancelar lembretes obsoletos após conclusão, reagendamento ou resolução.

### Matriz de notificações

| Gatilho                                 | Quando                                                  | Para quem / canal                                      | Ação sugerida                                                      |
| --------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------ |
| Cadastro concluído                      | Imediato                                                | Interessado / e-mail ou WhatsApp conforme preferência  | Confirmar recebimento e indicar próximo passo                      |
| Pedido de contato                       | Imediato, dentro do horário de atendimento              | Lead / canal solicitado; equipe recebe alerta          | Informar prazo esperado e permitir acompanhar solicitação          |
| Matrícula confirmada                    | Imediato                                                | Matriculado / e-mail + notificação no portal           | Acessar curso, concluir onboarding e conhecer a primeira atividade |
| Acesso liberado                         | Imediato                                                | Matriculado / e-mail ou portal                         | Abrir primeira aula                                                |
| Onboarding incompleto                   | Após 24h e 72h, no máximo                               | Matriculado / canal preferido                          | Retomar o passo pendente ou pedir ajuda                            |
| Primeira aula não iniciada              | 48h após liberação, se matrícula ativa                  | Aluno / portal; WhatsApp apenas com preferência válida | Abrir aula inicial ou falar com suporte                            |
| Aula/módulo concluído                   | Imediato                                                | Aluno / portal                                         | Reconhecer avanço e apresentar próxima prática                     |
| Meta próxima do prazo                   | 24h antes, configurável                                 | Aluno / portal ou e-mail                               | Revisar plano e abrir tarefa                                       |
| Meta concluída                          | Imediato                                                | Aluno / portal                                         | Celebrar entrega e registrar evidência/portfólio                   |
| Meta atrasada                           | 24h após prazo, uma vez                                 | Aluno / portal                                         | Oferecer opções: concluir, ajustar prazo ou pedir apoio            |
| Aula ao vivo próxima                    | 24h e 1h antes; cancelável                              | Aluno inscrito / canal escolhido                       | Ver horário, local/link e opção de avisar ausência                 |
| Falta registrada                        | Assim que registrada, após validação                    | Aluno / portal ou canal preferido                      | Confirmar falta e escolher reposição/contato                       |
| Falta sem retorno                       | 1 dia útil depois                                       | Aluno; alerta pedagógico se persistir                  | Verificar se precisa de apoio e combinar retomada                  |
| Duas ausências consecutivas             | Após segunda falta confirmada                           | Aluno + equipe pedagógica                              | Contato humano prioritário e plano de retorno                      |
| Queda de atividade                      | 7 dias sem atividade em curso ativo, respeitando pausas | Aluno / portal; tarefa para equipe conforme risco      | Retomar com uma ação curta ou informar pausa                       |
| Atividade estacionada                   | 14 dias, sem resposta a contato anterior                | Equipe de sucesso/consultor                            | Revisar caso antes de novo contato; evitar disparos repetidos      |
| Avaliação disponível                    | Imediato                                                | Aluno / portal                                         | Fazer avaliação ou revisar conteúdo de apoio                       |
| Resultado da avaliação                  | Após correção                                           | Aluno / portal                                         | Mostrar resultado, feedback e próximo conteúdo recomendado         |
| Certificado emitido                     | Imediato                                                | Concluinte / e-mail + portal                           | Baixar certificado e montar/atualizar portfólio                    |
| Suporte atualizado                      | A cada mudança relevante                                | Aluno / canal de abertura                              | Consultar resposta ou responder à equipe                           |
| Renovação Premium                       | 7 dias e 1 dia antes, se aplicável                      | Premium / canal consentido                             | Revisar benefícios, condições e preferência de continuidade        |
| Cancelamento ou solicitação de exclusão | Confirmação imediata                                    | Pessoa / canal de solicitação                          | Informar protocolo e próximos passos aplicáveis                    |

### Exemplos de mensagens

- **Boas-vindas:** “Seu acesso ao curso está pronto. O primeiro passo é simples: abra a aula inicial e conclua a atividade de boas-vindas. Se travar em qualquer ponto, toque em ‘Preciso de ajuda’.”
- **Meta chegando:** “Sua meta de [ação] vence amanhã. Quer manter o prazo, ajustar a data ou receber ajuda para concluir?”
- **Falta:** “Sentimos sua falta na aula de [curso] em [data]. Quer combinar uma reposição ou contar para a equipe o que aconteceu?”
- **Retomada:** “Faz alguns dias que você não acessa [curso]. Podemos retomar com uma atividade curta de 15 minutos, ajustar seu plano ou pausar os lembretes. O que funciona melhor?”
- **Conquista:** “Você concluiu [marco]. A evidência já foi registrada em sua trilha. Próximo passo: [ação concreta].”
- **Premium:** “Seu nível Premium está ativo até [data]. Consulte os benefícios e a forma de renovação em [link]. Você pode gerenciar suas preferências no portal.”

Tom humano, claro e sem culpa. Usar o nome somente quando fornecido e disponível para esse fim.

---

## 6. Alertas e tarefas internas da equipe

| Prioridade              | Gatilho                                                                                                                      | Fila sugerida                | SLA inicial configurável            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------------- |
| **P1 – urgente**        | Solicitação explícita de ajuda bloqueante; erro de acesso que impede aula; risco de perder aula agendada por falha do portal | Suporte / secretaria         | Primeiro retorno em até 1 hora útil |
| **P2 – alta**           | Duas faltas consecutivas; aluno pede trancamento/cancelamento; matrícula confirmada sem acesso                               | Pedagogia / sucesso do aluno | Até 1 dia útil                      |
| **P3 – acompanhamento** | Onboarding incompleto após 72h; 7 dias sem atividade; meta atrasada sem resposta                                             | Sucesso do aluno / consultor | Até 2 dias úteis                    |
| **P4 – rotina**         | Feedback, marco concluído, certificado ou indicação                                                                          | Equipe responsável           | Conforme fila operacional           |

Cada tarefa interna deve registrar responsável, prazo, tentativas, canal, resultado e próximo compromisso. Se o aluno já resolveu a situação ou pediu pausa, encerrar/suspender alertas relacionados.

---

## 7. Preferências, limites e experiência respeitosa

- Centro de preferências acessível no perfil: e-mail, WhatsApp, SMS, notificações do portal, lembretes de aula, progresso e comunicações promocionais.
- Separar mensagens necessárias à operação da matrícula de comunicações promocionais; registrar consentimento, origem, data e revogação quando aplicável.
- Permitir silenciar lembretes, escolher frequência e definir horários de descanso; padrão de envio entre 8h e 20h no fuso local, ajustável por política do portal.
- Limite padrão: até 2 notificações automatizadas não essenciais por dia e até 5 por semana; alertas operacionais essenciais ficam sujeitos a política própria e devem permanecer proporcionais.
- Agrupar eventos próximos em resumo diário quando possível. Não enviar o mesmo alerta por vários canais ao mesmo tempo sem necessidade.
- Repetir no máximo uma vez por gatilho até haver nova atividade; depois de duas tentativas sem retorno, abrir tarefa para avaliação humana em vez de intensificar disparos.
- Cada mensagem deve oferecer ação clara, link seguro para o portal e opção de ajustar preferências.
- Respeitar regras aplicáveis de privacidade, proteção de dados, retenção e atendimento a solicitações do titular. Coletar apenas o necessário para educação, suporte e operação.

---

## 8. Painéis e indicadores

### Painel do aluno

- Etapa da jornada e situação de cada matrícula
- Progresso por curso/módulo e última atividade
- Próxima aula, tarefa e meta
- Frequência, reposições pendentes e evidências/portfólio
- Conquistas e certificado
- Solicitações de suporte e respostas
- Preferências de notificação e pausas
- Status e benefícios Premium, se elegível/ativo

### Painel da equipe

- Novos visitantes/contatos por origem e trilha, em forma agregada
- Conversão entre etapas da jornada
- Matrículas sem onboarding concluído
- Acesso não iniciado em 48h
- Frequência e faltas consecutivas
- Alunos sem atividade em 7/14 dias
- Metas atrasadas e tarefas de acompanhamento abertas
- Pedidos de suporte por prioridade e SLA
- Conclusões, certificados e evidências de portfólio
- Premium: elegibilidade, aceite, uso de benefícios e renovações
- Taxa de entrega, resposta e descadastro por canal

Evitar rankings públicos de alunos. Relatórios individuais devem ficar restritos aos papéis autorizados; relatórios gerenciais devem priorizar agregação.

---

## 9. Permissões e trilha de auditoria

- **Aluno:** consulta seus dados, progresso, metas e preferências; registra tarefas e evidências próprias.
- **Instrutor/pedagógico:** acompanha progresso e frequência dos alunos vinculados; registra avaliações, faltas justificadas e plano pedagógico.
- **Sucesso/consultoria:** vê os dados necessários para onboarding e acompanhamento; registra contatos e próximos passos.
- **Secretaria/financeiro:** acessa dados operacionais pertinentes à matrícula e atendimento, sem exposição de conteúdo pedagógico desnecessário.
- **Administrador:** configura eventos, regras, modelos, canais, permissões e relatórios; ações administrativas ficam auditadas.

Acesso deve seguir menor privilégio. Toda visualização ou alteração de dado sensível, mudança de etapa, ajuste de frequência, concessão Premium e alteração manual relevante deve produzir registro de auditoria com autor, data, motivo e valores alterados.

---

## 10. Requisitos técnicos e lógica de execução

1. **Registrar evento antes de disparar notificações.** A entrega de notificação deve ser assíncrona e não bloquear aula, matrícula ou navegação.
2. **Idempotência:** reprocessar o mesmo evento não pode duplicar transições, tarefas ou mensagens.
3. **Fila e retentativa:** usar estados `queued`, `sent`, `delivered`, `failed`, `cancelled`; retentativas limitadas e auditáveis.
4. **Regras versionadas:** alterações de regras/modelos preservam qual versão disparou cada notificação.
5. **Cancelamento inteligente:** invalidar lembretes se aluno concluir, reagendar, cancelar matrícula, abrir chamado ou pausar comunicações.
6. **Dados mínimos:** armazenar somente metadados necessários; controlar retenção por categoria e política do portal.
7. **Fuso:** persistir datas em UTC e apresentar no fuso do aluno ou, se ausente, no fuso padrão do portal.
8. **Falhas de integração:** registrar erro técnico e criar alerta interno; não afirmar ao aluno que uma ação ocorreu sem confirmação do serviço de origem.
9. **Personalização:** regras, prazos, canais e limites devem ser configuráveis por curso, turma e modalidade, com padrão global seguro.
10. **Observabilidade:** medir eventos recebidos, eventos ignorados, notificações enviadas/entregues/falhas, duplicidades evitadas e tarefas fora do SLA.

### Fluxo resumido

`ação do usuário/equipe → evento validado → atualização da jornada/progresso → avaliação das regras → verificação de preferências e supressões → notificação e/ou tarefa interna → registro de entrega e resultado → atualização da linha do tempo`

---

## 11. Critérios de aceite para a primeira versão

- Uma visita anônima gera apenas métricas agregadas; um contato identificado cria perfil e registra origem/consentimentos pertinentes.
- A pessoa pode ter vários interesses e matrículas sem misturar o progresso entre cursos.
- Matrícula confirmada libera onboarding; a conclusão de cada passo aparece na linha do tempo.
- Aula, tarefa, meta, falta, reposição, suporte e certificado ficam associados à pessoa e ao curso corretos.
- Regras de falta e inatividade criam ações proporcionais, com limite de repetição e opção de pausa.
- Conclusão da tarefa cancela lembretes pendentes correspondentes.
- O aluno consegue ver e ajustar suas preferências sem depender da equipe.
- Alterações manuais e concessões Premium têm ator, data e motivo auditáveis.
- A equipe vê fila de acompanhamento, responsável, SLA e resultado sem precisar reconstruir contexto em conversas separadas.
- O portal apresenta ao aluno um próximo passo claro e executável em cada etapa da jornada.

---

## 12. Sequência de implantação sugerida

**Fase 1 — Fundamentos:** perfil único, matrículas separadas, linha do tempo, catálogo de eventos e permissões.  
**Fase 2 — Aprendizagem:** aulas, metas, evidências, frequência, faltas e reposições.  
**Fase 3 — Notificações:** preferências, modelos, limites, cancelamento inteligente e logs de entrega.  
**Fase 4 — Operação:** filas internas, responsáveis, SLAs e painéis.  
**Fase 5 — Avanço e Premium:** conclusão, portfólio, alumni, critérios transparentes e gestão de benefícios.

**Resultado esperado:** o portal acompanha a pessoa com contexto e cuidado, reconhece o que ela já fez, percebe quando precisa de apoio e sempre mostra um próximo passo possível — do primeiro clique à transformação do aprendizado em oportunidade real.
