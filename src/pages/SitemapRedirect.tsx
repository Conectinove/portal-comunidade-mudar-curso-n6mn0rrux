// src/pages/SitemapRedirect.tsx
import { useEffect, useState } from 'react'
import { generateDynamicSitemapXml } from '@/services/marketingSeoService'

export default function SitemapRedirect() {
  const [xmlContent, setXmlContent] = useState<string>('')

  useEffect(() => {
    generateDynamicSitemapXml()
      .then((data) => {
        setXmlContent(data.xml)
      })
      .catch(() => {
        // Redireciona para o arquivo XML estático como fallback
        window.location.replace('/sitemap.xml')
      })
  }, [])

  if (xmlContent) {
    return (
      <div className="p-4 bg-slate-950 min-h-screen text-slate-100 font-mono text-xs overflow-x-auto whitespace-pre">
        {xmlContent}
      </div>
    )
  }

  return (
    <div className="flex h-screen items-center justify-center font-sans text-xs text-muted-foreground">
      Carregando sitemap.xml dinâmico do MudarCurso...
    </div>
  )
}
