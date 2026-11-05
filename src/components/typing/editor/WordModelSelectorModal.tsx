// src/components/typing/editor/WordModelSelectorModal.tsx
// Modal/Gaveta com os 20 Modelos Word completos em português (fiel à captura 2).
// Permite:
// - Ver lista com ícones, título, categoria e resumo
// - Pré-visualizar o conteúdo formatado
// - Ações: "Substituir documento" ou "Inserir no final" (preservando o que já foi digitado)

import React, { useState } from 'react'
import { FileText, Search, X, Plus, RefreshCw, Eye, Check, Sparkles } from 'lucide-react'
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
import { WORD_FULL_MODELS, type WordFullModel } from './lib/wordFullModels'

interface WordModelSelectorModalProps {
  open: boolean
  onClose: () => void
  currentModelId?: string | null
  hasExistingContent: boolean
  onSelectModel: (model: WordFullModel, mode: 'replace' | 'append') => void
}

export const WordModelSelectorModal: React.FC<WordModelSelectorModalProps> = ({
  open,
  onClose,
  currentModelId,
  hasExistingContent,
  onSelectModel,
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [previewModel, setPreviewModel] = useState<WordFullModel>(WORD_FULL_MODELS[0])

  const filtered = WORD_FULL_MODELS.filter((m) => {
    const q = searchTerm.toLowerCase()
    return (
      m.title.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      m.summary.toLowerCase().includes(q)
    )
  })

  const handleApply = (mode: 'replace' | 'append') => {
    onSelectModel(previewModel, mode)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl h-[85vh] flex flex-col p-0 gap-0 overflow-hidden bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800">
        <DialogHeader className="p-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold">
                W
              </span>
              <div>
                <DialogTitle className="text-base font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
                  Modelos Word — Exemplos Reais Prontos
                  <Badge
                    variant="secondary"
                    className="text-xs bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                  >
                    {WORD_FULL_MODELS.length} modelos
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-neutral-500">
                  Documentos completos com texto real em português para editar ou inserir no seu
                  documento.
                </DialogDescription>
              </div>
            </div>
          </div>

          <div className="relative mt-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar modelos (ex.: Carta Comercial, Recibo, Ata, Contrato, Proposta...)"
              className="pl-9 h-9 text-xs bg-white dark:bg-neutral-800"
            />
          </div>
        </DialogHeader>

        {/* Corpo: Lista à Esquerda (320px) + Prévia à Direita */}
        <div className="flex-1 flex overflow-hidden divide-x divide-neutral-200 dark:divide-neutral-800">
          {/* Coluna de Lista dos 20 Modelos */}
          <div className="w-80 overflow-y-auto p-2 space-y-1 bg-neutral-50/30 dark:bg-neutral-950/20">
            {filtered.map((model) => {
              const isSelected = previewModel.id === model.id
              const isCurrent = currentModelId === model.id

              return (
                <div
                  key={model.id}
                  onClick={() => setPreviewModel(model)}
                  className={`p-2.5 rounded-lg border text-left cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-400 shadow-xs'
                      : 'bg-white dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-800 hover:border-blue-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 truncate flex items-center gap-1.5">
                      <span className="text-base">{model.icon}</span>
                      {model.title}
                    </span>
                    {isCurrent && (
                      <span className="text-[10px] text-blue-600 font-semibold flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Atual
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 line-clamp-2 leading-relaxed">
                    {model.summary}
                  </p>
                  <div className="flex items-center justify-between mt-2 pt-1 border-t border-neutral-100 dark:border-neutral-800/60 text-[10px] text-neutral-400">
                    <span className="uppercase font-semibold tracking-wider text-blue-600/80">
                      {model.category}
                    </span>
                    <span>Clique p/ prévia</span>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Coluna da Prévia Real do Modelo */}
          <div className="flex-1 flex flex-col overflow-hidden bg-neutral-100/60 dark:bg-neutral-950/60">
            {/* Header da Prévia */}
            <div className="p-3 bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-2xl">{previewModel.icon}</span>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100 truncate">
                    {previewModel.title}
                  </h3>
                  <p className="text-xs text-neutral-500 truncate">{previewModel.summary}</p>
                </div>
              </div>

              {/* Botões de Ação: Substituir ou Inserir no Final */}
              <div className="flex items-center gap-2 shrink-0">
                {hasExistingContent ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleApply('append')}
                      className="gap-1.5 text-xs text-neutral-700 dark:text-neutral-300 border-neutral-300"
                    >
                      <Plus className="w-3.5 h-3.5 text-blue-600" />
                      <span>Inserir no final</span>
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleApply('replace')}
                      className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Substituir documento</span>
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleApply('replace')}
                    className="gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Usar este modelo</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Folha A4 de Prévia do Conteúdo */}
            <div className="flex-1 overflow-y-auto p-4 flex justify-center">
              <div
                className="w-full max-w-[680px] bg-white dark:bg-neutral-900 shadow-md border border-neutral-200 dark:border-neutral-800 p-8 rounded min-h-[500px] text-xs text-neutral-800 dark:text-neutral-200 leading-relaxed font-sans"
                dangerouslySetInnerHTML={{ __html: previewModel.html }}
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
