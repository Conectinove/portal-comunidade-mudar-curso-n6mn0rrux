import { useEffect } from 'react'

export interface BreadcrumbItem {
  name: string
  path: string
}

export interface PageMetaOptions {
  title: string
  description?: string
  canonicalUrl?: string
  ogImage?: string
  ogType?: 'website' | 'article'
  keywords?: string
  breadcrumbs?: BreadcrumbItem[]
  jsonLdExtra?: Record<string, unknown>
}

const DEFAULT_ORIGIN = 'https://www.mudarcurso.com.br'
const DEFAULT_IMAGE = '/og-image.png'
const DEFAULT_BRAND = 'Comunidade MudarCurso'

function upsertMeta(nameOrProp: 'name' | 'property', key: string, content: string) {
  if (!content) return
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${nameOrProp}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(nameOrProp, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function upsertLink(rel: string, href: string) {
  if (!href) return
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

function upsertJsonLd(id: string, data: Record<string, unknown> | null) {
  const existing = document.head.querySelector<HTMLScriptElement>(`script#${id}`)
  if (!data) {
    if (existing) existing.remove()
    return
  }
  let script = existing
  if (!script) {
    script = document.createElement('script')
    script.id = id
    script.type = 'application/ld+json'
    document.head.appendChild(script)
  }
  script.textContent = JSON.stringify(data)
}

/**
 * Hook para gerenciamento reativo e avançado de SEO no SPA:
 * - document.title
 * - meta description, keywords
 * - Open Graph (og:title, og:description, og:image, og:url, og:type, og:site_name)
 * - Twitter Card (twitter:card, twitter:title, twitter:description, twitter:image)
 * - link canonical
 * - JSON-LD dinâmico (Organization + WebSite com SearchAction + BreadcrumbList)
 */
export function usePageMeta(options: PageMetaOptions) {
  const {
    title,
    description,
    canonicalUrl,
    ogImage,
    ogType = 'website',
    keywords,
    breadcrumbs,
    jsonLdExtra,
  } = options

  useEffect(() => {
    // 1. Título do Documento
    const fullTitle = title.includes('MudarCurso') ? title : `${title} · ${DEFAULT_BRAND}`
    document.title = fullTitle

    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : DEFAULT_ORIGIN
    const currentPath =
      typeof window !== 'undefined' && window.location.pathname ? window.location.pathname : '/'
    const fullCanonical = canonicalUrl
      ? canonicalUrl.startsWith('http')
        ? canonicalUrl
        : `${origin}${canonicalUrl}`
      : `${origin}${currentPath}`

    const resolvedImage = ogImage
      ? ogImage.startsWith('http')
        ? ogImage
        : `${origin}${ogImage.startsWith('/') ? '' : '/'}${ogImage}`
      : `${origin}${DEFAULT_IMAGE}`

    const resolvedDescription =
      description ||
      'Portal MudarCurso — Formação profissional prática, certificações oficiais reconhecidas, séries temáticas curadas e comunidade colaborativa ativa.'

    // 2. Metas básicas
    upsertMeta('name', 'description', resolvedDescription)
    if (keywords) {
      upsertMeta('name', 'keywords', keywords)
    }

    // 3. Canonical
    upsertLink('canonical', fullCanonical)

    // 4. Open Graph
    upsertMeta('property', 'og:site_name', DEFAULT_BRAND)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', resolvedDescription)
    upsertMeta('property', 'og:url', fullCanonical)
    upsertMeta('property', 'og:type', ogType)
    upsertMeta('property', 'og:image', resolvedImage)
    upsertMeta('property', 'og:locale', 'pt_BR')

    // 5. Twitter Card
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', resolvedDescription)
    upsertMeta('name', 'twitter:image', resolvedImage)

    // 6. Dados estruturados JSON-LD do Site e da Organização
    const baseJsonLd: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: 'Comunidade MudarCurso',
          url: origin,
          logo: `${origin}/logo-mudarcurso.svg`,
          sameAs: [
            'https://www.instagram.com/mudarcurso',
            'https://www.facebook.com/mudarcurso',
            'https://www.youtube.com/@mudarcurso',
          ],
          contactPoint: {
            '@type': 'ContactPoint',
            telephone: '+55-69-9268-0811',
            contactType: 'customer service',
            areaServed: 'BR',
            availableLanguage: 'Portuguese',
          },
        },
        {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          url: origin,
          name: 'Portal Comunidade MudarCurso',
          description: resolvedDescription,
          publisher: { '@id': `${origin}/#organization` },
          potentialAction: {
            '@type': 'SearchAction',
            target: `${origin}/comunidade/feed?busca={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
          inLanguage: 'pt-BR',
        },
        ...(breadcrumbs && breadcrumbs.length > 0
          ? [
              {
                '@type': 'BreadcrumbList',
                itemListElement: breadcrumbs.map((item, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: item.name,
                  item: item.path.startsWith('http') ? item.path : `${origin}${item.path}`,
                })),
              },
            ]
          : []),
        ...(jsonLdExtra ? [jsonLdExtra] : []),
      ],
    }

    upsertJsonLd('mudarcurso-seo-jsonld', baseJsonLd)
  }, [title, description, canonicalUrl, ogImage, ogType, keywords, breadcrumbs, jsonLdExtra])
}
