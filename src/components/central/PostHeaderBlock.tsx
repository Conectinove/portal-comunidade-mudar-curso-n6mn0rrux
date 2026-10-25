import React from 'react'
import { BrandLogo } from '@/components/common/BrandLogo'
import { usePortalConfig } from '@/hooks/usePortalConfig'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Sparkles } from 'lucide-react'

export interface PostHeaderBlockData {
  title?: string
  subtitle?: string
  accentColor?: string
  badgeText?: string
  showBadge?: boolean
  showLogo?: boolean
}

interface PostHeaderBlockProps {
  data: PostHeaderBlockData
  isEditing?: boolean
  onChange?: (next: PostHeaderBlockData) => void
}

export function PostHeaderBlock({ data, isEditing = false, onChange }: PostHeaderBlockProps) {
  const { config } = usePortalConfig()

  const defaultColor =
    data.accentColor ||
    config?.appearance?.accentColor ||
    config?.logoStudio?.primaryColor ||
    '#6B03ED'
  const badgeText = data.badgeText || 'Boletim Oficial MudarCurso'
  const title = data.title !== undefined ? data.title : 'SUCESSO EXIGE UM PLANO APLICADO'
  const subtitle =
    data.subtitle !== undefined
      ? data.subtitle
      : 'Conhecimento prático, direcionamento estratégico e aceleração profissional.'

  const handleUpdate = (patch: Partial<PostHeaderBlockData>) => {
    if (onChange) {
      onChange({
        ...data,
        ...patch,
      })
    }
  }

  return (
    <header
      className="w-full rounded-2xl overflow-hidden p-6 sm:p-8 text-white shadow-lg relative my-4 transition-all"
      style={{
        background: `linear-gradient(135deg, ${defaultColor} 0%, #430299 100%)`,
      }}
    >
      <div className="relative z-10 space-y-4">
        {/* Topo com Logo e Badge */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandLogo variant="white" size="sm" interactive={false} />
            <div className="h-4 w-px bg-white/30 hidden sm:block" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/80 hidden sm:inline">
              MudarCurso.com.br
            </span>
          </div>

          {data.showBadge !== false && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-black uppercase tracking-wider text-white">
              <Sparkles className="h-3 w-3 text-pink-300" />
              {isEditing ? (
                <input
                  type="text"
                  value={badgeText}
                  onChange={(e) => handleUpdate({ badgeText: e.target.value })}
                  placeholder="Texto da Badge..."
                  className="bg-transparent border-0 p-0 text-white font-black text-[11px] focus:outline-none placeholder:text-white/50 w-36"
                />
              ) : (
                <span>{badgeText}</span>
              )}
            </div>
          )}
        </div>

        {/* Título Principal */}
        <div className="space-y-2 pt-2">
          {isEditing ? (
            <div className="space-y-2">
              <Input
                value={title}
                onChange={(e) => handleUpdate({ title: e.target.value })}
                placeholder="Título do Cabeçalho (ex: SUCESSO EXIGE UM PLANO APLICADO)"
                className="text-xl sm:text-2xl font-black text-white bg-white/10 border-white/20 placeholder:text-white/50 rounded-xl"
              />
              <Textarea
                rows={2}
                value={subtitle}
                onChange={(e) => handleUpdate({ subtitle: e.target.value })}
                placeholder="Subtítulo ou mensagem introdutória do cabeçalho..."
                className="text-xs sm:text-sm text-white/90 bg-white/10 border-white/20 placeholder:text-white/50 rounded-xl"
              />
            </div>
          ) : (
            <>
              {title && (
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-black uppercase tracking-tight text-white leading-tight">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-xs sm:text-sm text-white/85 max-w-2xl font-medium leading-relaxed">
                  {subtitle}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  )
}

export default PostHeaderBlock
