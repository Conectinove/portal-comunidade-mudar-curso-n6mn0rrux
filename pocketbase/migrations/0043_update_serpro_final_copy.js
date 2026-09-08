migrate((app) => {
  try {
    const serpro = app.findFirstRecordByData('checkout_settings', 'slug', 'serpro')
    serpro.set('product_title', 'SERPRÓ — Tecnologia, Métodos & Carreira Pública')
    serpro.set(
      'product_description',
      'Formação preparatória completa para a carreira pública e tecnologia no SERPRÓ. Método 360 validado com resolução intensiva de questões comentadas, imersões semanais ao vivo, materiais atualizados em PDF e mentoria contínua com a Donna Simpática. Não é só um curso: é o seu plano de aprovação definitivo.',
    )
    serpro.set('badge_category', 'Carreira Pública & Tecnologia')
    serpro.set(
      'product_image_url',
      'https://img.usecurling.com/p/800/600?q=study%20laptop%20student&color=violet',
    )
    serpro.set('benefits', [
      'Aulas ao vivo + gravações para sempre com acesso vitalício',
      'Materiais e resumos em PDF completos e esquematizados',
      'Certificado oficial com validação pública e carga horária',
      'Comunidade gamificada com ranking, simulados e desafios semanais',
      'Suporte direto no WhatsApp com a Donna Simpática e mentores',
    ])
    serpro.set('bump_badge', 'Oferta Especial')
    serpro.set('bump_title', 'Leve Junto: Guia Estratégico de Estudos + Simulados Comentados')
    serpro.set(
      'bump_description',
      'Por apenas R$ 9,90, adicione o Caderno Exclusivo de Questões Gabaritadas + Cronograma de Estudos Passo a Passo de 30 dias para acelerar sua aprovação.',
    )
    serpro.set('bump_highlight_tag', 'Material Prático em PDF + Planner de Estudos')
    serpro.set('security_badge_text', 'Dados 100% Protegidos & Compra Segura')
    serpro.set('warranty_title', 'Garantia Incondicional de 7 Dias')
    serpro.set(
      'warranty_text',
      'Se você entrar e sentir que o treinamento não é para você, basta solicitar o reembolso em até 7 dias que devolvemos 100% do seu investimento. Sem burocracia.',
    )
    serpro.set('social_proof_text', '47 alunos inscritos nas últimas 24h')
    serpro.set('countdown_label', 'Condição especial expira em:')
    serpro.set('published', true)
    app.save(serpro)
  } catch (err) {
    console.log('Erro ao atualizar serpro na migração 0043:', err)
  }
})
