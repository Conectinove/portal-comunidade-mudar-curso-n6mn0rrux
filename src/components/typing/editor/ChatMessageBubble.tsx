// src/components/typing/editor/ChatMessageBubble.tsx
// Componente de renderização de mensagem do Chat do Editor Avançado
// Suporta:
// - Citação de resposta (reply_to_user, reply_to_text)
// - Menu de contexto (Responder, Reagir com 👍❤️😂🎉👏, Copiar, Editar, Excluir)
// - Exibição de reações acumuladas com contagem e destaque se o usuário reagiu
// - Marcação de (editada) e estado apagado amigável
// - Anexos via ChatAttachmentBadge

import React, { useState, useRef, useEffect } from 'react'
import {
  MoreVertical,
  Reply,
  Copy,
  Edit2,
  Trash2,
  Smile,
  Check,
  CornerDownRight,
  Clock,
  Sparkles,
} from 'lucide-react'
import { ChatAttachmentBadge } from './ChatAttachmentBadge'
import type { CollabMessageRecord } from '@/services/editorCollabService'
import { toast } from 'sonner'

export const CHAT_REACTION_EMOJIS = ['👍', '❤️', '😂', '🎉', '👏'] as const

export interface ChatMessageBubbleProps {
  message: CollabMessageRecord
  isMine: boolean
  currentUserId: string
  allAttachmentsInChat?: { url: string; name: string; type?: string; size?: number }[]
  onReply: (msg: CollabMessageRecord) => void
  onToggleReaction: (messageId: string, emoji: string) => void
  onEdit: (messageId: string, currentText: string) => void
  onDelete: (messageId: string) => void
}

export function ChatMessageBubble({
  message,
  isMine,
  currentUserId,
  allAttachmentsInChat,
  onReply,
  onToggleReaction,
  onEdit,
  onDelete,
}: ChatMessageBubbleProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [reactionPickerOpen, setReactionPickerOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isEditingInline, setIsEditingInline] = useState(false)
  const [editText, setEditText] = useState(message.message || '')
  const menuRef = useRef<HTMLDivElement>(null)

  // Fecha menu ao clicar fora
  useEffect(() => {
    if (!menuOpen && !reactionPickerOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
        setReactionPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen, reactionPickerOpen])

  const handleCopyText = async () => {
    try {
      if (message.message) {
        await navigator.clipboard.writeText(message.message)
        setCopied(true)
        toast.success('Texto copiado!')
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      toast.error('Não foi possível copiar.')
    }
    setMenuOpen(false)
  }

  const handleSaveEdit = () => {
    if (!editText.trim()) {
      toast.warning('O texto não pode ser vazio.')
      return
    }
    onEdit(message.id, editText.trim())
    setIsEditingInline(false)
  }

  const msgTime = (() => {
    try {
      const d = new Date(message.created)
      return `${d.getHours().toString().padStart(2, '0')}:${d
        .getMinutes()
        .toString()
        .padStart(2, '0')}`
    } catch {
      return ''
    }
  })()

  // Agrupa reações existentes: { [emoji: string]: number }
  const reactionsMap = message.reactions || {}
  const reactionsList = Object.entries(reactionsMap).filter(
    ([, userIds]) => Array.isArray(userIds) && userIds.length > 0,
  )

  const isDeleted = Boolean(message.is_deleted)

  return (
    <div
      className={`group/msg relative flex flex-col mb-2.5 transition-all ${
        isMine ? 'items-end' : 'items-start'
      }`}
    >
      {/* Citação de resposta (reply_to) se existir */}
      {message.reply_to_text && !isDeleted && (
        <div
          className={`flex items-center gap-1.5 text-[10px] text-neutral-500 mb-0.5 px-2 max-w-[85%] truncate ${
            isMine ? 'justify-end' : 'justify-start'
          }`}
        >
          <CornerDownRight className="w-3 h-3 text-violet-500 shrink-0" />
          <span className="font-semibold text-violet-600 dark:text-violet-400">
            {message.reply_to_user || 'Alguém'}:
          </span>
          <span className="italic truncate">{message.reply_to_text}</span>
        </div>
      )}

      {/* Conteúdo da bolha */}
      <div className="relative max-w-[85%]">
        <div
          className={`rounded-2xl px-3 py-2 text-xs shadow-xs transition-colors ${
            isDeleted
              ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 italic border border-dashed border-neutral-300 dark:border-neutral-700'
              : isMine
                ? 'bg-violet-600 text-white rounded-br-xs'
                : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 rounded-bl-xs'
          }`}
        >
          {/* Cabeçalho da mensagem: nome do autor e horário */}
          <div
            className={`flex items-center justify-between gap-3 text-[10px] font-semibold mb-1 ${
              isMine ? 'text-violet-200' : 'text-neutral-500'
            }`}
          >
            <span className="truncate">{isMine ? 'Você' : message.user_name || 'Colega'}</span>
            <span className="flex items-center gap-1 opacity-80 shrink-0 font-normal">
              {msgTime}
              {message.is_edited && !isDeleted && <span className="text-[9px]">(editada)</span>}
            </span>
          </div>

          {/* Modo de edição inline ou texto normal */}
          {isEditingInline ? (
            <div className="space-y-1.5 my-1">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full text-xs p-1.5 rounded bg-white text-neutral-800 border border-violet-300 outline-none focus:ring-1 focus:ring-violet-500"
                rows={2}
                autoFocus
              />
              <div className="flex items-center justify-end gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setIsEditingInline(false)}
                  className="px-2 py-0.5 rounded bg-neutral-200 text-neutral-700 hover:bg-neutral-300"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveEdit}
                  className="px-2 py-0.5 rounded bg-violet-700 text-white hover:bg-violet-800 font-bold"
                >
                  Salvar
                </button>
              </div>
            </div>
          ) : (
            <>
              {message.message && (
                <p className="whitespace-pre-wrap break-words leading-relaxed select-text">
                  {message.message}
                </p>
              )}
            </>
          )}

          {/* Anexo se houver */}
          {message.attachment_url && !isDeleted && (
            <div className="mt-1.5">
              <ChatAttachmentBadge
                url={message.attachment_url}
                name={message.attachment_name || 'anexo'}
                type={message.attachment_type || 'application/octet-stream'}
                size={message.attachment_size}
                playlist={allAttachmentsInChat}
              />
            </div>
          )}
        </div>

        {/* Botão de abrir menu de contexto (Hover) */}
        {!isDeleted && !isEditingInline && (
          <div
            ref={menuRef}
            className={`absolute top-0.5 ${
              isMine ? '-left-8' : '-right-8'
            } opacity-0 group-hover/msg:opacity-100 transition-opacity z-10 flex items-center`}
          >
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="p-1 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 shadow-sm hover:bg-violet-50 hover:text-violet-600 transition-colors"
              title="Ações da mensagem"
            >
              <MoreVertical className="w-3.5 h-3.5" />
            </button>

            {/* Menu Popover */}
            {menuOpen && (
              <div
                className={`absolute top-6 ${
                  isMine ? 'right-0' : 'left-0'
                } w-44 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-xl py-1 text-xs text-neutral-700 dark:text-neutral-200 z-50 animate-in fade-in zoom-in-95 duration-100`}
              >
                {/* Seletor rápido de Reações */}
                <div className="px-2 py-1.5 border-b border-neutral-100 dark:border-neutral-700 flex items-center justify-between gap-1">
                  {CHAT_REACTION_EMOJIS.map((emoji) => {
                    const hasReacted = Boolean(message.reactions?.[emoji]?.includes(currentUserId))
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          onToggleReaction(message.id, emoji)
                          setMenuOpen(false)
                        }}
                        className={`text-base p-1 rounded hover:scale-125 transition-transform ${
                          hasReacted ? 'bg-violet-100 dark:bg-violet-900/40 rounded-full' : ''
                        }`}
                        title={`Reagir com ${emoji}`}
                      >
                        {emoji}
                      </button>
                    )
                  })}
                </div>

                {/* Opção: Responder com citação */}
                <button
                  type="button"
                  onClick={() => {
                    onReply(message)
                    setMenuOpen(false)
                  }}
                  className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/60"
                >
                  <Reply className="w-3.5 h-3.5 text-violet-600" />
                  <span>Responder com citação</span>
                </button>

                {/* Opção: Copiar texto */}
                {message.message && (
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/60"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-neutral-500" />
                    )}
                    <span>{copied ? 'Copiado!' : 'Copiar texto'}</span>
                  </button>
                )}

                {/* Opções para mensagens próprias: Editar e Excluir */}
                {isMine && (
                  <>
                    <div className="my-1 border-t border-neutral-100 dark:border-neutral-700" />
                    <button
                      type="button"
                      onClick={() => {
                        setEditText(message.message || '')
                        setIsEditingInline(true)
                        setMenuOpen(false)
                      }}
                      className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-neutral-100 dark:hover:bg-neutral-700/60 text-neutral-700 dark:text-neutral-200"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-blue-500" />
                      <span>Editar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(message.id)
                        setMenuOpen(false)
                      }}
                      className="w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Excluir</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Badges de Reações com contagem sob a bolha */}
      {reactionsList.length > 0 && !isDeleted && (
        <div
          className={`flex flex-wrap items-center gap-1 mt-1 px-1 ${
            isMine ? 'justify-end' : 'justify-start'
          }`}
        >
          {reactionsList.map(([emoji, userIds]) => {
            const hasReacted = userIds.includes(currentUserId)
            return (
              <button
                key={emoji}
                type="button"
                onClick={() => onToggleReaction(message.id, emoji)}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[11px] font-medium transition-all shadow-xs border ${
                  hasReacted
                    ? 'bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-700 scale-105'
                    : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-violet-300'
                }`}
                title={`${userIds.length} pessoa(s) reagiram com ${emoji}. Clique para alternar.`}
              >
                <span>{emoji}</span>
                <span className="text-[10px] font-bold">{userIds.length}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
