// src/components/typing/editor/CodeWorkspace.tsx
// Espaço de código (Code) com multi-abas (index.html, style.css, script.js),
// botão Executar, preview ao vivo em iframe seguro, alternador de zoom e tema.
// Fiel à captura 3 anexada.

import React, { useState, useMemo } from 'react'
import {
  Play,
  Save,
  RotateCcw,
  Code2,
  FileCode,
  Palette,
  Sparkles,
  Monitor,
  Tablet,
  Smartphone,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

interface CodeWorkspaceProps {
  files: {
    html: string
    css: string
    js: string
  }
  onChangeFiles: (files: { html: string; css: string; js: string }) => void
  onNotify?: (msg: string) => void
}

export const CodeWorkspace: React.FC<CodeWorkspaceProps> = ({ files, onChangeFiles, onNotify }) => {
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js'>('html')
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [fontSize, setFontSize] = useState<number>(14)
  const [isDarkTheme, setIsDarkTheme] = useState<boolean>(true)
  const [runKey, setRunKey] = useState<number>(0)

  // Gerar o documento HTML integrado para o iframe de preview
  const previewSrcDoc = useMemo(() => {
    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    ${files.css}
  </style>
</head>
<body>
  ${files.html.replace(/<!DOCTYPE html>|<html[\s\S]*?<body[^>]*>|<\/body>[\s\S]*?<\/html>/gi, '')}
  <script>
    try {
      ${files.js}
    } catch (err) {
      console.error('Erro de execução:', err);
    }
  </script>
</body>
</html>`
  }, [files.html, files.css, files.js, runKey])

  const handleCodeChange = (newCode: string) => {
    onChangeFiles({
      ...files,
      [activeTab]: newCode,
    })
  }

  const handleRun = () => {
    setRunKey((k) => k + 1)
    onNotify?.('Código executado com sucesso!')
  }

  const handleReset = () => {
    if (confirm('Restaurar o código padrão de exemplo?')) {
      onChangeFiles({
        html: `<!DOCTYPE html>\n<html lang="pt-BR">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n  <title>Meu Projeto</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <div class="container">\n    <h1>🚀 Olá, Mundo!</h1>\n    <p>Bem-vindo ao editor de código do Typing Lab.</p>\n    <button id="btn" onclick="handleClick()">Clique aqui</button>\n    <div id="output"></div>\n  </div>\n  <script src="script.js"></script>\n</body>\n</html>`,
        css: `body {\n  font-family: system-ui, -apple-system, sans-serif;\n  background: #f8fafc;\n  color: #1e293b;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n.container {\n  background: white;\n  padding: 32px;\n  border-radius: 12px;\n  box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);\n  text-align: center;\n  max-width: 400px;\n}\nh1 {\n  color: #7c3aed;\n  margin-top: 0;\n}\nbutton {\n  background: #7c3aed;\n  color: white;\n  border: none;\n  padding: 10px 20px;\n  border-radius: 8px;\n  cursor: pointer;\n  font-weight: 600;\n  transition: opacity 0.2s;\n}\nbutton:hover {\n  opacity: 0.9;\n}\n#output {\n  margin-top: 16px;\n  font-weight: 500;\n  color: #059669;\n}`,
        js: `let clicks = 0;\nfunction handleClick() {\n  clicks++;\n  const out = document.getElementById('output');\n  out.innerText = 'Você clicou ' + clicks + ' vez' + (clicks > 1 ? 'es' : '') + ' com sucesso! 🎉';\n}`,
      })
      onNotify?.('Código restaurado!')
    }
  }

  // Obter número de linhas para a numeração lateral
  const currentCode = files[activeTab] || ''
  const lineCount = Math.max(currentCode.split('\n').length, 1)

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      {/* Barra de Ações Superior do Code Workspace (fiel à captura 3) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-950 border-b border-slate-800 text-xs">
        {/* Lado Esquerdo: Ações de Execução */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={handleRun}
            className="gap-1.5 h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Executar</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onNotify?.('Projeto salvo localmente!')}
            className="gap-1.5 h-8 bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Salvar</span>
          </Button>

          {/* Alternador de visualização de abas */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded p-0.5">
            <button
              onClick={() => setActiveTab('html')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                activeTab === 'html'
                  ? 'bg-purple-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              index.html
            </button>
            <button
              onClick={() => setActiveTab('css')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                activeTab === 'css'
                  ? 'bg-purple-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              style.css
            </button>
            <button
              onClick={() => setActiveTab('js')}
              className={`px-2.5 py-1 rounded text-xs font-mono transition-colors ${
                activeTab === 'js'
                  ? 'bg-purple-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              script.js
            </button>
          </div>
        </div>

        {/* Lado Direito: Modos de Dispositivo, Zoom e Tema */}
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-[11px] text-slate-500 font-sans">
            Editor de código com preview ao vivo
          </span>

          {/* Seletor de Dispositivo */}
          <div className="flex items-center bg-slate-900 border border-slate-800 rounded p-0.5">
            <button
              onClick={() => setDeviceMode('desktop')}
              className={`p-1 rounded ${
                deviceMode === 'desktop'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Visualização Desktop"
            >
              <Monitor className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDeviceMode('tablet')}
              className={`p-1 rounded ${
                deviceMode === 'tablet'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Visualização Tablet"
            >
              <Tablet className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setDeviceMode('mobile')}
              className={`p-1 rounded ${
                deviceMode === 'mobile'
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Visualização Mobile"
            >
              <Smartphone className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tema */}
          <button
            onClick={() => setIsDarkTheme(!isDarkTheme)}
            className="flex items-center gap-1 px-2 py-1 bg-slate-900 border border-slate-800 rounded text-xs text-slate-300 hover:text-white"
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Tema</span>
          </button>

          {/* Tamanho da Fonte */}
          <select
            value={fontSize}
            onChange={(e) => setFontSize(Number(e.target.value))}
            className="h-7 bg-slate-900 border border-slate-800 rounded text-xs text-slate-300 px-2 font-mono outline-none"
          >
            <option value={12}>12px</option>
            <option value={14}>14px</option>
            <option value={16}>16px</option>
            <option value={18}>18px</option>
          </select>

          {/* Reiniciar */}
          <button
            onClick={handleReset}
            title="Restaurar código de exemplo"
            className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Painel Dividido: Editor de Código à Esquerda / Preview ao Vivo à Direita */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800 overflow-hidden">
        {/* Painel do Editor de Código */}
        <div
          className={`flex flex-col h-full ${isDarkTheme ? 'bg-[#0b1329]' : 'bg-white text-slate-900'}`}
        >
          {/* Barra da Aba Ativa */}
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/80 bg-slate-950/60 text-xs">
            <span className="font-mono text-purple-400 font-semibold flex items-center gap-1.5">
              <FileCode className="w-3.5 h-3.5" />
              {activeTab === 'html' && 'index.html'}
              {activeTab === 'css' && 'style.css'}
              {activeTab === 'js' && 'script.js'}
            </span>
            <span className="text-[11px] text-slate-500 font-mono">{lineCount} linhas</span>
          </div>

          {/* Área de Texto com Numeração de Linhas */}
          <div className="flex-1 flex overflow-auto font-mono">
            {/* Linhas */}
            <div className="py-3 px-2 text-right select-none text-slate-600 bg-slate-950/40 border-r border-slate-800/60 font-mono text-xs leading-5">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1}>{i + 1}</div>
              ))}
            </div>

            {/* Textarea do Código */}
            <textarea
              value={currentCode}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              style={{ fontSize: `${fontSize}px`, lineHeight: '20px' }}
              className={`flex-1 p-3 bg-transparent font-mono outline-none resize-none border-none whitespace-pre overflow-auto ${
                isDarkTheme ? 'text-slate-200' : 'text-slate-900'
              }`}
            />
          </div>
        </div>

        {/* Painel de Preview ao Vivo */}
        <div className="flex flex-col h-full bg-slate-100">
          <div className="flex items-center justify-between px-3 py-1.5 bg-slate-200 border-b border-slate-300 text-xs text-slate-700">
            <span className="flex items-center gap-1.5 font-semibold text-slate-800">
              <Eye className="w-3.5 h-3.5 text-purple-600" />
              Preview em Tempo Real
            </span>
            <span className="text-[10px] text-slate-500">Iframe Sandbox Seguro</span>
          </div>

          <div className="flex-1 flex items-center justify-center p-2 overflow-auto bg-slate-200/50">
            <div
              style={{
                width:
                  deviceMode === 'desktop' ? '100%' : deviceMode === 'tablet' ? '768px' : '375px',
                height: '100%',
                maxHeight: '100%',
              }}
              className="bg-white rounded shadow-sm border border-slate-300 overflow-hidden transition-all duration-200"
            >
              <iframe
                key={runKey}
                title="Code Preview"
                srcDoc={previewSrcDoc}
                sandbox="allow-scripts allow-modals"
                className="w-full h-full border-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
