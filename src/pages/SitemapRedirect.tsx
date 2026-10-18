// src/pages/SitemapRedirect.tsx
import { useEffect } from 'react'

export default function SitemapRedirect() {
  useEffect(() => {
    // Redireciona para o sitemap XML estático da raiz ou backend
    window.location.href = '/sitemap.xml'
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs font-mono text-muted-foreground">
      Carregando sitemap.xml...
    </div>
  )
}
