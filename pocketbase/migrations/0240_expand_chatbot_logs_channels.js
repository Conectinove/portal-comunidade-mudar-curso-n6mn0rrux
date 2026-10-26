/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('chatbot_logs')
      if (col) {
        // Expandir o campo canal para permitir 'carreiras_ia' além de 'web' e 'whatsapp'
        const canalField = col.fields.getByName('canal')
        if (canalField) {
          canalField.values = ['web', 'whatsapp', 'carreiras_ia']
        }
        // Expandir categoria para incluir 'carreiras_emprego'
        const catField = col.fields.getByName('categoria')
        if (catField) {
          catField.values = [
            'cursos',
            'precos',
            'planner',
            'certificado',
            'suporte',
            'duvida_geral',
            'carreiras_emprego',
          ]
        }
        app.save(col)
      }
    } catch (err) {
      console.warn('[0240] Erro ao atualizar chatbot_logs canal:', err)
    }
  },
  () => {},
)
