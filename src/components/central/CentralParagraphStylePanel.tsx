import React from 'react'
import {
  Type,
  Droplet,
  Layers,
  ChevronRight,
  ChevronDown,
  Square,
  Maximize2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
} from 'lucide-react'
import { CentralParagraphStyles } from '@/services/centralNewsletterService'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface CentralParagraphStylePanelProps {
  styles: CentralParagraphStyles
  onChange: (key: keyof CentralParagraphStyles, value: any) => void
  selectedBlockId?: string
}

export function CentralParagraphStylePanel({
  styles,
  onChange,
  selectedBlockId,
}: CentralParagraphStylePanelProps) {
  return (
    <div className="space-y-5 text-xs animate-in fade-in duration-150">
      {/* ------------------------------------------------------------- */}
      {/* 1. SEÇÃO TIPOGRAFIA */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-black text-xs text-foreground uppercase tracking-wider py-1">
          <Type className="h-3.5 w-3.5 text-violet-600" />
          <span>Tipografia</span>
        </div>

        <div className="space-y-3 pt-0.5">
          {/* Família de fontes (Raleway, Inter, Poppins, Roboto, etc.) */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-muted-foreground">Família de fontes</span>
            <Select value={styles.fontFamily} onValueChange={(val) => onChange('fontFamily', val)}>
              <SelectTrigger className="h-8 w-32 rounded-lg text-xs font-bold bg-card border-border shadow-2xs">
                <SelectValue placeholder="Fonte" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Raleway">Raleway</SelectItem>
                <SelectItem value="Inter">Inter</SelectItem>
                <SelectItem value="Poppins">Poppins</SelectItem>
                <SelectItem value="Lato">Lato</SelectItem>
                <SelectItem value="Montserrat">Montserrat</SelectItem>
                <SelectItem value="Quicksand">Quicksand</SelectItem>
                <SelectItem value="serif">Serif Clássica</SelectItem>
                <SelectItem value="monospace">Mono Código</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Peso da fonte (Regular, Medium, SemiBold, Bold) */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-muted-foreground">Peso da fonte</span>
            <Select value={styles.fontWeight} onValueChange={(val) => onChange('fontWeight', val)}>
              <SelectTrigger className="h-8 w-32 rounded-lg text-xs font-bold bg-card border-border shadow-2xs">
                <SelectValue placeholder="Peso" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Regular">Regular</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="SemiBold">SemiBold</SelectItem>
                <SelectItem value="Bold">Bold</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Tamanho da fonte em px (ex: 18 px) */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-muted-foreground">Tamanho da fonte</span>
            <div className="flex items-center border border-border rounded-lg bg-card px-2.5 py-1 shadow-2xs">
              <input
                type="number"
                min={10}
                max={60}
                value={styles.fontSizePx}
                onChange={(e) =>
                  onChange('fontSizePx', Math.max(10, parseInt(e.target.value) || 16))
                }
                className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
              />
              <span className="text-[10px] text-muted-foreground font-mono ml-1">px</span>
            </div>
          </div>

          {/* Altura da linha em em (ex: 1,5 em) */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-muted-foreground">Altura da linha</span>
            <div className="flex items-center border border-border rounded-lg bg-card px-2.5 py-1 shadow-2xs">
              <input
                type="number"
                step="0.1"
                min={1}
                max={3}
                value={styles.lineHeightEm}
                onChange={(e) => onChange('lineHeightEm', parseFloat(e.target.value) || 1.5)}
                className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
              />
              <span className="text-[10px] text-muted-foreground font-mono ml-1">em</span>
            </div>
          </div>

          {/* Alinhamento de Texto */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-muted-foreground">Alinhamento</span>
            <div className="inline-flex items-center p-0.5 rounded-lg border border-border bg-card">
              <button
                type="button"
                onClick={() => onChange('textAlign', 'left')}
                className={cn(
                  'p-1.5 rounded-md transition',
                  (styles.textAlign || 'left') === 'left'
                    ? 'bg-violet-600 text-white'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                title="Alinhar à esquerda"
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange('textAlign', 'center')}
                className={cn(
                  'p-1.5 rounded-md transition',
                  styles.textAlign === 'center'
                    ? 'bg-violet-600 text-white'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                title="Centralizar"
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange('textAlign', 'right')}
                className={cn(
                  'p-1.5 rounded-md transition',
                  styles.textAlign === 'right'
                    ? 'bg-violet-600 text-white'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                title="Alinhar à direita"
              >
                <AlignRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChange('textAlign', 'justify')}
                className={cn(
                  'p-1.5 rounded-md transition',
                  styles.textAlign === 'justify'
                    ? 'bg-violet-600 text-white'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                title="Justificado"
              >
                <AlignJustify className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="h-px bg-border/80" />

      {/* ------------------------------------------------------------- */}
      {/* 2. SEÇÃO PREENCHER */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-black text-xs text-foreground uppercase tracking-wider py-1">
          <Droplet className="h-3.5 w-3.5 text-violet-600" />
          <span>Preencher</span>
        </div>

        {/* Cor do parágrafo (#532299) */}
        <div className="flex items-center justify-between">
          <span className="font-bold text-muted-foreground">Cor do parágrafo</span>
          <div className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card shadow-2xs">
            <input
              type="color"
              value={styles.color}
              onChange={(e) => onChange('color', e.target.value)}
              className="h-4 w-4 rounded cursor-pointer border-0 p-0 bg-transparent"
            />
            <span className="font-mono text-[11px] font-black uppercase">{styles.color}</span>
            <ChevronRight className="h-3 w-3 text-muted-foreground opacity-60" />
          </div>
        </div>
      </div>

      <div className="h-px bg-border/80" />

      {/* ------------------------------------------------------------- */}
      {/* 3. SEÇÃO ESPAÇAMENTO */}
      {/* ------------------------------------------------------------- */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 font-black text-xs text-foreground uppercase tracking-wider py-1">
          <Layers className="h-3.5 w-3.5 text-violet-600" />
          <span>Espaçamento</span>
        </div>

        {/* Brecha (gap) em px (ex: 6 px) */}
        <div className="flex items-center justify-between">
          <span className="font-bold text-muted-foreground">Brecha</span>
          <div className="flex items-center gap-1.5">
            <div className="flex items-center border border-border rounded-lg bg-card px-2.5 py-1 shadow-2xs">
              <input
                type="number"
                min={0}
                max={50}
                value={styles.gapPx}
                onChange={(e) => onChange('gapPx', Math.max(0, parseInt(e.target.value) || 0))}
                className="w-10 text-center font-bold text-xs bg-transparent border-0 p-0 focus:outline-none"
              />
              <span className="text-[10px] text-muted-foreground font-mono ml-1">px</span>
            </div>
            <button
              type="button"
              className="p-1.5 rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted"
              title="Espaçamento individual"
            >
              <Square className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>

      {selectedBlockId && (
        <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 text-[11px] text-violet-800 dark:text-violet-300">
          Personalizando bloco <code className="font-mono font-bold">#{selectedBlockId}</code>.
          Estilos salvos diretamente no post.
        </div>
      )}
    </div>
  )
}
