import React, { useEffect, useMemo, useState } from 'react'
import { Globe, Search, LoaderCircle } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import {
  getAdminSection,
  saveAdminSection,
  type AdminSectionState,
} from '@/lib/adminSettingsClient'

/**
 * Painel "SEO & Otimização" da Edição Avançada do Portal.
 * Persiste pela MESMA chave da Central de Configurações ('seo' em app_settings,
 * via adminSettingsClient) — Meta Title/Description/Keywords, OG Image, Canonical,
 * noindex e Verificação do Google. O checklist de saúde reage ao estado salvo.
 */

interface PortalSeoPanelProps {
  open: boolean
}

export const PortalSeoPanel: React.FC<PortalSeoPanelProps> = ({ open }) => {
  const [state, setState] = useState<AdminSectionState>({})
  const [loaded, setLoaded] = useState(false)
  const [savedState, setSavedState] = useState<AdminSectionState>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open || loaded) return
    let cancelled = false
    getAdminSection('seo').then((saved) => {
      if (cancelled) return
      if (saved) {
        setState(saved)
        setSavedState(saved)
      }
      setLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [open, loaded])

  const set = (patch: Partial<AdminSectionState>) => setState((s) => ({ ...s, ...patch }))

  const save = async () => {
    setSaving(true)
    const ok = await saveAdminSection('seo', state)
    setSaving(false)
    if (ok) {
      setSavedState(state)
      toast.success('Configurações de SEO salvas!')
    } else {
      toast.error('Não foi possível salvar as configurações de SEO.')
    }
  }

  const titleLen = (state.seo_title || '').length
  const descLen = (state.seo_description || '').length

  // Checklist de saúde — reflete o estado SALVO (não o rascunho)
  const checklist = useMemo(() => {
    const s = savedState
    return [
      {
        label: 'Meta Title definido (50–60 caracteres)',
        ok: !!s.seo_title && s.seo_title.length >= 50 && s.seo_title.length <= 60,
      },
      {
        label: 'Meta Description definida (até 155 caracteres)',
        ok: !!s.seo_description && s.seo_description.length > 0 && s.seo_description.length <= 155,
      },
      { label: 'Keywords estratégicas definidas', ok: !!s.seo_keywords?.trim() },
      { label: 'Imagem Open Graph (compartilhamento social)', ok: !!s.seo_og_image?.trim() },
      { label: 'URL canônica configurada', ok: !!s.seo_canonical?.trim() },
      {
        label: s.seo_noindex
          ? 'noindex ATIVO — portal fora dos buscadores'
          : 'Indexação habilitada (sem noindex)',
        ok: !s.seo_noindex,
      },
      { label: 'Verificação do Google Search Console', ok: !!s.google_site_verification?.trim() },
    ]
  }, [savedState])

  const okCount = checklist.filter((c) => c.ok).length

  return (
    <div className="space-y-4 animate-in fade-in-50 duration-200">
      <div className="rounded-xl border p-4 bg-muted/20 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
            <Search className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold">SEO &amp; Otimização</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Como o portal aparece no Google e ao compartilhar links. Gravado junto com a Central
              de Configurações (chave "seo").
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="portal-seo-title" className="text-xs font-semibold">
              Meta Title <span className="text-muted-foreground">({titleLen}/60)</span>
            </Label>
            <Input
              id="portal-seo-title"
              value={state.seo_title ?? ''}
              onChange={(e) => set({ seo_title: e.target.value })}
              placeholder="Ex: MudarCurso — Cursos Profissionalizantes"
              className="rounded-xl text-xs font-bold"
              maxLength={70}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="portal-seo-keywords" className="text-xs font-semibold">
              Meta Keywords
            </Label>
            <Input
              id="portal-seo-keywords"
              value={state.seo_keywords ?? ''}
              onChange={(e) => set({ seo_keywords: e.target.value })}
              placeholder="curso online, profissionalizante, renda"
              className="rounded-xl text-xs font-bold"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="portal-seo-description" className="text-xs font-semibold">
            Meta Description <span className="text-muted-foreground">({descLen}/155)</span>
          </Label>
          <Textarea
            id="portal-seo-description"
            value={state.seo_description ?? ''}
            onChange={(e) => set({ seo_description: e.target.value })}
            placeholder="Descreva o portal em até 155 caracteres."
            className="min-h-[70px] rounded-xl text-xs font-bold"
            maxLength={180}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="portal-seo-og" className="text-xs font-semibold">
              Imagem Open Graph (URL)
            </Label>
            <Input
              id="portal-seo-og"
              type="url"
              value={state.seo_og_image ?? ''}
              onChange={(e) => set({ seo_og_image: e.target.value })}
              placeholder="https://…/og-image.png"
              className="rounded-xl text-xs font-bold"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="portal-seo-canonical" className="text-xs font-semibold">
              URL Canônica
            </Label>
            <Input
              id="portal-seo-canonical"
              type="url"
              value={state.seo_canonical ?? ''}
              onChange={(e) => set({ seo_canonical: e.target.value })}
              placeholder="https://mudarcurso.com.br"
              className="rounded-xl text-xs font-bold"
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border p-3">
          <div>
            <Label htmlFor="portal-seo-noindex" className="text-xs font-semibold">
              Bloquear indexação (noindex)
            </Label>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Ativo: o portal sai dos resultados de busca (útil em ambiente de testes).
            </p>
          </div>
          <Switch
            id="portal-seo-noindex"
            checked={state.seo_noindex ?? false}
            onCheckedChange={(v) => set({ seo_noindex: v })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="portal-seo-gsc" className="text-xs font-semibold">
            Verificação do Google Search Console (content da meta tag)
          </Label>
          <Input
            id="portal-seo-gsc"
            value={state.google_site_verification ?? ''}
            onChange={(e) => set({ google_site_verification: e.target.value })}
            placeholder="Ex: d1A2b3C4e5F6g7H8i9J0kL_mNoPqRsTuVwXyZ"
            className="rounded-xl font-mono text-xs"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={() => void save()}
            disabled={saving}
            className="text-xs h-8 text-white font-semibold shadow-sm"
          >
            {saving ? 'Gravando...' : 'Salvar SEO'}
            {saving && <LoaderCircle className="w-3.5 h-3.5 ml-1 animate-spin" />}
          </Button>
        </div>
      </div>

      {/* Checklist de saúde — reage ao estado SALVO */}
      <div className="rounded-xl border p-4 bg-muted/20 space-y-2">
        <h4 className="text-sm font-semibold flex items-center gap-2">
          <Globe className="w-4 h-4 text-emerald-600" />
          Checklist de Saúde SEO
          <span className="ml-auto text-xs font-bold text-muted-foreground">
            {okCount}/{checklist.length} concluídos
          </span>
        </h4>
        <ul className="space-y-1.5">
          {checklist.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-xs">
              <span
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full text-[9px] font-black ${
                  c.ok ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
                }`}
                aria-hidden="true"
              >
                {c.ok ? '✓' : '•'}
              </span>
              <span className={c.ok ? 'text-foreground' : 'text-muted-foreground'}>{c.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default PortalSeoPanel
