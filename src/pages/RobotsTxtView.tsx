// src/pages/RobotsTxtView.tsx
import { useEffect } from 'react'
import { getRobotsTxtContent } from '@/services/marketingSeoService'

export default function RobotsTxtView() {
  const content = getRobotsTxtContent()

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'robots.txt — Portal MudarCurso'
      let metaContentType = document.querySelector('meta[http-equiv="Content-Type"]')
      if (!metaContentType) {
        metaContentType = document.createElement('meta')
        metaContentType.setAttribute('http-equiv', 'Content-Type')
        document.head.appendChild(metaContentType)
      }
      metaContentType.setAttribute('content', 'text/plain; charset=utf-8')
    }
  }, [])

  return (
    <pre
      id="robots-txt-output"
      style={{
        margin: 0,
        padding: '16px',
        backgroundColor: '#0b0f19',
        color: '#e2e8f0',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: '12px',
        lineHeight: 1.5,
        minHeight: '100vh',
        whiteSpace: 'pre',
      }}
    >
      {content}
    </pre>
  )
}
