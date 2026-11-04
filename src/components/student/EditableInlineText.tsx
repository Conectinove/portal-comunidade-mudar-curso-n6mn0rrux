// src/components/student/EditableInlineText.tsx
import React, { useState, useEffect } from 'react'
import { Pencil, Check, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

interface EditableInlineTextProps {
  value: string
  isEditMode: boolean
  onSave: (newValue: string) => void
  multiline?: boolean
  className?: string
  inputClassName?: string
  placeholder?: string
  label?: string
  tag?: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div'
}

export const EditableInlineText: React.FC<EditableInlineTextProps> = ({
  value,
  isEditMode,
  onSave,
  multiline = false,
  className = '',
  inputClassName = '',
  placeholder = 'Clique para editar...',
  label,
  tag = 'span',
}) => {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)

  useEffect(() => {
    setDraft(value)
  }, [value])

  if (!isEditMode) {
    const TagComponent = tag as any
    return <TagComponent className={className}>{value || placeholder}</TagComponent>
  }

  const handleConfirm = (e: React.MouseEvent) => {
    e.stopPropagation()
    onSave(draft)
    setEditing(false)
  }

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation()
    setDraft(value)
    setEditing(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !multiline) {
      e.preventDefault()
      onSave(draft)
      setEditing(false)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setDraft(value)
      setEditing(false)
    }
  }

  if (editing) {
    return (
      <div
        className="inline-flex flex-col gap-1.5 w-full my-1 p-2 bg-violet-50/90 dark:bg-zinc-800/90 rounded-xl border border-violet-300 dark:border-violet-700 shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        {label && (
          <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            {label}
          </span>
        )}
        {multiline ? (
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={3}
            className={`text-xs bg-white dark:bg-zinc-900 border-violet-300 dark:border-zinc-700 ${inputClassName}`}
            autoFocus
          />
        ) : (
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            className={`text-xs h-8 bg-white dark:bg-zinc-900 border-violet-300 dark:border-zinc-700 ${inputClassName}`}
            autoFocus
          />
        )}
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={handleCancel}
            className="flex items-center gap-1 px-2 py-1 text-[11px] font-bold rounded-md text-zinc-600 hover:bg-zinc-200 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            <X className="w-3 h-3" /> Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-md bg-violet-600 text-white hover:bg-violet-700"
          >
            <Check className="w-3 h-3" /> Salvar
          </button>
        </div>
      </div>
    )
  }

  const TagComponent = tag as any

  return (
    <TagComponent
      onClick={(e: React.MouseEvent) => {
        e.stopPropagation()
        setEditing(true)
      }}
      className={`group relative cursor-pointer border border-dashed border-violet-300/80 hover:border-violet-500 rounded-lg px-1.5 py-0.5 hover:bg-violet-50/50 dark:border-violet-800/80 dark:hover:bg-violet-950/30 transition ${className}`}
      title="Clique para editar este texto (Admin Master)"
    >
      {value || <span className="italic text-zinc-400">{placeholder}</span>}
      <span className="inline-flex items-center ml-1.5 opacity-60 group-hover:opacity-100 text-violet-600 dark:text-violet-400 align-middle">
        <Pencil className="w-3 h-3 inline" />
      </span>
    </TagComponent>
  )
}
