// src/services/labCanvasInspector.tsx — PAINEL DE PROPRIEDADES (EDIÇÃO AVANÇADA)
// Toda propriedade exibida aplica no elemento selecionado EM TEMPO REAL.
// Sub-componente de src/pages/LabCanvasPage.tsx.

import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Copy, Trash2, ArrowUp, ArrowDown, Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { FOCUS_RING, TOUCH_TARGET } from '@/lib/designTokens'
import type { CanvasElement, CanvasState } from './labCanvasState'
import { TYPE_LABELS } from './labCanvasElements'

interface InspectorProps {
  state: CanvasState
  selected: CanvasElement | null
  onChange: (patch: Partial<CanvasElement>) => void
  onDuplicate: () => void
  onDelete: () => void
  onLayer: (dir: 'front' | 'back' | 'up' | 'down') => void
  onBackgroundChange: (color: string) => void
  onBackgroundImage: (dataUrl: string | null) => void
  onNameChange: (id: string, name: string) => void
  onToggleVisible: (id: string) => void
  onSelect: (id: string) => void
  tab: 'properties' | 'layers' | 'brand'
  onTabChange: (tab: 'properties' | 'layers' | 'brand') => void
}

const PALETTE = [
  '#FFFFFF',
  '#0F172A',
  '#1E293B',
  '#4338CA',
  '#F97316',
  '#10B981',
  '#EF4444',
  '#3B82F6',
  '#EC4899',
  '#8B5CF6',
]
const FONT_SIZES = [12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 80, 96, 120]

export default function LabCanvasInspector(props: InspectorProps) {
  const { state, selected, tab, onTabChange } = props
  return (
    <aside
      className="flex h-full w-[320px] shrink-0 flex-col border-l bg-background"
      aria-label="Painel de propriedades"
    >
      <div
        className="flex items-center gap-1 border-b px-3 py-2"
        role="tablist"
        aria-label="Seções do painel"
      >
        {(
          [
            { id: 'properties', label: 'Propriedades' },
            { id: 'layers', label: `Camadas (${state.elements.length})` },
            { id: 'brand', label: 'Marca' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => onTabChange(t.id)}
            className={cn(
              'min-h-11 rounded-lg px-3 text-sm font-semibold transition-colors',
              tab === t.id
                ? 'bg-violet-100 text-violet-700'
                : 'text-muted-foreground hover:bg-muted',
              FOCUS_RING,
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'properties' && <PropertiesTab {...props} />}
        {tab === 'layers' && <LayersTab {...props} />}
        {tab === 'brand' && <BrandTab {...props} />}
      </div>
    </aside>
  )
}

function PropertiesTab({
  state,
  selected,
  onChange,
  onDuplicate,
  onDelete,
  onLayer,
  onBackgroundChange,
  onBackgroundImage,
}: InspectorProps) {
  return (
    <div className="space-y-5">
      <section>
        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          <span aria-hidden>✦</span> Fundo do canvas
        </h3>
        <div className="mb-2 flex flex-wrap gap-2">
          {PALETTE.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Fundo ${c}`}
              onClick={() => onBackgroundChange(c)}
              className={cn(
                'h-9 w-9 rounded-full border border-border transition-transform hover:scale-110',
                state.background.toLowerCase() === c.toLowerCase() &&
                  'ring-2 ring-violet-500 ring-offset-2',
                FOCUS_RING,
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            aria-label="Cor de fundo personalizada"
            value={/^#[0-9a-fA-F]{6}$/.test(state.background) ? state.background : '#F8FAFC'}
            onChange={(e) => onBackgroundChange(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded-lg border"
          />
          <Input
            aria-label="Hex do fundo"
            value={state.background}
            onChange={(e) => onBackgroundChange(e.target.value)}
            className="font-mono text-sm"
          />
        </div>
        <label
          className={cn(
            'mt-2 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5',
            FOCUS_RING,
          )}
        >
          <ArrowUp className="h-4 w-4 rotate-180" aria-hidden />
          Enviar Imagem de Fundo
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (!f) return
              const reader = new FileReader()
              reader.onload = () => onBackgroundImage(String(reader.result))
              reader.readAsDataURL(f)
            }}
          />
        </label>
      </section>

      {selected ? (
        <ElementProps
          el={selected}
          onChange={onChange}
          onDuplicate={onDuplicate}
          onDelete={onDelete}
          onLayer={onLayer}
        />
      ) : (
        <div className="rounded-2xl border border-dashed p-5 text-center">
          <p className="text-sm font-bold">Nenhum elemento selecionado</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Clique em qualquer texto, forma ou imagem no canvas para desbloquear edição avançada.
          </p>
        </div>
      )}
    </div>
  )
}

function ElementProps({
  el,
  onChange,
  onDuplicate,
  onDelete,
  onLayer,
}: { el: CanvasElement } & Pick<
  InspectorProps,
  'onChange' | 'onDuplicate' | 'onDelete' | 'onLayer'
>) {
  const set = (patch: Partial<CanvasElement>) => onChange(patch)
  return (
    <section
      className="space-y-4 rounded-2xl border p-4"
      aria-label={`Propriedades de ${TYPE_LABELS[el.type]}`}
    >
      <p className="text-sm font-bold text-foreground">{el.name || TYPE_LABELS[el.type]}</p>

      {/* Posição e tamanho — todos os tipos */}
      <div className="grid grid-cols-2 gap-2">
        <NumField label="X" value={Math.round(el.x)} onChange={(v) => set({ x: v })} />
        <NumField label="Y" value={Math.round(el.y)} onChange={(v) => set({ y: v })} />
        <NumField
          label="Largura"
          value={Math.round(el.w)}
          onChange={(v) => set({ w: Math.max(8, v) })}
        />
        <NumField
          label="Altura"
          value={Math.round(el.h)}
          onChange={(v) => set({ h: Math.max(8, v) })}
        />
      </div>

      <SliderField
        label="Rotação"
        min={-180}
        max={180}
        step={1}
        value={el.rotation || 0}
        onChange={(v) => set({ rotation: v })}
        suffix="°"
      />
      <SliderField
        label="Opacidade"
        min={5}
        max={100}
        step={1}
        value={Math.round((el.opacity ?? 1) * 100)}
        onChange={(v) => set({ opacity: v / 100 })}
        suffix="%"
      />

      {/* Texto */}
      {el.type === 'text' && (
        <>
          <div>
            <Label htmlFor="el-text" className="mb-1 block text-xs font-semibold">
              Conteúdo
            </Label>
            <Textarea
              id="el-text"
              value={el.text || ''}
              onChange={(e) => set({ text: e.target.value })}
              rows={3}
              className="text-sm"
            />
          </div>
          <div>
            <Label htmlFor="el-font" className="mb-1 block text-xs font-semibold">
              Fonte
            </Label>
            <select
              id="el-font"
              value={el.fontFamily || 'Inter, sans-serif'}
              onChange={(e) => set({ fontFamily: e.target.value })}
              className={cn('h-10 w-full rounded-lg border bg-background px-2 text-sm', FOCUS_RING)}
            >
              <option value="Inter, sans-serif">Inter</option>
              <option value="Georgia, serif">Georgia</option>
              <option value="Arial, sans-serif">Arial</option>
              <option value="'Courier New', monospace">Courier New</option>
              <option value="'Times New Roman', serif">Times New Roman</option>
              <option value="Verdana, sans-serif">Verdana</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label htmlFor="el-fsize" className="mb-1 block text-xs font-semibold">
                Tamanho
              </Label>
              <select
                id="el-fsize"
                value={el.fontSize || 24}
                onChange={(e) => set({ fontSize: Number(e.target.value) })}
                className={cn(
                  'h-10 w-full rounded-lg border bg-background px-2 text-sm',
                  FOCUS_RING,
                )}
              >
                {FONT_SIZES.map((s) => (
                  <option key={s} value={s}>
                    {s}px
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="el-fweight" className="mb-1 block text-xs font-semibold">
                Peso
              </Label>
              <select
                id="el-fweight"
                value={el.fontWeight || 500}
                onChange={(e) => set({ fontWeight: Number(e.target.value) })}
                className={cn(
                  'h-10 w-full rounded-lg border bg-background px-2 text-sm',
                  FOCUS_RING,
                )}
              >
                {[300, 400, 500, 600, 700, 800, 900].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ColorField
            label="Cor do texto"
            value={el.fill || '#0F172A'}
            onChange={(v) => set({ fill: v })}
          />
          <div>
            <Label className="mb-1 block text-xs font-semibold">Alinhamento</Label>
            <div className="flex gap-1.5">
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-label={`Alinhar ${a}`}
                  aria-pressed={el.align === a}
                  onClick={() => set({ align: a })}
                  className={cn(
                    'min-h-11 flex-1 rounded-lg border text-xs font-semibold capitalize transition-colors',
                    el.align === a
                      ? 'border-violet-500 bg-violet-50 text-violet-700'
                      : 'hover:bg-muted',
                    FOCUS_RING,
                  )}
                >
                  {a === 'left' ? 'Esq.' : a === 'center' ? 'Centro' : 'Dir.'}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Formas */}
      {(el.type === 'rect' ||
        el.type === 'circle' ||
        el.type === 'triangle' ||
        el.type === 'star' ||
        el.type === 'polygon' ||
        el.type === 'line' ||
        el.type === 'frame') && (
        <>
          <ColorField
            label="Preenchimento"
            value={el.fill || '#7C3AED'}
            onChange={(v) => set({ fill: v })}
            allowTransparent
          />
          <ColorField
            label="Contorno"
            value={el.stroke || '#0F172A'}
            onChange={(v) => set({ stroke: v })}
          />
          <SliderField
            label="Espessura do contorno"
            min={0}
            max={20}
            step={1}
            value={el.strokeWidth || 0}
            onChange={(v) => set({ strokeWidth: v })}
            suffix="px"
          />
          {el.type === 'rect' && (
            <SliderField
              label="Arredondamento"
              min={0}
              max={200}
              step={2}
              value={el.radius || 0}
              onChange={(v) => set({ radius: v })}
              suffix="px"
            />
          )}
          {el.type === 'polygon' && (
            <SliderField
              label="Lados"
              min={3}
              max={12}
              step={1}
              value={el.points || 6}
              onChange={(v) => set({ points: v })}
            />
          )}
        </>
      )}

      {/* Imagem */}
      {el.type === 'image' && (
        <>
          <div>
            <Label htmlFor="el-img-url" className="mb-1 block text-xs font-semibold">
              URL da imagem
            </Label>
            <Input
              id="el-img-url"
              type="url"
              value={el.src || ''}
              onChange={(e) => set({ src: e.target.value })}
              placeholder="https://…"
              className="text-sm"
            />
          </div>
          <label
            className={cn(
              'flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary/5',
              FOCUS_RING,
            )}
          >
            Enviar imagem
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (!f) return
                const reader = new FileReader()
                reader.onload = () => set({ src: String(reader.result) })
                reader.readAsDataURL(f)
              }}
            />
          </label>
          <div>
            <Label className="mb-1 block text-xs font-semibold">Ajuste</Label>
            <div className="flex gap-1.5">
              {(['cover', 'contain'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={el.fit === f}
                  onClick={() => set({ fit: f })}
                  className={cn(
                    'min-h-11 flex-1 rounded-lg border text-xs font-semibold transition-colors',
                    el.fit === f
                      ? 'border-violet-500 bg-violet-50 text-violet-700'
                      : 'hover:bg-muted',
                    FOCUS_RING,
                  )}
                >
                  {f === 'cover' ? 'Preencher' : 'Conter'}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Camada */}
      <div>
        <Label className="mb-1 block text-xs font-semibold">Camada</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { dir: 'front', label: 'Frente', icon: <ArrowUp className="h-4 w-4" aria-hidden /> },
              {
                dir: 'up',
                label: 'Subir',
                icon: <ArrowUp className="h-4 w-4 rotate-45" aria-hidden />,
              },
              {
                dir: 'down',
                label: 'Descer',
                icon: <ArrowDown className="h-4 w-4 rotate-45" aria-hidden />,
              },
              { dir: 'back', label: 'Fundo', icon: <ArrowDown className="h-4 w-4" aria-hidden /> },
            ] as const
          ).map((b) => (
            <button
              key={b.dir}
              type="button"
              onClick={() => onLayer(b.dir)}
              aria-label={`Mover para ${b.label}`}
              className={cn(
                'grid min-h-11 place-items-center rounded-lg border text-xs font-semibold hover:bg-muted',
                FOCUS_RING,
              )}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onDuplicate}
          className={cn('flex-1', TOUCH_TARGET)}
        >
          <Copy className="h-4 w-4" aria-hidden /> Duplicar
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={onDelete}
          className={cn('flex-1', TOUCH_TARGET)}
        >
          <Trash2 className="h-4 w-4" aria-hidden /> Excluir
        </Button>
      </div>
    </section>
  )
}

function LayersTab({
  state,
  selected,
  onSelect,
  onNameChange,
  onToggleVisible,
  onLayer,
}: InspectorProps) {
  return (
    <div className="space-y-1.5">
      {state.elements.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Nenhum elemento no canvas ainda.
        </p>
      )}
      {[...state.elements].map((el) => (
        <div
          key={el.id}
          className={cn(
            'flex items-center gap-2 rounded-xl border p-2 transition-colors',
            selected?.id === el.id ? 'border-violet-500 bg-violet-50' : 'hover:bg-muted/50',
          )}
        >
          <button
            type="button"
            onClick={() => onSelect(el.id)}
            className={cn(
              'min-h-11 flex-1 rounded-lg px-2 text-left text-sm font-semibold',
              FOCUS_RING,
            )}
          >
            {el.name || TYPE_LABELS[el.type]}
            <span className="block text-[11px] font-normal text-muted-foreground">
              {TYPE_LABELS[el.type]}
            </span>
          </button>
          <input
            aria-label={`Renomear ${el.name || TYPE_LABELS[el.type]}`}
            value={el.name || ''}
            onChange={(e) => onNameChange(el.id, e.target.value)}
            className="h-9 w-24 rounded-lg border px-2 text-xs"
            placeholder="Nome"
          />
          <button
            type="button"
            onClick={() => onToggleVisible(el.id)}
            aria-label={
              el.visible === false
                ? `Mostrar ${el.name || TYPE_LABELS[el.type]}`
                : `Ocultar ${el.name || TYPE_LABELS[el.type]}`
            }
            className={cn(
              'grid h-11 w-11 place-items-center rounded-lg hover:bg-muted',
              FOCUS_RING,
            )}
          >
            {el.visible === false ? (
              <EyeOff className="h-4 w-4" aria-hidden />
            ) : (
              <Eye className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      ))}
    </div>
  )
}

function BrandTab({ onBackgroundChange }: InspectorProps) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-bold">Cores da marca</p>
      <p className="text-xs text-muted-foreground">
        Aplique rapidamente a identidade visual do Portal Mudar Curso.
      </p>
      <div className="flex flex-wrap gap-2">
        {[
          { c: '#7C3AED', n: 'Violeta principal' },
          { c: '#0F172A', n: 'Grafite' },
          { c: '#F59E0B', n: 'Âmbar' },
          { c: '#10B981', n: 'Verde' },
          { c: '#F8FAFC', n: 'Off-white' },
        ].map((b) => (
          <button
            key={b.c}
            type="button"
            onClick={() => onBackgroundChange(b.c)}
            aria-label={`Aplicar ${b.n} como fundo`}
            className={cn(
              'flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold hover:bg-muted',
              FOCUS_RING,
            )}
          >
            <span
              className="h-4 w-4 rounded-full border"
              style={{ backgroundColor: b.c }}
              aria-hidden
            />
            {b.n}
          </button>
        ))}
      </div>
    </div>
  )
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <div>
      <Label className="mb-1 block text-xs font-semibold">{label}</Label>
      <Input
        type="number"
        inputMode="numeric"
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => {
          const n = Number(e.target.value)
          if (Number.isFinite(n)) onChange(n)
        }}
        className="h-10 text-sm"
      />
    </div>
  )
}

function ColorField({
  label,
  value,
  onChange,
  allowTransparent,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  allowTransparent?: boolean
}) {
  return (
    <div>
      <Label className="mb-1 block text-xs font-semibold">{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-12 cursor-pointer rounded-lg border"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="font-mono text-sm"
          aria-label={`${label} (hex)`}
        />
        {allowTransparent && (
          <button
            type="button"
            onClick={() => onChange('transparent')}
            className={cn('min-h-11 rounded-lg border px-2 text-xs font-semibold', FOCUS_RING)}
          >
            ∅
          </button>
        )}
      </div>
    </div>
  )
}

function SliderField({
  label,
  min,
  max,
  step,
  value,
  onChange,
  suffix,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (v: number) => void
  suffix?: string
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <Label className="text-xs font-semibold">{label}</Label>
        <span className="text-xs text-muted-foreground">
          {value}
          {suffix}
        </span>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(vals) => onChange(vals[0])}
      />
    </div>
  )
}
