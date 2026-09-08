import { ExternalLink, FileText, Film, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { fileUrl } from '@/services/community'
import type { ClassroomLessonRecord } from '@/types/community'

interface LessonPlayerModalProps {
  lesson: ClassroomLessonRecord | null
  open: boolean
  onClose: () => void
}

function getEmbedUrl(url: string): string | null {
  if (!url) return null
  // YouTube
  const ytMatch = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/,
  )
  if (ytMatch && ytMatch[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`
  }
  // Vimeo
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`
  }
  return null
}

export function LessonPlayerModal({ lesson, open, onClose }: LessonPlayerModalProps) {
  if (!lesson) return null

  const directVideoUrl = lesson.video_file ? fileUrl(lesson, lesson.video_file) : null
  const directPdfUrl = lesson.pdf_file ? fileUrl(lesson, lesson.pdf_file) : null
  const embedUrl = lesson.video_url ? getEmbedUrl(lesson.video_url) : null

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="soft-badge text-[10px]">
              Aula #{lesson.order || 1} · {lesson.track}
            </span>
            <span className="text-xs text-muted-foreground">{lesson.duration_minutes} min</span>
          </div>
          <DialogTitle className="text-xl font-black">{lesson.title}</DialogTitle>
          {lesson.description && (
            <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
              {lesson.description}
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Player de Vídeo */}
          {directVideoUrl ? (
            <div className="overflow-hidden rounded-2xl bg-black shadow-lg">
              <video
                controls
                controlsList="nodownload"
                className="w-full max-h-[420px] aspect-video object-contain bg-black"
                src={directVideoUrl}
              >
                Seu navegador não suporta a tag de vídeo.
              </video>
            </div>
          ) : embedUrl ? (
            <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black shadow-lg">
              <iframe
                src={embedUrl}
                title={lesson.title}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : lesson.video_url ? (
            <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-4 text-center dark:border-violet-900 dark:bg-violet-950/20">
              <Film className="mx-auto h-8 w-8 text-violet-500 mb-2" />
              <p className="text-xs font-bold">Vídeo disponível via link externo:</p>
              <a
                href={lesson.video_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 mt-2 text-xs font-extrabold text-violet-600 hover:underline dark:text-violet-400"
              >
                Abrir vídeo em nova aba <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          ) : null}

          {/* Materiais e PDFs anexados */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {directPdfUrl && (
              <a
                href={directPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-pink-500 px-4 text-xs font-black text-white hover:bg-pink-600 shadow-sm transition"
              >
                <FileText className="h-4 w-4" />
                Abrir PDF da Aula (Nova Aba)
                <ExternalLink className="h-3 w-3" />
              </a>
            )}

            {lesson.material_url && (
              <a
                href={lesson.material_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-violet-200 bg-white px-4 text-xs font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:bg-white/5 dark:text-violet-300 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Material Complementar / Link
              </a>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
