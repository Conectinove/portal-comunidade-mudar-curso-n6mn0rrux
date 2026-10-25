// src/pages/SitemapXmlView.tsx
import { useEffect, useState } from 'react'
import { generateDynamicSitemapXml } from '@/services/marketingSeoService'

export default function SitemapXmlView() {
  const [xmlContent, setXmlContent] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    generateDynamicSitemapXml()
      .then((data) => {
        if (!isMounted) return
        setXmlContent(data.xml)
        setLoading(false)

        // Se estiver no navegador, garante o Content-Type nos metadados da página
        if (typeof document !== 'undefined') {
          document.title = 'sitemap.xml — Portal MudarCurso'
          let metaContentType = document.querySelector('meta[http-equiv="Content-Type"]')
          if (!metaContentType) {
            metaContentType = document.createElement('meta')
            metaContentType.setAttribute('http-equiv', 'Content-Type')
            document.head.appendChild(metaContentType)
          }
          metaContentType.setAttribute('content', 'application/xml; charset=utf-8')
        }
      })
      .catch(() => {
        if (!isMounted) return
        // Fallback mínimo funcional para nunca dar 404
        const fallbackXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://www.mudarcurso.com.br/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://www.mudarcurso.com.br/comunidade</loc>
    <changefreq>daily</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>https://www.mudarcurso.com.br/catalogo</loc>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>https://www.mudarcurso.com.br/carreiras-criativas</loc>
    <changefreq>weekly</changefreq>
    <priority>0.88</priority>
  </url>
  <url>
    <loc>https://www.mudarcurso.com.br/explorar-carreiras</loc>
    <changefreq>weekly</changefreq>
    <priority>0.85</priority>
  </url>
</urlset>`
        setXmlContent(fallbackXml)
        setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [])

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center font-mono text-xs text-muted-foreground bg-background">
        Carregando sitemap dinâmico do MudarCurso...
      </div>
    )
  }

  // Renderiza XML de forma limpa, direta e acessível tanto pelo navegador quanto por leitores HTTP
  return (
    <pre
      id="sitemap-xml-output"
      style={{
        margin: 0,
        padding: '16px',
        backgroundColor: '#0b0f19',
        color: '#e2e8f0',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: '12px',
        lineHeight: 1.5,
        minHeight: '100vh',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
      }}
    >
      {xmlContent}
    </pre>
  )
}
