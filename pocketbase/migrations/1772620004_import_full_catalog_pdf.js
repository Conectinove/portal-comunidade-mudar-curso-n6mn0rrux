/// <reference path="../pb_data/types.d.ts" />
// Migração 1772620004 — Importação do catálogo completo do PDF "Mudar Curso-7d473.pdf".
// Idempotente: casa por título normalizado (não duplica os ~35 cursos da 0.0.562 nem recria em reexecução).
// Dados em catalogo_completo_pdf_data.js (fonte: PDF anexado pelo usuário).
migrate(
  (db) => {
    const courses = db.findCollectionByNameOrId('courses')
    // Campos só são adicionados se ainda não existirem (idempotência).
    if (!courses.fields.getByName('category')) {
      courses.fields.add(new TextField({ name: 'category', max: 120 }))
    }
    if (!courses.fields.getByName('installments_text')) {
      courses.fields.add(new TextField({ name: 'installments_text', max: 80 }))
    }
    db.save(courses)

    const DEFAULT_ADDONS = {
      enable_certificate: true,
      enable_quiz: true,
      enable_mindmap: true,
      enable_magicvideo: true,
      enable_magiccast: true,
      enable_polls: true,
    }

    const TRACK_VISUAL = {
      educacao: { accent_color: '#0ea5e9', font_family: 'Montserrat' },
      tecnologia: { accent_color: '#6366f1', font_family: 'Inter' },
      design: { accent_color: '#ec4899', font_family: 'Poppins' },
      saude: { accent_color: '#0ea5e9', font_family: 'Montserrat' },
      'desenvolvimento-pessoal': { accent_color: '#8b5cf6', font_family: 'Quicksand' },
      gastronomia: { accent_color: '#f59e0b', font_family: 'Lato' },
      negocios: { accent_color: '#ec4899', font_family: 'Poppins' },
      beleza: { accent_color: '#ec4899', font_family: 'Poppins' },
      idiomas: { accent_color: '#f59e0b', font_family: 'Lato' },
      'maquinas-pesadas': { accent_color: '#f59e0b', font_family: 'Lato' },
      empreendedorismo: { accent_color: '#ec4899', font_family: 'Poppins' },
      'construcao-civil': { accent_color: '#f59e0b', font_family: 'Lato' },
      'provas-concursos': { accent_color: '#0ea5e9', font_family: 'Montserrat' },
      marketing: { accent_color: '#ec4899', font_family: 'Poppins' },
      geral: { accent_color: '#8b5cf6', font_family: 'Quicksand' },
      informatica: { accent_color: '#6366f1', font_family: 'Inter' },
      'cursos-lab': { accent_color: '#6366f1', font_family: 'Inter' },
      'lideranca-gestao': { accent_color: '#8b5cf6', font_family: 'Quicksand' },
      'maquiagem-profissional': { accent_color: '#ec4899', font_family: 'Poppins' },
      'gerado-ia': { accent_color: '#8b5cf6', font_family: 'Quicksand' },
    }

    const COURSE_CATEGORY_BY_TRACK = {
      educacao: 'Educação',
      tecnologia: 'Tecnologia',
      design: 'Design',
      saude: 'Saúde',
      'desenvolvimento-pessoal': 'desenvolvimento-pessoal',
      gastronomia: 'Gastronomia',
      negocios: 'Negócios',
      beleza: 'Beleza',
      idiomas: 'Idiomas',
      'maquinas-pesadas': 'Máquinas Pesadas',
      empreendedorismo: 'Empreendedorismo',
      'construcao-civil': 'Construção Civil',
      'provas-concursos': 'Provas & Concursos',
      marketing: 'Marketing',
      geral: 'Geral',
      informatica: 'Informática',
      'cursos-lab': 'Cursos Lab',
      'lideranca-gestao': 'Liderança e Gestão',
      'maquiagem-profissional': 'Maquiagem Profissional',
      'gerado-ia': 'Gerado por IA',
    }

    const normalizeForMatch = (val) =>
      (val || '')
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()

    let loadedCourses = []
    let requireError = null
    try {
      if (typeof require === 'function') {
        const mod = require('./catalogo_completo_pdf_data.js')
        if (mod && mod.CATALOG_PDF_COURSES) {
          loadedCourses = mod.CATALOG_PDF_COURSES
        }
      }
    } catch (err) {
      requireError = err ? err.toString() : 'unknown error'
    }

    if (loadedCourses.length === 0) {
      throw new Error('REQUIRE_RESULT: len=' + loadedCourses.length + ' err=' + requireError)
    }
  },
  (db) => {
    // Rollback
  },
)
