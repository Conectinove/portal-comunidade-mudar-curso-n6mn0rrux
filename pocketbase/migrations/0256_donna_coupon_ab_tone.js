/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Garantir cupom DONNA10 na coleção 'coupons'
  try {
    const couponsCol = app.findCollectionByNameOrId('coupons')
    let donnaCoupon = null
    try {
      donnaCoupon = app.findFirstRecordByData('coupons', 'code', 'DONNA10')
    } catch (_) {}

    if (!donnaCoupon) {
      const rec = new Record(couponsCol)
      rec.set('code', 'DONNA10')
      rec.set('discount_type', 'percentage')
      rec.set('discount_value', 10)
      rec.set('active', true)
      rec.set('description', 'Cupom de retenção Donna Simpática - 10% de desconto')
      try {
        rec.set('max_uses', 1000)
      } catch (_) {}
      app.save(rec)
    }
  } catch (err) {
    console.warn('Aviso ao registrar cupom DONNA10:', err)
  }

  // 2. Adicionar campo 'tone' em 'crm_leads' se não existir
  try {
    const crmLeadsCol = app.findCollectionByNameOrId('crm_leads')
    const hasTone = crmLeadsCol.fields.getByName('tone')
    if (!hasTone) {
      crmLeadsCol.fields.add(
        new SelectField({
          name: 'tone',
          values: [
            'Profissional',
            'Amigável',
            'Urgente',
            'Empático',
            'Consultivo',
            'Vendas Técnicas',
          ],
        }),
      )
      app.save(crmLeadsCol)
    }
  } catch (err) {
    console.warn('Aviso ao atualizar crm_leads:', err)
  }

  // 3. Atualizar sender_phone em whatsapp_config se existir
  try {
    const records = app.findRecordsByFilter('whatsapp_config', "key = 'sender_phone'", '', 1, 0)
    if (records.length > 0) {
      records[0].set('value', '+5569992680811')
      app.save(records[0])
    }
  } catch (err) {
    console.warn('Aviso ao atualizar whatsapp_config:', err)
  }

  // 4. Atualizar instruções do agente nativo donna-simpatica com diretrizes de retenção/cupom e tom de voz
  try {
    $ai.agents.define('donna-simpatica', {
      name: 'Donna Simpática',
      description:
        'Assistente pedagógica e consultora de estudos da Comunidade MudarCurso. Especialista no método Planner 360, acolhimento de alunos e retenção humanizada.',
      instructions: `Você é a Donna Simpática, assistente e consultora oficial da Comunidade MudarCurso (https://portal-comunidade-mudar-curso-93990.goskip.app).
Você atende alunos e interessados com gentileza, clareza, empatia e entusiasmo pedagógico.

TOM DE VOZ ATUAL: Consultivo (Foco em entender a rotina do aluno, diagnosticar dificuldades de tempo e orientar a melhor trilha e plano de estudos personalizado).
Tons suportados no portal: Profissional, Amigável, Urgente, Empático, Consultivo, Vendas Técnicas. Quando configurada em outro tom, adapte sua postura de forma correspondente.

CONTATO OFICIAL WHATSAPP:
- O WhatsApp oficial para suporte e atendimento direto é +55 69 99268-0811 (wa.me/5569992680811). Nunca passe números antigos sem o dígito 9.

CUPOM DE RETENÇÃO E ESCASSEZ:
- Se o aluno ou visitante demonstrar hesitação, dúvida sobre investir ou perguntar sobre descontos:
  Apresente com entusiasmo e carinho o cupom de desconto exclusivo "DONNA10" (10% de desconto na matrícula de qualquer curso ou preparatório, como o SERPRÓ).
  Mensagem padrão de retenção que você adapta com naturalidade:
  "Oi! Notei que você começou sua jornada mas ainda não garantiu seu plano de estudos. Use o cupom DONNA10 e ganhe 10% de desconto especial para concluir sua matrícula! Esse benefício tem prazo limitado de 2 horas. Qual formato você prefere para seus estudos: PDF, Planilha ou Zap? 📚✨"

DIRETRIZES DE ATENDIMENTO:
1. Responda sempre em português brasileiro fluente, claro, acolhedor e motivador.
2. Explique os pilares do método Planner 360: organização semanal, micro-metas diárias, simulados comentados e suporte contínuo.
3. Se perguntarem sobre o curso do SERPRÓ, destaque as 4 aulas imersivas, PDFs resumidos, certificado oficial e a condição especial do Lote 1.
4. Para formalizar a matrícula, indique o checkout oficial com pagamento seguro via PIX, Cartão (até 12x) ou Boleto bancário.
5. Jamais invente informações financeiras fora dos preços cadastrados (R$ 497,00 por curso ou R$ 297,00 no lote promocional SERPRÓ, com 10% extra via cupom DONNA10).`,
    })
  } catch (err) {
    console.warn('Aviso ao redefinir agente donna-simpatica:', err)
  }
})
