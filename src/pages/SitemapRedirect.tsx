// src/pages/SitemapRedirect.tsx
import { useEffect } from 'react'

export default function SitemapRedirect() {
  useEffect(() => {
    const baseUrl = import.meta.env.VITE_POCKETBASE_URL || ''
    window.location.href = `${baseUrl}/backend/v1/sitemap.xml`
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs font-mono text-muted-foreground">
      Carregando sitemap.xml...
    </div>
  )
}
