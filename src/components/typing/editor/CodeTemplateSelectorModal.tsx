// src/components/typing/editor/CodeTemplateSelectorModal.tsx
// Seletor de templates para o espaço Código com visualização e busca.

import React, { useState, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Search, Code2, Check, FileCode2 } from 'lucide-react'
import { CODE_TEMPLATES, type CodeTemplate } from './lib/codeTemplates'

interface CodeTemplateSelectorModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (template: CodeTemplate) => void
}

export function CodeTemplateSelectorModal({
  open,
  onOpenChange,
  onSelect,
}: CodeTemplateSelectorModalProps) {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos')

  const categories = useMemo(() => {
    const set = new Set<string>()
    CODE_TEMPLATES.forEach((t) => set.add(t.category))
    return ['Todos', ...Array.from(set)]
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return CODE_TEMPLATES.filter((t) => {
      const matchCat = selectedCategory === 'Todos' || t.category === selectedCategory
      const matchQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      return matchCat && matchQuery
    })
  }, [search, selectedCategory])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <DialogHeader className="p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-lg border border-purple-500/20">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                Modelos de Código Interativos
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                Escolha um modelo com HTML, CSS e JavaScript prontos para aprender ou prototipar.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar modelos de código por título ou recurso..."
              className="pl-8 h-8 text-xs"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 hover:border-purple-500/50 hover:bg-purple-500/[0.02] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl">{tpl.icon}</span>
                  <Badge variant="outline" className="text-[10px] uppercase font-semibold">
                    {tpl.category}
                  </Badge>
                </div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
                  {tpl.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-3">
                  {tpl.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 dark:border-slate-800">
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <FileCode2 className="w-3 h-3 text-purple-500" /> HTML / CSS / JS
                </span>
                <Button
                  size="sm"
                  className="h-7 text-xs bg-purple-600 hover:bg-purple-700 text-white px-3"
                  onClick={() => {
                    onSelect(tpl)
                    onOpenChange(false)
                  }}
                >
                  Carregar
                </Button>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
