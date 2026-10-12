// pocketbase/migrations/0123_create_lab_practice_materials.js
migrate(
  (app) => {
    // 1. Criar coleção lab_practice_materials
    if (!app.hasTable('lab_practice_materials')) {
      const collection = new Collection({
        name: 'lab_practice_materials',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'lab_slug', type: 'text', required: true },
          { name: 'title', type: 'text', required: true },
          { name: 'category', type: 'text' }, // Ex: "Material do Curso", "Textos Inspirados", etc.
          { name: 'program_name', type: 'text' }, // Ex: "Linha Guia", "Superior/Inferior", "Números e Símbolos", "Aceleração & Resistência"
          { name: 'level', type: 'text', required: true }, // "iniciante", "intermediario", "avancado"
          { name: 'content', type: 'text', required: true },
          { name: 'min_wpm', type: 'number' },
          { name: 'min_accuracy', type: 'number' },
          { name: 'active', type: 'bool' },
          { name: 'order', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_lab_materials_slug ON lab_practice_materials (lab_slug)',
          'CREATE INDEX idx_lab_materials_level ON lab_practice_materials (level)',
          'CREATE INDEX idx_lab_materials_active ON lab_practice_materials (active)',
        ],
      })
      app.save(collection)
    }

    // 2. Seed de 3 textos de exemplo (Iniciante, Intermediário, Avançado) para o lab "digitacao"
    const matCol = app.findCollectionByNameOrId('lab_practice_materials')

    const seeds = [
      {
        lab_slug: 'digitacao',
        title: 'Manifesto — Por que existimos',
        category: 'Material do Curso',
        program_name: 'Linha Guia',
        level: 'iniciante',
        content:
          'Transformar paixao em negocio vivo. Menos promessa, mais pratica. Valor que aparece no mundo e volta como renda.',
        min_wpm: 25,
        min_accuracy: 90,
        active: true,
        order: 1,
      },
      {
        lab_slug: 'digitacao',
        title: 'Estrutura & Precisao Profissional',
        category: 'Material do Curso',
        program_name: 'Linha Superior e Inferior',
        level: 'intermediario',
        content:
          'A agilidade no teclado nasce da postura correta e do ritmo constante. Nao olhe para as teclas; confie na memoria muscular e na cadencia das pontas dos dedos.',
        min_wpm: 45,
        min_accuracy: 94,
        active: true,
        order: 2,
      },
      {
        lab_slug: 'digitacao',
        title: 'Redacao Tecnica, Numeros & Simbolos',
        category: 'Material do Curso',
        program_name: 'Numeros e Simbolos ABNT2',
        level: 'avancado',
        content:
          'No protocolo fiscal nº 48.914/2026, com aliquota de 12,5%, o faturamento trimestral totalizou R$ 184.950,00 — mantendo a conformidade com as normas NR-17 e ABNT2.',
        min_wpm: 65,
        min_accuracy: 96,
        active: true,
        order: 3,
      },
    ]

    seeds.forEach((item) => {
      try {
        const existing = app.findRecordsByFilter(
          'lab_practice_materials',
          `lab_slug = '${item.lab_slug}' && title = '${item.title.replace(/'/g, "\\'")}'`,
          '',
          1,
          0,
        )
        if (!existing || existing.length === 0) {
          const rec = new Record(matCol)
          rec.set('lab_slug', item.lab_slug)
          rec.set('title', item.title)
          rec.set('category', item.category)
          rec.set('program_name', item.program_name)
          rec.set('level', item.level)
          rec.set('content', item.content)
          rec.set('min_wpm', item.min_wpm)
          rec.set('min_accuracy', item.min_accuracy)
          rec.set('active', item.active)
          rec.set('order', item.order)
          app.save(rec)
        }
      } catch (_) {
        const rec = new Record(matCol)
        rec.set('lab_slug', item.lab_slug)
        rec.set('title', item.title)
        rec.set('category', item.category)
        rec.set('program_name', item.program_name)
        rec.set('level', item.level)
        rec.set('content', item.content)
        rec.set('min_wpm', item.min_wpm)
        rec.set('min_accuracy', item.min_accuracy)
        rec.set('active', item.active)
        rec.set('order', item.order)
        app.save(rec)
      }
    })
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('lab_practice_materials')
      app.delete(col)
    } catch (_) {}
  },
)
