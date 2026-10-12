import React, { useState, useRef } from 'react'
import {
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Check,
  RefreshCw,
  Sparkles,
  AlertCircle,
  Eye,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Surface } from '@/components/community/CommunityUI'
import { BrandLogo, BRAND_INFO } from '@/components/common/BrandLogo'
import { usePortalLogo, setCachedPortalLogo } from '@/hooks/usePortalLogo'
import { updatePortalLogo } from '@/services/community'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export function AdminLogoSettingsPanel({ className }: { className?: string }) {
  const { logo, loading, reload } = usePortalLogo()
  const [urlInput, setUrlInput] = useState(logo?.url || '')
  const [altInput, setAltInput] = useState(logo?.alt || BRAND_INFO.name)
  const [saving, setSaving] = useState(false)
  const [previewCustom, setPreviewCustom] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Sincroniza se o logo carregar depois
  React.useEffect(() => {
    if (logo) {
      setUrlInput(logo.url || '')
      setAltInput(logo.alt || BRAND_INFO.name)
      if (logo.url) {
        setPreviewCustom(logo.url)
      }
    }
  }, [logo])

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error('Selecione um arquivo de imagem válido (PNG, SVG, JPG, WebP).')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error('O arquivo deve ter no máximo 2MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      setUrlInput(result)
      setPreviewCustom(result)
      toast.success('Imagem carregada! Clique em "Salvar Nova Logo" para aplicar.')
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const cleanUrl = urlInput.trim()
      const newConfig = {
        url: cleanUrl,
        alt: altInput.trim() || BRAND_INFO.name,
      }
      await updatePortalLogo(newConfig)
      setCachedPortalLogo(newConfig)
      toast.success('Logo oficial do portal atualizada com sucesso em todas as páginas!')
      await reload()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao salvar nova logo do portal.')
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefault = async () => {
    if (!confirm('Deseja restaurar a logo padrão oficial do Portal Mudar Curso?')) return
    setSaving(true)
    try {
      const defaultConfig = {
        url: '',
        alt: BRAND_INFO.name,
      }
      await updatePortalLogo(defaultConfig)
      setCachedPortalLogo(defaultConfig)
      setUrlInput('')
      setPreviewCustom(null)
      toast.success('Logo padrão restaurada!')
      await reload()
    } catch (err) {
      console.error(err)
      toast.error('Erro ao restaurar logo padrão.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Surface
      className={cn(
        'p-6 space-y-6 border border-violet-100 dark:border-violet-900/40 relative overflow-hidden bg-gradient-to-r from-violet-50/40 via-purple-50/20 to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10',
        className,
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-violet-100 dark:border-violet-900/40 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-pink-600 text-white flex items-center justify-center shadow-md shrink-0">
            <ImageIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-foreground">
                Logo Oficial do Portal (Admin Master)
              </h3>
              <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-800 dark:bg-violet-900/60 dark:text-violet-200">
                Global Navbar
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Personalize a logo exibida no topo de todas as páginas e rotas do portal com fallback
              automático para a identidade padrão.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {urlInput && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={handleResetDefault}
              className="rounded-xl text-xs font-bold text-muted-foreground hover:text-red-600 hover:border-red-300"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Restaurar Padrão
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            disabled={saving}
            onClick={handleSave}
            className="gradient-button rounded-xl text-xs font-black shadow-md"
          >
            {saving ? (
              <RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" />
            ) : (
              <Check className="h-3.5 w-3.5 mr-1.5" />
            )}
            Salvar Nova Logo
          </Button>
        </div>
      </div>

      {/* Grid: Preview & Formulário */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {/* Lado Esquerdo: Prévia ao vivo da Topbar */}
        <div className="space-y-3">
          <label className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-violet-600" />
            Pré-visualização na Barra de Navegação (Navbar)
          </label>

          <div className="p-4 rounded-2xl border border-violet-200/80 dark:border-violet-800/60 bg-background/90 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b pb-3">
              <span className="text-[11px] font-bold text-muted-foreground">Fundo Claro:</span>
              <div className="h-10 px-3 flex items-center bg-white rounded-xl border border-slate-200">
                {previewCustom ? (
                  <img
                    src={previewCustom}
                    alt={altInput}
                    className="h-8 max-w-[180px] object-contain"
                  />
                ) : (
                  <BrandLogo variant="horizontal" size="sm" interactive={false} />
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-b pb-3">
              <span className="text-[11px] font-bold text-muted-foreground">
                Fundo Escuro (#0F0B1F):
              </span>
              <div className="h-10 px-3 flex items-center bg-[#0F0B1F] rounded-xl border border-violet-900/50">
                {previewCustom ? (
                  <img
                    src={previewCustom}
                    alt={altInput}
                    className="h-8 max-w-[180px] object-contain"
                  />
                ) : (
                  <BrandLogo variant="white" size="sm" interactive={false} />
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-muted-foreground">Status Atual:</span>
              <span className="text-xs font-extrabold text-violet-600 dark:text-violet-400">
                {logo?.url ? '✨ Logo Personalizada Ativa' : 'Padrão do Portal Mudar Curso'}
              </span>
            </div>
          </div>
        </div>

        {/* Lado Direito: Ações de Upload ou URL */}
        <div className="space-y-4">
          <label className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5 text-violet-600" />
            Enviar Arquivo de Imagem ou Informar Link
          </label>

          <div className="space-y-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
            />

            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-12 rounded-2xl border-dashed border-2 border-violet-300 dark:border-violet-800 bg-violet-50/50 hover:bg-violet-100/50 dark:bg-violet-950/20 font-bold text-xs gap-2"
            >
              <Upload className="h-4 w-4 text-violet-600" />
              Clique para fazer upload da Logo (PNG, SVG, WebP, máx 2MB)
            </Button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-[10px] font-bold text-muted-foreground">
                  ou use uma URL pública de imagem
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="relative">
                <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="url"
                  placeholder="https://exemplo.com/minha-logo.svg ou .png"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value)
                    setPreviewCustom(e.target.value.trim() || null)
                  }}
                  className="pl-9 rounded-2xl text-xs font-medium"
                />
              </div>

              <Input
                type="text"
                placeholder="Texto alternativo (alt) da Logo"
                value={altInput}
                onChange={(e) => setAltInput(e.target.value)}
                className="rounded-2xl text-xs font-medium"
              />
            </div>
          </div>
        </div>
      </div>
    </Surface>
  )
}
