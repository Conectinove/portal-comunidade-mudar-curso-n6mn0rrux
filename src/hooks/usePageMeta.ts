import { useEffect, useRef, useState } from 'react'
import { getPageSeoOverrides, type PageMetaItem } from '@/services/marketingSeoService'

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

interface AppliedMetaState {
  title: string
  description: string
  canonicalUrl: string
  ogImage: string
  ogType: string
  keywords: string
  breadcrumbsKey: string
  jsonLdExtraKey: string
}

const DEFAULT_ORIGIN = 'https://www.mudarcurso.com.br'
const DEFAULT_IMAGE = '/og-image.png'
const DEFAULT_BRAND = 'Comunidade MudarCurso'

function upsertMeta(nameOrProp: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined' || !content) return
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${nameOrProp}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(nameOrProp, key)
    document.head.appendChild(el)
  }
  if (el.getAttribute('content') !== content) {
    el.setAttribute('content', content)
  }
}

function upsertLink(rel: string, href: string) {
  if (typeof document === 'undefined' || !href) return
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  if (el.getAttribute('href') !== href) {
    el.setAttribute('href', href)
  }
}

function upsertJsonLd(id: string, data: Record<string, unknown> | null) {
  if (typeof document === 'undefined') return
  const existing = document.head.querySelector<HTMLScriptElement>(`script#${id}`)
  if (!data) {
    if (existing) existing.remove()
    return
  }
  const serialized = JSON.stringify(data)
  if (existing) {
    if (existing.textContent !== serialized) {
      existing.textContent = serialized
    }
    return
  }
  const script = document.createElement('script')
  script.id = id
  script.type = 'application/ld+json'
  script.textContent = serialized
  document.head.appendChild(script)
}

/**
 * Hook para gerenciamento reativo e avançado de SEO no SPA:
 * - document.title
 * - meta description, keywords
 * - Open Graph (og:title, og:description, og:image, og:url, og:type, og:site_name)
 * - Twitter Card (twitter:card, twitter:title, twitter:description, twitter:image)
 * - link canonical
 * - JSON-LD dinâmico (Organization + WebSite com SearchAction + BreadcrumbList)
 *
 * Imunizado contra loops infinitos de renderização:
 * - Serializa arrays/objetos literais (breadcrumbs, jsonLdExtra) em chaves primitivas para dependências estáveis
 * - Mantém ref dos últimos valores aplicados no DOM
 * - Só toca no document / document.head quando os valores realmente mudarem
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

  // 1. Estabiliza arrays e objetos com identidade volátil a cada render
  const breadcrumbsKey = breadcrumbs && breadcrumbs.length > 0 ? JSON.stringify(breadcrumbs) : ''
  const jsonLdExtraKey =
    jsonLdExtra && Object.keys(jsonLdExtra).length > 0 ? JSON.stringify(jsonLdExtra) : ''

  // 2. Ref para guardar a última configuração aplicada no DOM
  const lastAppliedRef = useRef<AppliedMetaState | null>(null)

  // 3. Ref sempre atualizada das opções
  const optionsRef = useRef(options)
  optionsRef.current = options

  // 4. Overrides do PocketBase salvos pelo painel Marketing & SEO
  const [overrideState, setOverrideState] = useState<Partial<PageMetaItem> | null>(null)

  useEffect(() => {
    let isMounted = true
    const currentPath =
      typeof window !== 'undefined' && window.location.pathname
        ? window.location.pathname.replace(/\/+$/, '') || '/'
        : '/'

    getPageSeoOverrides()
      .then((allOverrides) => {
        if (!isMounted) return
        const match = allOverrides[currentPath] || allOverrides[`${currentPath}/`]
        if (match && (match.title || match.description || match.ogImage)) {
          setOverrideState(match)
        }
      })
      .catch(() => {
        // silencioso
      })

    const handleSeoOverrideEvent = (e: Event) => {
      const customEvt = e as CustomEvent<Record<string, Partial<PageMetaItem>>>
      const updatedOverrides = customEvt.detail
      if (updatedOverrides) {
        const match = updatedOverrides[currentPath] || updatedOverrides[`${currentPath}/`]
        setOverrideState(match || null)
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('mudarcurso_seo_overrides_updated', handleSeoOverrideEvent)
    }

    return () => {
      isMounted = false
      if (typeof window !== 'undefined') {
        window.removeEventListener('mudarcurso_seo_overrides_updated', handleSeoOverrideEvent)
      }
    }
  }, [])

  useEffect(() => {
    const current = optionsRef.current
    // Aplica override persistido se existir
    const rawTitle = overrideState?.title || current.title || title || ''
    const fullTitle = !rawTitle
      ? DEFAULT_BRAND
      : rawTitle.includes('MudarCurso')
        ? rawTitle
        : `${rawTitle} · ${DEFAULT_BRAND}`

    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : DEFAULT_ORIGIN
    const currentPath =
      typeof window !== 'undefined' && window.location.pathname ? window.location.pathname : '/'
    const fullCanonical = current.canonicalUrl
      ? current.canonicalUrl.startsWith('http')
        ? current.canonicalUrl
        : `${origin}${current.canonicalUrl}`
      : `${origin}${currentPath}`

    const rawOgImage = overrideState?.ogImage || current.ogImage
    const resolvedImage = rawOgImage
      ? rawOgImage.startsWith('http')
        ? rawOgImage
        : `${origin}${rawOgImage.startsWith('/') ? '' : '/'}${rawOgImage}`
      : `${origin}${DEFAULT_IMAGE}`

    const resolvedDescription =
      overrideState?.description ||
      current.description ||
      'Portal MudarCurso — Formação profissional prática, certificações oficiais reconhecidas, séries temáticas curadas e comunidade colaborativa ativa.'

    const resolvedKeywords = overrideState?.keywords || current.keywords || ''
    const resolvedOgType = current.ogType || 'website'

    // 4. Se todos os metadados resolvidos forem idênticos ao último aplicado, não faz nada
    const prev = lastAppliedRef.current
    if (
      prev &&
      prev.title === fullTitle &&
      prev.description === resolvedDescription &&
      prev.canonicalUrl === fullCanonical &&
      prev.ogImage === resolvedImage &&
      prev.ogType === resolvedOgType &&
      prev.keywords === resolvedKeywords &&
      prev.breadcrumbsKey === breadcrumbsKey &&
      prev.jsonLdExtraKey === jsonLdExtraKey
    ) {
      return
    }

    // 5. Título do Documento (apenas se for diferente)
    if (typeof document !== 'undefined' && document.title !== fullTitle) {
      document.title = fullTitle
    }

    // 6. Metas básicas
    upsertMeta('name', 'description', resolvedDescription)
    if (resolvedKeywords) {
      upsertMeta('name', 'keywords', resolvedKeywords)
    }

    // 7. Canonical
    upsertLink('canonical', fullCanonical)

    // 8. Open Graph
    upsertMeta('property', 'og:site_name', DEFAULT_BRAND)
    upsertMeta('property', 'og:title', fullTitle)
    upsertMeta('property', 'og:description', resolvedDescription)
    upsertMeta('property', 'og:url', fullCanonical)
    upsertMeta('property', 'og:type', resolvedOgType)
    upsertMeta('property', 'og:image', resolvedImage)
    upsertMeta('property', 'og:locale', 'pt_BR')

    // 9. Twitter Card
    upsertMeta('name', 'twitter:card', 'summary_large_image')
    upsertMeta('name', 'twitter:title', fullTitle)
    upsertMeta('name', 'twitter:description', resolvedDescription)
    upsertMeta('name', 'twitter:image', resolvedImage)

    // 10. Dados estruturados JSON-LD do Site e da Organização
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
        ...(current.breadcrumbs && current.breadcrumbs.length > 0
          ? [
              {
                '@type': 'BreadcrumbList',
                itemListElement: current.breadcrumbs.map((item, index) => ({
                  '@type': 'ListItem',
                  position: index + 1,
                  name: item.name,
                  item: item.path.startsWith('http') ? item.path : `${origin}${item.path}`,
                })),
              },
            ]
          : []),
        ...(current.jsonLdExtra ? [current.jsonLdExtra] : []),
      ],
    }

    upsertJsonLd('mudarcurso-seo-jsonld', baseJsonLd)

    // 11. Guarda o estado aplicado no ref
    lastAppliedRef.current = {
      title: fullTitle,
      description: resolvedDescription,
      canonicalUrl: fullCanonical,
      ogImage: resolvedImage,
      ogType: resolvedOgType,
      keywords: resolvedKeywords,
      breadcrumbsKey,
      jsonLdExtraKey,
    }
  }, [
    title,
    description,
    canonicalUrl,
    ogImage,
    ogType,
    keywords,
    breadcrumbsKey,
    jsonLdExtraKey,
    overrideState,
  ])
}
