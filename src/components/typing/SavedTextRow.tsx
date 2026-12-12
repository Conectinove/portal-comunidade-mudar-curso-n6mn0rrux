// Linha de um texto salvo no CustomTextModal (Lab de Digitação): treinar,
// estatísticas de treino, editar/compartilhar/excluir quando é do próprio
// usuário, ou apenas "da turma" quando foi compartilhado por outra pessoa.
// Mostra a CATEGORIA como badge (quando o texto tem uma; sem categoria não
// exibe badge — o filtro "Sem categoria" cuida desses na lista).
import { Loader2, Keyboard, Trash2, Pencil, Share2, Users, X, Tag } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import type {
  CustomTypingText,
  CustomTextStats,
  ShareableClass,
} from '@/services/customTypingTexts'

interface SavedTextRowProps {
  item: CustomTypingText
  isMine: boolean
  stats?: CustomTextStats
  shareClasses: ShareableClass[]
  sharingId: string | null
  deletingId: string | null
  onApply: (item: CustomTypingText) => void
  onEdit: (item: CustomTypingText) => void
  onDelete: (item: CustomTypingText) => void
  onShare: (item: CustomTypingText, classId: string | null) => void
}

export function SavedTextRow({
  item,
  isMine,
  stats,
  shareClasses,
  sharingId,
  deletingId,
  onApply,
  onEdit,
  onDelete,
  onShare,
}: SavedTextRowProps) {
  return (
    <li className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-2 space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <p className="text-xs font-black text-neutral-900 dark:text-neutral-100 truncate">
              {item.title}
            </p>
            {(item.category ?? '').trim() && (
              <span
                className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-violet-100 dark:bg-violet-950 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-900 max-w-[120px]"
                title={`Categoria: ${(item.category ?? '').trim()}`}
              >
                <Tag className="w-2.5 h-2.5" aria-hidden="true" />
                <span className="truncate">{(item.category ?? '').trim()}</span>
              </span>
            )}
          </div>
          <p className="text-[11px] text-neutral-500 truncate">
            {item.content.length.toLocaleString('pt-BR')} caracteres ·{' '}
            {new Date(item.created).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => onApply(item)}
          className="min-h-[36px] rounded-lg text-[11px] font-bold gap-1 bg-violet-600 hover:bg-violet-700 text-white"
        >
          <Keyboard className="w-3.5 h-3.5" />
          Treinar
        </Button>
        {isMine && (
          <>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onEdit(item)}
              aria-label={`Editar texto salvo ${item.title}`}
              className="min-h-[36px] rounded-lg text-[11px] font-bold text-neutral-600 dark:text-neutral-300"
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={sharingId === item.id}
                  aria-label={`Compartilhar texto salvo ${item.title} com a turma`}
                  className="min-h-[36px] rounded-lg text-[11px] font-bold text-neutral-600 dark:text-neutral-300"
                >
                  {sharingId === item.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Compartilhar com a turma</DropdownMenuLabel>
                {shareClasses.length === 0 ? (
                  <div className="px-2 py-1.5 text-[11px] text-neutral-500">
                    Você não tem turmas para compartilhar.
                  </div>
                ) : (
                  shareClasses.map((c) => (
                    <DropdownMenuItem key={c.id} onClick={() => onShare(item, c.id)}>
                      <Users className="w-3.5 h-3.5 mr-2" />
                      {c.name}
                      {c.courseTitle ? ` · ${c.courseTitle}` : ''}
                      {item.sharedWithClassId === c.id ? ' (ativo)' : ''}
                    </DropdownMenuItem>
                  ))
                )}
                {item.sharedWithClassId && (
                  <DropdownMenuItem onClick={() => onShare(item, null)}>
                    <X className="w-3.5 h-3.5 mr-2" />
                    Remover compartilhamento
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onDelete(item)}
              disabled={deletingId === item.id}
              aria-label={`Excluir texto salvo ${item.title}`}
              className="min-h-[36px] rounded-lg text-[11px] font-bold text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
            >
              {deletingId === item.id ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Trash2 className="w-3.5 h-3.5" />
              )}
            </Button>
          </>
        )}
      </div>
      {/* Estatística de desempenho (sessões reais gravadas com este texto) */}
      {/* Estado vazio honesto: texto nunca treinado mostra 0 treinos, sem números inventados. */}
      {stats ? (
        <p
          className="text-[11px] font-bold text-neutral-500 dark:text-neutral-400"
          aria-label={`Desempenho de ${item.title}: ${stats.sessions} treinos`}
        >
          {stats.sessions} treino{stats.sessions > 1 ? 's' : ''}
          {stats.sessions > 0 && (
            <>
              {' '}
              · melhor WPM {Math.round(stats.bestWpm)} · melhor precisão{' '}
              {Math.round(stats.bestAccuracy)}%
            </>
          )}
          {stats.sessions === 0 && ' · ainda sem treinos com este texto'}
        </p>
      ) : (
        <p className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500">
          Carregando desempenho…
        </p>
      )}
      {item.sharedWithClassId && isMine && (
        <p className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
          Compartilhado com a turma
          {item.sharedWithClassName ? `: ${item.sharedWithClassName}` : ''}
        </p>
      )}
      {!isMine && item.sharedWithClassName && (
        <p className="text-[11px] font-bold text-violet-600 dark:text-violet-400">
          Da turma: {item.sharedWithClassName}
        </p>
      )}
    </li>
  )
}

export default SavedTextRow
