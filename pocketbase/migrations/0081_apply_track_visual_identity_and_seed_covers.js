migrate(
  (app) => {
    try {
      const courses = app.findRecordsByFilter('courses', 'active = true', 'created', 500, 0)
      console.log('Migração 0081: total de cursos ativos encontrados:', courses.length)

      const trackIdentities = {
        marketing: {
          accent: '#ec4899',
          font: 'Poppins',
          coverKeyword: 'marketing digital strategy growth',
          bannerKeyword: 'abstract marketing sales vibrant banner',
        },
        tecnologia: {
          accent: '#6366f1',
          font: 'Inter',
          coverKeyword: 'technology coding software computer modern',
          bannerKeyword: 'abstract technology code network gradient',
        },
        redacao: {
          accent: '#f59e0b',
          font: 'Lato',
          coverKeyword: 'copywriting creative writing journalism books',
          bannerKeyword: 'abstract communication editorial warm banner',
        },
        concursos: {
          accent: '#0ea5e9',
          font: 'Montserrat',
          coverKeyword: 'study education law exam public career',
          bannerKeyword: 'abstract education exam success blue banner',
        },
        metodologia: {
          accent: '#8b5cf6',
          font: 'Quicksand',
          coverKeyword: 'planner productivity habit routine workspace',
          bannerKeyword: 'abstract productivity planner purple gradient',
        },
      }

      function resolveTrack(title, slug, desc) {
        const fullText = ((title || '') + ' ' + (slug || '') + ' ' + (desc || '')).toLowerCase()

        // 1. Redação / Comunicação
        if (
          fullText.includes('redação') ||
          fullText.includes('redacao') ||
          fullText.includes('copywriter') ||
          fullText.includes('copywriting') ||
          fullText.includes('comunicação') ||
          fullText.includes('comunicacao') ||
          fullText.includes('jornalismo') ||
          fullText.includes('roteiro') ||
          fullText.includes('revisor') ||
          fullText.includes('escrita')
        ) {
          return trackIdentities.redacao
        }

        // 2. Concursos / ENEM
        if (
          fullText.includes('concurso') ||
          fullText.includes('enem') ||
          fullText.includes('oab') ||
          fullText.includes('serpró') ||
          fullText.includes('serpro') ||
          fullText.includes('edital') ||
          fullText.includes('tribunal') ||
          fullText.includes('carreira pública') ||
          fullText.includes('carreira publica') ||
          fullText.includes('vestibular') ||
          fullText.includes('prova pública')
        ) {
          return trackIdentities.concursos
        }

        // 3. Marketing & Vendas
        if (
          fullText.includes('marketing') ||
          fullText.includes('vendas') ||
          fullText.includes('tráfego') ||
          fullText.includes('trafego') ||
          fullText.includes('social media') ||
          fullText.includes('afiliado') ||
          fullText.includes('closer') ||
          fullText.includes('sdr') ||
          fullText.includes('growth') ||
          fullText.includes('anúncio') ||
          fullText.includes('anuncio') ||
          fullText.includes('ads') ||
          fullText.includes('seo') ||
          fullText.includes('e-commerce') ||
          fullText.includes('ecommerce') ||
          fullText.includes('marketplace') ||
          fullText.includes('checkout') ||
          fullText.includes('upsell') ||
          fullText.includes('live commerce') ||
          fullText.includes('funil de vendas')
        ) {
          return trackIdentities.marketing
        }

        // 4. Informática / Tecnologia
        if (
          fullText.includes('informática') ||
          fullText.includes('informatica') ||
          fullText.includes('tecnologia') ||
          fullText.includes('computador') ||
          fullText.includes('computação') ||
          fullText.includes('programação') ||
          fullText.includes('programacao') ||
          fullText.includes('desenvolvedor') ||
          fullText.includes('software') ||
          fullText.includes('dados') ||
          fullText.includes('dados (bi)') ||
          fullText.includes('bi') ||
          fullText.includes('power bi') ||
          fullText.includes('excel') ||
          fullText.includes('planilha') ||
          fullText.includes('inteligência artificial') ||
          fullText.includes('inteligencia artificial') ||
          fullText.includes('ia aplicada') ||
          fullText.includes('no-code') ||
          fullText.includes('nocode') ||
          fullText.includes('zapier') ||
          fullText.includes('make') ||
          fullText.includes('automação') ||
          fullText.includes('automacao') ||
          fullText.includes('suporte ti') ||
          fullText.includes('sistemas') ||
          fullText.includes('front-end') ||
          fullText.includes('frontend') ||
          fullText.includes('react') ||
          fullText.includes('ux/ui') ||
          fullText.includes('design de interface') ||
          fullText.includes('crm') ||
          fullText.includes('qa tester')
        ) {
          return trackIdentities.tecnologia
        }

        // 5. Metodologia / Rotina (Planner 360, etc.)
        if (
          fullText.includes('planner') ||
          fullText.includes('planner 360') ||
          fullText.includes('rotina') ||
          fullText.includes('hábitos') ||
          fullText.includes('habitos') ||
          fullText.includes('foco') ||
          fullText.includes('produtividade') ||
          fullText.includes('metodologia') ||
          fullText.includes('estudos') ||
          fullText.includes('organização') ||
          fullText.includes('organizacao')
        ) {
          return trackIdentities.metodologia
        }

        // 6. Demais
        return trackIdentities.metodologia
      }

      let updatedCount = 0
      let coversGenerated = 0
      let coversPreserved = 0
      let bannersGenerated = 0
      let bannersPreserved = 0

      for (let i = 0; i < courses.length; i++) {
        const c = courses[i]
        const title = c.getString('title')
        const slug = c.getString('slug')
        const desc = c.getString('description')

        const identity = resolveTrack(title, slug, desc)

        // 1. Aplicar accent_color e font_family da trilha
        c.set('accent_color', identity.accent)
        c.set('font_family', identity.font)

        // 2. Capa: preservar se já tiver; se não tiver, gerar com URL do Skip Image CDN
        const existingCover = c.getString('course_cover')
        if (existingCover && existingCover.trim()) {
          coversPreserved++
        } else {
          const sig = ((i * 137 + 42) % 9000) + 1000
          const coverUrl =
            'https://img.usecurling.com/p/1280/720?q=' +
            encodeURIComponent(identity.coverKeyword) +
            '&sig=' +
            sig
          c.set('course_cover', coverUrl)
          coversGenerated++
        }

        // 3. Banner: preservar se já tiver; se não tiver, gerar com URL do Skip Image CDN
        const existingBanner = c.getString('module_banner_image')
        if (existingBanner && existingBanner.trim()) {
          bannersPreserved++
        } else {
          const sig = ((i * 251 + 79) % 9000) + 1000
          const bannerUrl =
            'https://img.usecurling.com/p/1200/400?q=' +
            encodeURIComponent(identity.bannerKeyword) +
            '&sig=' +
            sig
          c.set('module_banner_image', bannerUrl)
          bannersGenerated++
        }

        // Garantir module_title_style como banner para exibir o banner consistente
        if (!c.getString('module_title_style')) {
          c.set('module_title_style', 'banner')
        }

        app.save(c)
        updatedCount++
      }

      console.log('Migração 0081 concluída com sucesso:', {
        totalCursosAtualizados: updatedCount,
        capasGeradas: coversGenerated,
        capasPreservadas: coversPreserved,
        bannersGerados: bannersGenerated,
        bannersPreservados: bannersPreserved,
      })
    } catch (err) {
      console.log('Erro na migração 0081:', err)
      throw err
    }
  },
  (app) => {
    // Reversão segura se necessário
    console.log('Revertendo migração 0081')
  },
)
