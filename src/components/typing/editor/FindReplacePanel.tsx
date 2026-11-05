// src/components/typing/editor/FindReplacePanel.tsx
// Painel "Localizar & Substituir" do Editor Avançado v2.0.
// Busca real no texto do canvas: destaca ocorrências, navega entre elas (↑/↓),
// substitui a atual e substitui todas.

import React, { useEffect, useRef, useState } from 'react'
import { ChevronUp, ChevronDown, ReplaceAll, Replace, X, Search } from 'lucide-react'
import { toast } from 'sonner'

interface FindReplacePanelProps {
  canvasRef: React.RefObject<HTMLDivElement | null>
  onClose: () => void
  onChanged?: () => void
}

export function FindReplacePanel({ canvasRef, onClose, onChanged }: FindReplacePanelProps) {
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [matchCase, setMatchCase] = useState(false)
  const [count, setCount] = useState(0)
  const [current, setCurrent] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const getMatches = (): Range[] => {
    const el = canvasRef.current
    if (!el || query.length === 0) return []
    const matches: Range[] = []
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    let node = walker.nextNode()
    const needle = matchCase ? query : query.toLowerCase()
    while (node) {
      const text = node.textContent || ''
      const hay = matchCase ? text : text.toLowerCase()
      let idx = hay.indexOf(needle)
      while (idx !== -1) {
        const range = document.createRange()
        range.setStart(node, idx)
        range.setEnd(node, idx + query.length)
        matches.push(range)
        idx = hay.indexOf(needle, idx + query.length)
      }
      node = walker.nextNode()
    }
    return matches
  }

  const runSearch = (focusIndex = 0) => {
    const matches = getMatches()
    setCount(matches.length)
    if (matches.length === 0) {
      setCurrent(0)
      if (query) toast.warning(`Nenhuma ocorrência de "${query}" encontrada.`)
      return
    }
    const i = ((focusIndex % matches.length) + matches.length) % matches.length
    setCurrent(i + 1)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(matches[i])
    matches[i].startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }

  const replaceCurrent = () => {
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      runSearch(0)
      return
    }
    const selected = sel.toString()
    const needle = matchCase ? query : query.toLowerCase()
    const hit = matchCase ? selected === query : selected.toLowerCase() === needle
    if (!hit) {
      runSearch(0)
      return
    }
    document.execCommand('insertText', false, replacement)
    onChanged?.()
    window.setTimeout(() => runSearch(current - 1), 30)
  }

  const replaceAllMatches = () => {
    const el = canvasRef.current
    if (!el || !query) return
    let total = 0
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
    const nodes: Text[] = []
    let node = walker.nextNode()
    while (node) {
      nodes.push(node as Text)
      node = walker.nextNode()
    }
    nodes.forEach((tn) => {
      const text = tn.textContent || ''
      const flags = matchCase ? 'g' : 'gi'
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      if (new RegExp(escaped, flags).test(text)) {
        const next = text.replace(new RegExp(escaped, flags), replacement)
        total += (text.match(new RegExp(escaped, flags)) || []).length
        tn.textContent = next
      }
    })
    if (total > 0) {
      onChanged?.()
      toast.success(`${total} ocorrência(s) substituída(s). ✅`)
    } else {
      toast.warning(`Nenhuma ocorrência de "${query}" encontrada.`)
    }
    setCount(0)
    setCurrent(0)
  }

  return (
    <div className="mx-auto max-w-[860px] mb-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/40 p-3 shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-black text-violet-800 dark:text-violet-200 flex items-center gap-1.5">
          <Search className="w-3.5 h-3.5" /> Localizar &amp; Substituir
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-neutral-400 hover:text-violet-700 dark:hover:text-violet-200"
          aria-label="Fechar Localizar & Substituir"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setCount(0)
            setCurrent(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              runSearch(count > 0 ? current : 0)
            }
          }}
          placeholder="Localizar…"
          className="h-9 flex-1 min-w-40 px-3 rounded-lg border border-violet-200 dark:border-violet-800 bg-white dark:bg-neutral-900 text-sm"
        />
        <button
          type="button"
          title="Ocorrência anterior"
          onClick={() => runSearch(current - 2)}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 dark:hover:bg-violet-900/40"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          title="Próxima ocorrência"
          onClick={() => runSearch(count > 0 ? current : 0)}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-violet-100 dark:hover:bg-violet-900/40"
        >
          <ChevronDown className="w-4 h-4" />
        </button>
        <span className="text-xs font-bold text-neutral-500 min-w-16 text-center">
          {count > 0 ? `${current}/${count}` : query ? '0/0' : ''}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-2">
        <input
          value={replacement}
          onChange={(e) => setReplacement(e.target.value)}
          placeholder="Substituir por…"
          className="h-9 flex-1 min-w-40 px-3 rounded-lg border border-violet-200 dark:border-violet-800 bg-white dark:bg-neutral-900 text-sm"
        />
        <button
          type="button"
          onClick={replaceCurrent}
          className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-bold text-violet-700 dark:text-violet-200 bg-white dark:bg-neutral-900 border border-violet-200 dark:border-violet-800 hover:bg-violet-100 dark:hover:bg-violet-900/60"
        >
          <Replace className="w-3.5 h-3.5" /> Substituir
        </button>
        <button
          type="button"
          onClick={replaceAllMatches}
          className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-bold text-white bg-violet-600 hover:bg-violet-700"
        >
          <ReplaceAll className="w-3.5 h-3.5" /> Substituir tudo
        </button>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300 cursor-pointer">
          <input
            type="checkbox"
            checked={matchCase}
            onChange={(e) => setMatchCase(e.target.checked)}
            className="accent-violet-600"
          />
          Maiúsc./minúsc.
        </label>
      </div>
    </div>
  )
}
