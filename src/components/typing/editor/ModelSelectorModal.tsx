// src/components/typing/editor/ModelSelectorModal.tsx
// Modal de seleção de modelos de currículo do Editor Avançado v2.0.
// Mostra catálogo de 6 modelos (Profissional Clássico, Moderno, Executivo, Criativo, ATS, Acadêmico),
// com miniatura, descrição e opções: Substituir canvas ou Inserir no final (preservando o que já foi digitado).

import { useState } from 'react'
import { Sparkles, X, Check, FileText, ArrowRight, Layers } from 'lucide-react'
import { RESUME_MODELS, type ResumeModel } from './lib/resumeModels'

interface ModelSelectorModalProps {
  open: boolean
  onClose: () => void
  currentModelId: string | null
  hasExistingContent: boolean
  onSelectModel: (model: ResumeModel, mode: 'replace' | 'append') => void
}

export function ModelSelectorModal({
  open,
  onClose,
  currentModelId,
  hasExistingContent,
  onSelectModel,
}: ModelSelectorModalProps) {
  const [selectedId, setSelectedId] = useState<string>(currentModelId || RESUME_MODELS[0].id)
  const [mode, setMode] = useState<'replace' | 'append'>('replace')

  if (!open) return null

  const selectedModel = RESUME_MODELS.find((m) => m.id === selectedId) || RESUME_MODELS[0]

  const handleConfirm = () => {
    onSelectModel(selectedModel, mode)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm print:hidden">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150">
        {/* Cabeçalho */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-violet-600/10 text-violet-600 dark:text-violet-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                Modelos de Currículo Prontos
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                  {RESUME_MODELS.length} modelos
                </span>
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Escolha um formato profissional em português brasileiro para estruturar seu
                currículo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            title="Fechar"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Corpo: Grade de cards à esquerda + prévia rápida à direita */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-0 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-neutral-200 dark:divide-neutral-800">
          {/* Lista de Modelos (3 colunas) */}
          <div className="md:col-span-3 overflow-y-auto p-5 space-y-3 max-h-[55vh]">
            <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              Selecione o estilo ideal para a sua vaga:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RESUME_MODELS.map((model) => {
                const isSelected = model.id === selectedId
                return (
                  <button
                    key={model.id}
                    type="button"
                    onClick={() => setSelectedId(model.id)}
                    className={`text-left p-3.5 rounded-xl border-2 transition-all flex flex-col justify-between relative group ${
                      isSelected
                        ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/30 shadow-sm'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-violet-300 dark:hover:border-violet-700 bg-white dark:bg-neutral-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: model.accent }}
                        />
                        <h3 className="text-xs font-bold text-neutral-900 dark:text-white">
                          {model.title}
                        </h3>
                      </div>
                      {isSelected && (
                        <div className="w-4 h-4 rounded-full bg-violet-600 text-white flex items-center justify-center">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                      {model.description}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Prévia do modelo selecionado (2 colunas) */}
          <div className="md:col-span-2 p-5 bg-neutral-50/50 dark:bg-neutral-950/40 flex flex-col justify-between overflow-hidden">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" /> Prévia resumida
              </p>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 shadow-inner max-h-[36vh] overflow-y-auto text-[11px]">
                <div
                  className="prose prose-sm dark:prose-invert max-w-none text-neutral-800 dark:text-neutral-200"
                  dangerouslySetInnerHTML={{ __html: selectedModel.html }}
                />
              </div>
            </div>

            {/* Opções de inserção se houver conteúdo já digitado */}
            {hasExistingContent && (
              <div className="mt-4 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <p className="text-[11px] font-bold text-neutral-700 dark:text-neutral-300 mb-2 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-violet-600" /> Como aplicar ao canvas:
                </p>
                <div className="flex flex-col gap-1.5">
                  <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="radio"
                      name="model-mode"
                      checked={mode === 'replace'}
                      onChange={() => setMode('replace')}
                      className="accent-violet-600"
                    />
                    <span>Substituir todo o documento atual</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      type="radio"
                      name="model-mode"
                      checked={mode === 'append'}
                      onChange={() => setMode('append')}
                      className="accent-violet-600"
                    />
                    <span>Adicionar ao final (preserva o texto já digitado)</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Rodapé de Ações */}
        <footer className="flex items-center justify-between px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/60">
          <span className="text-xs text-neutral-500">
            Modelo:{' '}
            <strong className="text-neutral-800 dark:text-neutral-200">
              {selectedModel.title}
            </strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold shadow-md transition"
            >
              <span>Aplicar modelo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
